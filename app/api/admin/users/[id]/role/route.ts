import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { z } from "zod";

const roleSchema = z.object({
  role: z.enum(["STUDENT", "TEACHER", "ADMIN"], {
    message: "Role must be STUDENT, TEACHER, or ADMIN",
  }),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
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
    const { id: targetUserId } = await params;

    const updatedUser = await prisma.user.update({
      where: { id: targetUserId },
      data: { role: newRole },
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
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2025") {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }
    if (err instanceof Error && err.message.includes("Cannot remove the last remaining ADMIN.")) {
      return NextResponse.json({ error: "Cannot remove the last remaining ADMIN." }, { status: 400 });
    }
    console.error("Error updating user role:", err);
    return NextResponse.json(
      { error: "Failed to update user role." },
      { status: 500 }
    );
  }
}
