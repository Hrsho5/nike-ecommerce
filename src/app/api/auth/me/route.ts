
import { NextRequest, NextResponse } from "next/server";
import {
  clearSessionCookie,
  getSessionToken,
  getSessionUser,
} from "@/lib/sessionAuth";

export async function GET(request: NextRequest) {
  try {
    // Read the shared HttpOnly cookie.
    const token = getSessionToken(request);
    const user = await getSessionUser(token);

    if (!user) {
      const response = NextResponse.json(
        {
          success: false,
          message: "Please log in first.",
        },
        {
          status: 401,
          headers: {
            "Cache-Control": "no-store",
          },
        }
      );

      // Remove an invalid or expired cookie.
      return clearSessionCookie(response);
    }

    return NextResponse.json(
      {
        success: true,
        user,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("Auth check error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to verify your session.",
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
