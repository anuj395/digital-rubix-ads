import { pgTable, serial, integer, text, numeric, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { adGroupsTable } from "./adGroups";
import { campaignsTable } from "./campaigns";

export const keywordsTable = pgTable("keywords", {
  id: serial("id").primaryKey(),
  adGroupId: integer("ad_group_id").notNull().references(() => adGroupsTable.id, { onDelete: "cascade" }),
  campaignId: integer("campaign_id").notNull().references(() => campaignsTable.id, { onDelete: "cascade" }),
  keywordText: text("keyword_text").notNull(),
  matchType: text("match_type").notNull().default("broad"),
  state: text("state").notNull().default("enabled"),
  bid: numeric("bid", { precision: 10, scale: 4 }).notNull().default("0"),
  impressions: integer("impressions").notNull().default(0),
  clicks: integer("clicks").notNull().default(0),
  spend: numeric("spend", { precision: 12, scale: 2 }).notNull().default("0"),
  revenue: numeric("revenue", { precision: 12, scale: 2 }).notNull().default("0"),
  orders: integer("orders").notNull().default(0),
  acos: numeric("acos", { precision: 8, scale: 4 }).notNull().default("0"),
  roas: numeric("roas", { precision: 8, scale: 4 }).notNull().default("0"),
  ctr: numeric("ctr", { precision: 8, scale: 6 }).notNull().default("0"),
  cpc: numeric("cpc", { precision: 10, scale: 4 }).notNull().default("0"),
  qualityScore: numeric("quality_score", { precision: 4, scale: 2 }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertKeywordSchema = createInsertSchema(keywordsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertKeyword = z.infer<typeof insertKeywordSchema>;
export type Keyword = typeof keywordsTable.$inferSelect;
