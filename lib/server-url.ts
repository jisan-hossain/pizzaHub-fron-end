/**
 * Single source of truth for the backend URL.
 *
 * Production builds must provide NEXT_PUBLIC_SERVER_URL. The localhost
 * fallback is limited to development so a production bundle can never
 * silently point at localhost.
 */
const configuredUrl = process.env.NEXT_PUBLIC_SERVER_URL?.trim();
const developmentFallback =
  process.env.NODE_ENV === "development" ? "http://localhost:5001" : "";

export const SERVER_URL = (configuredUrl || developmentFallback).replace(/\/+$/, "");
export const API_URL = SERVER_URL;
