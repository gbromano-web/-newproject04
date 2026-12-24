"use client";

import { useActionState, useState } from "react";
import { Message } from "@/app/agent/forms";
import { disconnectCrm, syncNow } from "./actions";

const MAIN = "rounded-full bg-sea-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sea-800 disabled:opacity-60";
const QUIET = "rounded-full px-5 py-2.5 text-sm font-semibold text-sea-900 ring-1 ring-line hover:bg-mist disabled:opacity-60";

export function CrmForms({ connected, broken }: { connected: boolean; /** The key no longer works, or the plan does not */ broken: boolean }) {
  const [syncing, sync, syncPending] = useActionState(syncNow, {});
  const [leaving, leave, leavePending] = useActionState(disconnectCrm, {});
  const [sure, setSure] = useState(false);
  // A plain link: this address answers with a redirect, which <Link> would try to load in advance
  const start = <a href="/dashboard/crm/start" className={`inline-block ${MAIN}`}>{connected ? "Connect again" : "Connect the CRM"}</a>;

  if (!connected) {
    return (
      <div className="space-y-4">
        <Message state={leaving} />
        {start}
      </div>
    );
  }
  return (
    <div className="space-y-4">
      <Message state={syncing} />
      <div className="flex flex-wrap gap-2">
        {broken && start}
        <form action={sync}>
          <button disabled={syncPending} className={broken ? QUIET : MAIN}>{syncPending ? "Updating…" : "Update now"}</button>
        </form>
        {!sure && <button type="button" onClick={() => setSure(true)} className={QUIET}>Disconnect</button>}
      </div>
      {sure && (
        <form action={leave} className="rounded-2xl bg-mist p-4 text-sm text-ink">
          <p>Changes in the CRM will no longer reach the site, and new inquiries will only appear here. Your listings stay on the site.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button disabled={leavePending} className={MAIN}>Disconnect the CRM</button>
            <button type="button" onClick={() => setSure(false)} className={QUIET}>Keep it connected</button>
          </div>
        </form>
      )}
    </div>
  );
}
