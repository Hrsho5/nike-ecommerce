
import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import {
  createSession,
  getSessionToken,
  revokeSession,
  setSessionCookie,
} from "@/lib/sessionAuth";

function isValidRequestOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");

  if (!origin) {
    return false;
  }

  try {
    // Use the public host and protocol forwarded by the hosting proxy.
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
    // Reject requests originating from another website.
    if (!isValidRequestOrigin(request)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid request origin.",
        },
        { status: 403 }
      );
    }

    const body = await request.json();

    const { email, password } = body;

    if (!email || !password) {
      return NextResponse.json(
        {
          success: false,
          message: "Email and password are required.",
        },
        { status: 400 }
      );
    }

    if (
      typeof email !== "string" ||
      typeof password !== "string"
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid input.",
        },
        { status: 400 }
      );
    }

    const normalizedEmail = email.trim().toLowerCase();

    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Please enter a valid email address.",
        },
        { status: 400 }
      );
    }

    await connectDB();

    // Find the existing account.
    const user = await User.findOne({
      email: normalizedEmail,
    });

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid email or password.",
        },
        { status: 401 }
      );
    }

    // Verify the supplied password against the stored hash.
    const passwordMatches = await bcrypt.compare(
      password,
      user.passwordHash
    );

    if (!passwordMatches) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid email or password.",
        },
        { status: 401 }
      );
    }

    // Create a new session for the authenticated account.
    const session = await createSession(user._id.toString());

    // Revoke the previous session belonging to this browser.
    const previousToken = getSessionToken(request);

    if (previousToken) {
      await revokeSession(previousToken);
    }

    const response = NextResponse.json(
      {
        success: true,
        message: "Login successful.",
        user: {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          role: user.role,
        },
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );

    // Store the session credential in an HttpOnly cookie.
    return setSessionCookie(
      response,
      session.token,
      session.expiresAt
    );
  } catch (error) {
    console.error("Login API error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Something went wrong. Please try again.",
      },
      { status: 500 }
    );
  }
}
