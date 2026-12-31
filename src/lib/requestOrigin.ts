
import { NextRequest } from "next/server";

/**
 * Validates the Origin header for cookie-authenticated,
 * state-changing requests.
 *
 * Production uses APP_ORIGIN as the trusted public origin.
 * Development uses the local request origin.
 */
export function isValidRequestOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");

  if (!origin) {
    return false;
  }

  try {
    const requestOrigin = new URL(origin);

    // Origin headers must contain an origin only.
    if (
      requestOrigin.username ||
      requestOrigin.password ||
      requestOrigin.pathname !== "/" ||
      requestOrigin.search ||
      requestOrigin.hash
    ) {
      return false;
    }

    let expectedOrigin: string;

    if (process.env.NODE_ENV === "production") {
      const configuredOrigin = process.env.APP_ORIGIN?.trim();

      // Fail closed if the production origin is not configured.
      if (!configuredOrigin) {
        return false;
      }

      const parsedConfiguredOrigin = new URL(configuredOrigin);

      if (
        parsedConfiguredOrigin.protocol !== "https:" ||
        parsedConfiguredOrigin.username ||
        parsedConfiguredOrigin.password ||
        parsedConfiguredOrigin.pathname !== "/" ||
        parsedConfiguredOrigin.search ||
        parsedConfiguredOrigin.hash
      ) {
        return false;
      }

      expectedOrigin = parsedConfiguredOrigin.origin;
    } else {
      expectedOrigin = request.nextUrl.origin;
    }

    return requestOrigin.origin === expectedOrigin;
  } catch {
    return false;
  }
}
