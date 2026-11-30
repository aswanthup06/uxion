import { describe, it, expect, vi } from "vitest";
import { serverErrorResponse } from "../error-response";

describe("serverErrorResponse", () => {
  it("logs internal error with Ref ID and returns sanitized 500 JSON", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const res = serverErrorResponse(
      "POST /api/jobs",
      new Error("Could not find the 'user_id' column of 'jobs' in the schema cache"),
      "We couldn't submit your job right now. Please try again."
    );

    expect(res.status).toBe(500);
    const body = await res.json();

    expect(body.errorRef).toMatch(/^[0-9a-f]{8}$/);
    expect(body.error).toBe(
      `We couldn't submit your job right now. Please try again. (Ref: ${body.errorRef})`
    );
    expect(body.error).not.toContain("user_id");
    expect(body.error).not.toContain("schema cache");

    expect(errorSpy).toHaveBeenCalledTimes(1);
    expect(errorSpy.mock.calls[0][0]).toContain(`[API Error][Ref: ${body.errorRef}] POST /api/jobs:`);
    errorSpy.mockRestore();
  });
});
