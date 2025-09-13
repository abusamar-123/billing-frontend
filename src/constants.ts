// src/constants.ts
import Constants from "expo-constants";

// ✅ Set this once. For a physical phone, use your PC's LAN IP.
// e.g., "http://192.168.1.10:5000"
export const API_BASE =
  (Constants.expoConfig?.extra as any)?.EXPO_PUBLIC_API_BASE ||
  "http://192.168.1.10:5000";
