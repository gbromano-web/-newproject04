import { initBotId } from "botid/client/core";

/**
 * Vercel BotID on the requests worth automating: sign-in, sign-up, password
 * reset, inquiries, revealing an agent's number, and checkout. Server checks
 * are in src/lib/server/bot-check.ts. Only on Vercel deployments (BotID's
 * scripts are served by Vercel); skipped locally and in the tests.
 */
if (process.env.NEXT_PUBLIC_VERCEL_ENV) {
  initBotId({
    protect: [
      { path: "/agent/sign-in", method: "POST" },
      { path: "/agent/sign-up", method: "POST" },
      { path: "/agent/forgot-password", method: "POST" },
      { path: "/api/ph/leads", method: "POST" },
      { path: "/api/ph/leads/call", method: "POST" },
      { path: "/dashboard/billing", method: "POST" },
    ],
  });
}
