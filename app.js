/* =====================================================================
 * Debt Payoff Snowball vs. Avalanche Lab — app.js
 *   #compare   Snowball (smallest balance) vs. Avalanche (highest APR) vs. Minimum only
 *   #extra     Extra monthly payment sensitivity + one-time lump-sum payoff
 *   #schedule  Month-by-month payoff schedule + CSV export
 *   #report    Scenario summary, saved scenarios, share link, one-page print / PDF
 * Static, no server. Everything runs in the browser; inputs stay in localStorage.
 * ===================================================================== */
(function () {
  'use strict';

  /* =====================================================================
   * 1. Constants & default sample data
   * ===================================================================== */

  var TAB_IDS = ['compare', 'extra', 'schedule', 'report'];
  var DEFAULT_LANG = 'en';
  var STORE_LANG = 'dpl-v1-lang';
  var STORE_THEME = 'dpl-v1-theme';
  var STORE_CUR = 'dpl-v1-cur';
  var STORE_INPUTS = 'dpl-v1-inputs';
  var STORE_SC = 'dpl-v1-scenarios';
  var PAGE_URL = 'https://come0100-jpg.github.io/debt-payoff-lab/';
  var MAX_SCENARIOS = 8;
  var MAX_DEBTS = 12;
  var MAX_MONTHS = 1200;
  var EPS = 0.005;
  var MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  function DEFAULTS_KRW() {
    return {
      debts: [
        { id: 'd1', name: '신용카드', balance: 3200000, apr: 19.9, minPay: 100000 },
        { id: 'd2', name: '카드론', balance: 2000000, apr: 15.5, minPay: 70000 },
        { id: 'd3', name: '자동차 할부', balance: 8000000, apr: 6.5, minPay: 250000 },
        { id: 'd4', name: '학자금 대출', balance: 6000000, apr: 2.4, minPay: 60000 },
        { id: 'd5', name: '신용대출', balance: 15000000, apr: 5.2, minPay: 320000 }
      ],
      extra: 200000,
      lump: 3000000
    };
  }
  function DEFAULTS_USD() {
    return {
      debts: [
        { id: 'd1', name: 'Credit card', balance: 6400, apr: 22.9, minPay: 190 },
        { id: 'd2', name: 'Store card', balance: 2600, apr: 26.9, minPay: 80 },
        { id: 'd3', name: 'Auto loan', balance: 11500, apr: 6.9, minPay: 320 },
        { id: 'd4', name: 'Student loan', balance: 3800, apr: 4.5, minPay: 95 },
        { id: 'd5', name: 'Personal loan', balance: 9400, apr: 9.5, minPay: 225 }
      ],
      extra: 150,
      lump: 2000
    };
  }
  function defaultsFor(cur) { return cur === 'USD' ? DEFAULTS_USD() : DEFAULTS_KRW(); }
  function incrementsFor(cur) { return cur === 'USD' ? [0, 50, 100, 200, 300, 500] : [0, 50000, 100000, 200000, 300000, 500000]; }

  /* =====================================================================
   * 2. Strings (EN / KR)
   * ===================================================================== */

  var STR = {
    skipLink: ['Skip to content', '본문으로 건너뛰기'],
    brand: ['Debt Payoff Lab', '부채 상환 랩'],
    brandTag: ['Snowball vs. Avalanche · Extra · Schedule', '눈덩이 vs 눈사태 · 추가 상환 · 스케줄'],
    themeDark: ['Dark', '다크'],
    themeLight: ['Light', '라이트'],
    curKRW: ['₩ KRW', '₩ 원'],
    curUSD: ['$ USD', '$ 달러'],
    heroKicker: ['Snowball · Avalanche · Minimum only · Extra payments · Lump sum', '눈덩이 · 눈사태 · 최소 납입만 · 추가 상환 · 일시 상환'],
    heroTitle: ['Snowball or avalanche? See when every debt hits zero and how much interest you save.', '눈덩이로 갚을까, 눈사태로 갚을까? 모든 빚이 0원 되는 시점과 아끼는 이자를 한눈에.'],
    heroSub: ['Enter your credit cards, loans and student loans — balance, APR and minimum payment. Compare snowball (smallest balance first), avalanche (highest APR first) and minimum-only side by side: payoff date, total interest, interest saved and months cut. Then test extra monthly payments and a lump sum, read the month-by-month schedule, export CSV and print a one-page report.', '신용카드·대출·학자금의 잔액, 연이자율, 최소 납입액을 입력하세요. 눈덩이(소액부터)·눈사태(고금리부터)·최소 납입만 세 전략의 완납 예정일, 총이자, 절감액, 단축 개월을 나란히 비교하고 추가 월 상환액과 일시 목돈 상환 효과, 월별 상환 스케줄, CSV, 1페이지 리포트까지 확인해 보세요.'],
    heroChip1: ['Snowball vs. Avalanche vs. Minimum only', '눈덩이 vs 눈사태 vs 최소 납입만'],
    heroChip2: ['Extra payment & lump-sum sensitivity', '추가 상환·일시 상환 민감도'],
    heroChip3: ['Monthly schedule · CSV · one-page PDF report', '월별 스케줄 · CSV · 1페이지 PDF 리포트'],
    heroNotice: ['Results are educational estimates based on the balances, rates and payments you enter. They are not a loan quote, payoff statement or financial advice.', '결과는 입력한 잔액·금리·납입액을 바탕으로 한 참고용 추정치이며, 대출 견적·상환 안내서·재무 조언이 아닙니다.'],

    tab1Name: ['Snowball vs. Avalanche', '눈덩이 vs 눈사태'],
    tab1Sub: ['Compare 3 strategies', '3가지 전략 비교'],
    tab2Name: ['Extra & Lump Sum', '추가 상환·일시 상환'],
    tab2Sub: ['Sensitivity & lump sum', '민감도·목돈 상환'],
    tab3Name: ['Monthly Schedule', '월별 스케줄'],
    tab3Sub: ['Table & CSV', '표·CSV'],
    tab4Name: ['Report & Save', '리포트·저장'],
    tab4Sub: ['Scenarios · share · PDF', '시나리오·공유·PDF'],

    /* ---- Tab 1 ---- */
    cmpTitle: ['Debts, extra payment and the three strategies', '부채·추가 상환액·3가지 전략'],
    cmpLead: ['List every debt with its balance, APR and minimum monthly payment, then enter how much extra you can pay each month. The calculator runs three payoff plans month by month: snowball puts the extra on the smallest balance, avalanche puts it on the highest APR, and minimum-only pays just the minimums. When a debt is paid off, its minimum payment rolls into the next target, so your monthly total never drops until everything is cleared.', '부채마다 잔액·연이자율·월 최소 납입액을 입력하고, 매달 더 낼 수 있는 추가 상환액을 적어 주세요. 세 가지 상환 계획을 한 달씩 계산합니다. 눈덩이는 잔액이 가장 작은 빚에, 눈사태는 금리가 가장 높은 빚에 추가 상환금을 넣고, 최소 납입만은 최소 납입액만 냅니다. 한 빚이 다 갚기면 그 최소 납입액이 다음 대상으로 넘어가, 전부 갚을 때까지 매달 내는 총액은 줄지 않습니다.'],
    cmpInputTitle: ['Your debts', '내 부채 목록'],
    cmpCurLabel: ['Currency (header button)', '통화 (상단 버튼)'],
    cmpCurNote: ['— display unit only; no exchange-rate conversion.', '— 표시 단위만 바뀌며 환율 환산은 하지 않습니다.'],
    cmpDebtHint: ['Enter one row per credit card, loan or student loan. Minimum payment = the amount the lender requires every month (for a Korean credit card, usually about 10% of the statement; for a US card, often 1–3% of the balance plus interest).', '신용카드·대출·학자금을 항목마다 한 줄로 입력하세요. 월 최소 납입액은 금융사가 매달 요구하는 금액입니다(국내 신용카드는 보통 결제대금의 10% 수준, 미국 카드는 잔액의 1~3%에 이자를 더한 수준).'],
    debtRowLabel: ['Debt {n}', '부채 {n}'],
    debtNameLabel: ['Name', '이름'],
    debtBalLabel: ['Balance', '남은 잔액'],
    debtAprLabel: ['APR (%)', '연이자율 (%)'],
    debtMinLabel: ['Minimum / month', '월 최소 납입액'],
    debtRemove: ['Remove', '삭제'],
    debtAdd: ['＋ Add a debt', '＋ 부채 추가'],
    debtSample: ['Load sample debts', '샘플 부채 불러오기'],
    debtClear: ['Clear all', '전체 지우기'],
    debtEmpty: ['No debts yet. Add a loan or credit card, or load the sample.', '아직 부채가 없습니다. 부채를 추가하거나 샘플을 불러오세요.'],
    debtDefaultName: ['Debt', '대출'],
    maxDebtsToast: ['You can list up to 12 debts.', '부채는 최대 12개까지 입력할 수 있습니다.'],
    cmpExtraHead: ['Extra monthly payment', '월 추가 상환액'],
    cmpExtraLabel: ['Extra monthly payment', '월 추가 상환액'],
    cmpExtraHint: ['Anything you can add on top of the minimums every month. It goes to the target debt of each strategy — the smallest balance (snowball) or the highest APR (avalanche) — and to the next debt once that one is gone.', '매달 최소 납입액 위에 더 낼 수 있는 금액입니다. 눈덩이는 잔액이 가장 작은 빚에, 눈사태는 금리가 가장 높은 빚에 넣고, 그 빚이 다 갚기면 다음 빚으로 넘어갑니다.'],
    miniSummaryTpl: ['Total balance {bal} · minimums {min}/mo · monthly budget {budget}', '총 잔액 {bal} · 월 최소 납입 {min} · 월 총 상환 {budget}'],
    resultBadge: ['RESULT', '결과'],
    cmpResultTitle: ['Best strategy on this debt list', '이 부채 목록의 최적 전략'],
    cmpBestLabelTpl: ['Total interest — {name}', '{name} — 총 이자'],
    cmpStatusSavedTpl: ['vs. minimum only: saves {int} · {months} earlier', '최소 납입만 대비: 이자 {int} 절약 · {months} 단축'],
    cmpStatusBaseNever: ['Minimum-only never clears at these payments — this plan is debt-free in {months}', '최소 납입만으로는 갚이지 않습니다 — 이 계획은 {months} 만에 완납'],
    cmpStatusNoExtra: ['Extra payment is 0 — all three strategies match. Add an extra payment to compare.', '추가 상환액이 0이라 세 전략이 같습니다. 추가 상환액을 넣으면 차이가 나타납니다.'],
    cmpNoDebtNote: ['Add a debt to see the comparison.', '부채를 추가하면 비교가 시작됩니다.'],
    cmpDebtFreeNote: ['All balances are 0 — you are already debt-free!', '모든 잔액이 0원 — 이미 빚이 없습니다!'],
    optSnowball: ['Snowball', '눈덩이'],
    optAvalanche: ['Avalanche', '눈사태'],
    optMinimum: ['Minimum only', '최소 납입만'],
    optSnowballSub: ['Smallest balance first', '소액부터'],
    optAvalancheSub: ['Highest APR first', '고금리부터'],
    optMinimumSub: ['No extra payment', '추가 상환 없음'],
    cellMonths: ['Payoff time', '완납까지'],
    cellInterest: ['Total interest', '총 이자'],
    cellPaid: ['Total paid', '총 상환액'],
    winBadge: ['Lowest interest', '최저 이자'],
    cmpDateTpl: ['Debt-free by {date}', '완납 예정 {date}'],
    cmpFirstTpl: ['First cleared: {name} ({m})', '첫 완납: {name} ({m})'],
    monthsTpl: ['{n} mo', '{n}개월'],
    neverClears: ['Never at this payment', '이 납입액으로는 갚이지 않음'],
    neverClearsShort: ['Never', '불가'],
    hlAvalancheVsMin: ['Avalanche vs. minimum only — interest saved', '눈사태 vs 최소 납입만 — 아끼는 이자'],
    hlAvalancheMonths: ['Avalanche vs. minimum only — time saved', '눈사태 vs 최소 납입만 — 단축 기간'],
    hlSnowballVsMin: ['Snowball vs. minimum only — interest saved', '눈덩이 vs 최소 납입만 — 아끼는 이자'],
    hlSnowballMonths: ['Snowball vs. minimum only — time saved', '눈덩이 vs 최소 납입만 — 단축 기간'],
    hlSnowballExtraCost: ['Snowball costs extra interest vs. avalanche', '눈덩이 vs 눈사태 — 추가 이자'],
    hlFirstWinTpl: ['Snowball clears its first debt in {sb} (avalanche: {av}). That early win costs {cost} extra in interest.', '눈덩이는 첫 부채를 {sb}에 완납합니다(눈사태: {av}). 이 빠른 성과의 대가는 추가 이자 {cost}입니다.'],
    hlFirstSameTpl: ['Snowball and avalanche clear their first debt at the same time ({m}) — the smallest balance is also the highest APR.', '눈덩이와 눈사태의 첫 완납 시점이 같습니다({m}) — 가장 작은 잔액이 가장 높은 금리입니다.'],
    hlFirstAheadTpl: ['Avalanche clears its first debt in {av}, earlier than snowball ({sb}).', '눈사태가 첫 부채를 {av}에 완납해 눈덩이({sb})보다 빠릅니다.'],
    cmpWarnHead: ['Payment warning', '납입 경고'],
    cmpWarnDebtTpl: ['{name} — the minimum {min}/mo is not enough to cover this month\'s interest ({int}). With minimum payments alone this balance never shrinks (or grows).', '{name} — 월 최소 납입액 {min}이(가) 이번 달 이자({int})보다 적거나 같아 최소 납입만으로는 잔액이 줄지 않습니다(오히려 늘 수 있음).'],
    cmpNoExtraNote: ['Extra payment is 0. Snowball and avalanche still roll the minimums of paid-off debts into the next target, but adding an extra monthly payment is what moves the payoff date and saves the most interest.', '추가 상환액이 0이라, 지금 차이는 다 갚은 빚의 최소 납입액을 다음 빚으로 넘기는 효과뿐입니다. 월 추가 상환액을 넣으면 완납 시점이 당겨지고 이자가 크게 줄어듭니다.'],
    copyResultBtn: ['Copy result', '결과 복사'],
    copyOk: ['Copied', '복사했습니다'],
    copyFailMsg: ['Could not copy — please copy manually.', '복사하지 못했습니다. 직접 복사해 주세요.'],
    cmpResNote: ['How it is calculated: every month each debt is charged interest = balance × APR ÷ 12, then its minimum payment is applied. With snowball or avalanche, the extra payment (plus the minimums freed by debts already paid off) is then sent to the next target — smallest balance first for snowball, highest APR first for avalanche. Minimum-only never sends the extra and does not roll over freed minimums. Any payment is capped at the remaining balance, so the last payment on a debt is smaller. The schedule stops when every balance reaches 0. Rates and minimum payments are treated as fixed.', '계산 방식: 매달 각 부채에 이자 = 잔액 × 연이자율 ÷ 12를 부과한 뒤 최소 납입액을 냅니다. 눈덩이·눈사태는 추가 상환액과 이미 갚은 부채에서 풀린 최소 납입액을 전략 순서대로 다음 대상(눈덩이는 잔액 최소, 눈사태는 금리 최고)에 넣습니다. 최소 납입만은 추가 상환액도, 풀린 최소 납입액의 재배분도 하지 않습니다. 납입액은 남은 잔액을 넘지 않아 마지막 납입액은 더 적을 수 있습니다. 모든 잔액이 0원이 되면 계산이 끝나며, 금리와 최소 납입액은 고정으로 봅니다.'],
    chartTitle: ['Remaining balance over time', '시간에 따른 남은 잔액'],
    chartSub: ['Total balance at the end of each month — snowball vs. avalanche vs. minimum-only (months on the horizontal axis)', '매월 말 총 잔액 — 눈덩이 vs 눈사태 vs 최소 납입만 (가로축: 개월)'],
    legendMinimum: ['Minimum only', '최소 납입만'],
    legendSnowball: ['Snowball', '눈덩이'],
    legendAvalanche: ['Avalanche', '눈사태'],
    orderTitle: ['Payoff order by debt', '부채별 완납 순서'],
    orderSub: ['When each debt reaches 0 under snowball and avalanche, with your current extra payment — and how much interest each debt costs under each strategy.', '현재 추가 상환액 기준으로 눈덩이·눈사태에서 각 부채가 0원이 되는 시점과, 전략별로 그 부채에 붙는 이자입니다.'],
    thDebt: ['Debt', '부채'],
    thBalance: ['Balance', '잔액'],
    thApr: ['APR', '금리'],
    thMin: ['Min / mo', '최소 납입'],
    thSnowballPayoff: ['Snowball payoff', '눈덩이 완납'],
    thAvalanchePayoff: ['Avalanche payoff', '눈사태 완납'],
    thSnowballInterest: ['Snowball interest', '눈덩이 이자'],
    thAvalancheInterest: ['Avalanche interest', '눈사태 이자'],
    thTotal: ['Total', '합계'],
    orderPaidNote: ['“0 mo” means the debt was cleared right away by a payment larger than its balance (for example when the smallest debt is smaller than one extra payment).', '‘0개월’은 잔액보다 큰 납입액으로 바로 갚힌 경우입니다(예: 가장 작은 부채가 한 달 추가 상환액보다 작을 때).'],
    toolPayLoanBox: ['Also comparing repayment methods (equal principal & interest, equal principal, bullet) or savings rates?', '상환 방식(원리금균등·원금균등·만기일시)이나 예적금 금리도 비교해 볼까요?'],
    toolCompoundBox: ['Want to see what the interest you save could grow to if you invested it instead?', '아낀 이자를 투자한다면 얼마까지 불어날까요?'],
    toolSubsBox: ['Looking for money for the extra payment? Audit subscriptions and fixed costs first.', '추가 상환 재원을 만들려면 구독료·고정비부터 점검해 보세요.'],

    /* ---- Tab 2 ---- */
    exTitle: ['What does each extra payment do? Extra monthly payment & lump-sum effects', '추가로 얼마를 더 내면? 월 추가 상환·일시 상환 효과'],
    exLead: ['See how paying a little more every month moves the payoff date and cuts interest, and what a one-time lump sum now does to the same debts. Both use the debts and extra payment from the first tab.', '매달 조금 더 내면 완납 시점이 얼마나 당겨지고 이자가 얼마나 줄어드는지, 지금 목돈을 한 번 넣으면 어떤 효과가 있는지 확인해 보세요. 둘 다 1번 탭의 부채와 추가 상환액을 사용합니다.'],
    exSensTitle: ['Monthly extra-payment sensitivity', '월 추가 상환 민감도'],
    exStrategyLabel: ['Strategy used for this tab', '이 탭에서 쓸 전략'],
    exStrategyHint: ['Both the sensitivity table and the lump-sum simulation allocate money with this strategy.', '민감도 표와 일시 상환 시뮬레이션 모두 이 전략으로 돈을 배분합니다.'],
    exSensNote: ['Each row adds that amount every month on top of the minimums. Savings and time cut are compared with paying only the minimums (no extra, no rollover).', '각 행은 최소 납입액 위에 매달 그 금액을 더 냈을 때입니다. 절감액과 단축 기간은 최소 납입만(추가 0, 재배분 없음)과 비교합니다.'],
    thExtra: ['Extra / month', '월 추가 상환'],
    thPayoffTime: ['Payoff time', '완납까지'],
    thPayoffDate: ['Debt-free by', '완납 예정'],
    thInterest: ['Total interest', '총 이자'],
    thIntSaved: ['Interest saved', '이자 절감'],
    thMonthsSaved: ['Time saved', '단축 기간'],
    exCurrentTag: ['Current', '현재'],
    exSensBaseTpl: ['Minimum only (no extra): {months} · total interest {int}', '최소 납입만(추가 0): {months} · 총 이자 {int}'],
    exSensBaseNever: ['Minimum only (no extra): never clears at these payments', '최소 납입만(추가 0): 이 납입액으로는 갚이지 않음'],
    exLumpTitle: ['One-time lump-sum payoff', '일시 목돈 상환'],
    exLumpAmountLabel: ['Lump sum available now', '지금 바로 넣을 수 있는 목돈'],
    exLumpAmountHint: ['Applied once before the first month, on top of your regular monthly plan.', '첫 달 시작 전에 한 번만 넣는 금액입니다. 매달 납입 계획은 그대로입니다.'],
    exLumpTargetLabel: ['Apply it to', '적용 대상'],
    exLumpTargetHigh: ['Highest APR first', '고금리부터'],
    exLumpTargetLow: ['Smallest balance first', '소액부터'],
    exLumpTargetHint: ['Pick “Highest APR first” to cut the most interest, or a specific debt to wipe it out.', '이자를 가장 많이 줄이려면 ‘고금리부터’, 특정 빚을 없애려면 그 부채를 고르세요.'],
    exLumpNote: ['A lump sum lowers the balance immediately. Your monthly budget (minimums + extra) stays the same, so the extra money keeps working on the remaining debts and the payoff finishes even earlier.', '목돈을 넣으면 잔액이 바로 줄어듭니다. 매달 내는 총액(최소 납입 + 추가 상환)은 그대로라, 남은 부채에 계속 작용해 완납이 더 빨라집니다.'],
    exLumpResultTitle: ['Lump-sum effect', '일시 상환 효과'],
    exLumpTopLabel: ['Interest saved with the lump sum', '목돈 상환으로 아끼는 이자'],
    exLumpTopSubTpl: ['Payoff {before} → {after} · {saved} earlier', '완납 {before} → {after} · {saved} 단축'],
    exLumpTopSubSame: ['At this amount the lump sum does not change the result — try a larger amount.', '이 금액으로는 결과가 달라지지 않습니다. 금액을 키워 보세요.'],
    exLumpZeroNote: ['Enter a lump-sum amount to see its effect. If it covers the whole balance, everything is paid off at once.', '목돈 금액을 입력하면 효과가 표시됩니다. 잔액 전체를 덮으면 한 번에 모두 갚습니다.'],
    exWithout: ['Without lump sum', '목돈 없이'],
    exWith: ['With lump sum', '목돈 넣으면'],
    lsResNote: ['“Without lump sum” is the selected strategy with your current monthly extra payment. “With lump sum” applies the lump sum in month 0 to the target order — highest APR first (or lowest balance first) and cascading to the next debt if it clears one — then runs the same monthly plan. Interest is charged monthly at APR ÷ 12.', '‘목돈 없이’는 현재 월 추가 상환액을 넣은 선택 전략의 결과입니다. ‘목돈 넣으면’은 0개월 차에 목돈을 대상 순서(고금리부터 또는 소액부터, 한 빚이 다 갚기면 다음 빚으로)대로 넣은 뒤 같은 월 납입 계획을 돌립니다. 이자는 매달 연이자율 ÷ 12로 부과합니다.'],
    exRowPayoff: ['Payoff time', '완납까지'],
    exRowDate: ['Debt-free by', '완납 예정'],
    exRowInterest: ['Total interest', '총 이자'],
    exRowPaid: ['Total paid', '총 상환액'],
    exSavedInterest: ['Interest saved', '아끼는 이자'],
    exSavedMonths: ['Time saved', '단축 기간'],
    exChartTitle: ['Balance: without vs. with the lump sum', '잔액 곡선: 목돈 없이 vs 목돈 넣으면'],
    exChartSubTpl: ['{strategy} strategy · extra {extra}/mo · lump sum {lump}', '{strategy} 전략 · 월 추가 {extra} · 목돈 {lump}'],

    /* ---- Tab 3 ---- */
    schTitle: ['Monthly payoff schedule & CSV', '월별 상환 스케줄 & CSV'],
    schLead: ['Month by month: how much you pay, how much goes to principal and interest, the balance left, and which debt is paid off that month under the selected strategy.', '선택한 전략에서 달마다 얼마를 내고 그중 원금·이자가 얼마인지, 남은 잔액과 그 달에 완납되는 부채를 한 달씩 보여줍니다.'],
    schStrategyLabel: ['Strategy', '전략'],
    schExportLabel: ['Export', '내보내기'],
    schCsvBtn: ['⬇ Download CSV', '⬇ CSV 내려받기'],
    schCopyBtn: ['Copy CSV', 'CSV 복사'],
    schNote: ['The schedule uses the debts and the extra monthly payment from the first tab (a lump sum from the second tab is not included). “Paid off” shows the debt that reached 0 in that month.', '스케줄은 1번 탭의 부채와 월 추가 상환액을 기준으로 합니다(2번 탭의 일시 상환은 포함되지 않습니다). ‘완납 항목’은 그 달에 잔액이 0원이 된 부채입니다.'],
    schNever: ['At this payment the balance never reaches 0 (payment is less than or equal to the monthly interest). The table shows the first 1,200 months.', '이 납입액으로는 잔액이 0원이 되지 않습니다(납입액이 월 이자보다 적거나 같음). 표는 처음 1,200개월까지 보여줍니다.'],
    thSchMonth: ['No.', '회차'],
    thSchDate: ['Month', '납입 월'],
    thSchPayment: ['Payment', '납입액'],
    thSchPrincipal: ['Principal', '원금'],
    thSchInterest: ['Interest', '이자'],
    thSchBalance: ['Remaining', '남은 잔액'],
    thSchPaidOff: ['Paid off', '완납 항목'],
    schEmpty: ['No schedule to show — add a debt in the first tab.', '표시할 스케줄이 없습니다. 1번 탭에서 부채를 추가하세요.'],
    schSummaryTpl: ['{strategy}: {months} to debt-free ({date}) · total interest {int} · total paid {paid} · monthly budget {budget}', '{strategy}: {months} 만에 완납({date}) · 총 이자 {int} · 총 상환액 {paid} · 월 총 납입 {budget}'],
    schSummaryNeverTpl: ['{strategy}: never clears at this payment · the table shows the first {n} months', '{strategy}: 이 납입액으로는 갚이지 않음 · 표는 처음 {n}개월까지 표시'],
    csvCopied: ['CSV copied', 'CSV를 복사했습니다'],
    csvDownloaded: ['CSV downloaded', 'CSV를 내려받았습니다'],
    strSnowball: ['Snowball', '눈덩이'],
    strAvalanche: ['Avalanche', '눈사태'],
    strMinimum: ['Minimum only', '최소 납입만'],

    /* ---- Tab 4 ---- */
    rpPrintHead: ['Debt Payoff Report', '부채 상환 리포트'],
    rpPrintSub: ['Snowball vs. Avalanche Lab · educational estimate', '눈덩이 vs 눈사태 랩 · 참고용 추정치'],
    rpTitle: ['Scenario report, save & share', '시나리오 리포트·저장·공유'],
    rpLead: ['Review the whole plan on one page, save the current debts and extra payment as a scenario, compare up to 8 scenarios, copy a share link, export CSV or print a one-page PDF report.', '계획 전체를 한 페이지로 확인하고, 현재 부채와 추가 상환액을 시나리오로 저장해 최대 8개까지 비교하거나, 공유 링크 복사·CSV 내보내기·1페이지 PDF 인쇄를 할 수 있습니다.'],
    rpBlockSummary: ['Summary', '요약'],
    rpBlockCompare: ['Strategy comparison', '전략 비교'],
    rpBlockDebts: ['Debts', '부채 목록'],
    rpBlockActions: ['Save, share & print', '저장·공유·인쇄'],
    rpDateLabel: ['Report date', '작성일'],
    rpDebtCount: ['Debts', '부채 수'],
    rpTotalBalance: ['Total balance', '총 잔액'],
    rpMinTotal: ['Minimum payments / mo', '월 최소 납입 합계'],
    rpExtra: ['Extra payment / mo', '월 추가 상환액'],
    rpBudget: ['Monthly budget (minimums + extra)', '월 총 납입액 (최소 + 추가)'],
    rpWeightedApr: ['Weighted average APR', '가중평균 금리'],
    rpSnowball: ['Snowball — payoff / interest', '눈덩이 — 완납 / 이자'],
    rpAvalanche: ['Avalanche — payoff / interest', '눈사태 — 완납 / 이자'],
    rpMinimum: ['Minimum only — payoff / interest', '최소 납입만 — 완납 / 이자'],
    rpBest: ['Lowest-interest strategy', '이자 최소 전략'],
    rpSavedVsMin: ['Saved vs. minimum only', '최소 납입만 대비 절감'],
    rpSavedTpl: ['{int} interest · {months} earlier', '이자 {int} · {months} 단축'],
    rpFirstSnowball: ['Snowball first debt cleared', '눈덩이 첫 완납'],
    rpFirstAvalanche: ['Avalanche first debt cleared', '눈사태 첫 완납'],
    rpFirstTpl: ['{name} ({m})', '{name} ({m})'],
    thStrategy: ['Strategy', '전략'],
    thTotalPaid: ['Total paid', '총 상환액'],
    rpPrintBtn: ['🖨 Print / PDF', '🖨 인쇄 / PDF'],
    rpSummaryBtn: ['Copy summary', '요약 복사'],
    rpNamePh: ['e.g. Avalanche + 200,000', '예: 눈사태 + 20만 원'],
    rpSaveBtn: ['Save scenario', '시나리오 저장'],
    rpShareBtn: ['Copy share link', '공유 링크 복사'],
    rpShareHint: ['The share link carries your debts and extra payment inside the address itself — nothing is uploaded. Saved scenarios stay in this browser only.', '공유 링크에는 부채와 추가 상환액이 주소 안에 담기며 어디에도 업로드되지 않습니다. 저장한 시나리오는 이 브라우저에만 남습니다.'],
    rpSavedTitle: ['Saved scenarios', '저장한 시나리오'],
    rpSavedEmpty: ['No saved scenarios yet. Enter a name and press “Save scenario”.', '저장한 시나리오가 없습니다. 이름을 입력하고 [시나리오 저장]을 누르세요.'],
    rpCompareTitle: ['Saved scenario comparison', '저장한 시나리오 비교'],
    rpCompareEmpty: ['Save at least one scenario to see the comparison table.', '시나리오를 하나 이상 저장하면 비교표가 표시됩니다.'],
    scLoad: ['Load', '불러오기'],
    scDelete: ['Delete', '삭제'],
    scDefaultNameTpl: ['Scenario {n}', '시나리오 {n}'],
    scMetaTpl: ['{date} · {cur} · {count} debts · extra {extra}', '{date} · {cur} · 부채 {count}개 · 추가 {extra}'],
    scKpiBalanceTpl: ['Balance {v}', '잔액 {v}'],
    scKpiMinTpl: ['Minimums {v}/mo', '월 최소 {v}'],
    scKpiAvalancheTpl: ['Avalanche {months} · interest {v}', '눈사태 {months} · 이자 {v}'],
    scKpiSavedTpl: ['Saves {v} vs. min-only', '최소 납입 대비 {v} 절약'],
    savedToast: ['Scenario saved', '시나리오를 저장했습니다'],
    replacedToast: ['Scenario updated', '시나리오를 업데이트했습니다'],
    maxToast: ['You can save up to 8 scenarios. Delete one first.', '시나리오는 최대 8개까지 저장할 수 있습니다. 하나를 삭제한 뒤 저장하세요.'],
    deletedToast: ['Scenario deleted', '시나리오를 삭제했습니다'],
    loadedToast: ['Scenario loaded', '시나리오를 불러왔습니다'],
    shareCopied: ['Share link copied', '공유 링크를 복사했습니다'],
    summaryCopied: ['Summary copied', '요약을 복사했습니다'],
    shareLoadedToast: ['Shared scenario loaded', '공유된 시나리오를 불러왔습니다'],
    shareFailToast: ['This share link could not be read', '공유 링크를 읽을 수 없습니다'],
    curSwitchedToast: ['Currency switched — sample data loaded', '통화를 바꿨습니다 — 샘플 데이터를 불러왔습니다'],
    rpThName: ['Scenario', '시나리오'],
    rpThBalance: ['Balance', '잔액'],
    rpThExtra: ['Extra / mo', '월 추가'],
    rpThAvalanche: ['Avalanche payoff', '눈사태 완납'],
    rpThInterest: ['Avalanche interest', '눈사태 이자'],
    rpThSaved: ['Saved vs. min', '최소 대비 절감'],
    stTitle: ['Debt Payoff Lab — summary', '부채 상환 랩 — 요약'],
    stDebtsTpl: ['Debts: {n} · total balance {bal} · minimums {min}/mo · extra {extra}/mo', '부채 {n}개 · 총 잔액 {bal} · 월 최소 납입 {min} · 월 추가 상환 {extra}'],
    stSnowballTpl: ['Snowball: {months} · interest {int} · total paid {paid}', '눈덩이: {months} · 이자 {int} · 총 상환 {paid}'],
    stAvalancheTpl: ['Avalanche: {months} · interest {int} · total paid {paid}', '눈사태: {months} · 이자 {int} · 총 상환 {paid}'],
    stMinimumTpl: ['Minimum only: {months} · interest {int} · total paid {paid}', '최소 납입만: {months} · 이자 {int} · 총 상환 {paid}'],
    stSavedTpl: ['Saved vs. minimum only (avalanche): interest {int} · time {months}', '최소 납입만 대비 절감(눈사태): 이자 {int} · 기간 {months}'],
    stOrderSnowballTpl: ['Snowball order: {names}', '눈덩이 순서: {names}'],
    stOrderAvalancheTpl: ['Avalanche order: {names}', '눈사태 순서: {names}'],
    stDisclaimer: ['Educational estimate only — not a loan quote or financial advice.', '참고용 추정치이며 대출 견적이나 재무 조언이 아닙니다.'],

    /* ---- FAQ ---- */
    faqNo: ['FAQ', '자주 묻는 질문'],
    faqTitle: ['How the payoff calculator works', '상환 계산기 원리'],
    q1: ['What is the difference between snowball and avalanche?', '눈덩이와 눈사태는 무엇이 다른가요?'],
    a1: ['Snowball puts every extra dollar on the debt with the smallest balance first, so you get a quick win and one less bill sooner. Avalanche puts the extra on the debt with the highest APR first, which usually costs the least interest overall. Both roll the minimum payment of a paid-off debt into the next target, so your total monthly payment stays the same until everything is cleared. This calculator shows both side by side together with minimum-only, so you can see exactly how much extra interest the snowball\'s quick win costs.', '눈덩이는 추가 상환금을 잔액이 가장 작은 빚에 먼저 넣어, 일찍 하나를 없애 성취감을 줍니다. 눈사태는 금리가 가장 높은 빚에 먼저 넣어 보통 총이자가 가장 적습니다. 둘 다 다 갚은 빚의 최소 납입액을 다음 빚으로 넘겨, 전부 갚을 때까지 매달 내는 총액이 같습니다. 이 계산기는 최소 납입만과 함께 나란히 보여 주어 눈덩이의 빠른 성취감에 이자가 얼마나 더 드는지 확인할 수 있습니다.'],
    q2: ['How is each month calculated?', '한 달은 어떻게 계산되나요?'],
    a2: ['Every month each debt is charged interest = balance × APR ÷ 12 (APR is the annual percentage rate, so 19.9% is 0.199 a year). Then that debt\'s minimum payment is applied; if the balance is smaller than the minimum, the debt is paid off. With snowball or avalanche, the extra monthly payment plus the minimums freed by debts already paid off are then sent to the next target in the strategy order — smallest balance first, or highest APR first, re-ranked each month among the debts still open. Minimum-only pays just the minimums and never sends the extra.', '매달 각 부채에 이자 = 잔액 × 연이자율 ÷ 12를 부과합니다(연이자율 19.9%는 1년에 0.199). 그다음 최소 납입액을 냅니다. 잔액이 최소 납입액보다 작으면 그 빚은 완납됩니다. 눈덩이·눈사태는 월 추가 상환액과 이미 갚은 빚에서 풀린 최소 납입액을 전략 순서(잔액 최소 또는 금리 최고)대로 다음 대상에 넣고, 이 순서는 남은 부채를 기준으로 매달 다시 정합니다. 최소 납입만은 최소 납입액만 내고 추가 상환금을 넣지 않습니다.'],
    q3: ['Why do I see a payment warning?', '납입 경고는 왜 뜨나요?'],
    a3: ['When a debt\'s minimum payment is less than or equal to the interest it is charged that month (balance × APR ÷ 12), the balance never shrinks under minimum payments alone — it can even grow. In that case the minimum-only plan never reaches 0, so the comparison shows “Never at this payment”. Adding an extra monthly payment or raising the minimum fixes it; the calculator still simulates snowball and avalanche with the extra payment.', '한 부채의 월 최소 납입액이 그 달 이자(잔액 × 연이자율 ÷ 12)보다 적거나 같으면, 최소 납입만으로는 잔액이 줄지 않고 오히려 늘 수 있습니다. 이 경우 최소 납입만 계획은 0원에 도달하지 못해 비교에 ‘이 납입액으로는 갚이지 않음’으로 표시됩니다. 월 추가 상환액을 넣거나 최소 납입액을 올리면 해결되며, 계산기는 추가 상환액을 넣은 눈덩이·눈사태를 계속 시뮬레이션합니다.'],
    q4: ['Does the payoff order use the original or the current balance?', '완납 순서는 처음 잔액 기준인가요, 현재 잔액 기준인가요?'],
    a4: ['Both targets are re-ranked every month among the debts that are still open: snowball compares the current balance (smallest first) and avalanche compares the APR (highest first). Because balances only fall, the order usually stays the same as the starting order. APRs are treated as fixed — this tool does not model variable rates, new purchases, fees or late charges.', '두 전략 모두 남아 있는 부채를 기준으로 매달 다시 순서를 정합니다. 눈덩이는 현재 잔액(작은 순), 눈사태는 연이자율(높은 순)을 비교합니다. 잔액은 줄기만 하므로 보통 처음 순서와 같습니다. 금리는 고정으로 보며, 변동금리·새 결제·수수료·연체료는 반영하지 않습니다.'],
    q5: ['Is my data sent anywhere?', '입력한 정보는 어디로 전송되나요?'],
    a5: ['No. Everything is calculated inside your browser and your balances, rates and payments are never uploaded. For convenience the debts, extra payment, saved scenarios, currency, language and theme stay in this device\'s browser storage (localStorage) and you can clear them by clearing site data. Only anonymous page-view and interaction statistics are collected by Google Analytics (G-DNGVSZ3SN9).', '아니요. 모든 계산은 브라우저 안에서 실행되며 입력한 잔액·금리·납입액은 어디에도 업로드되지 않습니다. 편의를 위해 부채, 추가 상환액, 저장한 시나리오, 통화·언어·테마 설정이 이 기기의 브라우저 저장소(localStorage)에만 남으며, 브라우저의 사이트 데이터를 지우면 함께 삭제됩니다. 익명 페이지 조회·상호작용 통계만 Google Analytics(G-DNGVSZ3SN9)로 수집됩니다.'],
    q6: ['Are the results a payoff quote?', '결과를 상환 견적으로 봐도 되나요?'],
    a6: ['No. They are educational estimates based on the balances, APRs, minimum payments and extra amount you enter, assuming fixed rates and no new charges. Real balances change with new purchases, fees, promotional rates and lender rounding, and some loans have prepayment fees — check your lender\'s statement or app for the exact payoff figure.', '아니요. 입력한 잔액·연이자율·최소 납입액·추가 상환액을 바탕으로 금리 고정·새 결제 없음으로 가정한 참고용 추정치입니다. 실제 잔액은 새 결제, 수수료, 우대금리, 금융사 반올림에 따라 달라지고 중도상환수수료가 있는 대출도 있으니, 정확한 상환 금액은 금융사 앱이나 명세서에서 확인하세요.'],

    /* ---- Footer ---- */
    footerText1: ['Debt Payoff Snowball vs. Avalanche Lab — a free debt-payoff calculator by Everyday Smart Living', '부채 상환 눈덩이 vs 눈사태 랩 — Everyday Smart Living이 만든 무료 부채 상환 계산기'],
    footerShop: ['Digital downloads & templates', '디지털 상품·템플릿'],
    footerShopNote: ['Printable planners, budget trackers, 4K wallpapers and video loops made by the same studio.', '같은 스튜디오가 만든 인쇄용 플래너, 가계부, 4K 배경화면, 영상 루프입니다.'],
    browseStore: ['Browse the whole store', '전체 상점 보기'],
    footerAlso: ['Also from Everyday Smart Living', 'Everyday Smart Living의 다른 도구'],
    footerNote: ['All calculations run inside your browser and the values you enter are never sent anywhere. Store links go to Gumroad and product links may be AliExpress affiliate links; your inputs are not shared with them. Only anonymous page-view and interaction statistics are collected by Google Analytics (G-DNGVSZ3SN9). Results are educational estimates based on the assumptions you enter — not a quote, not financial, tax or legal advice, and not a guarantee of savings.', '모든 계산은 브라우저 안에서 실행되며 입력한 값은 어디에도 전송되지 않습니다. 상점 링크는 Gumroad로, 상품 링크는 알리익스프레스 제휴 링크일 수 있으며 입력값은 그곳에 전달되지 않습니다. 익명 페이지 조회·상호작용 통계만 Google Analytics(G-DNGVSZ3SN9)로 수집됩니다. 결과는 입력한 가정에 따른 참고용 추정치이며, 견적·금융·세무·법률 조언이나 절감 보장이 아닙니다.'],
    footerTagline: ['Pay off the debt, keep the interest.', '이자를 덜 내고, 빚에서 빨리 벗어나세요.'],
    legalPrivacy: ['Privacy Policy', '개인정보처리방침'],
    legalTerms: ['Terms of Use', '이용약관'],
    legalContact: ['Contact', '문의하기'],

    /* ---- Affiliate gear ---- */
    gearNo: ['GEAR', '추천 용품'],
    gearTitle: ['Budgeting & desk picks for paying down debt', '빚 갚기를 돕는 가계부·데스크 용품'],
    gearSub: ['Optional picks from AliExpress that pair with this calculator — a cash-envelope budget binder, a 12-month budget planner, a large-display desk calculator, and accordion folders to keep bills and receipts in one place.', '이 계산기와 함께 쓰기 좋은 알리익스프레스 추천 용품입니다 — 현금 봉투 가계부 바인더, 12개월 예산 플래너, 큰 화면 계산기, 청구서·영수증을 모아 두는 아코디언 파일입니다.'],
    gear1Cat: ['Budget binder', '가계부 바인더'],
    gear1Name: ['A7 Leather Budget Binder — 6-Ring Cash Envelope Wallet with Zipper', 'A7 가죽 가계부 바인더 — 6공 현금 봉투 지갑(지퍼형)'],
    gear1Desc: ['Set up cash envelopes for each bill and debt payment so the extra payment is set aside the day income arrives.', '청구서와 상환금마다 현금 봉투를 나눠, 수입이 들어오는 날 추가 상환액을 먼저 떼어 둘 수 있습니다.'],
    gear2Cat: ['Budget planner', '예산 플래너'],
    gear2Name: ['Hardcover Budget Planner Notebook — 12-Month Calendar with Expense, Income & Bill Tracking', '하드커버 예산 플래너 노트 — 12개월 달력·지출·수입·청구서 기록'],
    gear2Desc: ['Write down monthly balances, minimums and extra payments next to the calculator so the payoff plan stays visible.', '매달 잔액·최소 납입액·추가 상환액을 계산기 옆에 적어 두어 상환 계획을 눈에 보이게 유지하세요.'],
    gear3Cat: ['Desk calculator', '데스크 계산기'],
    gear3Name: ['12-Digit Large LCD Display Calculator — Solar & Battery Dual Power', '12자리 큰 LCD 화면 계산기 — 태양광·배터리 겸용'],
    gear3Desc: ['A big-display office calculator for checking balances, minimums and extra payments at the desk.', '책상에서 잔액·최소 납입액·추가 상환액을 확인하기 좋은 큰 화면 사무용 계산기입니다.'],
    gear4Cat: ['Bill organizer', '청구서 정리'],
    gear4Name: ['13/25-Pocket Accordion File Folder — Receipt, Bill & Document Holder', '13/25칸 아코디언 파일 폴더 — 영수증·청구서·문서 보관'],
    gear4Desc: ['Keep statements, bills and receipts by month so due dates and minimum payments do not slip.', '명세서·청구서·영수증을 달별로 꽂아 두어 결제일과 최소 납입액을 놓치지 않게 합니다.'],
    gear5Cat: ['Document organizer', '문서 정리함'],
    gear5Name: ['A4 13/25/37-Pocket Accordion File Organizer with Cover — Handheld Document Folder', 'A4 13/25/37칸 아코디언 파일 정리함(커버형) — 휴대용 문서 폴더'],
    gear5Desc: ['A larger A4 organizer for loan contracts, tax papers and payoff statements — one pocket per lender.', '대출 계약서·세금 서류·상환 명세서를 넣어 두는 넉넉한 A4 정리함입니다. 금융사마다 한 칸씩 쓰세요.'],
    gearCta: ['View on AliExpress ↗', '알리익스프레스에서 보기 ↗'],
    disclosure: ['Disclosure: As an AliExpress Affiliate, we earn from qualifying purchases at no extra cost to you. 고지: 이 사이트는 알리익스프레스 제휴 프로그램에 참여하고 있으며, 자격 있는 구매가 발생하면 추가 비용 없이 수수료를 받습니다.', '고지: 이 사이트는 알리익스프레스 제휴 프로그램에 참여하고 있으며, 자격 있는 구매가 발생하면 추가 비용 없이 수수료를 받습니다. As an AliExpress Affiliate, we earn from qualifying purchases at no extra cost to you.']
  };

  var I18N = { en: {}, ko: {} };
  (function () {
    for (var k in STR) {
      if (Object.prototype.hasOwnProperty.call(STR, k)) {
        I18N.en[k] = STR[k][0];
        I18N.ko[k] = STR[k][1];
      }
    }
  })();

  var META_TEXT = {
    en: {
      title: 'Debt Payoff Snowball vs. Avalanche Lab — Credit Card & Loan Payoff Calculator',
      desc: 'Free debt payoff calculator comparing the snowball (smallest balance first), avalanche (highest APR first) and minimum-only strategies across credit cards, loans and student loans. See payoff dates, total interest, interest saved and months cut, the balance curve chart, extra monthly payment and lump-sum sensitivity, a month-by-month schedule with CSV export, saved scenarios, a share link and a one-page PDF report. Everything runs in your browser.'
    },
    ko: {
      title: '부채 상환 계산기 — 눈덩이 vs 눈사태 비교 · 추가 상환·일시 상환 · 월별 스케줄',
      desc: '여러 대출·신용카드·학자금을 눈덩이(소액부터)·눈사태(고금리부터)·최소 납입만 세 전략으로 비교하는 무료 계산기입니다. 완납 예정일, 총이자, 절감액, 단축 개월, 잔액 곡선 차트, 추가 월 상환·일시 목돈 상환 효과, 월별 상환 스케줄과 CSV, 시나리오 저장·공유 링크·1페이지 PDF 리포트를 제공하며 모든 계산은 브라우저 안에서 실행됩니다.'
    }
  };

  /* =====================================================================
   * 3. State & helpers
   * ===================================================================== */

  var state = {
    lang: 'en',
    theme: 'light',
    cur: 'KRW',
    tab: 'compare',
    initialized: false,
    debts: [],
    extra: 0,
    lump: 0,
    lumpTarget: 'high',
    exStrategy: 'avalanche',
    schStrategy: 'avalanche',
    scenarios: [],
    res: null,
    timersMeta: {}
  };

  function $(id) { return document.getElementById(id); }
  function qs(sel) { return document.querySelector(sel); }
  function qsa(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }
  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
  function fin(v, d) { var n = Number(v); return isFinite(n) ? n : d; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function t(key) {
    var v = I18N[state.lang] && I18N[state.lang][key];
    return v !== undefined ? v : (I18N.en[key] !== undefined ? I18N.en[key] : key);
  }
  function tpl(key, vars) {
    var s = t(key);
    return s.replace(/\{(\w+)\}/g, function (m, name) {
      return (vars && vars[name] !== undefined) ? String(vars[name]) : m;
    });
  }
  function num(id) { var el = $(id); var v = el ? parseFloat(el.value) : NaN; return isFinite(v) ? v : 0; }
  function setText(id, text) { var el = $(id); if (el) { el.textContent = text; } }
  function setHTML(id, html) { var el = $(id); if (el) { el.innerHTML = html; } }
  function track(name, params) {
    try {
      if (typeof window.gtag === 'function') { window.gtag('event', name, params || {}); }
    } catch (e) { /* ignore */ }
  }
  function debounce(key, fn, ms) {
    if (state.timersMeta[key]) { clearTimeout(state.timersMeta[key]); }
    state.timersMeta[key] = setTimeout(function () {
      state.timersMeta[key] = null;
      fn();
    }, ms);
  }
  var toastTimer = null;
  function showToast(msg) {
    var el = $('toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'toast'; el.className = 'toast'; el.setAttribute('role', 'status');
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('show');
    if (toastTimer) { clearTimeout(toastTimer); }
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2600);
  }
  function copyText(text, toastMsg) {
    function fallback() {
      try {
        var ta = document.createElement('textarea');
        ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.left = '-9999px';
        document.body.appendChild(ta); ta.select();
        var ok = document.execCommand('copy');
        document.body.removeChild(ta);
        showToast(ok ? toastMsg : t('copyFailMsg'));
      } catch (e) { showToast(t('copyFailMsg')); }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        showToast(toastMsg);
      }).catch(fallback);
    } else { fallback(); }
  }
  function readStore(key) {
    try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { return null; }
  }
  function writeStore(key, obj) {
    try { localStorage.setItem(key, JSON.stringify(obj)); } catch (e) { /* ignore */ }
  }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  /* ---- Formatting ---- */
  function trim1(x) { return String(Math.round(x * 10) / 10); }
  function fmtNumber(v) { return Math.round(v).toLocaleString('en-US'); }
  function fmtMoney(v) {
    if (!isFinite(v)) { return '—'; }
    var neg = v < 0;
    var a = Math.abs(v);
    var s = state.cur === 'USD' ? ('$' + fmtNumber(a)) : ('₩' + fmtNumber(a));
    return (neg ? '−' : '') + s;
  }
  function fmtCompact(v) {
    if (!isFinite(v)) { return '—'; }
    var neg = v < 0;
    var a = Math.abs(v);
    var s;
    if (state.cur === 'USD') {
      if (a >= 1e9) { s = '$' + trim1(a / 1e9) + 'B'; }
      else if (a >= 1e6) { s = '$' + trim1(a / 1e6) + 'M'; }
      else if (a >= 1e4) { s = '$' + trim1(a / 1e3) + 'K'; }
      else { s = '$' + fmtNumber(a); }
    } else {
      if (a >= 1e12) { s = trim1(a / 1e12) + '조 원'; }
      else if (a >= 1e8) { s = trim1(a / 1e8) + '억 원'; }
      else if (a >= 1e4) { s = fmtNumber(a / 1e4) + '만 원'; }
      else { s = '₩' + fmtNumber(a); }
    }
    return (neg ? '−' : '') + s;
  }
  function fmtAxis(v) {
    if (!isFinite(v)) { return ''; }
    if (state.cur === 'USD') {
      if (v >= 1e9) { return '$' + trim1(v / 1e9) + 'B'; }
      if (v >= 1e6) { return '$' + trim1(v / 1e6) + 'M'; }
      if (v >= 1e3) { return '$' + trim1(v / 1e3) + 'K'; }
      return '$' + Math.round(v);
    }
    if (v >= 1e12) { return trim1(v / 1e12) + '조'; }
    if (v >= 1e8) { return trim1(v / 1e8) + '억'; }
    if (v >= 1e4) { return trim1(v / 1e4) + '만'; }
    return String(Math.round(v));
  }
  function pct1(v) { return String(Math.round(v * 10) / 10); }
  function pct2(v) { return String(Math.round(v * 100) / 100); }
  function monthsShort(m) {
    if (m === null || m === undefined) { return t('neverClearsShort'); }
    return tpl('monthsTpl', { n: m });
  }
  function monthsOrNever(m) {
    if (m === null || m === undefined) { return t('neverClears'); }
    return tpl('monthsTpl', { n: m });
  }
  function intTxt(r) {
    if (!r || r.months === null || r.months === undefined) { return '—'; }
    return fmtMoney(r.totalInterest);
  }
  function paidTxt(r) {
    if (!r || r.months === null || r.months === undefined) { return '—'; }
    return fmtMoney(r.totalPaid);
  }
  function payoffDate(months) {
    if (months === null || months === undefined) { return t('neverClears'); }
    var d = new Date();
    var total = d.getFullYear() * 12 + d.getMonth() + months;
    var y = Math.floor(total / 12), mo = (total % 12) + 1;
    if (state.lang === 'ko') { return y + '년 ' + mo + '월'; }
    return MONTHS_EN[mo - 1] + ' ' + y;
  }
  function monthCode(months) {
    var d = new Date();
    var total = d.getFullYear() * 12 + d.getMonth() + months;
    var y = Math.floor(total / 12), mo = (total % 12) + 1;
    return y + '-' + (mo < 10 ? '0' + mo : String(mo));
  }
  function todayLabel() {
    try {
      var d = new Date();
      return d.toLocaleDateString(state.lang === 'ko' ? 'ko-KR' : 'en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    } catch (e) { return ''; }
  }
  function debtName(d, i) {
    var nm = (d && d.name ? String(d.name).trim() : '');
    return nm || (t('debtDefaultName') + ' ' + (i + 1));
  }

  /* =====================================================================
   * 4. Pure calculations (also exposed as window.DPL for verification)
   * ===================================================================== */

  function simOrder(items, strategy) {
    var arr = items.slice();
    if (strategy === 'avalanche') {
      arr.sort(function (a, b) { return (b.apr - a.apr) || (a.bal - b.bal) || (a.idx - b.idx); });
    } else {
      arr.sort(function (a, b) { return (a.bal - b.bal) || (b.apr - a.apr) || (a.idx - b.idx); });
    }
    return arr;
  }

  /*
   * simulate(debts, extra, strategy, lump, lumpTarget)
   *  - strategy: 'avalanche' | 'snowball' | 'minimum'
   *  - lump: one-time payment applied before month 1 (0 = none)
   *  - lumpTarget: 'high' | 'low' | debt id
   * Returns an object with months (null when it never clears), totalInterest,
   * totalPaid, history (balance at end of each month, index 0 = start),
   * rows (monthly detail), payoffOrder and perDebt.
   */
  function simulate(debts, extra, strategy, lump, lumpTarget) {
    strategy = (strategy === 'snowball' || strategy === 'minimum') ? strategy : 'avalanche';
    extra = Math.max(0, fin(extra, 0));
    lump = Math.max(0, fin(lump, 0));
    var items = [];
    var src = Array.isArray(debts) ? debts : [];
    for (var i = 0; i < src.length; i++) {
      var d = src[i] || {};
      var bal = Math.max(0, fin(d.balance, 0));
      if (bal <= 0) { continue; }
      items.push({
        id: String(d.id != null ? d.id : ('d' + (i + 1))),
        name: String(d.name != null ? d.name : ''),
        bal: bal,
        apr: Math.max(0, fin(d.apr, 0)),
        min: Math.max(0, fin(d.minPay, 0)),
        idx: i,
        interest: 0,
        payoff: null,
        seq: null
      });
    }
    var initialTotal = 0;
    for (var s0 = 0; s0 < items.length; s0++) { initialTotal += items[s0].bal; }
    if (!items.length) {
      return {
        strategy: strategy, months: 0, neverClears: false, initialTotal: 0, lumpApplied: 0,
        monthlyBudget: 0, extraEff: 0, totalInterest: 0, totalPaid: 0, firstPayoffMonth: null,
        payoffOrder: [], perDebt: [], history: [0], rows: []
      };
    }
    var extraEff = strategy === 'minimum' ? 0 : extra;
    var sumMin = 0;
    for (var s1 = 0; s1 < items.length; s1++) { sumMin += items[s1].min; }
    var budget = sumMin + extraEff;

    /* Lump sum applied before month 1 */
    var lumpApplied = 0;
    var seqCounter = 0;
    if (lump > 0) {
      var lt = lumpTarget || 'high';
      var lorder;
      if (lt === 'low') {
        lorder = simOrder(items, 'snowball');
      } else if (lt === 'high' || lt === 'avalanche') {
        lorder = simOrder(items, 'avalanche');
      } else {
        var first = null;
        for (var f0 = 0; f0 < items.length; f0++) { if (items[f0].id === lt) { first = items[f0]; break; } }
        lorder = [];
        if (first) { lorder.push(first); }
        var rest = simOrder(items, 'avalanche');
        for (var r0 = 0; r0 < rest.length; r0++) { if (rest[r0] !== first) { lorder.push(rest[r0]); } }
      }
      var amt = lump;
      for (var l0 = 0; l0 < lorder.length && amt > 0; l0++) {
        var it0 = lorder[l0];
        if (it0.bal <= 0) { continue; }
        var pay0 = Math.min(amt, it0.bal);
        it0.bal -= pay0; amt -= pay0; lumpApplied += pay0;
        if (it0.bal <= EPS) { it0.bal = 0; it0.payoff = 0; it0.seq = seqCounter++; }
      }
    }

    var startBal = 0;
    for (var s2 = 0; s2 < items.length; s2++) { startBal += items[s2].bal; }
    var history = [startBal];
    var rows = [];
    var totalInterest = 0, totalPaid = lumpApplied, months = 0, neverClears = false;

    if (startBal <= EPS) {
      for (var s3 = 0; s3 < items.length; s3++) { if (items[s3].payoff === null) { items[s3].payoff = 0; items[s3].seq = seqCounter++; } }
    } else {
      for (var m = 1; m <= MAX_MONTHS; m++) {
        var intM = 0, paidM = 0;
        for (var a = 0; a < items.length; a++) {
          var it = items[a];
          if (it.bal <= 0) { continue; }
          var itr = it.bal * it.apr / 1200;
          it.bal += itr; it.interest += itr; intM += itr;
          var p = Math.min(it.min, it.bal);
          it.bal -= p; paidM += p;
        }
        var paidOffNow = [];
        for (var b = 0; b < items.length; b++) {
          if (items[b].payoff === null && items[b].bal <= EPS) { items[b].bal = 0; items[b].payoff = m; items[b].seq = seqCounter++; paidOffNow.push(itName(items[b])); }
        }
        if (strategy !== 'minimum') {
          var remaining = budget - paidM;
          if (remaining > 0) {
            var order = simOrder(items, strategy);
            for (var c = 0; c < order.length && remaining > 0; c++) {
              var tg = order[c];
              if (tg.bal <= 0) { continue; }
              var pay = Math.min(remaining, tg.bal);
              tg.bal -= pay; remaining -= pay; paidM += pay;
              if (tg.bal <= EPS) { tg.bal = 0; tg.payoff = m; tg.seq = seqCounter++; paidOffNow.push(itName(tg)); }
            }
          }
        }
        totalInterest += intM; totalPaid += paidM; months = m;
        var balLeft = 0;
        for (var e0 = 0; e0 < items.length; e0++) { if (items[e0].bal > 0) { balLeft += items[e0].bal; } }
        rows.push({ month: m, payment: paidM, interest: intM, principal: paidM - intM, balance: balLeft, paidOff: paidOffNow });
        history.push(balLeft);
        if (balLeft <= EPS) { break; }
        if (m === MAX_MONTHS) { neverClears = true; }
      }
    }

    var firstPayoffMonth = null;
    for (var p0 = 0; p0 < items.length; p0++) {
      if (items[p0].payoff !== null && (firstPayoffMonth === null || items[p0].payoff < firstPayoffMonth)) { firstPayoffMonth = items[p0].payoff; }
    }
    var sortedByPayoff = items.slice().sort(function (x, y) {
      var px = x.payoff === null ? 1e9 : x.payoff, py = y.payoff === null ? 1e9 : y.payoff;
      var sx = x.seq === null ? 1e9 : x.seq, sy = y.seq === null ? 1e9 : y.seq;
      return (px - py) || (sx - sy) || (x.idx - y.idx);
    });
    var payoffOrder = [];
    for (var o0 = 0; o0 < sortedByPayoff.length; o0++) {
      payoffOrder.push({ id: sortedByPayoff[o0].id, name: sortedByPayoff[o0].name, month: sortedByPayoff[o0].payoff });
    }
    var perDebt = [];
    for (var q0 = 0; q0 < items.length; q0++) {
      perDebt.push({ id: items[q0].id, name: items[q0].name, payoff: items[q0].payoff, interest: items[q0].interest });
    }
    return {
      strategy: strategy,
      months: neverClears ? null : months,
      neverClears: neverClears,
      initialTotal: initialTotal,
      lumpApplied: lumpApplied,
      monthlyBudget: budget,
      extraEff: extraEff,
      totalInterest: totalInterest,
      totalPaid: totalPaid,
      firstPayoffMonth: firstPayoffMonth,
      payoffOrder: payoffOrder,
      perDebt: perDebt,
      history: history,
      rows: rows
    };
  }

  /* debt display name used inside simulate's row.paidOff (name or fallback) */
  function itName(it) {
    var nm = (it.name ? String(it.name).trim() : '');
    return nm || ((I18N[state.lang] && I18N[state.lang].debtDefaultName ? I18N[state.lang].debtDefaultName : 'Debt') + ' ' + (it.idx + 1));
  }

  function compareAll(debts, extra) {
    return {
      snowball: simulate(debts, extra, 'snowball'),
      avalanche: simulate(debts, extra, 'avalanche'),
      minimum: simulate(debts, 0, 'minimum')
    };
  }

  function pickBest(cmp) {
    var keys = ['avalanche', 'snowball', 'minimum'];
    var bestKey = null, bestInt = Infinity, bestMonths = Infinity;
    for (var i = 0; i < keys.length; i++) {
      var r = cmp[keys[i]];
      if (r.months === null) { continue; }
      var better = (r.totalInterest < bestInt - 1e-9) || (Math.abs(r.totalInterest - bestInt) <= 1e-9 && r.months < bestMonths);
      if (better) { bestKey = keys[i]; bestInt = r.totalInterest; bestMonths = r.months; }
    }
    if (bestKey === null) { return { key: 'avalanche', interest: null, months: null, any: false }; }
    return { key: bestKey, interest: bestInt, months: bestMonths, any: true };
  }

  function computeExtra(debts, extra, opts) {
    opts = opts || {};
    var strategy = (opts.strategy === 'snowball') ? 'snowball' : 'avalanche';
    var increments = Array.isArray(opts.increments) ? opts.increments.slice() : incrementsFor(state.cur);
    var e = Math.max(0, fin(extra, 0));
    var incs = [];
    for (var i = 0; i < increments.length; i++) {
      var v = Math.max(0, fin(increments[i], 0));
      if (incs.indexOf(v) === -1) { incs.push(v); }
    }
    if (incs.indexOf(e) === -1) { incs.push(e); }
    incs.sort(function (a, b) { return a - b; });

    var base = simulate(debts, 0, 'minimum');
    var rows = [];
    for (var j = 0; j < incs.length; j++) {
      var inc = incs[j];
      var r = simulate(debts, inc, strategy);
      var savedInt = null, savedMonths = null;
      if (base.months !== null && r.months !== null) {
        savedInt = base.totalInterest - r.totalInterest;
        savedMonths = base.months - r.months;
      }
      rows.push({
        extra: inc, months: r.months, neverClears: r.neverClears,
        totalInterest: r.totalInterest, totalPaid: r.totalPaid,
        interestSaved: savedInt, monthsSaved: savedMonths
      });
    }

    var lumpAmt = Math.max(0, fin(opts.lump, 0));
    var target = opts.lumpTarget || 'high';
    var before = simulate(debts, e, strategy);
    var after = simulate(debts, e, strategy, lumpAmt, target);
    var lumpIntSaved = null, lumpMonthsSaved = null;
    if (before.months !== null && after.months !== null) {
      lumpIntSaved = before.totalInterest - after.totalInterest;
      lumpMonthsSaved = before.months - after.months;
    }
    return {
      strategy: strategy,
      increments: incs,
      base: { months: base.months, neverClears: base.neverClears, totalInterest: base.totalInterest, totalPaid: base.totalPaid },
      rows: rows,
      lump: {
        amount: lumpAmt,
        target: target,
        before: before,
        after: after,
        interestSaved: lumpIntSaved,
        monthsSaved: lumpMonthsSaved
      }
    };
  }

  function niceCeil(v) {
    if (!(v > 0)) { return 1; }
    var exp = Math.floor(Math.log10(v));
    var f = v / Math.pow(10, exp);
    var nf;
    if (f <= 1) { nf = 1; }
    else if (f <= 2) { nf = 2; }
    else if (f <= 2.5) { nf = 2.5; }
    else if (f <= 5) { nf = 5; }
    else { nf = 10; }
    return nf * Math.pow(10, exp);
  }

  /* SVG line chart. opt = { n, xLabel(i), series: [{ cls, values }], aria } */
  function renderChart(el, opt) {
    if (!el) { return; }
    var W = 640, H = 250, padL = 54, padR = 14, padT = 14, padB = 28;
    var n = opt.n;
    if (!(n >= 2)) { el.innerHTML = ''; return; }
    var maxV = 0;
    for (var s = 0; s < opt.series.length; s++) {
      var vals = opt.series[s].values;
      for (var k = 0; k < vals.length; k++) {
        if (vals[k] > maxV) { maxV = vals[k]; }
      }
    }
    var yMax = niceCeil(maxV);
    function px(i) { return padL + (W - padL - padR) * (i / (n - 1)); }
    function py(v) { return H - padB - (clamp(v, 0, yMax) / yMax) * (H - padT - padB); }
    var parts = [];
    for (var g = 0; g <= 4; g++) {
      var gv = yMax * g / 4;
      var gy = py(gv);
      parts.push('<line class="grid" x1="' + padL + '" y1="' + gy.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + gy.toFixed(1) + '"></line>');
      parts.push('<text class="axis-text" x="' + (padL - 6) + '" y="' + (gy + 3.5).toFixed(1) + '" text-anchor="end">' + esc(fmtAxis(gv)) + '</text>');
    }
    var step = Math.max(1, Math.ceil((n - 1) / 6));
    for (var xi = 0; xi < n; xi += step) {
      parts.push('<text class="axis-text" x="' + px(xi).toFixed(1) + '" y="' + (H - 8) + '" text-anchor="middle">' + esc(opt.xLabel(xi)) + '</text>');
    }
    if ((n - 1) % step !== 0) {
      parts.push('<text class="axis-text" x="' + px(n - 1).toFixed(1) + '" y="' + (H - 8) + '" text-anchor="end">' + esc(opt.xLabel(n - 1)) + '</text>');
    }
    for (var a = 0; a < opt.series.length; a++) {
      var ln = opt.series[a];
      var dl = '';
      for (var i2 = 0; i2 < n; i2++) {
        dl += (i2 === 0 ? 'M' : ' L') + px(i2).toFixed(1) + ',' + py(ln.values[i2]).toFixed(1);
      }
      parts.push('<path class="' + ln.cls + (ln.dash ? ' dashed' : '') + '" d="' + dl + '"></path>');
      var dotCls = ln.cls === 'line-1' ? '1' : ln.cls === 'line-2' ? '2' : ln.cls === 'line-4' ? '4' : '3';
      parts.push('<circle class="dot-' + dotCls + '" cx="' + px(n - 1).toFixed(1) + '" cy="' + py(ln.values[n - 1]).toFixed(1) + '" r="3.5"></circle>');
    }
    el.innerHTML = '<svg class="chart-svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + esc(opt.aria || 'chart') + '">' + parts.join('') + '</svg>';
  }

  function histAt(r, i) {
    if (i < r.history.length) { return r.history[i]; }
    if (r.months === null) { return r.history[r.history.length - 1]; }
    return 0;
  }

  /* =====================================================================
   * 5. Inputs: normalize, read, write, currency symbols
   * ===================================================================== */

  function normalizeDebts(arr) {
    var out = [];
    if (!Array.isArray(arr)) { return out; }
    for (var i = 0; i < arr.length && out.length < MAX_DEBTS; i++) {
      var d = arr[i] || {};
      out.push({
        id: String(d.id != null && d.id !== '' ? d.id : ('d' + (i + 1))),
        name: String(d.name != null ? d.name : '').slice(0, 40),
        balance: Math.max(0, fin(d.balance, 0)),
        apr: clamp(fin(d.apr, 0), 0, 100),
        minPay: Math.max(0, fin(d.minPay, 0))
      });
    }
    return out;
  }

  function normalizeExtra(v) { return Math.max(0, fin(v, 0)); }

  function applyCurrencySymbols() {
    var sym = state.cur === 'USD' ? '$' : '₩';
    var ids = ['cmp-extra-sym', 'ls-amount-sym'];
    for (var i = 0; i < ids.length; i++) {
      var el = $(ids[i]);
      if (el) { el.textContent = sym; }
    }
    var tag = state.cur === 'USD' ? '$ USD' : '₩ KRW';
    setText('cur-label', tag);
    setText('cmp-cur-tag', tag);
  }

  function saveInputs() {
    writeStore(STORE_INPUTS, {
      cur: state.cur,
      debts: state.debts,
      extra: state.extra,
      lump: state.lump,
      lumpTarget: state.lumpTarget,
      exStrategy: state.exStrategy,
      schStrategy: state.schStrategy
    });
  }

  function stepFor(kind) {
    var usd = state.cur === 'USD';
    if (kind === 'bal') { return usd ? 100 : 10000; }
    if (kind === 'min') { return usd ? 5 : 5000; }
    if (kind === 'extra') { return usd ? 10 : 10000; }
    if (kind === 'lump') { return usd ? 100 : 100000; }
    return 1;
  }

  function renderDebtList() {
    var list = $('debt-list');
    if (!list) { return; }
    var sym = state.cur === 'USD' ? '$' : '₩';
    var html = [];
    for (var i = 0; i < state.debts.length; i++) {
      var d = state.debts[i];
      html.push('<div class="debt-row" data-id="' + esc(d.id) + '" data-index="' + i + '">' +
        '<div class="debt-head">' +
        '<span class="debt-index">' + esc(tpl('debtRowLabel', { n: i + 1 })) + '</span>' +
        '<button class="debt-remove" type="button" data-id="' + esc(d.id) + '">' + esc(t('debtRemove')) + '</button>' +
        '</div>' +
        '<label class="field"><span class="field-label">' + esc(t('debtNameLabel')) + '</span>' +
        '<input type="text" class="debt-name" maxlength="40" value="' + esc(d.name) + '" autocomplete="off"></label>' +
        '<div class="debt-fields">' +
        '<label class="field"><span class="field-label">' + esc(t('debtBalLabel')) + '</span>' +
        '<span class="field-suffix"><span class="suffix">' + sym + '</span>' +
        '<input type="number" class="debt-bal" inputmode="numeric" min="0" max="100000000000" step="' + stepFor('bal') + '" value="' + esc(String(d.balance)) + '"></span></label>' +
        '<label class="field"><span class="field-label">' + esc(t('debtAprLabel')) + '</span>' +
        '<input type="number" class="debt-apr" inputmode="decimal" min="0" max="100" step="0.1" value="' + esc(String(d.apr)) + '"></label>' +
        '<label class="field"><span class="field-label">' + esc(t('debtMinLabel')) + '</span>' +
        '<span class="field-suffix"><span class="suffix">' + sym + '</span>' +
        '<input type="number" class="debt-min" inputmode="numeric" min="0" max="100000000000" step="' + stepFor('min') + '" value="' + esc(String(d.minPay)) + '"></span></label>' +
        '</div></div>');
    }
    list.innerHTML = html.join('');
    var empty = $('debt-empty');
    if (empty) { empty.hidden = state.debts.length > 0; }
  }

  function renderLsTarget() {
    var sel = $('ls-target');
    if (!sel) { return; }
    var cur = state.lumpTarget || 'high';
    var found = (cur === 'high' || cur === 'low');
    var opts = '<option value="high">' + esc(t('exLumpTargetHigh')) + '</option>' +
      '<option value="low">' + esc(t('exLumpTargetLow')) + '</option>';
    for (var i = 0; i < state.debts.length; i++) {
      var d = state.debts[i];
      opts += '<option value="' + esc(d.id) + '">' + esc(debtName(d, i)) + '</option>';
      if (d.id === cur) { found = true; }
    }
    sel.innerHTML = opts;
    if (!found) { state.lumpTarget = 'high'; cur = 'high'; }
    sel.value = cur;
  }

  function syncStaticInputs() {
    var ex = $('cmp-extra'); if (ex) { ex.value = String(state.extra); }
    var ls = $('ls-amount'); if (ls) { ls.value = String(state.lump); }
    var es = $('ex-strategy'); if (es) { es.value = state.exStrategy; }
    var ss = $('sch-strategy'); if (ss) { ss.value = state.schStrategy; }
    renderLsTarget();
  }

  /* =====================================================================
   * 6. Rendering — tab 1 compare
   * ===================================================================== */

  function sumDebts(debts) {
    var bal = 0, min = 0, wsum = 0;
    for (var i = 0; i < debts.length; i++) {
      var b = Math.max(0, fin(debts[i].balance, 0));
      if (b <= 0) { continue; }
      bal += b; min += Math.max(0, fin(debts[i].minPay, 0));
      wsum += b * Math.max(0, fin(debts[i].apr, 0));
    }
    return { bal: bal, min: min, wapr: bal > 0 ? wsum / bal : 0 };
  }

  function perDebtMap(r) {
    var m = {};
    for (var i = 0; i < r.perDebt.length; i++) { m[r.perDebt[i].id] = r.perDebt[i]; }
    return m;
  }

  function renderCompare() {
    var c = state.res.cmp, sb = c.snowball, av = c.avalanche, mn = c.minimum;
    var tot = sumDebts(state.debts);
    var extraEff = Math.max(0, state.extra);
    setText('cmp-mini', tpl('miniSummaryTpl', { bal: fmtMoney(tot.bal), min: fmtMoney(tot.min), budget: fmtMoney(tot.min + extraEff) }));

    var chartEl = $('cmp-chart');
    var orderBody = $('cmp-order-body');
    var warnEl = $('cmp-warn');
    var infoEl = $('cmp-info');

    if (!(tot.bal > 0)) {
      setText('cmp-best-label', state.debts.length ? t('cmpDebtFreeNote') : t('cmpNoDebtNote'));
      setText('cmp-best-value', '—');
      setText('cmp-best-status', '');
      var keys0 = ['sb', 'av', 'mn'];
      for (var k0 = 0; k0 < keys0.length; k0++) {
        var p = 'cmp-' + keys0[k0];
        setText(p + '-months', '—'); setText(p + '-interest', '—'); setText(p + '-paid', '—');
        setText(p + '-date', ''); setText(p + '-first', '');
        var wb = $('cmp-win-' + (keys0[k0] === 'sb' ? 'snowball' : keys0[k0] === 'av' ? 'avalanche' : 'minimum'));
        if (wb) { wb.hidden = true; }
      }
      ['cmp-hl-av-int', 'cmp-hl-av-months', 'cmp-hl-sb-int', 'cmp-hl-sb-months', 'cmp-hl-sb-extra', 'cmp-hl-sub'].forEach(function (id) { setText(id, '—'); });
      setText('cmp-hl-sub', '');
      if (warnEl) { warnEl.hidden = true; warnEl.innerHTML = ''; }
      if (infoEl) { infoEl.hidden = true; }
      if (chartEl) { chartEl.innerHTML = ''; }
      if (orderBody) { orderBody.innerHTML = '<tr><td colspan="8">—</td></tr>'; }
      return;
    }

    var best = pickBest(c);
    state.best = best;
    setText('cmp-best-label', best.key ? tpl('cmpBestLabelTpl', { name: optName(best.key) }) : t('cmpResultTitle'));
    setText('cmp-best-value', best.interest === null ? t('neverClears') : fmtMoney(best.interest));

    var savedInt = (mn.months === null || best.interest === null) ? null : (mn.totalInterest - best.interest);
    var savedMonths = (mn.months === null || best.months === null) ? null : (mn.months - best.months);
    var statusTxt;
    if (best.interest === null) {
      statusTxt = t('neverClears');
    } else if (mn.months === null) {
      statusTxt = tpl('cmpStatusBaseNever', { months: monthsShort(best.months) });
    } else if (savedInt !== null && savedInt <= 0.005 && savedMonths <= 0) {
      statusTxt = t('cmpStatusNoExtra');
    } else {
      statusTxt = tpl('cmpStatusSavedTpl', { int: fmtMoney(savedInt), months: monthsShort(savedMonths) });
    }
    setText('cmp-best-status', statusTxt);

    /* winner badge only when there is a strict lowest-interest winner */
    var strictWin = false;
    if (best.interest !== null) {
      var allKeys = ['snowball', 'avalanche', 'minimum'];
      for (var w0 = 0; w0 < allKeys.length; w0++) {
        var rr = c[allKeys[w0]];
        if (allKeys[w0] === best.key) { continue; }
        if (rr.months === null || rr.totalInterest > best.interest + 0.005) { strictWin = true; }
      }
    }
    fillCell('sb', sb, best, strictWin);
    fillCell('av', av, best, strictWin);
    fillCell('mn', mn, best, strictWin);

    /* highlight box */
    function savedLabel(val, isMoney) {
      if (val === null || val === undefined) { return '—'; }
      if (isMoney) { return fmtMoney(Math.max(0, val)); }
      return monthsShort(Math.max(0, val));
    }
    setText('cmp-hl-av-int', savedLabel(savedInt, true));
    setText('cmp-hl-av-months', savedLabel(savedMonths, false));
    var sbSavedInt = (mn.months === null || sb.months === null) ? null : (mn.totalInterest - sb.totalInterest);
    var sbSavedMonths = (mn.months === null || sb.months === null) ? null : (mn.months - sb.months);
    setText('cmp-hl-sb-int', savedLabel(sbSavedInt, true));
    setText('cmp-hl-sb-months', savedLabel(sbSavedMonths, false));
    var sbExtraCost = (sb.months === null || av.months === null) ? null : Math.max(0, sb.totalInterest - av.totalInterest);
    setText('cmp-hl-sb-extra', sbExtraCost === null ? '—' : fmtMoney(sbExtraCost));
    var subTxt = '';
    if (sb.firstPayoffMonth !== null && av.firstPayoffMonth !== null) {
      if (sb.firstPayoffMonth < av.firstPayoffMonth) {
        subTxt = tpl('hlFirstWinTpl', { sb: monthsShort(sb.firstPayoffMonth), av: monthsShort(av.firstPayoffMonth), cost: sbExtraCost === null ? '—' : fmtMoney(sbExtraCost) });
      } else if (sb.firstPayoffMonth === av.firstPayoffMonth) {
        subTxt = tpl('hlFirstSameTpl', { m: monthsShort(sb.firstPayoffMonth) });
      } else {
        subTxt = tpl('hlFirstAheadTpl', { av: monthsShort(av.firstPayoffMonth), sb: monthsShort(sb.firstPayoffMonth) });
      }
    }
    setText('cmp-hl-sub', subTxt);

    /* warnings: minimum payment <= monthly interest */
    var warnLines = [];
    for (var d0 = 0; d0 < state.debts.length; d0++) {
      var dd = state.debts[d0];
      var b0 = Math.max(0, fin(dd.balance, 0));
      if (b0 <= 0) { continue; }
      var itr0 = b0 * Math.max(0, fin(dd.apr, 0)) / 1200;
      if (fin(dd.minPay, 0) <= itr0 + 1e-9) {
        warnLines.push('<li>' + esc(tpl('cmpWarnDebtTpl', { name: debtName(dd, d0), min: fmtMoney(fin(dd.minPay, 0)), int: fmtMoney(itr0) })) + '</li>');
      }
    }
    if (warnEl) {
      if (warnLines.length) {
        warnEl.innerHTML = '<strong>' + esc(t('cmpWarnHead')) + '</strong><ul>' + warnLines.join('') + '</ul>';
        warnEl.hidden = false;
      } else { warnEl.hidden = true; warnEl.innerHTML = ''; }
    }
    if (infoEl) {
      var showInfo = (extraEff <= 0);
      infoEl.textContent = showInfo ? t('cmpNoExtraNote') : '';
      infoEl.hidden = !showInfo;
    }

    /* chart */
    var clearing = [];
    if (sb.months !== null) { clearing.push(sb.months); }
    if (av.months !== null) { clearing.push(av.months); }
    var chartEnd;
    if (mn.months !== null) { chartEnd = mn.months; }
    else {
      var mx = 12;
      for (var c0 = 0; c0 < clearing.length; c0++) { if (clearing[c0] * 2 > mx) { mx = clearing[c0] * 2; } }
      chartEnd = Math.min(MAX_MONTHS, mx);
    }
    if (chartEnd < 2) { chartEnd = 2; }
    var n = chartEnd + 1;
    function mkHist(r) {
      var arr = [];
      for (var i = 0; i < n; i++) { arr.push(histAt(r, i)); }
      return arr;
    }
    renderChart(chartEl, {
      n: n,
      xLabel: function (i) { return String(i); },
      aria: t('chartTitle'),
      series: [
        { cls: 'line-3', values: mkHist(mn) },
        { cls: 'line-1', values: mkHist(av) },
        { cls: 'line-2', values: mkHist(sb), dash: true }
      ]
    });

    /* payoff order table */
    var sbMap = perDebtMap(sb), avMap = perDebtMap(av);
    function payoffCell(r, map, id) {
      var rec = map[id];
      if (!rec) { return '—'; }
      if (rec.payoff === null) { return t('neverClearsShort'); }
      return monthsShort(rec.payoff);
    }
    var rowsHtml = [];
    var tBal = 0, tMin = 0, tSbInt = 0, tAvInt = 0;
    for (var d1 = 0; d1 < state.debts.length; d1++) {
      var dbt = state.debts[d1];
      var bl = Math.max(0, fin(dbt.balance, 0));
      if (bl <= 0) { continue; }
      var sbRec = sbMap[dbt.id], avRec = avMap[dbt.id];
      tBal += bl; tMin += Math.max(0, fin(dbt.minPay, 0));
      tSbInt += sbRec ? sbRec.interest : 0; tAvInt += avRec ? avRec.interest : 0;
      rowsHtml.push('<tr>' +
        '<td>' + esc(debtName(dbt, d1)) + '</td>' +
        '<td>' + esc(fmtMoney(bl)) + '</td>' +
        '<td>' + esc(pct1(Math.max(0, fin(dbt.apr, 0))) + '%') + '</td>' +
        '<td>' + esc(fmtMoney(Math.max(0, fin(dbt.minPay, 0)))) + '</td>' +
        '<td>' + esc(payoffCell(sb, sbMap, dbt.id)) + '</td>' +
        '<td>' + esc(payoffCell(av, avMap, dbt.id)) + '</td>' +
        '<td>' + esc(fmtMoney(sbRec ? sbRec.interest : 0)) + '</td>' +
        '<td>' + esc(fmtMoney(avRec ? avRec.interest : 0)) + '</td>' +
        '</tr>');
    }
    rowsHtml.push('<tr class="is-total"><td>' + esc(t('thTotal')) + '</td><td>' + esc(fmtMoney(tBal)) + '</td><td>—</td><td>' + esc(fmtMoney(tMin)) + '</td><td>—</td><td>—</td><td>' + esc(fmtMoney(tSbInt)) + '</td><td>' + esc(fmtMoney(tAvInt)) + '</td></tr>');
    if (orderBody) { orderBody.innerHTML = rowsHtml.join(''); }
  }

  function optName(key) {
    if (key === 'snowball') { return t('optSnowball'); }
    if (key === 'minimum') { return t('optMinimum'); }
    return t('optAvalanche');
  }
  function strName(key) {
    if (key === 'snowball') { return t('strSnowball'); }
    if (key === 'minimum') { return t('strMinimum'); }
    return t('strAvalanche');
  }

  function fillCell(pfx, r, best, strictWin) {
    setText('cmp-' + pfx + '-months', r.months === null ? t('neverClearsShort') : monthsShort(r.months));
    setText('cmp-' + pfx + '-interest', intTxt(r));
    setText('cmp-' + pfx + '-paid', paidTxt(r));
    setText('cmp-' + pfx + '-date', r.months === null ? t('neverClears') : tpl('cmpDateTpl', { date: payoffDate(r.months) }));
    var firstTxt = '—';
    if (r.firstPayoffMonth !== null && r.payoffOrder.length) {
      var f = r.payoffOrder[0];
      var nm = (f.name && String(f.name).trim()) ? f.name : '';
      if (!nm) {
        for (var i = 0; i < state.debts.length; i++) { if (state.debts[i].id === f.id) { nm = debtName(state.debts[i], i); break; } }
      }
      firstTxt = tpl('cmpFirstTpl', { name: nm || f.id, m: monthsShort(f.month) });
    }
    setText('cmp-' + pfx + '-first', firstTxt);
    var winId = 'cmp-win-' + (pfx === 'sb' ? 'snowball' : pfx === 'av' ? 'avalanche' : 'minimum');
    var winEl = $(winId);
    var isWin = !!(strictWin && best.key === (pfx === 'sb' ? 'snowball' : pfx === 'av' ? 'avalanche' : 'minimum'));
    if (winEl) { winEl.hidden = !isWin; }
    var cell = $('cmp-cell-' + (pfx === 'sb' ? 'snowball' : pfx === 'av' ? 'avalanche' : 'minimum'));
    if (cell) { cell.classList.toggle('is-winner', isWin); }
  }

  /* =====================================================================
   * 7. Rendering — tab 2 extra & lump sum
   * ===================================================================== */

  function renderExtra() {
    var ex = state.res.ex;
    var body = $('ex-sens-body');
    var rowsHtml = [];
    for (var i = 0; i < ex.rows.length; i++) {
      var r = ex.rows[i];
      var isCur = Math.abs(r.extra - Math.max(0, state.extra)) < 1e-9;
      var mTxt = r.months === null ? t('neverClearsShort') : monthsShort(r.months);
      var dTxt = r.months === null ? t('neverClears') : payoffDate(r.months);
      var sInt = (r.interestSaved === null) ? '—' : fmtMoney(Math.max(0, r.interestSaved));
      var sMon = (r.monthsSaved === null) ? '—' : monthsShort(Math.max(0, r.monthsSaved));
      rowsHtml.push('<tr' + (isCur ? ' class="is-current"' : '') + '>' +
        '<td>' + esc(fmtMoney(r.extra)) + (isCur ? ' <span class="win-badge">' + esc(t('exCurrentTag')) + '</span>' : '') + '</td>' +
        '<td>' + esc(mTxt) + '</td>' +
        '<td>' + esc(dTxt) + '</td>' +
        '<td>' + esc(r.months === null ? '—' : fmtMoney(r.totalInterest)) + '</td>' +
        '<td>' + esc(sInt) + '</td>' +
        '<td>' + esc(sMon) + '</td>' +
        '</tr>');
    }
    if (body) { body.innerHTML = rowsHtml.join(''); }
    var baseTxt = ex.base.months === null
      ? t('exSensBaseNever')
      : tpl('exSensBaseTpl', { months: monthsShort(ex.base.months), int: fmtMoney(ex.base.totalInterest) });
    setText('ex-sens-base', baseTxt);

    /* lump-sum result */
    var L = ex.lump;
    var before = L.before, after = L.after;
    var hasLump = L.amount > 0;
    var zeroNote = $('ls-zero-note');
    if (zeroNote) { zeroNote.hidden = hasLump; }
    var topVal = (!hasLump || L.interestSaved === null) ? '—' : fmtMoney(Math.max(0, L.interestSaved));
    setText('ls-top', topVal);
    var subTxt = '';
    if (hasLump && L.interestSaved !== null && L.monthsSaved !== null) {
      if (L.monthsSaved === 0 && Math.abs(L.interestSaved) < 0.005) {
        subTxt = t('exLumpTopSubSame');
      } else {
        subTxt = tpl('exLumpTopSubTpl', { before: monthsShort(before.months), after: monthsShort(after.months), saved: monthsShort(Math.max(0, L.monthsSaved)) });
      }
    }
    setText('ls-top-sub', subTxt);

    function mcell(r) { return r.months === null ? t('neverClearsShort') : monthsShort(r.months); }
    function dcell(r) { return r.months === null ? t('neverClears') : payoffDate(r.months); }
    var lsRows = [];
    lsRows.push('<tr><td>' + esc(t('exRowPayoff')) + '</td><td>' + esc(mcell(before)) + '</td><td>' + esc(mcell(after)) + '</td></tr>');
    lsRows.push('<tr><td>' + esc(t('exRowDate')) + '</td><td>' + esc(dcell(before)) + '</td><td>' + esc(dcell(after)) + '</td></tr>');
    lsRows.push('<tr><td>' + esc(t('exRowInterest')) + '</td><td>' + esc(intTxt(before)) + '</td><td>' + esc(intTxt(after)) + '</td></tr>');
    lsRows.push('<tr><td>' + esc(t('exRowPaid')) + '</td><td>' + esc(paidTxt(before)) + '</td><td>' + esc(paidTxt(after)) + '</td></tr>');
    lsRows.push('<tr><td>' + esc(t('exSavedInterest')) + '</td><td>—</td><td>' + esc(L.interestSaved === null ? '—' : fmtMoney(Math.max(0, L.interestSaved))) + '</td></tr>');
    lsRows.push('<tr><td>' + esc(t('exSavedMonths')) + '</td><td>—</td><td>' + esc(L.monthsSaved === null ? '—' : monthsShort(Math.max(0, L.monthsSaved))) + '</td></tr>');
    setHTML('ls-table-body', lsRows.join(''));

    /* chart before vs after */
    var chartEl = $('ex-chart');
    var clearing = [];
    if (after.months !== null) { clearing.push(after.months); }
    if (before.months !== null) { clearing.push(before.months); }
    var maxEnd = 12;
    for (var c0 = 0; c0 < clearing.length; c0++) { if (clearing[c0] > maxEnd) { maxEnd = clearing[c0]; } }
    var chartEnd = maxEnd;
    if (before.months === null) { chartEnd = Math.min(MAX_MONTHS, Math.max(24, maxEnd * 2)); }
    if (chartEnd < 2) { chartEnd = 2; }
    var n = chartEnd + 1;
    function mk(r) {
      var arr = [];
      for (var i = 0; i < n; i++) { arr.push(histAt(r, i)); }
      return arr;
    }
    renderChart(chartEl, {
      n: n,
      xLabel: function (i) { return String(i); },
      aria: t('exChartTitle'),
      series: [
        { cls: 'line-2', values: mk(before), dash: true },
        { cls: 'line-1', values: mk(after) }
      ]
    });
    setText('ex-chart-sub', tpl('exChartSubTpl', { strategy: strName(ex.strategy), extra: fmtMoney(Math.max(0, state.extra)), lump: fmtMoney(L.amount) }));
  }

  /* =====================================================================
   * 8. Rendering — tab 3 schedule
   * ===================================================================== */

  function renderSchedule() {
    var r = state.res.sch;
    var body = $('sch-body');
    var empty = $('sch-empty');
    var wrap = $('sch-table-wrap');
    var neverEl = $('sch-never');
    var hasDebt = sumDebts(state.debts).bal > 0;

    if (!hasDebt) {
      setText('sch-summary', '—');
      if (body) { body.innerHTML = ''; }
      if (empty) { empty.hidden = false; }
      if (wrap) { wrap.hidden = true; }
      if (neverEl) { neverEl.hidden = true; }
      return;
    }
    if (empty) { empty.hidden = true; }
    if (wrap) { wrap.hidden = false; }
    if (neverEl) { neverEl.hidden = r.months !== null; }
    if (r.months === null) {
      setText('sch-summary', tpl('schSummaryNeverTpl', { strategy: strName(r.strategy), n: r.rows.length }));
    } else {
      setText('sch-summary', tpl('schSummaryTpl', {
        strategy: strName(r.strategy), months: monthsShort(r.months), date: payoffDate(r.months),
        int: fmtMoney(r.totalInterest), paid: fmtMoney(r.totalPaid), budget: fmtMoney(r.monthlyBudget)
      }));
    }
    var html = [];
    for (var i = 0; i < r.rows.length; i++) {
      var row = r.rows[i];
      html.push('<tr' + (row.paidOff.length ? ' class="is-paid"' : '') + '>' +
        '<td>' + row.month + '</td>' +
        '<td>' + esc(monthCode(row.month)) + '</td>' +
        '<td>' + esc(fmtMoney(row.payment)) + '</td>' +
        '<td>' + esc(fmtMoney(row.principal)) + '</td>' +
        '<td>' + esc(fmtMoney(row.interest)) + '</td>' +
        '<td>' + esc(fmtMoney(row.balance)) + '</td>' +
        '<td class="text-left paid-cell">' + esc(row.paidOff.length ? row.paidOff.join(', ') : '—') + '</td>' +
        '</tr>');
    }
    if (body) { body.innerHTML = html.join(''); }
  }

  /* =====================================================================
   * 9. Report, saved scenarios, share, CSV, summary
   * ===================================================================== */

  function kvRow(label, value) {
    return '<div><dt>' + esc(label) + '</dt><dd>' + esc(value) + '</dd></div>';
  }

  function renderReport() {
    var c = state.res.cmp, sb = c.snowball, av = c.avalanche, mn = c.minimum;
    var best = state.best || pickBest(c);
    var tot = sumDebts(state.debts);
    var dateStr = todayLabel();
    setText('rp-date-print', dateStr);

    var hasDebt = tot.bal > 0;
    var rows = [];
    rows.push(kvRow(t('rpDateLabel'), dateStr));
    rows.push(kvRow(t('rpDebtCount'), String(state.debts.filter(function (d) { return fin(d.balance, 0) > 0; }).length)));
    rows.push(kvRow(t('rpTotalBalance'), fmtMoney(tot.bal)));
    rows.push(kvRow(t('rpMinTotal'), fmtMoney(tot.min)));
    rows.push(kvRow(t('rpExtra'), fmtMoney(Math.max(0, state.extra))));
    rows.push(kvRow(t('rpBudget'), fmtMoney(tot.min + Math.max(0, state.extra))));
    rows.push(kvRow(t('rpWeightedApr'), pct1(tot.wapr) + '%'));
    rows.push(kvRow(t('rpSnowball'), monthsOrNever(sb.months) + ' · ' + intTxt(sb)));
    rows.push(kvRow(t('rpAvalanche'), monthsOrNever(av.months) + ' · ' + intTxt(av)));
    rows.push(kvRow(t('rpMinimum'), monthsOrNever(mn.months) + ' · ' + intTxt(mn)));
    rows.push(kvRow(t('rpBest'), hasDebt ? optName(best.key) : '—'));
    var savedTxt = '—';
    if (hasDebt && mn.months !== null && best.interest !== null) {
      savedTxt = tpl('rpSavedTpl', { int: fmtMoney(Math.max(0, mn.totalInterest - best.interest)), months: monthsShort(Math.max(0, mn.months - best.months)) });
    }
    rows.push(kvRow(t('rpSavedVsMin'), savedTxt));
    rows.push(kvRow(t('rpFirstSnowball'), firstPayoffText(sb)));
    rows.push(kvRow(t('rpFirstAvalanche'), firstPayoffText(av)));
    setHTML('rp-list', rows.join(''));

    /* strategy comparison */
    var strRows = [];
    var keys = ['avalanche', 'snowball', 'minimum'];
    for (var i = 0; i < keys.length; i++) {
      var r = c[keys[i]];
      var isBest = hasDebt && best.any && best.key === keys[i];
      strRows.push('<tr' + (isBest ? ' class="is-current"' : '') + '>' +
        '<td>' + esc(strName(keys[i])) + (isBest ? ' <span class="win-badge">' + esc(t('winBadge')) + '</span>' : '') + '</td>' +
        '<td>' + esc(monthsOrNever(r.months)) + '</td>' +
        '<td>' + esc(r.months === null ? t('neverClears') : payoffDate(r.months)) + '</td>' +
        '<td>' + esc(intTxt(r)) + '</td>' +
        '<td>' + esc(paidTxt(r)) + '</td>' +
        '</tr>');
    }
    setHTML('rp-strategy-body', strRows.join(''));

    /* debts table */
    var sbMap = perDebtMap(sb), avMap = perDebtMap(av);
    var dRows = [];
    for (var d1 = 0; d1 < state.debts.length; d1++) {
      var dbt = state.debts[d1];
      var bl = Math.max(0, fin(dbt.balance, 0));
      if (bl <= 0) { continue; }
      var sr = sbMap[dbt.id], ar = avMap[dbt.id];
      dRows.push('<tr>' +
        '<td>' + esc(debtName(dbt, d1)) + '</td>' +
        '<td>' + esc(fmtMoney(bl)) + '</td>' +
        '<td>' + esc(pct1(Math.max(0, fin(dbt.apr, 0))) + '%') + '</td>' +
        '<td>' + esc(fmtMoney(Math.max(0, fin(dbt.minPay, 0)))) + '</td>' +
        '<td>' + esc(!sr ? '—' : (sr.payoff === null ? t('neverClearsShort') : monthsShort(sr.payoff))) + '</td>' +
        '<td>' + esc(!ar ? '—' : (ar.payoff === null ? t('neverClearsShort') : monthsShort(ar.payoff))) + '</td>' +
        '</tr>');
    }
    if (!dRows.length) { dRows.push('<tr><td colspan="6">—</td></tr>'); }
    setHTML('rp-debts-body', dRows.join(''));

    renderSaved();
    renderSavedCompare();
  }

  function firstPayoffText(r) {
    if (r.firstPayoffMonth === null || !r.payoffOrder.length) { return '—'; }
    var f = r.payoffOrder[0];
    var nm = (f.name && String(f.name).trim()) ? f.name : f.id;
    if (!(f.name && String(f.name).trim())) {
      for (var i = 0; i < state.debts.length; i++) { if (state.debts[i].id === f.id) { nm = debtName(state.debts[i], i); break; } }
    }
    return tpl('rpFirstTpl', { name: nm, m: monthsShort(f.month) });
  }

  function scenarioFromCurrent(name) {
    return {
      id: 's' + Date.now() + Math.floor(Math.random() * 1000),
      name: name,
      savedAt: new Date().toISOString(),
      cur: state.cur,
      lang: state.lang,
      debts: clone(state.debts),
      extra: Math.max(0, state.extra)
    };
  }
  function defaultScenarioName() {
    var n = state.scenarios.length + 1;
    return tpl('scDefaultNameTpl', { n: n });
  }
  function saveScenario(name, silent) {
    var nm = (name || '').trim();
    if (!nm) { nm = defaultScenarioName(); }
    var replaced = false;
    var sc = scenarioFromCurrent(nm);
    var idx = -1;
    for (var i = 0; i < state.scenarios.length; i++) {
      if (state.scenarios[i].name === nm) { idx = i; break; }
    }
    if (idx >= 0) {
      sc.id = state.scenarios[idx].id;
      state.scenarios[idx] = sc;
      replaced = true;
    } else {
      if (state.scenarios.length >= MAX_SCENARIOS) {
        showToast(t('maxToast'));
        return false;
      }
      state.scenarios.push(sc);
    }
    writeStore(STORE_SC, state.scenarios);
    renderSaved();
    renderSavedCompare();
    if (!silent) {
      showToast(replaced ? t('replacedToast') : t('savedToast'));
      track('scenario_save', { replaced: replaced, count: state.scenarios.length });
    }
    return true;
  }
  function loadScenario(id) {
    var sc = null;
    for (var i = 0; i < state.scenarios.length; i++) {
      if (state.scenarios[i].id === id) { sc = state.scenarios[i]; break; }
    }
    if (!sc) { return; }
    state.cur = sc.cur === 'USD' ? 'USD' : 'KRW';
    try { localStorage.setItem(STORE_CUR, state.cur); } catch (e) { /* ignore */ }
    state.debts = normalizeDebts(sc.debts);
    state.extra = normalizeExtra(sc.extra);
    saveInputs();
    applyCurrencySymbols();
    renderDebtList();
    syncStaticInputs();
    recalcAll();
    showToast(t('loadedToast'));
    track('scenario_load', { name: sc.name });
  }
  function deleteScenario(id) {
    var out = [];
    for (var i = 0; i < state.scenarios.length; i++) {
      if (state.scenarios[i].id !== id) { out.push(state.scenarios[i]); }
    }
    state.scenarios = out;
    writeStore(STORE_SC, state.scenarios);
    renderSaved();
    renderSavedCompare();
    showToast(t('deletedToast'));
    track('scenario_delete', { count: state.scenarios.length });
  }
  function fmtSavedDate(iso) {
    try {
      var d = new Date(iso);
      var m = d.getMonth() + 1, day = d.getDate();
      var hh = d.getHours(); var mi = d.getMinutes();
      var p = function (x) { return x < 10 ? '0' + x : String(x); };
      return m + '/' + day + ' ' + p(hh) + ':' + p(mi);
    } catch (e) { return ''; }
  }
  function scenarioMetrics(sc) {
    var debts = normalizeDebts(sc.debts);
    var extra = normalizeExtra(sc.extra);
    return { debts: debts, extra: extra, cmp: compareAll(debts, extra) };
  }
  function renderSaved() {
    var list = $('rp-saved-list');
    if (!list) { return; }
    var empty = $('rp-saved-empty');
    if (!state.scenarios.length) {
      list.innerHTML = '';
      if (empty) { empty.hidden = false; }
      return;
    }
    if (empty) { empty.hidden = true; }
    var html = [];
    var prevCur = state.cur;
    for (var i = 0; i < state.scenarios.length; i++) {
      var sc = state.scenarios[i];
      state.cur = sc.cur === 'USD' ? 'USD' : 'KRW';
      var m = scenarioMetrics(sc);
      var tot = sumDebts(m.debts);
      var av = m.cmp.avalanche, mn = m.cmp.minimum;
      var savedInt = (mn.months === null || av.months === null) ? null : Math.max(0, mn.totalInterest - av.totalInterest);
      var meta = tpl('scMetaTpl', { date: fmtSavedDate(sc.savedAt), cur: sc.cur, count: m.debts.filter(function (d) { return d.balance > 0; }).length, extra: fmtMoney(m.extra) });
      html.push('<div class="scenario-card" data-id="' + esc(sc.id) + '">' +
        '<div class="scenario-head">' +
        '<div><p class="scenario-name">' + esc(sc.name) + '</p><p class="scenario-meta">' + esc(meta) + '</p></div>' +
        '<div class="scenario-actions">' +
        '<button class="btn btn-sm sc-load" type="button" data-id="' + esc(sc.id) + '">' + esc(t('scLoad')) + '</button>' +
        '<button class="btn btn-sm btn-danger sc-del" type="button" data-id="' + esc(sc.id) + '">' + esc(t('scDelete')) + '</button>' +
        '</div></div>' +
        '<p class="scenario-kpis">' +
        '<span>' + esc(tpl('scKpiBalanceTpl', { v: fmtMoney(tot.bal) })) + '</span>' +
        '<span>' + esc(tpl('scKpiMinTpl', { v: fmtMoney(tot.min) })) + '</span>' +
        '<span>' + esc(tpl('scKpiAvalancheTpl', { months: monthsOrNever(av.months), v: intTxt(av) })) + '</span>' +
        (savedInt !== null ? '<span>' + esc(tpl('scKpiSavedTpl', { v: fmtMoney(savedInt) })) + '</span>' : '') +
        '</p></div>');
      state.cur = prevCur;
    }
    list.innerHTML = html.join('');
  }
  function renderSavedCompare() {
    var head = $('rp-compare-head');
    var body = $('rp-compare-body');
    var emptyEl = $('rp-compare-empty');
    if (!head || !body) { return; }
    if (!state.scenarios.length) {
      head.innerHTML = '';
      body.innerHTML = '';
      if (emptyEl) { emptyEl.hidden = false; }
      return;
    }
    if (emptyEl) { emptyEl.hidden = true; }
    head.innerHTML = '<tr><th>' + esc(t('rpThName')) + '</th><th>' + esc(t('rpThBalance')) + '</th><th>' + esc(t('rpThExtra')) +
      '</th><th>' + esc(t('rpThAvalanche')) + '</th><th>' + esc(t('rpThInterest')) + '</th><th>' + esc(t('rpThSaved')) + '</th></tr>';
    var rows = [];
    var prevCur = state.cur;
    for (var i = 0; i < state.scenarios.length; i++) {
      var sc = state.scenarios[i];
      state.cur = sc.cur === 'USD' ? 'USD' : 'KRW';
      var m = scenarioMetrics(sc);
      var tot = sumDebts(m.debts);
      var av = m.cmp.avalanche, mn = m.cmp.minimum;
      var savedInt = (mn.months === null || av.months === null) ? null : Math.max(0, mn.totalInterest - av.totalInterest);
      rows.push('<tr><td>' + esc(sc.name) + '</td><td>' + esc(fmtMoney(tot.bal)) + '</td><td>' + esc(fmtMoney(m.extra)) +
        '</td><td>' + esc(monthsOrNever(av.months)) + '</td><td>' + esc(intTxt(av)) + '</td><td>' + esc(savedInt === null ? '—' : fmtMoney(savedInt)) + '</td></tr>');
      state.cur = prevCur;
    }
    body.innerHTML = rows.join('');
  }

  /* ---- Share link ---- */
  function currentInputs() {
    return { cur: state.cur, debts: state.debts, extra: Math.max(0, state.extra) };
  }
  function encodeShare(obj) {
    var json = JSON.stringify(obj);
    var b64 = btoa(unescape(encodeURIComponent(json))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    return PAGE_URL + '?lang=' + state.lang + '&cur=' + state.cur + '&s=' + b64;
  }
  function decodeShare(s) {
    try {
      var b = String(s).replace(/-/g, '+').replace(/_/g, '/');
      while (b.length % 4) { b += '='; }
      var json = decodeURIComponent(escape(atob(b)));
      var o = JSON.parse(json);
      if (!o || typeof o !== 'object') { return null; }
      return o;
    } catch (e) { return null; }
  }

  /* ---- CSV ---- */
  function csvCell(v) {
    var s = String(v == null ? '' : v);
    if (/[",\n]/.test(s)) { return '"' + s.replace(/"/g, '""') + '"'; }
    return s;
  }
  function r2(v) { return Math.round(v * 100) / 100; }
  function buildCsv() {
    var r = state.res.sch;
    var out = ['Month,PaymentMonth,Payment,Principal,Interest,RemainingBalance,PaidOff'];
    for (var i = 0; i < r.rows.length; i++) {
      var row = r.rows[i];
      out.push([row.month, monthCode(row.month), r2(row.payment), r2(row.principal), r2(row.interest), r2(row.balance), csvCell(row.paidOff.join('; '))].join(','));
    }
    return out.join('\n') + '\n';
  }
  function downloadCsv() {
    var csv = buildCsv();
    try {
      var blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'debt-payoff-schedule-' + state.schStrategy + '-' + state.cur + '.csv';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
      showToast(t('csvDownloaded'));
      track('csv_download', { strategy: state.schStrategy });
    } catch (e) { showToast(t('copyFailMsg')); }
  }

  function buildSummaryText() {
    var c = state.res.cmp, sb = c.snowball, av = c.avalanche, mn = c.minimum;
    var best = state.best || pickBest(c);
    var tot = sumDebts(state.debts);
    var lines = [];
    lines.push(t('stTitle') + ' · ' + state.cur + ' · ' + todayLabel());
    lines.push('');
    lines.push(tpl('stDebtsTpl', { n: state.debts.filter(function (d) { return fin(d.balance, 0) > 0; }).length, bal: fmtMoney(tot.bal), min: fmtMoney(tot.min), extra: fmtMoney(Math.max(0, state.extra)) }));
    lines.push(tpl('stSnowballTpl', { months: monthsOrNever(sb.months), int: intTxt(sb), paid: paidTxt(sb) }));
    lines.push(tpl('stAvalancheTpl', { months: monthsOrNever(av.months), int: intTxt(av), paid: paidTxt(av) }));
    lines.push(tpl('stMinimumTpl', { months: monthsOrNever(mn.months), int: intTxt(mn), paid: paidTxt(mn) }));
    if (tot.bal > 0 && mn.months !== null && best.interest !== null) {
      lines.push(tpl('stSavedTpl', { int: fmtMoney(Math.max(0, mn.totalInterest - best.interest)), months: monthsShort(Math.max(0, mn.months - best.months)) }));
    }
    function orderNames(r) {
      var names = [];
      for (var i = 0; i < r.payoffOrder.length; i++) {
        var f = r.payoffOrder[i];
        var nm = (f.name && String(f.name).trim()) ? f.name : f.id;
        names.push(nm);
      }
      return names.join(' → ') || '—';
    }
    lines.push(tpl('stOrderSnowballTpl', { names: orderNames(sb) }));
    lines.push(tpl('stOrderAvalancheTpl', { names: orderNames(av) }));
    lines.push('');
    lines.push(t('stDisclaimer'));
    return lines.join('\n');
  }

  /* =====================================================================
   * 10. Recalculate everything
   * ===================================================================== */

  function recalcAll() {
    var debts = state.debts;
    var extra = Math.max(0, state.extra);
    state.extra = extra;
    state.res = {
      cmp: compareAll(debts, extra),
      ex: computeExtra(debts, extra, {
        strategy: state.exStrategy,
        lump: state.lump,
        lumpTarget: state.lumpTarget,
        increments: incrementsFor(state.cur)
      }),
      sch: simulate(debts, extra, state.schStrategy)
    };
    renderLsTarget();
    renderCompare();
    renderExtra();
    renderSchedule();
    renderReport();
  }

  /* =====================================================================
   * 11. Language / theme / currency / tabs
   * ===================================================================== */

  function updateThemeLabel() {
    var lbl = $('theme-label');
    if (lbl) { lbl.textContent = state.theme === 'dark' ? t('themeLight') : t('themeDark'); }
    var btn = $('theme-toggle');
    if (btn) {
      btn.setAttribute('aria-label', state.theme === 'dark'
        ? (state.lang === 'ko' ? '라이트 테마로 전환' : 'Switch to light theme')
        : (state.lang === 'ko' ? '다크 테마로 전환' : 'Switch to dark theme'));
    }
  }

  function applyLang(lang) {
    state.lang = (lang === 'ko') ? 'ko' : 'en';
    document.documentElement.lang = state.lang;
    var els = qsa('[data-i18n]');
    for (var i = 0; i < els.length; i++) {
      var key = els[i].getAttribute('data-i18n');
      if (!key) { continue; }
      var val = (I18N[state.lang] && I18N[state.lang][key] !== undefined) ? I18N[state.lang][key] : I18N.en[key];
      if (val !== undefined) { els[i].textContent = val; }
    }
    var phEls = qsa('[data-i18n-ph]');
    for (var p = 0; p < phEls.length; p++) {
      var pk = phEls[p].getAttribute('data-i18n-ph');
      if (!pk) { continue; }
      var pv = (I18N[state.lang] && I18N[state.lang][pk] !== undefined) ? I18N[state.lang][pk] : I18N.en[pk];
      if (pv !== undefined) { phEls[p].setAttribute('placeholder', pv); }
    }
    var md = qs('meta[name="description"]');
    if (md) { md.setAttribute('content', META_TEXT[state.lang].desc); }
    var ogt = qs('meta[property="og:title"]');
    if (ogt) { ogt.setAttribute('content', META_TEXT[state.lang].title); }
    var ogd = qs('meta[property="og:description"]');
    if (ogd) { ogd.setAttribute('content', META_TEXT[state.lang].desc); }
    document.title = state.lang === 'ko' ? META_TEXT.ko.title : META_TEXT.en.title;

    var langLabel = $('lang-label');
    if (langLabel) { langLabel.textContent = state.lang === 'ko' ? 'EN' : '한국어'; }
    var langBtn = $('lang-toggle');
    if (langBtn) {
      langBtn.setAttribute('aria-label', state.lang === 'ko' ? 'Switch to English' : '한국어로 전환');
      langBtn.setAttribute('title', state.lang === 'ko' ? 'English' : '한국어');
    }
    updateThemeLabel();
    applyCurrencySymbols();
    renderDebtList();
    syncStaticInputs();
    recalcAll();
  }

  function applyTheme(theme) {
    state.theme = theme === 'dark' ? 'dark' : 'light';
    if (state.theme === 'dark') { document.documentElement.setAttribute('data-theme', 'dark'); }
    else { document.documentElement.removeAttribute('data-theme'); }
    updateThemeLabel();
  }

  function setCurrency(cur, loadDefaults) {
    state.cur = cur === 'USD' ? 'USD' : 'KRW';
    try { localStorage.setItem(STORE_CUR, state.cur); } catch (e) { /* ignore */ }
    if (loadDefaults) {
      var d = defaultsFor(state.cur);
      state.debts = normalizeDebts(d.debts);
      state.extra = d.extra;
      state.lump = d.lump;
      state.lumpTarget = 'high';
      renderDebtList();
      syncStaticInputs();
    }
    applyCurrencySymbols();
    saveInputs();
    recalcAll();
  }

  function tabFromLocation() {
    var h = (location.hash || '').replace(/^#/, '').toLowerCase();
    if (TAB_IDS.indexOf(h) !== -1) { return h; }
    try {
      var p = new URLSearchParams(location.search).get('tab');
      if (p && TAB_IDS.indexOf(p.toLowerCase()) !== -1) { return p.toLowerCase(); }
    } catch (e) { /* ignore */ }
    return null;
  }

  function activateTab(tab, opts) {
    if (TAB_IDS.indexOf(tab) === -1) { tab = 'compare'; }
    state.tab = tab;
    var btns = qsa('.tab-btn');
    for (var i = 0; i < btns.length; i++) {
      var on = btns[i].getAttribute('data-tab') === tab;
      btns[i].classList.toggle('active', on);
      btns[i].setAttribute('aria-selected', on ? 'true' : 'false');
      btns[i].tabIndex = on ? 0 : -1;
      if (on) { try { btns[i].scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) { /* ignore */ } }
    }
    var panels = qsa('.tab-panel');
    for (var j = 0; j < panels.length; j++) {
      var isOn = panels[j].getAttribute('data-panel') === tab;
      panels[j].hidden = !isOn;
      panels[j].classList.toggle('active', isOn);
    }
    var o = opts || {};
    if (!o.silent) {
      try { history.replaceState(null, '', '#' + tab); } catch (e) { location.hash = tab; }
    }
    if (tab === 'report') { renderReport(); }
    if (!o.noTrack && state.initialized) { track('tab_switch', { tab: tab }); }
  }

  /* =====================================================================
   * 12. Events
   * ===================================================================== */

  function bindEvents() {
    var langBtn = $('lang-toggle');
    if (langBtn) {
      langBtn.addEventListener('click', function () {
        var next = state.lang === 'ko' ? 'en' : 'ko';
        applyLang(next);
        try { localStorage.setItem(STORE_LANG, next); } catch (e) { /* ignore */ }
        track('lang_switch', { lang: next });
      });
    }
    var themeBtn = $('theme-toggle');
    if (themeBtn) {
      themeBtn.addEventListener('click', function () {
        var next = state.theme === 'dark' ? 'light' : 'dark';
        applyTheme(next);
        try { localStorage.setItem(STORE_THEME, next); } catch (e) { /* ignore */ }
        track('theme_switch', { theme: next });
      });
    }
    var curBtn = $('cur-toggle');
    if (curBtn) {
      curBtn.addEventListener('click', function () {
        var next = state.cur === 'USD' ? 'KRW' : 'USD';
        setCurrency(next, true);
        showToast(t('curSwitchedToast'));
        track('currency_switch', { cur: next });
      });
    }
    var tabBtns = qsa('.tab-btn');
    for (var i = 0; i < tabBtns.length; i++) {
      (function (btn) {
        btn.addEventListener('click', function () { activateTab(btn.getAttribute('data-tab')); });
        btn.addEventListener('keydown', function (ev) {
          if (ev.key !== 'ArrowRight' && ev.key !== 'ArrowLeft') { return; }
          var idx = TAB_IDS.indexOf(btn.getAttribute('data-tab'));
          var next = ev.key === 'ArrowRight' ? (idx + 1) % TAB_IDS.length : (idx - 1 + TAB_IDS.length) % TAB_IDS.length;
          activateTab(TAB_IDS[next]);
          var nb = qs('.tab-btn[data-tab="' + TAB_IDS[next] + '"]');
          if (nb) { nb.focus(); }
        });
      })(tabBtns[i]);
    }
    window.addEventListener('hashchange', function () {
      var tb = tabFromLocation();
      if (tb && tb !== state.tab) { activateTab(tb, { silent: true }); }
    });

    /* debts list (delegated) */
    var list = $('debt-list');
    if (list) {
      list.addEventListener('input', function (ev) {
        var el = ev.target;
        var row = el && el.closest ? el.closest('.debt-row') : null;
        if (!row) { return; }
        var idx = parseInt(row.getAttribute('data-index'), 10);
        if (!(idx >= 0 && idx < state.debts.length)) { return; }
        var d = state.debts[idx];
        if (el.classList.contains('debt-name')) { d.name = String(el.value || '').slice(0, 40); }
        else if (el.classList.contains('debt-bal')) { d.balance = Math.max(0, fin(parseFloat(el.value), 0)); }
        else if (el.classList.contains('debt-apr')) { d.apr = clamp(fin(parseFloat(el.value), 0), 0, 100); }
        else if (el.classList.contains('debt-min')) { d.minPay = Math.max(0, fin(parseFloat(el.value), 0)); }
        saveInputs();
        debounce('recalc', function () { recalcAll(); }, 220);
      });
      list.addEventListener('click', function (ev) {
        var el = ev.target;
        var btn = el && el.closest ? el.closest('.debt-remove') : null;
        if (!btn) { return; }
        var id = btn.getAttribute('data-id');
        var out = [];
        for (var k = 0; k < state.debts.length; k++) { if (state.debts[k].id !== id) { out.push(state.debts[k]); } }
        state.debts = out;
        saveInputs();
        renderDebtList();
        recalcAll();
        track('debt_remove', { count: state.debts.length });
      });
    }
    var addBtn = $('debt-add');
    if (addBtn) {
      addBtn.addEventListener('click', function () {
        if (state.debts.length >= MAX_DEBTS) { showToast(t('maxDebtsToast')); return; }
        var n = state.debts.length + 1;
        var id = 'd' + Date.now().toString(36) + Math.floor(Math.random() * 1000);
        state.debts.push({ id: id, name: '', balance: 0, apr: 0, minPay: 0 });
        saveInputs();
        renderDebtList();
        recalcAll();
        var rows = qsa('#debt-list .debt-row');
        if (rows.length) {
          var inp = rows[rows.length - 1].querySelector('.debt-name');
          if (inp) { try { inp.focus(); } catch (e) { /* ignore */ } }
        }
        track('debt_add', { count: state.debts.length });
      });
    }
    var sampleBtn = $('debt-sample');
    if (sampleBtn) {
      sampleBtn.addEventListener('click', function () {
        var d = defaultsFor(state.cur);
        state.debts = normalizeDebts(d.debts);
        state.extra = d.extra;
        saveInputs();
        renderDebtList();
        syncStaticInputs();
        recalcAll();
        track('sample_load', { cur: state.cur });
      });
    }
    var clearBtn = $('debt-clear');
    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        state.debts = [];
        saveInputs();
        renderDebtList();
        recalcAll();
        track('debt_clear', {});
      });
    }

    var exInp = $('cmp-extra');
    if (exInp) {
      exInp.addEventListener('input', function () {
        state.extra = Math.max(0, fin(parseFloat(exInp.value), 0));
        saveInputs();
        debounce('recalc', function () { recalcAll(); }, 220);
      });
    }
    var lsInp = $('ls-amount');
    if (lsInp) {
      lsInp.addEventListener('input', function () {
        state.lump = Math.max(0, fin(parseFloat(lsInp.value), 0));
        saveInputs();
        debounce('recalc', function () { recalcAll(); }, 220);
      });
    }
    var lsSel = $('ls-target');
    if (lsSel) {
      lsSel.addEventListener('change', function () {
        state.lumpTarget = lsSel.value || 'high';
        saveInputs();
        recalcAll();
      });
    }
    var exSel = $('ex-strategy');
    if (exSel) {
      exSel.addEventListener('change', function () {
        state.exStrategy = exSel.value === 'snowball' ? 'snowball' : 'avalanche';
        saveInputs();
        recalcAll();
        track('extra_strategy', { strategy: state.exStrategy });
      });
    }
    var schSel = $('sch-strategy');
    if (schSel) {
      schSel.addEventListener('change', function () {
        state.schStrategy = (schSel.value === 'snowball' || schSel.value === 'minimum') ? schSel.value : 'avalanche';
        saveInputs();
        recalcAll();
        track('schedule_strategy', { strategy: state.schStrategy });
      });
    }

    var cmpCopy = $('cmp-copy');
    if (cmpCopy) {
      cmpCopy.addEventListener('click', function () {
        copyText(buildSummaryText(), t('copyOk'));
        track('copy_result', {});
      });
    }
    var schCsv = $('sch-csv');
    if (schCsv) { schCsv.addEventListener('click', downloadCsv); }
    var rpCsv = $('rp-csv');
    if (rpCsv) { rpCsv.addEventListener('click', downloadCsv); }
    var schCopy = $('sch-copy');
    if (schCopy) {
      schCopy.addEventListener('click', function () {
        copyText(buildCsv(), t('csvCopied'));
        track('copy_csv', {});
      });
    }
    var rpSummary = $('rp-summary');
    if (rpSummary) {
      rpSummary.addEventListener('click', function () {
        copyText(buildSummaryText(), t('summaryCopied'));
        track('copy_summary', {});
      });
    }
    var rpShare = $('rp-share');
    if (rpShare) {
      rpShare.addEventListener('click', function () {
        copyText(encodeShare(currentInputs()), t('shareCopied'));
        track('share_link', {});
      });
    }
    var rpPrint = $('rp-print');
    if (rpPrint) { rpPrint.addEventListener('click', function () { track('print_report', {}); try { window.print(); } catch (e) { /* ignore */ } }); }
    var rpPrint2 = $('rp-print2');
    if (rpPrint2) { rpPrint2.addEventListener('click', function () { track('print_report', {}); try { window.print(); } catch (e) { /* ignore */ } }); }
    var rpSave = $('rp-save');
    if (rpSave) {
      rpSave.addEventListener('click', function () {
        var inp = $('rp-name');
        var ok = saveScenario(inp ? inp.value : '', false);
        if (ok && inp) { inp.value = ''; }
      });
    }
    var rpName = $('rp-name');
    if (rpName) {
      rpName.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter') {
          ev.preventDefault();
          var ok = saveScenario(rpName.value, false);
          if (ok) { rpName.value = ''; }
        }
      });
    }
    var savedList = $('rp-saved-list');
    if (savedList) {
      savedList.addEventListener('click', function (ev) {
        var el = ev.target;
        if (!el || !el.closest) { return; }
        var loadBtn = el.closest('.sc-load');
        var delBtn = el.closest('.sc-del');
        if (loadBtn) { loadScenario(loadBtn.getAttribute('data-id')); }
        else if (delBtn) { deleteScenario(delBtn.getAttribute('data-id')); }
      });
    }
    /* tool-link click tracking */
    document.addEventListener('click', function (ev) {
      var el = ev.target;
      if (!el || !el.closest) { return; }
      var a = el.closest('a[data-tool], a[data-gumroad]');
      if (!a) { return; }
      if (a.getAttribute('data-tool')) { track('tool_click', { tool: a.getAttribute('data-tool') }); }
      if (a.getAttribute('data-gumroad')) { track('gumroad_click', { item: a.getAttribute('data-gumroad') }); }
    });
  }

  function registerServiceWorker() {
    if ('serviceWorker' in navigator && location.protocol === 'https:') {
      try {
        navigator.serviceWorker.register('./sw.js').catch(function () { /* ignore */ });
      } catch (e) { /* ignore */ }
    }
  }

  /* =====================================================================
   * 13. Init
   * ===================================================================== */

  function init() {
    var sp = null;
    try { sp = new URLSearchParams(location.search); } catch (e0) { sp = null; }

    var lang = sp ? sp.get('lang') : null;
    if (lang !== 'ko' && lang !== 'en') {
      try { lang = localStorage.getItem(STORE_LANG); } catch (e2) { lang = null; }
    }
    if (lang !== 'ko' && lang !== 'en') { lang = DEFAULT_LANG; }
    state.lang = lang;

    var theme = null;
    try { theme = localStorage.getItem(STORE_THEME); } catch (e3) { theme = null; }
    applyTheme(theme === 'dark' ? 'dark' : 'light');

    var cur = sp ? (sp.get('cur') || '').toUpperCase() : null;
    if (cur !== 'KRW' && cur !== 'USD') {
      try { cur = localStorage.getItem(STORE_CUR); } catch (e4) { cur = null; }
    }
    if (cur !== 'KRW' && cur !== 'USD') { cur = lang === 'ko' ? 'KRW' : 'USD'; }

    var shared = sp ? sp.get('s') : null;
    var sharedObj = shared ? decodeShare(shared) : null;
    var shareOk = false;
    if (sharedObj) {
      if (sharedObj.cur === 'KRW' || sharedObj.cur === 'USD') { cur = sharedObj.cur; }
      shareOk = true;
    }
    state.cur = cur;

    var d = defaultsFor(state.cur);
    state.debts = normalizeDebts(d.debts);
    state.extra = d.extra;
    state.lump = d.lump;
    state.lumpTarget = 'high';
    state.exStrategy = 'avalanche';
    state.schStrategy = 'avalanche';

    if (shareOk) {
      state.debts = normalizeDebts(sharedObj.debts);
      state.extra = normalizeExtra(sharedObj.extra);
    } else {
      var stored = readStore(STORE_INPUTS);
      if (stored && stored.cur === state.cur && Array.isArray(stored.debts)) {
        state.debts = normalizeDebts(stored.debts);
        state.extra = normalizeExtra(stored.extra);
        state.lump = Math.max(0, fin(stored.lump, d.lump));
        state.lumpTarget = stored.lumpTarget || 'high';
        state.exStrategy = stored.exStrategy === 'snowball' ? 'snowball' : 'avalanche';
        state.schStrategy = (stored.schStrategy === 'snowball' || stored.schStrategy === 'minimum') ? stored.schStrategy : 'avalanche';
      }
    }

    var sc = readStore(STORE_SC);
    state.scenarios = Array.isArray(sc) ? sc.filter(function (x) { return x && x.id && Array.isArray(x.debts); }) : [];

    bindEvents();
    syncStaticInputs();
    state.initialized = true;
    applyLang(state.lang);

    var y = $('year'); if (y) { y.textContent = String(new Date().getFullYear()); }

    var initialTab = tabFromLocation() || 'compare';
    activateTab(initialTab, { silent: true, noTrack: true });

    if (shared) {
      if (shareOk) { showToast(t('shareLoadedToast')); }
      else { showToast(t('shareFailToast')); }
    }

    registerServiceWorker();
  }

  /* Debug / verification hook (pure calculation helpers) */
  window.DPL = {
    DEFAULTS_KRW: DEFAULTS_KRW,
    DEFAULTS_USD: DEFAULTS_USD,
    defaultsFor: defaultsFor,
    incrementsFor: incrementsFor,
    normalizeDebts: normalizeDebts,
    normalizeExtra: normalizeExtra,
    simulate: simulate,
    compareAll: compareAll,
    computeExtra: computeExtra,
    pickBest: pickBest,
    niceCeil: niceCeil,
    state: state,
    encodeShare: encodeShare,
    decodeShare: decodeShare,
    buildCsv: buildCsv,
    buildSummaryText: buildSummaryText,
    saveScenario: saveScenario,
    constants: {
      PAGE_URL: PAGE_URL,
      MAX_SCENARIOS: MAX_SCENARIOS,
      MAX_DEBTS: MAX_DEBTS,
      MAX_MONTHS: MAX_MONTHS,
      EPS: EPS
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
