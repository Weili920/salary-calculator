# 薪資試算（salary-calculator）

從月薪算出實領：勞保、健保、勞退自提、所得稅、年終（含二代健保補充保費）、加班費和公司負擔。功能與規則見 [docs/PLAN.md](docs/PLAN.md)。共用規則在上層的 `CLAUDE.md`，並行開發規則在 `../.automation/README.md`；這裡只寫本專案的結構和例外。

## 結構
- `src/main.cpp`：視窗、WebView2、設定（`set:<key>=<value>`）、剪貼簿（`copy:`）、存頁面抓到的新費率（`rules:` → `rules.json`）；頁面訊息一律 `Defer` 後在 `OnPage` 處理。從 leave-planner 改來
- `src/core.h`：settings.txt（`lang`、`year`、`inputs`）和 JSON，`tests/core_test.cpp` 測。`inputs` 是頁面 14 個數字（逗號分隔），順序在 ui.html 的 `INPUTS`；C++ 只檢查字元
- `src/ui.html`：整個介面。純函式區 `// ---------- core (pure: no DOM) ----------` 到 `// ---------- page ----------`，`tests/core.test.js` 測（別改這兩行）
  - `calc` 算全部數字，`cards` 把結果排成卡片的列（頁面和複製共用），`incomeTax`、`overtime` 各自獨立
  - 金額一律 `rnd`（四捨五入，先 `toFixed(6)` 去掉浮點誤差：29,500 × 11.5% × 20% 要是 679）
  - 新增輸入：加在 `INPUTS` 最後面（舊的 settings.txt 才讀得懂），HTML 用 `data-k`
- `rules.json`：每年的費率和級距。改完要 `node tools/sync-rules.mjs --write`，並更新 `updated`（不然已經存了舊版的程式不會換）
  - 頁面啟動時從 GitHub main 分支抓這個檔，比內建和上次存的新就用：新年度費率只要 commit，不用發新版 exe
  - 格式要改（不相容）就把 `schema` 和頁面的 `RULES_SCHEMA` 一起加一
  - 還沒正式公告的數字放進該年的 `provisional`（目前認得 `healthGrades`、`basicLiving`），頁尾會註明
- 資料在 `%LOCALAPPDATA%\SalaryCalculator`：`settings.txt`、`rules.json`、`window.bin`、`EBWebView\`

## 費率來源與每年要更新的
- 勞保、勞退級距：勞保局（每年 11 月公告隔年的表；PDF 在 `bli.gov.tw/Files/<id>`，用 curl 抓得到）
- 健保級距：健保署（nhi.gov.tw 有 Cloudflare，curl 抓不到，用搜尋結果或衛福部公告）。2027 目前是 2026-12-01 預告草案，正式公告後拿掉 `provisional` 的 `healthGrades`
- 所得稅：財政部每年 11 月底前公告隔年度的免稅額、扣除額、級距；基本生活費在 12 月初公告「當年度」的金額（2027 的要等 2027 年底，屆時拿掉 `basicLiving`）
- 勞保普通事故費率：2027 年起 12%（加就保共 13%），依勞保條例已達上限
- 驗算：勞保局「保險費分擔金額表」、健保署「保險費負擔金額表」的數字都要對得上（測試有幾個點）

## 建置與驗證
- 建置 → `out\salary-calculator.exe`（約 270 KB）；視窗類別 `Weili920.SalaryCalculator`
- 測試：`node tests/core.test.js`、`build.ps1 -Test`
- 實際 exe 測試：`--data <暫存資料夾>` 啟動（複製寫進 `copied.txt`），加 `--rules-url http://127.0.0.1:<port>/rules.json` 讓頁面從本機測試伺服器抓費率，遠端除錯操作頁面。做法和陷阱同 leave-planner 的 CLAUDE.md（不搶前景啟動、`typeof $` 判斷頁面好了、quit 不等回應、失敗也要關 WebSocket）
  - 輸入框要送 `input` 事件才會重算；設定 0.4 秒後才寫檔

## 慣例
- 介面語言：英文和繁體中文（預設跟隨 Windows 慣用語言清單第一個，可切換）。頁面的字放 `WORDS`（兩種語言鍵要一致），HTML 用 `data-t`／`data-tip`／`data-ph`；main.cpp 自己說的字放 `Words`（`kEnglish`／`kChinese`）
- 英文介面年度用西元（Income of 2026），中文用民國年度（115 年度所得）
- 這是試算：介面和 README 都要保留「實際以薪資單為準」的提醒
