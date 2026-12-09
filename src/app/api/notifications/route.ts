import { NextRequest, NextResponse } from "next/server";
import { getServiceSupabase } from "@/lib/supabase/server";
import { serverErrorResponse } from "@/lib/api/error-response";
import {
  getAuthenticatedApiUser,
  getNameInitials,
  isMissingDbObjectError,
  type LiveNotificationItem,
} from "@/lib/supabase/candidate-requests";

export const dynamic = "force-dynamic";

/**
 * GET /api/notifications
 * Returns authenticated user's unified notifications feed and unread count.
 */
export async function GET(req: NextRequest) {
  try {
    const user = await getAuthenticatedApiUser(req);
    if (!user) {
      return NextResponse.json(
        { error: "Unauthorized. Please sign in to view notifications." },
        { status: 401 }
      );
    }

    const serviceSupabase = getServiceSupabase();
    const { data: rows, error } = await serviceSupabase
      .from("notifications")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) {
      if (isMissingDbObjectError(error)) {
        return NextResponse.json(
          {
            notifications: [],
            unreadCount: 0,
            migrationPending: true,
          },
          { status: 200 }
        );
      }
      return serverErrorResponse(
        "GET /api/notifications",
        error,
        "Unable to load notifications."
      );
    }

    const notificationRows = (rows || []) as Array<{
      id: string;
      user_id: string;
      actor_id: string | null;
      request_id: string | null;
      category: LiveNotificationItem["category"];
      type: LiveNotificationItem["type"];
      title: string;
      message: string;
      metadata: Record<string, unknown> | null;
      is_read: boolean;
      created_at: string;
    }>;

    // Fetch live request statuses for any linked request_id
    const requestIds = Array.from(
      new Set(
        notificationRows
          .map((r) => r.request_id)
          .filter((id): id is string => Boolean(id))
      )
    );

    const requestStatusMap = new Map<
      string,
      "pending" | "approved" | "declined"
    >();

    if (requestIds.length > 0) {
      const { data: reqRows } = await serviceSupabase
        .from("candidate_access_requests")
        .select("id, status")
        .in("id", requestIds);

      for (const reqRow of (reqRows || []) as Array<{
        id: string;
        status: string;
      }>) {
        if (
          reqRow.status === "pending" ||
          reqRow.status === "approved" ||
          reqRow.status === "declined"
        ) {
          requestStatusMap.set(reqRow.id, reqRow.status);
        }
      }
    }

    const notifications: LiveNotificationItem[] = notificationRows.map(
      (row) => {
        const meta = (row.metadata || {}) as Record<string, unknown>;
        const actorRaw = (meta.actor || {}) as Record<string, unknown>;
        const actorName =
          (typeof actorRaw.name === "string" && actorRaw.name) ||
          "Zenoway Member";

        const requestStatus = row.request_id
          ? requestStatusMap.get(row.request_id) ?? null
          : null;

        const isInboundRequest =
          row.category === "opportunity" &&
          (row.type === "basic_request" || row.type === "contact_request") &&
          Boolean(row.request_id);

        const actionRequired =
          isInboundRequest && requestStatus === "pending";

        const sharedRaw =
          meta.sharedDetails && typeof meta.sharedDetails === "object"
            ? (meta.sharedDetails as Record<string, unknown>)
            : null;

        return {
          id: row.id,
          category: row.category,
          type: row.type,
          requestId: row.request_id,
          title: row.title,
          message: row.message,
          read: Boolean(row.is_read),
          createdAt: row.created_at,
          requestStatus,
          actionRequired,
          note: typeof meta.note === "string" ? meta.note : null,
          actor: {
            id:
              (typeof actorRaw.id === "string" ? actorRaw.id : null) ||
              row.actor_id,
            name: actorName,
            avatarUrl:
              typeof actorRaw.avatarUrl === "string"
                ? actorRaw.avatarUrl
                : null,
            initials:
              typeof actorRaw.initials === "string"
                ? actorRaw.initials
                : getNameInitials(actorName),
            headline:
              typeof actorRaw.headline === "string"
                ? actorRaw.headline
                : "Zenoway Member",
            company:
              typeof actorRaw.company === "string"
                ? actorRaw.company
                : "Zenoway Network",
            location:
              typeof actorRaw.location === "string"
                ? actorRaw.location
                : "India",
            profilePath:
              typeof actorRaw.profilePath === "string"
                ? actorRaw.profilePath
                : null,
          },
          sharedDetails: sharedRaw
            ? {
                candidateId:
                  typeof sharedRaw.candidateId === "string"
                    ? sharedRaw.candidateId
                    : null,
                expectedSalary:
                  typeof sharedRaw.expectedSalary === "string"
                    ? sharedRaw.expectedSalary
                    : null,
                noticePeriod:
                  typeof sharedRaw.noticePeriod === "string"
                    ? sharedRaw.noticePeriod
                    : null,
                email:
                  typeof sharedRaw.email === "string" ? sharedRaw.email : null,
                phone:
                  typeof sharedRaw.phone === "string" ? sharedRaw.phone : null,
                hasResume: Boolean(sharedRaw.hasResume),
                resumeName:
                  typeof sharedRaw.resumeName === "string"
                    ? sharedRaw.resumeName
                    : null,
              }
            : null,
        };
      }
    );

    const unreadCount = notifications.filter((n) => !n.read).length;

    return NextResponse.json(
      {
        notifications,
        unreadCount,
      },
      { status: 200 }
    );
  } catch (err) {
    return serverErrorResponse(
      "GET /api/notifications",
      err,
      "Failed to fetch notifications."
    );
  }
}

/**
 * PATCH /api/notifications
 * Marks one notification (`{ id }`) or all notifications (`{ markAllRead: true }`) as read.
 */
export async function PATCH(req: NextRequest) {
  try {
    const user = await getAuthenticatedApiUser(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    const serviceSupabase = getServiceSupabase();

    if (body?.markAllRead === true) {
      const { error } = await serviceSupabase
        .from("notifications")
        .update({ is_read: true })
        .eq("user_id", user.id)
        .eq("is_read", false);

      if (error && !isMissingDbObjectError(error)) {
        return serverErrorResponse(
          "PATCH /api/notifications markAllRead",
          error,
          "Unable to mark notifications as read."
        );
      }

      return NextResponse.json({ success: true }, { status: 200 });
    }

    const notifId = typeof body?.id === "string" ? body.id.trim() : "";
    if (!notifId) {
      return NextResponse.json(
        { error: "Expected { markAllRead: true } or { id: string }." },
        { status: 400 }
      );
    }

    const { error } = await serviceSupabase
      .from("notifications")
      .update({ is_read: true })
      .eq("id", notifId)
      .eq("user_id", user.id);

    if (error && !isMissingDbObjectError(error)) {
      return serverErrorResponse(
        "PATCH /api/notifications single",
        error,
        "Unable to update notification."
      );
    }

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (err) {
    return serverErrorResponse(
      "PATCH /api/notifications",
      err,
      "Failed to update notifications."
    );
  }
}
