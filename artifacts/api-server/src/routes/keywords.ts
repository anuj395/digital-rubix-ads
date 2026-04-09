import { Router, type IRouter } from "express";
import { eq, and, sql } from "drizzle-orm";
import { db, keywordsTable } from "@workspace/db";
import {
  ListKeywordsQueryParams,
  CreateKeywordBody,
  GetKeywordParams,
  UpdateKeywordParams,
  UpdateKeywordBody,
  DeleteKeywordParams,
  ListKeywordsResponse,
  GetKeywordResponse,
  UpdateKeywordResponse,
} from "@workspace/api-zod";
import { requireAuth } from "../middlewares/requireAuth";

const router: IRouter = Router();

router.get("/keywords", requireAuth, async (req, res): Promise<void> => {
  const params = ListKeywordsQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const { adGroupId, campaignId, state, matchType, limit = 100, offset = 0 } = params.data;
  const conditions = [];
  if (adGroupId) conditions.push(eq(keywordsTable.adGroupId, adGroupId));
  if (campaignId) conditions.push(eq(keywordsTable.campaignId, campaignId));
  if (state) conditions.push(eq(keywordsTable.state, state));
  if (matchType) conditions.push(eq(keywordsTable.matchType, matchType));

  const [totalResult] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(keywordsTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined);

  const keywords = await db
    .select()
    .from(keywordsTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .limit(limit)
    .offset(offset)
    .orderBy(keywordsTable.createdAt);

  res.json(ListKeywordsResponse.parse({ keywords, total: totalResult?.count ?? 0 }));
});

router.post("/keywords", requireAuth, async (req, res): Promise<void> => {
  const parsed = CreateKeywordBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [keyword] = await db
    .insert(keywordsTable)
    .values({ ...parsed.data, bid: String(parsed.data.bid) })
    .returning();
  res.status(201).json(GetKeywordResponse.parse(keyword));
});

router.get("/keywords/:keywordId", requireAuth, async (req, res): Promise<void> => {
  const params = GetKeywordParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [keyword] = await db
    .select()
    .from(keywordsTable)
    .where(eq(keywordsTable.id, params.data.keywordId));
  if (!keyword) {
    res.status(404).json({ error: "Keyword not found" });
    return;
  }
  res.json(GetKeywordResponse.parse(keyword));
});

router.put("/keywords/:keywordId", requireAuth, async (req, res): Promise<void> => {
  const params = UpdateKeywordParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateKeywordBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const updateData: Record<string, unknown> = { ...parsed.data, updatedAt: new Date() };
  if (parsed.data.bid != null) {
    updateData.bid = String(parsed.data.bid);
  }
  const [keyword] = await db
    .update(keywordsTable)
    .set(updateData)
    .where(eq(keywordsTable.id, params.data.keywordId))
    .returning();
  if (!keyword) {
    res.status(404).json({ error: "Keyword not found" });
    return;
  }
  res.json(UpdateKeywordResponse.parse(keyword));
});

router.delete("/keywords/:keywordId", requireAuth, async (req, res): Promise<void> => {
  const params = DeleteKeywordParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [keyword] = await db
    .delete(keywordsTable)
    .where(eq(keywordsTable.id, params.data.keywordId))
    .returning();
  if (!keyword) {
    res.status(404).json({ error: "Keyword not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;
