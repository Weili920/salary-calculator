# salary-calculator — plan

Salary Calculator (薪資試算) is a small Windows app that works out an employee's take-home pay in
Taiwan: labor insurance, health insurance, the voluntary pension contribution and income tax, the
year-end bonus with the supplementary health premium, overtime pay, and what the employer pays.
The rates come from `rules.json`, built in and updated from this repo.

## v0.1 (2026-12-17)

### Window
- Opens centered at 1100×780 CSS px the first time, then where it was last closed (maximized
  too). Minimum 860×560. Starting it again shows the running copy's window.
- Browser behavior is off: no browser shortcut keys (F5, Ctrl+R/P/F/G/U) or zoom, no DevTools,
  dropped files are ignored, links never navigate the window, only text fields get a context
  menu.
- The top bar: the year whose rates are used (the years rules.json has; this year by default)
  and the language.

### Inputs (left)
- Monthly: salary (default 40,000), insured salary (empty: the salary; for an employer that
  insures at another amount), health-insurance dependents (− / +, 0–10, at most 3 are charged),
  own pension contribution (0–6%).
- Bonuses and overtime: year-end bonus in months (0–24, decimals allowed, default 1), other
  bonuses a year, and overtime as "hours each × times a month" on workdays (up to 4 h), rest days
  (up to 12 h) and national holidays (up to 12 h).
- Income tax: "Married, spouse has no income", and other dependents claimed (0–20).
- Amounts accept commas, spaces, "NT$" or "元"; a field that isn't a number keeps the last good
  value; leaving a field writes it back tidily (40,000). Everything recalculates as you type and
  is saved 0.4 s after the last change.

### Grades
- Each insurance uses the smallest grade at or above the insured salary, or the top grade.
- Labor insurance: the full-time grades start at the minimum wage (29,500 in 2026, 30,900 in
  2027) and stop at 45,800; below the minimum wage the part-time grades (11,100 …) apply, with a
  note.
- Health insurance: from the minimum wage to 313,000. Pension: from 1,500 to 150,000.

### A month
- Salary, + overtime pay, − labor insurance (ordinary + employment insurance, shown apart),
  − health insurance (a person's premium × people), − own pension contribution = take-home.
- Labor insurance: grade × ordinary rate × 20% and grade × 1% × 20%, each rounded (half up).
  2026: 11.5% + 1%; 2027: 12% + 1%.
- Health insurance: grade × 5.17% × 30%, rounded, × (1 + dependents up to 3).
- Own pension contribution: pension wage × rate, rounded.
- Below: the three insured amounts, and the part-time note when it applies.

### A year
- Salary × 12, + bonuses (year-end months × salary, rounded, + other bonuses), + overtime × 12,
  − insurance × 12, − own pension × 12, − supplementary health premium, − income tax = take-home;
  the average a month; what goes into the pension account (employer's 6% and your own) a year.
- Supplementary premium (二代健保): 2.11% of the year's bonuses above 4 × the health grade.

### Income tax
- Salary income: salary × 12 + bonuses − own pension × 12 (the contribution isn't taxed;
  overtime within the legal limit is tax-free and left out).
- − salary deduction (227,000, or the income if less), − exemptions (101,000 a person: you, a
  spouse without income, dependents), − standard deduction (136,000; 272,000 married), − basic
  living expense difference (persons × 220,000 − exemptions − standard deduction, if positive)
  = net taxable income; tax by brackets 5% to 610,000, 12% to 1,380,000, 20% to 2,770,000, 30%
  to 5,190,000, then 40%, rounded.
- The tax the own pension contribution saves, and a note: income of 2026 is filed in May 2027
  (115 年度); salary only, standard deduction; monthly withholding may differ.

### What the employer pays a month
- Labor insurance (70% of each rate), health insurance (grade × 5.17% × 60% × 1.56, the average
  dependents), pension 6% of the pension wage, the wage arrears fund (0.025% of the labor grade),
  and the total with the salary. Occupational accident insurance depends on the industry and is
  left out.

### Overtime a month
- Hourly wage: salary ÷ 240. Workdays: the first 2 hours ×4/3, the next 2 ×5/3. Rest days: the
  first 2 hours ×4/3, hours 3–8 ×5/3, 9–12 ×8/3. National holidays: a day's wage (8 hours) for up
  to 8 hours, then hours 9–10 ×4/3, 11–12 ×5/3. Each kind rounded.
- Overtime hours this month (a national holiday's first 8 hours don't count), with a warning
  above 46.

### Copy
- The whole estimate as text: the two take-home figures, then every card's rows
  (`Labor insurance: −NT$1,145`). The overtime card only when there is overtime.

### The rates
- `rules.json` in the repo: `schema` (1), `updated` (YYYY-MM-DD), `sources`, and `years`
  ("2026" → `minWage`, `labor` {ordinary, employment, employee, employer, grades, partTime},
  `health` {rate, employee, employer, employerDependents, maxDependents, grades, supplement,
  bonusTimes}, `pension` {employer, selfMax, grades}, `wageFund`, `tax` {exemption, standard,
  standardMarried, salaryDeduction, basicLiving, brackets [[cap, rate] …, [null, top rate]]},
  `provisional`).
- `provisional` lists figures not final yet, each shown as a note under the inputs:
  `healthGrades` (the grades are a published draft) and `basicLiving` (the year before's amount).
- 2026: BLI labor insurance and pension tables of 2026-01-01, the NHI table of 2026-01-01; tax of
  115 年度 from the Ministry of Finance (basic living expense 220,000, announced 2026-12-01).
- 2027: BLI tables of 2027-01-01 (labor insurance 13%, first grade 30,900, 30,300 dropped); health
  grades from the Ministry of Health's draft of 2026-12-01 (first grade 30,900, 30,300 dropped,
  provisional); tax amounts unchanged for 116 年度; basic living expense provisional.
- `node tools/sync-rules.mjs --write` copies rules.json into `src/ui.html` (`BUILTIN_RULES`); the
  tests fail if they differ. Bump `updated` with every change.
- At start the page takes the newest of the built-in rules and the copy saved last time, then
  fetches `https://raw.githubusercontent.com/Weili920/salary-calculator/main/rules.json`. Newer
  rules (later `updated`, or the same day with more years) are used at once and saved. Rules with
  a higher `schema` are never used ("a newer version of the app is needed").
- The footer: the version, the rules' date and the update status, the provisional notes of the
  year shown, and a note that this is an estimate.

### Language
- Same as Windows (the first of the preferred languages: Traditional Chinese for
  zh-Hant/TW/HK/MO, else English), English or 繁體中文, chosen at the top right.

### Files
- `%LOCALAPPDATA%\SalaryCalculator`: `settings.txt` (`lang`, `year` (0: from today), `inputs`:
  the 14 numbers in the page's order), `rules.json` (the latest fetched), `window.bin` (the
  window's place) and WebView2's cache. Nothing is written next to the exe.
- `--data <folder>` (for tests): everything goes there instead, Copy writes `copied.txt` rather
  than the clipboard, and it runs alongside a normal copy. With it, `--rules-url <url>` fetches the
  rules from there instead of GitHub.

### Page ↔ app messages
- Page to app (strings): `ready`, `lang:<auto|en|zh-TW>`, `set:<year|inputs>=<value>`,
  `rules:<rules.json text>` (newer rules the page fetched and checked), `copy:<text>`, `quit`.
- App to page (JSON, field `t`): `boot` (`ui` the language in use, `version`, `settings`
  {lang, year, inputs}, `rules` the saved rules.json text or "", `rulesUrl` from `--rules-url`
  or "", `test` true under `--data`), `toast` (`key`: `copyFail`).
