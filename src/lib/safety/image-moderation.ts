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

  // If no Gemini API key is configured, log warning and allow in local development
  if (!ai) {
    console.warn(
      "[Safety Moderation] GEMINI_API_KEY is not configured. Automated AI image check was skipped. Set GEMINI_API_KEY in your environment to enforce AI moderation."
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

  // Try modern flash models with vision support
  const models = ["gemini-2.5-flash", "gemini-2.0-flash", "gemini-1.5-flash"];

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
          httpOptions: { timeout: 8000 },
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

  // If AI check encounters network or API failure, default to safe with a warning so users aren't stranded
  console.warn("[Safety Moderation] AI check timed out or failed; failing open for candidate.");
  return {
    isSafe: true,
    category: "safe",
    reason: null,
  };
}
