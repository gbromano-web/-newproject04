import { StyleSheet, Text } from "react-native";
import type { LeadCard } from "@/lib/agent-api";
import type { Theme } from "@/lib/theme";

/** Same labels as the website's Leads CRM (src/lib/crm.ts). */
export const CHANNEL: Record<string, string> = { INQUIRY: "Inquiry form", SAMPLE_COMPUTATION: "Computation request", VIBER: "Viber", WHATSAPP: "WhatsApp", CALL: "Call", CALLBACK: "Callback", SMS: "SMS" };
export const STAGE_LABEL: Record<string, string> = { NEW: "New", CONTACTED: "Contacted", MEETING: "Viewing", OFFER: "Offer", WON: "Won", LOST: "Lost", SPAM: "Spam" };

export function DeadlineBadge({ t, d }: { t: Theme; d: LeadCard["deadline"] }) {
  if (d.kind === "late") return <Text style={[s.badge, { color: "#fff", backgroundColor: t.danger }]}>Late — reply now</Text>;
  if (d.kind === "due") return <Text style={[s.badge, { color: t.text, backgroundColor: t.accentSoft }]}>{d.hoursLeft} h left</Text>;
  if (d.kind === "replied") return <Text style={{ color: t.soft, fontSize: 12 }}>Replied</Text>;
  return null;
}

const s = StyleSheet.create({
  badge: { fontSize: 12, fontWeight: "700", borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2, overflow: "hidden" },
});
