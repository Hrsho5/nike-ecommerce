
import { NextRequest, NextResponse } from "next/server";
import { isValidRequestOrigin } from "@/lib/requestOrigin";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import {
  clearSessionCookie,
  getSessionToken,
  getSessionUser,
} from "@/lib/sessionAuth";
import User from "@/models/User";
import Session from "@/models/Session";

export async function POST(request: NextRequest) {
  try {
    // Prevent cross-origin password changes.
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

    // Verify the current authenticated session.
    const token = getSessionToken(request);
    const sessionUser = await getSessionUser(token);

    if (!sessionUser) {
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

      return clearSessionCookie(response);
    }

    // Safely parse the request body.
    const body: unknown = await request.json().catch(() => null);

    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body)
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid request body.",
        },
        {
          status: 400,
          headers: {
            "Cache-Control": "no-store",
          },
        }
      );
    }

    const { currentPassword, newPassword } = body as {
      currentPassword?: unknown;
      newPassword?: unknown;
    };

    // Validate the supplied passwords.
    if (
      typeof currentPassword !== "string" ||
      typeof newPassword !== "string" ||
      !currentPassword ||
      !newPassword
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Please provide both passwords.",
        },
        {
          status: 400,
          headers: {
            "Cache-Control": "no-store",
          },
        }
      );
    }

    if (
      currentPassword.length > 128 ||
      newPassword.length < 8 ||
      newPassword.length > 128
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Password must contain 8 to 128 characters.",
        },
        {
          status: 400,
          headers: {
            "Cache-Control": "no-store",
          },
        }
      );
    }

    await connectDB();

    const user = await User.findById(sessionUser.id);

    if (!user) {
      const response = NextResponse.json(
        {
          success: false,
          message: "User account not found.",
        },
        {
          status: 404,
          headers: {
            "Cache-Control": "no-store",
          },
        }
      );

      return clearSessionCookie(response);
    }

    // Verify the current password.
    const passwordMatches = await bcrypt.compare(
      currentPassword,
      user.passwordHash
    );

    if (!passwordMatches) {
      return NextResponse.json(
        {
          success: false,
          message: "Current password is incorrect.",
        },
        {
          status: 400,
          headers: {
            "Cache-Control": "no-store",
          },
        }
      );
    }

    // Prevent users from reusing their current password.
    const samePassword = await bcrypt.compare(
      newPassword,
      user.passwordHash
    );

    if (samePassword) {
      return NextResponse.json(
        {
          success: false,
          message:
            "New password must be different from your current password.",
        },
        {
          status: 400,
          headers: {
            "Cache-Control": "no-store",
          },
        }
      );
    }

    // Hash the new password.
    const newPasswordHash = await bcrypt.hash(newPassword, 12);

    // Revoke every active session belonging to this account.
    // This intentionally happens before saving the new password.
    // If saving fails, the user must log in again, but old sessions
    // cannot remain active with potentially compromised credentials.
    await Session.deleteMany({
      userId: user._id,
    });

    user.passwordHash = newPasswordHash;
    await user.save();

    // Clear the current browser's authentication cookie.
    const response = NextResponse.json(
      {
        success: true,
        message:
          "Password changed successfully. Please log in again.",
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );

    return clearSessionCookie(response);
  } catch (error) {
    console.error("Change password API error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to change password. Please try again.",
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
