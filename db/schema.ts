import { sql } from "drizzle-orm";
import { check, index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
export const reviews = sqliteTable("reviews", {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    country: text("country").notNull().default(""),
    trip: text("trip").notNull(),
    rating: integer("rating").notNull(),
    body: text("body").notNull(),
    language: text("language").notNull(),
    createdAt: integer("created_at").notNull(),
    sessionHash: text("session_hash").notNull(),
    deletedAt: integer("deleted_at"),
}, (table) => [
    check("rating_range", sql `${table.rating} BETWEEN 1 AND 5`),
    index("reviews_created_idx").on(table.createdAt, table.id),
    index("reviews_session_idx").on(table.sessionHash, table.createdAt),
]);
export const inquiries = sqliteTable("inquiries", {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    contact: text("contact").notNull(),
    arrival: text("arrival").notNull().default(""),
    message: text("message").notNull(),
    language: text("language").notNull(),
    createdAt: integer("created_at").notNull(),
    sessionHash: text("session_hash").notNull(),
    quote: text("quote"),
}, (table) => [index("inquiries_session_idx").on(table.sessionHash, table.createdAt)]);

export const tours = sqliteTable("tours", {
  id: text("id").primaryKey(), slug: text("slug").notNull().unique(), status: text("status").notNull(), data: text("data").notNull(), createdAt: integer("created_at").notNull(), updatedAt: integer("updated_at").notNull(),
});
export const siteSettings = sqliteTable("site_settings", { key: text("key").primaryKey(), value: text("value").notNull(), updatedAt: integer("updated_at").notNull() });
export const adminSessions = sqliteTable("admin_sessions", { tokenHash: text("token_hash").primaryKey(), expiresAt: integer("expires_at").notNull() }, t => [index("admin_sessions_expiry").on(t.expiresAt)]);
export const adminAttempts = sqliteTable("admin_attempts", { id: text("id").primaryKey(), sourceHash: text("source_hash").notNull(), createdAt: integer("created_at").notNull() }, t => [index("admin_attempts_source").on(t.sourceHash, t.createdAt)]);
