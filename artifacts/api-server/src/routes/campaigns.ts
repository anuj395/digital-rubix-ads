import { Router, type IRouter } from "express";
import { eq, and, sql } from "drizzle-orm";
import { db, campaignsTable, accountsTable } from "@workspace/db";
import {
  ListCampaignsQueryParams,
  CreateCampaignBody,
  GetCampaignParams,
  UpdateCampaignParams,
  UpdateCampaignBody,
  DeleteCampaignParams,
  ListCampaignsResponse,
  GetCampaignResponse,
  UpdateCampaignResponse,
} from "@workspace/api-zod";
import { requireAuth } from "../middlewares/requireAuth";

const router: IRouter = Router();

router.get("/campaigns", requireAuth, async (req, res): Promise<void> => {
  const userId = (req as any).userId;
  const params = ListCampaignsQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const { accountId, status, campaignType, limit = 50, offset = 0 } = params.data;

  const userAccounts = await db
    .select({ id: accountsTable.id })
    .from(accountsTable)
    .where(eq(accountsTable.userId, userId));
  const accountIds = userAccounts.map((a) => a.id);

  if (accountIds.length === 0) {
    res.json(ListCampaignsResponse.parse({ campaigns: [], total: 0 }));
    return;
  }

  const conditions = [sql`${campaignsTable.accountId} = ANY(ARRAY[${sql.join(accountIds.map(id => sql`${id}`), sql`, `)}]::int[])`];
  if (accountId) conditions.push(eq(campaignsTable.accountId, accountId));
  if (status) conditions.push(eq(campaignsTable.status, status));
  if (campaignType) conditions.push(eq(campaignsTable.campaignType, campaignType));

  const [totalResult] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(campaignsTable)
    .where(and(...conditions));

  const campaigns = await db
    .select()
    .from(campaignsTable)
    .where(and(...conditions))
    .limit(limit)
    .offset(offset)
    .orderBy(campaignsTable.createdAt);

  res.json(ListCampaignsResponse.parse({ campaigns, total: totalResult?.count ?? 0 }));
});

router.post("/campaigns", requireAuth, async (req, res): Promise<void> => {
  const userId = (req as any).userId;
  const parsed = CreateCampaignBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [account] = await db
    .select()
    .from(accountsTable)
    .where(and(eq(accountsTable.id, parsed.data.accountId), eq(accountsTable.userId, userId)));
  if (!account) {
    res.status(403).json({ error: "Account not found or access denied" });
    return;
  }

  const [campaign] = await db
    .insert(campaignsTable)
    .values({
      ...parsed.data,
      dailyBudget: String(parsed.data.dailyBudget),
    })
    .returning();
  res.status(201).json(GetCampaignResponse.parse(campaign));
});

router.get("/campaigns/:campaignId", requireAuth, async (req, res): Promise<void> => {
  const params = GetCampaignParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [campaign] = await db
    .select()
    .from(campaignsTable)
    .where(eq(campaignsTable.id, params.data.campaignId));
  if (!campaign) {
    res.status(404).json({ error: "Campaign not found" });
    return;
  }
  res.json(GetCampaignResponse.parse(campaign));
});

router.put("/campaigns/:campaignId", requireAuth, async (req, res): Promise<void> => {
  const params = UpdateCampaignParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateCampaignBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Record<string, unknown> = { ...parsed.data, updatedAt: new Date() };
  if (parsed.data.dailyBudget != null) {
    updateData.dailyBudget = String(parsed.data.dailyBudget);
  }

  const [campaign] = await db
    .update(campaignsTable)
    .set(updateData)
    .where(eq(campaignsTable.id, params.data.campaignId))
    .returning();
  if (!campaign) {
    res.status(404).json({ error: "Campaign not found" });
    return;
  }
  res.json(UpdateCampaignResponse.parse(campaign));
});

router.delete("/campaigns/:campaignId", requireAuth, async (req, res): Promise<void> => {
  const params = DeleteCampaignParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [campaign] = await db
    .delete(campaignsTable)
    .where(eq(campaignsTable.id, params.data.campaignId))
    .returning();
  if (!campaign) {
    res.status(404).json({ error: "Campaign not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;
