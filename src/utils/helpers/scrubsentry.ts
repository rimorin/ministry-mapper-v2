import type { Breadcrumb, ErrorEvent } from "@sentry/react";
import { ClientResponseError } from "pocketbase";

// An ended session (401) or a request without credentials is not a bug; any
// other refusal is.
export const isExpectedAuthError = (error: unknown): boolean =>
  error instanceof ClientResponseError &&
  (error.status === 401 ||
    (error.status === 403 && error.message.startsWith("Auth required")));

// A share link's id is in /map/:id and in its assignment record's path.
const LINK_ID_IN_PATH =
  /(\/map\/|\/assignments\/records\/)[A-Za-z0-9]{15,25}\b/g;

export const scrubUrl = (url: string): string =>
  url.split(/[?#]/)[0].replace(LINK_ID_IN_PATH, "$1:id");

const URL_KEYS = ["url", "from", "to"];

export const scrubBreadcrumb = (breadcrumb: Breadcrumb): Breadcrumb => {
  const data = breadcrumb.data;
  if (data) {
    for (const key of URL_KEYS) {
      if (typeof data[key] === "string") data[key] = scrubUrl(data[key]);
    }
  }
  return breadcrumb;
};

export const scrubEvent = (event: ErrorEvent): ErrorEvent => {
  const request = event.request;
  if (request) {
    if (request.url) request.url = scrubUrl(request.url);
    delete request.query_string;
    const headers = request.headers;
    if (headers) {
      for (const name of Object.keys(headers)) {
        if (name.toLowerCase() === "referer") {
          headers[name] = scrubUrl(headers[name]);
        }
      }
    }
  }
  return event;
};
