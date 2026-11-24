import { NextRequest, NextResponse } from "next/server";
import { getLastAiProvider, setLastAiProvider } from "@/lib/openrouter";
import { POST as generateName } from "../generate-name/route";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(req: NextRequest) {
  const secret = process.env.AI_HEALTH_SECRET;
  if (!secret || req.headers.get("x-ai-health-secret") !== secret) {
    return new NextResponse(null, { status: 404 });
  }

  const started = Date.now();
  try {
    setLastAiProvider(null);
    const res = await generateName(
      new NextRequest(new URL("/api/generate-name", req.url), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: "Reply with the single word ok" }),
      })
    );
    const data = await res.json();
    const provider = getLastAiProvider();
    const ms = Date.now() - started;
    if (!provider) {
      return NextResponse.json(
        { ok: false, error: "No AI provider answered; route returned its template fallback", ms },
        { status: 502, headers: { "Cache-Control": "no-store" } }
      );
    }
    return NextResponse.json(
      { ok: true, provider, ms, sample: String(data?.name ?? "").slice(0, 40) },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : String(err), ms: Date.now() - started },
      { status: 502, headers: { "Cache-Control": "no-store" } }
    );
  }
}
