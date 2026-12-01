import { NextResponse, type NextRequest } from "next/server";
import { getSessionProfile } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const hasAuthCookie = request.cookies.getAll().some((c) => c.name.startsWith("sb-"));
  if (!hasAuthCookie) {
    return NextResponse.json({ user: null, isAdmin: false });
  }
  const { user, isAdmin } = await getSessionProfile();
  return NextResponse.json({
    user: user ? { id: user.id } : null,
    isAdmin,
  });
}
