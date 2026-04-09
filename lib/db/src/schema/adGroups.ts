import { pgTable, serial, integer, text, numeric, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { campaignsTable } from "./campaigns";

export const adGroupsTable = pgTable("ad_groups", {
  id: serial("id").primaryKey(),
  campaignId: integer("campaign_id").notNull().references(() => campaignsTable.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  status: text("status").notNull().default("enabled"),
  defaultBid: numeric("default_bid", { precision: 10, scale: 4 }).notNull().default("0"),
  impressions: integer("impressions").notNull().default(0),
  clicks: integer("clicks").notNull().default(0),
  spend: numeric("spend", { precision: 12, scale: 2 }).notNull().default("0"),
  revenue: numeric("revenue", { precision: 12, scale: 2 }).notNull().default("0"),
  orders: integer("orders").notNull().default(0),
  acos: numeric("acos", { precision: 8, scale: 4 }).notNull().default("0"),
  roas: numeric("roas", { precision: 8, scale: 4 }).notNull().default("0"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertAdGroupSchema = createInsertSchema(adGroupsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertAdGroup = z.infer<typeof insertAdGroupSchema>;
export type AdGroup = typeof adGroupsTable.$inferSelect;
