import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ListingCard } from "@/components/listing-card";
import { searchListings, type Country, type ListingSummary, type ListingType } from "@/lib/api";
import { MARKETS } from "@/lib/format";
import { useCountry } from "@/lib/store";
import { TOP_TABS_INSET, useTheme } from "@/lib/theme";

export default function SearchScreen() {
  const t = useTheme();
  const [country, setCountry] = useCountry();
  const [type, setType] = useState<ListingType>("SALE");
  const [text, setText] = useState("");
  const [location, setLocation] = useState("");
  const [rows, setRows] = useState<ListingSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const m = MARKETS[country];

  const fetchRows = useCallback(
    () =>
      searchListings({ country, type, location }).then(
        (r) => ({ rows: r, error: null as string | null }),
        (e) => ({ rows: [] as ListingSummary[], error: e instanceof Error ? e.message : "Something went wrong." }),
      ),
    [country, type, location],
  );

  useEffect(() => {
    let live = true;
    fetchRows().then((r) => {
      if (!live) return;
      setRows(r.rows);
      setError(r.error);
    });
    return () => {
      live = false;
    };
  }, [fetchRows]);

  const refresh = async () => {
    setRefreshing(true);
    const r = await fetchRows();
    setRows(r.rows);
    setError(r.error);
    setRefreshing(false);
  };

  const pickCountry = (c: Country) => {
    if (c === country) return;
    setRows(null);
    setCountry(c);
    if (!MARKETS[c].types.includes(type)) setType("SALE");
    setText("");
    setLocation("");
  };

  const header = (
    <View style={{ gap: 14, paddingBottom: 14 }}>
      <View style={s.top}>
        <Text style={[s.brand, { color: t.text }]} accessibilityRole="header">Go Search Property</Text>
        <View style={[s.seg, { backgroundColor: t.card, borderColor: t.line }]} accessibilityRole="tablist" accessibilityLabel="Country">
          {(["PH", "AE"] as Country[]).map((c) => (
            <Pressable key={c} onPress={() => pickCountry(c)} accessibilityRole="tab" accessibilityState={{ selected: c === country }}
              style={[s.segItem, c === country && { backgroundColor: t.brand }]}>
              <Text style={{ fontWeight: "700", color: c === country ? t.brandText : t.text }}>{MARKETS[c].flag} {c === "PH" ? "PH" : "UAE"}</Text>
            </Pressable>
          ))}
        </View>
      </View>
      <TextInput
        value={text}
        onChangeText={setText}
        onSubmitEditing={() => { if (text !== location) { setRows(null); setLocation(text); } }}
        returnKeyType="search"
        placeholder={m.placeholder}
        placeholderTextColor={t.soft}
        accessibilityLabel="Search by location"
        clearButtonMode="while-editing"
        style={[s.input, { backgroundColor: t.card, borderColor: t.line, color: t.text }]}
      />
      <View style={s.chips} accessibilityRole="tablist" accessibilityLabel="Listing type">
        {m.types.map((ty) => (
          <Pressable key={ty} onPress={() => { if (ty !== type) { setRows(null); setType(ty); } }} accessibilityRole="tab" accessibilityState={{ selected: ty === type }}
            style={[s.chip, { borderColor: ty === type ? t.brand : t.line, backgroundColor: ty === type ? t.brand : t.chip }]}>
            <Text style={{ fontWeight: "600", color: ty === type ? t.brandText : t.text }}>{m.tab[ty]}</Text>
          </Pressable>
        ))}
      </View>
      {rows && !error && (
        <Text style={{ color: t.soft }}>
          {rows.length} {rows.length === 1 ? "home" : "homes"} in {location || `the ${m.name === "UAE" ? "UAE" : m.name}`}
        </Text>
      )}
    </View>
  );

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: t.bg, paddingTop: TOP_TABS_INSET }}>
      <FlatList
        data={rows ?? []}
        keyExtractor={(l) => l.id}
        renderItem={({ item }) => <ListingCard l={item} />}
        ListHeaderComponent={header}
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
        ListEmptyComponent={
          rows === null ? <ActivityIndicator style={{ marginTop: 40 }} /> : (
            <View style={[s.empty, { backgroundColor: t.card, borderColor: t.line }]}>
              <Text style={{ color: error ? t.danger : t.soft, textAlign: "center" }}>
                {error ?? (location ? `No homes found in "${location}". Try a city or area nearby.` : "No homes listed here yet. New listings appear as soon as agents publish them.")}
              </Text>
            </View>
          )
        }
      />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" },
  brand: { fontSize: 22, fontWeight: "800" },
  seg: { flexDirection: "row", borderRadius: 999, borderWidth: StyleSheet.hairlineWidth, padding: 3 },
  segItem: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
  input: { borderRadius: 999, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 18, paddingVertical: 12, fontSize: 16 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { borderRadius: 999, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 7 },
  empty: { borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, padding: 24, marginTop: 8 },
});
