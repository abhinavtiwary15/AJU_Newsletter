import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Role } from "@prisma/client";
import { z } from "zod";

const roleSchema = z.object({
  role: z.enum(["STUDENT", "TEACHER", "ADMIN"], {
    message: "Role must be STUDENT, TEACHER, or ADMIN",
  }),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json(
        { error: "Forbidden: Admin access required." },
        { status: 403 }
      );
    }

    const dbAdmin = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { id: true, role: true },
    });

    // ADMIN only check: 403 unless the caller is ADMIN
    if (!dbAdmin || dbAdmin.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Forbidden: Admin access required." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const result = roleSchema.safeParse(body);
    if (!result.success) {
      const errorMsg = result.error.issues?.[0]?.message || "Invalid role input";
      return NextResponse.json({ error: errorMsg }, { status: 400 });
    }

    const { role: newRole } = result.data;
    const targetUserId = params.id;

    // Check if target user exists
    const targetUser = await prisma.user.findUnique({
      where: { id: targetUserId },
    });

    if (!targetUser) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    // Guard: Refuse to let an admin demote themselves (or any admin) if they are the last ADMIN
    if (targetUser.role === "ADMIN" && newRole !== "ADMIN") {
      const adminCount = await prisma.user.count({
        where: { role: "ADMIN" },
      });

      if (adminCount <= 1) {
        const errorMsg =
          targetUser.id === session.user.id
            ? "Cannot demote yourself: you are the last remaining ADMIN."
            : "Cannot demote user: this is the last remaining ADMIN.";
        return NextResponse.json({ error: errorMsg }, { status: 400 });
      }
    }

    // Update role
    const updatedUser = await prisma.user.update({
      where: { id: targetUserId },
      data: { role: newRole as Role },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        designation: true,
        department: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    return NextResponse.json(updatedUser);
  } catch (err) {
    console.error("Error updating user role:", err);
    return NextResponse.json(
      { error: "Failed to update user role." },
      { status: 500 }
    );
  }
}
