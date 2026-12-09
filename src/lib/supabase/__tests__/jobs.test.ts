import { describe, it, expect, vi, beforeEach } from "vitest";
import { createJob, isJobExpired } from "../jobs";
import { getServiceSupabase } from "../server";

vi.mock("../server", () => ({
  getServerSupabase: vi.fn(),
  getServiceSupabase: vi.fn(),
  isSupabaseConfigured: vi.fn().mockReturnValue(true),
}));

vi.mock("next/cache", () => ({
  unstable_cache: vi.fn((fn: unknown) => fn),
}));

describe("createJob", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("strips missing schema-cache columns such as user_id and retries insert", async () => {
    const insertedPayloads: Record<string, unknown>[] = [];

    const mockSelectIds = vi.fn().mockResolvedValue({
      data: [{ id: "JOB1005" }],
      error: null,
    });

    const mockSingle = vi.fn().mockImplementation(() => {
      const lastPayload = insertedPayloads[insertedPayloads.length - 1];
      if ("user_id" in lastPayload) {
        return Promise.resolve({
          data: null,
          error: {
            message: "Could not find the 'user_id' column of 'jobs' in the schema cache",
          },
        });
      }
      return Promise.resolve({
        data: {
          id: lastPayload.id,
          title: lastPayload.title,
          company: lastPayload.company,
          location: lastPayload.location,
          description: lastPayload.description,
          mail: lastPayload.mail,
          experience: lastPayload.experience,
          posted_date: lastPayload.posted_date,
          salary: lastPayload.salary,
          company_link: "",
          apply: "",
          views: 0,
          work_mode: "Onsite",
          employment_type: "FULL_TIME",
          status: "draft",
          is_test_data: false,
          created_at: lastPayload.posted_date,
          updated_at: lastPayload.posted_date,
        },
        error: null,
      });
    });

    const mockInsert = vi.fn().mockImplementation((payload: Record<string, unknown>) => {
      insertedPayloads.push(payload);
      return {
        select: vi.fn().mockReturnValue({
          single: mockSingle,
        }),
      };
    });

    const mockFrom = vi.fn().mockReturnValue({
      select: mockSelectIds,
      insert: mockInsert,
    });

    vi.mocked(getServiceSupabase).mockReturnValue({ from: mockFrom } as never);

    const created = await createJob({
      title: "Frontend Engineer",
      company: "Acme",
      location: "Bengaluru, Karnataka",
      description: "Build great UIs",
      mail: "jobs@acme.com",
      status: "draft",
      requiresReview: true,
      userId: "user-123",
    });

    expect(insertedPayloads).toHaveLength(2);
    expect(insertedPayloads[0]).toHaveProperty("user_id", "user-123");
    expect(insertedPayloads[1]).not.toHaveProperty("user_id");
    expect(insertedPayloads[1]).toHaveProperty("requires_review", true);
    expect(created.id).toBe("JOB1006");
    expect(created.title).toBe("Frontend Engineer");
  });
});

describe("isJobExpired", () => {
  it("detects past validThrough dates and treats missing/future/invalid dates as active", () => {
    const now = Date.parse("2026-12-09T12:00:00.000Z");
    expect(isJobExpired({ validThrough: "2026-12-08T00:00:00.000Z" }, now)).toBe(true);
    expect(isJobExpired({ validThrough: "2026-12-10T00:00:00.000Z" }, now)).toBe(false);
    expect(isJobExpired({ validThrough: undefined }, now)).toBe(false);
    expect(isJobExpired({ validThrough: "not-a-date" }, now)).toBe(false);
  });
});
