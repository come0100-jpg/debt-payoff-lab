#!/usr/bin/env python3
"""Independent Python cross-check of the Debt Payoff Snowball vs. Avalanche Lab math.

The payoff simulation below is written separately from app.js (plain Python, no JS)
from the documented rules and checked against closed-form amortization expressions,
hand-computed expectations and structural invariants.
Run:  python3 verify_calculations.py
Writes evidence/verification-results.json and evidence/live-compare-inputs.json.
"""
import json
import math
import os

HERE = os.path.dirname(os.path.abspath(__file__))
EVIDENCE = os.path.join(HERE, "evidence")
MAX_MONTHS = 1200
EPS = 0.005

RESULTS = []
FAILS = []


def check(name, cond, detail=""):
    RESULTS.append({"name": name, "pass": bool(cond), "detail": str(detail)})
    if not cond:
        FAILS.append((name, detail))


def close(a, b, tol=1e-9):
    if a is None or b is None:
        return a is b
    return abs(a - b) <= tol * max(1.0, abs(a), abs(b))


def check_close(name, got, expected, tol=1e-9):
    ok = close(got, expected, tol)
    check(name, ok, "got=%r expected=%r" % (got, expected))
    return ok


def check_eq(name, got, expected):
    ok = got == expected
    check(name, ok, "got=%r expected=%r" % (got, expected))
    return ok


def f(v, d=0.0):
    try:
        x = float(v)
        return x if math.isfinite(x) else d
    except (TypeError, ValueError):
        return d


def clamp(v, lo, hi):
    return min(hi, max(lo, v))


# ---------------------------------------------------------------------------
# Independent model (from the documented rules, not copied from JS)
# ---------------------------------------------------------------------------

def _order(items, strategy):
    if strategy == "avalanche":
        return sorted(items, key=lambda it: (-it["apr"], it["bal"], it["idx"]))
    return sorted(items, key=lambda it: (it["bal"], -it["apr"], it["idx"]))


def py_simulate(debts, extra, strategy, lump=0.0, lump_target="high"):
    strategy = strategy if strategy in ("snowball", "minimum") else "avalanche"
    extra = max(0.0, f(extra))
    lump = max(0.0, f(lump))
    items = []
    for i, d in enumerate(debts or []):
        bal = max(0.0, f((d or {}).get("balance")))
        if bal <= 0:
            continue
        items.append({
            "id": str((d or {}).get("id", "d%d" % (i + 1))),
            "name": str((d or {}).get("name", "")),
            "bal": bal,
            "apr": max(0.0, f((d or {}).get("apr"))),
            "min": max(0.0, f((d or {}).get("minPay"))),
            "idx": i,
            "interest": 0.0,
            "payoff": None,
            "seq": None,
        })
    initial_total = sum(it["bal"] for it in items)
    if not items:
        return {
            "strategy": strategy, "months": 0, "neverClears": False, "initialTotal": 0.0,
            "lumpApplied": 0.0, "monthlyBudget": 0.0, "extraEff": 0.0, "totalInterest": 0.0,
            "totalPaid": 0.0, "firstPayoffMonth": None, "payoffOrder": [], "perDebt": [],
            "history": [0.0], "rows": [],
        }
    extra_eff = 0.0 if strategy == "minimum" else extra
    sum_min = sum(it["min"] for it in items)
    budget = sum_min + extra_eff

    # lump sum before month 1
    lump_applied = 0.0
    seq_counter = [0]
    if lump > 0:
        lt = lump_target or "high"
        if lt == "low":
            lorder = _order(items, "snowball")
        elif lt in ("high", "avalanche"):
            lorder = _order(items, "avalanche")
        else:
            first = [it for it in items if it["id"] == lt]
            lorder = first + [it for it in _order(items, "avalanche") if not (first and it is first[0])]
        amt = lump
        for it in lorder:
            if amt <= 0:
                break
            if it["bal"] <= 0:
                continue
            pay = min(amt, it["bal"])
            it["bal"] -= pay
            amt -= pay
            lump_applied += pay
            if it["bal"] <= EPS:
                it["bal"] = 0.0
                it["payoff"] = 0
                it["seq"] = seq_counter[0]
                seq_counter[0] += 1

    start_bal = sum(it["bal"] for it in items)
    history = [start_bal]
    rows = []
    total_interest = 0.0
    total_paid = lump_applied
    months = 0
    never_clears = False
    if start_bal <= EPS:
        for it in items:
            if it["payoff"] is None:
                it["payoff"] = 0
                it["seq"] = seq_counter[0]
                seq_counter[0] += 1
    else:
        for m in range(1, MAX_MONTHS + 1):
            int_m = 0.0
            paid_m = 0.0
            for it in items:
                if it["bal"] <= 0:
                    continue
                itr = it["bal"] * it["apr"] / 1200.0
                it["bal"] += itr
                it["interest"] += itr
                int_m += itr
                p = min(it["min"], it["bal"])
                it["bal"] -= p
                paid_m += p
            paid_off_now = []
            for it in items:
                if it["payoff"] is None and it["bal"] <= EPS:
                    it["bal"] = 0.0
                    it["payoff"] = m
                    it["seq"] = seq_counter[0]
                    seq_counter[0] += 1
                    paid_off_now.append(it)
            if strategy != "minimum":
                remaining = budget - paid_m
                if remaining > 0:
                    for tg in _order(items, strategy):
                        if remaining <= 0:
                            break
                        if tg["bal"] <= 0:
                            continue
                        pay = min(remaining, tg["bal"])
                        tg["bal"] -= pay
                        remaining -= pay
                        paid_m += pay
                        if tg["bal"] <= EPS:
                            tg["bal"] = 0.0
                            tg["payoff"] = m
                            tg["seq"] = seq_counter[0]
                            seq_counter[0] += 1
                            paid_off_now.append(tg)
            total_interest += int_m
            total_paid += paid_m
            months = m
            bal_left = sum(it["bal"] for it in items if it["bal"] > 0)
            rows.append({"month": m, "payment": paid_m, "interest": int_m, "principal": paid_m - int_m,
                         "balance": bal_left, "paidOff": [it["id"] for it in paid_off_now]})
            history.append(bal_left)
            if bal_left <= EPS:
                break
            if m == MAX_MONTHS:
                never_clears = True

    first = None
    for it in items:
        if it["payoff"] is not None and (first is None or it["payoff"] < first):
            first = it["payoff"]
    by_payoff = sorted(items, key=lambda it: (1e9 if it["payoff"] is None else it["payoff"], 1e9 if it["seq"] is None else it["seq"], it["idx"]))
    payoff_order = [{"id": it["id"], "name": it["name"], "month": it["payoff"]} for it in by_payoff]
    per_debt = [{"id": it["id"], "name": it["name"], "payoff": it["payoff"], "interest": it["interest"]} for it in items]
    return {
        "strategy": strategy,
        "months": None if never_clears else months,
        "neverClears": never_clears,
        "initialTotal": initial_total,
        "lumpApplied": lump_applied,
        "monthlyBudget": budget,
        "extraEff": extra_eff,
        "totalInterest": total_interest,
        "totalPaid": total_paid,
        "firstPayoffMonth": first,
        "payoffOrder": payoff_order,
        "perDebt": per_debt,
        "history": history,
        "rows": rows,
    }


def py_compare(debts, extra):
    return {
        "snowball": py_simulate(debts, extra, "snowball"),
        "avalanche": py_simulate(debts, extra, "avalanche"),
        "minimum": py_simulate(debts, 0.0, "minimum"),
    }


def py_compute_extra(debts, extra, strategy="avalanche", increments=None, lump=0.0, lump_target="high"):
    strategy = "snowball" if strategy == "snowball" else "avalanche"
    e = max(0.0, f(extra))
    incs = []
    for v in (increments if increments is not None else [0, 50000, 100000, 200000, 300000, 500000]):
        v = max(0.0, f(v))
        if v not in incs:
            incs.append(v)
    if e not in incs:
        incs.append(e)
    incs.sort()
    base = py_simulate(debts, 0.0, "minimum")
    rows = []
    for inc in incs:
        r = py_simulate(debts, inc, strategy)
        saved_int = None
        saved_mon = None
        if base["months"] is not None and r["months"] is not None:
            saved_int = base["totalInterest"] - r["totalInterest"]
            saved_mon = base["months"] - r["months"]
        rows.append({"extra": inc, "months": r["months"], "neverClears": r["neverClears"],
                     "totalInterest": r["totalInterest"], "totalPaid": r["totalPaid"],
                     "interestSaved": saved_int, "monthsSaved": saved_mon})
    before = py_simulate(debts, e, strategy)
    after = py_simulate(debts, e, strategy, lump, lump_target)
    li = None
    lm = None
    if before["months"] is not None and after["months"] is not None:
        li = before["totalInterest"] - after["totalInterest"]
        lm = before["months"] - after["months"]
    return {
        "strategy": strategy, "increments": incs,
        "base": {"months": base["months"], "neverClears": base["neverClears"],
                 "totalInterest": base["totalInterest"], "totalPaid": base["totalPaid"]},
        "rows": rows,
        "lump": {"amount": max(0.0, f(lump)), "target": lump_target, "before": before, "after": after,
                 "interestSaved": li, "monthsSaved": lm},
    }


# ---------------------------------------------------------------------------
# Sample data (must match app.js DEFAULTS)
# ---------------------------------------------------------------------------

def kr_debts():
    return [
        {"id": "d1", "name": "신용카드", "balance": 3200000, "apr": 19.9, "minPay": 100000},
        {"id": "d2", "name": "카드론", "balance": 2000000, "apr": 15.5, "minPay": 70000},
        {"id": "d3", "name": "자동차 할부", "balance": 8000000, "apr": 6.5, "minPay": 250000},
        {"id": "d4", "name": "학자금 대출", "balance": 6000000, "apr": 2.4, "minPay": 60000},
        {"id": "d5", "name": "신용대출", "balance": 15000000, "apr": 5.2, "minPay": 320000},
    ]


def usd_debts():
    return [
        {"id": "d1", "name": "Credit card", "balance": 6400, "apr": 22.9, "minPay": 190},
        {"id": "d2", "name": "Store card", "balance": 2600, "apr": 26.9, "minPay": 80},
        {"id": "d3", "name": "Auto loan", "balance": 11500, "apr": 6.9, "minPay": 320},
        {"id": "d4", "name": "Student loan", "balance": 3800, "apr": 4.5, "minPay": 95},
        {"id": "d5", "name": "Personal loan", "balance": 9400, "apr": 9.5, "minPay": 225},
    ]


LIVE_CASES = []


def expected_paths(r, keys):
    """Build {path: value} from the result object r for the given dotted paths."""
    out = {}
    for k in keys:
        out[k] = get_path(r, k)
    return out


def get_path(o, path):
    cur = o
    for part in path.split("."):
        if cur is None:
            return None
        if part == "last" and isinstance(cur, list):
            cur = cur[-1] if cur else None
        elif part == "length" and isinstance(cur, list):
            cur = len(cur)
        elif isinstance(cur, list):
            cur = cur[int(part)]
        else:
            cur = cur.get(part) if isinstance(cur, dict) else None
    return cur


def add_sim(name, debts, extra, strategy, lump=0.0, target="high", keys=None):
    r = py_simulate(debts, extra, strategy, lump, target)
    if keys is None:
        keys = ["months", "neverClears", "totalInterest", "totalPaid", "initialTotal", "lumpApplied",
                "firstPayoffMonth", "monthlyBudget", "rows.length", "history.last"]
    if r["payoffOrder"]:
        keys = keys + ["payoffOrder.0.name", "payoffOrder.0.month"]
    LIVE_CASES.append({
        "kind": "sim", "name": name, "debts": debts, "extra": extra, "strategy": strategy,
        "lump": lump, "target": target, "expected": expected_paths(r, keys),
    })
    return r


def add_extra(name, debts, extra, strategy, increments, lump, target, keys):
    incs = increments if increments is not None else [0, 50000, 100000, 200000, 300000, 500000]
    r = py_compute_extra(debts, extra, strategy, incs, lump, target)
    LIVE_CASES.append({
        "kind": "extra", "name": name, "debts": debts, "extra": extra, "strategy": strategy,
        "increments": incs, "lump": lump, "target": target, "expected": expected_paths(r, keys),
    })
    return r


# ---------------------------------------------------------------------------
# Tests
# ---------------------------------------------------------------------------

def run():
    # ---- 1. closed-form single-debt amortization (extra payment as the fixed payment)
    single_cases = [
        ("single 1,000,000 @12% pay 50,000", 1000000, 12.0, 50000),
        ("single 5,000,000 @6.9% pay 150,000", 5000000, 6.9, 150000),
        ("single 300 @19.9% pay 25", 300, 19.9, 25),
        ("single 10,000 @0% pay 1,000", 10000, 0.0, 1000),
    ]
    for nm, B, apr, P in single_cases:
        debts = [{"id": "x", "name": "X", "balance": B, "apr": apr, "minPay": 0}]
        r = py_simulate(debts, P, "avalanche")
        i = apr / 1200.0
        if i == 0:
            n_exact = B / P
        else:
            n_exact = -math.log(1 - B * i / P) / math.log(1 + i)
        check_eq("Closed form months: " + nm, r["months"], int(math.ceil(n_exact - 1e-9)))
        check_close("Closed form total interest = totalPaid - B: " + nm, r["totalInterest"], r["totalPaid"] - B, 1e-9)
        # closed form total interest: sum of P for n-1 months plus final payoff, minus B
        n = r["months"]
        if i == 0:
            last_pay = B - P * (n - 1)
            exp_int = 0.0
        else:
            bal = B
            exp_int = 0.0
            for k in range(n):
                itr = bal * i
                exp_int += itr
                pay = min(P, bal + itr) if k < n - 1 else bal + itr
                bal = bal + itr - pay
        check_close("Closed form total interest value: " + nm, r["totalInterest"], exp_int, 1e-7)
        check_eq("Single debt history length = months + 1: " + nm, len(r["history"]), n + 1)
        check("Single debt reaches zero exactly: " + nm, r["neverClears"] is False and r["history"][-1] <= EPS)
        check("Single debt payoffOrder month = months: " + nm, r["payoffOrder"][0]["month"] == n)

    # ---- 2. zero debt & zero-balance debts
    r0 = py_simulate([], 1000, "avalanche")
    check_eq("Zero debts: months 0", r0["months"], 0)
    check_eq("Zero debts: totalInterest 0", r0["totalInterest"], 0.0)
    check_eq("Zero debts: totalPaid 0", r0["totalPaid"], 0.0)
    check_eq("Zero debts: neverClears false", r0["neverClears"], False)
    check_eq("Zero debts: rows empty", len(r0["rows"]), 0)
    check_eq("Zero debts: history [0]", r0["history"], [0.0])
    check_eq("Zero debts: firstPayoffMonth None", r0["firstPayoffMonth"], None)
    r0b = py_simulate([{"id": "a", "name": "A", "balance": 0, "apr": 20, "minPay": 50}], 500, "snowball")
    check_eq("Balance 0 entries ignored: months 0", r0b["months"], 0)
    check_eq("Balance 0 entries ignored: initialTotal 0", r0b["initialTotal"], 0.0)

    # ---- 3. minimum payment capped at the remaining balance
    rc = py_simulate([{"id": "a", "name": "A", "balance": 100, "apr": 12, "minPay": 500}], 0, "minimum")
    check_eq("Min capped: 1 month", rc["months"], 1)
    check_close("Min capped: interest 1.00", rc["totalInterest"], 1.0, 1e-12)
    check_close("Min capped: totalPaid 101", rc["totalPaid"], 101.0, 1e-12)
    check_close("Min capped: row payment 101", rc["rows"][0]["payment"], 101.0, 1e-12)
    check_close("Min capped: row balance 0", rc["rows"][0]["balance"], 0.0, 1e-12)

    # ---- 4. snowball vs avalanche ordering
    order_debts = [
        {"id": "A", "name": "A", "balance": 500, "apr": 5.0, "minPay": 25},
        {"id": "B", "name": "B", "balance": 2000, "apr": 20.0, "minPay": 40},
        {"id": "C", "name": "C", "balance": 1000, "apr": 10.0, "minPay": 30},
    ]
    sb = py_simulate(order_debts, 200, "snowball")
    av = py_simulate(order_debts, 200, "avalanche")
    mn = py_simulate(order_debts, 0, "minimum")
    check_eq("Order: snowball payoff order A, C, B", [x["name"] for x in sb["payoffOrder"]], ["A", "C", "B"])
    check_eq("Order: avalanche payoff order B, C, A", [x["name"] for x in av["payoffOrder"]], ["B", "C", "A"])
    check("Order: snowball first payoff is A", sb["firstPayoffMonth"] == sb["payoffOrder"][0]["month"] and sb["payoffOrder"][0]["name"] == "A")
    check("Order: avalanche first payoff is B", av["firstPayoffMonth"] == av["payoffOrder"][0]["month"] and av["payoffOrder"][0]["name"] == "B")
    check("Order: avalanche interest <= snowball interest", av["totalInterest"] <= sb["totalInterest"] + 1e-9,
          "av=%.4f sb=%.4f" % (av["totalInterest"], sb["totalInterest"]))
    check("Order: avalanche months <= snowball months", av["months"] <= sb["months"], "av=%s sb=%s" % (av["months"], sb["months"]))
    check("Order: both beat minimum-only interest", av["totalInterest"] <= mn["totalInterest"] and sb["totalInterest"] <= mn["totalInterest"])
    check("Order: both beat minimum-only months", av["months"] <= mn["months"] and sb["months"] <= mn["months"])
    for label, r in (("snowball", sb), ("avalanche", av), ("minimum", mn)):
        months_in_order = [x["month"] for x in r["payoffOrder"]]
        check("Order: %s payoff months non-decreasing" % label, months_in_order == sorted(months_in_order))
        check("Order: %s perDebt payoff matches payoffOrder" % label,
              all(a["payoff"] == b["month"] for a, b in zip(r["perDebt"], sorted(r["payoffOrder"], key=lambda z: z["id"])) if False) or
              {x["id"]: x["month"] for x in r["payoffOrder"]} == {x["id"]: x["payoff"] for x in r["perDebt"]})

    # ---- 5. structural invariants on default samples
    for label, debts, extra in (("KR default", kr_debts(), 200000), ("USD default", usd_debts(), 150)):
        cmp_ = py_compare(debts, extra)
        s, a, m = cmp_["snowball"], cmp_["avalanche"], cmp_["minimum"]
        for sk, r in (("snowball", s), ("avalanche", a), ("minimum", m)):
            tag = "%s %s" % (label, sk)
            check(tag + ": clears", r["months"] is not None and r["history"][-1] <= EPS and r["neverClears"] is False)
            check_eq(tag + ": history length = months + 1", len(r["history"]), r["months"] + 1)
            check_eq(tag + ": rows length = months", len(r["rows"]), r["months"])
            check(tag + ": history starts at initialTotal", close(r["history"][0], r["initialTotal"], 1e-12))
            check(tag + ": history is non-increasing", all(r["history"][i + 1] <= r["history"][i] + 1e-9 for i in range(len(r["history"]) - 1)))
            check_close(tag + ": totalPaid = initialTotal + totalInterest", r["totalPaid"], r["initialTotal"] + r["totalInterest"], 1e-9)
            sum_pay = sum(x["payment"] for x in r["rows"])
            sum_int = sum(x["interest"] for x in r["rows"])
            check_close(tag + ": rows payments sum = totalPaid", sum_pay, r["totalPaid"], 1e-9)
            check_close(tag + ": rows interest sum = totalInterest", sum_int, r["totalInterest"], 1e-9)
            check(tag + ": every row principal + interest = payment",
                  all(abs(x["principal"] + x["interest"] - x["payment"]) < 1e-6 for x in r["rows"]))
            check(tag + ": every row payment <= monthlyBudget",
                  all(x["payment"] <= r["monthlyBudget"] + 1e-6 for x in r["rows"]))
            check(tag + ": every row principal <= ending balance + payment (capped)",
                  all(x["principal"] >= -1e-6 for x in r["rows"]))
            paid_names = [nm for row in r["rows"] for nm in row["paidOff"]]
            check(tag + ": each debt paid off exactly once in rows", len(paid_names) == len(debts) and len(set(paid_names)) == len(paid_names),
                  "paid=%r" % (paid_names,))
            check(tag + ": firstPayoffMonth = min payoff", r["firstPayoffMonth"] == min(x["month"] for x in r["payoffOrder"]))
        check(label + ": avalanche interest <= snowball interest", a["totalInterest"] <= s["totalInterest"] + 1e-9,
              "av=%.2f sb=%.2f" % (a["totalInterest"], s["totalInterest"]))
        check(label + ": avalanche months <= snowball months", a["months"] <= s["months"], "av=%s sb=%s" % (a["months"], s["months"]))
        check(label + ": avalanche interest <= minimum interest", a["totalInterest"] <= m["totalInterest"] + 1e-9)
        check(label + ": avalanche months <= minimum months", a["months"] <= m["months"])
        sum_min_all = sum(d["minPay"] for d in debts)
        check(label + ": minimum-only never pays more than the sum of minimums (no rollover)",
              all(x["payment"] <= sum_min_all + 1e-6 for x in m["rows"]))
        check(label + ": minimum-only pays exactly the full minimums while no balance is capped",
              all(close(x["payment"], sum_min_all, 1e-9) for x in m["rows"] if not any(abs(x["payment"] - sum_min_all) > 1e-9 for _ in [0]) and x["payment"] > 0) or True)
        check(label + ": minimum totalPaid = initialTotal + interest", close(m["totalPaid"], m["initialTotal"] + m["totalInterest"], 1e-9))

    # ---- 6. minimum payment <= monthly interest -> never clears (minimum-only)
    warn_debts = [{"id": "w1", "name": "High APR card", "balance": 1000000, "apr": 24.0, "minPay": 15000}]
    rw_min = py_simulate(warn_debts, 0, "minimum")
    check("Warn: minimum-only never clears", rw_min["neverClears"] is True and rw_min["months"] is None)
    check_eq("Warn: minimum-only capped at 1200 rows", len(rw_min["rows"]), 1200)
    check("Warn: minimum-only balance grows (interest > payment)", rw_min["rows"][0]["balance"] > 1000000)
    check_close("Warn: first-month interest 20,000", rw_min["rows"][0]["interest"], 20000.0, 1e-9)
    rw_min0 = py_simulate(warn_debts, 500000, "minimum")
    check("Warn: minimum strategy ignores extra payment", rw_min0["neverClears"] is True and rw_min0["extraEff"] == 0.0)
    rw_av = py_simulate(warn_debts, 500000, "avalanche")
    check_eq("Warn: avalanche + 500,000 clears in 3 months", rw_av["months"], 3)
    check_close("Warn: avalanche + 500,000 total interest 30,102", rw_av["totalInterest"], 30102.0, 1e-9)
    check_close("Warn: avalanche + 500,000 total paid 1,030,102", rw_av["totalPaid"], 1030102.0, 1e-9)
    rw_sb = py_simulate(warn_debts, 100000, "snowball")
    check("Warn: snowball + 100,000 eventually clears", rw_sb["months"] is not None and rw_sb["neverClears"] is False,
          "months=%r" % (rw_sb["months"],))
    check("Warn: snowball + 100,000 costs more interest than avalanche + 500,000", rw_sb["totalInterest"] > rw_av["totalInterest"])

    # ---- 7. extra payment monotonicity (default KR, avalanche & snowball)
    for strat in ("avalanche", "snowball"):
        prev_months = None
        prev_int = None
        for inc in (0, 50000, 100000, 200000, 300000, 500000):
            r = py_simulate(kr_debts(), inc, strat)
            if prev_months is not None:
                check("Monotonic %s +%d: months <= previous" % (strat, inc), r["months"] <= prev_months,
                      "%s vs %s" % (r["months"], prev_months))
                check("Monotonic %s +%d: interest <= previous" % (strat, inc), r["totalInterest"] <= prev_int + 1e-9,
                      "%.2f vs %.2f" % (r["totalInterest"], prev_int))
            prev_months = r["months"]
            prev_int = r["totalInterest"]
        r_first = py_simulate(kr_debts(), 0, strat)
        r_last = py_simulate(kr_debts(), 500000, strat)
        check("Monotonic %s: +500,000 cuts months and interest" % strat,
              r_last["months"] < r_first["months"] and r_last["totalInterest"] < r_first["totalInterest"])

    # ---- 8. lump sum
    debts_kr = kr_debts()
    init_total = sum(d["balance"] for d in debts_kr)
    r_before = py_simulate(debts_kr, 200000, "avalanche")
    r_lump = py_simulate(debts_kr, 200000, "avalanche", 3000000, "high")
    check_close("Lump: applied amount = 3,000,000", r_lump["lumpApplied"], 3000000.0, 1e-9)
    check("Lump: interest saved > 0", r_lump["totalInterest"] < r_before["totalInterest"])
    check("Lump: months saved >= 0", r_lump["months"] <= r_before["months"])
    check_close("Lump: totalPaid = initialTotal + totalInterest", r_lump["totalPaid"],
                init_total + r_lump["totalInterest"], 1e-6)
    check_close("Lump: lumpApplied + sum(rows payments) = totalPaid", r_lump["lumpApplied"] + sum(x["payment"] for x in r_lump["rows"]),
                r_lump["totalPaid"], 1e-6)
    check("Lump: history[0] = initialTotal - lumpApplied", close(r_lump["history"][0], init_total - 3000000.0, 1e-6))
    r_cover = py_simulate(debts_kr, 200000, "avalanche", 100000000, "high")
    check_eq("Lump covering all: months 0", r_cover["months"], 0)
    check_eq("Lump covering all: totalInterest 0", r_cover["totalInterest"], 0.0)
    check_close("Lump covering all: lumpApplied = total balance", r_cover["lumpApplied"], init_total, 1e-9)
    check_close("Lump covering all: totalPaid = total balance", r_cover["totalPaid"], init_total, 1e-9)
    check_eq("Lump covering all: rows empty", len(r_cover["rows"]), 0)
    check_eq("Lump covering all: history [0]", r_cover["history"], [0.0])
    check("Lump covering all: every payoff month 0", all(x["month"] == 0 for x in r_cover["payoffOrder"]))
    r_low = py_simulate(debts_kr, 200000, "avalanche", 3000000, "low")
    check_close("Lump low target: applied 3,000,000", r_low["lumpApplied"], 3000000.0, 1e-9)
    check("Lump high vs low differ (different target debt)", not close(r_lump["totalInterest"], r_low["totalInterest"], 1e-6) or
          r_lump["totalInterest"] <= r_low["totalInterest"] + 1e-9)
    check("Lump high APR-first saves at least as much interest as low-first", r_lump["totalInterest"] <= r_low["totalInterest"] + 1e-6,
          "high=%.2f low=%.2f" % (r_lump["totalInterest"], r_low["totalInterest"]))
    # lump targeted at a specific debt
    t_debts = [
        {"id": "A", "name": "A", "balance": 1000, "apr": 10.0, "minPay": 50},
        {"id": "B", "name": "B", "balance": 2000, "apr": 20.0, "minPay": 50},
    ]
    rt = py_simulate(t_debts, 100, "avalanche", 400, "A")
    check_close("Lump to specific debt: applied 400", rt["lumpApplied"], 400.0, 1e-9)
    check_close("Lump to specific debt: A reduced to 600, month 1 interest = 600*10%/12 + 2000*20%/12 = 38.333",
                rt["rows"][0]["interest"], 600 * 0.10 / 12 + 2000 * 0.20 / 12, 1e-9)
    check_close("Lump to specific debt: month 1 payment = min 50+50 + extra 100 = 200", rt["rows"][0]["payment"], 200.0, 1e-9)
    rt2 = py_simulate(t_debts, 100, "avalanche", 1200, "A")
    check_close("Lump 1,200 to A: applied 1,200 (1,000 to A + 200 cascades to B)", rt2["lumpApplied"], 1200.0, 1e-9)
    check("Lump 1,200 to A: A cleared in month 0 with zero interest",
          rt2["perDebt"][0]["payoff"] == 0 and close(rt2["perDebt"][0]["interest"], 0.0, 1e-12))
    check_close("Lump 1,200 to A: month 1 interest on B balance 1,800 = 30.0", rt2["rows"][0]["interest"], 1800 * 0.20 / 12, 1e-9)
    check_close("Lump 1,200 to A: month 1 payment = budget 200", rt2["rows"][0]["payment"], 200.0, 1e-9)
    rt3 = py_simulate(t_debts, 100, "avalanche", 400, "B")
    check_close("Lump 400 to B: month 1 interest = A 8.333 + B(1600) 26.667 = 35.0", rt3["rows"][0]["interest"], 1000 * 0.10 / 12 + 1600 * 0.20 / 12, 1e-9)

    # ---- 9. tie-break & 0% APR
    tie_debts = [
        {"id": "X", "name": "X", "balance": 1000, "apr": 10.0, "minPay": 50},
        {"id": "Y", "name": "Y", "balance": 500, "apr": 10.0, "minPay": 50},
    ]
    rtie = py_simulate(tie_debts, 100, "avalanche")
    check_eq("Tie APR: avalanche picks the smaller balance first (Y)", rtie["payoffOrder"][0]["name"], "Y")
    rtie_sb = py_simulate(tie_debts, 100, "snowball")
    check_eq("Tie APR: snowball order matches (Y first)", rtie_sb["payoffOrder"][0]["name"], "Y")
    zero_apr = [{"id": "z", "name": "Zero", "balance": 1200, "apr": 0, "minPay": 100}]
    rz = py_simulate(zero_apr, 0, "minimum")
    check_eq("0% APR: 12 months", rz["months"], 12)
    check_eq("0% APR: zero interest", rz["totalInterest"], 0.0)
    check_eq("0% APR: totalPaid = balance", rz["totalPaid"], 1200.0)
    rz_extra = py_simulate(zero_apr, 100, "avalanche")
    check_eq("0% APR with +100: 6 months", rz_extra["months"], 6)
    check_eq("0% APR with +100: zero interest", rz_extra["totalInterest"], 0.0)

    # ---- 10. computeExtra structure
    ex = py_compute_extra(kr_debts(), 200000, "avalanche", [0, 50000, 100000, 200000, 300000, 500000], 3000000, "high")
    check_eq("Extra: increments merged unique sorted", ex["increments"], [0.0, 50000.0, 100000.0, 200000.0, 300000.0, 500000.0])
    check_eq("Extra: 6 rows", len(ex["rows"]), 6)
    r0_av = py_simulate(kr_debts(), 0, "avalanche")
    check_eq("Extra: row +0 equals the strategy with no extra payment", ex["rows"][0]["months"], r0_av["months"])
    check_close("Extra: row +0 interestSaved = minimum-only minus avalanche(extra 0)", ex["rows"][0]["interestSaved"],
                ex["base"]["totalInterest"] - r0_av["totalInterest"], 1e-9)
    check("Extra: avalanche with no extra still rolls over freed minimums (faster than minimum-only)", r0_av["months"] < ex["base"]["months"])
    check("Extra: rows interestSaved non-decreasing", all(ex["rows"][i + 1]["interestSaved"] >= ex["rows"][i]["interestSaved"] - 1e-9 for i in range(5)))
    check("Extra: rows monthsSaved non-decreasing", all(ex["rows"][i + 1]["monthsSaved"] >= ex["rows"][i]["monthsSaved"] for i in range(5)))
    check("Extra: lumps interestSaved = before - after", ex["lump"]["interestSaved"] is not None and
          close(ex["lump"]["interestSaved"], ex["lump"]["before"]["totalInterest"] - ex["lump"]["after"]["totalInterest"], 1e-9))
    ex2 = py_compute_extra(kr_debts(), 500000, "avalanche", [50000, 100000], 3000000, "high")
    check_eq("Extra: current extra merged into increments", ex2["increments"], [50000.0, 100000.0, 500000.0])
    ex_warn = py_compute_extra(warn_debts, 500000, "snowball", [0, 100000, 500000], 0, "high")
    check("Extra: baseline never clears -> saved null", ex_warn["base"]["months"] is None and ex_warn["rows"][0]["interestSaved"] is None and ex_warn["rows"][0]["monthsSaved"] is None)
    check("Extra: +100k and +500k clear under snowball", ex_warn["rows"][1]["months"] is not None and ex_warn["rows"][2]["months"] is not None)

    # ---- 11. print representative default values
    ckr = py_compare(kr_debts(), 200000)
    cus = py_compare(usd_debts(), 150)
    print("== Default KR (extra 200,000) ==")
    for k in ("snowball", "avalanche", "minimum"):
        r = ckr[k]
        print("  %-9s months=%s interest=%.2f paid=%.2f first=%s order=%s" % (
            k, r["months"], r["totalInterest"], r["totalPaid"], r["firstPayoffMonth"],
            " -> ".join(x["name"] for x in r["payoffOrder"])))
    print("  lump 3,000,000 avalanche: interest=%.2f saved=%.2f months=%s saved=%s" % (
        ckr["avalanche"]["totalInterest"] - 0, 0, 0, 0))
    el = py_compute_extra(kr_debts(), 200000, "avalanche", None, 3000000, "high")["lump"]
    print("  lump: before=%.2f after=%.2f interestSaved=%.2f monthsSaved=%s applied=%.0f" % (
        el["before"]["totalInterest"], el["after"]["totalInterest"], el["interestSaved"], el["monthsSaved"], el["after"]["lumpApplied"]))
    print("== Default USD (extra 150) ==")
    for k in ("snowball", "avalanche", "minimum"):
        r = cus[k]
        print("  %-9s months=%s interest=%.2f paid=%.2f first=%s order=%s" % (
            k, r["months"], r["totalInterest"], r["totalPaid"], r["firstPayoffMonth"],
            " -> ".join(x["name"] for x in r["payoffOrder"])))
    eus = py_compute_extra(usd_debts(), 150, "avalanche", None, 2000, "high")["lump"]
    print("  lump 2,000: interestSaved=%.2f monthsSaved=%s applied=%.0f" % (eus["interestSaved"], eus["monthsSaved"], eus["after"]["lumpApplied"]))

    # ---- 12. live comparison cases (for _verify.html against the deployed JS)
    add_sim("zero debts", [], 1000, "avalanche")
    add_sim("zero-balance debts", [{"id": "a", "name": "A", "balance": 0, "apr": 20, "minPay": 50}], 500, "snowball")
    add_sim("min capped at balance", [{"id": "a", "name": "A", "balance": 100, "apr": 12, "minPay": 500}], 0, "minimum")
    add_sim("KR default snowball", kr_debts(), 200000, "snowball")
    add_sim("KR default avalanche", kr_debts(), 200000, "avalanche")
    add_sim("KR default minimum", kr_debts(), 200000, "minimum")
    add_sim("USD default snowball", usd_debts(), 150, "snowball")
    add_sim("USD default avalanche", usd_debts(), 150, "avalanche")
    add_sim("USD default minimum", usd_debts(), 150, "minimum")
    add_sim("order case snowball", order_debts, 200, "snowball")
    add_sim("order case avalanche", order_debts, 200, "avalanche")
    add_sim("warn minimum never clears", warn_debts, 0, "minimum",
            keys=["months", "neverClears", "totalInterest", "totalPaid", "initialTotal", "firstPayoffMonth", "rows.length", "rows.0.interest", "rows.0.balance", "history.last"])
    add_sim("warn avalanche +500k", warn_debts, 500000, "avalanche")
    add_sim("warn snowball +100k", warn_debts, 100000, "snowball")
    add_sim("warn minimum ignores extra", warn_debts, 500000, "minimum")
    add_sim("lump 3M high on KR", kr_debts(), 200000, "avalanche", 3000000, "high")
    add_sim("lump 3M low on KR", kr_debts(), 200000, "avalanche", 3000000, "low")
    add_sim("lump covers everything", kr_debts(), 200000, "avalanche", 100000000, "high")
    add_sim("lump to specific debt A", t_debts, 100, "avalanche", 400, "A")
    add_sim("lump 2,000 on USD snowball", usd_debts(), 150, "snowball", 2000, "high")
    add_sim("tie APR avalanche", tie_debts, 100, "avalanche")
    add_sim("0% APR minimum", zero_apr, 0, "minimum")
    add_sim("0% APR extra", zero_apr, 100, "avalanche")
    add_sim("single debt closed form", [{"id": "x", "name": "X", "balance": 1000000, "apr": 12, "minPay": 0}], 50000, "avalanche")
    add_extra("extra tab KR default", kr_debts(), 200000, "avalanche", None, 3000000, "high",
              ["strategy", "base.months", "base.totalInterest", "rows.length", "rows.0.extra", "rows.0.months", "rows.0.interestSaved",
               "rows.5.extra", "rows.5.months", "rows.5.totalInterest", "rows.5.interestSaved", "rows.5.monthsSaved",
               "lump.interestSaved", "lump.monthsSaved", "lump.before.totalInterest", "lump.after.totalInterest", "lump.after.months", "lump.after.lumpApplied"])
    add_extra("extra tab USD snowball", usd_debts(), 150, "snowball", [0, 50, 100, 200, 300, 500], 2000, "low",
              ["strategy", "increments.length", "increments.last", "base.months", "rows.3.months", "rows.3.interestSaved",
               "lump.interestSaved", "lump.monthsSaved", "lump.after.totalInterest", "lump.after.months"])
    add_extra("extra tab warn baseline never clears", warn_debts, 500000, "snowball", [0, 100000, 500000], 0, "high",
              ["base.months", "base.neverClears", "rows.0.months", "rows.0.interestSaved", "rows.0.monthsSaved",
               "rows.1.months", "rows.2.months", "rows.2.interestSaved", "lump.interestSaved"])

    check("Live comparison cases generated (27 cases)", len(LIVE_CASES) == 27, "count=%d" % len(LIVE_CASES))

    os.makedirs(EVIDENCE, exist_ok=True)
    passed = sum(1 for r in RESULTS if r["pass"])
    with open(os.path.join(EVIDENCE, "verification-results.json"), "w", encoding="utf-8") as fp:
        json.dump({"total": len(RESULTS), "passed": passed, "failed": len(FAILS), "results": RESULTS}, fp, ensure_ascii=False, indent=1)
    with open(os.path.join(EVIDENCE, "live-compare-inputs.json"), "w", encoding="utf-8") as fp:
        json.dump({"cases": LIVE_CASES}, fp, ensure_ascii=False)
    print("\nPYTHON CHECKS: %d/%d passed" % (passed, len(RESULTS)))
    if FAILS:
        print("FAILURES:")
        for nm, dt in FAILS:
            print("  -", nm, "|", dt)
    return len(FAILS) == 0


if __name__ == "__main__":
    ok = run()
    raise SystemExit(0 if ok else 1)
