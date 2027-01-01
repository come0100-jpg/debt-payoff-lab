# Debt Payoff Snowball vs. Avalanche Lab

다중 대출·신용카드·학자금을 **눈덩이(소액부터) vs 눈사태(고금리부터) vs 최소 납입만** 세 전략으로 비교하는 무료 부채 상환 계산기(PWA).

- 라이브: **https://come0100-jpg.github.io/debt-payoff-lab/** (`?lang=ko|en`, `?cur=KRW|USD`, 해시 `#compare` `#extra` `#schedule` `#report`)
- 저장소: https://github.com/come0100-jpg/debt-payoff-lab (공개, `main` `/(root)` Pages)
- 스택: 정적 HTML/CSS/JS(서버·DB 없음), `manifest.webmanifest`·`sw.js`(오프라인 캐시 `dpl-v5`), 192/512 아이콘, EN/KR 전환, 다크 모드, 390px 반응형
- GA4 `G-DNGVSZ3SN9`, Search Console 메타 태그 `7sjiQkniqBEq8O-aoL6-lUir7AMXsJ01keIUMbL_LYg`, `robots.txt`·`sitemap.xml`
- 법적 페이지: `privacy.html`, `terms.html`, `contact.html` (한/영)

## 1. 탭·기능

| 탭 | 내용 |
|---|---|
| `#compare` | 부채 목록(이름·잔액·연이자율 APR·월 최소 납입액, 추가/수정/삭제, 최대 12개, KR 샘플 5종·US 샘플 5종) + 월 추가 상환액. **눈덩이·눈사태·최소 납입만** 3전략의 완납까지 개월·완납 예정일·총이자·총 상환액·첫 완납 항목, 최저 이자 전략 배지, 최소 납입만 대비 절감(이자·개월), 눈덩이의 추가 이자(빠른 첫 완납의 대가), 잔액 감소 SVG 차트(최소 납입만 실선 청록·눈사태 실선 남색·눈덩이 점선 주황), 부채별 완납 순서·부채별 이자 표, 최소 납입 ≤ 월 이자 경고, 추가 상환 0 안내 |
| `#extra` | ① 월 추가 상환 민감도(₩0/5만/10만/20만/30만/50만, $0/50/100/200/300/500 + 현재 입력값): 완납까지·완납 예정일·총이자·이자 절감·단축 기간을 최소 납입만(추가 0)과 비교. ② 일시 목돈 상환: 금액·적용 대상(고금리부터/소액부터/특정 부채) → 목돈 없이 vs 넣으면의 완납까지·완납 예정일·총이자·총 상환액·절감 이자·단축 기간 + 전/후 잔액 SVG 차트 |
| `#schedule` | 선택한 전략(눈사태/눈덩이/최소 납입만)의 월별 스케줄: 회차·납입 월(YYYY-MM)·납입액·원금·이자·남은 잔액·완납 항목. **CSV 내려받기**(BOM 포함 UTF-8)·CSV 복사 |
| `#report` | 한 페이지 요약(작성일·부채 수·총 잔액·월 최소 납입·월 추가·월 총 납입·가중평균 금리·전략별 완납/이자·최저 이자 전략·최소 납입 대비 절감·첫 완납), 전략 비교표·부채 표, 시나리오 저장·불러오기·삭제(localStorage 최대 8)·저장 시나리오 비교표, 공유 링크(base64url, `?s=`), 요약 복사, 1페이지 인쇄/PDF(`@media print`) |

공통: 상단 통화 전환(₩ KRW ↔ $ USD, 통화별 샘플 데이터 로드), 언어(EN/한국어), 다크/라이트, Service Worker(네트워크 우선·오프라인 캐시), FAQ 6문항, 하단 Gumroad·블로그·유튜브·기존 18곳 유틸리티 링크, 알리익스프레스 제휴 용품 5종(고지문 포함).

## 2. 계산 규칙 (앱·Python 검산 동일)

- 매월 각 부채: `이자 = 잔액 × APR ÷ 12` → 잔액에 더한 뒤 최소 납입액 적용(잔액보다 크면 잔액만 납입, 그 달에 완납).
- 눈덩이/눈사태: 매월 최소 납입 후 남은 예산 `(원래 최소 납입 합계 + 추가 상환액) − 그 달 납입액`을 아직 남은 부채 중 **눈덩이 = 현재 잔액 최소**(동률이면 금리 높은 순, 그다음 원래 순서), **눈사태 = APR 최고**(동률이면 잔액 적은 순) 순서로 배분(한 부채가 다 갚기면 다음 부채로). 즉 다 갚은 부채의 최소 납입액은 다음 대상으로 넘어가고, 전부 갚을 때까지 매달 총 납입액은 일정.
- 최소 납입만: 추가 상환 없음, 풀린 최소 납입액 재배분 없음(그 부채의 최소 납입액만 계속).
- 일시 목돈: 첫 달 전(0개월 차)에 대상 순서대로 잔액을 줄임. 이후 매달 예산은 그대로.
- 잔액 ≤ 0.005(반올림 최소 단위)이면 0으로 간주해 완납 처리. 1,200개월 안에 다 갚지 못하면 `neverClears = true`(완납 개월·총이자 `—`로 표시).
- 완납 예정일 = 이번 달 + 완납 개월 수(예: 2027-01 + 38개월 = 2030-03), 스케줄의 납입 월 = 이번 달 + 회차.
- 경고: 어떤 부채의 월 최소 납입액 ≤ 이번 달 이자(잔액 × APR ÷ 12)이면 경고 표시(최소 납입만으로는 줄지 않음).
- 최저 이자 전략: 완납되는 전략 중 총이자 최소(동률이면 개월 적은 쪽, 그래도 동률이면 눈사태 우선).

## 3. 검산 (2027-01-01)

- Python 독립 검산 `verify_calculations.py`: **219/219 통과** → `evidence/verification-results.json`
  — 단일 부채 폐쇄형 분할상환 공식(4케이스)과 총이자 일치, 부채 0원·잔액 0원, 최소 납입 캡, 눈덩이/눈사태 순서(3부채 케이스), 기본 KR/USD 샘플의 구조 불변식(합계·행 합계·단조 감소·각 부채 1회 완납 등), 최소 납입 ≤ 이자(최소 납입만 1,200개월 미완납·눈사태 +50만 3개월 ₩30,102), 추가 상환 단조성, 일시 상환(전액 덮기·특정 부채·고금리/소액 순서), APR 동률 타이브레이크, 0% APR, `computeExtra` 구조.
- 라이브 JS–Python 대조: 임시 `_verify.html`(캡처 후 삭제, 라이브 404 확인)에서 배포된 `window.DPL`로 27케이스 비교 → **321/321 일치**(sim 284/284 · extra 37/37), 페이지 오류 0, Service Worker 제어 확인 → `evidence/live-compare-results.json`, `evidence/live-compare-inputs.json`.

대표값(기본 샘플, 2027-01 시작):

| 구분 | 눈덩이 | 눈사태 | 최소 납입만 |
|---|---|---|---|
| KR (추가 ₩20만) | 38개월 · 이자 ₩3,269,639 · 총 ₩37,469,639 · 첫 완납 카드론 8개월 | **38개월 · 이자 ₩3,114,893** · 총 ₩37,314,893 · 첫 완납 신용카드 12개월 | 112개월 · 이자 ₩5,225,321 · 총 ₩39,425,321 · 첫 완납 카드론 36개월 |
| US (추가 $150) | 39개월 · 이자 $6,711.04 | **38개월 · 이자 $6,269.33** | 59개월 · 이자 $9,856.40 |

- KR 눈사태: 최소 납입만 대비 이자 ₩2,110,428 절약 · 74개월 단축. 눈덩이는 눈사태보다 이자 ₩154,746 더 냄(첫 완납은 8개월 vs 12개월로 4개월 빠름).
- KR 추가 상환 민감도(눈사태): +0 → 49개월 ₩4,826,942 · +5만 46개월 ₩4,135,133 · +10만 43개월 ₩3,691,783 · +20만 38개월 ₩3,114,893 · +30만 34개월 ₩2,728,586 · +50만 29개월 ₩2,214,942.
- KR 일시 상환 ₩3,000,000(고금리부터): 이자 ₩953,731 절약 · 4개월 단축(38→34개월, 이자 ₩2,161,162).
- US 일시 상환 $2,000: 이자 $1,563.27 절약 · 3개월 단축(38→35개월).

## 4. 알리익스프레스 제휴

- 트래킹 ID **`utility-debt-payoff-gear`** 신규 생성(포털 전체 25개) — 증빙 `evidence/18-aliexpress-tracking-id-created.png`
- Link Generator Ship to **Korea + United States** / Ad Center 검색(Promote now)으로 5종 생성, `curl -sI` 302 → item ID + `aff_fsk` + `aff_platform` 확인. 모두 `rel="sponsored nofollow noopener"` + EN/KR 고지문:

| # | 상품 | 아이템 ID | 링크 |
|---|---|---|---|
| 1 | A7 Leather Budget Binder — 6-Ring Cash Envelope Wallet with Zipper (11% 수수료) | 1005009508133072 | https://s.click.aliexpress.com/e/_c3d8NyCk |
| 2 | Hardcover Budget Planner Notebook — 12-Month Calendar | 1005012387435298 | https://s.click.aliexpress.com/e/_c3KIYmAY |
| 3 | 12-Digit Large LCD Display Calculator — Solar & Battery | 1005013464359806 | https://s.click.aliexpress.com/e/_c4m5eT92 |
| 4 | 13/25-Pocket Accordion File Folder — Receipt, Bill & Document Holder | 1005006868762461 | https://s.click.aliexpress.com/e/_c4DQmowC |
| 5 | A4 13/25/37-Pocket Accordion File Organizer with Cover | 1005012919841191 | https://s.click.aliexpress.com/e/_c3F4kOXw |

- 증빙: `evidence/19-aliexpress-link-generator.png`, `evidence/20-affiliate-gear-section-ko.png`

## 5. Search Console (come0100@gmail.com)

- 속성 `https://come0100-jpg.github.io/debt-payoff-lab/` 추가 → **소유권 자동 확인**(HTML 태그·Google 애널리틱스) — `evidence/15-search-console-verified.png`
- `sitemap.xml` 제출 → 첫 수집 **“가져올 수 없음”, 0페이지**(기존 11~18호와 같은 패턴, 추후 ‘성공’ 전환 재확인 필요) — `evidence/16-search-console-sitemap.png`
- 홈 URL **색인 생성 요청 완료**(“우선순위 크롤링 대기열에 추가되었습니다”) — `evidence/17-search-console-index-requested.png`

## 6. 상호 링크

- 19호 본문: 1번 탭 → 10호 `pay-loan-lab` · 17호 `compound-fire-lab` · 12호 `subscription-audit-lab` (`data-tool` 클릭 추적). 푸터에 기존 18곳 + Gumroad + 블로그 + YouTube.
- **기존 18곳 푸터에 19호 링크 추가·푸시·라이브 확인 완료**: everyday-smart-tools `7ef96cb` · creator-text-tools `c5c6a8c` · quick-file-converter `e71f57a` · marathon-pace-lab `3456f9d` · qr-share-kit `9876e11` · global-size-unit-converter `24a6ddb` · runlog-shoe-mileage `c61befa` · global-trip-cost-planner `14c41ec` · kr-benefit-calculator `f66d74b` · pay-loan-lab `691a847` · calorie-fasting-lab `10d736f` · subscription-audit-lab `af2b02e` · timezone-business-day-lab `d977f20` · fuel-ev-commute-lab `fb96105` · rent-vs-buy-lab `ccbf609` · air-fryer-oven-lab `2bab443` · compound-fire-lab `b0238eb` · auto-loan-lease-lab `169863c` (전부 라이브 HTML에 `debt-payoff-lab/` 링크 1개 확인).

## 7. 저장소 커밋

`d5f7d3a` Initial deploy(+임시 검증 페이지) → `0ab8ebc` 검증 입력 increments 명시 → `f14ba04` 검증 페이지 제거·321/321 기록 → `722cc8f` 차트 눈덩이 점선(v=b, `dpl-v2`) → `adfaf8f` 2번 탭 민감도 표 전체 폭(v=c, `dpl-v3`) → `e9e6708` 미완납 표시 정리·CSV 개행(v=d, `dpl-v4`) → `0cbdbe2`·`6949daf` 390px 미리보기 임시 페이지 → `1d41f32` 알리 제휴 5종·privacy 트래킹 ID(v=e, `dpl-v5`) → (최종) README·증빙 추가.

## 8. 파일

- `index.html` · `style.css` · `app.js` (i18n EN/KR 사전 포함, 계산·검증 훅 `window.DPL`)
- `manifest.webmanifest` · `sw.js` · `icon-192.png` · `icon-512.png` · `robots.txt` · `sitemap.xml` · `.nojekyll`
- `privacy.html` · `terms.html` · `contact.html`
- `verify_calculations.py` → `evidence/verification-results.json` · `evidence/live-compare-inputs.json` · `evidence/live-compare-results.json`
- `evidence/01~20-*.png` 배포 증빙 (데스크톱 KR 1~4탭·차트·표·경고, EN/USD 다크, 390px 모바일 4탭, Search Console 3장, 알리 3장)
