# API 规范文档：OneStation

> 版本：v1.0 | 基础路径：`/api`  
> 所有请求/响应均为 JSON（`Content-Type: application/json`），文件上传除外。

---

## 1. 通用约定

### 响应格式

**成功**
```json
{ "data": { ... }, "total": 100 }
```

**分页列表**
```json
{ "data": [...], "total": 100, "page": 1, "pageSize": 20 }
```

**错误**
```json
{ "error": "错误描述信息" }
```

### HTTP 状态码

| 代码 | 含义 |
|------|------|
| 200 | 成功（GET/PUT/PATCH） |
| 201 | 创建成功（POST） |
| 400 | 请求参数校验失败 |
| 404 | 资源不存在 |
| 409 | 冲突（如 slug 重复） |
| 500 | 服务端错误 |

### 分页参数（通用）

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `page` | number | 1 | 当前页码 |
| `pageSize` | number | 20 | 每页条数，最大 100 |

---

## 2. 游戏 API（/api/games）

### 2.1 获取游戏列表

**前台（公开）**

```
GET /api/games
```

| Query 参数 | 类型 | 说明 |
|-----------|------|------|
| `status` | string | 默认 `published`（前台固定） |
| `categorySlug` | string | 按分类过滤 |
| `collectionSlug` | string | 按合集过滤 |
| `q` | string | 搜索关键词（title 模糊匹配） |
| `sort` | string | `popular`（播放次数）\| `recent`（默认，上线时间） |
| `page` / `pageSize` | number | 分页 |

**响应**
```json
{
  "data": [
    {
      "id": 1,
      "title": "跑酷大冒险",
      "slug": "parkour-adventure",
      "coverImage": "/uploads/images/abc.jpg",
      "playCount": 1200,
      "categories": [{ "name": "动作", "slug": "action" }]
    }
  ],
  "total": 58,
  "page": 1,
  "pageSize": 20
}
```

---

**后台（管理）**

```
GET /api/admin/games
```

比前台多出 `status` 全状态支持（`draft | published | unpublished | all`），并返回更多字段。

---

### 2.2 获取单个游戏详情

```
GET /api/games/:slug
```

**响应**
```json
{
  "data": {
    "id": 1,
    "title": "跑酷大冒险",
    "slug": "parkour-adventure",
    "description": "<p>一款刺激的跑酷游戏...</p>",
    "coverImage": "/uploads/images/abc.jpg",
    "gameUrl": "/uploads/games/parkour-adventure/index.html",
    "gameType": "FILE",
    "playCount": 1200,
    "tags": ["action", "2d"],
    "categories": [{ "id": 1, "name": "动作", "slug": "action" }],
    "collections": [],
    "createdAt": "2026-03-01T00:00:00.000Z"
  }
}
```

---

### 2.3 记录游戏播放（playCount +1）

```
POST /api/games/:slug/play
```

无请求体，无响应体（204）。每次打开游戏播放器时调用一次。

---

### 2.4 创建游戏

```
POST /api/admin/games
Content-Type: application/json
```

**请求体**
```json
{
  "title": "跑酷大冒险",
  "slug": "parkour-adventure",          // 可选，不传则自动生成
  "description": "<p>游戏描述</p>",
  "coverImage": "/uploads/images/abc.jpg",
  "gameType": "URL",
  "gameUrl": "https://example.com/game",
  "entryFile": null,
  "status": "DRAFT",
  "tags": ["action"],
  "categoryIds": [1, 2],
  "collectionIds": [],
  "metaTitle": "",
  "metaDesc": ""
}
```

**响应** `201`
```json
{ "data": { "id": 5, "slug": "parkour-adventure", ... } }
```

---

### 2.5 更新游戏

```
PUT /api/admin/games/:id
```

请求体同创建，所有字段可选（部分更新）。

---

### 2.6 更新游戏状态（上架/下架）

```
PATCH /api/admin/games/:id/status
```

```json
{ "status": "PUBLISHED" }   // PUBLISHED | UNPUBLISHED | DRAFT
```

---

### 2.7 批量更新状态

```
PATCH /api/admin/games/batch-status
```

```json
{ "ids": [1, 2, 3], "status": "PUBLISHED" }
```

---

### 2.8 删除游戏

```
DELETE /api/admin/games/:id
```

同时删除本地游戏文件（如果是 `FILE` 类型）。

---

## 3. 文件上传 API（/api/upload）

### 3.1 上传图片

```
POST /api/upload/image
Content-Type: multipart/form-data
```

| 字段 | 类型 | 说明 |
|------|------|------|
| `file` | File | JPEG/PNG/WebP/GIF/ICO，≤ 5MB |

**响应** `201`
```json
{ "data": { "url": "/uploads/images/550e8400-e29b-41d4.webp", "size": 102400 } }
```

---

### 3.2 上传游戏 ZIP

```
POST /api/upload/game-zip
Content-Type: multipart/form-data
```

| 字段 | 类型 | 说明 |
|------|------|------|
| `file` | File | ZIP 包，≤ 200MB |
| `slug` | string | 游戏 slug（用作目录名） |

**响应** `201`
```json
{
  "data": {
    "gameUrl": "/uploads/games/parkour-adventure/index.html",
    "files": ["index.html", "game.js", "assets/bg.png"]
  }
}
```

---

## 4. 分类 API（/api/categories）

### 4.1 列表

```
GET /api/categories                  // 前台：按 sortOrder 升序，带 gameCount
GET /api/admin/categories            // 后台：同上，无状态过滤
```

---

### 4.2 获取单个分类（含游戏列表）

```
GET /api/categories/:slug?page=1&pageSize=20
```

---

### 4.3 创建分类

```
POST /api/admin/categories
```

```json
{
  "name": "动作",
  "slug": "action",          // 可选
  "description": "...",
  "icon": "🎮",
  "sortOrder": 1
}
```

---

### 4.4 更新 / 删除

```
PUT  /api/admin/categories/:id
DELETE /api/admin/categories/:id
```

---

### 4.5 更新排序

```
PATCH /api/admin/categories/reorder
```

```json
{ "ids": [3, 1, 2, 5] }   // 按新顺序传入 ID 数组
```

---

## 5. 合集 API（/api/collections）

### 5.1 列表 / 单个

```
GET /api/collections
GET /api/collections/:slug
```

---

### 5.2 创建合集

```
POST /api/admin/collections
```

```json
{
  "name": "节日精选",
  "slug": "holiday-picks",
  "description": "...",
  "coverImage": "/uploads/images/xxx.jpg",
  "gameIds": [1, 5, 8, 2]   // 带顺序
}
```

---

### 5.3 更新 / 删除

```
PUT  /api/admin/collections/:id
DELETE /api/admin/collections/:id
```

---

## 6. 文章 API（/api/articles）

### 6.1 文章列表（前台）

```
GET /api/articles?page=1&pageSize=10
```

只返回 `status=PUBLISHED` 的文章，不含正文（节省带宽）。

---

### 6.2 文章详情

```
GET /api/articles/:slug
```

---

### 6.3 后台 CRUD

```
GET    /api/admin/articles             // 全状态列表
POST   /api/admin/articles             // 创建
PUT    /api/admin/articles/:id         // 更新
DELETE /api/admin/articles/:id         // 删除
```

**创建/更新请求体**
```json
{
  "title": "5 款最佳益智游戏推荐",
  "slug": "top-5-puzzle-games",
  "summary": "...",
  "content": "<h2>...</h2><p>...</p>",
  "coverImage": "/uploads/images/xxx.jpg",
  "status": "PUBLISHED",
  "metaTitle": "...",
  "metaDesc": "..."
}
```

---

## 7. 留言 API（/api/comments）

### 7.1 获取游戏留言

```
GET /api/comments?gameId=1&page=1&pageSize=20
```

---

### 7.2 提交留言（前台）

```
POST /api/comments
```

```json
{
  "gameId": 1,
  "nickname": "匿名玩家",
  "content": "这个游戏超好玩！"
}
```

**服务端操作**：
- 内容长度限制：nickname ≤ 30 字符，content ≤ 500 字符
- 存储 IP 哈希（SHA-256，不存明文）用于频率限制
- 同一 IP 每分钟最多 3 条留言

---

### 7.3 后台管理留言

```
GET    /api/admin/comments              // 全部留言，含隐藏
PATCH  /api/admin/comments/:id/hide     // 屏蔽留言
PATCH  /api/admin/comments/:id/show     // 取消屏蔽
DELETE /api/admin/comments/:id          // 删除
```

---

## 8. 游戏反馈 API（/api/feedback）

### 8.1 提交反馈（前台）

```
POST /api/feedback
```

```json
{
  "gameId": 1,
  "type": "BROKEN",
  "content": "游戏加载后白屏"
}
```

---

### 8.2 后台查看反馈

```
GET /api/admin/feedback?page=1&pageSize=20&gameId=1
```

---

## 9. 布局 API（/api/layout）

### 9.1 前台获取区域内容（批量）

```
GET /api/layout?zones=footer,sidebar1,footer_copyright
```

**响应**
```json
{
  "data": {
    "footer": [
      { "id": 1, "type": "PARAGRAPH", "content": "{\"text\":\"版权所有\"}" }
    ],
    "sidebar1": [...],
    "footer_copyright": [...]
  }
}
```

---

### 9.2 后台获取所有区域

```
GET /api/admin/layout
```

返回所有 9 个区域及各自内容块。

---

### 9.3 后台获取单个区域

```
GET /api/admin/layout/:zoneKey
```

---

### 9.4 在区域中添加内容块

```
POST /api/admin/layout/:zoneKey/blocks
```

```json
{
  "type": "HTML",
  "content": "{\"html\":\"<script>gtag(...);</script>\"}",
  "sortOrder": 0
}
```

---

### 9.5 更新内容块

```
PUT /api/admin/layout/blocks/:blockId
```

---

### 9.6 启用/禁用内容块

```
PATCH /api/admin/layout/blocks/:blockId/toggle
```

---

### 9.7 删除内容块

```
DELETE /api/admin/layout/blocks/:blockId
```

---

### 9.8 区域内容块重新排序

```
PATCH /api/admin/layout/:zoneKey/reorder
```

```json
{ "blockIds": [3, 1, 2] }
```

---

## 10. 站点设置 API（/api/settings）

### 10.1 获取所有设置（前台部分公开）

```
GET /api/settings/public
```

返回前台需要的设置（`site_name`、`site_description`、`site_logo`、`site_language`）。

---

### 10.2 后台获取全部设置

```
GET /api/admin/settings
```

---

### 10.3 批量更新设置

```
PUT /api/admin/settings
```

```json
{
  "site_name": "OneStation",
  "site_description": "免费在线网页游戏平台",
  "site_language": "zh-CN"
}
```

---

### 10.4 上传 Logo / Favicon

使用通用 `POST /api/upload/image` 接口，将返回的 URL 存入对应 Setting Key。

---

## 11. Dashboard API（/api/admin/dashboard）

```
GET /api/admin/dashboard
```

**响应**
```json
{
  "data": {
    "stats": {
      "totalGames": 120,
      "publishedGames": 95,
      "totalComments": 342,
      "totalArticles": 18,
      "totalFeedbacks": 27
    },
    "recentComments": [
      {
        "id": 10,
        "gameTitle": "跑酷大冒险",
        "gameSlug": "parkour-adventure",
        "nickname": "玩家A",
        "contentSnippet": "非常好玩！",
        "createdAt": "2026-04-11T14:30:00.000Z"
      }
    ],
    "recentFeedbacks": [
      {
        "id": 5,
        "gameTitle": "益智消除",
        "gameSlug": "puzzle-match",
        "type": "BROKEN",
        "createdAt": "2026-04-10T09:00:00.000Z"
      }
    ],
    "topGames": [
      {
        "id": 1,
        "title": "跑酷大冒险",
        "slug": "parkour-adventure",
        "coverImage": "/uploads/images/abc.jpg",
        "playCount": 12000,
        "categories": [{ "name": "动作", "slug": "action" }]
      }
    ]
  }
}
```

---

## 12. Sitemap & Robots

```
GET /sitemap.xml    // 动态生成的 XML Sitemap（通过 Next.js Route Handler）
GET /robots.txt     // 从 SiteSetting.robots_txt 读取内容
```
