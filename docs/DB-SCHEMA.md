# 数据库设计文档：OneStation

> 版本：v1.0 | ORM：Prisma | 默认数据库：SQLite（可切换 PostgreSQL）

---

## 1. 数据模型总览（ER 图）

```
Game ──────────────── GameCategory ─────── Category
  │                                           │
  ├── GameCollection ────────────── Collection
  │
  ├── Comment
  │
  └── GameFeedback


Article（独立）

LayoutZone ──── LayoutBlock（has type）

SiteSetting（键值对表）
```

---

## 2. Prisma Schema

```prisma
// prisma/schema.prisma

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "sqlite"       // 切换 PostgreSQL 改为 "postgresql"
  url      = env("DATABASE_URL")
}

// ─────────────────────────────────────────────
// 游戏
// ─────────────────────────────────────────────

model Game {
  id            Int              @id @default(autoincrement())
  title         String
  slug          String           @unique
  description   String?          // 富文本 HTML
  coverImage    String           // 图片 URL
  gameType      GameType         @default(URL)
  gameUrl       String           // iframe URL 或本地文件路径
  entryFile     String?          // 文件上传时的入口（如 index.html）
  status        GameStatus       @default(DRAFT)
  playCount     Int              @default(0)
  rating        Float            @default(0)
  ratingCount   Int              @default(0)
  tags          String?          // JSON 序列化数组，如 '["action","2d"]'
  metaTitle     String?
  metaDesc      String?
  createdAt     DateTime         @default(now())
  updatedAt     DateTime         @updatedAt

  categories    GameCategory[]
  collections   GameCollection[]
  comments      Comment[]
  feedbacks     GameFeedback[]
}

enum GameType {
  URL       // 外部 URL iframe
  FILE      // 本地上传文件
}

enum GameStatus {
  DRAFT       // 草稿（不对外显示）
  PUBLISHED   // 已上架
  UNPUBLISHED // 已下架（曾上架，现隐藏）
}

// ─────────────────────────────────────────────
// 分类
// ─────────────────────────────────────────────

model Category {
  id          Int            @id @default(autoincrement())
  name        String
  slug        String         @unique
  description String?
  icon        String?        // emoji 或图片 URL
  sortOrder   Int            @default(0)
  createdAt   DateTime       @default(now())
  updatedAt   DateTime       @updatedAt

  games       GameCategory[]
}

// 游戏 <-> 分类（多对多中间表）
model GameCategory {
  gameId      Int
  categoryId  Int
  game        Game     @relation(fields: [gameId], references: [id], onDelete: Cascade)
  category    Category @relation(fields: [categoryId], references: [id], onDelete: Cascade)

  @@id([gameId, categoryId])
}

// ─────────────────────────────────────────────
// 合集
// ─────────────────────────────────────────────

model Collection {
  id          Int              @id @default(autoincrement())
  name        String
  slug        String           @unique
  description String?
  coverImage  String?
  sortOrder   Int              @default(0)
  createdAt   DateTime         @default(now())
  updatedAt   DateTime         @updatedAt

  games       GameCollection[]
}

// 游戏 <-> 合集（多对多中间表，带排序）
model GameCollection {
  gameId       Int
  collectionId Int
  sortOrder    Int        @default(0)
  game         Game       @relation(fields: [gameId], references: [id], onDelete: Cascade)
  collection   Collection @relation(fields: [collectionId], references: [id], onDelete: Cascade)

  @@id([gameId, collectionId])
}

// ─────────────────────────────────────────────
// 留言（玩家在游戏详情页留言）
// ─────────────────────────────────────────────

model Comment {
  id        Int      @id @default(autoincrement())
  gameId    Int
  nickname  String
  content   String
  ipHash    String?  // 存储 IP 哈希，用于频率限制（非明文 IP）
  isHidden  Boolean  @default(false)  // 后台可屏蔽
  createdAt DateTime @default(now())

  game      Game     @relation(fields: [gameId], references: [id], onDelete: Cascade)
}

// ─────────────────────────────────────────────
// 游戏反馈（损坏报告等）
// ─────────────────────────────────────────────

model GameFeedback {
  id         Int          @id @default(autoincrement())
  gameId     Int
  type       FeedbackType
  content    String?
  createdAt  DateTime     @default(now())

  game       Game         @relation(fields: [gameId], references: [id], onDelete: Cascade)
}

enum FeedbackType {
  BROKEN       // 游戏无法运行
  SLOW         // 加载太慢
  WRONG_COVER  // 封面有误
  OTHER        // 其他
}

// ─────────────────────────────────────────────
// 文章
// ─────────────────────────────────────────────

model Article {
  id          Int           @id @default(autoincrement())
  title       String
  slug        String        @unique
  summary     String?
  content     String        // 富文本 HTML
  coverImage  String?
  status      ArticleStatus @default(DRAFT)
  metaTitle   String?
  metaDesc    String?
  publishedAt DateTime?
  createdAt   DateTime      @default(now())
  updatedAt   DateTime      @updatedAt
}

enum ArticleStatus {
  DRAFT
  PUBLISHED
}

// ─────────────────────────────────────────────
// 布局管理
// ─────────────────────────────────────────────

model LayoutZone {
  id        Int           @id @default(autoincrement())
  zoneKey   String        @unique  // head | sidebar1 | footer | footer2 | footer3 |
                                   // top_content | bottom_content | homepage_bottom | footer_copyright
  label     String        // 显示名称，如"页脚版权"
  blocks    LayoutBlock[]
}

model LayoutBlock {
  id         Int             @id @default(autoincrement())
  zoneId     Int
  type       LayoutBlockType
  content    String          // JSON 序列化的块内容（不同 type 有不同 schema）
  sortOrder  Int             @default(0)
  isEnabled  Boolean         @default(true)
  createdAt  DateTime        @default(now())
  updatedAt  DateTime        @updatedAt

  zone       LayoutZone      @relation(fields: [zoneId], references: [id], onDelete: Cascade)
}

enum LayoutBlockType {
  HTML        // 原始 HTML
  PARAGRAPH   // 段落文本
  HEADING     // 标题（含级别）
  BANNER_AD   // 广告代码
  URL_LINK    // 带文字的链接
  GAME_LIST   // 游戏列表组件
}

// ─────────────────────────────────────────────
// 站点设置（键值对存储）
// ─────────────────────────────────────────────

model SiteSetting {
  key       String   @id   // 见下方 Key 表
  value     String
  updatedAt DateTime @updatedAt
}
```

---

## 3. SiteSetting Key 参考表

| Key | 默认值 | 说明 |
|-----|--------|------|
| `site_name` | `"OneStation"` | 站点名称 |
| `site_description` | `""` | 默认 meta description |
| `site_keywords` | `""` | 默认 meta keywords（逗号分隔） |
| `site_logo` | `""` | Logo 图片 URL |
| `admin_logo` | `""` | 后台 Logo 图片 URL |
| `site_favicon` | `""` | Favicon URL |
| `site_language` | `"zh-CN"` | 站点语言 |
| `head_scripts` | `""` | 自定义 `<head>` 追加代码 |
| `robots_txt` | `"User-agent: *\nAllow: /"` | robots.txt 内容 |
| `sitemap_enabled` | `"true"` | 是否自动生成 sitemap |

---

## 4. LayoutBlock content 字段 JSON Schema

各类型内容块的 `content` 字段格式：

```typescript
// HTML 块
{ "html": "<script>...</script>" }

// Paragraph 块
{ "text": "这里是段落内容，支持换行。" }

// Heading 块
{ "level": 2, "text": "精选游戏" }   // level: 2 | 3 | 4

// Banner Ad 块
{ "ad_code": "<ins class='adsbygoogle' ...></ins><script>...</script>" }

// URL Link 块
{ "label": "访问官网", "url": "https://example.com", "openInNewTab": true }

// Game List 块
{
  "title": "热门游戏",
  "count": 8,
  "source": "popular",   // popular | recent | category | manual
  "categoryId": null,    // source=category 时使用
  "gameIds": []          // source=manual 时使用
}
```

---

## 5. 常用查询示例

### 5.1 首页 Top Games（按播放次数降序，取前 10）

```typescript
const topGames = await prisma.game.findMany({
  where: { status: 'PUBLISHED' },
  orderBy: { playCount: 'desc' },
  take: 10,
  select: {
    id: true, title: true, slug: true, coverImage: true, playCount: true,
    categories: { select: { category: { select: { name: true, slug: true } } } },
  },
});
```

### 5.2 游戏详情页（含分类、合集）

```typescript
const game = await prisma.game.findUnique({
  where: { slug, status: 'PUBLISHED' },
  include: {
    categories: { include: { category: true } },
    collections: { include: { collection: true } },
  },
});
```

### 5.3 Dashboard 统计

```typescript
const [gameCount, publishedCount, commentCount, articleCount, feedbackCount] =
  await Promise.all([
    prisma.game.count(),
    prisma.game.count({ where: { status: 'PUBLISHED' } }),
    prisma.comment.count(),
    prisma.article.count(),
    prisma.gameFeedback.count(),
  ]);
```

### 5.4 布局区域内容（带排序，过滤禁用块）

```typescript
const zone = await prisma.layoutZone.findUnique({
  where: { zoneKey: 'footer' },
  include: {
    blocks: {
      where: { isEnabled: true },
      orderBy: { sortOrder: 'asc' },
    },
  },
});
```

---

## 6. 索引设计

| 表 | 字段 | 类型 | 原因 |
|----|------|------|------|
| `Game` | `slug` | UNIQUE | 路由查询 |
| `Game` | `status` | INDEX | 过滤已上架游戏 |
| `Game` | `playCount` | INDEX | Top Games 排序 |
| `Category` | `slug` | UNIQUE | 路由查询 |
| `Collection` | `slug` | UNIQUE | 路由查询 |
| `Article` | `slug` | UNIQUE | 路由查询 |
| `Comment` | `gameId` | INDEX | 按游戏查留言 |
| `GameFeedback` | `gameId` | INDEX | 按游戏查反馈 |
| `LayoutBlock` | `zoneId` | INDEX | 按区域查内容块 |
| `SiteSetting` | `key` | PRIMARY KEY | 键值查询 |

> Prisma 会自动为 `@unique` 字段创建唯一索引。`@id` 字段默认主键索引。其余 INDEX 在 schema 中通过 `@@index([field])` 声明。

---

## 7. 数据迁移（SQLite → PostgreSQL）

1. 修改 `schema.prisma`：`provider = "postgresql"`，更新 `DATABASE_URL`
2. 运行 `npx prisma migrate dev --name switch-to-postgres`
3. 使用 `pg_restore` 或 Prisma Seeder 导入历史数据
4. 注意：SQLite 的 `enum` 存储为字符串，PostgreSQL 会转为原生 ENUM 类型，需验证数据完整性
