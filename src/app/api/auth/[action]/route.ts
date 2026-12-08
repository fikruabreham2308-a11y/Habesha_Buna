import { z } from "zod";
import { eq } from "drizzle-orm";
import { randomUUID } from "crypto";
import { db } from "@/db";
import { users, passwordResets } from "@/db/schema";
import {
  hashPassword,
  verifyPassword,
  createSession,
  clearSession,
  getSessionUser,
} from "@/lib/auth";
import { guard, readJson, ApiError, requireUser, notify, insertRow } from "@/lib/api";

type Ctx = { params: Promise<{ action: string }> };

const registerSchema = z.object({
  name: z.string().trim().min(2, "Please enter your full name."),
  email: z.string().trim().toLowerCase().email("Please enter a valid email."),
  password: z.string().min(8, "Password must be at least 8 characters."),
  phone: z.string().trim().max(20).default(""),
});
const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1, "Please enter your password."),
});

export async function GET(_req: Request, ctx: Ctx) {
  const { action } = await ctx.params;
  return guard(async () => {
    if (action === "me") return { user: await getSessionUser() };
    throw new ApiError(404, "Unknown action.");
  });
}

export async function POST(req: Request, ctx: Ctx) {
  const { action } = await ctx.params;
  return guard(async () => {
    switch (action) {
      case "register": {
        const data = await readJson(req, registerSchema);
        const existing = await db
          .select({ id: users.id })
          .from(users)
          .where(eq(users.email, data.email))
          .limit(1);
        if (existing.length)
          throw new ApiError(409, "An account with this email already exists.");
        const u = await insertRow(users, {
          name: data.name,
          email: data.email,
          phone: data.phone,
          passwordHash: hashPassword(data.password),
        });
        await notify(
          u.id,
          "Welcome to Habesha Buna!",
          "Enjoy 10% off your first order over Br 1,000 with code BUNA10.",
          "promo",
        );
        await createSession(u.id);
        return { user: { id: u.id, name: u.name, email: u.email, role: u.role } };
      }
      case "login": {
        const data = await readJson(req, loginSchema);
        const [u] = await db
          .select()
          .from(users)
          .where(eq(users.email, data.email))
          .limit(1);
        if (!u || !verifyPassword(data.password, u.passwordHash))
          throw new ApiError(401, "Invalid email or password.");
        if (!u.active)
          throw new ApiError(403, "This account has been deactivated. Contact support.");
        await createSession(u.id);
        return { user: { id: u.id, name: u.name, email: u.email, role: u.role } };
      }
      case "logout": {
        await clearSession();
        return { ok: true };
      }
      case "reset-request": {
        const { email } = await readJson(
          req,
          z.object({ email: z.string().trim().toLowerCase().email() }),
        );
        const [u] = await db
          .select({ id: users.id })
          .from(users)
          .where(eq(users.email, email))
          .limit(1);
        if (!u) throw new ApiError(404, "No account found with this email.");
        const token = randomUUID();
        await db.insert(passwordResets).values({
          id: token,
          userId: u.id,
          expiresAt: new Date(Date.now() + 3600_000),
        });
        // No email service is configured in this environment, so the reset
        // code is returned directly to complete the flow on-screen.
        return { ok: true, token, demo: true };
      }
      case "reset-confirm": {
        const data = await readJson(
          req,
          z.object({
            token: z.string().min(10, "Enter the reset code."),
            password: z.string().min(8, "Password must be at least 8 characters."),
          }),
        );
        const [r] = await db
          .select()
          .from(passwordResets)
          .where(eq(passwordResets.id, data.token))
          .limit(1);
        if (!r || r.used || r.expiresAt < new Date())
          throw new ApiError(400, "Reset code is invalid or has expired.");
        await db
          .update(users)
          .set({ passwordHash: hashPassword(data.password) })
          .where(eq(users.id, r.userId));
        await db
          .update(passwordResets)
          .set({ used: true })
          .where(eq(passwordResets.id, r.id));
        return { ok: true };
      }
      case "update-profile": {
        const u = await requireUser();
        const data = await readJson(
          req,
          z.object({
            name: z.string().trim().min(2, "Please enter your name."),
            phone: z.string().trim().max(20).default(""),
          }),
        );
        await db
          .update(users)
          .set({ name: data.name, phone: data.phone })
          .where(eq(users.id, u.id));
        return { ok: true };
      }
      case "change-password": {
        const u = await requireUser();
        const data = await readJson(
          req,
          z.object({
            current: z.string().min(1, "Enter your current password."),
            next: z.string().min(8, "New password must be at least 8 characters."),
          }),
        );
        const [row] = await db
          .select()
          .from(users)
          .where(eq(users.id, u.id))
          .limit(1);
        if (!verifyPassword(data.current, row.passwordHash))
          throw new ApiError(400, "Current password is incorrect.");
        await db
          .update(users)
          .set({ passwordHash: hashPassword(data.next) })
          .where(eq(users.id, u.id));
        return { ok: true };
      }
      default:
        throw new ApiError(404, "Unknown action.");
    }
  });
}