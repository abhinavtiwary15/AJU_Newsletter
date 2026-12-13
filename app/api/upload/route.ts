import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { uploadFile } from "@/lib/blob";
import { checkUserContentLimit } from "@/lib/ratelimit";
import fs from "fs";
import path from "path";

export const dynamic = "force-dynamic";

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};
const ALLOWED_TYPES = Object.keys(MIME_TO_EXT);
const STORAGE_UNAVAILABLE =
  "Image storage is unavailable. Remove the image to submit without it, or try again later.";

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized. Please sign in to upload files." },
        { status: 401 }
      );
    }

    // Rate limit check: 20 per hour per user
    const rateCheck = await checkUserContentLimit(session.user.id, "uploads");
    if (!rateCheck.allowed) {
      return NextResponse.json(
        {
          error:
            rateCheck.message ||
            "You have reached the upload limit of 20 uploads per hour. Please try again later.",
        },
        { status: rateCheck.status || 429 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json(
        { error: "Invalid file format. Please upload JPG, PNG, WEBP, or GIF images." },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "File size exceeds maximum limit of 5MB." },
        { status: 400 }
      );
    }

    const token = process.env.BLOB_READ_WRITE_TOKEN?.trim();
    const ext = MIME_TO_EXT[file.type];
    if (token && token !== "REPLACE_WITH_YOUR_BLOB_TOKEN") {
      try {
        const url = await uploadFile(file, `newsletter/cover${ext}`, token);
        return NextResponse.json({ url });
      } catch (blobErr) {
        console.warn("Vercel Blob upload or availability check failed:", blobErr);
      }
    }

    if (process.env.NODE_ENV !== "development") {
      return NextResponse.json({ error: STORAGE_UNAVAILABLE }, { status: 503 });
    }

    // Fallback to local uploads directory in public/uploads/
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const uploadsDir = path.join(process.cwd(), "public", "uploads");
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    const filename = `${Date.now()}-${Math.random().toString(36).substring(2, 8)}${ext}`;
    const filePath = path.join(uploadsDir, filename);

    fs.writeFileSync(filePath, buffer);

    const publicUrl = `/uploads/${filename}`;
    return NextResponse.json({ url: publicUrl });
  } catch (error) {
    console.error("Upload error:", error);
    return NextResponse.json({ error: "Failed to upload image" }, { status: 500 });
  }
}
