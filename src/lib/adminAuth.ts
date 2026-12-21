
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/sessionAuth";

interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: "admin";
}

type AdminAuthResult =
  | { user: AdminUser; response?: never }
  | { user: null; response: NextResponse };

export async function requireAdmin(
  token: string | undefined
): Promise<AdminAuthResult> {
  try {
    if (!token) {
      return {
        user: null,
        response: NextResponse.json(
          { success: false, message: "Authentication required." },
          { status: 401 }
        ),
      };
    }

    const dbUser = await getSessionUser(token);

    if (!dbUser) {
      return {
        user: null,
        response: NextResponse.json(
          { success: false, message: "Invalid or expired session." },
          { status: 401 }
        ),
      };
    }

    if (dbUser.role !== "admin") {
      return {
        user: null,
        response: NextResponse.json(
          { success: false, message: "Admin access denied." },
          { status: 403 }
        ),
      };
    }

    return {
      user: {
        id: dbUser.id,
        name: dbUser.name,
        email: dbUser.email,
        role: "admin",
      },
    };
  } catch (error) {
    console.error("Admin authorization error:", error);

    return {
      user: null,
      response: NextResponse.json(
        { success: false, message: "Internal server error." },
        { status: 500 }
      ),
    };
  }
}
