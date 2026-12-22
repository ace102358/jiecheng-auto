# 潔承汽車 Cloudflare Pages 原始碼

正式網站原始碼在本分支 `cloudflare/`。

- `customer/` — 顧客端、動態首頁、車輛詳情、sitemap、SEO 與 R2 媒體路由。
- `admin/` — 後台管理、車型版本與配備、照片及認證書、業務管理與 R2 媒體 Functions。
- `supabase/` — 年份備註與輕油電欄位的資料庫 migration 記錄。

## 開發及部署

先取得 `cloudflare-source` 分支的最新提交。修改相應的 `public`、`functions` 與 `lib` 內容。

兩個專案均可透過 Wrangler 在各自的專案目錄執行 `wrangler pages deploy public --branch <preview-branch>`，使用現有 Pages 專案及 R2 `MEDIA_BUCKET` 繫結。顧客端專案 `jiecheng-auto`，後台專案 `jiecheng-auto-admin`。

若使用 Cloudflare 控制台手動上傳，後台執行 `node build.cjs`；顧客端執行 `node build.cjs <esbuild-0.25.12-executable>`。兩者均產生 `deploy/`，請壓縮該目錄內所有檔案（含 `_worker.js`、`_routes.json`）後上傳。前台原始 Functions 與 SEO 模組已保留在專案。

測試預覽版的首頁、動態 sitemap、詳情、媒體路由及後台登入/儲存，再以同一建置內容部署正式環境。未登入 `POST /media/_session` 須回傳 JSON 403；保留上一版供回復。不可單獨部署 HTML。

資料庫、登入帳密、R2 媒體檔案與 API 密鑰仍由 Supabase／Cloudflare 管理。
