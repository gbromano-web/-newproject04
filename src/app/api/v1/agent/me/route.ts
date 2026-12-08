import { appViewer, json } from "@/lib/server/app-auth";

/** GET (Bearer) → who is signed in and which "Viewing as" scopes they have. */
export async function GET(req: Request) {
  const a = await appViewer(req);
  if ("response" in a) return a.response;
  const { session, viewer } = a;
  return json({
    email: session.email,
    name: viewer.name,
    agent: session.agent ? { id: session.agent.id, verified: session.agent.verification === "VERIFIED", license: session.agent.licenseNumber, agency: session.agent.agency } : null,
    scopes: viewer.scopes,
  });
}
