/** Published content cached under one credential/database pair must not be reused by another. */
export async function notionCacheScope(token: string, databaseId: string): Promise<string> {
  const bytes = new TextEncoder().encode(JSON.stringify([token, databaseId]));
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  return [...digest].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

/** On transient failure, cache only the denied/unavailable result, never the old publication. */
export const NOTION_FAILURE_RETRY_MS = 30_000;
