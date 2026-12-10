import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { AuthTokenType } from "@prisma/client";

/**
 * Generates a cryptographically random 32-byte token represented as a 64-char hex string.
 */
export function generateRawToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

/**
 * Returns the SHA-256 hash of the given raw token string.
 * Only this hash is persisted to the database.
 */
export function hashToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

/**
 * Creates an email verification token for the user with 24-hour expiration.
 * Inactivates any previously pending unexpired VERIFY_EMAIL tokens for this user.
 * Returns the unhashed raw token to send via email.
 */
export async function createVerificationToken(userId: string): Promise<string> {
  const rawToken = generateRawToken();
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

  // Invalidate any older unused verification tokens for this user
  await prisma.authToken.deleteMany({
    where: {
      userId,
      type: AuthTokenType.VERIFY_EMAIL,
      usedAt: null,
    },
  });

  await prisma.authToken.create({
    data: {
      userId,
      type: AuthTokenType.VERIFY_EMAIL,
      tokenHash,
      expiresAt,
    },
  });

  return rawToken;
}

/**
 * Creates a password reset token for the user with 1-hour expiration.
 * Inactivates any previously pending unexpired RESET_PASSWORD tokens for this user.
 * Returns the unhashed raw token to send via email.
 */
export async function createPasswordResetToken(userId: string): Promise<string> {
  const rawToken = generateRawToken();
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

  // Invalidate any older unused reset tokens for this user
  await prisma.authToken.deleteMany({
    where: {
      userId,
      type: AuthTokenType.RESET_PASSWORD,
      usedAt: null,
    },
  });

  await prisma.authToken.create({
    data: {
      userId,
      type: AuthTokenType.RESET_PASSWORD,
      tokenHash,
      expiresAt,
    },
  });

  return rawToken;
}

/**
 * Validates a raw token against the database:
 * - Checks hash matching
 * - Checks token type
 * - Checks not expired
 * - Checks not already used
 *
 * Returns the token record including user if valid, or null if invalid.
 */
export async function validateAuthToken(rawToken: string, type: AuthTokenType) {
  if (!rawToken || typeof rawToken !== "string") {
    return null;
  }

  const tokenHash = hashToken(rawToken);

  const tokenRecord = await prisma.authToken.findUnique({
    where: { tokenHash },
    include: { user: true },
  });

  if (!tokenRecord) {
    return null;
  }

  if (tokenRecord.type !== type) {
    return null;
  }

  if (tokenRecord.usedAt !== null) {
    return null;
  }

  if (tokenRecord.expiresAt < new Date()) {
    return null;
  }

  return tokenRecord;
}

/**
 * Consumes the token by marking it with usedAt = now.
 */
export async function markTokenUsed(tokenId: string): Promise<void> {
  await prisma.authToken.update({
    where: { id: tokenId },
    data: { usedAt: new Date() },
  });
}
