import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/modules/auth/helpers";
import { validateFile, generateStorageKey } from "@/modules/storage/upload";
import { getPresignedUploadUrl, getPublicUrl } from "@/modules/storage/r2";

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { filename, contentType, size, folder } = body;

  if (!filename || !contentType || !size || !folder) {
    return NextResponse.json(
      { error: "Missing required fields: filename, contentType, size, folder" },
      { status: 400 },
    );
  }

  const allowedFolders = ["dishes", "profiles", "payments", "reviews"];
  if (!allowedFolders.includes(folder)) {
    return NextResponse.json({ error: "Invalid folder" }, { status: 400 });
  }

  const validation = validateFile({ size, type: contentType });
  if (!validation.valid) {
    return NextResponse.json({ error: validation.error }, { status: 400 });
  }

  const key = generateStorageKey(folder, filename);
  const uploadUrl = await getPresignedUploadUrl(key, contentType);
  const publicUrl = getPublicUrl(key);

  return NextResponse.json({ uploadUrl, publicUrl, key });
}
