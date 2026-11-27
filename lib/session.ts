import { createHmac, timingSafeEqual } from "crypto";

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

export function getSessionUserId(request: Request): number | null {
  const raw = request.headers.get("cookie") ?? "";
  const match = raw.match(new RegExp(`${COOKIE}=([^;]+)`));
  return match ? verify(match[1]) : null;
}
