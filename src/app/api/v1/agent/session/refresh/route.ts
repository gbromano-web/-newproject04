import { json, refreshTokens, refuse } from "@/lib/server/app-auth";
import { ipHash, rateLimit } from "@/lib/server/request";

/** POST { refreshToken } → new tokens (the old refresh token stops working). */
export async function POST(req: Request) {
  const r = await rateLimit(`api:refresh:${ipHash(req)}`, 60, 60_000);
  if (!r.ok) return refuse(429, "Too many requests. Please wait a minute.");
  const body = (await req.json().catch(() => null)) as { refreshToken?: unknown } | null;
  const tokens = await refreshTokens(body?.refreshToken);
  return tokens ? json(tokens) : refuse(401, "Please sign in again.");
}
