import "server-only";
import { checkBotId } from "botid/server";
import { log } from "./request";

/**
 * Vercel BotID: an invisible check that tells real browsers from bots and AI
 * agents driving a browser (src/instrumentation-client.ts lists the protected
 * requests). Runs only on Vercel; elsewhere (local, tests) it is skipped.
 *
 * BOTID_MODE (Vercel env):
 *   "log"     (default) record verdicts as bot.checked / bot.detected, block nothing
 *   "enforce" refuse requests BotID classifies as bots
 * Start with "log", check the logs show people passing as human, then enforce.
 * A BotID outage never blocks anyone (fails open, logged as bot.check_failed).
 */
export const BOT_BLOCKED = "We couldn't verify your browser. Refresh the page and try again; if it keeps happening, email us.";

export async function blockedAsBot(where: string): Promise<boolean> {
  if (process.env.VERCEL !== "1") return false;
  const enforce = process.env.BOTID_MODE === "enforce";
  try {
    const v = await checkBotId();
    if (v.isBot) log("warn", "bot.detected", { where, enforced: enforce, verifiedBot: v.isVerifiedBot ?? false });
    else log("info", "bot.checked", { where });
    return enforce && v.isBot;
  } catch (e) {
    log("error", "bot.check_failed", { where, error: e instanceof Error ? e.name : "unknown" });
    return false;
  }
}
