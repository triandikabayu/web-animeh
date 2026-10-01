import crypto from "crypto";

// Secret untuk menandatangani URL stream. Fallback berantai agar jalan
// out-of-the-box di lokal maupun container (NEXTAUTH_SECRET sudah selalu ada).
const SECRET =
  process.env.STREAM_SECRET || process.env.NEXTAUTH_SECRET || "anistream-dev-secret";

// Token berlaku 6 jam — lebih lama dari cache sources (2 jam) supaya
// URL yang tersimpan di Redis tetap valid sampai cache-nya diperbarui.
const TOKEN_TTL = 6 * 60 * 60;

function hmac(payload: string): string {
  return crypto.createHmac("sha256", SECRET).update(payload).digest("hex").slice(0, 32);
}

/**
 * Bungkus upstream URL (m3u8/subtitle) jadi URL proxy bertanda tangan.
 * Proxy hanya menerima URL bertanda tangan valid → CDN boleh rotasi ke
 * domain mana pun tanpa update allowlist, dan tetap anti open-proxy.
 */
export function signedStreamUrl(upstream: string, referer?: string): string {
  const exp = Math.floor(Date.now() / 1000) + TOKEN_TTL;
  const sig = hmac(`${upstream}|${referer ?? ""}|${exp}`);
  const params = new URLSearchParams({ u: upstream });
  if (referer) params.set("r", referer);
  params.set("e", String(exp));
  params.set("s", sig);
  return `/api/v1/stream?${params.toString()}`;
}

export function verifyStreamSignature(
  upstream: string,
  referer: string | null,
  exp: string | null,
  sig: string | null
): boolean {
  if (!exp || !sig) return false;
  const expNum = Number(exp);
  if (!Number.isFinite(expNum) || expNum < Math.floor(Date.now() / 1000)) return false;
  const expected = Buffer.from(hmac(`${upstream}|${referer ?? ""}|${expNum}`));
  const given = Buffer.from(sig);
  return expected.length === given.length && crypto.timingSafeEqual(expected, given);
}
