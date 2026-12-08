import * as Haptics from "expo-haptics";
import { Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { CHANNEL, DeadlineBadge, STAGE_LABEL } from "@/components/lead-bits";
import { act, lead as getLead, type Lead } from "@/lib/agent-api";
import { useTheme, type Theme } from "@/lib/theme";

const when = (iso: string) => new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
const digits = (p: string) => p.replace(/[^\d]/g, "");

export default function LeadScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = useTheme();
  const [l, setL] = useState<Lead | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  useEffect(() => {
    getLead(id).then(setL, (e) => setError(e instanceof Error ? e.message : "Couldn't load this lead."));
  }, [id]);

  const run = async (body: Record<string, string>, done?: string) => {
    setBusy(true);
    try {
      setL(await act(id, body));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      if (done) Alert.alert(done);
      return true;
    } catch (e) {
      Alert.alert("That didn't save", e instanceof Error ? e.message : "Please try again.");
      return false;
    } finally {
      setBusy(false);
    }
  };

  if (error) return <View style={[s.center, { backgroundColor: t.bg }]}><Text style={{ color: t.soft }}>{error}</Text></View>;
  if (!l) return <View style={[s.center, { backgroundColor: t.bg }]}><ActivityIndicator /></View>;

  const reveal = () =>
    Alert.alert("Show contact details?", "This is another agent's lead. Viewing the buyer's details is recorded in its history.", [
      { text: "Cancel", style: "cancel" },
      { text: "Show", onPress: () => run({ action: "reveal" }) },
    ]);

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: t.bg }} behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={90}>
      <Stack.Screen options={{ title: l.name ?? "Lead" }} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 48 }} keyboardShouldPersistTaps="handled">
        <View style={{ gap: 4 }}>
          <Text style={[s.h1, { color: t.text }]} accessibilityRole="header">{l.name ?? `${CHANNEL[l.channel] ?? l.channel} lead`}</Text>
          <Text style={{ color: t.soft }}>{l.listingTitle ?? "Listing removed"}</Text>
          <Text style={{ color: t.soft, fontSize: 13 }}>{l.channelLabel} · received {when(l.createdAt)} · {l.responsible}</Text>
          <View style={{ flexDirection: "row", marginTop: 4 }}><DeadlineBadge t={t} d={l.deadline} /></View>
        </View>

        <Card t={t} title="Buyer">
          {l.contactHidden ? (
            <>
              <Text style={{ color: t.text }}>{[l.email, l.mobile].filter(Boolean).join("  ·  ")}</Text>
              <Button t={t} secondary label="Show contact details" onPress={reveal} disabled={busy} />
            </>
          ) : (
            <View style={{ gap: 8 }}>
              {l.mobile && <Button t={t} label={`Call ${l.mobile}`} onPress={() => Linking.openURL(`tel:${l.mobile}`)} />}
              {l.mobile && <Button t={t} color={t.whatsapp} label="WhatsApp" onPress={() => Linking.openURL(`https://wa.me/${digits(l.mobile!)}`)} />}
              {l.email && <Button t={t} secondary label={`Email ${l.email}`} onPress={() => Linking.openURL(`mailto:${l.email}?subject=${encodeURIComponent(l.listingTitle ?? "Your inquiry")}`)} />}
              {!l.mobile && !l.email && <Text style={{ color: t.soft }}>No contact details (erased on request).</Text>}
            </View>
          )}
          <Text style={{ color: l.permission.ok ? t.soft : t.danger, fontSize: 13, fontWeight: l.permission.ok ? "400" : "700" }}>OK to contact: {l.permission.label}</Text>
          {l.message && <Text style={[s.message, { color: t.text, backgroundColor: t.bg }]}>{l.message}</Text>}
        </Card>

        <Card t={t} title="Stage">
          <View style={s.chips}>
            {l.stages.map((st) => (
              <Pressable key={st.id} disabled={busy || st.id === l.stage} onPress={() => run({ action: "stage", stage: st.id })} accessibilityRole="button" accessibilityState={{ selected: st.id === l.stage }}
                style={[s.chip, { borderColor: st.id === l.stage ? t.brand : t.line, backgroundColor: st.id === l.stage ? t.brand : t.card }]}>
                <Text style={{ fontWeight: "600", color: st.id === l.stage ? t.brandText : t.text }}>{st.label}</Text>
              </Pressable>
            ))}
          </View>
          {!l.firstReplyAt ? (
            <Button t={t} secondary label="I've replied to the buyer" onPress={() => run({ action: "replied" })} disabled={busy} />
          ) : (
            <Text style={{ color: t.soft, fontSize: 13 }}>First reply {when(l.firstReplyAt)}</Text>
          )}
        </Card>

        {l.canAssign && l.assignable.length > 1 && (
          <Card t={t} title="Responsible agent">
            <View style={s.chips}>
              {l.assignable.map((a) => (
                <Pressable key={a.id} disabled={busy || a.id === l.responsibleId} onPress={() => run({ action: "assign", agentId: a.id }, "Lead reassigned.")} accessibilityRole="button"
                  style={[s.chip, { borderColor: a.id === l.responsibleId ? t.brand : t.line, backgroundColor: a.id === l.responsibleId ? t.brand : t.card }]}>
                  <Text style={{ fontWeight: "600", color: a.id === l.responsibleId ? t.brandText : t.text }}>{a.name}</Text>
                </Pressable>
              ))}
            </View>
          </Card>
        )}

        <Card t={t} title="History">
          <View style={{ flexDirection: "row", gap: 8 }}>
            <TextInput value={note} onChangeText={setNote} placeholder="Add a note (call outcome, next step…)" placeholderTextColor={t.soft} maxLength={2000} accessibilityLabel="Add a note"
              style={[s.input, { flex: 1, backgroundColor: t.bg, borderColor: t.line, color: t.text }]} />
            <Pressable disabled={busy || !note.trim()} onPress={async () => { if (await run({ action: "note", text: note })) setNote(""); }} accessibilityRole="button"
              style={[s.add, { backgroundColor: t.brand, opacity: busy || !note.trim() ? 0.5 : 1 }]}>
              <Text style={{ color: t.brandText, fontWeight: "700" }}>Add</Text>
            </Pressable>
          </View>
          {l.history.map((h) => (
            <View key={h.id} style={[s.event, { borderColor: t.line }]}>
              <Text style={{ color: t.text }}>{h.text}</Text>
              <Text style={{ color: t.soft, fontSize: 12 }}>{when(h.at)} · {h.by}</Text>
            </View>
          ))}
          <View style={[s.event, { borderColor: t.line }]}>
            <Text style={{ color: t.text }}>Lead received ({l.channelLabel})</Text>
            <Text style={{ color: t.soft, fontSize: 12 }}>{when(l.createdAt)} · {STAGE_LABEL.NEW}</Text>
          </View>
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Card({ t, title, children }: { t: Theme; title: string; children: React.ReactNode }) {
  return (
    <View style={[s.card, { backgroundColor: t.card, borderColor: t.line }]}>
      <Text style={[s.h2, { color: t.text }]} accessibilityRole="header">{title}</Text>
      {children}
    </View>
  );
}

function Button({ t, label, onPress, color, secondary, disabled }: { t: Theme; label: string; onPress: () => void; color?: string; secondary?: boolean; disabled?: boolean }) {
  const bg = secondary ? t.card : color ?? t.brand;
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button"
      style={({ pressed }) => [s.button, { backgroundColor: bg, borderColor: secondary ? t.line : bg, opacity: disabled ? 0.5 : pressed ? 0.85 : 1 }]}>
      <Text style={{ color: secondary ? t.text : color ? "#fff" : t.brandText, fontWeight: "700" }} numberOfLines={1}>{label}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  h1: { fontSize: 22, fontWeight: "800" },
  h2: { fontSize: 16, fontWeight: "700" },
  card: { borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, padding: 16, gap: 10 },
  message: { borderRadius: 12, padding: 12 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { borderRadius: 999, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 7 },
  button: { borderRadius: 999, borderWidth: 1, paddingVertical: 12, paddingHorizontal: 16, alignItems: "center" },
  input: { borderRadius: 12, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15 },
  add: { borderRadius: 12, paddingHorizontal: 16, justifyContent: "center" },
  event: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 8, gap: 2 },
});
