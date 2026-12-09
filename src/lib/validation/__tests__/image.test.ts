import { describe, it, expect } from "vitest";
import {
  detectImageMimeFromMagicBytes,
  validateImageUpload,
} from "../image";

const VALID_PNG = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
]);
const VALID_JPEG = new Uint8Array([
  0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
]);
const VALID_WEBP = new Uint8Array([
  0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
]);
const VALID_AVIF = new Uint8Array([
  0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x61, 0x76, 0x69, 0x66,
  0x00, 0x00, 0x00, 0x00, 0x6d, 0x69, 0x66, 0x31, 0x61, 0x76, 0x69, 0x66,
]);
const SVG_PAYLOAD = new TextEncoder().encode(
  '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'
);
const HTML_PAYLOAD = new TextEncoder().encode("<html><body><script>alert(1)</script></body></html>");

describe("image upload magic-byte validation", () => {
  it("detects valid PNG, JPEG, WebP, and AVIF magic bytes", () => {
    expect(detectImageMimeFromMagicBytes(VALID_PNG)).toBe("image/png");
    expect(detectImageMimeFromMagicBytes(VALID_JPEG)).toBe("image/jpeg");
    expect(detectImageMimeFromMagicBytes(VALID_WEBP)).toBe("image/webp");
    expect(detectImageMimeFromMagicBytes(VALID_AVIF)).toBe("image/avif");
  });

  it("rejects SVG, HTML, empty, and truncated buffers", () => {
    expect(detectImageMimeFromMagicBytes(SVG_PAYLOAD)).toBeNull();
    expect(detectImageMimeFromMagicBytes(HTML_PAYLOAD)).toBeNull();
    expect(detectImageMimeFromMagicBytes(new Uint8Array([]))).toBeNull();
    expect(detectImageMimeFromMagicBytes(new Uint8Array([0x89, 0x50, 0x4e]))).toBeNull();
  });

  it("accepts matching declared MIME types and normalizes parameters", () => {
    expect(validateImageUpload(VALID_WEBP, "image/webp")).toEqual({
      valid: true,
      mimeType: "image/webp",
    });
    expect(validateImageUpload(VALID_PNG, "IMAGE/PNG; charset=binary")).toEqual({
      valid: true,
      mimeType: "image/png",
    });
  });

  it("accepts empty declared MIME type when magic bytes are valid", () => {
    expect(validateImageUpload(VALID_JPEG, "")).toEqual({
      valid: true,
      mimeType: "image/jpeg",
    });
  });

  it("rejects disallowed MIME types such as image/svg+xml and text/html", () => {
    const svgRes = validateImageUpload(SVG_PAYLOAD, "image/svg+xml");
    expect(svgRes.valid).toBe(false);

    const htmlRes = validateImageUpload(HTML_PAYLOAD, "text/html");
    expect(htmlRes.valid).toBe(false);
  });

  it("rejects spoofed MIME types where magic bytes do not match", () => {
    const htmlAsWebp = validateImageUpload(HTML_PAYLOAD, "image/webp");
    expect(htmlAsWebp.valid).toBe(false);

    const pngAsJpeg = validateImageUpload(VALID_PNG, "image/jpeg");
    expect(pngAsJpeg.valid).toBe(false);
  });
});
