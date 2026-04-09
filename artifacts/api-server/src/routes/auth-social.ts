import { Router } from "express";
import { db } from "@workspace/db";
import { users } from "@workspace/db";
import { eq } from "drizzle-orm";
import { createId } from "../lib/id.js";
import { randomUUID } from "crypto";

const router = Router();

const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID ?? "";
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET ?? "";
const META_APP_ID = process.env.META_APP_ID ?? "";
const META_APP_SECRET = process.env.META_APP_SECRET ?? "";
const LINKEDIN_CLIENT_ID = process.env.LINKEDIN_CLIENT_ID ?? "";
const LINKEDIN_CLIENT_SECRET = process.env.LINKEDIN_CLIENT_SECRET ?? "";
const BASE_URL = process.env.PUBLIC_URL ?? "http://localhost:3000";

const GOOGLE_REDIRECT = `${BASE_URL}/api/auth/social/google/callback`;
const FACEBOOK_REDIRECT = `${BASE_URL}/api/auth/social/facebook/callback`;
const LINKEDIN_REDIRECT = `${BASE_URL}/api/auth/social/linkedin/callback`;

async function findOrCreateUser(
  opts: { googleId?: string; facebookId?: string; linkedinId?: string; email: string; name?: string; avatarUrl?: string }
) {
  const { googleId, facebookId, linkedinId, email, name, avatarUrl } = opts;

  let [user] = googleId
    ? await db.select().from(users).where(eq(users.googleId, googleId)).limit(1)
    : facebookId
    ? await db.select().from(users).where(eq(users.facebookId, facebookId)).limit(1)
    : linkedinId
    ? await db.select().from(users).where(eq(users.linkedinId, linkedinId)).limit(1)
    : [];

  if (!user && email) {
    [user] = await db.select().from(users).where(eq(users.email, email.toLowerCase())).limit(1);
    if (user) {
      await db.update(users).set({
        ...(googleId && { googleId }),
        ...(facebookId && { facebookId }),
        ...(linkedinId && { linkedinId }),
        ...(avatarUrl && !user.avatarUrl && { avatarUrl }),
        updatedAt: new Date(),
      }).where(eq(users.id, user.id));
      [user] = await db.select().from(users).where(eq(users.id, user.id)).limit(1);
    }
  }

  if (!user) {
    const [newUser] = await db.insert(users).values({
      id: createId(),
      email: email.toLowerCase(),
      name: name ?? null,
      ...(googleId && { googleId }),
      ...(facebookId && { facebookId }),
      ...(linkedinId && { linkedinId }),
      avatarUrl: avatarUrl ?? null,
    }).returning();
    user = newUser;
  }

  return user;
}

// ─── Google ──────────────────────────────────────────────────────────────────

router.get("/google", (req, res) => {
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) {
    res.redirect("/sign-in?error=google_not_configured");
    return;
  }
  const state = randomUUID();
  (req.session as any).socialState = state;
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.searchParams.set("client_id", GOOGLE_CLIENT_ID);
  url.searchParams.set("redirect_uri", GOOGLE_REDIRECT);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "openid email profile");
  url.searchParams.set("state", state);
  url.searchParams.set("access_type", "offline");
  url.searchParams.set("prompt", "select_account");
  req.session.save(() => res.redirect(url.toString()));
});

router.get("/google/callback", async (req, res) => {
  const { code, error } = req.query as Record<string, string>;
  if (error || !code) { res.redirect("/sign-in?error=google_denied"); return; }

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code, client_id: GOOGLE_CLIENT_ID, client_secret: GOOGLE_CLIENT_SECRET,
        redirect_uri: GOOGLE_REDIRECT, grant_type: "authorization_code",
      }),
    });
    const tokens = await tokenRes.json() as any;
    if (!tokens.access_token) throw new Error("No access token");

    const profileRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });
    const profile = await profileRes.json() as any;
    if (!profile.email) throw new Error("No email from Google");

    const user = await findOrCreateUser({
      googleId: profile.sub,
      email: profile.email,
      name: profile.name,
      avatarUrl: profile.picture,
    });

    req.session.userId = user.id;
    req.session.save(() => res.redirect("/dashboard"));
  } catch {
    res.redirect("/sign-in?error=google_failed");
  }
});

// ─── Facebook / Meta ─────────────────────────────────────────────────────────

router.get("/facebook", (req, res) => {
  if (!META_APP_ID || !META_APP_SECRET) {
    res.redirect("/sign-in?error=facebook_not_configured");
    return;
  }
  const state = randomUUID();
  (req.session as any).socialState = state;
  const url = new URL("https://www.facebook.com/v19.0/dialog/oauth");
  url.searchParams.set("client_id", META_APP_ID);
  url.searchParams.set("redirect_uri", FACEBOOK_REDIRECT);
  url.searchParams.set("scope", "email,public_profile");
  url.searchParams.set("state", state);
  req.session.save(() => res.redirect(url.toString()));
});

router.get("/facebook/callback", async (req, res) => {
  const { code, error } = req.query as Record<string, string>;
  if (error || !code) { res.redirect("/sign-in?error=facebook_denied"); return; }

  try {
    const tokenRes = await fetch(
      `https://graph.facebook.com/v19.0/oauth/access_token?${new URLSearchParams({
        client_id: META_APP_ID, client_secret: META_APP_SECRET,
        redirect_uri: FACEBOOK_REDIRECT, code,
      })}`
    );
    const tokens = await tokenRes.json() as any;
    if (!tokens.access_token) throw new Error("No access token");

    const profileRes = await fetch(
      `https://graph.facebook.com/v19.0/me?fields=id,name,email,picture.type(large)&access_token=${tokens.access_token}`
    );
    const profile = await profileRes.json() as any;
    if (!profile.id) throw new Error("No profile from Facebook");

    const email = profile.email ?? `fb_${profile.id}@socialauth.digitalrubix.com`;
    const user = await findOrCreateUser({
      facebookId: profile.id,
      email,
      name: profile.name,
      avatarUrl: profile.picture?.data?.url,
    });

    req.session.userId = user.id;
    req.session.save(() => res.redirect("/dashboard"));
  } catch {
    res.redirect("/sign-in?error=facebook_failed");
  }
});

// ─── LinkedIn ─────────────────────────────────────────────────────────────────

router.get("/linkedin", (req, res) => {
  if (!LINKEDIN_CLIENT_ID || !LINKEDIN_CLIENT_SECRET) {
    res.redirect("/sign-in?error=linkedin_not_configured");
    return;
  }
  const state = randomUUID();
  (req.session as any).socialState = state;
  const url = new URL("https://www.linkedin.com/oauth/v2/authorization");
  url.searchParams.set("client_id", LINKEDIN_CLIENT_ID);
  url.searchParams.set("redirect_uri", LINKEDIN_REDIRECT);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "openid email profile");
  url.searchParams.set("state", state);
  req.session.save(() => res.redirect(url.toString()));
});

router.get("/linkedin/callback", async (req, res) => {
  const { code, error } = req.query as Record<string, string>;
  if (error || !code) { res.redirect("/sign-in?error=linkedin_denied"); return; }

  try {
    const tokenRes = await fetch("https://www.linkedin.com/oauth/v2/accessToken", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "authorization_code", code,
        client_id: LINKEDIN_CLIENT_ID, client_secret: LINKEDIN_CLIENT_SECRET,
        redirect_uri: LINKEDIN_REDIRECT,
      }),
    });
    const tokens = await tokenRes.json() as any;
    if (!tokens.access_token) throw new Error("No access token");

    const profileRes = await fetch("https://api.linkedin.com/v2/userinfo", {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });
    const profile = await profileRes.json() as any;
    if (!profile.sub) throw new Error("No profile from LinkedIn");

    const user = await findOrCreateUser({
      linkedinId: profile.sub,
      email: profile.email,
      name: profile.name,
      avatarUrl: profile.picture,
    });

    req.session.userId = user.id;
    req.session.save(() => res.redirect("/dashboard"));
  } catch {
    res.redirect("/sign-in?error=linkedin_failed");
  }
});

export default router;
