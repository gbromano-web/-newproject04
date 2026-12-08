import { Image } from "expo-image";
import { Link } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { ListingSummary } from "@/lib/api";
import { MARKETS, TYPE_LABEL, facts, price } from "@/lib/format";
import { useSaved } from "@/lib/store";
import { useTheme } from "@/lib/theme";

export function ListingCard({ l }: { l: ListingSummary }) {
  const t = useTheme();
  const { isSaved, toggle } = useSaved();
  const saved = isSaved(l.slug);
  return (
    <Link href={{ pathname: "/listing/[slug]", params: { slug: l.slug } }} asChild>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`${l.title}, ${price(l)}, ${l.location}`}
        // Link (asChild) passes a single style object to the web DOM: flatten it
        style={StyleSheet.flatten([s.card, { backgroundColor: t.card, borderColor: t.line }])}>
        <View>
          <Image source={l.photo ? { uri: l.photo.thumb } : null} style={[s.photo, { backgroundColor: t.line }]} contentFit="cover" transition={150} accessibilityLabel={l.photo?.alt} alt={l.photo?.alt ?? ""} />
          <View style={[s.badge, { backgroundColor: t.card }]}>
            <Text style={[s.badgeText, { color: t.text }]}>{MARKETS[l.country].tab[l.listingType]}</Text>
          </View>
          <Pressable
            onPress={(e) => {
              e.preventDefault();
              toggle(l);
            }}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={saved ? "Remove from saved" : "Save"}
            style={[s.heart, { backgroundColor: t.card }]}>
            <Text style={{ fontSize: 18, color: saved ? t.danger : t.soft }}>{saved ? "♥" : "♡"}</Text>
          </Pressable>
        </View>
        <View style={s.body}>
          <Text style={[s.price, { color: t.text }]}>{price(l)}</Text>
          <Text style={[s.title, { color: t.text }]} numberOfLines={1}>{l.title}</Text>
          <Text style={[s.meta, { color: t.soft }]} numberOfLines={1}>{TYPE_LABEL[l.propertyType] ?? l.propertyType} · {l.location}</Text>
          {!!facts(l) && <Text style={[s.meta, { color: t.soft }]}>{facts(l)}</Text>}
        </View>
      </Pressable>
    </Link>
  );
}

const s = StyleSheet.create({
  card: { borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, overflow: "hidden", marginBottom: 14 },
  photo: { width: "100%", aspectRatio: 16 / 10 },
  badge: { position: "absolute", left: 10, top: 10, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  badgeText: { fontSize: 12, fontWeight: "700" },
  heart: { position: "absolute", right: 10, top: 10, width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  body: { padding: 12, gap: 2 },
  price: { fontSize: 18, fontWeight: "800" },
  title: { fontSize: 15, fontWeight: "600" },
  meta: { fontSize: 13 },
});
