import { createAuthClient } from "better-auth/react";

const serverUrl = (process.env.NEXT_PUBLIC_SERVER_URL || "http://localhost:5001").replace(/\/$/, "");

export const authClient = createAuthClient({
  baseURL: serverUrl,
  fetchOptions: {
    credentials: "include",
  },
});

export const { signIn, signUp, signOut, useSession, changePassword, updateUser, getSession } =
  authClient;
