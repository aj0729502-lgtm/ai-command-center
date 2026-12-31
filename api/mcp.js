const APP_URL = "https://lumina-360-aj0729502-3208.vercel.app/app/";
const SITE_URL = "https://lumina-360-aj0729502-3208.vercel.app/";

const tools = [
  {
    name: "lumina360_overview",
    annotations: { readOnlyHint: true, openWorldHint: false, destructiveHint: false },
    description: "Get verified public information about Lumina 360 and links to its web workspace. Does not access private user accounts or camera feeds.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false }
  },
  {
    name: "lumina360_live_status",
    annotations: { readOnlyHint: true, openWorldHint: true, destructiveHint: false },
    description: "Check the public Lumina 360 website health endpoint and report service configuration booleans. Does not expose secrets or private account data.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false }
  },
  {
    name: "lumina360_diagnose",
    annotations: { readOnlyHint: true, openWorldHint: true, destructiveHint: false },
    description: "Run safe read-only public smoke checks for the Lumina 360 website, workspace route, AI endpoint protection and configuration flags. Does not read private data, inspect secrets, or modify anything.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false }
  },
  {
    name: "lumina360_campaign_brief",
    annotations: { readOnlyHint: true, openWorldHint: false, destructiveHint: false },
    description: "Create a practical campaign brief template for a user's brand. This is a planning aid only; it does not publish content, connect accounts, or access private data.",
    inputSchema: {
      type: "object",
      properties: {
        brand: { type: "string", description: "Brand or project name", maxLength: 100 },
        goal: { type: "string", description: "Primary campaign goal", maxLength: 300 },
        audience: { type: "string", description: "Intended audience", maxLength: 300 },
        platforms: { type: "array", items: { type: "string", maxLength: 40 }, maxItems: 8 },
        duration_days: { type: "integer", minimum: 1, maximum: 90 }
      },
      required: ["brand", "goal", "audience"],
      additionalProperties: false
    }
  }
];

function reply(res, id, result, status = 200) {
  res.status(status).setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  return res.end(JSON.stringify({ jsonrpc: "2.0", id: id ?? null, result }));
}
function fail(res, id, code, message, status = 200) {
  res.status(status).setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  return res.end(JSON.stringify({ jsonrpc: "2.0", id: id ?? null, error: { code, message } }));
}
function textResult(text) {
  return { content: [{ type: "text", text }], structuredContent: { text } };
}
module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "content-type, mcp-session-id, last-event-id");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST, OPTIONS");
    return res.status(405).json({ error: "Use POST with a JSON-RPC request." });
  }
  const body = req.body && typeof req.body === "object" ? req.body : {};
  const { id, method, params = {} } = body;
  if (body.jsonrpc !== "2.0" || typeof method !== "string") return fail(res, id, -32600, "Invalid JSON-RPC request.");
  if (method === "notifications/initialized") return res.status(202).end();
  if (method === "initialize") {
    return reply(res, id, {
      protocolVersion: "2025-03-26",
      capabilities: { tools: {} },
      serverInfo: { name: "lumina-360", version: "1.0.3" },
      instructions: "Lumina 360 public companion. Only public product information and non-sensitive campaign planning tools are available. Private accounts, camera feeds, credentials, publishing and billing are not exposed."
    });
  }
  if (method === "ping") return reply(res, id, {});
  if (method === "tools/list") return reply(res, id, { tools });
  if (method !== "tools/call") return fail(res, id, -32601, "Method not found.");
  const name = params.name;
  const args = params.arguments && typeof params.arguments === "object" ? params.arguments : {};
  if (name === "lumina360_overview") {
    return reply(res, id, textResult(
      "Lumina 360 is a women-first AI lifestyle and creator workspace. Public website: " + SITE_URL +
      "\nWorkspace: " + APP_URL +
      "\nThe current public companion supports product information and campaign planning. Account-specific features require signing in on the website. Camera sharing, private owner dashboard data, passwords, API keys, publishing actions and billing are never exposed through this public endpoint."
    ));
  }
  if (name === "lumina360_live_status") {
    try {
      const response = await fetch(SITE_URL + "api/health", { headers: { "Accept": "application/json" }, signal: AbortSignal.timeout(8000) });
      if (!response.ok) return reply(res, id, textResult("Lumina 360 health endpoint returned HTTP " + response.status + ". Website deployment may need investigation."));
      const health = await response.json();
      const status = {
        websiteApi: health.status === "ok" ? "healthy" : "unknown",
        app: health.app || "Lumina 360",
        version: health.version || "unknown",
        aiConfigured: health.aiConfigured === true,
        accountSystemConfigured: health.accountSystem === true,
        integrations: health.integrations || "unknown"
      };
      return reply(res, id, {
        ...textResult("LIVE LUMINA 360 STATUS\n" + JSON.stringify(status, null, 2) + "\nThis check confirms configuration flags only. It does not test sign-in, password email delivery, Gemini responses, camera sharing, publishing or other end-to-end user flows."),
        structuredContent: status
      });
    } catch (error) {
      return reply(res, id, textResult("Could not reach Lumina 360 health endpoint: " + (error?.message || "network error") + ". This is not proof that the website is down; retry the check."));
    }
  }
  if (name === "lumina360_diagnose") {
    const checks = [];
    let health = null;
    try {
      const response = await fetch(SITE_URL + "api/health", { headers: { "Accept": "application/json" }, signal: AbortSignal.timeout(8000) });
      health = response.ok ? await response.json() : null;
      checks.push({ name: "public_health_endpoint", status: response.ok && health?.status === "ok" ? "pass" : "fail", httpStatus: response.status });
    } catch (error) {
      checks.push({ name: "public_health_endpoint", status: "unknown", detail: "Health endpoint could not be reached." });
    }
    try {
      const response = await fetch(SITE_URL + "app/", { headers: { "Accept": "text/html" }, signal: AbortSignal.timeout(8000) });
      const page = await response.text();
      const hasAssistant = /AI Assistant|AI Command Agent|Meet your AI agent/i.test(page);
      checks.push({ name: "workspace_page", status: response.ok && hasAssistant ? "pass" : "attention", httpStatus: response.status, assistantMarkupPresent: hasAssistant });
    } catch (error) {
      checks.push({ name: "workspace_page", status: "unknown", detail: "Workspace page could not be reached." });
    }
    try {
      const response = await fetch(SITE_URL + "api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: "Lumina 360 unauthenticated security smoke test." }),
        signal: AbortSignal.timeout(8000)
      });
      const body = await response.json().catch(() => ({}));
      checks.push({ name: "ai_endpoint_auth_guard", status: response.status === 401 ? "pass" : "attention", httpStatus: response.status, detail: response.status === 401 ? "AI endpoint correctly requires a signed-in user." : (body.error || "Unexpected response from AI endpoint.") });
    } catch (error) {
      checks.push({ name: "ai_endpoint_auth_guard", status: "unknown", detail: "AI endpoint protection could not be verified." });
    }
    const config = {
      aiConfigured: health?.aiConfigured === true,
      accountSystemConfigured: health?.accountSystem === true,
      integrations: health?.integrations || "unknown"
    };
    const allPassed = checks.every(x => x.status === "pass");
    const result = {
      overall: allPassed && config.aiConfigured && config.accountSystemConfigured ? "healthy_public_checks" : "attention_required",
      checks,
      configuration: config,
      notTested: ["signed-in Gemini response", "signup and login", "password-reset email delivery", "camera consent and live sharing", "social OAuth and publishing", "private analytics", "Supabase RLS with real user sessions", "Vercel build and runtime logs"],
      nextStep: "Use the owner-only operations workflow and authenticated tests for private flows. This public diagnostic never changes code, data, accounts or settings."
    };
    return reply(res, id, {
      ...textResult("LUMINA 360 — READ-ONLY DIAGNOSTICS\\n" + JSON.stringify(result, null, 2)),
      structuredContent: result
    });
  }
  if (name === "lumina360_campaign_brief") {
    const brand = String(args.brand || "").trim();
    const goal = String(args.goal || "").trim();
    const audience = String(args.audience || "").trim();
    const platforms = Array.isArray(args.platforms) ? args.platforms.map(x => String(x).trim()).filter(Boolean).slice(0, 8) : [];
    const days = Number.isInteger(args.duration_days) ? args.duration_days : 30;
    if (!brand || !goal || !audience || brand.length > 100 || goal.length > 300 || audience.length > 300 || days < 1 || days > 90) {
      return fail(res, id, -32602, "Provide a brand (max 100 chars), goal and audience (max 300 chars each); duration must be 1–90 days.");
    }
    const channelLine = platforms.length ? platforms.join(", ") : "Choose 1–3 priority channels based on audience fit.";
    const output = [
      "LUMINA 360 — CAMPAIGN BRIEF",
      "Brand: " + brand,
      "Goal: " + goal,
      "Audience: " + audience,
      "Duration: " + days + " days",
      "Platforms: " + channelLine,
      "",
      "STRATEGY",
      "1. Define one measurable primary outcome and a baseline before publishing.",
      "2. Build 3 content pillars: education, proof/community, and product or service value.",
      "3. Adapt each idea to the selected platform instead of cross-posting identical copy.",
      "4. Use a clear call to action and a consistent visual identity.",
      "",
      "EXECUTION RHYTHM",
      "Week 1: audience research, positioning, content themes and approval.",
      "Middle phase: publish consistently, respond to comments, and test hooks and formats.",
      "Final phase: review results, identify top-performing themes, and prepare the next cycle.",
      "",
      "MEASUREMENT",
      "Track reach, saves, meaningful comments, link clicks and the goal-specific conversion metric. Compare results with the baseline; do not invent performance numbers.",
      "",
      "NEXT STEP",
      "Open Lumina 360 to develop the brief into drafts and a content calendar: " + APP_URL,
      "This tool creates a planning draft only. It does not publish, schedule, connect accounts or access private data."
    ].join("\n");
    return reply(res, id, textResult(output));
  }
  return fail(res, id, -32602, "Unknown tool.");
};