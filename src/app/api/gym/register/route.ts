import { NextRequest } from "next/server";
import { handleWebhookPost } from "@/lib/n8nProxy";

export async function POST(request: NextRequest) {
  return handleWebhookPost(request, "/webhook/zeus-register");
}
