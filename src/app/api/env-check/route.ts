import { NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

  let urlHost: string | null = null;
  try {
    urlHost = url ? new URL(url).host : null;
  } catch {
    urlHost = null;
  }

  const anonKeyHint = key ? `${key.slice(0, 12)}...${key.slice(-6)}` : null;

  const envFilePath = join(process.cwd(), ".env.local");
  let fileExists = false;
  let fileSize = 0;
  let fileEncoding: "utf8" | "utf8-bom" | "utf16le" | "unknown" = "unknown";
  let fileHasUrl = false;
  let fileHasAnonKey = false;
  let fileUrlHost: string | null = null;
  let fileAnonKeyHint: string | null = null;
  try {
    const buf = await readFile(envFilePath);
    fileExists = true;
    fileSize = buf.byteLength;
    const isUtf8Bom =
      buf.byteLength >= 3 &&
      buf[0] === 0xef &&
      buf[1] === 0xbb &&
      buf[2] === 0xbf;
    const isUtf16LeBom = buf.byteLength >= 2 && buf[0] === 0xff && buf[1] === 0xfe;
    if (isUtf16LeBom) fileEncoding = "utf16le";
    else if (isUtf8Bom) fileEncoding = "utf8-bom";
    else fileEncoding = "utf8";

    const text = isUtf16LeBom
      ? buf.toString("utf16le")
      : isUtf8Bom
        ? buf.subarray(3).toString("utf8")
        : buf.toString("utf8");

    const map = new Map<string, string>();
    for (const rawLine of text.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line) continue;
      if (line.startsWith("#")) continue;
      const eq = line.indexOf("=");
      if (eq <= 0) continue;
      const k = line.slice(0, eq).trim();
      const v = line.slice(eq + 1).trim();
      if (!k) continue;
      map.set(k, v);
    }

    const fUrl = map.get("NEXT_PUBLIC_SUPABASE_URL") ?? "";
    const fKey = map.get("NEXT_PUBLIC_SUPABASE_ANON_KEY") ?? "";
    fileHasUrl = Boolean(fUrl);
    fileHasAnonKey = Boolean(fKey);
    try {
      fileUrlHost = fUrl ? new URL(fUrl).host : null;
    } catch {
      fileUrlHost = null;
    }
    fileAnonKeyHint = fKey ? `${fKey.slice(0, 12)}...${fKey.slice(-6)}` : null;
  } catch {
    fileExists = false;
  }

  return NextResponse.json({
    hasUrl: Boolean(url),
    hasAnonKey: Boolean(key),
    urlHost,
    anonKeyHint,
    cwd: process.cwd(),
    envFilePath,
    envFile: {
      exists: fileExists,
      size: fileSize,
      encoding: fileEncoding,
      hasUrl: fileHasUrl,
      hasAnonKey: fileHasAnonKey,
      urlHost: fileUrlHost,
      anonKeyHint: fileAnonKeyHint,
    },
  });
}
