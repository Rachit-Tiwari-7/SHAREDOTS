import { NextResponse } from "next/server";
import { getHostTelemetrySnapshot } from "@/lib/hostTelemetryCollector";

export const dynamic = "force-dynamic";

export async function GET() {
  const snapshot = await getHostTelemetrySnapshot();
  return NextResponse.json(snapshot);
}
