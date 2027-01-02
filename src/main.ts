import './style.css';
import { copy, type Lang } from './translations';

const EMAIL = 'gabri.mannino.lavoro@gmail.com';
const PHONE = '+39 345 451 0666';
const GITHUB = 'https://github.com/GabriMannino-pt';
const LINKEDIN = 'https://www.linkedin.com/in/gabriele-mannino-dev/';
const COMPLIANCE_REPO = 'https://github.com/GabriMannino-pt/enterprise-compliance-hub-power-platform';
const OMNIPILOT_REPO = 'https://github.com/GabriMannino-pt/OmniPilot-MCP';
const AVVOCATO_REPO = 'https://github.com/GabriMannino-pt/AvvocatoAI-Engine';

const GALLERY_IMAGES = [
  '/assets/compliance_bpf.png',
  '/assets/compliance_canvas.png',
  '/assets/compliance_try_catch.png',
  '/assets/compliance_audit.png',
];

interface AuditRow {
  action: string;
  outcome: string;
  actor: string;
  detail: string;
}

interface State {
  lang: Lang;
  galleryIdx: number;
  activeDemo: 'ch' | 'mcp' | 'avv';
  chPreset: number;
  chThreshold: number;
  chSteps: Array<{ kind: 'ok' | 'warn' | 'error'; text: string }>;
  chAwaitingHitl: boolean;
  chAuditLog: AuditRow[];
  mcpPreset: number;
  mcpSteps: Array<{ kind: 'ok' | 'warn' | 'error'; text: string }>;
  mcpAwaitingHitl: boolean;
  mcpDriverCalls: number | null;
  mcpPrevHash: string;
  avvPreset: number;
  avvSteps: Array<{ kind: 'ok' | 'warn' | 'error'; text: string }>;
  menuOpen: boolean;
}

const CH_PRESETS = [
  {
    name: 'Fattura #2026-001 · Beta SpA',
    amount: 650,
    clause: 'Consulenza IT standard, pagamento 30gg, SLA confermato.',
    risk: 'BASSO',
    simulate100Bug: false,
    tagIt: 'Sotto soglia',
    tagEn: 'Below threshold',
  },
  {
    name: 'Fattura #2026-003 · Consulenza Urgente',
    amount: 2500,
    clause: 'Consulenza urgente senza contratto firmato; pagamento entro 3gg, penale 25%.',
    risk: 'ALTO',
    simulate100Bug: false,
    tagIt: 'Sopra soglia · HITL',
    tagEn: 'Above threshold · HITL',
  },
  {
    name: 'Test Error Handling (maxLength: 100)',
    amount: 1800,
    clause: 'Risposta AI Hub lunga (>100 char) su campo Dataverse non ancora espanso a 4.000 char.',
    risk: 'ALTO',
    simulate100Bug: true,
    tagIt: 'Scope CATCH live',
    tagEn: 'Scope CATCH live',
  },
];

const MCP_PRESETS = [
  {
    tool: 'omnipilot_inspect_dom',
    target: 'selector: "main .invoice-table"',
    tier: 1,
    reasonIt: 'Lettura sola (DOM/ARIA tree): nessun effetto collaterale.',
    reasonEn: 'Read-only DOM/ARIA extraction: zero side effects.',
  },
  {
    tool: 'omnipilot_navigate',
    target: 'url: "https://erp.example.com/invoices"',
    tier: 2,
    reasonIt: 'Navigazione verso dominio in whitelist (auditato, no blocco).',
    reasonEn: 'Navigation to allowlisted domain (audited, non-blocking).',
  },
  {
    tool: 'omnipilot_click_element',
    target: 'selector: "#confirm-wire-transfer" · €2.500,00',
    tier: 3,
    reasonIt: 'Azione finanziaria irreversibile: approvazione umana obbligatoria.',
    reasonEn: 'Irreversible financial action: mandatory human approval.',
  },
];

const AVV_PRESETS = [
  {
    name: 'Fattura #104/2026 · Fornitore Alpha Srl',
    net: 1000.0,
    vatRate: 0.22,
    declaredVat: 220.0,
    declaredTotal: 1220.0,
    tagIt: 'Quadrata (OK)',
    tagEn: 'Balanced (OK)',
  },
  {
    name: 'Fattura #219/2026 · Fornitore Gamma SpA',
    net: 1200.0,
    vatRate: 0.22,
    declaredVat: 264.0,
    declaredTotal: 1450.0,
    tagIt: 'Discrepanza €14,00',
    tagEn: '€14.00 mismatch',
  },
];

const state: State = {
  lang: 'it',
  galleryIdx: 0,
  activeDemo: 'ch',
  chPreset: 1,
  chThreshold: 1000,
  chSteps: [],
  chAwaitingHitl: false,
  chAuditLog: [],
  mcpPreset: 2,
  mcpSteps: [],
  mcpAwaitingHitl: false,
  mcpDriverCalls: null,
  mcpPrevHash: '0000000000000000',
  avvPreset: 1,
  avvSteps: [],
  menuOpen: false,
};

const app = document.querySelector<HTMLDivElement>('#app')!;

function escapeHtml(s: string): string {
  return s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function nowTime(): string {
  return new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

async function shortSha256(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .slice(0, 8)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function showToast(msg: string) {
  let toast = document.querySelector<HTMLDivElement>('.toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  toast.classList.add('show');
  window.setTimeout(() => toast?.classList.remove('show'), 2200);
}

function cvUrl(lang: Lang): string {
  return lang === 'it' ? '/cv/Mannino_Gabriele_CV_IT.pdf' : '/cv/Mannino_Gabriele_CV_EN.pdf';
}

function renderSteps(steps: Array<{ kind: 'ok' | 'warn' | 'error'; text: string }>, idle: string): string {
  if (!steps.length) {
    return `<div class="step-item">${escapeHtml(idle)}</div>`;
  }
  return steps.map((s) => `<div class="step-item ${s.kind}">${s.text}</div>`).join('');
}

function render(): void {
  const t = copy[state.lang];
  document.documentElement.lang = state.lang;

  const chPreset = CH_PRESETS[state.chPreset];
  const auditRowsHtml = state.chAuditLog
    .map(
      (r) => `
      <tr>
        <td>${escapeHtml(r.action)}</td>
        <td><span class="badge ${
          r.outcome.includes('Errore') || r.outcome.includes('Bloccato') || r.outcome.includes('Rejected')
            ? 'badge-red'
            : r.outcome.includes('AI')
              ? 'badge-amber'
              : 'badge-green'
        }">${escapeHtml(r.outcome)}</span></td>
        <td class="mono">${escapeHtml(r.actor)}</td>
        <td>${escapeHtml(r.detail)}</td>
      </tr>`
    )
    .join('');

  app.innerHTML = `
    <header class="site-header">
      <nav class="nav-pill" aria-label="Primary navigation">
        <a href="#home" class="brand">
          <span class="brand-dot" aria-hidden="true"></span>
          <span>Gabriele Mannino</span>
        </a>
        <ul class="nav-links">
          <li><a href="#home">${t.nav.home}</a></li>
          <li><a href="#projects">${t.nav.projects}</a></li>
          <li><a href="#demos">${t.nav.demos}</a></li>
          <li><a href="#experience">${t.nav.experience}</a></li>
          <li><a href="#certifications">${t.nav.certifications}</a></li>
          <li><a href="#contact">${t.nav.contact}</a></li>
        </ul>
        <div class="nav-actions">
          <div class="lang-switch" role="group" aria-label="Language switch">
            <button class="lang-btn ${state.lang === 'it' ? 'active' : ''}" data-lang="it" type="button">IT</button>
            <button class="lang-btn ${state.lang === 'en' ? 'active' : ''}" data-lang="en" type="button">EN</button>
          </div>
          <button class="menu-toggle" id="menuToggle" type="button" aria-label="Toggle menu">☰</button>
        </div>
      </nav>
      <div class="mobile-drawer ${state.menuOpen ? 'open' : ''}" id="mobileDrawer">
        <a href="#home">${t.nav.home}</a>
        <a href="#projects">${t.nav.projects}</a>
        <a href="#demos">${t.nav.demos}</a>
        <a href="#experience">${t.nav.experience}</a>
        <a href="#certifications">${t.nav.certifications}</a>
        <a href="#contact">${t.nav.contact}</a>
      </div>
    </header>

    <main id="home">
      <!-- HERO -->
      <section class="hero">
        <div class="container hero-grid">
          <div>
            <div class="status-pill"><span class="status-dot"></span>${t.hero.status}</div>
            <h1 class="hero-title">Gabriele Mannino</h1>
            <p class="hero-role">${t.hero.role}</p>
            <p class="hero-bio">${t.hero.bio}</p>
            <div class="hero-ctas">
              <a class="btn btn-primary" href="${cvUrl(state.lang)}" download>⬇ ${t.hero.ctaCv}</a>
              <a class="btn btn-secondary" href="#demos">▶ ${t.hero.ctaDemos}</a>
            </div>
            <div class="hero-social">
              <a class="btn btn-ghost" href="${GITHUB}" target="_blank" rel="noopener noreferrer">GitHub ↗</a>
              <a class="btn btn-ghost" href="${LINKEDIN}" target="_blank" rel="noopener noreferrer">LinkedIn ↗</a>
              <button class="btn btn-ghost" type="button" data-copy-email>📋 ${EMAIL}</button>
            </div>
            <div class="kpi-strip">
              ${t.hero.kpis.map(([v, l]) => `<div class="kpi-chip"><strong>${v}</strong> · ${l}</div>`).join('')}
            </div>
          </div>

          <div class="hero-portrait-wrap">
            <div class="portrait-card">
              <img src="/assets/gabriele_profile.jpg" alt="Gabriele Mannino" width="340" height="340" />
              <div class="portrait-badge">
                <div class="portrait-badge-title">${t.hero.badgeTitle}</div>
                <div class="portrait-badge-sub">${t.hero.badgeSub}</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- PROJECTS -->
      <section id="projects" class="section">
        <div class="container">
          <div class="section-header">
            <span class="section-kicker">${t.projects.kicker}</span>
            <h2 class="section-title">${t.projects.title}</h2>
            <p class="section-subtitle">${t.projects.subtitle}</p>
          </div>

          <!-- Flagship Card -->
          <article class="card flagship-card">
            <div>
              <div class="project-tag-row">
                <span class="badge badge-accent">${t.projects.flagshipBadge}</span>
                <span class="badge badge-green">Flow Checker 0/0</span>
                <span class="badge">ALM v1.0.0.1</span>
              </div>
              <h3 class="project-title">${t.projects.flagshipTitle}</h3>
              <p class="project-desc">${t.projects.flagshipDesc}</p>
              <ul class="project-bullets">
                ${t.projects.flagshipBullets.map((b) => `<li>${b}</li>`).join('')}
              </ul>
              <div class="project-actions">
                <a class="btn btn-primary btn-sm" href="${COMPLIANCE_REPO}" target="_blank" rel="noopener noreferrer">${t.projects.btnRepo} ↗</a>
                <button class="btn btn-secondary btn-sm" type="button" data-jump-demo="ch">▶ ${t.projects.btnDemo}</button>
              </div>
            </div>

            <div>
              <div class="gallery-stage">
                <img src="${GALLERY_IMAGES[state.galleryIdx]}" alt="${escapeHtml(t.projects.galleryTabs[state.galleryIdx].label)}" loading="lazy" />
                <div class="gallery-caption">${escapeHtml(t.projects.galleryTabs[state.galleryIdx].caption)}</div>
              </div>
              <div class="gallery-tabs">
                ${t.projects.galleryTabs
                  .map(
                    (tab, i) => `
                  <button class="gallery-tab ${state.galleryIdx === i ? 'active' : ''}" type="button" data-gallery="${i}">
                    ${escapeHtml(tab.label)}
                  </button>`
                  )
                  .join('')}
              </div>
            </div>
          </article>

          <!-- 3 Core Projects -->
          <div class="projects-grid">
            <article class="card project-card">
              <div class="project-tag-row">
                <span class="badge badge-accent">MCP 2024-11-05</span>
                <span class="badge badge-green">57/57 CI</span>
              </div>
              <h3>${t.projects.cards.omnipilot.title}</h3>
              <p class="project-desc">${t.projects.cards.omnipilot.desc}</p>
              <ul class="project-bullets">
                ${t.projects.cards.omnipilot.bullets.map((b) => `<li>${b}</li>`).join('')}
              </ul>
              <div class="project-actions">
                <a class="btn btn-secondary btn-sm" href="${OMNIPILOT_REPO}" target="_blank" rel="noopener noreferrer">GitHub ↗</a>
                <button class="btn btn-ghost btn-sm" type="button" data-jump-demo="mcp">▶ Demo</button>
              </div>
            </article>

            <article class="card project-card">
              <div class="project-tag-row">
                <span class="badge badge-accent">Python / FastAPI</span>
                <span class="badge badge-green">0% Math Errors</span>
              </div>
              <h3>${t.projects.cards.avvocato.title}</h3>
              <p class="project-desc">${t.projects.cards.avvocato.desc}</p>
              <ul class="project-bullets">
                ${t.projects.cards.avvocato.bullets.map((b) => `<li>${b}</li>`).join('')}
              </ul>
              <div class="project-actions">
                <a class="btn btn-secondary btn-sm" href="${AVVOCATO_REPO}" target="_blank" rel="noopener noreferrer">GitHub ↗</a>
                <button class="btn btn-ghost btn-sm" type="button" data-jump-demo="avv">▶ Demo</button>
              </div>
            </article>

            <article class="card project-card">
              <div class="project-card-media">
                <img src="/assets/danceflow_dashboard.png" alt="DanceFlow SaaS Dashboard" loading="lazy" />
              </div>
              <div class="project-tag-row">
                <span class="badge badge-accent">React 19 · Stripe</span>
                <span class="badge badge-green">500+ Users</span>
              </div>
              <h3>${t.projects.cards.danceflow.title}</h3>
              <p class="project-desc">${t.projects.cards.danceflow.desc}</p>
              <ul class="project-bullets">
                ${t.projects.cards.danceflow.bullets.map((b) => `<li>${b}</li>`).join('')}
              </ul>
            </article>
          </div>

          <h3 class="subgrid-title">${t.projects.secondaryTitle}</h3>
          <div class="secondary-grid">
            ${t.projects.secondary
              .map(
                (p) => `
              <div class="mini-card">
                ${p.img ? `<div class="mini-card-media"><img src="${p.img}" alt="${escapeHtml(p.name)}" loading="lazy" /></div>` : ''}
                <h4>${escapeHtml(p.name)}</h4>
                <p>${escapeHtml(p.desc)}</p>
                <a class="btn btn-ghost btn-sm" href="${p.link}" target="_blank" rel="noopener noreferrer">GitHub ↗</a>
              </div>`
              )
              .join('')}
          </div>
        </div>
      </section>

      <!-- INTERACTIVE LIVE DEMOS -->
      <section id="demos" class="section">
        <div class="container">
          <div class="section-header">
            <span class="section-kicker">${t.demos.kicker}</span>
            <h2 class="section-title">${t.demos.title}</h2>
            <p class="section-subtitle">${t.demos.subtitle}</p>
          </div>

          <div class="demo-tabs" role="tablist">
            <button class="demo-tab ${state.activeDemo === 'ch' ? 'active' : ''}" data-demo-tab="ch" type="button">${t.demos.tabs[0]}</button>
            <button class="demo-tab ${state.activeDemo === 'mcp' ? 'active' : ''}" data-demo-tab="mcp" type="button">${t.demos.tabs[1]}</button>
            <button class="demo-tab ${state.activeDemo === 'avv' ? 'active' : ''}" data-demo-tab="avv" type="button">${t.demos.tabs[2]}</button>
          </div>

          <div class="card">
            <!-- DEMO 1: Compliance Hub V1 -->
            <div class="demo-panel ${state.activeDemo === 'ch' ? 'active' : ''}">
              <div class="demo-layout">
                <div class="demo-controls">
                  <div>
                    <span class="control-label">${t.demos.ch.presetLabel}</span>
                    <div class="preset-list">
                      ${CH_PRESETS.map(
                        (p, i) => `
                        <button class="preset-btn ${state.chPreset === i ? 'selected' : ''}" type="button" data-ch-preset="${i}">
                          <div class="preset-title">
                            <span>${escapeHtml(p.name)}</span>
                            <span class="badge ${p.simulate100Bug ? 'badge-red' : p.amount >= state.chThreshold ? 'badge-amber' : 'badge-green'}">€${p.amount}</span>
                          </div>
                          <div class="preset-meta">${state.lang === 'it' ? p.tagIt : p.tagEn} · ${escapeHtml(p.clause)}</div>
                        </button>`
                      ).join('')}
                    </div>
                  </div>
                  <div>
                    <label class="control-label" for="chThreshold">${t.demos.ch.thresholdLabel}</label>
                    <input id="chThreshold" class="threshold-input" type="number" min="100" step="100" value="${state.chThreshold}" />
                  </div>
                  <div class="hitl-actions">
                    <button class="btn btn-primary btn-sm" id="runChBtn" type="button">▶ ${t.demos.ch.runBtn}</button>
                    <button class="btn btn-ghost btn-sm" id="resetChBtn" type="button">${t.demos.ch.resetBtn}</button>
                  </div>
                </div>

                <div class="sim-console">
                  <div class="sim-console-header">
                    <span>${t.demos.ch.consoleTitle}</span>
                    <span>${escapeHtml(chPreset.name)}</span>
                  </div>
                  <div class="step-list">${renderSteps(state.chSteps, t.demos.ch.idle)}</div>
                  ${
                    state.chAwaitingHitl
                      ? `<div class="hitl-box">
                          <p>${t.demos.ch.hitlPrompt}</p>
                          <div class="hitl-actions">
                            <button class="btn btn-success btn-sm" id="chApproveBtn" type="button">✓ ${t.demos.ch.approveBtn}</button>
                            <button class="btn btn-danger btn-sm" id="chRejectBtn" type="button">✕ ${t.demos.ch.rejectBtn}</button>
                          </div>
                        </div>`
                      : ''
                  }
                  ${
                    state.chAuditLog.length
                      ? `<div>
                          <span class="control-label">${t.demos.ch.auditTitle}</span>
                          <div class="audit-table-wrap">
                            <table class="audit-table">
                              <thead><tr>${t.demos.ch.cols.map((c) => `<th>${c}</th>`).join('')}</tr></thead>
                              <tbody>${auditRowsHtml}</tbody>
                            </table>
                          </div>
                        </div>`
                      : ''
                  }
                </div>
              </div>
            </div>

            <!-- DEMO 2: OmniPilot-MCP -->
            <div class="demo-panel ${state.activeDemo === 'mcp' ? 'active' : ''}">
              <div class="demo-layout">
                <div class="demo-controls">
                  <div>
                    <span class="control-label">${t.demos.mcp.presetLabel}</span>
                    <div class="preset-list">
                      ${MCP_PRESETS.map(
                        (p, i) => `
                        <button class="preset-btn ${state.mcpPreset === i ? 'selected' : ''}" type="button" data-mcp-preset="${i}">
                          <div class="preset-title">
                            <span class="mono">${escapeHtml(p.tool)}</span>
                            <span class="badge ${p.tier === 3 ? 'badge-red' : p.tier === 2 ? 'badge-amber' : 'badge-green'}">TIER ${p.tier}</span>
                          </div>
                          <div class="preset-meta">${escapeHtml(p.target)}</div>
                        </button>`
                      ).join('')}
                    </div>
                  </div>
                  <button class="btn btn-primary btn-sm" id="runMcpBtn" type="button">▶ ${t.demos.mcp.runBtn}</button>
                </div>

                <div class="sim-console">
                  <div class="sim-console-header">
                    <span>${t.demos.mcp.consoleTitle}</span>
                    <span>${t.demos.mcp.driverLabel} <strong>${state.mcpDriverCalls === null ? '-' : state.mcpDriverCalls}</strong></span>
                  </div>
                  <div class="step-list">${renderSteps(state.mcpSteps, t.demos.mcp.idle)}</div>
                  ${
                    state.mcpAwaitingHitl
                      ? `<div class="hitl-box">
                          <p>${t.demos.mcp.hitlPrompt}</p>
                          <div class="hitl-actions">
                            <button class="btn btn-success btn-sm" id="mcpApproveBtn" type="button">✓ ${t.demos.mcp.approveBtn}</button>
                            <button class="btn btn-danger btn-sm" id="mcpDeclineBtn" type="button">✕ ${t.demos.mcp.declineBtn}</button>
                          </div>
                        </div>`
                      : ''
                  }
                </div>
              </div>
            </div>

            <!-- DEMO 3: AvvocatoAI-Engine -->
            <div class="demo-panel ${state.activeDemo === 'avv' ? 'active' : ''}">
              <div class="demo-layout">
                <div class="demo-controls">
                  <div>
                    <span class="control-label">${t.demos.avv.presetLabel}</span>
                    <div class="preset-list">
                      ${AVV_PRESETS.map(
                        (p, i) => `
                        <button class="preset-btn ${state.avvPreset === i ? 'selected' : ''}" type="button" data-avv-preset="${i}">
                          <div class="preset-title">
                            <span>${escapeHtml(p.name)}</span>
                            <span class="badge ${p.declaredTotal === p.net + p.declaredVat ? 'badge-green' : 'badge-red'}">${state.lang === 'it' ? p.tagIt : p.tagEn}</span>
                          </div>
                          <div class="preset-meta">Imponibile €${p.net.toFixed(2)} + IVA €${p.declaredVat.toFixed(2)} → Tot. dichiarato €${p.declaredTotal.toFixed(2)}</div>
                        </button>`
                      ).join('')}
                    </div>
                  </div>
                  <button class="btn btn-primary btn-sm" id="runAvvBtn" type="button">▶ ${t.demos.avv.runBtn}</button>
                </div>

                <div class="sim-console">
                  <div class="sim-console-header">
                    <span>${t.demos.avv.consoleTitle}</span>
                    <span>Pydantic + Zero Silent Correction</span>
                  </div>
                  <div class="step-list">${renderSteps(state.avvSteps, t.demos.avv.idle)}</div>
                </div>
              </div>
            </div>

            <p class="sandbox-note">${t.demos.note}</p>
          </div>
        </div>
      </section>

      <!-- EXPERIENCE & EDUCATION -->
      <section id="experience" class="section">
        <div class="container two-col">
          <div>
            <div class="section-header">
              <span class="section-kicker">${t.experience.kicker}</span>
              <h2 class="section-title">${t.experience.title}</h2>
            </div>
            <div class="timeline">
              ${t.experience.items
                .map(
                  (item) => `
                <div class="timeline-item">
                  <div class="timeline-top">
                    <div class="timeline-role">${item.role}</div>
                    <div class="timeline-date">${item.date}</div>
                  </div>
                  <div class="timeline-org">${item.org}</div>
                  <p class="timeline-desc">${item.desc}</p>
                </div>`
                )
                .join('')}
            </div>
          </div>

          <div style="display: grid; gap: 20px;">
            <div class="card">
              <span class="badge badge-accent">${t.experience.eduTitle}</span>
              <h3 style="margin-top: 12px; font-size: 1.15rem;">${t.experience.eduSchool}</h3>
              <p style="color: #cbd5e1; font-size: 0.9rem; font-weight: 600; margin: 4px 0 8px;">${t.experience.eduDegree}</p>
              <p style="color: var(--text-muted); font-size: 0.87rem;">${t.experience.eduDesc}</p>
            </div>
            <div class="card">
              <span class="badge">${t.experience.langTitle}</span>
              <p style="color: #cbd5e1; font-size: 0.92rem; margin-top: 12px;">${t.experience.langText}</p>
            </div>
          </div>
        </div>
      </section>

      <!-- CERTIFICATIONS -->
      <section id="certifications" class="section">
        <div class="container">
          <div class="section-header">
            <span class="section-kicker">${t.certs.kicker}</span>
            <h2 class="section-title">${t.certs.title}</h2>
          </div>
          <div class="cert-grid">
            <div class="card cert-card">
              <span class="badge badge-amber">${t.certs.msBadge}</span>
              <h3>${t.certs.msTitle}</h3>
              <p class="project-desc" style="margin-bottom: 0;">${t.certs.msSub}</p>
              <ul class="cert-list">
                ${t.certs.msItems.map((c) => `<li>${c}</li>`).join('')}
              </ul>
            </div>
            <div class="card cert-card">
              <span class="badge badge-green">${t.certs.anBadge}</span>
              <h3>${t.certs.anTitle}</h3>
              <p class="project-desc" style="margin-bottom: 0;">${t.certs.anSub}</p>
              <ul class="cert-list">
                ${t.certs.anItems.map((c) => `<li>${c}</li>`).join('')}
              </ul>
            </div>
          </div>

          <div class="card" style="margin-top: 20px; border-color: rgba(34, 197, 94, 0.35);">
            <div class="project-tag-row">
              <span class="badge badge-green">${t.certs.oss.badge}</span>
              <span class="badge">isError=true</span>
              <span class="badge">driverCalls=0</span>
              <span class="badge">70/70 recipes</span>
            </div>
            <h3 style="font-size: 1.16rem; font-weight: 700; margin-bottom: 8px;">${t.certs.oss.title}</h3>
            <p class="project-desc" style="margin-bottom: 16px;">${t.certs.oss.desc}</p>
            <a class="btn btn-secondary btn-sm" href="https://github.com/rajudandigam/agent-inspect/pull/677" target="_blank" rel="noopener noreferrer">${t.certs.oss.cta} ↗</a>
          </div>
        </div>
      </section>

      <!-- CONTACT -->
      <section id="contact" class="section">
        <div class="container">
          <div class="section-header">
            <span class="section-kicker">${t.contact.kicker}</span>
            <h2 class="section-title">${t.contact.title}</h2>
            <p class="section-subtitle">${t.contact.subtitle}</p>
          </div>

          <div class="contact-grid">
            <div class="contact-card">
              <span class="contact-label">${t.contact.email}</span>
              <span class="contact-value">${EMAIL}</span>
              <button class="btn btn-secondary btn-sm" type="button" data-copy-email>${t.contact.copyBtn}</button>
            </div>
            <div class="contact-card">
              <span class="contact-label">${t.contact.phone}</span>
              <span class="contact-value">${PHONE}</span>
              <a class="btn btn-ghost btn-sm" href="https://wa.me/393454510666" target="_blank" rel="noopener noreferrer">WhatsApp ↗</a>
            </div>
            <div class="contact-card">
              <span class="contact-label">${t.contact.linkedin}</span>
              <span class="contact-value">in/gabriele-mannino-dev</span>
              <a class="btn btn-ghost btn-sm" href="${LINKEDIN}" target="_blank" rel="noopener noreferrer">Open Profile ↗</a>
            </div>
            <div class="contact-card">
              <span class="contact-label">${t.contact.github}</span>
              <span class="contact-value">GabriMannino-pt</span>
              <a class="btn btn-ghost btn-sm" href="${GITHUB}" target="_blank" rel="noopener noreferrer">Open Repos ↗</a>
            </div>
          </div>

          <div class="hero-ctas">
            <a class="btn btn-primary" href="/cv/Mannino_Gabriele_CV_IT.pdf" download>⬇ ${t.contact.cvIt}</a>
            <a class="btn btn-secondary" href="/cv/Mannino_Gabriele_CV_EN.pdf" download>⬇ ${t.contact.cvEn}</a>
          </div>
        </div>
      </section>
    </main>

    <footer class="footer">
      <div class="container">${t.contact.footer}</div>
    </footer>
  `;

  bindEvents();
}

function runComplianceFlow(): void {
  const p = CH_PRESETS[state.chPreset];
  const isIt = state.lang === 'it';
  state.chSteps = [];
  state.chAwaitingHitl = false;

  state.chSteps.push({
    kind: 'ok',
    text: isIt
      ? `<strong>1. Dataverse Trigger:</strong> nuova riga <code>${escapeHtml(p.name)}</code> (€${p.amount}).`
      : `<strong>1. Dataverse Trigger:</strong> new row <code>${escapeHtml(p.name)}</code> (€${p.amount}).`,
  });

  if (p.simulate100Bug) {
    state.chSteps.push({
      kind: 'error',
      text: isIt
        ? '<strong>2. Scope TRY fallito (0.3s):</strong> risposta AI Hub > 100 caratteri (limite default Dataverse <code>gm_esitoanalisiai</code>).'
        : '<strong>2. Scope TRY failed (0.3s):</strong> AI Hub output exceeded default 100-char Dataverse limit on <code>gm_esitoanalisiai</code>.',
    });
    state.chSteps.push({
      kind: 'warn',
      text: isIt
        ? '<strong>3. Scope CATCH attivato:</strong> errore intercettato e scritto in <code>Log Audit Approvazione</code>. Fix reale: maxLength 100 → 4.000 char.'
        : '<strong>3. Scope CATCH fired:</strong> error captured and logged to <code>Log Audit Approvazione</code>. Real fix: maxLength 100 → 4,000 chars.',
    });
    state.chAuditLog.unshift({
      action: `Errore Flusso (${nowTime()})`,
      outcome: 'Errore Flusso',
      actor: 'Power Automate CATCH',
      detail: 'maxLength 100 exceeded (fixed → 4000)',
    });
    render();
    return;
  }

  state.chSteps.push({
    kind: 'ok',
    text: isIt
      ? `<strong>2. AI Hub Prompt:</strong> rischio valutato = <code>${p.risk}</code> (scritto in <code>gm_esitoanalisiai</code>).`
      : `<strong>2. AI Hub Prompt:</strong> risk level = <code>${p.risk}</code> (saved to <code>gm_esitoanalisiai</code>).`,
  });
  state.chAuditLog.unshift({
    action: `Analisi AI (${nowTime()})`,
    outcome: 'Analisi AI Completata',
    actor: 'AI Hub (GPT)',
    detail: `Risk ${p.risk} · €${p.amount}`,
  });

  if (p.amount >= state.chThreshold) {
    state.chSteps.push({
      kind: 'warn',
      text: isIt
        ? `<strong>3. Condition:</strong> €${p.amount} ≥ soglia <code>gm_SogliaApprovazioneEUR</code> (€${state.chThreshold}) → Approvazione HITL richiesta.`
        : `<strong>3. Condition:</strong> €${p.amount} ≥ threshold <code>gm_SogliaApprovazioneEUR</code> (€${state.chThreshold}) → HITL approval required.`,
    });
    state.chAwaitingHitl = true;
  } else {
    state.chSteps.push({
      kind: 'ok',
      text: isIt
        ? `<strong>3. Condition:</strong> €${p.amount} &lt; soglia (€${state.chThreshold}) → Auto-Approvato e tracciato in Audit Log.`
        : `<strong>3. Condition:</strong> €${p.amount} &lt; threshold (€${state.chThreshold}) → Auto-approved and logged to Audit Trail.`,
    });
    state.chAuditLog.unshift({
      action: `Auto-Approvazione (${nowTime()})`,
      outcome: 'Approvato',
      actor: 'Sistema Automatico',
      detail: `€${p.amount} < €${state.chThreshold}`,
    });
  }
  render();
}

function finalizeChHitl(approved: boolean): void {
  const p = CH_PRESETS[state.chPreset];
  const isIt = state.lang === 'it';
  state.chAwaitingHitl = false;
  state.chSteps.push({
    kind: approved ? 'ok' : 'error',
    text: approved
      ? isIt
        ? `<strong>4. Manager Decision:</strong> <code>Approve</code> → Stato aggiornato a <strong>Approvato</strong>.`
        : `<strong>4. Manager Decision:</strong> <code>Approve</code> → Status updated to <strong>Approved</strong>.`
      : isIt
        ? `<strong>4. Manager Decision:</strong> <code>Reject</code> → Stato aggiornato a <strong>Bloccato</strong>.`
        : `<strong>4. Manager Decision:</strong> <code>Reject</code> → Status updated to <strong>Blocked</strong>.`,
  });
  state.chAuditLog.unshift({
    action: `${approved ? 'Approvato' : 'Bloccato'} da Manager (${nowTime()})`,
    outcome: approved ? 'Approvato' : isIt ? 'Bloccato' : 'Rejected',
    actor: 'Manager',
    detail: `${p.name} (€${p.amount})`,
  });
  render();
}

async function runMcpFirewall(): Promise<void> {
  const p = MCP_PRESETS[state.mcpPreset];
  const isIt = state.lang === 'it';
  state.mcpAwaitingHitl = false;
  state.mcpSteps = [
    {
      kind: 'ok',
      text: `<strong>1. Incoming MCP call:</strong> <code>${escapeHtml(p.tool)}</code> (${escapeHtml(p.target)})`,
    },
    {
      kind: p.tier === 3 ? 'warn' : 'ok',
      text: `<strong>2. Pre-Execution Risk Engine:</strong> <code>TIER ${p.tier}</code> — ${escapeHtml(isIt ? p.reasonIt : p.reasonEn)}`,
    },
  ];

  if (p.tier === 3) {
    state.mcpDriverCalls = 0;
    state.mcpAwaitingHitl = true;
    render();
    return;
  }

  state.mcpDriverCalls = 1;
  const hash = await shortSha256(`${state.mcpPrevHash}|${p.tool}|approved|${Date.now()}`);
  state.mcpPrevHash = hash;
  state.mcpSteps.push({
    kind: 'ok',
    text: `<strong>3. Executed:</strong> <code>driverCalls === 1</code> · audit hash <code>${hash}</code>`,
  });
  render();
}

async function finalizeMcpHitl(approved: boolean): Promise<void> {
  const p = MCP_PRESETS[state.mcpPreset];
  state.mcpAwaitingHitl = false;
  const status = approved ? 'approved' : 'rejected';
  const hash = await shortSha256(`${state.mcpPrevHash}|${p.tool}|${status}|${Date.now()}`);
  const prev = state.mcpPrevHash;
  state.mcpPrevHash = hash;

  if (approved) {
    state.mcpDriverCalls = 1;
    state.mcpSteps.push({
      kind: 'ok',
      text: `<strong>3. HITL Approved:</strong> <code>driverCalls === 1</code> · prevHash <code>${prev}</code> → hash <code>${hash}</code>`,
    });
  } else {
    state.mcpDriverCalls = 0;
    state.mcpSteps.push({
      kind: 'error',
      text: `<strong>3. HITL Blocked:</strong> returned <code>{ status: "rejected", isError: true }</code> · <strong><code>driverCalls === 0</code></strong> · prevHash <code>${prev}</code> → hash <code>${hash}</code>`,
    });
  }
  render();
}

function runAvvocatoValidator(): void {
  const p = AVV_PRESETS[state.avvPreset];
  const isIt = state.lang === 'it';
  const expectedVat = +(p.net * p.vatRate).toFixed(2);
  const expectedTotal = +(p.net + expectedVat).toFixed(2);
  const delta = +(p.declaredTotal - expectedTotal).toFixed(2);

  state.avvSteps = [
    {
      kind: 'ok',
      text: `<strong>1. OpenCV Deskew + Spatial OCR:</strong> <code>BoundingBox</code> extracted for <code>${escapeHtml(p.name)}</code>.`,
    },
    {
      kind: 'ok',
      text: `<strong>2. Pydantic Schema:</strong> <code>net=${p.net.toFixed(2)}</code>, <code>vat=${p.declaredVat.toFixed(2)}</code>, <code>declared_total=${p.declaredTotal.toFixed(2)}</code>.`,
    },
    {
      kind: delta === 0 ? 'ok' : 'error',
      text:
        delta === 0
          ? isIt
            ? `<strong>3. FinancialValidator (OK):</strong> €${p.net.toFixed(2)} + €${expectedVat.toFixed(2)} = <strong>€${expectedTotal.toFixed(2)}</strong>. Quadratura verificata (0% errori).`
            : `<strong>3. FinancialValidator (PASS):</strong> €${p.net.toFixed(2)} + €${expectedVat.toFixed(2)} = <strong>€${expectedTotal.toFixed(2)}</strong>. Exact algebraic match.`
          : isIt
            ? `<strong>3. FinancialValidator (BLOCCATO):</strong> atteso <strong>€${expectedTotal.toFixed(2)}</strong> vs dichiarato <strong>€${p.declaredTotal.toFixed(2)}</strong> (delta <code>${delta.toFixed(2)}€</code>). <em>Zero Silent Correction</em>: output respinto per verifica umana.`
            : `<strong>3. FinancialValidator (BLOCKED):</strong> expected <strong>€${expectedTotal.toFixed(2)}</strong> vs declared <strong>€${p.declaredTotal.toFixed(2)}</strong> (delta <code>€${delta.toFixed(2)}</code>). <em>Zero Silent Correction</em>: flagged for human review.`,
    },
  ];
  render();
}

function bindEvents(): void {
  document.querySelectorAll<HTMLButtonElement>('[data-lang]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.lang = btn.dataset.lang as Lang;
      render();
    });
  });

  document.querySelector('#menuToggle')?.addEventListener('click', () => {
    state.menuOpen = !state.menuOpen;
    document.querySelector('#mobileDrawer')?.classList.toggle('open', state.menuOpen);
  });

  document.querySelectorAll('#mobileDrawer a').forEach((link) => {
    link.addEventListener('click', () => {
      state.menuOpen = false;
      document.querySelector('#mobileDrawer')?.classList.remove('open');
    });
  });

  document.querySelectorAll<HTMLButtonElement>('[data-copy-email]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(EMAIL);
        showToast(copy[state.lang].contact.copied);
      } catch {
        showToast(EMAIL);
      }
    });
  });

  document.querySelectorAll<HTMLButtonElement>('[data-gallery]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.galleryIdx = Number(btn.dataset.gallery);
      render();
    });
  });

  document.querySelectorAll<HTMLButtonElement>('[data-demo-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activeDemo = btn.dataset.demoTab as State['activeDemo'];
      render();
    });
  });

  document.querySelectorAll<HTMLButtonElement>('[data-jump-demo]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activeDemo = btn.dataset.jumpDemo as State['activeDemo'];
      render();
      document.querySelector('#demos')?.scrollIntoView({ behavior: 'smooth' });
    });
  });

  document.querySelectorAll<HTMLButtonElement>('[data-ch-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.chPreset = Number(btn.dataset.chPreset);
      state.chAwaitingHitl = false;
      state.chSteps = [];
      render();
    });
  });

  document.querySelector<HTMLInputElement>('#chThreshold')?.addEventListener('change', (e) => {
    const val = Number((e.target as HTMLInputElement).value);
    state.chThreshold = Number.isFinite(val) && val > 0 ? val : 1000;
    render();
  });

  document.querySelector('#runChBtn')?.addEventListener('click', runComplianceFlow);
  document.querySelector('#resetChBtn')?.addEventListener('click', () => {
    state.chSteps = [];
    state.chAwaitingHitl = false;
    state.chAuditLog = [];
    render();
  });
  document.querySelector('#chApproveBtn')?.addEventListener('click', () => finalizeChHitl(true));
  document.querySelector('#chRejectBtn')?.addEventListener('click', () => finalizeChHitl(false));

  document.querySelectorAll<HTMLButtonElement>('[data-mcp-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.mcpPreset = Number(btn.dataset.mcpPreset);
      state.mcpAwaitingHitl = false;
      state.mcpSteps = [];
      state.mcpDriverCalls = null;
      render();
    });
  });
  document.querySelector('#runMcpBtn')?.addEventListener('click', () => void runMcpFirewall());
  document.querySelector('#mcpApproveBtn')?.addEventListener('click', () => void finalizeMcpHitl(true));
  document.querySelector('#mcpDeclineBtn')?.addEventListener('click', () => void finalizeMcpHitl(false));

  document.querySelectorAll<HTMLButtonElement>('[data-avv-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.avvPreset = Number(btn.dataset.avvPreset);
      state.avvSteps = [];
      render();
    });
  });
  document.querySelector('#runAvvBtn')?.addEventListener('click', runAvvocatoValidator);
}

render();
