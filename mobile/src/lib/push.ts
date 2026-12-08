import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { agentCall } from "./agent-api";

/**
 * New-lead alerts. The phone asks permission once, gets an Expo push token and
 * registers it with the site (/api/v1/agent/push-token). Alerts name the channel
 * and listing only, never the buyer. Needs a store or development build with an
 * EAS project id; simulators and the web preview can't receive pushes.
 */
let current: string | null = null;
export const pushToken = () => current;

export type PushResult = { ok: true } | { ok: false; reason: string };

export async function enablePush(): Promise<PushResult> {
  if (Platform.OS === "web") return { ok: false, reason: "Alerts work in the phone app." };
  if (!Device.isDevice) return { ok: false, reason: "Alerts need a real phone, not a simulator." };
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("leads", {
      name: "New leads",
      // eslint-disable-next-line import/namespace -- re-exported enum the lint resolver misses (tsc checks it)
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: "#14817B",
    });
  }
  const existing = await Notifications.getPermissionsAsync();
  const status = existing.status === "granted" ? existing.status : (await Notifications.requestPermissionsAsync()).status;
  if (status !== "granted") return { ok: false, reason: "Notifications are off for this app. Turn them on in Settings to get new-lead alerts." };
  const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
  if (!projectId) return { ok: false, reason: "Alerts start working in the store version of the app." };
  try {
    const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
    await agentCall("/api/v1/agent/push-token", { method: "POST", body: { token, platform: Platform.OS === "ios" ? "ios" : "android" } });
    current = token;
    return { ok: true };
  } catch (e) {
    return { ok: false, reason: e instanceof Error ? e.message : "Alerts couldn't be turned on." };
  }
}
