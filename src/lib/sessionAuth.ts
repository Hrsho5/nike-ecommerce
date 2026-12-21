
import { NextRequest, NextResponse } from "next/server";
import { randomBytes, createHash } from "crypto";
import { connectDB } from "@/lib/db";
import Session from "@/models/Session";
import User from "@/models/User";

const SESSION_DURATION = 7 * 24 * 60 * 60 * 1000;

export function hashSessionToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function createSession(userId: string) {
  await connectDB();

  // Generate a unique credential for this browser tab.
  const token = randomBytes(32).toString("hex");

  const expiresAt = new Date(Date.now() + SESSION_DURATION);

  await Session.create({
    tokenHash: hashSessionToken(token),
    userId,
    expiresAt,
  });

  return {
    token,
    expiresAt,
  };
}

export async function getSessionUser(token: string | undefined) {
  if (!token) return null;

  await connectDB();

  const session = await Session.findOne({
    tokenHash: hashSessionToken(token),
    expiresAt: { $gt: new Date() },
  });

  if (!session) return null;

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

export function getSessionToken(request: NextRequest) {
  const authorization = request.headers.get("authorization");

  if (!authorization?.startsWith("Bearer ")) {
    return undefined;
  }

  return authorization.slice(7).trim() || undefined;
}

export async function revokeSession(token: string | undefined) {
  if (!token) return;

  await connectDB();

  await Session.deleteOne({
    tokenHash: hashSessionToken(token),
  });
}

export function unauthorizedResponse(message = "Please log in first.") {
  return NextResponse.json(
    {
      success: false,
      message,
    },
    { status: 401 }
  );
}
