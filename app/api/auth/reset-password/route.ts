import { NextResponse, NextRequest } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { AuthTokenType } from "@prisma/client";
import { validateAuthToken } from "@/lib/tokens";

const resetPasswordSchema = z
  .object({
    token: z.string().min(1, "Reset token is required").max(256, "Invalid token length"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .refine(
        (val) => Buffer.byteLength(val, "utf8") <= 72,
        "Password must not exceed 72 bytes"
      ),
    confirmPassword: z.string().max(72, "Password must not exceed 72 bytes"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const result = resetPasswordSchema.safeParse(body);

    if (!result.success) {
      const firstError = result.error.issues?.[0]?.message || "Invalid input";
      return NextResponse.json({ error: firstError }, { status: 400 });
    }

    const { token, password } = result.data;

    // Validate the token
    const tokenRecord = await validateAuthToken(
      token,
      AuthTokenType.RESET_PASSWORD
    );

    if (!tokenRecord) {
      return NextResponse.json(
        {
          error:
            "This password reset link is invalid, expired, or has already been used.",
        },
        { status: 400 }
      );
    }

    // Hash new password with bcrypt cost 12
    const hashedPassword = await bcrypt.hash(password, 12);

    // Atomically consume token and update password + passwordChangedAt
    const updated = await prisma.$transaction(async (tx) => {
      const now = new Date();
      const consumed = await tx.authToken.updateMany({
        where: { id: tokenRecord.id, usedAt: null, expiresAt: { gt: now } },
        data: { usedAt: now },
      });

      if (consumed.count !== 1) {
        return false;
      }

      await tx.user.update({
        where: { id: tokenRecord.userId },
        data: {
          password: hashedPassword,
          passwordChangedAt: new Date(),
        },
      });

      return true;
    });

    if (!updated) {
      return NextResponse.json(
        {
          error:
            "This password reset link is invalid, expired, or has already been used.",
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      message:
        "Your password has been reset successfully. You can now sign in with your new password.",
    });
  } catch (err) {
    console.error("Reset password error:", err);
    return NextResponse.json(
      { error: "Something went wrong while resetting your password." },
      { status: 500 }
    );
  }
}
