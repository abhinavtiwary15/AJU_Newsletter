import { NextResponse, NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { AuthTokenType } from "@prisma/client";
import { createPasswordResetToken } from "@/lib/tokens";
import { sendPasswordResetEmail } from "@/lib/mail";
import { checkForgotPasswordLimit, getClientIp } from "@/lib/ratelimit";

const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().max(254, "Email is too long"),
});

const GENERIC_RESPONSE = {
  success: true,
  message: "If an account with that email exists, we have sent instructions to reset your password.",
};

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const result = forgotPasswordSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(GENERIC_RESPONSE);
    }

    const { email } = result.data;

    // Rate limit check: 5 per hour per email and per IP
    const clientIp = getClientIp(req);
    const rateCheck = await checkForgotPasswordLimit(clientIp, email);
    if (!rateCheck.allowed) {
      return NextResponse.json(
        { error: rateCheck.message || "Too many password recovery requests. Please try again in an hour." },
        { status: rateCheck.status || 429 }
      );
    }

    const emailParts = email.split("@");

    // If domain check fails, still return the generic response to prevent information disclosure
    if (
      emailParts.length !== 2 ||
      emailParts[1] !== "arkajainuniversity.ac.in" ||
      !emailParts[0]
    ) {
      return NextResponse.json(GENERIC_RESPONSE);
    }

    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (user) {
      // Throttle check: 60s cooldown
      const latestToken = await prisma.authToken.findFirst({
        where: {
          userId: user.id,
          type: AuthTokenType.RESET_PASSWORD,
        },
        orderBy: { createdAt: "desc" },
      });

      const isThrottled =
        latestToken &&
        Date.now() - latestToken.createdAt.getTime() < 60 * 1000;

      if (!isThrottled) {
        const rawToken = await createPasswordResetToken(user.id);
        await sendPasswordResetEmail(user.email, rawToken);
      }
    }

    // Always respond with the exact same message whether or not the email exists
    return NextResponse.json(GENERIC_RESPONSE);
  } catch (err) {
    console.error("Forgot password error:", err);
    return NextResponse.json(
      { error: "Something went wrong while processing your request." },
      { status: 500 }
    );
  }
}
