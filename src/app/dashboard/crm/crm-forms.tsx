"use client";

import { useActionState, useState } from "react";
import { Message } from "@/app/agent/forms";
import { connectCrm, disconnectCrm, syncNow } from "./actions";

const MAIN = "rounded-full bg-sea-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sea-800 disabled:opacity-60";
const QUIET = "rounded-full px-5 py-2.5 text-sm font-semibold text-sea-900 ring-1 ring-line hover:bg-mist disabled:opacity-60";

export function CrmForms({ connected }: { connected: boolean }) {
  const [connecting, connect, connectPending] = useActionState(connectCrm, {});
  const [syncing, sync, syncPending] = useActionState(syncNow, {});
  const [leaving, leave, leavePending] = useActionState(disconnectCrm, {});
  const [sure, setSure] = useState(false);

  if (!connected) {
    return (
      <form action={connect} className="space-y-4">
        <Message state={connecting.error ? connecting : leaving} />
        <div>
          <label htmlFor="crm-key" className="block text-sm font-semibold text-ink">Key from the CRM</label>
          <input
            id="crm-key" name="key" type="password" required autoComplete="off" spellCheck={false}
            className="mt-1.5 w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink"
          />
        </div>
        <button disabled={connectPending} className={MAIN}>{connectPending ? "Connecting…" : "Connect"}</button>
      </form>
    );
  }
  return (
    <div className="space-y-4">
      <Message state={syncing.ok || syncing.error ? syncing : connecting} />
      <div className="flex flex-wrap gap-2">
        <form action={sync}>
          <button disabled={syncPending} className={MAIN}>{syncPending ? "Updating…" : "Update now"}</button>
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
