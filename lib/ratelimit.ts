import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import type { NextRequest } from "next/server";

/**
 * Centralized Rate Limit Constants
 * Configured with loose per-IP limits for campus Wi-Fi shared public IPs,
 * paired with strict per-account / per-email limits.
 */
export const RATE_LIMITS = {
  // /api/register: 100 per hour per IP and 5 per hour per email
  REGISTER_IP_LIMIT: 100,
  REGISTER_IP_WINDOW: "1 h" as const,
  REGISTER_EMAIL_LIMIT: 5,
  REGISTER_EMAIL_WINDOW: "1 h" as const,

  // sign-in: 100 per 15 minutes per IP and 10 per 15 minutes per email
  SIGN_IN_IP_LIMIT: 100,
  SIGN_IN_IP_WINDOW: "15 m" as const,
  SIGN_IN_EMAIL_LIMIT: 10,
  SIGN_IN_EMAIL_WINDOW: "15 m" as const,

  // forgot-password: 60 per hour per IP and 5 per hour per email
  FORGOT_PASSWORD_IP_LIMIT: 60,
  FORGOT_PASSWORD_IP_WINDOW: "1 h" as const,
  FORGOT_PASSWORD_EMAIL_LIMIT: 5,
  FORGOT_PASSWORD_EMAIL_WINDOW: "1 h" as const,

  // resend-verification: 60 per hour per IP and 5 per hour per email
  RESEND_VERIFICATION_IP_LIMIT: 60,
  RESEND_VERIFICATION_IP_WINDOW: "1 h" as const,
  RESEND_VERIFICATION_EMAIL_LIMIT: 5,
  RESEND_VERIFICATION_EMAIL_WINDOW: "1 h" as const,

  // POST /api/posts, comments, and /api/upload: 20 per hour per user
  USER_CONTENT_LIMIT: 20,
  USER_CONTENT_WINDOW: "1 h" as const,
} as const;

const upstashUrl = process.env.UPSTASH_REDIS_REST_URL;
const upstashToken = process.env.UPSTASH_REDIS_REST_TOKEN;

const isConfigured = Boolean(upstashUrl && upstashToken);
export function isProductionDeployment(): boolean {
  return (
    process.env.NODE_ENV === "production" &&
    process.env.APP_ENV !== "development" &&
    process.env.VERCEL_ENV !== "development"
  );
}

let noticeLogged = false;
function logNoticeIfNeeded() {
  if (noticeLogged) return;
  noticeLogged = true;
  if (!isConfigured) {
    if (!isProductionDeployment()) {
      console.warn(
        "\n⚠️  [RATE LIMIT NOTICE] Upstash Redis credentials not set in development. Rate limiting is automatically DISABLED.\n"
      );
    } else {
      console.error(
        "\n❌ [RATE LIMIT ALERT] Upstash Redis credentials missing in production! Auth routes will fail closed.\n"
      );
    }
  }
}

logNoticeIfNeeded();

const redis = isConfigured
  ? new Redis({
      url: upstashUrl!,
      token: upstashToken!,
    })
  : null;

// 1. /api/register: 100 per hour per IP and 5 per hour per email
const registerIpLimiter = redis
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(
        RATE_LIMITS.REGISTER_IP_LIMIT,
        RATE_LIMITS.REGISTER_IP_WINDOW
      ),
      prefix: "rl:register:ip",
    })
  : null;

const registerEmailLimiter = redis
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(
        RATE_LIMITS.REGISTER_EMAIL_LIMIT,
        RATE_LIMITS.REGISTER_EMAIL_WINDOW
      ),
      prefix: "rl:register:email",
    })
  : null;

// 2. sign-in: 100 per 15 minutes per IP and 10 per 15 minutes per email
const signInIpLimiter = redis
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(
        RATE_LIMITS.SIGN_IN_IP_LIMIT,
        RATE_LIMITS.SIGN_IN_IP_WINDOW
      ),
      prefix: "rl:signin:ip",
    })
  : null;

const signInEmailLimiter = redis
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(
        RATE_LIMITS.SIGN_IN_EMAIL_LIMIT,
        RATE_LIMITS.SIGN_IN_EMAIL_WINDOW
      ),
      prefix: "rl:signin:email",
    })
  : null;

// 3. forgot-password: 60 per hour per IP and 5 per hour per email
const forgotPasswordIpLimiter = redis
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(
        RATE_LIMITS.FORGOT_PASSWORD_IP_LIMIT,
        RATE_LIMITS.FORGOT_PASSWORD_IP_WINDOW
      ),
      prefix: "rl:forgot:ip",
    })
  : null;

const forgotPasswordEmailLimiter = redis
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(
        RATE_LIMITS.FORGOT_PASSWORD_EMAIL_LIMIT,
        RATE_LIMITS.FORGOT_PASSWORD_EMAIL_WINDOW
      ),
      prefix: "rl:forgot:email",
    })
  : null;

// 4. resend-verification: 60 per hour per IP and 5 per hour per email
const resendVerificationIpLimiter = redis
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(
        RATE_LIMITS.RESEND_VERIFICATION_IP_LIMIT,
        RATE_LIMITS.RESEND_VERIFICATION_IP_WINDOW
      ),
      prefix: "rl:resend:ip",
    })
  : null;

const resendVerificationEmailLimiter = redis
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(
        RATE_LIMITS.RESEND_VERIFICATION_EMAIL_LIMIT,
        RATE_LIMITS.RESEND_VERIFICATION_EMAIL_WINDOW
      ),
      prefix: "rl:resend:email",
    })
  : null;

// 5. POST /api/posts, comments, and /api/upload: 20 per hour per user
const userContentLimiter = redis
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(
        RATE_LIMITS.USER_CONTENT_LIMIT,
        RATE_LIMITS.USER_CONTENT_WINDOW
      ),
      prefix: "rl:content:user",
    })
  : null;

export interface RateLimitCheckResult {
  allowed: boolean;
  message?: string;
  status?: number;
}

/**
 * Extracts client IP address safely from Request or NextRequest.
 * On Vercel, x-forwarded-for contains a comma-separated list where the
 * first value is the original client IP.
 */
export function getClientIp(
  req?:
    | NextRequest
    | Request
    | { headers?: Record<string, string | string[] | undefined> }
): string {
  if (!req) return "127.0.0.1";

  let forwarded: string | string[] | undefined | null = null;
  let realIp: string | string[] | undefined | null = null;

  if ("headers" in req && typeof (req.headers as Headers)?.get === "function") {
    const h = req.headers as Headers;
    forwarded = h.get("x-forwarded-for");
    realIp = h.get("x-real-ip");
  } else if ("headers" in req && req.headers) {
    const h = req.headers as Record<string, string | string[] | undefined>;
    forwarded = h["x-forwarded-for"];
    realIp = h["x-real-ip"];
  }

  // Vercel: x-forwarded-for header first value is the client IP
  if (typeof forwarded === "string" && forwarded.trim()) {
    const firstIp = forwarded.split(",")[0]?.trim();
    if (firstIp) return firstIp;
  }
  if (Array.isArray(forwarded) && forwarded.length > 0 && forwarded[0]) {
    const firstIp = forwarded[0].split(",")[0]?.trim();
    if (firstIp) return firstIp;
  }
  if (typeof realIp === "string" && realIp.trim()) {
    return realIp.trim();
  }

  return "127.0.0.1";
}

/**
 * Rate limit check for /api/register: 100 per hour per IP and 5 per hour per email.
 */
export async function checkRegisterLimit(
  ip: string,
  email?: string
): Promise<RateLimitCheckResult> {
  if (!isConfigured) {
    if (isProductionDeployment()) {
      return {
        allowed: false,
        status: 429,
        message:
          "Security rate limiting service is unavailable. Registration is temporarily locked.",
      };
    }
    return { allowed: true };
  }

  const checks: Promise<{ success: boolean }>[] = [];
  if (registerIpLimiter) {
    checks.push(registerIpLimiter.limit(ip));
  }
  if (registerEmailLimiter && email) {
    checks.push(registerEmailLimiter.limit(email.trim().toLowerCase()));
  }

  if (checks.length === 0) return { allowed: true };

  const results = await Promise.all(checks);
  const anyExceeded = results.some((r) => !r.success);

  if (anyExceeded) {
    return {
      allowed: false,
      status: 429,
      message:
        "Too many registration attempts. Please try again in an hour.",
    };
  }

  return { allowed: true };
}

/**
 * Rate limit check for sign-in: 100 per 15 minutes per IP and 10 per 15 minutes per email.
 */
export async function checkSignInLimit(
  ip: string,
  email: string
): Promise<RateLimitCheckResult> {
  if (!isConfigured) {
    if (isProductionDeployment()) {
      return {
        allowed: false,
        message:
          "Security rate limiting service is unavailable. Sign-in is temporarily locked.",
      };
    }
    return { allowed: true };
  }

  if (!signInIpLimiter || !signInEmailLimiter) return { allowed: true };

  const [ipRes, emailRes] = await Promise.all([
    signInIpLimiter.limit(ip),
    signInEmailLimiter.limit(email.toLowerCase().trim()),
  ]);

  if (!ipRes.success || !emailRes.success) {
    return {
      allowed: false,
      message: "Too many sign-in attempts. Please try again in 15 minutes.",
    };
  }

  return { allowed: true };
}

/**
 * Rate limit check for forgot-password: 60 per hour per IP and 5 per hour per email.
 */
export async function checkForgotPasswordLimit(
  ip: string,
  email: string
): Promise<RateLimitCheckResult> {
  if (!isConfigured) {
    if (isProductionDeployment()) {
      return {
        allowed: false,
        status: 429,
        message:
          "Security rate limiting service is unavailable. Password reset is temporarily locked.",
      };
    }
    return { allowed: true };
  }

  if (!forgotPasswordIpLimiter || !forgotPasswordEmailLimiter) {
    return { allowed: true };
  }

  const [ipRes, emailRes] = await Promise.all([
    forgotPasswordIpLimiter.limit(ip),
    forgotPasswordEmailLimiter.limit(email.toLowerCase().trim()),
  ]);

  if (!ipRes.success || !emailRes.success) {
    return {
      allowed: false,
      status: 429,
      message:
        "Too many password recovery requests. Please try again in an hour.",
    };
  }

  return { allowed: true };
}

/**
 * Rate limit check for resend-verification: 60 per hour per IP and 5 per hour per email.
 */
export async function checkResendVerificationLimit(
  ip: string,
  email: string
): Promise<RateLimitCheckResult> {
  if (!isConfigured) {
    if (isProductionDeployment()) {
      return {
        allowed: false,
        status: 429,
        message:
          "Security rate limiting service is unavailable. Email verification is temporarily locked.",
      };
    }
    return { allowed: true };
  }

  if (!resendVerificationIpLimiter || !resendVerificationEmailLimiter) {
    return { allowed: true };
  }

  const [ipRes, emailRes] = await Promise.all([
    resendVerificationIpLimiter.limit(ip),
    resendVerificationEmailLimiter.limit(email.toLowerCase().trim()),
  ]);

  if (!ipRes.success || !emailRes.success) {
    return {
      allowed: false,
      status: 429,
      message: "Too many verification requests. Please try again in an hour.",
    };
  }

  return { allowed: true };
}

/**
 * Rate limit check for user content: 20 per hour per user (posts, comments, upload).
 */
export async function checkUserContentLimit(
  userId: string,
  actionName: string = "submissions"
): Promise<RateLimitCheckResult> {
  if (!isConfigured || !userContentLimiter) {
    return { allowed: true };
  }

  const { success } = await userContentLimiter.limit(userId);
  if (!success) {
    return {
      allowed: false,
      status: 429,
      message: `You have reached the limit of ${RATE_LIMITS.USER_CONTENT_LIMIT} ${actionName} per hour. Please try again later.`,
    };
  }

  return { allowed: true };
}
