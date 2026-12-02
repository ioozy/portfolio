---
name: release-check
description: 作品集網站上線前（合併到 main 之前）的檢查清單。委託人說「上線前檢查」或 PM 準備請她合併時手動使用；只檢查，不部署、不合併、不 push。
disable-model-invocation: true
---
# 上線前檢查（作品集網站）

在 repo 根目錄（/Users/rita/.gemini/antigravity/scratch/portfolio）照順序做，每一步記下通過／失敗。

1. **範圍**：`git status`、`git diff --stat origin/main`。列出這次改了哪些檔，確認都是委託人點頭的範圍；`AGENTS.md` 等別人的未追蹤檔不在內。
2. **自動檢查**：`npm run verify`（型別、全部測試、build 與 check-head）→ `STRICT=1 npx astro build` 要零警告 → `npm run og:check`。改了首頁主張句、作品標題或 og 文字時先跑 `npm run og`。
3. **內容規則**（對照 CLAUDE.md）：在 diff 裡搜尋「第一作者」、電話、地址、身分證、KPMG 客戶名稱、104 月度數字；團隊作品有「團隊作品＋我的角色」；中英文的事實一致。
4. **畫面**：`npm run preview` 後截圖改到的頁面，桌面 1280 與手機 375 各一張（小張、裁切）；Codex 做的改動一定要截圖看過。寬度 320／375／768／1280 沒有水平捲動。
5. **連結與下載**：改到的頁面內部連結、中英切換；頂列「下載履歷」四份 PDF（`public/resume/`）都下載得到。
6. **審查角色**：照 `../review-roles/roles.md` 的對照表，只跑和這次改動有關的角色；大改版或第一次上線才跑全部。
7. **紀錄**：新的設計決定已寫進 `docs/decisions.md`（決定、理由、提出者、日期）。
8. **合併前**：先 `git merge -s ours origin/main -m "Record main's squash merge of #N in this branch"`（先確認 `git diff <上次記錄的 commit> origin/main` 是空的）。

## 回報
用繁體中文給委託人一段簡短結果：通過幾項、失敗或沒做的是哪幾項（附原因）、附截圖。

## 停止
清單做完就停。合併、部署、push 到 main 都要委託人明說「合併」才做。
