/**
 * src/lib/image-compression.ts
 * High-performance client-side image compression and square center-cropping.
 *
 * Compresses any user photo (even 20MB+ 4K photos) into an ultra-sharp,
 * lightweight 384x384 WebP avatar (~25KB - 45KB), saving 99%+ bandwidth & storage.
 */

export interface CompressionResult {
  file: File;
  blob: Blob;
  previewUrl: string;
  originalSize: number;
  compressedSize: number;
  reductionPercentage: number;
  width: number;
  height: number;
}

export interface CropRegion {
  x: number;
  y: number;
  size: number;
}

export interface CompressionOptions {
  maxDimension?: number;
  quality?: number; // 0.1 to 1.0
  mimeType?: "image/webp" | "image/jpeg";
  crop?: CropRegion;
}

/**
 * Checks if a given file is a supported image.
 */
export function isSupportedImageFile(file: File): boolean {
  if (!file) return false;
  const validTypes = [
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
    "image/avif",
    "image/heic",
    "image/bmp",
  ];
  return (
    validTypes.includes(file.type.toLowerCase()) ||
    /\.(jpe?g|png|webp|avif|heic|bmp)$/i.test(file.name)
  );
}

/**
 * Format bytes into human-readable string (e.g. 34.2 KB)
 */
export function formatBytes(bytes: number, decimals = 1): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}

/**
 * Compresses and square-crops a photo in-browser using HTML5 Canvas.
 */
export async function compressAvatarImage(
  file: File,
  options: CompressionOptions = {}
): Promise<CompressionResult> {
  const { maxDimension = 384, quality = 0.82, mimeType = "image/webp" } = options;

  if (!isSupportedImageFile(file)) {
    throw new Error("Unsupported image format. Please select a JPG, PNG, or WebP photo.");
  }

  // Load image into HTMLImageElement
  const objectUrl = URL.createObjectURL(file);

  return new Promise((resolve, reject) => {
    const img = new Image();

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);

      try {
        const { naturalWidth: width, naturalHeight: height } = img;
        if (!width || !height) {
          throw new Error("Could not read image dimensions.");
        }

        // Use custom crop region if provided, otherwise center square-crop
        let sx: number;
        let sy: number;
        let cropSide: number;

        if (options.crop && options.crop.size > 0) {
          cropSide = Math.min(options.crop.size, width, height);
          sx = Math.max(0, Math.min(width - cropSide, options.crop.x));
          sy = Math.max(0, Math.min(height - cropSide, options.crop.y));
        } else {
          cropSide = Math.min(width, height);
          sx = (width - cropSide) / 2;
          sy = (height - cropSide) / 2;
        }

        // Target canvas size (maxDimension or cropSide, whichever is smaller)
        const targetSize = Math.min(cropSide, maxDimension);

        const canvas = document.createElement("canvas");
        canvas.width = targetSize;
        canvas.height = targetSize;

        const ctx = canvas.getContext("2d", { alpha: false });
        if (!ctx) {
          throw new Error("Canvas context is not available in this browser.");
        }

        // High quality image scaling
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";

        // White background fallback for transparent PNGs
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, targetSize, targetSize);

        // Draw cropped & scaled square
        ctx.drawImage(img, sx, sy, cropSide, cropSide, 0, 0, targetSize, targetSize);

        // Determine output MIME type
        const outputMime = mimeType === "image/webp" ? "image/webp" : "image/jpeg";

        canvas.toBlob(
          (blob) => {
            if (!blob) {
              // Fallback to jpeg if webp export failed in this browser
              canvas.toBlob(
                (fallbackBlob) => {
                  if (!fallbackBlob) {
                    reject(new Error("Image compression failed. Please try another image."));
                    return;
                  }
                  finalize(fallbackBlob, "image/jpeg", ".jpg");
                },
                "image/jpeg",
                quality
              );
              return;
            }
            finalize(blob, outputMime, outputMime === "image/webp" ? ".webp" : ".jpg");
          },
          outputMime,
          quality
        );

        function finalize(blob: Blob, type: string, ext: string) {
          const originalSize = file.size;
          const compressedSize = blob.size;
          const reduction = Math.max(
            0,
            Math.round(((originalSize - compressedSize) / originalSize) * 100)
          );

          const baseName = file.name.replace(/\.[^/.]+$/, "");
          const compressedFile = new File([blob], `${baseName}${ext}`, {
            type,
            lastModified: Date.now(),
          });

          const previewUrl = URL.createObjectURL(blob);

          resolve({
            file: compressedFile,
            blob,
            previewUrl,
            originalSize,
            compressedSize,
            reductionPercentage: reduction,
            width: targetSize,
            height: targetSize,
          });
        }
      } catch (err) {
        reject(err);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Failed to load image file. The file may be corrupted or unreadable."));
    };

    img.src = objectUrl;
  });
}

/**
 * Compresses and center-crops a project cover image to a 16:10 WebP thumbnail.
 */
export async function compressProjectThumbnail(
  file: File,
  options: { maxWidth?: number; quality?: number } = {}
): Promise<CompressionResult> {
  const { maxWidth = 1280, quality = 0.84 } = options;

  if (!isSupportedImageFile(file)) {
    throw new Error("Unsupported image format. Please select a JPG, PNG, or WebP image.");
  }

  const objectUrl = URL.createObjectURL(file);

  return new Promise((resolve, reject) => {
    const img = new Image();

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);

      try {
        const { naturalWidth: width, naturalHeight: height } = img;
        if (!width || !height) {
          throw new Error("Could not read image dimensions.");
        }

        const targetAspect = 16 / 10;
        const sourceAspect = width / height;

        let sx = 0;
        let sy = 0;
        let sWidth = width;
        let sHeight = height;

        if (sourceAspect > targetAspect) {
          sWidth = Math.round(height * targetAspect);
          sx = Math.round((width - sWidth) / 2);
        } else if (sourceAspect < targetAspect) {
          sHeight = Math.round(width / targetAspect);
          sy = Math.round((height - sHeight) / 2);
        }

        const targetWidth = Math.min(sWidth, maxWidth);
        const targetHeight = Math.round(targetWidth / targetAspect);

        const canvas = document.createElement("canvas");
        canvas.width = targetWidth;
        canvas.height = targetHeight;

        const ctx = canvas.getContext("2d", { alpha: false });
        if (!ctx) {
          throw new Error("Canvas context is not available in this browser.");
        }

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, targetWidth, targetHeight);
        ctx.drawImage(img, sx, sy, sWidth, sHeight, 0, 0, targetWidth, targetHeight);

        const finalize = (blob: Blob, type: string, ext: string) => {
          const originalSize = file.size;
          const compressedSize = blob.size;
          const reduction = Math.max(
            0,
            Math.round(((originalSize - compressedSize) / originalSize) * 100)
          );
          const baseName = file.name.replace(/\.[^/.]+$/, "");
          const compressedFile = new File([blob], `${baseName}${ext}`, {
            type,
            lastModified: Date.now(),
          });
          const previewUrl = URL.createObjectURL(blob);

          resolve({
            file: compressedFile,
            blob,
            previewUrl,
            originalSize,
            compressedSize,
            reductionPercentage: reduction,
            width: targetWidth,
            height: targetHeight,
          });
        };

        canvas.toBlob(
          (blob) => {
            if (!blob) {
              canvas.toBlob(
                (fallbackBlob) => {
                  if (!fallbackBlob) {
                    reject(new Error("Image compression failed. Please try another image."));
                    return;
                  }
                  finalize(fallbackBlob, "image/jpeg", ".jpg");
                },
                "image/jpeg",
                quality
              );
              return;
            }
            finalize(blob, "image/webp", ".webp");
          },
          "image/webp",
          quality
        );
      } catch (err) {
        reject(err);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Failed to load image file. The file may be corrupted or unreadable."));
    };

    img.src = objectUrl;
  });
}
