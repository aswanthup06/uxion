/**
 * src/lib/safety/image-moderation.ts
 * Automated AI Content Safety & Moderation for Candidate Profile Photos.
 *
 * Scans candidate avatar images for explicit adult content, nudity, graphic violence,
 * and offensive material before saving to cloud storage.
 */

import { GoogleGenAI } from "@google/genai";

export interface ModerationResult {
  isSafe: boolean;
  reason?: string | null;
  category: "safe" | "adult" | "violence" | "hate" | "other";
  confidence?: number;
}

/**
 * Initializes GoogleGenAI client if GEMINI_API_KEY is available.
 */
function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  try {
    return new GoogleGenAI({ apiKey });
  } catch (err) {
    console.warn("Failed to initialize GoogleGenAI client for moderation:", err);
    return null;
  }
}

/**
 * Moderates an image buffer using Gemini Vision AI.
 * Returns { isSafe: true } if safe, or { isSafe: false, reason } if flagged.
 */
export async function moderateAvatarImage(
  imageBuffer: Buffer,
  mimeType = "image/webp"
): Promise<ModerationResult> {
  const ai = getAiClient();

  // Fail closed in production if GEMINI_API_KEY is missing; allow in local dev/test
  if (!ai) {
    if (process.env.NODE_ENV === "production") {
      console.error("[Safety Moderation] GEMINI_API_KEY is not configured in production.");
      return {
        isSafe: false,
        category: "other",
        reason: "Image safety verification is temporarily unavailable. Please try again shortly.",
      };
    }
    console.warn(
      "[Safety Moderation] GEMINI_API_KEY is not configured. Automated AI image check was skipped in non-production."
    );
    return {
      isSafe: true,
      category: "safe",
      reason: null,
    };
  }

  const base64Data = imageBuffer.toString("base64");

  const prompt = `You are an automated Trust & Safety moderation classifier for a professional job network (similar to LinkedIn).
Analyze the provided profile picture strictly for platform safety and professional acceptability.

Check specifically for:
1. Adult / Sexual: Nudity, pornography, exposed intimate body parts, sexually explicit poses, or overt adult content.
2. Violence / Graphic: Blood, gore, weapons pointed at the viewer, dead bodies, or graphic harm.
3. Hate / Harassment: Hate symbols (e.g. swastikas), terrorist logos, offensive slurs, or harassment imagery.

Return ONLY a valid JSON object matching this schema:
{
  "isSafe": boolean (true if suitable for a professional platform, false if containing explicit adult, violent, or hate content),
  "category": "safe" | "adult" | "violence" | "hate" | "other",
  "reason": string or null (brief, polite explanation if not safe, e.g. "Image contains sexually explicit content or nudity")
}`;

  // Use current fast multimodal models with vision support
  const models = ["gemini-3.5-flash-lite", "gemini-4-hydrogen"];

  for (const model of models) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: [
          {
            inlineData: {
              mimeType,
              data: base64Data,
            },
          },
          {
            text: prompt,
          },
        ],
        config: {
          responseMimeType: "application/json",
          httpOptions: { timeout: 12000 },
        },
      });

      const responseText = (response.text ?? "").trim();
      if (!responseText) continue;

      const parsed = JSON.parse(responseText);

      if (typeof parsed.isSafe === "boolean") {
        return {
          isSafe: parsed.isSafe,
          category: parsed.category || (parsed.isSafe ? "safe" : "adult"),
          reason: parsed.isSafe
            ? null
            : parsed.reason || "This image does not meet our professional photo guidelines.",
        };
      }
    } catch (err: unknown) {
      console.warn(
        `AI moderation check with ${model} failed, trying fallback:`,
        err instanceof Error ? err.message : err
      );
    }
  }

  // Fail closed in production if all AI moderation attempts fail or time out
  if (process.env.NODE_ENV === "production") {
    console.error("[Safety Moderation] AI check timed out or failed in production; failing closed.");
    return {
      isSafe: false,
      category: "other",
      reason: "Unable to verify image safety right now. Please try again in a moment.",
    };
  }

  console.warn("[Safety Moderation] AI check timed out or failed; failing open in non-production.");
  return {
    isSafe: true,
    category: "safe",
    reason: null,
  };
}
