import { requireAuth, getAuth } from "@clerk/express";
import type { RequestHandler } from "express";

const ADMIN_CLERK_IDS = (process.env.ADMIN_CLERK_IDS ?? "").split(",").map((s) => s.trim()).filter(Boolean);

export function isAdminClerkId(clerkId: string | null | undefined): boolean {
  if (!clerkId) return false;
  return ADMIN_CLERK_IDS.includes(clerkId);
}

export const adminOnly: RequestHandler[] = [
  requireAuth() as RequestHandler,
  (req, res, next) => {
    const { userId } = getAuth(req);
    if (!isAdminClerkId(userId)) {
      res.status(403).json({ error: "Forbidden — admin access required" });
      return;
    }
    next();
  },
];
