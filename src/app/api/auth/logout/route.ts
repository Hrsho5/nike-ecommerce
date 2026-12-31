
import { NextRequest, NextResponse } from "next/server";
import { isValidRequestOrigin } from "@/lib/requestOrigin";
import {
  clearSessionCookie,
  getSessionToken,
  revokeSession,
} from "@/lib/sessionAuth";

export async function POST(request: NextRequest) {
  try {
    // Prevent cross-origin logout requests.
    if (!isValidRequestOrigin(request)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid request origin.",
        },
        {
          status: 403,
          headers: {
            "Cache-Control": "no-store",
          },
        }
      );
    }

    const token = getSessionToken(request);

    // Revoke the current browser's database session.
    // If revocation fails, retain the cookie so logout can be retried.
    try {
      await revokeSession(token);
    } catch (error) {
      console.error("Session revocation error:", error);

      return NextResponse.json(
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
    }

    const response = NextResponse.json(
      {
        success: true,
        message: "Logged out successfully.",
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );

    // Remove the browser's shared authentication cookie.
    return clearSessionCookie(response);
  } catch (error) {
    console.error("Logout API error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to log out. Please try again.",
      },
      {
        status: 500,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  }
}
