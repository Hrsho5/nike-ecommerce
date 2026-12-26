
import { NextRequest, NextResponse } from "next/server";
import { randomBytes, createHash } from "crypto";
import { connectDB } from "@/lib/db";
import Session from "@/models/Session";
import User from "@/models/User";

const ABSOLUTE_SESSION_DURATION =
  30 * 24 * 60 * 60 * 1000;

const INACTIVITY_SESSION_DURATION =
  7 * 24 * 60 * 60 * 1000;

export const SESSION_COOKIE_NAME = "nike_session";

export function hashSessionToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function getSessionExpiry(
  now: Date,
  absoluteExpiresAt: Date
) {
  const inactivityExpiry =
    now.getTime() + INACTIVITY_SESSION_DURATION;

  return new Date(
    Math.min(
      inactivityExpiry,
      absoluteExpiresAt.getTime()
    )
  );
}

export async function createSession(userId: string) {
  await connectDB();

  const now = new Date();

  // Generate a cryptographically secure session credential.
  const token = randomBytes(32).toString("hex");

  const absoluteExpiresAt = new Date(
    now.getTime() + ABSOLUTE_SESSION_DURATION
  );

  const expiresAt = getSessionExpiry(
    now,
    absoluteExpiresAt
  );

  await Session.create({
    tokenHash: hashSessionToken(token),
    userId,
    lastActivityAt: now,
    absoluteExpiresAt,
    expiresAt,
  });

  return {
    token,
    expiresAt: absoluteExpiresAt,
  };
}

export async function getSessionUser(
  token: string | undefined
) {
  if (!token) return null;

  await connectDB();

  const now = new Date();

  // Validate the session and refresh its inactivity expiry.
  // Legacy sessions without absoluteExpiresAt are rejected.
  const session = await Session.findOneAndUpdate(
    {
      tokenHash: hashSessionToken(token),
      expiresAt: { $gt: now },
      absoluteExpiresAt: { $gt: now },
    },
    {
      $set: {
        lastActivityAt: now,
      },
      $max: {
        expiresAt: new Date(
          now.getTime() + INACTIVITY_SESSION_DURATION
        ),
      },
    },
    {
      new: true,
      runValidators: true,
    }
  );

  if (!session) return null;

  // Never allow the inactivity expiry to exceed
  // the session's absolute expiry.
  const correctExpiry = getSessionExpiry(
    now,
    session.absoluteExpiresAt
  );

  if (
    session.expiresAt.getTime() !==
    correctExpiry.getTime()
  ) {
    session.expiresAt = correctExpiry;
    await session.save();
  }

  const user = await User.findById(session.userId).select(
    "name email role createdAt"
  );

  if (!user) return null;

  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt
      ? new Date(user.createdAt).toISOString()
      : null,
  };
}

// Read the shared HttpOnly cookie instead of a Bearer token.
export function getSessionToken(request: NextRequest) {
  return (
    request.cookies.get(SESSION_COOKIE_NAME)?.value ||
    undefined
  );
}

// Set the shared browser session cookie.
export function setSessionCookie(
  response: NextResponse,
  token: string,
  expiresAt: Date
) {
  const maxAge = Math.max(
    0,
    Math.floor(
      (expiresAt.getTime() - Date.now()) / 1000
    )
  );

  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
    maxAge,
  });

  return response;
}

// Clear the shared browser session cookie.
export function clearSessionCookie(
  response: NextResponse
) {
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: new Date(0),
    maxAge: 0,
  });

  return response;
}

export async function revokeSession(
  token: string | undefined
) {
  if (!token) return;

  await connectDB();

  await Session.deleteOne({
    tokenHash: hashSessionToken(token),
  });
}

export function unauthorizedResponse(
  message = "Please log in first."
) {
  return NextResponse.json(
    {
      success: false,
      message,
    },
    { status: 401 }
  );
}
