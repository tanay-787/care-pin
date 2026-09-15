import { createAuthClient } from "better-auth/react";
import * as SecureStore from 'expo-secure-store';

export const authClient = createAuthClient({
  baseURL: (process.env.EXPO_PUBLIC_API_URL || "http://localhost:3000") + "/api/auth",
  fetchOptions: {
    headers: {
      "bypass-tunnel-reminder": "true",
    },
  },
});
