import { MAX_FILE_SIZE, ALLOWED_IMAGE_TYPES } from "@/lib/constants";

type FileInfo = {
  size: number;
  type: string;
};

type ValidationResult =
  | { valid: true }
  | { valid: false; error: string };

export function validateFile(file: FileInfo): ValidationResult {
  if (file.size > MAX_FILE_SIZE) {
    return { valid: false, error: "File size must be under 5MB" };
  }

  if (!ALLOWED_IMAGE_TYPES.includes(file.type as any)) {
    return {
      valid: false,
      error: `Invalid file type. Allowed: ${ALLOWED_IMAGE_TYPES.join(", ")}`,
    };
  }

  return { valid: true };
}

export function generateStorageKey(folder: string, filename: string): string {
  const ext = filename.split(".").pop() ?? "jpg";
  const uniqueId = `${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
  return `${folder}/${uniqueId}.${ext}`;
}
