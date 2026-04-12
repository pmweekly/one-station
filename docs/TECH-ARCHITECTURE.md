# 技术架构文档：OneStation 网页游戏平台

> 版本：v1.0 | 更新：2026-04-12

---

## 1. 技术选型总览

| 层次 | 技术 | 选型理由 |
|------|------|--------|
| 框架 | Next.js 14 (App Router) | SSR/SSG 保证 SEO；前后台同一代码库 |
| 语言 | TypeScript | 类型安全，降低协作错误 |
| 样式 | Tailwind CSS | 工具类快速布局，与设计系统对齐 |
| 数据库（默认） | SQLite via Prisma ORM | 零配置单机部署，易迁移 |
| 数据库（可选升级） | PostgreSQL | 高并发生产环境 |
| ORM | Prisma | 类型安全查询、自动迁移 |
| 文件存储（默认） | 本地 `public/uploads/` | 简单部署无依赖 |
| 文件存储（可选） | S3 / Cloudflare R2 | 云端可扩展 |
| 富文本编辑器 | TipTap | 可扩展、开源、React 原生支持 |
| 拖拽排序 | @dnd-kit/core | 轻量、可访问性良好 |
| ZIP 解压 | Node.js `adm-zip` | 服务端处理上传的游戏压缩包 |
| 表单验证 | zod + react-hook-form | 前后端共享 schema |
| 状态管理 | Zustand（后台）/ React Query | 轻量全局状态 + 服务端数据缓存 |
| 图标 | Lucide React | 轻量、一致性好 |
| 代码编辑器（布局管理） | CodeMirror 6 | HTML 代码块编辑 |
| 部署 | Vercel / Docker + Nginx | 灵活适配 |

---

## 2. 项目目录结构

```
one-station/
├── app/                          # Next.js App Router
│   ├── (frontend)/               # 前台路由组（公开访问）
│   │   ├── page.tsx              # 首页
│   │   ├── games/[slug]/         # 游戏详情
│   │   ├── category/[slug]/      # 分类页
│   │   ├── collection/[slug]/    # 合集页
│   │   ├── articles/             # 文章列表
│   │   ├── articles/[slug]/      # 文章详情
│   │   └── search/               # 搜索结果
│   ├── (admin)/                  # 后台路由组（无需鉴权）
│   │   ├── admin/
│   │   │   ├── layout.tsx        # 后台布局（侧边导航）
│   │   │   ├── dashboard/
│   │   │   ├── games/
│   │   │   ├── categories/
│   │   │   ├── collections/
│   │   │   ├── articles/
│   │   │   ├── layout-builder/
│   │   │   └── settings/
│   └── api/                      # Route Handlers（REST API）
│       ├── games/
│       ├── categories/
│       ├── collections/
│       ├── articles/
│       ├── comments/
│       ├── layout/
│       ├── settings/
│       └── upload/
├── components/
│   ├── frontend/                 # 前台组件
│   │   ├── GameCard.tsx
│   │   ├── GamePlayer.tsx        # iframe 播放器
│   │   ├── CategoryGrid.tsx
│   │   ├── CommentSection.tsx
│   │   └── LayoutZone.tsx        # 渲染后台配置的内容块
│   └── admin/                    # 后台组件
│       ├── DataTable.tsx
│       ├── GameForm.tsx
│       ├── LayoutBlockEditor.tsx
│       ├── RichTextEditor.tsx
│       └── StatsCard.tsx
├── lib/
│   ├── prisma.ts                 # Prisma client 单例
│   ├── upload.ts                 # 文件上传处理逻辑
│   └── utils.ts                  # 通用工具函数（slug 生成等）
├── prisma/
│   ├── schema.prisma             # 数据模型定义
│   └── migrations/               # 自动迁移文件
├── public/
│   └── uploads/                  # 游戏文件、图片上传目录
├── types/                        # TypeScript 类型定义
│   └── index.ts
├── next.config.ts
├── tailwind.config.ts
└── docs/                         # 项目文档（本目录）
```

---

## 3. 系统架构图

```
┌─────────────────────────────────────────────────────────┐
│                      浏览器 / 客户端                       │
│                                                         │
│   ┌───────────────────┐   ┌───────────────────────────┐ │
│   │   前台（玩家端）     │   │   后台管理（/admin）       │ │
│   │   Next.js SSR/SSG │   │   Next.js CSR (SPA-like)  │ │
│   └─────────┬─────────┘   └─────────────┬─────────────┘ │
└─────────────┼───────────────────────────┼───────────────┘
              │ HTTP/API                  │ HTTP/API
┌─────────────▼───────────────────────────▼───────────────┐
│                   Next.js 服务端                          │
│                                                         │
│   ┌─────────────────────────────────────────────────┐   │
│   │           API Route Handlers (/api/*)           │   │
│   │  GET/POST/PUT/DELETE  ·  zod 输入验证             │   │
│   └─────────────────────────┬───────────────────────┘   │
│                             │                           │
│   ┌─────────────────────────▼───────────────────────┐   │
│   │              Prisma ORM                         │   │
│   └─────────────────────────┬───────────────────────┘   │
└─────────────────────────────┼───────────────────────────┘
              ┌───────────────┼───────────────┐
              │               │               │
    ┌─────────▼────┐  ┌───────▼──────┐ ┌─────▼──────────┐
    │   SQLite /   │  │  本地文件系统 │ │  S3 / R2 存储   │
    │  PostgreSQL  │  │  /uploads    │ │  (可选升级)      │
    └──────────────┘  └──────────────┘ └────────────────┘
```

---

## 4. 前台数据渲染策略

| 页面 | 渲染方式 | 原因 |
|------|---------|------|
| 首页 | ISR（增量静态再生，revalidate: 60s） | 高访问频率，需要 SEO，允许轻微延迟 |
| 游戏详情页 | ISR（revalidate: 300s） | SEO 关键页，不需要实时数据 |
| 分类页 | ISR（revalidate: 300s） | 与游戏详情相同 |
| 合集页 | ISR（revalidate: 300s） | 与游戏详情相同 |
| 文章详情 | ISR（revalidate: 600s） | 内容更新频率低 |
| 搜索结果 | CSR（客户端请求） | 动态查询，无需预生成 |
| 留言区 | CSR | 实时性要求 |

---

## 5. 文件上传方案

### 5.1 图片上传（封面图、Logo、Favicon）

```
客户端 multipart/form-data POST → /api/upload/image
→ 服务端校验（MIME 类型白名单：jpeg/png/webp/gif/ico，大小 ≤ 5MB）
→ 重命名为 UUID.ext
→ 保存至 public/uploads/images/
→ 返回公开访问 URL：/uploads/images/{uuid}.ext
```

### 5.2 游戏 ZIP 包上传

```
客户端 multipart/form-data POST → /api/upload/game-zip
→ 服务端校验（MIME: application/zip，大小 ≤ 200MB）
→ 解压至 public/uploads/games/{game-slug}/
→ 验证入口文件存在（默认 index.html）
→ 返回游戏访问 URL：/uploads/games/{game-slug}/index.html
```

### 5.3 安全注意事项

- ZIP 解压前检查解压路径，防止"Zip Slip"目录穿越攻击（路径不得包含 `../`）
- 上传文件仅限白名单扩展名（html, js, css, png, jpg, gif, svg, wasm, woff, woff2, mp3, ogg）
- 图片文件验证 Magic Bytes，不仅依赖扩展名
- 上传目录禁止服务端执行权限（静态文件服务）

---

## 6. 安全设计

| 风险 | 缓解措施 |
|------|--------|
| 后台无鉴权暴露 | 部署时通过 Nginx `allow`/`deny` 限制 `/admin` 路由访问 IP |
| XSS（布局HTML块） | 后台渲染 HTML 块时使用 `dangerouslySetInnerHTML`，仅管理员可编辑，风险可控；前台 iframe 沙箱属性 |
| SQL 注入 | 全程通过 Prisma ORM 参数化查询，不拼接原始 SQL |
| 路径穿越（ZIP解压） | 解压前规范化路径，拒绝包含 `..` 的条目 |
| CSRF | 后台 API 使用 `SameSite=Strict` Cookie 或 Origin 验证（API 暂不使用 Cookie，直接调用无状态 REST） |
| 文件类型欺骗 | 验证 MIME 类型 + Magic Bytes，不信任 Content-Type header |
| 大文件 DoS | 限制上传大小（Next.js `maxFileSize` + Nginx `client_max_body_size`） |

---

## 7. SEO 实现方案

### 7.1 Meta 标签

使用 Next.js 14 的 `generateMetadata` 函数为每个动态页面生成：

```typescript
// app/(frontend)/games/[slug]/page.tsx
export async function generateMetadata({ params }): Promise<Metadata> {
  const game = await getGame(params.slug);
  return {
    title: `${game.title} - ${siteName}`,
    description: game.description,
    openGraph: {
      images: [game.coverImage],
    },
  };
}
```

### 7.2 Sitemap

`/api/sitemap.xml` Route Handler 动态生成，包含：
- 所有已上架游戏页面
- 所有分类页面
- 所有合集页面
- 所有已发布文章

### 7.3 结构化数据（JSON-LD）

游戏详情页注入 `VideoGame` Schema.org 类型。

---

## 8. 部署方案

### 方案 A：Vercel（推荐快速上线）

```bash
# 环境变量配置
DATABASE_URL="file:./prod.db"
NEXT_PUBLIC_SITE_URL="https://your-domain.com"

# 注意：Vercel 无持久化文件系统，需配置外部文件存储（R2/S3）
```

### 方案 B：Docker 自托管（推荐文件上传场景）

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY . .
RUN npm ci && npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

```nginx
# Nginx 反向代理 + /admin 访问控制
server {
    location /admin {
        allow 10.0.0.0/8;    # 内网 IP 段
        allow 127.0.0.1;
        deny all;
        proxy_pass http://localhost:3000;
    }
    
    location / {
        proxy_pass http://localhost:3000;
    }
    
    # 限制上传大小
    client_max_body_size 210M;
}
```

---

## 9. 开发环境搭建

```bash
# 1. 克隆项目
git clone <repo>
cd one-station

# 2. 安装依赖
npm install

# 3. 配置环境变量
cp .env.example .env.local
# 编辑 .env.local：DATABASE_URL="file:./dev.db"

# 4. 初始化数据库
npx prisma migrate dev --name init
npx prisma db seed     # 可选：导入测试数据

# 5. 启动开发服务器
npm run dev
# 前台：http://localhost:3000
# 后台：http://localhost:3000/admin
```

---

## 10. 性能优化策略

| 优化点 | 实现方式 |
|--------|--------|
| 游戏封面图 | Next.js `<Image>` 组件自动 WebP 转换 + 懒加载 |
| 字体加载 | `font-display: swap` + 子集化 |
| 游戏 iframe 延迟加载 | 点击"开始游戏"按钮后才注入 iframe src |
| API 查询优化 | Prisma 只 select 需要的字段，避免 N+1 |
| 静态资源缓存 | `public/uploads/` 设置长期缓存（Nginx `expires 30d`） |
| Dashboard 统计 | 使用 Prisma `count()` 聚合，避免全表扫描 |
