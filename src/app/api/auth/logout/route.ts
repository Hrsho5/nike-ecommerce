
import { NextRequest, NextResponse } from "next/server";
import {
  clearSessionCookie,
  getSessionToken,
  revokeSession,
} from "@/lib/sessionAuth";

function isValidRequestOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");

  if (!origin) {
    return false;
  }

  try {
    const forwardedHost = request.headers
      .get("x-forwarded-host")
      ?.split(",")[0]
      .trim();

    const host =
      forwardedHost || request.headers.get("host");

    const forwardedProtocol = request.headers
      .get("x-forwarded-proto")
      ?.split(",")[0]
      .trim();

    const protocol =
      forwardedProtocol || request.nextUrl.protocol.replace(":", "");

    if (!host || !protocol) {
      return false;
    }

    const expectedOrigin = new URL(`${protocol}://${host}`).origin;
    const requestOrigin = new URL(origin).origin;

    return requestOrigin === expectedOrigin;
  } catch {
    return false;
  }
}

export async function POST(request: NextRequest) {
  try {
    // Prevent cross-origin logout requests.
    if (!isValidRequestOrigin(request)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid request origin.",
        },
        { status: 403 }
      );
    }

    const token = getSessionToken(request);

    try {
      // Revoke the current browser's database session.
      await revokeSession(token);
    } catch (error) {
      console.error("Session revocation error:", error);

      const response = NextResponse.json(
        {
          success: false,
          message: "Unable to complete logout. Please try again.",
        },
        {
          status: 500,
          headers: {
            "Cache-Control": "no-store",
          },
        }
      );

      // Clear the browser cookie even if session revocation fails.
      clearSessionCookie(response);

      return response;
    }

    const response = NextResponse.json(
      {
        success: true,
        message: "Logged out successfully.",
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );

    // Remove the browser's shared authentication cookie.
    clearSessionCookie(response);

    return response;
  } catch (error) {
    console.error("Logout API error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to log out. Please try again.",
      },
      { status: 500 }
    );
  }
}
