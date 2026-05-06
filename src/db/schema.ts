import {
  sqliteTable,
  text,
  integer,
  real,
  index,
  uniqueIndex,
  primaryKey,
} from "drizzle-orm/sqlite-core";
import { sql, relations } from "drizzle-orm";

// ─────────────────────────────────────────────
// Games
// ─────────────────────────────────────────────

export const games = sqliteTable(
  "games",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    title: text("title").notNull(),
    slug: text("slug").notNull().unique(),
    description: text("description"), // Rich text HTML
    coverImage: text("cover_image").notNull().default(""),
    gameType: text("game_type", { enum: ["URL", "FILE"] })
      .notNull()
      .default("URL"),
    gameUrl: text("game_url").notNull().default(""),
    entryFile: text("entry_file"), // e.g. "index.html" for FILE type
    status: text("status", {
      enum: ["DRAFT", "PUBLISHED", "UNPUBLISHED"],
    })
      .notNull()
      .default("DRAFT"),
    playCount: integer("play_count").notNull().default(0),
    rating: real("rating").notNull().default(0),
    ratingCount: integer("rating_count").notNull().default(0),
    tags: text("tags").default("[]"), // JSON array string
    screenshots: text("screenshots").notNull().default("[]"), // JSON array of screenshot URLs
    metaTitle: text("meta_title"),
    metaDesc: text("meta_desc"),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => [
    index("games_status_idx").on(t.status),
    index("games_play_count_idx").on(t.playCount),
    uniqueIndex("games_slug_idx").on(t.slug),
  ]
);

// ─────────────────────────────────────────────
// Categories
// ─────────────────────────────────────────────

export const categories = sqliteTable(
  "categories",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    name: text("name").notNull(),
    slug: text("slug").notNull().unique(),
    description: text("description"),
    icon: text("icon"), // emoji or image URL
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => [uniqueIndex("categories_slug_idx").on(t.slug)]
);

// Games <-> Categories (many-to-many)
export const gameCategories = sqliteTable(
  "game_categories",
  {
    gameId: integer("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    categoryId: integer("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "cascade" }),
  },
  (t) => [
    primaryKey({ columns: [t.gameId, t.categoryId] }),
    index("game_categories_game_idx").on(t.gameId),
    index("game_categories_cat_idx").on(t.categoryId),
  ]
);

// ─────────────────────────────────────────────
// Collections
// ─────────────────────────────────────────────

export const collections = sqliteTable(
  "collections",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    name: text("name").notNull(),
    slug: text("slug").notNull().unique(),
    description: text("description"),
    coverImage: text("cover_image"),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => [uniqueIndex("collections_slug_idx").on(t.slug)]
);

// Games <-> Collections (many-to-many, with sort order)
export const gameCollections = sqliteTable(
  "game_collections",
  {
    gameId: integer("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    collectionId: integer("collection_id")
      .notNull()
      .references(() => collections.id, { onDelete: "cascade" }),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [
    primaryKey({ columns: [t.gameId, t.collectionId] }),
    index("game_collections_game_idx").on(t.gameId),
    index("game_collections_col_idx").on(t.collectionId),
  ]
);

// ─────────────────────────────────────────────
// Comments (player messages on game detail page)
// ─────────────────────────────────────────────

export const comments = sqliteTable(
  "comments",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    gameId: integer("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    nickname: text("nickname").notNull(),
    content: text("content").notNull(),
    ipHash: text("ip_hash"), // SHA-256 of visitor IP, not plaintext
    isHidden: integer("is_hidden", { mode: "boolean" }).notNull().default(false),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => [index("comments_game_idx").on(t.gameId)]
);

// ─────────────────────────────────────────────
// Game Feedback (broken reports, etc.)
// ─────────────────────────────────────────────

export const gameFeedbacks = sqliteTable(
  "game_feedbacks",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    gameId: integer("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    type: text("type", {
      enum: ["BROKEN", "SLOW", "WRONG_COVER", "OTHER"],
    }).notNull(),
    content: text("content"),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => [index("feedbacks_game_idx").on(t.gameId)]
);

// ─────────────────────────────────────────────
// Articles
// ─────────────────────────────────────────────

export const articles = sqliteTable(
  "articles",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    title: text("title").notNull(),
    slug: text("slug").notNull().unique(),
    summary: text("summary"),
    content: text("content").notNull().default(""),
    coverImage: text("cover_image"),
    status: text("status", { enum: ["DRAFT", "PUBLISHED"] })
      .notNull()
      .default("DRAFT"),
    metaTitle: text("meta_title"),
    metaDesc: text("meta_desc"),
    publishedAt: integer("published_at", { mode: "timestamp" }),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => [
    uniqueIndex("articles_slug_idx").on(t.slug),
    index("articles_status_idx").on(t.status),
  ]
);

// ─────────────────────────────────────────────
// Layout Zones & Blocks
// ─────────────────────────────────────────────

export const layoutZones = sqliteTable("layout_zones", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  // head | sidebar1 | footer | footer2 | footer3
  // top_content | bottom_content | homepage_bottom | footer_copyright
  zoneKey: text("zone_key").notNull().unique(),
  label: text("label").notNull(),
});

export const layoutBlocks = sqliteTable(
  "layout_blocks",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    zoneId: integer("zone_id")
      .notNull()
      .references(() => layoutZones.id, { onDelete: "cascade" }),
    type: text("type", {
      enum: ["HTML", "PARAGRAPH", "HEADING", "BANNER_AD", "URL_LINK", "GAME_LIST"],
    }).notNull(),
    // JSON-serialized content, schema depends on type
    content: text("content").notNull().default("{}"),
    sortOrder: integer("sort_order").notNull().default(0),
    isEnabled: integer("is_enabled", { mode: "boolean" }).notNull().default(true),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => [index("layout_blocks_zone_idx").on(t.zoneId)]
);

// ─────────────────────────────────────────────
// Site Settings (key-value store)
// ─────────────────────────────────────────────

export const siteSettings = sqliteTable("site_settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull().default(""),
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`),
});

// ─────────────────────────────────────────────
// Static Pages (About us, Privacy policy, etc.)
// ─────────────────────────────────────────────

export const pages = sqliteTable(
  "pages",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    title: text("title").notNull(),
    slug: text("slug").notNull().unique(),
    content: text("content").notNull().default(""),
    sortOrder: integer("sort_order").notNull().default(0),
    isPublished: integer("is_published", { mode: "boolean" }).notNull().default(true),
    metaTitle: text("meta_title"),
    metaDesc: text("meta_desc"),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (t) => [uniqueIndex("pages_slug_idx").on(t.slug)]
);

// ─────────────────────────────────────────────
// TypeScript inference helpers
// ─────────────────────────────────────────────

export type Game = typeof games.$inferSelect;
export type NewGame = typeof games.$inferInsert;
export type Category = typeof categories.$inferSelect;
export type NewCategory = typeof categories.$inferInsert;
export type Collection = typeof collections.$inferSelect;
export type NewCollection = typeof collections.$inferInsert;
export type Comment = typeof comments.$inferSelect;
export type NewComment = typeof comments.$inferInsert;
export type GameFeedback = typeof gameFeedbacks.$inferSelect;
export type Article = typeof articles.$inferSelect;
export type NewArticle = typeof articles.$inferInsert;
export type LayoutZone = typeof layoutZones.$inferSelect;
export type LayoutBlock = typeof layoutBlocks.$inferSelect;
export type NewLayoutBlock = typeof layoutBlocks.$inferInsert;
export type SiteSetting = typeof siteSettings.$inferSelect;
export type Page = typeof pages.$inferSelect;
export type NewPage = typeof pages.$inferInsert;

// ─────────────────────────────────────────────
// Drizzle Relations (required for db.query relational API)
// ─────────────────────────────────────────────

export const gamesRelations = relations(games, ({ many }) => ({
  categories: many(gameCategories),
  collections: many(gameCollections),
  comments: many(comments),
  feedbacks: many(gameFeedbacks),
}));

export const categoriesRelations = relations(categories, ({ many }) => ({
  games: many(gameCategories),
}));

export const gameCategoriesRelations = relations(gameCategories, ({ one }) => ({
  game: one(games, { fields: [gameCategories.gameId], references: [games.id] }),
  category: one(categories, { fields: [gameCategories.categoryId], references: [categories.id] }),
}));

export const collectionsRelations = relations(collections, ({ many }) => ({
  games: many(gameCollections),
}));

export const gameCollectionsRelations = relations(gameCollections, ({ one }) => ({
  game: one(games, { fields: [gameCollections.gameId], references: [games.id] }),
  collection: one(collections, { fields: [gameCollections.collectionId], references: [collections.id] }),
}));

export const commentsRelations = relations(comments, ({ one }) => ({
  game: one(games, { fields: [comments.gameId], references: [games.id] }),
}));

export const gameFeedbacksRelations = relations(gameFeedbacks, ({ one }) => ({
  game: one(games, { fields: [gameFeedbacks.gameId], references: [games.id] }),
}));

export const layoutZonesRelations = relations(layoutZones, ({ many }) => ({
  blocks: many(layoutBlocks),
}));

export const layoutBlocksRelations = relations(layoutBlocks, ({ one }) => ({
  zone: one(layoutZones, { fields: [layoutBlocks.zoneId], references: [layoutZones.id] }),
}));
