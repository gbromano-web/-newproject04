import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator, Alert, FlatList, KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, Share, StyleSheet, Switch, Text, TextInput,
  View, useWindowDimensions,
} from "react-native";
import { ApiError, chatUrl, getListing, revealNumber, sendInquiry, type ListingDetail } from "@/lib/api";
import { MARKETS, TYPE_LABEL, area, facts, price } from "@/lib/format";
import { useSaved } from "@/lib/store";
import { useTheme, type Theme } from "@/lib/theme";

const EMAIL = /^[^\s@<>()]+@[^\s@<>()]+\.[^\s@<>()]{2,}$/;

export default function ListingScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const t = useTheme();
  const [l, setL] = useState<ListingDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { isSaved, toggle } = useSaved();

  useEffect(() => {
    getListing(slug).then(setL, (e) => setError(e instanceof ApiError && e.status === 404 ? "This home is no longer listed." : e.message));
  }, [slug]);

  if (error) return <Centered t={t}><Text style={{ color: t.soft, textAlign: "center" }}>{error}</Text></Centered>;
  if (!l) return <Centered t={t}><ActivityIndicator /></Centered>;
  const saved = isSaved(l.slug);

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: t.bg }} behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={90}>
      <Stack.Screen
        options={{
          title: "",
          headerRight: () => (
            <View style={{ flexDirection: "row", gap: 18 }}>
              <Pressable onPress={() => Share.share({ message: `${l.title} — ${price(l)}\n${l.webUrl}`, url: l.webUrl })} accessibilityRole="button" accessibilityLabel="Share" hitSlop={10}>
                <Text style={{ fontSize: 16, color: t.accent, fontWeight: "600" }}>Share</Text>
              </Pressable>
              <Pressable onPress={() => { toggle(l); Haptics.selectionAsync().catch(() => {}); }} accessibilityRole="button" accessibilityLabel={saved ? "Remove from saved" : "Save"} hitSlop={10}>
                <Text style={{ fontSize: 20, color: saved ? t.danger : t.accent }}>{saved ? "♥" : "♡"}</Text>
              </Pressable>
            </View>
          ),
        }}
      />
      <ScrollView contentContainerStyle={{ paddingBottom: 48 }} keyboardShouldPersistTaps="handled">
        <Photos l={l} t={t} />
        <View style={{ padding: 16, gap: 16 }}>
          <View style={{ gap: 4 }}>
            <Text style={[s.price, { color: t.text }]}>{price(l)}</Text>
            <Text style={[s.title, { color: t.text }]} accessibilityRole="header">{l.title}</Text>
            <Text style={{ color: t.soft }}>{l.location}</Text>
            <Text style={{ color: t.soft }}>{[MARKETS[l.country].tab[l.listingType], TYPE_LABEL[l.propertyType] ?? l.propertyType, facts(l)].filter(Boolean).join(" · ")}</Text>
          </View>

          <Facts l={l} t={t} />

          <Card t={t} title="About this home">
            <Text style={{ color: t.text, lineHeight: 21 }}>{l.description}</Text>
            {l.amenities.length > 0 && <Text style={{ color: t.soft, marginTop: 8 }}>{l.amenities.join(" · ")}</Text>}
          </Card>

          <Agent l={l} t={t} />
          <InquiryForm l={l} t={t} />

          {l.adPermit && <Text style={{ color: t.soft, fontSize: 12 }}>{l.adPermitLabel ?? "Advertising permit"} {l.adPermit}</Text>}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Centered({ t, children }: { t: Theme; children: React.ReactNode }) {
  return <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 24, backgroundColor: t.bg }}>{children}</View>;
}

function Card({ t, title, children }: { t: Theme; title: string; children: React.ReactNode }) {
  return (
    <View style={[s.card, { backgroundColor: t.card, borderColor: t.line }]}>
      <Text style={[s.h2, { color: t.text }]} accessibilityRole="header">{title}</Text>
      {children}
    </View>
  );
}

function Photos({ l, t }: { l: ListingDetail; t: Theme }) {
  const { width } = useWindowDimensions();
  const [i, setI] = useState(0);
  if (!l.photos.length) return <View style={{ width, aspectRatio: 4 / 3, backgroundColor: t.line }} />;
  return (
    <View>
      <FlatList
        data={l.photos}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(p, n) => `${n}-${p.url}`}
        onMomentumScrollEnd={(e) => setI(Math.round(e.nativeEvent.contentOffset.x / width))}
        renderItem={({ item }) => <Image source={{ uri: item.url }} placeholder={{ uri: item.thumb }} style={{ width, aspectRatio: 4 / 3, backgroundColor: t.line }} contentFit="cover" accessibilityLabel={item.alt} alt={item.alt} />}
      />
      <View style={[s.counter, { backgroundColor: "rgba(0,0,0,0.55)" }]}>
        <Text style={{ color: "#fff", fontSize: 12, fontWeight: "600" }}>{i + 1} / {l.photos.length}</Text>
      </View>
    </View>
  );
}

function Facts({ l, t }: { l: ListingDetail; t: Theme }) {
  const rows: [string, string | null][] = [
    ["Floor area", area(l.floorAreaSqm, l.country)],
    ["Lot area", area(l.lotAreaSqm, l.country)],
    ["Bedrooms", l.bedrooms == null ? null : l.bedrooms === 0 ? "Studio" : String(l.bedrooms)],
    ["Bathrooms", l.bathrooms == null ? null : String(l.bathrooms)],
    ["Parking", l.parking == null ? null : String(l.parking)],
    ["Furnishing", l.furnishing],
    ["Rent paid in", l.rentCheques ? `${l.rentCheques} cheque${l.rentCheques === 1 ? "" : "s"}` : null],
    ["Turnover", l.turnoverYear ? `Q${l.turnoverQuarter ?? ""} ${l.turnoverYear}`.replace("Q ", "") : null],
    ["Foreclosed by", l.foreclosingInstitution],
    ["Foreign buyers", l.foreignBuyerEligible ? "Open to foreign buyers" : null],
  ];
  const shown = rows.filter(([, v]) => v);
  if (!shown.length) return null;
  return (
    <Card t={t} title="Details">
      {shown.map(([k, v]) => (
        <View key={k} style={[s.fact, { borderColor: t.line }]}>
          <Text style={{ color: t.soft }}>{k}</Text>
          <Text style={{ color: t.text, fontWeight: "600" }}>{v}</Text>
        </View>
      ))}
    </Card>
  );
}

function Agent({ l, t }: { l: ListingDetail; t: Theme }) {
  const [number, setNumber] = useState<{ mobile: string; display: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const a = l.agent;
  const call = async () => {
    if (number) return Linking.openURL(`tel:${number.mobile}`);
    setBusy(true);
    try {
      setNumber(await revealNumber(l.id));
    } catch (e) {
      Alert.alert("Couldn't show the number", e instanceof Error ? e.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card t={t} title="Listed by">
      <View style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
        <View style={[s.avatar, { backgroundColor: t.accentSoft }]}><Text style={{ color: t.accent, fontWeight: "800" }}>{a.initials}</Text></View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: t.text, fontWeight: "700", fontSize: 16 }}>{a.name}{a.verified ? "  ✓" : ""}</Text>
          <Text style={{ color: t.soft }}>{a.agency}</Text>
          <Text style={{ color: t.soft, fontSize: 12 }}>{[a.license, a.office].filter(Boolean).join(" · ")}</Text>
        </View>
      </View>
      <Text style={{ color: t.soft, fontSize: 13, marginTop: 6 }}>{a.replyTime}</Text>
      <View style={{ gap: 8, marginTop: 10 }}>
        <Button t={t} label={busy ? "…" : number ? `Call ${number.display}` : `Show number (${a.phoneHint})`} onPress={call} />
        <Button t={t} color={t.whatsapp} label="WhatsApp" onPress={() => Linking.openURL(chatUrl("whatsapp", l.id))} />
        {MARKETS[l.country].viber && <Button t={t} color={t.viber} label="Viber" onPress={() => Linking.openURL(chatUrl("viber", l.id))} />}
      </View>
    </Card>
  );
}

function Button({ t, label, onPress, color, disabled }: { t: Theme; label: string; onPress: () => void; color?: string; disabled?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button"
      style={({ pressed }) => [s.button, { backgroundColor: color ?? t.brand, opacity: disabled ? 0.5 : pressed ? 0.85 : 1 }]}>
      <Text style={{ color: color ? "#fff" : t.brandText, fontWeight: "700", fontSize: 16 }}>{label}</Text>
    </Pressable>
  );
}

function InquiryForm({ l, t }: { l: ListingDetail; t: Theme }) {
  const [f, setF] = useState({ name: "", email: "", mobile: "", message: `Hi, I'm interested in "${l.title}". Is it still available?` });
  const [consent, setConsent] = useState(false);
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [problem, setProblem] = useState<string | null>(null);
  const input = [s.input, { backgroundColor: t.bg, borderColor: t.line, color: t.text }];

  if (state === "sent") {
    return (
      <Card t={t} title="Inquiry sent">
        <Text style={{ color: t.text }}>{l.agent.name} has your message and will reply by email or phone. You can also message them on WhatsApp.</Text>
      </Card>
    );
  }
  const submit = async () => {
    setProblem(null);
    if (!f.name.trim() || !EMAIL.test(f.email.trim())) return setProblem("Enter your name and a valid email address.");
    if (!consent) return setProblem("Tick the box to share your details with the agent.");
    setState("sending");
    try {
      await sendInquiry({ listingId: l.id, name: f.name.trim(), email: f.email.trim(), mobile: f.mobile.trim() || undefined, message: f.message.trim() || undefined, consent: true });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setState("sent");
    } catch (e) {
      setProblem(e instanceof Error ? e.message : "Your inquiry could not be sent. Please try again.");
      setState("idle");
    }
  };
  return (
    <Card t={t} title="Send an inquiry">
      <TextInput style={input} placeholder="Your name" placeholderTextColor={t.soft} value={f.name} onChangeText={(name) => setF({ ...f, name })} autoComplete="name" textContentType="name" accessibilityLabel="Your name" />
      <TextInput style={input} placeholder="Email" placeholderTextColor={t.soft} value={f.email} onChangeText={(email) => setF({ ...f, email })} autoComplete="email" textContentType="emailAddress" keyboardType="email-address" autoCapitalize="none" accessibilityLabel="Email" />
      <TextInput style={input} placeholder={l.country === "AE" ? "Mobile (optional), e.g. +971 50 123 4567" : "Mobile (optional), e.g. +63 917 123 4567"} placeholderTextColor={t.soft} value={f.mobile} onChangeText={(mobile) => setF({ ...f, mobile })} autoComplete="tel" textContentType="telephoneNumber" keyboardType="phone-pad" accessibilityLabel="Mobile number, optional" />
      <TextInput style={[input, { minHeight: 90, textAlignVertical: "top" }]} multiline value={f.message} onChangeText={(message) => setF({ ...f, message })} accessibilityLabel="Message" maxLength={2000} />
      <View style={{ flexDirection: "row", gap: 10, alignItems: "center" }}>
        <Switch value={consent} onValueChange={setConsent} accessibilityLabel="Share my details with this agent" />
        <Text style={{ color: t.soft, flex: 1, fontSize: 13 }}>
          Share my details with this agent so they can reply about this property ({l.country === "AE" ? "UAE PDPL" : "Data Privacy Act"}).
        </Text>
      </View>
      {problem && <Text style={{ color: t.danger }} accessibilityRole="alert">{problem}</Text>}
      <Button t={t} label={state === "sending" ? "Sending…" : "Send inquiry"} onPress={submit} disabled={state === "sending"} />
    </Card>
  );
}

const s = StyleSheet.create({
  price: { fontSize: 26, fontWeight: "800" },
  title: { fontSize: 19, fontWeight: "700" },
  h2: { fontSize: 16, fontWeight: "700", marginBottom: 8 },
  card: { borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, padding: 16, gap: 8 },
  fact: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth },
  counter: { position: "absolute", right: 12, bottom: 12, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  avatar: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center" },
  button: { borderRadius: 999, paddingVertical: 13, alignItems: "center" },
  input: { borderRadius: 12, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 14, paddingVertical: 11, fontSize: 16 },
});
