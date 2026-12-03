import { NextResponse } from "next/server";
import {
  ADMIN_SESSION_COOKIE,
  createAdminSessionToken,
  getAdminSessionCookieOptions,
  verifyAdminPassword,
} from "@/lib/admin-auth";

type LoginBody = {
  password?: unknown;
};

export async function POST(request: Request) {
  let body: LoginBody;
  try {
    const parsed: unknown = await request.json();
    body =
      parsed && typeof parsed === "object" ? (parsed as LoginBody) : ({} as LoginBody);
  } catch {
    return NextResponse.json({ error: "بدنهٔ درخواست نامعتبر است." }, { status: 400 });
  }

  const password = typeof body.password === "string" ? body.password : "";
  if (!verifyAdminPassword(password)) {
    return NextResponse.json({ error: "رمز عبور نادرست است." }, { status: 401 });
  }

  const token = createAdminSessionToken();
  if (!token) {
    return NextResponse.json(
      { error: "پیکربندی نشست مدیر کامل نیست." },
      { status: 500 },
    );
  }

  const response = NextResponse.json({ ok: true }, { status: 200 });
  response.cookies.set(ADMIN_SESSION_COOKIE, token, getAdminSessionCookieOptions());
  response.headers.set("Cache-Control", "no-store");
  return response;
}
