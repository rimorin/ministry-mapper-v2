import PocketBase, {
  AuthRecord,
  ClientResponseError,
  RecordListOptions,
  RecordModel,
  RecordOptions,
  RecordSubscribeOptions,
  RecordSubscription,
  SendOptions,
  isTokenExpired
} from "pocketbase";
import {
  OAUTH2_PENDING_KEY,
  OAUTH2_REDIRECT_PATH,
  PB_SECURITY_HEADER_KEY
} from "./constants";
import { trackRoute } from "./analytics";
import { clearSavedMaps } from "./smartsync";

const { VITE_POCKETBASE_URL } = import.meta.env;

const pb = new PocketBase(VITE_POCKETBASE_URL);

// Auto-logout when the admin JWT expires mid-session.
// The SDK (0.29+) would clear the auth store on any 401 by itself. That is
// wrong here: a 401 on a publisher's link request means the link expired, not
// the admin's session. The interceptor below decides instead.
pb.autoClearAuthStore(false);

// The server refuses every request that carries an expired token, share links
// included, so one left behind by an old sign-in would close every map.
if (!pb.authStore.isValid) pb.authStore.clear();

// A phone whose clock runs slow still counts a token that has run out as good.
const SLOW_CLOCK_SECONDS = 60 * 60;

// Checks the outgoing request headers directly: if PB_SECURITY_HEADER_KEY is present,
// this is a publisher map request — a 401 there means the link expired, not the admin
// session, so we leave the admin auth store untouched.
pb.afterSend = (response, data, options?: SendOptions) => {
  const isPublisherRequest = !!(options?.headers as Record<string, string>)?.[
    PB_SECURITY_HEADER_KEY
  ];
  if (response.status === 401 && pb.authStore.record && !isPublisherRequest) {
    // PocketBase refusing a token still in date means the account was disabled
    // or its sessions were cancelled, so its maps go too. They stay after a
    // normal expiry, for working offline, and after a route's own 401 (no
    // status in the body), which is about one map.
    if (
      data?.status === 401 &&
      !isTokenExpired(pb.authStore.token, SLOW_CLOCK_SECONDS)
    ) {
      void clearSavedMaps().catch(() => {});
    }
    pb.authStore.clear();
  }
  return data;
};

// Statuses that indicate a transient failure safe to retry.
// Defined at module level to avoid re-allocating the Set on every withRetry call.
const RETRYABLE_STATUSES = new Set([0, 408, 429]);

/**
 * Returns true for any abort — both PocketBase SDK auto-cancellations
 * (ClientResponseError.isAbort) and native browser AbortController aborts
 * (DOMException with name "AbortError").
 */
const isAbortError = (error: unknown): boolean =>
  !!(error as { isAbort?: boolean })?.isAbort ||
  (error as { name?: string })?.name === "AbortError";

/**
 * Retries transient PocketBase failures with exponential backoff + full jitter.
 * Retries status 0/408/429 and 5xx responses, but never client errors or aborts.
 */
const withRetry = async <T>(
  fn: () => Promise<T>,
  retries = 3,
  baseDelay = 300,
  maxDelay = 10_000
): Promise<T> => {
  const maxAttempts = Math.max(1, retries);
  let lastError: unknown;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error: unknown) {
      lastError = error;
      const status = (error as { status?: number })?.status;
      const isTransient =
        (status !== undefined &&
          RETRYABLE_STATUSES.has(status) &&
          !isAbortError(error)) ||
        (status !== undefined && status >= 500 && status < 600);
      if (!isTransient) throw error;
      if (import.meta.env.DEV) {
        console.warn(
          `[withRetry] transient error (status ${status}), attempt ${attempt + 1}/${maxAttempts}`
        );
      }
      if (attempt < maxAttempts - 1) {
        const backoff = Math.min(baseDelay * 2 ** attempt, maxDelay);
        await new Promise((res) => setTimeout(res, Math.random() * backoff));
      }
    }
  }
  throw lastError;
};

const isUnauthorizedError = (error: unknown): boolean =>
  error instanceof ClientResponseError && error.status === 401;

/**
 * Wraps an async function so that any abort — PocketBase auto-cancellation or
 * native AbortController — is silently swallowed. All other errors are re-thrown.
 *
 * Use this for fire-and-forget fetch functions called from useEffect, where
 * PocketBase may auto-cancel duplicate requests sharing the same requestKey.
 */
const ignoreAbort =
  <TArgs extends unknown[]>(fn: (...args: TArgs) => Promise<unknown>) =>
  async (...args: TArgs): Promise<void> => {
    try {
      await fn(...args);
    } catch (err) {
      if (!isAbortError(err)) throw err;
    }
  };

const authenticateEmailAndPassword = async (
  email: string,
  password: string
) => {
  return pb.collection("users").authWithPassword(email, password, {
    requestKey: `login-${email}`
  });
};

/**
 * Returns null when there is no valid auth session; otherwise returns either the
 * full auth record or the requested string field.
 */
const getUser = (
  field?: "id" | "name" | "email"
): AuthRecord | string | null => {
  const user = pb.authStore?.record;
  if (!user || !pb.authStore.isValid) return null;

  if (field === "id") return user.id || "";
  if (field === "name") return user.name || "";
  if (field === "email") return user.email || "";

  return user;
};

/**
 * Uses the provided email, or falls back to the current user's email.
 */
const requestPasswordReset = async (email?: string) => {
  const requestEmail = email || (getUser("email") as string);
  return pb.collection("users").requestPasswordReset(requestEmail, {
    requestKey: `reset-password-${requestEmail}`
  });
};

const cleanupSession = () => {
  pb.authStore.clear();
};

/**
 * Refreshes auth so returning admins get a rolling session window instead of a
 * fixed expiry counted from their last login.
 */
const refreshAuth = () => {
  return pb.collection("users").authRefresh();
};

const verifyEmail = async (email: string) => {
  return pb.collection("users").requestVerification(email, {
    requestKey: `verify-email-${email}`
  });
};

/**
 * Returns the PocketBase OTP session id needed by authenticateOTP.
 */
const requestOTP = async (email: string) => {
  const result = await pb.collection("users").requestOTP(email, {
    requestKey: `otp-${email}`
  });
  return result.otpId;
};

const confirmPasswordReset = async (
  actionCode: string,
  newPassword: string,
  confirmPassword: string
) => {
  return pb
    .collection("users")
    .confirmPasswordReset(actionCode, newPassword, confirmPassword, {
      requestKey: `reset-password-${actionCode}`
    });
};

const confirmVerification = async (actionCode: string) => {
  return pb.collection("users").confirmVerification(actionCode, {
    requestKey: `verify-email-${actionCode}`
  });
};

const authenticateOTP = async (
  otpSessionId: string,
  otpCode: string,
  mfaId: string
) => {
  return pb.collection("users").authWithOTP(otpSessionId, otpCode, {
    mfaId: mfaId,
    requestKey: `otp-auth-${otpSessionId}`
  });
};

/**
 * Starts the OAuth2 handshake and navigates the current window to the provider.
 *
 * Not the SDK's all-in-one authWithOAuth2(): that waits for the code on a
 * realtime channel and aborts the login the moment it drops, which is every
 * time iOS suspends a home screen web app behind the provider's sign-in UI.
 *
 * Apple answers with a form post, which a page here cannot read, so its reply
 * goes to the backend, which hands it on to the same callback page.
 */
const OAUTH2_BACKEND_RETURN: Record<string, string> = {
  apple: "/auth/apple/callback"
};

const startOAuth2Flow = async (provider: string) => {
  const authMethods = await pb.collection("users").listAuthMethods({
    requestKey: "auth-methods"
  });
  const providerInfo = authMethods.oauth2.providers.find(
    (candidate) => candidate.name === provider
  );
  if (!providerInfo) {
    throw new Error(`Missing or invalid provider "${provider}".`);
  }
  const backendReturn = OAUTH2_BACKEND_RETURN[providerInfo.name];
  const redirectURL = backendReturn
    ? import.meta.env.VITE_POCKETBASE_URL.replace(/\/+$/, "") + backendReturn
    : window.location.origin + OAUTH2_REDIRECT_PATH;
  localStorage.setItem(
    OAUTH2_PENDING_KEY,
    JSON.stringify({
      provider: providerInfo.name,
      state: providerInfo.state,
      codeVerifier: providerInfo.codeVerifier,
      redirectURL
    })
  );
  window.location.assign(providerInfo.authURL + redirectURL);
};

/**
 * Exchanges the provider's authorization code for a session using the handshake
 * parked by startOAuth2Flow. Returns the provider name, or null when no sign-in
 * is in progress — revisiting the callback URL is not a failure.
 *
 * name is what the provider called the person, when it says so only in its
 * reply (Apple, on a first sign-in). It is used for a new account alone.
 */
const completeOAuth2Flow = async (
  code: string,
  state: string,
  name?: string
) => {
  const pending = localStorage.getItem(OAUTH2_PENDING_KEY);
  if (!pending) return null;
  localStorage.removeItem(OAUTH2_PENDING_KEY);
  const {
    provider,
    state: expectedState,
    codeVerifier,
    redirectURL
  } = JSON.parse(pending) as {
    provider: string;
    state: string;
    codeVerifier: string;
    redirectURL: string;
  };
  if (state !== expectedState) throw new Error("State parameters don't match.");
  await pb
    .collection("users")
    .authWithOAuth2Code(
      provider,
      code,
      codeVerifier,
      redirectURL,
      name ? { name } : undefined,
      { requestKey: "oauth2-code" }
    );
  return provider;
};

/**
 * Whether the backend offers sign-in with this provider. A provider is
 * switched on per environment in the backend, so its button follows this and
 * needs no release. Any failure reads as not offered.
 */
const oauth2ProviderOffered = async (provider: string) => {
  try {
    const authMethods = await pb.collection("users").listAuthMethods({
      requestKey: `auth-methods-${provider}`
    });
    return authMethods.oauth2.providers.some(
      (candidate) => candidate.name === provider
    );
  } catch {
    return false;
  }
};

const authListener = (callback: (model: AuthRecord) => void) => {
  const unsub = pb.authStore.onChange((_: string, model: AuthRecord) => {
    callback(model);
  });
  return () => {
    unsub();
  };
};

/**
 * Applies the security header to REST requests only; realtime subscriptions
 * still need headers set manually.
 */
const configureHeader = (token: string) => {
  pb.beforeSend = (url, options) => {
    options.headers = {
      ...options.headers,
      [PB_SECURITY_HEADER_KEY]: token
    };
    return { url, options };
  };
};

const clearHeader = () => {
  pb.beforeSend = undefined;
};

const callFunction = async (functionName: string, options: SendOptions) => {
  const result = await pb.send(functionName, options);
  // After the await, so a throw or abort never fires an event.
  trackRoute(functionName, options.body);
  return result;
};

const createData = async (
  collectionName: string,
  body: Record<string, unknown> | FormData,
  options?: RecordOptions
) => {
  return pb.collection(collectionName).create(body, options);
};

const swallowNotFound = (error: unknown): null => {
  if (error instanceof ClientResponseError && error.status === 404) return null;
  throw error;
};

/**
 * Returns false for aborts and missing records; otherwise re-throws PocketBase errors.
 */
const deleteDataById = async (
  collectionName: string,
  id: string,
  options?: RecordOptions
) => {
  try {
    return await pb.collection(collectionName).delete(id, options);
  } catch (error: unknown) {
    if (
      error instanceof ClientResponseError &&
      (error.isAbort || error.status === 404)
    ) {
      return false;
    }
    throw error;
  }
};

/**
 * Returns null when no record matches; re-throws any other PocketBase error.
 */
const getFirstItemOfList = async (
  collectionName: string,
  query: string,
  options?: RecordListOptions
) => {
  try {
    return await withRetry(() =>
      pb.collection(collectionName).getFirstListItem(query, options)
    );
  } catch (error: unknown) {
    return swallowNotFound(error);
  }
};

const getList = async (collectionName: string, options?: RecordOptions) => {
  return withRetry(() => pb.collection(collectionName).getFullList(options));
};

const getPaginatedList = async (
  collectionName: string,
  page: number,
  perPage: number,
  options?: RecordOptions
) => {
  return withRetry(() =>
    pb.collection(collectionName).getList(page, perPage, {
      skipTotal: true,
      ...options
    })
  );
};

/**
 * Realtime subscriptions do not inherit headers from configureHeader.
 */
const setupRealtimeListener = async (
  collectionName: string,
  callback: (data: RecordSubscription<RecordModel>) => void,
  options?: RecordSubscribeOptions,
  topic = "*"
) => {
  const unsubscribe = await pb
    .collection(collectionName)
    .subscribe(topic, callback, options);
  // Rejects if the SSE client already disconnected.
  return () => void unsubscribe().catch(() => {});
};

/**
 * Returns undefined for aborts; otherwise re-throws PocketBase update errors.
 */
const updateDataById = async (
  collectionName: string,
  id: string,
  body: Record<string, unknown> | FormData,
  options?: RecordOptions
) => {
  try {
    return await withRetry(() =>
      pb.collection(collectionName).update(id, body, options)
    );
  } catch (error: unknown) {
    if (error instanceof ClientResponseError && error.isAbort) {
      return;
    }
    throw error;
  }
};

export {
  pb,
  withRetry,
  getUser,
  requestPasswordReset,
  cleanupSession,
  refreshAuth,
  verifyEmail,
  requestOTP,
  confirmVerification,
  authenticateOTP,
  startOAuth2Flow,
  completeOAuth2Flow,
  oauth2ProviderOffered,
  authListener,
  configureHeader,
  clearHeader,
  callFunction,
  createData,
  deleteDataById,
  getList,
  getPaginatedList,
  setupRealtimeListener,
  updateDataById,
  getFirstItemOfList,
  authenticateEmailAndPassword,
  confirmPasswordReset,
  isAbortError,
  isUnauthorizedError,
  ignoreAbort
};
