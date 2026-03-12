#!/usr/bin/env node
/**
 * wealthwise-screenshot  —  MCP server (stdio transport)
 *
 * Two-layer auth bypass for Puppeteer:
 *
 * Layer 1 — server-side middleware (proxy.ts):
 *   Sets `x-screenshot-bypass: wealthwise-dev` on every request.
 *   auth.ts's `authorized()` callback returns true when it sees this header
 *   in development mode, skipping the JWT cookie check.
 *
 * Layer 2 — client-side useSession() (AuthContext.tsx):
 *   Intercepts GET /api/auth/session and returns a mock OAuth session object.
 *   This makes NextAuth's useSession() return { status: 'authenticated' }
 *   so isAuthenticated=true from the first render — no redirect fires.
 *
 * Plus: ProfileContext reads from localStorage, so we seed
 *   wealthwise_profile_v3_<userId> with a complete demo profile.
 *
 * Tools
 *   screenshot          – any public page
 *   screenshot_auth     – auth-protected pages (uses both bypass layers)
 *   screenshot_element  – clip one CSS selector from a page
 *   list_screenshots    – list files in screenshots/
 *
 * Register in Cursor → Settings → MCP:
 *   {
 *     "wealthwise-screenshot": {
 *       "command": "node",
 *       "args": ["mcp/server.mjs"],
 *       "cwd": "/path/to/financial_advisorV2",
 *       "env": { "WEALTHWISE_URL": "http://localhost:3000" }
 *     }
 *   }
 */

import { McpServer }            from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z }                    from 'zod';
import { createRequire }        from 'node:module';
import fs                       from 'node:fs';
import path                     from 'node:path';
import { fileURLToPath }        from 'node:url';

const require   = createRequire(import.meta.url);
const puppeteer = require('../node_modules/puppeteer');

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT      = path.resolve(__dirname, '..');
const SHOTS_DIR = path.join(ROOT, 'screenshots');
const BASE_URL  = process.env.WEALTHWISE_URL ?? 'http://localhost:3000';

fs.mkdirSync(SHOTS_DIR, { recursive: true });

// ── Demo identity ──────────────────────────────────────────────
const DEMO_USER_ID = 'mcp-screenshot-user';
const DEMO_USER    = {
  id: DEMO_USER_ID, email: 'demo@wealthwise.ai',
  name: 'Demo User', createdAt: '2025-01-01T00:00:00.000Z',
  passwordHash: 'unused',
};
const MOCK_OAUTH_SESSION = {
  user: { id: DEMO_USER_ID, email: DEMO_USER.email, name: DEMO_USER.name, image: null },
  expires: '2099-12-31T23:59:59.999Z',
};
const DEMO_PROFILE = {
  age: 24, retirementAge: 62,
  currentCity: 'Austin, TX', moveIntent: false, futureCity: 'Austin, TX',
  hasPartner: false, partnerIncome: 0, kidsTimeline: 'none',
  dependentsCount: 0, childcareMonthly: 0, familySupportMonthly: 0,
  wentToCollege: true, pursuingGradSchool: false, gradLevel: 'none',
  career: 'Software Engineer', salary: 85000,
  salaryConfirmed: true, salaryGrowthRate: 'steady',
  sideIncome: 0, employer401kMatch: 3,
  hasSigningBonus: false, hasRSUs: false, hasTuitionReimbursement: false,
  healthInsurance: 'employer', layoffRiskPerception: 'moderate',
  industryVolatility: 'moderate', unemploymentBufferMonths: 3,
  housing: 'solo_rent', housingMonthly: 1400, homeTarget: 0,
  homeTimeline: 'someday', transport: 'transit', transportMode: 'transit',
  carPaymentMonthly: 0, carInsuranceMonthly: 0, fuelMonthly: 0,
  food: 'mix', hobbies: 'tech_gaming', conveniences: 'basic_subs',
  spendingAwareness: 'occasional', subscriptionMonthly: 45,
  annualIrregularCosts: 1200,
  debtAmount: 25000, debtBreakdown: 'student', debtPaymentPhase: 'minimum',
  debtAccounts: [{ type: 'student', balance: 25000, apr: 0.055, minimumPayment: 280 }],
  savings: 8000, existingAccounts: 'none', riskProfile: 'moderate',
  shortTermGoal: 'none', shortTermGoalAmount: 0,
  financialLiteracy: 'basic', emergencyReady: 'card',
  emergencyFundMonths: 3, liquidCash: 8000, retirementAgeConfidence: 'flexible',
  derivedRent: 1400, derivedTransportCost: 80, derivedGroceryCost: 470,
  derivedHobbyBudget: 125, derivedConvenienceCost: 65,
  derivedMonthlyExpenses: 2140, colMultiplier: 1.10,
};

// ── Viewports ──────────────────────────────────────────────────
const VP = {
  desktop: { width: 1400, height: 900,  deviceScaleFactor: 2 },
  tablet:  { width: 768,  height: 1024, deviceScaleFactor: 2 },
  mobile:  { width: 390,  height: 844,  deviceScaleFactor: 3 },
};

// ── Browser factory ────────────────────────────────────────────
function launchBrowser() {
  return puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  });
}

// ── Configure a page for auth-protected capture ───────────────
async function setupAuthPage(page) {
  // Layer 1: bypass server-side middleware JWT check
  await page.setExtraHTTPHeaders({ 'x-screenshot-bypass': 'wealthwise-dev' });

  // Layer 2: mock OAuth session so useSession() returns 'authenticated'
  await page.setRequestInterception(true);
  page.on('request', (req) => {
    if (req.url().includes('/api/auth/session')) {
      req.respond({
        status:      200,
        contentType: 'application/json',
        headers:     { 'Cache-Control': 'no-store' },
        body:        JSON.stringify(MOCK_OAUTH_SESSION),
      });
    } else {
      req.continue();
    }
  });
}

// ── Seed profile + localStorage auth into the page ────────────
async function seedProfile(page) {
  await page.evaluate(
    (user, profile, userId) => {
      localStorage.setItem('wealthwise_users_v1',   JSON.stringify([user]));
      localStorage.setItem('wealthwise_session_v1', JSON.stringify({
        id: user.id, email: user.email, name: user.name, createdAt: user.createdAt,
      }));
      localStorage.setItem(`wealthwise_profile_v3_${userId}`, JSON.stringify(profile));
      localStorage.setItem(`wealthwise_done_v3_${userId}`, 'true');
    },
    DEMO_USER, DEMO_PROFILE, DEMO_USER_ID,
  );
}

// ── Navigate to a protected page ─────────────────────────────
async function navigateProtected(page, urlPath, { delay = 3000, waitSelector } = {}) {
  await setupAuthPage(page);

  // Seed localStorage on root (needs a page context)
  await page.goto(BASE_URL, { waitUntil: 'networkidle2', timeout: 30000 });
  await seedProfile(page);

  // Navigate to target — both bypass layers are now active
  const targetBase = `${BASE_URL}${urlPath}`.split('?')[0];
  await page.goto(`${BASE_URL}${urlPath}`, { waitUntil: 'networkidle2', timeout: 30000 });
  await new Promise(r => setTimeout(r, delay));

  const ok = page.url().startsWith(targetBase);
  if (ok && waitSelector) {
    await page.waitForSelector(waitSelector, { timeout: 8000 }).catch(() => {});
  }
  return { ok, url: page.url() };
}

// ── Expand v2-shell for full-page capture ─────────────────────
async function expandShell(page) {
  await page.evaluate(() => {
    const el = document.querySelector('.v2-shell');
    if (el) { el.style.height = 'auto'; el.style.overflow = 'visible'; el.style.maxHeight = 'none'; }
  });
  await new Promise(r => setTimeout(r, 700));
}

// ── Save screenshot → { filePath, kb, b64 } ───────────────────
async function capture(page, filename, opts = {}) {
  const filePath = path.join(SHOTS_DIR, filename);
  await page.screenshot({ path: filePath, fullPage: opts.fullPage ?? true, clip: opts.clip });
  const kb  = (fs.statSync(filePath).size / 1024).toFixed(1);
  const b64 = fs.readFileSync(filePath).toString('base64');
  return { filePath, kb, b64 };
}

function navError(urlPath, finalUrl) {
  return { content: [{ type: 'text', text:
    `⚠️  Could not land on ${urlPath}\nFinal URL: ${finalUrl}\n` +
    `Check the dev server is running at ${BASE_URL}.`,
  }]};
}

// ══════════════════════════════════════════════════════════════
const server = new McpServer({ name: 'wealthwise-screenshot', version: '1.0.0' });

// ── 1. screenshot ──────────────────────────────────────────────
server.tool(
  'screenshot',
  'Capture a public (unauthenticated) page of the Wealthwise AI app.',
  {
    path:     z.string().describe('URL path, e.g. "/" or "/login"'),
    filename: z.string().optional().describe('Output filename (auto if omitted)'),
    viewport: z.enum(['desktop','tablet','mobile']).optional().default('desktop'),
    fullPage: z.boolean().optional().default(true),
    delay:    z.number().optional().default(1200),
  },
  async ({ path: urlPath, filename, viewport = 'desktop', fullPage = true, delay = 1200 }) => {
    const outName = filename ?? `${(urlPath.replace(/\//g,'-').replace(/^-/,'') || 'home')}-${viewport}.png`;
    const browser = await launchBrowser();
    try {
      const page = await browser.newPage();
      await page.setViewport(VP[viewport]);
      await page.goto(`${BASE_URL}${urlPath}`, { waitUntil: 'networkidle2', timeout: 30000 });
      await new Promise(r => setTimeout(r, delay));
      const { filePath, kb, b64 } = await capture(page, outName, { fullPage });
      return { content: [
        { type: 'text',  text:  `✅  ${outName}  (${kb} KB)  →  ${filePath}` },
        { type: 'image', data: b64, mimeType: 'image/png' },
      ]};
    } finally { await browser.close(); }
  },
);

// ── 2. screenshot_auth ─────────────────────────────────────────
server.tool(
  'screenshot_auth',
  'Capture an auth-protected page (/dashboard, /chat, /account, /edit-profile, /intake). Uses a dev bypass header + mock OAuth session so both middleware and client-side auth allow the page to render.',
  {
    path:         z.string().describe('Protected path, e.g. "/dashboard"'),
    filename:     z.string().optional(),
    viewport:     z.enum(['desktop','tablet','mobile']).optional().default('desktop'),
    fullPage:     z.boolean().optional().default(true),
    waitSelector: z.string().optional().describe('CSS selector to wait for after landing'),
    delay:        z.number().optional().default(3000),
    expand:       z.boolean().optional().default(true).describe('Expand v2-shell scroll container'),
  },
  async ({ path: urlPath, filename, viewport = 'desktop', fullPage = true, waitSelector, delay = 3000, expand = true }) => {
    const sel     = waitSelector ?? (urlPath.includes('dashboard') ? '.dash-v2' : undefined);
    const outName = filename ?? `${urlPath.replace(/\//g,'-').replace(/^-/,'')}-${viewport}.png`;
    const browser = await launchBrowser();
    try {
      const page = await browser.newPage();
      await page.setViewport(VP[viewport]);
      const { ok, url } = await navigateProtected(page, urlPath, { delay, waitSelector: sel });
      if (!ok) return navError(urlPath, url);
      if (expand) await expandShell(page);
      const { filePath, kb, b64 } = await capture(page, outName, { fullPage });
      return { content: [
        { type: 'text',  text: `✅  ${outName}  (${kb} KB)  →  ${filePath}\n📍  ${page.url()}` },
        { type: 'image', data: b64, mimeType: 'image/png' },
      ]};
    } finally { await browser.close(); }
  },
);

// ── 3. screenshot_element ──────────────────────────────────────
server.tool(
  'screenshot_element',
  'Clip a single CSS element from a page. Great for inspecting individual components without capturing the full page. Examples: ".v2-profile-bar", ".v2-sankey", ".v2-overview__health".',
  {
    path:     z.string().describe('Page path containing the element'),
    selector: z.string().describe('CSS selector of the element to clip'),
    filename: z.string().optional(),
    viewport: z.enum(['desktop','tablet','mobile']).optional().default('desktop'),
    auth:     z.boolean().optional().default(true).describe('Use auth bypass for protected pages'),
    padding:  z.number().optional().default(16).describe('Extra padding in px around element'),
    delay:    z.number().optional().default(3000),
  },
  async ({ path: urlPath, selector, filename, viewport = 'desktop', auth = true, padding = 16, delay = 3000 }) => {
    const slug    = selector.replace(/[^a-zA-Z0-9]/g,'-').replace(/-+/g,'-').replace(/^-|-$/g,'');
    const outName = filename ?? `element-${slug}-${viewport}.png`;
    const browser = await launchBrowser();
    try {
      const page = await browser.newPage();
      await page.setViewport(VP[viewport]);

      if (auth) {
        const { ok, url } = await navigateProtected(page, urlPath, { delay, waitSelector: selector });
        if (!ok) return navError(urlPath, url);
      } else {
        await page.goto(`${BASE_URL}${urlPath}`, { waitUntil: 'networkidle2' });
        await new Promise(r => setTimeout(r, delay));
      }

      await page.evaluate(s => document.querySelector(s)?.scrollIntoView({ block: 'center' }), selector);
      await new Promise(r => setTimeout(r, 500));

      const el = await page.$(selector);
      if (!el) {
        const visible = await page.evaluate(() =>
          [...document.querySelectorAll('[class]')].slice(0, 30)
            .map(e => '.' + [...e.classList][0]).filter(Boolean).join('\n'));
        return { content: [{ type: 'text', text:
          `⚠️  "${selector}" not found on ${page.url()}\n\nVisible classes:\n${visible}`,
        }]};
      }

      const box = await el.boundingBox();
      const { filePath, kb, b64 } = await capture(page, outName, {
        clip: {
          x: Math.max(0, box.x - padding), y: Math.max(0, box.y - padding),
          width: box.width + padding * 2,  height: box.height + padding * 2,
        },
      });
      return { content: [
        { type: 'text', text:
          `✅  ${outName}  (${kb} KB)\n` +
          `📐  ${Math.round(box.width)}×${Math.round(box.height)}px  +${padding}px pad\n` +
          `→   ${filePath}` },
        { type: 'image', data: b64, mimeType: 'image/png' },
      ]};
    } finally { await browser.close(); }
  },
);

// ── 4. list_screenshots ────────────────────────────────────────
server.tool(
  'list_screenshots',
  'List recent screenshots in the project screenshots/ directory.',
  {
    limit:  z.number().optional().default(20),
    filter: z.string().optional().describe('Filename substring filter'),
  },
  async ({ limit = 20, filter }) => {
    const files = fs.readdirSync(SHOTS_DIR)
      .filter(f => f.endsWith('.png') && (!filter || f.includes(filter)))
      .map(f => {
        const s = fs.statSync(path.join(SHOTS_DIR, f));
        return { name: f, mtime: s.mtime, kb: (s.size / 1024).toFixed(1) };
      })
      .sort((a, b) => b.mtime - a.mtime)
      .slice(0, limit);
    const rows = files.map(f =>
      `  ${f.name.padEnd(54)} ${String(f.kb).padStart(7)} KB  ${f.mtime.toISOString().slice(0,16)}`);
    return { content: [{ type: 'text', text:
      `📁  ${SHOTS_DIR}\n\n${files.length} file(s):\n${rows.join('\n') || '  (none)'}`,
    }]};
  },
);

// ── Start ──────────────────────────────────────────────────────
const transport = new StdioServerTransport();
await server.connect(transport);
