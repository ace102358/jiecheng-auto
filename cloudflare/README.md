# Cloudflare Pages source

- `admin`: 完整後台 HTML、媒體 Functions、R2 繫結與建置程式。
- `customer`: 完整前台及 SEO / 媒體 Functions（待補齊正式來源）。
- `supabase`: 本次新增欄位的 migration。

Cloudflare Pages 的正式環境各有獨立專案。每次更新需保留原始 Functions 與正確 R2 繫結，先部署預覽，驗證首頁、車輛詳情、sitemap、登入與媒體後再發布正式環境。
