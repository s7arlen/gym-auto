import { NextRequest, NextResponse } from "next/server";

const ALLOWED_WEBHOOK_PREFIX = /^\/webhook(-test)?\/[a-zA-Z0-9/_-]+$/;

export function isN8nConfigured(): boolean {
  return Boolean(process.env.N8N_WEBHOOK_BASE_URL?.trim());
}

/**
 * Proxies a request from Next.js API routes to the configured n8n instance,
 * keeping base URL and auth headers strictly server-side.
 */
export async function proxyToN8n(options: {
  path: string;
  method: "GET" | "POST";
  body?: unknown;
}): Promise<NextResponse> {
  const baseUrl = process.env.N8N_WEBHOOK_BASE_URL?.trim().replace(/\/+$/, "");
  if (!baseUrl) {
    return NextResponse.json(
      {
        error: "n8n_not_configured",
        message:
          "N8N_WEBHOOK_BASE_URL is not configured in .env.local. Switch to Demo Mode or configure your n8n server URL.",
      },
      { status: 503 }
    );
  }

  const normalizedPath = options.path.startsWith("/")
    ? options.path
    : `/${options.path}`;

  if (!ALLOWED_WEBHOOK_PREFIX.test(normalizedPath)) {
    return NextResponse.json(
      {
        error: "invalid_webhook_path",
        message: "Webhook path must start with /webhook/ or /webhook-test/.",
      },
      { status: 400 }
    );
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  const authName = process.env.N8N_WEBHOOK_AUTH_HEADER_NAME?.trim();
  const authValue = process.env.N8N_WEBHOOK_AUTH_HEADER_VALUE?.trim();
  if (authName && authValue) {
    headers[authName] = authValue;
  }

  try {
    const res = await fetch(`${baseUrl}${normalizedPath}`, {
      method: options.method,
      headers,
      body: options.method === "POST" ? JSON.stringify(options.body ?? {}) : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });

    const text = await res.text();
    let payload: unknown = {};
    try {
      payload = text ? JSON.parse(text) : {};
    } catch {
      payload = { raw: text };
    }

    if (!res.ok) {
      return NextResponse.json(
        {
          error: "upstream_error",
          message: `n8n webhook returned HTTP ${res.status}`,
          details: payload,
        },
        { status: 502 }
      );
    }

    return NextResponse.json(payload, { status: 200 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to reach n8n webhook";
    return NextResponse.json(
      {
        error: "upstream_unreachable",
        message,
      },
      { status: 502 }
    );
  }
}

/**
 * Shared handler for POST BFF routes that forward validated JSON payloads to n8n.
 */
export async function handleWebhookPost(
  request: NextRequest,
  defaultPath: string
): Promise<NextResponse> {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json(
      { error: "validation_error", message: "Invalid JSON payload." },
      { status: 400 }
    );
  }
  const { webhookPath, ...payload } = body as Record<string, unknown>;
  const path =
    typeof webhookPath === "string" && webhookPath ? webhookPath : defaultPath;
  return proxyToN8n({ path, method: "POST", body: payload });
}
