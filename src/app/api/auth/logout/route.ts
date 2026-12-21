
import { NextRequest, NextResponse } from "next/server";
import {
  getSessionToken,
  revokeSession,
} from "@/lib/sessionAuth";

export async function POST(request: NextRequest) {
  try {
    const token = getSessionToken(request);

    await revokeSession(token);

    return NextResponse.json(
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
