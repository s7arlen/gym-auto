import { NextResponse } from "next/server";
import { isN8nConfigured } from "@/lib/n8nProxy";

export async function GET() {
  return NextResponse.json({
    configured: isN8nConfigured(),
    timestamp: new Date().toISOString(),
  });
}
