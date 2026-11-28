import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { connection } from "next/server";

const SECRET = process.env.AUTH_SECRET ?? "dev-secret";
const COOKIE = "session";

function sign(userId: number) {
  const payload = `${userId}.${Date.now()}`;
  const sig = createHmac("sha256", SECRET).update(payload).digest("hex");
  return `${payload}.${sig}`;
}

function verify(token: string): number | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [userId, ts, sig] = parts;
  const expected = createHmac("sha256", SECRET).update(`${userId}.${ts}`).digest("hex");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  return parseInt(userId, 10);
}

export function createSessionCookie(userId: number) {
  return {
    name: COOKIE,
    value: sign(userId),
    options: {
      httpOnly: true,
      sameSite: "lax" as const,
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    },
  };
}

// для route handlers (/api/...): cookie читается из request
export function getSessionUserId(request: Request): number | null {
  const raw = request.headers.get("cookie") ?? "";
  const match = raw.match(new RegExp(`${COOKIE}=([^;]+)`));
  return match ? verify(match[1]) : null;
}

// для серверных компонентов (страниц): cookie читается через next/headers
export async function getCurrentUserId(): Promise<number | null> {
  await connection(); // страница зависит от запроса — не пререндерить
  const store = await cookies();
  const raw = store.get(COOKIE)?.value;
  return raw ? verify(raw) : null;
}
