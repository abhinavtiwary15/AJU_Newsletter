import { NextResponse, NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { AuthTokenType } from "@prisma/client";
import { createVerificationToken } from "@/lib/tokens";
import { sendVerificationEmail } from "@/lib/mail";
import { checkResendVerificationLimit, getClientIp } from "@/lib/ratelimit";

const resendSchema = z.object({
  email: z.string().trim().toLowerCase().max(254, "Email is too long"),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const result = resendSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { error: "A valid university email is required." },
        { status: 400 }
      );
    }

    const { email } = result.data;

    // Rate limit check: 5 per hour per email and per IP
    const clientIp = getClientIp(req);
    const rateCheck = await checkResendVerificationLimit(clientIp, email);
    if (!rateCheck.allowed) {
      return NextResponse.json(
        { error: rateCheck.message || "Too many verification requests. Please try again in an hour." },
        { status: rateCheck.status || 429 }
      );
    }

    const emailParts = email.split("@");
    if (
      emailParts.length !== 2 ||
      emailParts[1] !== "arkajainuniversity.ac.in" ||
      !emailParts[0]
    ) {
      return NextResponse.json(
        { error: "Only @arkajainuniversity.ac.in emails are permitted." },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { email },
    });

    // If user does not exist, return generic success to prevent enumeration
    if (!user) {
      return NextResponse.json({
        success: true,
        message: "If an unverified account exists for this email, a verification link has been sent.",
      });
    }

    // If user is already verified
    if (user.emailVerified) {
      return NextResponse.json({
        success: true,
        message: "This account has already been verified. You can sign in directly.",
        alreadyVerified: true,
      });
    }

    // Throttle check: 60 seconds cooldown between verification emails
    const latestToken = await prisma.authToken.findFirst({
      where: {
        userId: user.id,
        type: AuthTokenType.VERIFY_EMAIL,
      },
      orderBy: { createdAt: "desc" },
    });

    if (latestToken) {
      const msSinceLast = Date.now() - latestToken.createdAt.getTime();
      const cooldownMs = 60 * 1000;
      if (msSinceLast < cooldownMs) {
        const remainingSeconds = Math.ceil((cooldownMs - msSinceLast) / 1000);
        return NextResponse.json(
          {
            error: `Please wait ${remainingSeconds} second${
              remainingSeconds === 1 ? "" : "s"
            } before requesting another verification email.`,
          },
          { status: 429 }
        );
      }
    }

    const rawToken = await createVerificationToken(user.id);
    await sendVerificationEmail(user.email, rawToken);

    return NextResponse.json({
      success: true,
      message: "A verification email has been sent. Please check your inbox.",
    });
  } catch (err) {
    console.error("Resend verification error:", err);
    return NextResponse.json(
      { error: "Something went wrong while sending verification email." },
      { status: 500 }
    );
  }
}
