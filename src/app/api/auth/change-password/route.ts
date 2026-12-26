
import { NextRequest, NextResponse } from "next/server";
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
    // Prevent cross-origin password-change requests.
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

    // Verify the current authenticated session.
    const token = getSessionToken(request);
    const sessionUser = await getSessionUser(token);

    if (!sessionUser) {
      const response = NextResponse.json(
        {
          success: false,
          message: "Please log in first.",
        },
        { status: 401 }
      );

      clearSessionCookie(response);
      return response;
    }

    const body = await request.json();
    const { currentPassword, newPassword } = body;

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
        { status: 400 }
      );
    }

    if (newPassword.length < 8) {
      return NextResponse.json(
        {
          success: false,
          message: "New password must be at least 8 characters long.",
        },
        { status: 400 }
      );
    }

    if (newPassword.length > 128) {
      return NextResponse.json(
        {
          success: false,
          message: "New password must not exceed 128 characters.",
        },
        { status: 400 }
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
        { status: 404 }
      );

      clearSessionCookie(response);
      return response;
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
        { status: 400 }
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
          message: "New password must be different from your current password.",
        },
        { status: 400 }
      );
    }

    // Hash the new password.
    const newPasswordHash = await bcrypt.hash(newPassword, 12);

    // Revoke every active session belonging to this account.
    // If the password update subsequently fails, the account
    // remains secure, although the user will need to log in again.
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

    clearSessionCookie(response);

    return response;
  } catch (error) {
    console.error("Change password API error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to change password. Please try again.",
      },
      { status: 500 }
    );
  }
}
