# 棕空的小屋 · Sky's Cabin

一个可以直接导入 GitHub、连上 Cloudflare Pages 就能用的个人小站：静态首页 + 一个轻量文章后台。

- 前台：`index.html`（门厅 / 档案 / 图鉴 / 一天 / 留言簿 / 文章）
- 后台：`/admin.html`，密码登录后写、改、删文章
- 接口：`functions/api/*`，部署后自动变成 `/api/*`（Cloudflare Pages Functions）
- 存储：Cloudflare KV（没绑定时自动退化成只读的内置示例文章，站点不会白屏）

## 三步上线

**1. 推到 GitHub**

把整个目录推到仓库根目录（`index.html` 必须在根目录，不要套一层文件夹）。

```bash
git init
git add .
git commit -m "init"
git branch -M main
git remote add origin https://github.com/<你的用户名>/<仓库名>.git
git push -u origin main
```

**2. 接进 Cloudflare Pages**

控制台 → Workers & Pages → Create → Pages → **Connect to Git**，选这个仓库：

| 配置项 | 填什么 |
| --- | --- |
| Framework preset | None |
| Build command | 留空 |
| Build output directory | `/`（或留空） |

点 Save and Deploy，第一次会构建失败并提示缺少绑定，正常，继续第 3 步。

**3. 加两样东西**

- **KV**：Workers & Pages → KV → Create namespace，命名随意（如 `sky-articles`）；回到 Pages 项目 → Settings → **Bindings** → Add → KV namespace，变量名填 **`ARTICLES`**。
- **环境变量**：Settings → Environment variables（Production）→ 添加 **`ADMIN_PASSWORD`**，值是你自己定的后台密码。

`TOKEN_SECRET` 可选：不填就用 `ADMIN_PASSWORD` 当签名密钥，填了更稳妥（`openssl rand -hex 32` 生成）。

改完设置后回到 Deployments 点 **Retry deployment**（或在仓库里随便提交一次），站点即上线。

> 后台地址：`https://<项目域名>/admin.html`

## 本地开发

```bash
npm install
cp .dev.vars.example .dev.vars   # 填上你的本地密码
npx wrangler pages dev . --kv ARTICLES
```

`.dev.vars` 已加入 `.gitignore`，不会被提交。

## 项目结构

```
.
├── index.html              # 前台首页（文章区从 /api 拉取，取不到就回落到 content/seed.json）
├── admin.html              # 后台（登录 → 写 / 改 / 删）
├── 404.html                # 404 页
├── content/seed.json       # 内置示例文章（也作为纯静态托管的兜底内容）
├── functions/
│   ├── _lib/auth.js        # HMAC-SHA256 token 签发与校验、JSON 响应
│   ├── _lib/store.js       # 文章读写（KV 优先，未绑定则只读示例）
│   └── api/
│       ├── login.js        # POST /api/login
│       ├── articles.js     # GET 列表 / POST 新建
│       └── articles/[id].js# GET 单篇 / PUT 更新 / DELETE 删除
├── assets/                 # 图片（本地化，不依赖外链）
├── _headers                # 安全与缓存响应头
├── _routes.json            # 只让 /api/* 走 Functions，静态资源直出
├── wrangler.toml           # Pages 项目配置（输出目录为仓库根）
└── .github/workflows/      # 可选的命令行部署 workflow（默认手动触发）
```

## 接口

| 方法 | 路径 | 鉴权 | 说明 |
| --- | --- | --- | --- |
| GET | `/api/articles` | 公开 | 文章列表（标题、日期、摘要） |
| GET | `/api/articles/:id` | 公开 | 单篇全文 |
| POST | `/api/articles` | 管理员 | 新建文章 |
| PUT | `/api/articles/:id` | 管理员 | 更新文章 |
| DELETE | `/api/articles/:id` | 管理员 | 删除文章 |
| POST | `/api/login` | — | 校验密码，返回 7 天有效 token |

## 说明与边界

- 单管理员、token 存 localStorage，够个人展示站用；多用户、评论、图片上传需要再补数据库和权限体系。
- 文章是纯文本，前台按换行保留，不支持 HTML / Markdown。
- `ADMIN_PASSWORD` 只放 Cloudflare 环境变量里，不要写进任何前端文件或提交进仓库。
- 想换图：把图片丢进 `assets/`，再改 `index.html` 里的引用路径即可。
- 这个仓库也能直接放到 GitHub Pages 当纯静态站看（没有后台，文章区显示 `content/seed.json` 里的示例）。
