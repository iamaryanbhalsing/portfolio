export interface GitHubActivity {
  repo: string;
  at: string;
  message?: string;
}

interface GitHubEvent {
  type?: string;
  created_at?: string;
  repo?: { name?: string };
  payload?: { commits?: Array<{ message?: string }> };
}

const API = "https://api.github.com";

/**
 * Fetch the most recent public push (or fallback event) for a user.
 * Returns null when the API is rate-limited or unreachable so callers can
 * show a friendly fallback instead of an error.
 */
export async function fetchLatestActivity(
  username: string
): Promise<GitHubActivity | null> {
  try {
    const response = await fetch(
      `${API}/users/${encodeURIComponent(username)}/events/public?per_page=30`,
      { headers: { Accept: "application/vnd.github+json" }, cache: "no-store" }
    );

    if (!response.ok) return null;

    const events = (await response.json()) as GitHubEvent[];
    if (!Array.isArray(events) || events.length === 0) return null;

    const source = events.find((event) => event.type === "PushEvent") ?? events[0];
    if (!source?.created_at) return null;

    return {
      repo: source.repo?.name?.split("/").pop() ?? "portfolio",
      at: source.created_at,
      message: source.payload?.commits?.[0]?.message?.split("\n")[0],
    };
  } catch {
    return null;
  }
}

/** Human-friendly relative time, e.g. "3h ago". */
export function formatRelativeTime(iso: string): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "recently";

  const minutes = Math.floor((Date.now() - then) / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;

  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;

  return `${Math.floor(months / 12)}y ago`;
}
