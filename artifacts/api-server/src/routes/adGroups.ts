import { Router, type IRouter } from "express";
import { eq, and, sql } from "drizzle-orm";
import { db, adGroupsTable, campaignsTable, accountsTable } from "@workspace/db";
import {
  ListAdGroupsQueryParams,
  CreateAdGroupBody,
  GetAdGroupParams,
  UpdateAdGroupParams,
  UpdateAdGroupBody,
  DeleteAdGroupParams,
  ListAdGroupsResponse,
  GetAdGroupResponse,
  UpdateAdGroupResponse,
} from "@workspace/api-zod";
import { requireAuth } from "../middlewares/requireAuth";

const router: IRouter = Router();

router.get("/ad-groups", requireAuth, async (req, res): Promise<void> => {
  const params = ListAdGroupsQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const { campaignId, status, limit = 50, offset = 0 } = params.data;
  const conditions = [];
  if (campaignId) conditions.push(eq(adGroupsTable.campaignId, campaignId));
  if (status) conditions.push(eq(adGroupsTable.status, status));

  const [totalResult] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(adGroupsTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined);

  const adGroups = await db
    .select()
    .from(adGroupsTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .limit(limit)
    .offset(offset)
    .orderBy(adGroupsTable.createdAt);

  res.json(ListAdGroupsResponse.parse({ adGroups, total: totalResult?.count ?? 0 }));
});

router.post("/ad-groups", requireAuth, async (req, res): Promise<void> => {
  const parsed = CreateAdGroupBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [adGroup] = await db
    .insert(adGroupsTable)
    .values({ ...parsed.data, defaultBid: String(parsed.data.defaultBid) })
    .returning();
  res.status(201).json(GetAdGroupResponse.parse(adGroup));
});

router.get("/ad-groups/:adGroupId", requireAuth, async (req, res): Promise<void> => {
  const params = GetAdGroupParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [adGroup] = await db
    .select()
    .from(adGroupsTable)
    .where(eq(adGroupsTable.id, params.data.adGroupId));
  if (!adGroup) {
    res.status(404).json({ error: "Ad group not found" });
    return;
  }
  res.json(GetAdGroupResponse.parse(adGroup));
});

router.put("/ad-groups/:adGroupId", requireAuth, async (req, res): Promise<void> => {
  const params = UpdateAdGroupParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateAdGroupBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const updateData: Record<string, unknown> = { ...parsed.data, updatedAt: new Date() };
  if (parsed.data.defaultBid != null) {
    updateData.defaultBid = String(parsed.data.defaultBid);
  }
  const [adGroup] = await db
    .update(adGroupsTable)
    .set(updateData)
    .where(eq(adGroupsTable.id, params.data.adGroupId))
    .returning();
  if (!adGroup) {
    res.status(404).json({ error: "Ad group not found" });
    return;
  }
  res.json(UpdateAdGroupResponse.parse(adGroup));
});

router.delete("/ad-groups/:adGroupId", requireAuth, async (req, res): Promise<void> => {
  const params = DeleteAdGroupParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [adGroup] = await db
    .delete(adGroupsTable)
    .where(eq(adGroupsTable.id, params.data.adGroupId))
    .returning();
  if (!adGroup) {
    res.status(404).json({ error: "Ad group not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;
