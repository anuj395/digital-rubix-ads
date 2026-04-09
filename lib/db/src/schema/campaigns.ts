import { pgTable, serial, integer, text, numeric, date, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { accountsTable } from "./accounts";

export const campaignsTable = pgTable("campaigns", {
  id: serial("id").primaryKey(),
  accountId: integer("account_id").notNull().references(() => accountsTable.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  campaignType: text("campaign_type").notNull().default("sponsoredProducts"),
  targetingType: text("targeting_type").notNull().default("manual"),
  status: text("status").notNull().default("enabled"),
  dailyBudget: numeric("daily_budget", { precision: 10, scale: 2 }).notNull().default("0"),
  startDate: date("start_date").notNull(),
  endDate: date("end_date"),
  bidStrategy: text("bid_strategy").default("manual"),
  impressions: integer("impressions").notNull().default(0),
  clicks: integer("clicks").notNull().default(0),
  spend: numeric("spend", { precision: 12, scale: 2 }).notNull().default("0"),
  revenue: numeric("revenue", { precision: 12, scale: 2 }).notNull().default("0"),
  orders: integer("orders").notNull().default(0),
  acos: numeric("acos", { precision: 8, scale: 4 }).notNull().default("0"),
  roas: numeric("roas", { precision: 8, scale: 4 }).notNull().default("0"),
  ctr: numeric("ctr", { precision: 8, scale: 6 }).notNull().default("0"),
  cpc: numeric("cpc", { precision: 10, scale: 4 }).notNull().default("0"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertCampaignSchema = createInsertSchema(campaignsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertCampaign = z.infer<typeof insertCampaignSchema>;
export type Campaign = typeof campaignsTable.$inferSelect;
