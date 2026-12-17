# salary-calculator

A small Windows app that works out your take-home pay in Taiwan from your monthly salary: labor
and health insurance, your own pension contribution, income tax, the year-end bonus and overtime.
The interface is in English or Traditional Chinese (薪資試算), following Windows.

- **One exe, nothing installed.** About 270 KB, using the WebView2 that ships with Windows 11. The
  rates are built in, so it works offline.
- **Take-home a month and a year.** Labor insurance (ordinary and employment), health insurance
  with up to three dependents, and your own pension contribution of 0–6%, each from its official
  grade table.
- **Income tax.** An estimate for the year with the standard deduction, the salary deduction,
  exemptions and the basic living expense difference, and how much tax your pension contribution
  saves.
- **Bonus and overtime.** The year-end bonus with the supplementary health premium, and overtime
  on workdays, rest days and national holidays at the Labor Standards Act's rates.
- **What your employer pays.** Their share of the insurance, the 6% pension and the wage arrears
  fund.
- **The official rates of 2026 and 2027.** From the Bureau of Labor Insurance, the National
  Health Insurance Administration and the Ministry of Finance. Newer rates are picked up from
  this repo's `rules.json` when the app is online; the exe doesn't need an update.

## Use

1. Download `salary-calculator.exe` from [Releases](../../releases) and run it.
2. Fill in your monthly salary on the left; the results change as you type. Add the insured
   salary only if your employer insures you at a different amount.
3. Set your health-insurance dependents, your pension contribution, the year-end bonus in months,
   other bonuses, overtime, and the people on your tax return.
4. The year at the top right chooses whose rates are used. **Copy** puts the whole estimate on the
   clipboard as text.

It is an estimate for an employee with one employer. Your payslip may differ, for example when
the insured salary includes allowances, and the tax withheld each month is settled when you file.

Windows SmartScreen may warn about an unknown publisher the first time, because the exe isn't
signed. Click "More info", then "Run anyway".

Your inputs and the latest rates are kept in `%LOCALAPPDATA%\SalaryCalculator`. To uninstall,
delete the exe and that folder.

**Requirements:** Windows 10 or 11 (x64) with the
[Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/).
Windows 11 already has it.

## How it works

`rules.json` holds each year's rates and grade tables: labor insurance, health insurance, the
pension and income tax. A copy is built into the page; when the app starts it fetches the file
from this repo and uses it if it is newer, so new rates only need a commit here. See
[docs/PLAN.md](docs/PLAN.md) for every rule and where each number comes from.

## Build

You need Visual Studio 2022 or later, or just the Build Tools, with the
**Desktop development with C++** workload. Then run:

```powershell
powershell -ExecutionPolicy Bypass -File build.ps1        # out\salary-calculator.exe
powershell -ExecutionPolicy Bypass -File build.ps1 -Test  # tests of src\core.h
node tests/core.test.js                                   # tests of the calculations
node tools/sync-rules.mjs --write                         # copy rules.json into src\ui.html
```

The script downloads the WebView2 SDK from nuget.org into `third_party\` the first time. The icon
is drawn by `tools\make-icon.ps1`.

## Disclaimer

This is an unofficial tool, not made or endorsed by the Ministry of Labor, the Bureau of Labor
Insurance, the National Health Insurance Administration or the Ministry of Finance. The results
are estimates; check them against your payslip and the official calculators before relying on
them.
