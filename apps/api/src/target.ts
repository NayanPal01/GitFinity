// Pin the development branch independently of the connection files that Neon rewrites.
// Review both IDs when replacing an expired branch.
export const target = {
  branch: "br-nameless-band-brms7t37",
  endpoint: "ep-noisy-sun-br9eqicu",
  role: "gitfinity_api",
} as const;

export function databaseUrl(value: string | undefined, branch: string | undefined, pooled: boolean) {
  const invalid = new Error("Expected the pinned Neon development database. Check the branch and role.");
  if (!value || branch !== target.branch) throw invalid;
  let url: URL;
  try { url = new URL(value); } catch { throw invalid; }
  const endpoint = target.endpoint + (pooled ? "-pooler" : "");
  if (!["postgres:", "postgresql:"].includes(url.protocol)
    || url.hostname.split(".")[0] !== endpoint || !url.hostname.endsWith(".neon.tech")
    || !url.username || !url.password || (pooled && url.username !== target.role)
    || !/^\/[a-zA-Z0-9_-]+$/.test(url.pathname) || url.port || url.hash
    || !["require", "verify-full"].includes(url.searchParams.get("sslmode") ?? "")
    || [...url.searchParams.keys()].some(k => !["sslmode", "channel_binding"].includes(k))) {
    throw invalid;
  }
  url.search = "?sslmode=verify-full";
  return url.href;
}
