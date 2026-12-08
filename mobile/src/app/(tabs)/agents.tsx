import * as WebBrowser from "expo-web-browser";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { API_URL } from "@/lib/api";
import { TOP_TABS_INSET, useTheme } from "@/lib/theme";

/**
 * Stage 1: agents use the website's dashboard (opened in an in-app browser).
 * Stage 2 adds agent sign-in, the Leads CRM and push alerts for new leads here.
 */
function Row({ label, sub, path, primary }: { label: string; sub?: string; path: string; primary?: boolean }) {
  const t = useTheme();
  return (
    <Pressable onPress={() => WebBrowser.openBrowserAsync(`${API_URL}${path}`)} accessibilityRole="link"
      style={({ pressed }) => [s.row, { backgroundColor: primary ? t.brand : t.card, borderColor: t.line, opacity: pressed ? 0.85 : 1 }]}>
      <Text style={[s.rowLabel, { color: primary ? t.brandText : t.text }]}>{label}</Text>
      {sub && <Text style={{ color: primary ? t.brandText : t.soft, opacity: primary ? 0.85 : 1 }}>{sub}</Text>}
    </Pressable>
  );
}

export default function AgentsScreen() {
  const t = useTheme();
  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: t.bg, paddingTop: TOP_TABS_INSET }}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
        <Text style={[s.h1, { color: t.text }]} accessibilityRole="header">For agents</Text>
        <Text style={{ color: t.soft }}>
          Licensed brokers and agents in the Philippines and the UAE list homes and manage their leads on Go Search Property.
        </Text>
        <Row primary label="Sign in" sub="Your dashboard, listings and Leads CRM" path="/agent/sign-in" />
        <Row label="Become an agent" sub="Apply with your PRC, DHSUD or broker registration" path="/agent/sign-up" />
        <Row label="Plans and pricing" path="/pricing" />
        <View style={{ height: 8 }} />
        <Text style={[s.h2, { color: t.text }]}>About</Text>
        <Row label="Contact us" path="/contact" />
        <Row label="Privacy notice" path="/privacy" />
        <Row label="Terms" path="/terms" />
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  h1: { fontSize: 22, fontWeight: "800" },
  h2: { fontSize: 16, fontWeight: "700" },
  row: { borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, padding: 16, gap: 2 },
  rowLabel: { fontSize: 16, fontWeight: "700" },
});
