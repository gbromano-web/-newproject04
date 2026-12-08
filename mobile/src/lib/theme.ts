import { Platform, useColorScheme } from "react-native";

/** The web preview shows the tab bar at the top; phones show it at the bottom. */
export const TOP_TABS_INSET = Platform.OS === "web" ? 64 : 0;

/** The website's palette (src/app/globals.css), with a dark variant. */
const light = {
  bg: "#f2f6f9", // sea-50
  card: "#ffffff",
  text: "#0b1f2a", // ink
  soft: "#51616b", // ink-soft
  line: "#e3e8ec",
  brand: "#0b2a3d", // sea-900
  brandText: "#ffffff",
  accent: "#14817b", // lagoon-600
  accentSoft: "#eaf7f6",
  danger: "#b4473a",
  whatsapp: "#1a9c55",
  viber: "#7360f2",
  chip: "#ffffff",
};

const dark: typeof light = {
  bg: "#071d2b",
  card: "#0f2a3b",
  text: "#eef4f7",
  soft: "#9fb2bd",
  line: "#1f3a4c",
  brand: "#3db6ad",
  brandText: "#071d2b",
  accent: "#3db6ad",
  accentSoft: "#123b3c",
  danger: "#e07a6a",
  whatsapp: "#2fbf6e",
  viber: "#8f80ff",
  chip: "#0f2a3b",
};

export type Theme = typeof light;
export const useTheme = (): Theme => (useColorScheme() === "dark" ? dark : light);
