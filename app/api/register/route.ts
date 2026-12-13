import { NextResponse, NextRequest } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createVerificationToken } from "@/lib/tokens";
import { sendVerificationEmail } from "@/lib/mail";
import { checkRegisterLimit, getClientIp } from "@/lib/ratelimit";
import { stripHtml } from "@/lib/sanitize";

const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Name is required")
      .max(100, "Name cannot exceed 100 characters"),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .max(254, "Email is too long"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .refine(
        (val) => Buffer.byteLength(val, "utf8") <= 72,
        "Password must not exceed 72 bytes"
      ),
    confirmPassword: z.string().max(72, "Password must not exceed 72 bytes"),
    departmentId: z.number({ message: "Department is required" }),
    designation: z
      .string()
      .trim()
      .max(80, "Designation cannot exceed 80 characters")
      .optional()
      .nullable(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const result = registerSchema.safeParse(body);

    if (!result.success) {
      const firstError = result.error.issues?.[0]?.message || "Invalid input";
      return NextResponse.json({ error: firstError }, { status: 400 });
    }

    const { name, email, password, departmentId, designation } = result.data;
    const normalizedEmail = email.trim().toLowerCase();

    // 1. Rate limit check: 100 per hour per IP and 5 per hour per email
    const clientIp = getClientIp(req);
    const rateCheck = await checkRegisterLimit(clientIp, normalizedEmail);
    if (!rateCheck.allowed) {
      return NextResponse.json(
        { error: rateCheck.message || "Too many registration attempts. Please try again later." },
        { status: rateCheck.status || 429 }
      );
    }

    // Strict domain check: exactly two parts split on "@", domain must equal exactly "arkajainuniversity.ac.in"
    const emailParts = normalizedEmail.split("@");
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

    // Verify departmentId exists in the database
    const department = await prisma.department.findUnique({
      where: { id: departmentId },
    });
    if (!department) {
      return NextResponse.json(
        { error: "Invalid department selected." },
        { status: 400 }
      );
    }

    // Check for duplicate email
    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });
    if (existingUser) {
      return NextResponse.json(
        { error: "An account with this email already exists" },
        { status: 400 }
      );
    }

    // Hash password with bcrypt cost 12
    const hashedPassword = await bcrypt.hash(password, 12);

    // Sanitize user inputs against HTML/XSS
    const sanitizedName = stripHtml(name);
    const sanitizedDesignation = designation ? stripHtml(designation) : null;

    // Create user with role STUDENT (always STUDENT, never accept role from client)
    const newUser = await prisma.user.create({
      data: {
        name: sanitizedName,
        email: normalizedEmail,
        password: hashedPassword,
        role: "STUDENT",
        departmentId,
        designation: sanitizedDesignation || null,
        emailVerified: null,
      },
    });

    try {
      const rawToken = await createVerificationToken(newUser.id);
      await sendVerificationEmail(newUser.email, rawToken);
    } catch (err) {
      console.error("Could not send signup verification email:", err);
      return NextResponse.json(
        {
          success: true,
          verificationEmailSent: false,
          message: "Your account is pending verification. We couldn't send the verification email. Use Resend Verification Email to try again.",
        },
        { status: 201 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        verificationEmailSent: true,
        message: "Account created successfully. Please check your email to verify your account before signing in.",
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Registration error:", err);
    return NextResponse.json(
      { error: "Internal server error. Please try again." },
      { status: 500 }
    );
  }
}
