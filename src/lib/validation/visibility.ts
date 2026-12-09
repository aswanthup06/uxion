export type ProfileVisibilityMode = "public" | "unlisted" | "private";

export function resolveProfileVisibility(
  rawVisibility: unknown,
  rawIsPublic: unknown
): ProfileVisibilityMode {
  if (
    rawVisibility === "public" ||
    rawVisibility === "unlisted" ||
    rawVisibility === "private"
  ) {
    return rawVisibility;
  }
  return rawIsPublic === false ? "unlisted" : "public";
}
