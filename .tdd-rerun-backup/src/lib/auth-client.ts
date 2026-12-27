import { expoClient } from "@better-auth/expo/client";
import * as SecureStore from "expo-secure-store";
import { createAuthClient } from "better-auth/react";

const apiUrl = process.env.EXPO_PUBLIC_API_URL ?? "http://192.168.0.8:3000";

export const authClient = createAuthClient({
  baseURL: apiUrl,
  plugins: [
    expoClient({
      scheme: "vplan",
      storagePrefix: "vplan",
      storage: SecureStore,
    }),
  ],
});
