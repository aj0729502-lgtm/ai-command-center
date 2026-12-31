# Lumina 360 — AI tools and reliability review

**Research date:** 2027-01-01  
**Scope:** Lumina 360 only. Health Care Info, Social AI Center, LUNARA AI and WorldSpark Daily remain separate projects.

## Executive finding

The live website and public ChatGPT companion are deployed, but the public companion is intentionally read-only and the website AI route currently uses Gemini directly. Do not describe the whole product as fully integrated or production-complete: signed-in Gemini chat, account recovery email, social OAuth/publishing, private analytics and camera-sharing flows still require authenticated end-to-end verification.

The current `api/agent.js` calls Gemini's `generateContent` endpoint. Google's current Gemini API documentation says the Interactions API became the default interface in June 2026 and recommends it for new projects; `generateContent` remains supported but is now described as legacy. This is a migration candidate, not a safe blind replacement. Build a compatibility test first and preserve the existing route until the new route passes the same tests.

## AI tool/provider comparison

| Tool/provider | Best fit in Lumina 360 | Current recommendation |
|---|---|---|
| Google Gemini API | Default assistant, multimodal image input, optional Google Search grounding | Keep as current primary while validating the Interactions API migration. Check project/model quotas; grounding has separate quota and may have additional usage costs. |
| OpenAI API | Independent fallback provider, structured output, reasoning and tool workflows | Add behind a server-side provider adapter only after an owner-supplied key is configured and a budget is agreed. |
| Anthropic Claude API | Independent fallback/review model, long-form planning and structured/tool workflows | Add as an optional provider adapter; never claim connected until a real authenticated request succeeds. |
| Vercel AI Gateway | One compatible routing layer for OpenAI, Anthropic, Google and other providers; common API shape, budgets and routing | Optional simplification if the account and pricing are acceptable. Do not enable or create spend automatically. |
| Vercel AI SDK | Provider abstraction, streaming and typed generation in app code | Consider for a later refactor if the project adopts a supported framework/build pipeline; current app is a small serverless JS app, so avoid adding dependencies without a test/build reason. |
| Promptfoo / evaluation harness | Repeatable prompt, model and regression tests | Use as a test strategy first; only add a dependency if a runnable CI setup is added. |
| OWASP GenAI guidance | Agent permissions, prompt injection and data protection | Apply now: least privilege, server-side secrets, approval gates and explicit trust boundaries. |
| Magnific / Higgsfield / Descript | Creative image/video/audio workflows | Keep as separate optional creative integrations; they are not substitutes for the core conversational LLM or account security. |

## Findings from current source inspection

- `api/agent.js` authenticates the Supabase bearer token before sending prompts to Gemini. The API key remains server-side. The endpoint has prompt length and image MIME/base64 checks, a request timeout and a non-cache response header.
- The AI route currently uses `gemini-2.5-flash:generateContent`; it optionally enables Google Search grounding. Grounding URLs are returned as sources when the provider supplies them.
- The route has no durable per-user rate limiter or quota ledger visible in this file. Do not implement a process-memory limiter as if it were reliable on serverless instances; use a durable atomic store only after reviewing the existing Supabase schema and adding appropriate RLS/service-role boundaries.
- The current route does not provide OpenAI or Claude fallback. Do not add fallback that silently consumes a second provider's quota or money.
- The public MCP companion exposes only four tools: overview, live status, public read-only diagnostics and campaign brief. Its source explicitly states that it cannot access private accounts, publish, schedule, edit code, deploy or access billing. Keep that boundary.
- Vercel reports the current project deployment as READY and Web Analytics enabled. This does not establish that external social analytics, signed-in chat or publishing work.
- The UI and OAuth files need dedicated authenticated browser tests before enabling any integration. A route or button being present is not proof that the external provider flow works.

## Recommended target architecture

1. **Authentication gate:** validate the user's Supabase access token server-side on every private operation. Derive user ID from the verified session, never from a client-supplied user ID.
2. **Provider adapter:** expose one internal interface for Gemini, OpenAI and Claude. Keep provider SDK/API differences behind server-side adapters.
3. **Routing policy:** default to the user's configured provider; fallback only on retryable capacity/network errors. Do not retry invalid requests, safety refusals, authentication failures, billing/quota exhaustion or permission errors as if they were transient.
4. **Cost controls:** per-user request limits, token/image size limits, daily usage ceilings and an owner-visible usage ledger. No paid provider or gateway should be activated without explicit approval and a defined cap.
5. **Search grounding:** return source links when Google Search grounding is used; clearly distinguish grounded facts from model-generated suggestions. Verify current Google requirements for displaying grounding metadata before launch.
6. **Tool safety:** use separate read-only and write-capable tool sets. Require explicit user confirmation for social publishing, account linking, deletion, billing, production deployment and other high-impact actions. Enforce authorization in server code, not only in the system prompt.
7. **Privacy:** do not put API keys, OAuth tokens, passwords or service-role keys in browser code, prompts, logs or public MCP responses. Keep AI Mirror image handling opt-in and avoid sensitive-trait or medical inference.
8. **Observability:** record redacted request IDs, provider, latency, status class and token/cost metadata. Never log raw prompts, images, access tokens or provider keys by default.
9. **Recovery:** maintain a preview deployment, smoke tests and a known-good production rollback target. Run authenticated tests using test accounts, not by bypassing sign-in.

## Required regression test matrix

| Test | Expected result |
|---|---|
| Unauthenticated `POST /api/agent` | HTTP 401; no provider call |
| Expired/invalid Supabase token | HTTP 401; no provider call |
| Missing provider key/config | Safe HTTP 503; no secret disclosure |
| Empty or over-limit prompt | HTTP 400; no provider call |
| Invalid image MIME/base64/oversize image | Safe 4xx; no provider call |
| Valid signed-in text request | Non-empty response; provider and request ID logged without prompt/key |
| Valid signed-in image request | Allowed MIME only; safe image-specific system instruction |
| Search-grounded request | Source URLs returned and displayed accurately |
| Provider 429/503 | Bounded retry/backoff or approved fallback; no retry storm |
| Provider 400/401/403/402 | No blind retry or spend escalation |
| User A requests User B data | Denied by server-side ownership/RLS |
| MCP public diagnostics | Read-only; no private data or mutations |
| Social connect/publish | Not marked connected/published until provider callback and post status are verified |
| Production deployment | Preview tests pass first; owner approval before production mutation |

## Prioritized work plan

### P0 — Reliability and security
- Add a durable, atomic per-user rate-limit and usage-control design after reviewing current database schema and RLS.
- Add request correlation IDs and redacted operational telemetry.
- Add tests for auth, image validation, provider errors and source-grounding output.
- Verify that no secrets or private workspace data are exposed in public HTML, MCP responses or logs.

### P1 — Provider modernization
- Prototype Gemini Interactions API in a separate route/branch.
- Compare output shape, Google Search grounding metadata, image support, timeouts and errors with the existing route.
- Add OpenAI and Claude adapters behind explicit server-side configuration, but keep them disabled until credentials and budgets are configured.
- Evaluate Vercel AI Gateway only as an optional alternative; check pricing and set a spend limit before enabling.

### P2 — Product integrations
- Test Supabase sign-up, sign-in, session refresh and password reset with a real test account and verified email delivery.
- Implement and test one social OAuth provider at a time; encrypt tokens, scope them per user and verify the provider's published-post response.
- Build scheduled publishing only after a durable queue, retry/dead-letter strategy and provider token refresh are tested.
- Verify analytics against real provider data before showing metrics.
- Keep owner-only settings and billing data behind server-side role checks.

## Official references

- Google Gemini API documentation: https://aistudio.google.com/docs
- Google Gemini API rate limits: https://aistudio.google.com/docs/rate-limits
- Google Gemini grounding documentation: https://docs.cloud.google.com/gemini-enterprise-agent-platform/reference/models/grounding
- OpenAI API rate limits and retry guidance: https://developers.openai.com/api/docs/guides/rate-limits
- Vercel AI Gateway — OpenAI Responses API and multi-provider routing: https://vercel.com/docs/ai-gateway/sdks-and-apis/responses
- OWASP AI Agent Security Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/AI_Agent_Security_Cheat_Sheet.html
- OWASP GenAI Security Project: https://genai.owasp.org/

## Release rule

This document is a research and engineering plan on a non-production branch. It does not change live behavior, connect accounts, spend API credits, modify the production database or deploy to production. Do not mark an item complete until its test evidence exists.
