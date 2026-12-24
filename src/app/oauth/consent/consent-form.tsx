"use client";

import { useActionState } from "react";
import { Message, button } from "@/app/agent/forms";
import { decide } from "./actions";

export function ConsentForm({ id, app }: { id: string; app: string }) {
  const [state, action, pending] = useActionState(decide, {});
  return (
    <form action={action} className="mt-6 space-y-3">
      <input type="hidden" name="id" value={id} />
      <Message state={state} />
      <button name="answer" value="allow" disabled={pending} className={button}>Continue to {app}</button>
      <button name="answer" value="deny" disabled={pending} className="w-full rounded-full px-5 py-3 text-sm font-semibold text-sea-900 ring-1 ring-line hover:bg-mist disabled:opacity-60">Cancel</button>
    </form>
  );
}
