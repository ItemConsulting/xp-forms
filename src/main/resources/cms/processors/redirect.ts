import type { Request, Response } from "@enonic-types/core";

export const HEADER_KEY_REDIRECT = "x-redirect";

/**
 * XP ignores the status of a part's response, so a part sets the status of the page with this header instead.
 * Turbo only renders a form response with errors when the status is an error status.
 * Parts only set it for error statuses, so a part rendering normally never overrides the page's status.
 */
export const HEADER_KEY_STATUS = "x-status";

const INTERNAL_HEADERS = [HEADER_KEY_REDIRECT, HEADER_KEY_STATUS];

export function responseProcessor(_req: Request, res: Response): Response {
  const redirectUrl = res.headers?.[HEADER_KEY_REDIRECT];
  const partStatus = parseInt(String(res.headers?.[HEADER_KEY_STATUS]), 10);
  const headers = withoutInternalHeaders(res.headers);

  if (typeof redirectUrl === "string") {
    return {
      ...res,
      headers,
      status: 303,
      redirect: redirectUrl,
    };
  }

  return {
    ...res,
    headers,
    status: getPageStatus(res.status, partStatus),
  };
}

/** Keeps the higher status, so a part can't hide an error status (e.g. 404) set by the page controller */
function getPageStatus(pageStatus: number | undefined, partStatus: number): number {
  const status = pageStatus ?? 200;
  // NaN when there is no header
  return partStatus > status ? partStatus : status;
}

function withoutInternalHeaders(headers: Response["headers"]): Response["headers"] {
  return headers
    ? Object.keys(headers)
        .filter((key) => INTERNAL_HEADERS.indexOf(key.toLowerCase()) === -1)
        .reduce((acc, key) => ({ ...acc, [key]: headers[key] }), {} as NonNullable<Response["headers"]>)
    : headers;
}
