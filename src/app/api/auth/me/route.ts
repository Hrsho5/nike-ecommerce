
import { NextRequest, NextResponse } from "next/server";
import {
  getSessionToken,
  getSessionUser,
} from "@/lib/sessionAuth";

export async function GET(request: NextRequest) {
  try {
    const token = getSessionToken(request);
    const user = await getSessionUser(token);

    if (!user) {
      return NextResponse.json(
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
    }

    return NextResponse.json(
      {
        success: true,
        user,
      },
      {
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
      { status: 500 }
    );
  }
}
