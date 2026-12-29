import { normalizeStatus, type Post } from "@/lib/posts";

export function canPrepareReel(post: Pick<Post, "type" | "status" | "is_blocked">): boolean {
  return post.type === "Reels" && !post.is_blocked &&
    ["finalizado", "programado"].includes(normalizeStatus(post.status));
}

// Approval must bind the exact immutable video and caption, not just a workflow status.
export function canPublishApprovedReel(
  post: Pick<Post, "type" | "status" | "is_blocked">,
  approved: { videoVersion: string; caption: string } | null,
  current: { videoVersion: string; caption: string },
): boolean {
  return canPrepareReel(post) && !!approved && !!current.videoVersion &&
    approved.videoVersion === current.videoVersion && approved.caption === current.caption;
}
