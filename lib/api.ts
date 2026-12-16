import { API_URL } from "@/lib/server-url";

export { API_URL };

export class ApiError extends Error {
  status: number;
  details?: unknown;

  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

type RequestOptions = Omit<RequestInit, "body"> & {
  body?: unknown;
};

export async function apiFetch<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, headers, ...rest } = options;
  const requestHeaders = new Headers(headers);
  if (!requestHeaders.has("Accept")) requestHeaders.set("Accept", "application/json");

  const init: RequestInit = {
    ...rest,
    credentials: "include",
    headers: requestHeaders,
  };

  if (body instanceof FormData) {
    init.body = body;
  } else if (body !== undefined) {
    requestHeaders.set("Content-Type", "application/json");
    init.body = JSON.stringify(body);
  }

  if (!API_URL) {
    throw new ApiError(
      0,
      "The PizzaHub server URL is not configured. Please set NEXT_PUBLIC_SERVER_URL."
    );
  }

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, init);
  } catch {
    throw new ApiError(
      0,
      "Unable to reach the PizzaHub server. Please check your connection and try again."
    );
  }

  const text = await response.text();
  let payload: Record<string, unknown> | null = null;
  try {
    payload = text ? (JSON.parse(text) as Record<string, unknown>) : null;
  } catch {
    payload = null;
  }

  if (!response.ok || payload?.success === false) {
    const message =
      (typeof payload?.message === "string" && payload.message) ||
      `Request failed with status ${response.status}.`;
    throw new ApiError(response.status, message, payload?.details);
  }

  if (payload && typeof payload === "object" && "data" in payload) {
    return payload.data as T;
  }
  return payload as T;
}

export interface UploadedImage {
  url: string;
  displayUrl: string;
  thumbUrl: string;
  deleteUrl: string | null;
  width: number | null;
  height: number | null;
  size: number;
  mimeType: string;
}

export async function uploadImage(file: File): Promise<UploadedImage> {
  const formData = new FormData();
  formData.append("image", file);
  return apiFetch<UploadedImage>("/api/upload/image", { method: "POST", body: formData });
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return "Something went wrong. Please try again.";
}
