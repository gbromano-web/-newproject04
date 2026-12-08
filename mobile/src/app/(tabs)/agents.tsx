import * as WebBrowser from "expo-web-browser";
import { Link } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { API_URL } from "@/lib/api";
import { leads, me, signIn, signOut, useAuth, type LeadCard, type LeadList, type Me, type Scope } from "@/lib/agent-api";
import { enablePush, pushToken } from "@/lib/push";
import { CHANNEL, DeadlineBadge, STAGE_LABEL } from "@/components/lead-bits";
import { TOP_TABS_INSET, useTheme, type Theme } from "@/lib/theme";

const open = (path: string) => WebBrowser.openBrowserAsync(`${API_URL}${path}`);
const SCOPE: Record<Scope, string> = { agent: "Agent", team: "Team lead", admin: "Admin" };

export default function AgentsScreen() {
  const t = useTheme();
  const { status } = useAuth();
  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: t.bg, paddingTop: TOP_TABS_INSET }}>
      {status === "loading" ? <ActivityIndicator style={{ marginTop: 60 }} /> : status === "signedIn" ? <Leads t={t} /> : <SignIn t={t} />}
    </SafeAreaView>
  );
}

function SignIn({ t }: { t: Theme }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submit = async () => {
    setError(null);
    setBusy(true);
    try {
      await signIn(email.trim(), password);
      setPassword("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Sign-in failed.");
    } finally {
      setBusy(false);
    }
  };
  const input = [s.input, { backgroundColor: t.card, borderColor: t.line, color: t.text }];
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }} keyboardShouldPersistTaps="handled">
      <Text style={[s.h1, { color: t.text }]} accessibilityRole="header">For agents</Text>
      <Text style={{ color: t.soft }}>Sign in to see your leads, reply fast and get an alert for every new inquiry.</Text>
      <TextInput style={input} value={email} onChangeText={setEmail} placeholder="Email" placeholderTextColor={t.soft} autoCapitalize="none" autoComplete="email" textContentType="username" keyboardType="email-address" accessibilityLabel="Email" />
      <TextInput style={input} value={password} onChangeText={setPassword} placeholder="Password" placeholderTextColor={t.soft} secureTextEntry autoComplete="current-password" textContentType="password" onSubmitEditing={submit} accessibilityLabel="Password" />
      {error && <Text style={{ color: t.danger }} accessibilityRole="alert">{error}</Text>}
      <Pressable onPress={submit} disabled={busy} accessibilityRole="button" style={[s.primary, { backgroundColor: t.brand, opacity: busy ? 0.6 : 1 }]}>
        <Text style={{ color: t.brandText, fontWeight: "700", fontSize: 16 }}>{busy ? "Signing in…" : "Sign in"}</Text>
      </Pressable>
      <Pressable onPress={() => open("/agent/forgot-password")} accessibilityRole="link"><Text style={{ color: t.accent, fontWeight: "600" }}>Forgot password?</Text></Pressable>
      <View style={{ height: 12 }} />
      <Row t={t} label="Become an agent" sub="Apply with your PRC, DHSUD or broker registration" path="/agent/sign-up" />
      <Row t={t} label="Plans and pricing" path="/pricing" />
      <Row t={t} label="Contact us" path="/contact" />
      <Row t={t} label="Privacy notice" path="/privacy" />
    </ScrollView>
  );
}

function Row({ t, label, sub, path }: { t: Theme; label: string; sub?: string; path: string }) {
  return (
    <Pressable onPress={() => open(path)} accessibilityRole="link" style={({ pressed }) => [s.row, { backgroundColor: t.card, borderColor: t.line, opacity: pressed ? 0.85 : 1 }]}>
      <Text style={[s.rowLabel, { color: t.text }]}>{label}</Text>
      {sub && <Text style={{ color: t.soft }}>{sub}</Text>}
    </Pressable>
  );
}

function Leads({ t }: { t: Theme }) {
  const [who, setWho] = useState<Me | null>(null);
  const [scope, setScope] = useState<Scope | undefined>();
  const [stage, setStage] = useState<string | undefined>();
  const [data, setData] = useState<LeadList | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [alerts, setAlerts] = useState<string | null>(null);

  const fetchAll = useCallback(() => Promise.all([me(), leads({ scope, stage })]), [scope, stage]);

  useEffect(() => {
    let live = true;
    fetchAll().then(
      ([m, l]) => live && (setWho(m), setData(l), setError(null)),
      (e) => live && setError(e instanceof Error ? e.message : "Couldn't load your leads."),
    );
    return () => {
      live = false;
    };
  }, [fetchAll]);

  // Ask for new-lead alerts once signed in (the phone shows its own permission prompt)
  useEffect(() => {
    enablePush().then((r) => setAlerts(r.ok ? null : r.reason));
  }, []);

  const refresh = async () => {
    setRefreshing(true);
    try {
      const [m, l] = await fetchAll();
      setWho(m);
      setData(l);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't load your leads.");
    }
    setRefreshing(false);
  };

  const late = data?.leads.filter((l) => l.deadline.kind === "late").length ?? 0;
  const header = (
    <View style={{ gap: 12, paddingBottom: 12 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
        <View style={{ flex: 1 }}>
          <Text style={[s.h1, { color: t.text }]} accessibilityRole="header">Leads</Text>
          <Text style={{ color: t.soft }}>
            {who?.name ?? ""}{data ? ` · ${data.total} ${data.total === 1 ? "lead" : "leads"}` : ""}
            {late > 0 && <Text style={{ color: t.danger, fontWeight: "700" }}> · {late} waiting for a reply</Text>}
          </Text>
        </View>
        <Pressable onPress={() => signOut(pushToken())} accessibilityRole="button" hitSlop={10}>
          <Text style={{ color: t.accent, fontWeight: "600" }}>Sign out</Text>
        </Pressable>
      </View>
      {alerts && <Text style={{ color: t.soft, fontSize: 13 }}>🔔 {alerts}</Text>}
      {data && data.scopes.length > 1 && (
        <View style={[s.seg, { backgroundColor: t.card, borderColor: t.line }]} accessibilityRole="tablist" accessibilityLabel="Viewing as">
          {data.scopes.map((sc) => (
            <Pressable key={sc} onPress={() => setScope(sc)} accessibilityRole="tab" accessibilityState={{ selected: sc === data.scope }} style={[s.segItem, sc === data.scope && { backgroundColor: t.brand }]}>
              <Text style={{ fontWeight: "700", color: sc === data.scope ? t.brandText : t.text }}>{SCOPE[sc]}</Text>
            </Pressable>
          ))}
        </View>
      )}
      {data && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }} accessibilityLabel="Stages">
          <Chip t={t} on={!stage} label={`All ${data.total}`} onPress={() => setStage(undefined)} />
          {data.stages.map((st) => <Chip key={st.id} t={t} on={stage === st.id} label={`${st.label} ${st.count}`} onPress={() => setStage(st.id)} />)}
        </ScrollView>
      )}
      {error && <Text style={{ color: t.danger }}>{error}</Text>}
    </View>
  );
  return (
    <FlatList
      data={data?.leads ?? []}
      keyExtractor={(l) => l.id}
      renderItem={({ item }) => <LeadRow t={t} l={item} />}
      ListHeaderComponent={header}
      contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
      ListEmptyComponent={data ? (
        <View style={[s.row, { backgroundColor: t.card, borderColor: t.line }]}>
          <Text style={{ color: t.soft, textAlign: "center" }}>{stage ? "No leads at this stage." : "No leads yet. Inquiries from your listings appear here, and you'll get an alert."}</Text>
        </View>
      ) : !error ? <ActivityIndicator style={{ marginTop: 30 }} /> : undefined}
    />
  );
}

function Chip({ t, on, label, onPress }: { t: Theme; on: boolean; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: on }}
      style={[s.chip, { borderColor: on ? t.brand : t.line, backgroundColor: on ? t.brand : t.chip }]}>
      <Text style={{ fontWeight: "600", color: on ? t.brandText : t.text }}>{label}</Text>
    </Pressable>
  );
}

function LeadRow({ t, l }: { t: Theme; l: LeadCard }) {
  return (
    <Link href={{ pathname: "/agent/leads/[id]", params: { id: l.id } }} asChild>
      <Pressable accessibilityRole="link" style={StyleSheet.flatten([s.row, { backgroundColor: t.card, borderColor: t.line, marginBottom: 10 }])}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
          <Text style={[s.rowLabel, { color: t.text, flex: 1 }]} numberOfLines={1}>{l.name ?? `${CHANNEL[l.channel] ?? l.channel} lead`}</Text>
          <DeadlineBadge t={t} d={l.deadline} />
        </View>
        <Text style={{ color: t.soft }} numberOfLines={1}>{l.listingTitle ?? "Listing removed"} · {CHANNEL[l.channel] ?? l.channel}</Text>
        <Text style={{ color: t.soft, fontSize: 13 }} numberOfLines={1}>
          {STAGE_LABEL[l.stage] ?? l.stage} · {l.responsible}
          {l.complaintOpen ? "  · Complaint open" : ""}
        </Text>
      </Pressable>
    </Link>
  );
}

const s = StyleSheet.create({
  h1: { fontSize: 22, fontWeight: "800" },
  input: { borderRadius: 12, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16 },
  primary: { borderRadius: 999, paddingVertical: 13, alignItems: "center" },
  row: { borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, padding: 14, gap: 3 },
  rowLabel: { fontSize: 16, fontWeight: "700" },
  seg: { flexDirection: "row", alignSelf: "flex-start", borderRadius: 999, borderWidth: StyleSheet.hairlineWidth, padding: 3 },
  segItem: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
  chip: { borderRadius: 999, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 7 },
});
