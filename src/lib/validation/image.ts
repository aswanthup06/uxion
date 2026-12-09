export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/webp",
  "image/jpeg",
  "image/png",
  "image/avif",
] as const;

export type AllowedImageMimeType = (typeof ALLOWED_IMAGE_MIME_TYPES)[number];

const ALLOWED_IMAGE_MIME_SET = new Set<string>(ALLOWED_IMAGE_MIME_TYPES);

export interface ImageValidationResult {
  valid: boolean;
  mimeType?: AllowedImageMimeType;
  error?: string;
}

/**
 * Checks whether a buffer's leading magic bytes match a supported raster image format.
 * Explicitly excludes SVG, HTML, and other active/scriptable formats.
 */
export function detectImageMimeFromMagicBytes(
  buffer: Uint8Array
): AllowedImageMimeType | null {
  if (buffer.length < 12) {
    return null;
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return "image/png";
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }

  // WebP: "RIFF" .... "WEBP"
  if (
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return "image/webp";
  }

  // AVIF: ISO BMFF "ftyp" at offset 4 with brand "avif" or "avis"
  if (
    buffer[4] === 0x66 &&
    buffer[5] === 0x74 &&
    buffer[6] === 0x79 &&
    buffer[7] === 0x70
  ) {
    const boxSize = Math.min(
      buffer.length,
      ((buffer[0] << 24) | (buffer[1] << 16) | (buffer[2] << 8) | buffer[3]) >>> 0
    );
    // Scan major brand (offset 8..11) and compatible brands (offset 16..boxSize)
    for (let offset = 8; offset + 4 <= Math.max(12, boxSize); offset += 4) {
      if (offset === 12) continue; // skip minor_version
      const b0 = buffer[offset];
      const b1 = buffer[offset + 1];
      const b2 = buffer[offset + 2];
      const b3 = buffer[offset + 3];
      // "avif" (0x61 0x76 0x69 0x66) or "avis" (0x61 0x76 0x69 0x73)
      if (b0 === 0x61 && b1 === 0x76 && b2 === 0x69 && (b3 === 0x66 || b3 === 0x73)) {
        return "image/avif";
      }
    }
  }

  return null;
}

/**
 * Validates an uploaded image's declared MIME type against an allowlist and
 * verifies that its binary magic bytes match a supported raster image format.
 */
export function validateImageUpload(
  buffer: Uint8Array,
  declaredMimeType?: string | null
): ImageValidationResult {
  const normalizedDeclared = declaredMimeType?.split(";")[0]?.trim().toLowerCase() || "";

  if (normalizedDeclared && !ALLOWED_IMAGE_MIME_SET.has(normalizedDeclared)) {
    return {
      valid: false,
      error: "Unsupported image format. Please upload a WebP, JPEG, PNG, or AVIF image.",
    };
  }

  if (buffer.length === 0) {
    return {
      valid: false,
      error: "Uploaded image file is empty.",
    };
  }

  const detectedMime = detectImageMimeFromMagicBytes(buffer);
  if (!detectedMime) {
    return {
      valid: false,
      error: "Invalid or corrupted image file. Please upload a valid WebP, JPEG, PNG, or AVIF image.",
    };
  }

  if (normalizedDeclared && detectedMime !== normalizedDeclared) {
    return {
      valid: false,
      error: "Image file content does not match its declared file type.",
    };
  }

  return {
    valid: true,
    mimeType: detectedMime,
  };
}
