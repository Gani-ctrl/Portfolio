import crypto from "node:crypto";
import type { AdminSessionResponse, AdminUserDto } from "@portfolio/shared-types";
import { adminLoginSchema } from "@portfolio/validation";
import type { BackendEnv } from "../../config/env.js";
import {
  canUseDevLocalFallback,
  getSupabaseAdminClient,
} from "../../database/supabaseAdmin.js";
import { HttpError } from "../../middleware/errorHandler.js";
import { recordAdminActivity } from "../../services/activityLog.service.js";
import {
  getDevCmsStore,
  persistDevCmsStore,
  type DevSessionRecord,
} from "../../services/devCmsStore.js";
import { hashPassword, verifyPassword } from "../../utils/password.js";

export const ADMIN_SESSION_COOKIE = "gd_admin_session";
export const ADMIN_CSRF_COOKIE = "gd_admin_csrf";

const DEFAULT_SESSION_SECONDS = 12 * 60 * 60;
const REMEMBER_SESSION_SECONDS = 7 * 24 * 60 * 60;

// Valid Argon2id dummy hash used so nonexistent usernames take equal verification work
const DUMMY_ARGON2_HASH =
  "$argon2id$v=19$m=65536,t=3,p=1$c29tZXNhbHRmb3J0aW1pbmdwcmV2$w0t+bWQvQnM2y8I4yG+V4v1xM3Y2R1vT5W0xM2F0Y1k";

function sha256Hex(raw: string): string {
  return crypto.createHash("sha256").update(raw).digest("hex");
}

function hashIp(rawIp: string): string {
  return sha256Hex(rawIp);
}

export interface VerifiedSessionContext {
  sessionId: string;
  user: AdminUserDto;
  csrfTokenHash: string;
  expiresAt: string;
}

export interface LoginResult {
  user: AdminUserDto;
  rawSessionToken: string;
  rawCsrfToken: string;
  expiresAt: string;
  maxAgeSeconds: number;
}

const inFlightAdminSeed = new Map<string, Promise<void>>();

function escapeLikePattern(value: string): string {
  return value.replace(/[%_\\]/g, "\\$&");
}

/**
 * Idempotently provisions or synchronizes the owner admin account configured
 * via backend environment variables (`ADMIN_USERNAME` + `ADMIN_PASSWORD` or
 * `ADMIN_PASSWORD_HASH`). Always stores an Argon2id hash and never plaintext.
 */
export async function ensureInitialAdminFromEnv(
  env: BackendEnv,
): Promise<void> {
  const rawUsername = env.adminUsername?.trim();
  const rawPassword = env.adminPassword;
  const rawHash = env.adminPasswordHash;

  if (!rawUsername || (!rawPassword && !rawHash)) {
    return;
  }

  const parsedUsername = adminLoginSchema.shape.username.safeParse(rawUsername);
  if (!parsedUsername.success) {
    console.warn(
      "[portfolio-backend/auth] ADMIN_USERNAME is invalid; skipping auto-seed.",
    );
    return;
  }

  if (rawPassword && (rawPassword.length < 8 || rawPassword.length > 128)) {
    console.warn(
      "[portfolio-backend/auth] ADMIN_PASSWORD must be 8-128 characters; skipping auto-seed.",
    );
    return;
  }

  const canonicalUsername = parsedUsername.data;
  const normalizedUsername = canonicalUsername.toLowerCase();
  const supabase = getSupabaseAdminClient(env);
  const seedKey = `${supabase ? "sb" : env.devDataFile ?? env.nodeEnv}:${normalizedUsername}`;

  const existingPromise = inFlightAdminSeed.get(seedKey);
  if (existingPromise) {
    await existingPromise;
    return;
  }

  const task = (async () => {
    if (supabase) {
      const { data: existing, error: fetchErr } = await supabase
        .from("admin_users")
        .select("id,username,display_name,password_hash,role,is_active")
        .ilike("username", escapeLikePattern(normalizedUsername))
        .maybeSingle();

      if (fetchErr) {
        console.warn(
          `[portfolio-backend/auth] Unable to check admin_users in Supabase: ${fetchErr.message}`,
        );
        return;
      }

      if (existing) {
        const passwordAlreadyMatches = rawPassword
          ? await verifyPassword(existing.password_hash, rawPassword)
          : existing.password_hash === rawHash;

        if (
          existing.is_active === true &&
          existing.username === canonicalUsername &&
          existing.display_name === env.adminDisplayName &&
          existing.role === "super_admin" &&
          passwordAlreadyMatches
        ) {
          return;
        }

        const nextHash = rawPassword
          ? await hashPassword(rawPassword)
          : rawHash!;

        const { error: updateErr } = await supabase
          .from("admin_users")
          .update({
            username: canonicalUsername,
            display_name: env.adminDisplayName,
            password_hash: nextHash,
            role: "super_admin",
            is_active: true,
          })
          .eq("id", existing.id);

        if (updateErr) {
          console.error(
            `[portfolio-backend/auth] Failed updating admin "${canonicalUsername}": ${updateErr.message}`,
          );
        } else {
          console.log(
            `[portfolio-backend/auth] Synchronized super_admin "${canonicalUsername}" in Supabase admin_users (Argon2id).`,
          );
        }
        return;
      }

      const targetHash = rawPassword ? await hashPassword(rawPassword) : rawHash!;
      const { error: insertErr } = await supabase.from("admin_users").insert({
        username: canonicalUsername,
        display_name: env.adminDisplayName,
        password_hash: targetHash,
        role: "super_admin",
        is_active: true,
      });

      if (insertErr) {
        console.error(
          `[portfolio-backend/auth] Failed seeding admin "${canonicalUsername}": ${insertErr.message}`,
        );
      } else {
        console.log(
          `[portfolio-backend/auth] Seeded super_admin "${canonicalUsername}" into Supabase admin_users (Argon2id).`,
        );
      }
      return;
    }

    // Fallback dev/test store ONLY when explicitly enabled in non-production
    if (!canUseDevLocalFallback(env)) {
      return;
    }
    const store = getDevCmsStore(env);
    const existingLocal = store.adminUsers.find(
      (u) => u.username.toLowerCase() === normalizedUsername,
    );

    if (existingLocal) {
      const passwordMatches = rawPassword
        ? await verifyPassword(existingLocal.passwordHash, rawPassword)
        : existingLocal.passwordHash === rawHash;

      if (
        existingLocal.isActive &&
        existingLocal.username === canonicalUsername &&
        existingLocal.displayName === env.adminDisplayName &&
        existingLocal.role === "super_admin" &&
        passwordMatches
      ) {
        return;
      }

      existingLocal.username = canonicalUsername;
      existingLocal.displayName = env.adminDisplayName;
      existingLocal.role = "super_admin";
      existingLocal.isActive = true;
      existingLocal.passwordHash = rawPassword
        ? await hashPassword(rawPassword)
        : rawHash!;
      persistDevCmsStore(env);
      return;
    }

    const targetHash = rawPassword ? await hashPassword(rawPassword) : rawHash!;
    store.adminUsers.push({
      id: crypto.randomUUID(),
      username: canonicalUsername,
      displayName: env.adminDisplayName,
      role: "super_admin",
      lastLoginAt: null,
      passwordHash: targetHash,
      isActive: true,
    });
    persistDevCmsStore(env);
  })();

  inFlightAdminSeed.set(seedKey, task);
  try {
    await task;
  } finally {
    inFlightAdminSeed.delete(seedKey);
  }
}

export async function isAnyAdminProvisioned(env: BackendEnv): Promise<boolean> {
  await ensureInitialAdminFromEnv(env);
  const supabase = getSupabaseAdminClient(env);
  if (supabase) {
    const { count, error } = await supabase
      .from("admin_users")
      .select("id", { count: "exact", head: true })
      .eq("is_active", true);
    if (!error && (count ?? 0) > 0) {
      return true;
    }
  }
  if (env.adminUsername && env.adminPasswordHash && canUseDevLocalFallback(env)) {
    return true;
  }
  if (!canUseDevLocalFallback(env)) {
    return false;
  }
  const store = getDevCmsStore(env);
  return store.adminUsers.some((u) => u.isActive);
}

export async function loginAdmin(
  env: BackendEnv,
  payload: unknown,
  meta: { clientIp: string; userAgent?: string },
): Promise<LoginResult> {
  const parsed = adminLoginSchema.safeParse(payload);
  if (!parsed.success) {
    throw new HttpError(
      400,
      parsed.error.issues[0]?.message ?? "Please provide valid username and password.",
    );
  }

  const normalizedUsername = parsed.data.username.trim().toLowerCase();
  const plainPassword = parsed.data.password;
  const rememberMe = Boolean(parsed.data.rememberMe);
  const ttlSeconds = rememberMe ? REMEMBER_SESSION_SECONDS : DEFAULT_SESSION_SECONDS;
  const expiresAtIso = new Date(Date.now() + ttlSeconds * 1000).toISOString();

  const rawSessionToken = crypto.randomBytes(32).toString("hex");
  const rawCsrfToken = crypto.randomBytes(24).toString("hex");
  const tokenHash = sha256Hex(rawSessionToken);
  const csrfTokenHash = sha256Hex(rawCsrfToken);

  const supabase = getSupabaseAdminClient(env);
  await ensureInitialAdminFromEnv(env);

  if (supabase) {
    const { data: userRow, error: userErr } = await supabase
      .from("admin_users")
      .select("id,username,display_name,password_hash,role,is_active,last_login_at")
      .ilike("username", escapeLikePattern(normalizedUsername))
      .maybeSingle();

    const candidateHash = userRow?.is_active ? userRow.password_hash : DUMMY_ARGON2_HASH;
    const passwordMatches = await verifyPassword(candidateHash, plainPassword);

    if (userErr || !userRow || !userRow.is_active || !passwordMatches) {
      await recordAdminActivity(env, {
        actorUsername: normalizedUsername,
        action: "login_failed",
        entityType: "auth",
        summary: `Failed admin login attempt for "${normalizedUsername}".`,
      });
      throw new HttpError(401, "Invalid username or password.");
    }

    const sessionInsert = await supabase
      .from("admin_sessions")
      .insert({
        admin_user_id: userRow.id,
        token_hash: tokenHash,
        csrf_token_hash: csrfTokenHash,
        remember_me: rememberMe,
        ip_hash: hashIp(meta.clientIp),
        user_agent: (meta.userAgent ?? "").slice(0, 260) || null,
        expires_at: expiresAtIso,
      })
      .select("id")
      .single();

    if (sessionInsert.error || !sessionInsert.data) {
      throw new HttpError(500, "Failed to establish secure administrator session.");
    }

    const nowIso = new Date().toISOString();
    await supabase
      .from("admin_users")
      .update({ last_login_at: nowIso })
      .eq("id", userRow.id);

    await recordAdminActivity(env, {
      adminUserId: userRow.id,
      actorUsername: userRow.username,
      action: "login_succeeded",
      entityType: "auth",
      entityId: userRow.id,
      summary: `Administrator "${userRow.username}" signed in.`,
    });

    return {
      user: {
        id: userRow.id,
        username: userRow.username,
        displayName: userRow.display_name,
        role: userRow.role === "super_admin" ? "super_admin" : "admin",
        lastLoginAt: nowIso,
      },
      rawSessionToken,
      rawCsrfToken,
      expiresAt: expiresAtIso,
      maxAgeSeconds: ttlSeconds,
    };
  }

  if (!canUseDevLocalFallback(env)) {
    throw new HttpError(
      503,
      "Authentication database unavailable: Supabase service-role credentials are missing and local dev fallback is disabled.",
    );
  }

  // Fallback dev/test verification against provisioned ADMIN_USERNAME/ADMIN_PASSWORD_HASH or dev store
  const store = getDevCmsStore(env);
  const storeUser = store.adminUsers.find(
    (u) => u.isActive && u.username.toLowerCase() === normalizedUsername,
  );
  const envMatchesUsername =
    Boolean(env.adminUsername) &&
    env.adminUsername!.toLowerCase() === normalizedUsername;

  const targetHash =
    storeUser?.passwordHash ??
    (envMatchesUsername ? env.adminPasswordHash : null) ??
    DUMMY_ARGON2_HASH;
  const okPassword = await verifyPassword(targetHash, plainPassword);

  if (
    (!storeUser && !(envMatchesUsername && env.adminPasswordHash)) ||
    !okPassword
  ) {
    await recordAdminActivity(env, {
      actorUsername: normalizedUsername,
      action: "login_failed",
      entityType: "auth",
      summary: `Failed admin login attempt for "${normalizedUsername}".`,
    });
    throw new HttpError(401, "Invalid username or password.");
  }

  const nowIso = new Date().toISOString();
  const user: AdminUserDto = storeUser
    ? {
        id: storeUser.id,
        username: storeUser.username,
        displayName: storeUser.displayName,
        role: storeUser.role,
        lastLoginAt: nowIso,
      }
    : {
        id: "env-admin-001",
        username: env.adminUsername!,
        displayName: env.adminDisplayName,
        role: "super_admin",
        lastLoginAt: nowIso,
      };

  if (storeUser) {
    storeUser.lastLoginAt = nowIso;
  } else {
    store.adminUserLastLoginAt = nowIso;
  }

  const devSession: DevSessionRecord = {
    id: crypto.randomUUID(),
    adminUserId: user.id,
    username: user.username,
    displayName: user.displayName,
    role: user.role,
    tokenHash,
    csrfToken: rawCsrfToken,
    csrfTokenHash,
    rememberMe,
    expiresAt: expiresAtIso,
    revokedAt: null,
    createdAt: nowIso,
  };
  store.sessions.unshift(devSession);
  if (store.sessions.length > 30) {
    store.sessions.length = 30;
  }
  persistDevCmsStore(env);

  await recordAdminActivity(env, {
    adminUserId: user.id,
    actorUsername: user.username,
    action: "login_succeeded",
    entityType: "auth",
    entityId: user.id,
    summary: `Administrator "${user.username}" signed in.`,
  });

  return {
    user,
    rawSessionToken,
    rawCsrfToken,
    expiresAt: expiresAtIso,
    maxAgeSeconds: ttlSeconds,
  };
}

export async function verifyAdminSessionToken(
  env: BackendEnv,
  rawSessionToken: string | undefined,
): Promise<VerifiedSessionContext | null> {
  if (!rawSessionToken || rawSessionToken.trim().length < 32) {
    return null;
  }

  const tokenHash = sha256Hex(rawSessionToken.trim());
  const now = Date.now();
  const supabase = getSupabaseAdminClient(env);

  if (supabase) {
    const { data, error } = await supabase
      .from("admin_sessions")
      .select(
        "id,admin_user_id,csrf_token_hash,expires_at,revoked_at,admin_users(id,username,display_name,role,is_active,last_login_at)",
      )
      .eq("token_hash", tokenHash)
      .maybeSingle();

    if (error || !data || data.revoked_at) {
      return null;
    }

    const expiresMs = Date.parse(data.expires_at);
    if (!Number.isFinite(expiresMs) || expiresMs <= now) {
      return null;
    }

    const rawUser = Array.isArray(data.admin_users)
      ? data.admin_users[0]
      : data.admin_users;
    if (!rawUser || !rawUser.is_active) {
      return null;
    }

    return {
      sessionId: data.id,
      csrfTokenHash: data.csrf_token_hash,
      expiresAt: data.expires_at,
      user: {
        id: rawUser.id,
        username: rawUser.username,
        displayName: rawUser.display_name,
        role: rawUser.role === "super_admin" ? "super_admin" : "admin",
        lastLoginAt: rawUser.last_login_at ?? null,
      },
    };
  }

  const store = getDevCmsStore(env);
  const found = store.sessions.find((s) => s.tokenHash === tokenHash);
  if (!found || found.revokedAt) {
    return null;
  }
  if (Date.parse(found.expiresAt) <= now) {
    return null;
  }

  return {
    sessionId: found.id,
    csrfTokenHash: found.csrfTokenHash,
    expiresAt: found.expiresAt,
    user: {
      id: found.adminUserId,
      username: found.username,
      displayName: found.displayName,
      role: found.role,
      lastLoginAt: store.adminUserLastLoginAt ?? found.createdAt,
    },
  };
}

export function verifyCsrfMatchesHash(
  expectedHashHex: string,
  providedRawToken: string | undefined,
): boolean {
  if (!providedRawToken || !providedRawToken.trim()) {
    return false;
  }
  const actualHashHex = sha256Hex(providedRawToken.trim());
  const a = Buffer.from(expectedHashHex, "utf8");
  const b = Buffer.from(actualHashHex, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function buildSessionResponse(
  env: BackendEnv,
  rawSessionToken: string | undefined,
): Promise<AdminSessionResponse> {
  const verified = await verifyAdminSessionToken(env, rawSessionToken);
  if (!verified) {
    return {
      authenticated: false,
      user: null,
      csrfToken: null,
      expiresAt: null,
    };
  }

  // Rotate CSRF token on session hydration so cross-origin & page reloads
  // receive a fresh session-bound token readable only to CORS-allowed JS clients.
  const rotatedCsrfToken = crypto.randomBytes(24).toString("hex");
  const rotatedHash = sha256Hex(rotatedCsrfToken);

  const supabase = getSupabaseAdminClient(env);
  if (supabase) {
    await supabase
      .from("admin_sessions")
      .update({
        csrf_token_hash: rotatedHash,
        last_seen_at: new Date().toISOString(),
      })
      .eq("id", verified.sessionId);
  } else {
    const store = getDevCmsStore(env);
    const devSession = store.sessions.find((s) => s.id === verified.sessionId);
    if (devSession) {
      devSession.csrfToken = rotatedCsrfToken;
      devSession.csrfTokenHash = rotatedHash;
      persistDevCmsStore(env);
    }
  }

  return {
    authenticated: true,
    user: verified.user,
    csrfToken: rotatedCsrfToken,
    expiresAt: verified.expiresAt,
  };
}

export async function logoutAdminSession(
  env: BackendEnv,
  rawSessionToken: string | undefined,
): Promise<void> {
  if (!rawSessionToken) return;
  const tokenHash = sha256Hex(rawSessionToken.trim());
  const nowIso = new Date().toISOString();

  const supabase = getSupabaseAdminClient(env);
  if (supabase) {
    const { data } = await supabase
      .from("admin_sessions")
      .update({ revoked_at: nowIso })
      .eq("token_hash", tokenHash)
      .select("admin_user_id")
      .maybeSingle();

    await recordAdminActivity(env, {
      adminUserId: data?.admin_user_id ?? null,
      actorUsername: "admin",
      action: "logout",
      entityType: "auth",
      summary: "Administrator logged out and revoked session.",
    });
    return;
  }

  const store = getDevCmsStore(env);
  const found = store.sessions.find((s) => s.tokenHash === tokenHash);
  if (found) {
    found.revokedAt = nowIso;
    persistDevCmsStore(env);
    await recordAdminActivity(env, {
      adminUserId: found.adminUserId,
      actorUsername: found.username,
      action: "logout",
      entityType: "auth",
      summary: `Administrator "${found.username}" logged out.`,
    });
  }
}
