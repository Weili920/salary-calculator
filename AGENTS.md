# AGENTS.md

Project notes for coding agents. The full notes (in Traditional Chinese) are in [CLAUDE.md](CLAUDE.md);
the shared rules for every project here are in the parent folder's `CLAUDE.md`, and the rules for
parallel Codex/Claude work in `../.automation/README.md`.

- A C++ Win32 + WebView2 app: `build.ps1` -> `out\salary-calculator.exe`; `build.ps1 -Test` runs `tests/core_test.cpp`.
- `src/ui.html` is the whole window; its pure section (`calc`, `incomeTax`, `overtime`, `cards`) is
  tested by `node tests/core.test.js`, including figures from the official share tables.
- `rules.json` holds each year's rates and grade tables. After editing it, bump `updated` and run
  `node tools/sync-rules.mjs --write` (the tests fail if `BUILTIN_RULES` differs). The app fetches it
  from this repo's main branch and uses it when newer, so new rates ship with a commit. Figures not
  final yet go in the year's `provisional` list. Raise `schema` and `RULES_SCHEMA` together only for
  an incompatible format.
- Money is rounded half up with `rnd` (which strips float noise first).
- New inputs go at the end of `INPUTS`, so older settings files still read.
- Every word is in `WORDS.en` and `WORDS['zh-TW']` (page) and `kEnglish` / `kChinese` (main.cpp).
- UI language: English and Traditional Chinese, following Windows, switchable.
- Real-exe tests: `--data <folder>` (Copy writes `copied.txt`), `--rules-url <url>` for a local
  rules server, remote debugging, started minimized without activation.
