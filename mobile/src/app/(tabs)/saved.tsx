import { FlatList, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ListingCard } from "@/components/listing-card";
import { useSaved } from "@/lib/store";
import { TOP_TABS_INSET, useTheme } from "@/lib/theme";

export default function SavedScreen() {
  const t = useTheme();
  const { saved } = useSaved();
  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: t.bg, paddingTop: TOP_TABS_INSET }}>
      <FlatList
        data={saved}
        keyExtractor={(l) => l.slug}
        renderItem={({ item }) => <ListingCard l={item} />}
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        ListHeaderComponent={
          <View style={{ paddingBottom: 14 }}>
            <Text style={[s.h1, { color: t.text }]} accessibilityRole="header">Saved homes</Text>
            <Text style={{ color: t.soft }}>Kept on this phone only. Tap ♡ on any home to save it.</Text>
          </View>
        }
        ListEmptyComponent={
          <View style={[s.empty, { backgroundColor: t.card, borderColor: t.line }]}>
            <Text style={{ color: t.soft, textAlign: "center" }}>No saved homes yet.</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  h1: { fontSize: 22, fontWeight: "800", marginBottom: 4 },
  empty: { borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, padding: 24 },
});
