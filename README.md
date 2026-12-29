# Gabriele Mannino — Portfolio (`gabriele-mannino.vercel.app`)

[![Live Site](https://img.shields.io/badge/Live-gabriele--mannino.vercel.app-0ea5e9)](https://gabriele-mannino.vercel.app/)
[![Stack](https://img.shields.io/badge/Stack-Vite%208%20%7C%20TypeScript%206%20%7C%20CSS-6366f1)](#tech-stack)
[![Deploy](https://img.shields.io/badge/Deploy-Vercel-000000?logo=vercel)](https://vercel.com)

Personal engineering portfolio of **Gabriele Mannino** — **AI Automation Engineer & Solutions Builder** (Microsoft Power Platform `AB-410`, AI Agents / MCP, Deterministic RAG, Python & TypeScript).

👉 **Live Portfolio:** [https://gabriele-mannino.vercel.app/](https://gabriele-mannino.vercel.app/)

---

## Featured Projects & Interactive Sandboxes

The site includes **3 client-side interactive sandboxes** ($0 cost, zero external API calls, instant response) replicating the real guardrails from the underlying repositories:

1. **Enterprise Compliance Hub V1** ([GitHub](https://github.com/GabriMannino-pt/enterprise-compliance-hub-power-platform)) — Microsoft Power Platform (`AB-410`), Dataverse relational schema, RBAC Least Privilege, 4-stage BPF, Canvas App, Power Automate `Scope TRY/CATCH` + AI Hub + HITL approvals.
   - *Live Sandbox:* Trigger the simulated Cloud Flow, edit `gm_SogliaApprovazioneEUR`, test manager `Approve`/`Reject`, or trigger the real `maxLength: 100 -> 4000` `CATCH` path and inspect the immutable Audit Log.
2. **OmniPilot-MCP** ([GitHub](https://github.com/GabriMannino-pt/OmniPilot-MCP)) — TypeScript MCP server (`2024-11-05`), Set-of-Mark visual grounding, 3-Tier Pre-Execution Firewall, `57/57` Vitest CI tests.
   - *Live Sandbox:* Test Tier 1 / Tier 2 / Tier 3 tool calls with an interactive HITL gate, live browser-computed Web Crypto **SHA-256** hash chain, and `driverCalls === 0` proof on decline.
3. **AvvocatoAI-Engine** ([GitHub](https://github.com/GabriMannino-pt/AvvocatoAI-Engine)) — 7-stage Python/FastAPI OCR & deterministic algebraic validation pipeline (`0%` numeric hallucinations, `-90%` review time).
   - *Live Sandbox:* Run `FinancialValidator` on balanced vs mismatched invoices (*Zero Silent Correction*).
4. **DanceFlow SaaS** — Multi-tenant production SaaS (`500+` active users, React 19, TypeScript, Firebase RBAC, idempotent Stripe webhooks), plus secondary R&D systems (`Vedetta-AI`, `TravelGraph`, `AgriConta-Core`, `Quant-Ichimoku-Engine`).

---

## Tech Stack

- **Vite 8** + **TypeScript 6** (strict) + **pure CSS** (no heavy `<canvas>` loops or runtime bloat)
- **Lightweight bundle:** ~`13.7 kB` JS gzipped, ~`3.8 kB` CSS gzipped
- **Bilingual (IT / EN)** with dynamic ATS CV PDF downloads (`/cv/Mannino_Gabriele_CV_IT.pdf` & `/cv/Mannino_Gabriele_CV_EN.pdf`)
- **Responsive desktop & mobile** with floating pill navigation and accessible focus/contrast

---

## Local Development

```bash
npm install
npm run dev      # Start local dev server
npm run build    # Type-check with tsc and build production bundle into dist/
npm run preview  # Preview the production build locally
```

## Deployment (Vercel)

Configured via `vercel.json` (`framework: "vite"`, `outputDirectory: "dist"`, caching headers for `/assets/*` and `/cv/*`). Every push to `main` automatically triggers a production deployment on [Vercel](https://vercel.com).
