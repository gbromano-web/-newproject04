import * as Notifications from "expo-notifications";
import { DarkTheme, DefaultTheme, Stack, ThemeProvider, router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { Platform, useColorScheme } from "react-native";

// Show new-lead alerts even while the app is open
if (Platform.OS !== "web") {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldPlaySound: true, shouldSetBadge: false, shouldShowBanner: true, shouldShowList: true }),
  });
}

/** Tapping a new-lead alert opens that lead (only paths inside the app's agent area). */
function useOpenFromAlert() {
  useEffect(() => {
    if (Platform.OS === "web") return;
    const go = (n: Notifications.Notification) => {
      const url = n.request.content.data?.url;
      if (typeof url === "string" && /^\/agent\/leads\/[\w-]{1,64}$/.test(url)) router.push(url as `/agent/leads/${string}`);
    };
    const last = Notifications.getLastNotificationResponse();
    if (last) go(last.notification);
    const sub = Notifications.addNotificationResponseReceivedListener((r) => go(r.notification));
    return () => sub.remove();
  }, []);
}

export default function RootLayout() {
  const dark = useColorScheme() === "dark";
  useOpenFromAlert();
  return (
    <ThemeProvider value={dark ? DarkTheme : DefaultTheme}>
      <StatusBar style={dark ? "light" : "dark"} />
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="listing/[slug]" options={{ title: "", headerBackTitle: "Back" }} />
        <Stack.Screen name="agent/leads/[id]" options={{ title: "Lead", headerBackTitle: "Leads" }} />
      </Stack>
    </ThemeProvider>
  );
}
