#!/usr/bin/env node
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const BASE = process.argv[2] ?? 'http://localhost:3002';
const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'screenshots');

const viewports = [
  { label: 'desktop', width: 1400, height: 900 },
  { label: 'mobile', width: 390, height: 844 },
];

const USER_ID = 'guest';
const PROFILE = {
  age: 30,
  retirementAge: 65,
  currentCity: 'Jersey City',
  moveIntent: false,
  futureCity: 'Jersey City',
  hasPartner: false,
  partnerIncome: 0,
  kidsTimeline: 'none',
  career: 'Software Engineering',
  salary: 100000,
  salaryConfirmed: true,
  salaryGrowthRate: 'steady',
  sideIncome: 0,
  employer401kMatch: 4,
  healthInsurance: 'employer',
  housing: 'rent',
  transport: 'car',
  food: 'mix',
  hobbies: 'fitness',
  conveniences: 'basic_subs',
  debtAmount: 0,
  savings: 25000,
  existingAccounts: '401k_ira',
  riskProfile: 'moderate',
  shortTermGoal: 'house_down',
  derivedRent: 2200,
  derivedTransportCost: 520,
  derivedGroceryCost: 650,
  derivedHobbyBudget: 180,
  derivedConvenienceCost: 80,
  derivedMonthlyExpenses: 3630,
  colMultiplier: 1.2,
};

fs.mkdirSync(OUT, { recursive: true });

function assertEngulf(label, viewportHeight, box, selector) {
  const minHeight = viewportHeight * 0.98;
  if (!box || box.height < minHeight) {
    throw new Error(`${label}: ${selector} height ${box?.height ?? 0}px is below ${Math.round(minHeight)}px`);
  }
}

function assertReadableVisuals(label, viewportWidth, boxes) {
  const minWidth = viewportWidth >= 800 ? 900 : 320;
  boxes.forEach((box, index) => {
    if (!box || box.width < minWidth) {
      throw new Error(`${label}: visualization ${index + 1} width ${box?.width ?? 0}px is below readable minimum ${minWidth}px`);
    }
  });
}

const browser = await chromium.launch({ headless: true });

try {
  for (const vp of viewports) {
    const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
    await page.goto(BASE, { waitUntil: 'networkidle' });
    await page.evaluate((userId) => {
      localStorage.removeItem(`wealthwise_profile_v3_${userId}`);
      localStorage.removeItem(`wealthwise_done_v3_${userId}`);
      localStorage.removeItem('wealthwise_draft_v1_guest');
      sessionStorage.clear();
    }, USER_ID);

    await page.goto(`${BASE}/chat`, { waitUntil: 'networkidle' });
    await page.waitForSelector('.chat-hero', { timeout: 15000 });
    await page.waitForSelector('.chat-page-intake-section', { timeout: 15000 });

    const heroBox = await page.locator('.chat-hero').boundingBox();
    const intakeBox = await page.locator('.chat-page-intake-section').boundingBox();
    const chatBox = await page.locator('.intake-chat').boundingBox();
    assertEngulf(vp.label, vp.height, heroBox, '.chat-hero');
    assertEngulf(vp.label, vp.height, intakeBox, '.chat-page-intake-section');

    if (!chatBox || chatBox.height < vp.height * 0.86) {
      throw new Error(`${vp.label}: .intake-chat height ${chatBox?.height ?? 0}px is too short for the second viewport`);
    }

    const heroVisible = await page.locator('.chat-hero__title').isVisible();
    if (!heroVisible) throw new Error(`${vp.label}: hero title is not visible on initial load`);

    await page.screenshot({
      path: path.join(OUT, `chat-layout-hero-${vp.label}.png`),
      fullPage: false,
    });

    await page.locator('.chat-page-intake-section').evaluate((el) => {
      el.scrollIntoView({ block: 'start', inline: 'nearest' });
    });
    await page.waitForTimeout(500);

    const intakeViewportTop = await page.locator('.chat-page-intake-section').evaluate((el) => el.getBoundingClientRect().top);
    if (Math.abs(intakeViewportTop) > 2) {
      throw new Error(`${vp.label}: intake section did not align with viewport after scroll; top=${intakeViewportTop}`);
    }

    const chatVisible = await page.locator('.intake-chat').isVisible();
    if (!chatVisible) throw new Error(`${vp.label}: intake chat is not visible after scrolling`);

    await page.screenshot({
      path: path.join(OUT, `chat-layout-intake-${vp.label}.png`),
      fullPage: false,
    });

    console.log(`${vp.label}: hero ${Math.round(heroBox.height)}px, intake ${Math.round(intakeBox.height)}px, chat ${Math.round(chatBox.height)}px`);
    await page.close();

    const completePage = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
    await completePage.goto(BASE, { waitUntil: 'networkidle' });
    await completePage.evaluate(({ profile, userId }) => {
      localStorage.setItem(`wealthwise_profile_v3_${userId}`, JSON.stringify(profile));
      localStorage.setItem(`wealthwise_done_v3_${userId}`, 'true');
      sessionStorage.clear();
    }, { profile: PROFILE, userId: USER_ID });
    const apiResponses = [];
    completePage.on('response', async (response) => {
      if (response.url().includes('/api/chat')) {
        apiResponses.push({
          status: response.status(),
          ok: response.ok(),
          text: await response.text().catch(() => '<unreadable>'),
        });
      }
    });

    await completePage.goto(`${BASE}/chat`, { waitUntil: 'networkidle' });
    await completePage.waitForSelector('.pc-embedded-shell', { timeout: 15000 });

    const completeHeroBox = await completePage.locator('.chat-hero').boundingBox();
    const completeSectionBox = await completePage.locator('.chat-page-intake-section').boundingBox();
    assertEngulf(`${vp.label} complete`, vp.height, completeHeroBox, '.chat-hero');
    assertEngulf(`${vp.label} complete`, vp.height, completeSectionBox, '.chat-page-intake-section');

    if (await completePage.locator('.profile-ready').count() > 0) {
      throw new Error(`${vp.label}: deprecated .profile-ready panel still exists`);
    }

    if (await completePage.locator('.advisor-launcher').count() > 0) {
      throw new Error(`${vp.label}: deprecated advisor launcher still exists`);
    }

    if (await completePage.locator('.advisor-popup').count() > 0) {
      throw new Error(`${vp.label}: deprecated advisor popup still exists`);
    }

    await completePage.screenshot({
      path: path.join(OUT, `chat-layout-complete-hero-${vp.label}.png`),
      fullPage: false,
    });

    await completePage.locator('.chat-page-intake-section').evaluate((el) => {
      el.scrollIntoView({ block: 'start', inline: 'nearest' });
    });
    await completePage.waitForTimeout(700);

    const mainChatVisible = await completePage.locator('.pc-embedded-shell').isVisible();
    if (!mainChatVisible) throw new Error(`${vp.label}: embedded advisor chat is not visible after scrolling`);

    const vizCount = await completePage.locator('.pc-embedded-shell .pc-messages .chat-viz').count();
    if (vizCount < 3) {
      throw new Error(`${vp.label}: expected at least 3 completed recap visualizations, got ${vizCount}`);
    }

    const vizBoxes = await completePage.locator('.pc-embedded-shell .pc-messages .chat-viz').evaluateAll((nodes) => (
      nodes.map((node) => node.getBoundingClientRect().toJSON())
    ));
    assertReadableVisuals(`${vp.label} complete recap`, vp.width, vizBoxes);

    if (!await completePage.getByLabel('Message input').isVisible()) {
      throw new Error(`${vp.label}: main chat input is not visible`);
    }

    if (!await completePage.getByRole('button', { name: 'Show financial visuals' }).isVisible()) {
      throw new Error(`${vp.label}: show visuals button is not visible`);
    }

    await completePage.screenshot({
      path: path.join(OUT, `chat-layout-complete-main-chat-${vp.label}.png`),
      fullPage: false,
    });

    await completePage.getByRole('button', { name: /Choose quick reply: Show my budget/i }).click();
    await completePage.waitForResponse((response) => response.url().includes('/api/chat'), { timeout: 20000 }).catch(() => null);
    await completePage.waitForTimeout(1200);

    if (!await completePage.getByText('Show my budget').isVisible()) {
      throw new Error(`${vp.label}: quick reply did not send into main chat`);
    }

    const badApiResponse = apiResponses.find((response) => !response.ok);
    if (badApiResponse) {
      throw new Error(`${vp.label}: /api/chat returned ${badApiResponse.status}`);
    }

    await completePage.getByRole('button', { name: 'Show financial visuals' }).click();
    await completePage.waitForSelector('.pc-visual-drawer .chat-viz', { timeout: 15000 });
    const drawerVizBoxes = await completePage.locator('.pc-visual-drawer .chat-viz').evaluateAll((nodes) => (
      nodes.map((node) => node.getBoundingClientRect().toJSON())
    ));
    const drawerMinWidth = vp.width >= 800 ? 470 : 300;
    drawerVizBoxes.forEach((box, index) => {
      if (!box || box.width < drawerMinWidth) {
        throw new Error(`${vp.label} drawer: visualization ${index + 1} width ${box?.width ?? 0}px is below readable minimum ${drawerMinWidth}px`);
      }
    });

    const drawerInput = completePage.getByLabel('Ask about these visuals');
    if (!await drawerInput.isVisible()) {
      throw new Error(`${vp.label}: visual drawer chat input is not visible`);
    }

    await completePage.waitForTimeout(300);
    const drawerInputFocused = await drawerInput.evaluate((node) => document.activeElement === node);
    if (!drawerInputFocused) {
      throw new Error(`${vp.label}: visual drawer chat input was not focused after opening`);
    }

    await completePage.screenshot({
      path: path.join(OUT, `chat-layout-complete-visual-drawer-${vp.label}.png`),
      fullPage: false,
    });

    await drawerInput.fill('What does my cash flow mean?');
    await completePage.getByRole('button', { name: 'Send visual question' }).click();
    await completePage.waitForResponse((response) => response.url().includes('/api/chat'), { timeout: 20000 }).catch(() => null);
    await completePage.waitForTimeout(800);

    if (await completePage.locator('.pc-visual-drawer').count() > 0) {
      throw new Error(`${vp.label}: visual drawer did not close after sending a visual question`);
    }

    if (!await completePage.getByText('What does my cash flow mean?').isVisible()) {
      throw new Error(`${vp.label}: visual drawer question did not send into main chat`);
    }

    await completePage.getByRole('button', { name: 'Show financial visuals' }).click();
    await completePage.waitForSelector('.pc-visual-drawer .chat-viz', { timeout: 15000 });
    await completePage.getByRole('button', { name: 'Close financial visuals' }).click();
    if (await completePage.locator('.pc-visual-drawer').count() > 0) {
      throw new Error(`${vp.label}: visual drawer did not close`);
    }

    console.log(`${vp.label} complete: hero ${Math.round(completeHeroBox.height)}px, recap visualizations ${vizCount}, recap width ${Math.round(vizBoxes[0].width)}px, drawer width ${Math.round(drawerVizBoxes[0].width)}px`);
    await completePage.close();
  }
} finally {
  await browser.close();
}
