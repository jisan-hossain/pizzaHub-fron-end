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
};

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
