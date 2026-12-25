# Social AI Center

A free-first AI social media marketing SaaS starter inside the `social-ai-center/` directory.

## Product category
AI Social Media Marketing & Automation for creators, small businesses and agencies.

## Included in this starter
- Responsive marketing workspace dashboard
- Content Studio with editable template-based draft generation
- Local draft saving and planner queue
- Campaign proposal builder (no ad spend)
- Analytics shell with clear sample-data labeling
- Platform integration readiness for Instagram, TikTok, YouTube Shorts, Facebook and Pinterest
- Team/client role planning, pricing preview and production checklist
- Health endpoint and OpenAPI endpoint
- Safe publishing/ad endpoints that explicitly refuse to claim success before real providers are configured

## Run locally
Serve this directory as a static site, or deploy it to Vercel with this directory as the project root. API routes use Vercel serverless functions.

## API routes
- `GET /api/social-ai/health`
- `GET /api/openapi`
- `POST /api/social-ai/publish`
- `POST /api/social-ai/ads/create`

## Important production gaps
This is an MVP starter, not a finished public SaaS. It does not yet include customer authentication, a multi-tenant database, OAuth connections, background scheduling, real AI provider integration, billing/webhooks, verified analytics or production publishing. The UI stores demo drafts in the visitor's browser only. Publishing and ad launch are deliberately disabled until secure integrations and user authorization are implemented.

## Free-first deployment
Use a free hosting tier only where its current limits and terms fit. A public static preview does not provide the database, secure secrets, scheduler, payment processing or provider approvals needed to operate as a paid SaaS. Do not promise customers that posts or ads are live until end-to-end provider tests pass.
