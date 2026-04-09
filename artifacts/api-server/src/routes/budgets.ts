import { Router, type IRouter } from "express";
import { eq, and, sql } from "drizzle-orm";
import { db, budgetsTable } from "@workspace/db";
import {
  ListBudgetsQueryParams,
  CreateBudgetBody,
  UpdateBudgetParams,
  UpdateBudgetBody,
  DeleteBudgetParams,
} from "@workspace/api-zod";
import { requireAuth } from "../middlewares/requireAuth";

const router: IRouter = Router();

function parseBudget(b: typeof budgetsTable.$inferSelect) {
  const amount = parseFloat(String(b.amount)) || 0;
  const spent = parseFloat(String(b.spent)) || 0;
  const remaining = Math.max(0, amount - spent);
  const utilizationPct = amount > 0 ? (spent / amount) * 100 : 0;
  const alertThreshold = b.alertThreshold ? parseFloat(String(b.alertThreshold)) : null;
  return {
    ...b,
    amount,
    spent,
    remaining,
    utilizationPct,
    alertThreshold: alertThreshold ?? undefined,
    campaignId: b.campaignId ?? undefined,
    startDate: b.startDate ?? undefined,
    endDate: b.endDate ?? undefined,
  };
}

router.get("/budgets", requireAuth, async (req, res): Promise<void> => {
  const params = ListBudgetsQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const conditions = [];
  if (params.data.accountId) conditions.push(eq(budgetsTable.accountId, params.data.accountId));

  const budgets = await db
    .select()
    .from(budgetsTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(budgetsTable.createdAt);

  res.json(budgets.map(parseBudget));
});

router.post("/budgets", requireAuth, async (req, res): Promise<void> => {
  const parsed = CreateBudgetBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [budget] = await db
    .insert(budgetsTable)
    .values({
      ...parsed.data,
      amount: String(parsed.data.amount),
      alertThreshold: parsed.data.alertThreshold != null ? String(parsed.data.alertThreshold) : undefined,
    })
    .returning();
  res.status(201).json(parseBudget(budget));
});

router.put("/budgets/:budgetId", requireAuth, async (req, res): Promise<void> => {
  const params = UpdateBudgetParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateBudgetBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const updateData: Record<string, unknown> = { updatedAt: new Date() };
  if (parsed.data.name != null) updateData.name = parsed.data.name;
  if (parsed.data.amount != null) updateData.amount = String(parsed.data.amount);
  if (parsed.data.alertThreshold != null) updateData.alertThreshold = String(parsed.data.alertThreshold);
  if (parsed.data.isAlertEnabled != null) updateData.isAlertEnabled = parsed.data.isAlertEnabled;
  if (parsed.data.endDate != null) updateData.endDate = parsed.data.endDate;

  const [budget] = await db
    .update(budgetsTable)
    .set(updateData)
    .where(eq(budgetsTable.id, params.data.budgetId))
    .returning();
  if (!budget) {
    res.status(404).json({ error: "Budget not found" });
    return;
  }
  res.json(parseBudget(budget));
});

router.delete("/budgets/:budgetId", requireAuth, async (req, res): Promise<void> => {
  const params = DeleteBudgetParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [budget] = await db
    .delete(budgetsTable)
    .where(eq(budgetsTable.id, params.data.budgetId))
    .returning();
  if (!budget) {
    res.status(404).json({ error: "Budget not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;
