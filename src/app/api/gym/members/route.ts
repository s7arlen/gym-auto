import { NextRequest } from "next/server";
import { proxyToN8n } from "@/lib/n8nProxy";

export async function GET(request: NextRequest) {
  const path =
    request.nextUrl.searchParams.get("path") || "/webhook/zeus-members";
  return proxyToN8n({ path, method: "GET" });
}
