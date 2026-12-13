import { NextResponse, NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { AuthTokenType } from "@prisma/client";
import { validateAuthToken } from "@/lib/tokens";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const token = body?.token;

    if (!token || typeof token !== "string") {
      return NextResponse.json(
        { error: "Verification token is required." },
        { status: 400 }
      );
    }

    const tokenRecord = await validateAuthToken(token, AuthTokenType.VERIFY_EMAIL);

    if (!tokenRecord) {
      return NextResponse.json(
        { error: "This verification link is invalid, expired, or has already been used." },
        { status: 400 }
      );
    }

    // Atomically mark token used and verify user email
    const verified = await prisma.$transaction(async (tx) => {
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
        data: { emailVerified: new Date() },
      });

      return true;
    });

    if (!verified) {
      return NextResponse.json(
        { error: "This verification link is invalid, expired, or has already been used." },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Email verified successfully! You may now sign in.",
    });
  } catch (err) {
    console.error("Verification error:", err);
    return NextResponse.json(
      { error: "Failed to verify email. Please try again." },
      { status: 500 }
    );
  }
}
