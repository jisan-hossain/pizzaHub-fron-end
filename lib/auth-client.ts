import { createAuthClient } from "better-auth/react";

import { SERVER_URL } from "@/lib/server-url";

export const authClient = createAuthClient({
  baseURL: SERVER_URL || undefined,
  fetchOptions: {
    credentials: "include",
  },
});

export const { signIn, signUp, signOut, useSession, changePassword, updateUser, getSession } =
  authClient;
