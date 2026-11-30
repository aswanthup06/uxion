import { NextResponse } from "next/server";
import { randomUUID } from "crypto";

/**
 * Logs full internal error details on the server with a unique reference ID,
 * and returns a safe, user-friendly 500 JSON response without leaking DB or internal details.
 */
export function serverErrorResponse(
  context: string,
  err: unknown,
  userMessage: string = "Something went wrong on our end. Please try again."
) {
  const ref = randomUUID().slice(0, 8);
  console.error(`[API Error][Ref: ${ref}] ${context}:`, err);
  return NextResponse.json(
    {
      error: `${userMessage} (Ref: ${ref})`,
      errorRef: ref,
    },
    { status: 500 }
  );
}
