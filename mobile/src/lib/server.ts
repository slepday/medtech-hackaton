import Constants from "expo-constants";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const KEY = "mydoc.apiBase";

let override: string | null = null;

function defaultBaseUrl() {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL;
  if (fromEnv) return fromEnv.replace(/\/+$/, "");
  const host = Constants.expoConfig?.hostUri?.split(":")[0];
  if (host) return `http://${host}:8787`;
  return "http://localhost:8787";
}

export function getApiBaseUrl() {
  return override || defaultBaseUrl();
}

export function setApiBaseUrl(url: string | null) {
  override = url ? url.trim().replace(/\/+$/, "") : null;
}

export async function loadApiBaseUrl() {
  try {
    const saved =
      Platform.OS === "web"
        ? globalThis.localStorage?.getItem(KEY)
        : await SecureStore.getItemAsync(KEY);
    if (saved) override = saved.replace(/\/+$/, "");
  } catch {
    /* остаёмся на значении по умолчанию */
  }
}

export async function saveApiBaseUrl(url: string) {
  const value = url.trim().replace(/\/+$/, "");
  override = value;
  try {
    if (Platform.OS === "web") globalThis.localStorage?.setItem(KEY, value);
    else await SecureStore.setItemAsync(KEY, value);
  } catch {
    /* override уже применён в памяти */
  }
}

export async function clearApiBaseUrl() {
  override = null;
  try {
    if (Platform.OS === "web") globalThis.localStorage?.removeItem(KEY);
    else await SecureStore.deleteItemAsync(KEY);
  } catch {
    /* ignore */
  }
}
