/**
 * Public, build-time configuration.
 * Only NEXT_PUBLIC_* values are exposed to the browser, and none of them are secrets.
 */

const rawUseMock = process.env.NEXT_PUBLIC_USE_MOCK;
const rawApiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL;

/** Mock mode is the default. Set NEXT_PUBLIC_USE_MOCK=false to use the REST layer. */
export const USE_MOCK = rawUseMock !== "false";

/** Base URL for the REST backend, without a trailing slash. */
export const API_BASE_URL = (rawApiBaseUrl ?? "").trim().replace(/\/+$/, "");

/** True when the app is running against the in-browser mock service layer. */
export const IS_MOCK_MODE = USE_MOCK;
