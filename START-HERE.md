# AI Command Center — Combined Starter Package

This repository contains the initial frontend dashboard and backend starter for the AI Command Center SaaS.

## Project status
- `frontend/`: responsive dashboard prototype using demo data only.
- `backend/`: Cloudflare Workers + D1 starter scaffold, schema, API contract and security notes.
- Not production-ready: no live OAuth connections, AI provider, scheduled publishing, analytics or billing is enabled.

## Local setup
1. Open `frontend/index.html` to preview the dashboard.
2. For backend work, install Node.js 20+, then run `npm install` in `backend/`.
3. Configure a Cloudflare D1 database only after reviewing current account limits and costs.
4. Never commit API keys, OAuth tokens or passwords. Configure secrets in the hosting provider.
5. Implement and test one official platform API at a time.

## Free-first policy
No paid services, subscriptions, trials or API spend should be activated without explicit approval.
