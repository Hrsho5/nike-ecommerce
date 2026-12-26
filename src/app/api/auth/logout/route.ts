
import { NextRequest, NextResponse } from "next/server";
import {
  clearSessionCookie,
  getSessionToken,
  revokeSession,
} from "@/lib/sessionAuth";

export async function POST(request: NextRequest) {
  try {
    // Prevent cross-origin logout requests.
    const origin = request.headers.get("origin");

    if (!origin || origin !== request.nextUrl.origin) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid request origin.",
        },
        { status: 403 }
      );
    }

    const token = getSessionToken(request);

    // Revoke the current browser's database session.
    await revokeSession(token);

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
