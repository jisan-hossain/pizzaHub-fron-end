/**
 * Turns Better Auth / network errors into short, user-friendly messages.
 * In particular, Better Auth returns HTTP 422 for duplicate sign-ups and
 * validation failures, and some of those messages contain raw schema paths
 * such as `[body.email] Invalid email address`.
 */
type AuthErrorLike = {
  message?: unknown;
  code?: unknown;
  status?: unknown;
};

function toAuthError(error: unknown): AuthErrorLike {
  if (error && typeof error === "object") return error as AuthErrorLike;
  return {};
}

function stripSchemaPath(message: string) {
  return message
    .replace(/\s*\[body\.[^\]]+\]\s*/g, " ")
    .replace(/^Invalid input:.*$/i, "")
    .trim();
}

function validationMessage(message: string) {
  const lower = message.toLowerCase();
  if (lower.includes("email")) {
    if (lower.includes("invalid") || lower.includes("expected string")) {
      return "Please enter a valid email address.";
    }
  }
  if (lower.includes("password")) {
    if (lower.includes("at least 6") || lower.includes("too short")) {
      return "Password must be at least 6 characters long.";
    }
    if (lower.includes("at most") || lower.includes("too long")) {
      return "Password is too long.";
    }
    return "Please check your password and try again.";
  }
  if (lower.includes("name")) {
    return "Please enter your full name.";
  }
  return "";
}

const FRIENDLY_CODE_MESSAGES: Record<string, string> = {
  USER_ALREADY_EXISTS: "An account with this email already exists. Please sign in instead.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL:
    "An account with this email already exists. Please sign in instead.",
  INVALID_EMAIL_OR_PASSWORD: "Invalid email or password. Please try again.",
  INVALID_EMAIL: "Please enter a valid email address.",
  PASSWORD_TOO_SHORT: "Password must be at least 6 characters long.",
  PASSWORD_TOO_LONG: "Password is too long.",
  INVALID_PASSWORD: "Invalid email or password. Please try again.",
  PROVIDER_NOT_FOUND: "Google sign-in is not available right now. Please use email and password.",
};

const OAUTH_CALLBACK_MESSAGES: Record<string, string> = {
  access_denied: "Google sign-in was cancelled. You can try again or use email and password.",
  state_mismatch: "Your Google sign-in session could not be verified. Please try again.",
  state_not_found: "Your Google sign-in session expired. Please try again.",
  state_security_mismatch: "Your Google sign-in session could not be verified. Please try again.",
  invalid_callback_request: "Google sign-in returned an invalid response. Please try again.",
  no_code: "Google did not complete the sign-in. Please try again.",
  invalid_code: "Google sign-in expired or was already used. Please try again.",
  oauth_provider_not_found: "Google sign-in is not configured right now. Please use email and password.",
  provider_not_found: "Google sign-in is not configured right now. Please use email and password.",
  redirect_uri_mismatch: "Google sign-in is not configured correctly right now. Please use email and password.",
  invalid_request: "Google sign-in could not be started. Please try again or use email and password.",
  email_not_found:
    "Google did not share an email address with PizzaHub. Please use a Google account with an email or sign up with email.",
  email_not_verified: "Your Google email address is not verified. Please verify it with Google and try again.",
  email_does_not_match:
    "This Google account's email does not match the existing account. Please use email and password to sign in.",
  account_already_linked_to_different_user:
    "This Google account is already linked to another PizzaHub account. Please sign in with that account or use email and password.",
  unable_to_link_account:
    "This Google account could not be linked to your PizzaHub account. Please use email and password.",
  unable_to_get_user_info:
    "We could not read your Google profile. Please try again or use email and password.",
  no_callback_url: "Google sign-in could not be completed. Please try again.",
  internal_server_error:
    "Google sign-in could not be completed right now. Please try again or use email and password.",
};

/** Maps the `?error=` code from a Better Auth OAuth callback redirect to UI copy. */
export function getOAuthCallbackErrorMessage(error: string | null | undefined) {
  const code = typeof error === "string" ? error.trim().toLowerCase() : "";
  if (!code) return null;
  return (
    OAUTH_CALLBACK_MESSAGES[code] ||
    "Google sign-in could not be completed. Please try again or use email and password."
  );
}

export function getAuthErrorMessage(error: unknown, fallback: string) {
  const { message: rawMessage, code, status } = toAuthError(error);
  const message = typeof rawMessage === "string" ? rawMessage.trim() : "";
  const errorCode = typeof code === "string" ? code : "";
  const errorStatus = typeof status === "number" ? status : undefined;

  if (errorCode && FRIENDLY_CODE_MESSAGES[errorCode]) {
    return FRIENDLY_CODE_MESSAGES[errorCode];
  }

  if (/already exists|already-in-use|user exists/i.test(message)) {
    return FRIENDLY_CODE_MESSAGES.USER_ALREADY_EXISTS;
  }

  if (/provider not found|not supported/i.test(message)) {
    return "Google sign-in is not available right now. Please use email and password.";
  }

  if (errorStatus === 429) {
    return "Too many attempts. Please wait a moment and try again.";
  }

  if (errorStatus === 422 || errorCode === "VALIDATION_ERROR") {
    const cleaned = stripSchemaPath(message);
    return validationMessage(cleaned || message) || "Please check the information you entered and try again.";
  }

  if (errorStatus && errorStatus >= 500) {
    return "The server is having trouble right now. Please try again in a moment.";
  }

  if (errorStatus === 401) {
    return "Invalid email or password. Please try again.";
  }

  if (message && !message.startsWith("[body.")) {
    return message;
  }

  return fallback;
}
