#!/usr/bin/env node
/**
 * visual-diff.mjs — Compare current screenshots against baseline PNGs.
 *
 * Usage:
 *   node scripts/visual-diff.mjs [--update-baseline]
 *
 * How it works:
 *   1. Reads every PNG in screenshots/baseline/
 *   2. Compares each to its counterpart in screenshots/
 *   3. Writes diff images to screenshots/diff/
 *   4. Exits with code 1 if any image exceeds the threshold (default 1%)
 *
 * Flags:
 *   --update-baseline   Copy current screenshots/ into screenshots/baseline/
 *                        (creates the initial reference set)
 *   --threshold <n>      Pixel diff percentage threshold (default: 1)
 */
import fs from 'node:fs';
import path from 'node:path';
import { PNG } from 'pngjs';
import pixelmatch from 'pixelmatch';

const ROOT = path.resolve(import.meta.dirname, '..');
const SCREENSHOTS = path.join(ROOT, 'screenshots');
const BASELINE = path.join(SCREENSHOTS, 'baseline');
const DIFF_DIR = path.join(SCREENSHOTS, 'diff');

const args = process.argv.slice(2);
const updateBaseline = args.includes('--update-baseline');
const thresholdIdx = args.indexOf('--threshold');
const THRESHOLD = thresholdIdx !== -1 ? parseFloat(args[thresholdIdx + 1]) : 1;

// ── Update baseline mode ──────────────────────────────────
if (updateBaseline) {
    console.log('📦 Updating baseline screenshots…');
    fs.mkdirSync(BASELINE, { recursive: true });

    const pngs = fs.readdirSync(SCREENSHOTS).filter(f => f.endsWith('.png'));
    let copied = 0;
    for (const file of pngs) {
        fs.copyFileSync(path.join(SCREENSHOTS, file), path.join(BASELINE, file));
        copied++;
    }
    console.log(`✅ Copied ${copied} screenshots to screenshots/baseline/`);
    process.exit(0);
}

// ── Diff mode ─────────────────────────────────────────────
if (!fs.existsSync(BASELINE)) {
    console.error('❌ No baseline directory found. Run with --update-baseline first.');
    process.exit(1);
}

fs.mkdirSync(DIFF_DIR, { recursive: true });

const baselineFiles = fs.readdirSync(BASELINE).filter(f => f.endsWith('.png'));
if (baselineFiles.length === 0) {
    console.error('❌ No baseline PNGs found in screenshots/baseline/');
    process.exit(1);
}

console.log(`\n🔍 Visual Regression — comparing ${baselineFiles.length} screenshots`);
console.log(`   Threshold: ${THRESHOLD}% pixel difference\n`);

let failures = 0;
let passes = 0;
let skipped = 0;

for (const file of baselineFiles) {
    const baselinePath = path.join(BASELINE, file);
    const currentPath = path.join(SCREENSHOTS, file);

    if (!fs.existsSync(currentPath)) {
        console.log(`  ⚠ SKIP  ${file} (no current screenshot)`);
        skipped++;
        continue;
    }

    const baseImg = PNG.sync.read(fs.readFileSync(baselinePath));
    const currImg = PNG.sync.read(fs.readFileSync(currentPath));

    // Handle dimension mismatches
    if (baseImg.width !== currImg.width || baseImg.height !== currImg.height) {
        console.log(`  ❌ FAIL  ${file} — dimensions differ: baseline ${baseImg.width}×${baseImg.height} vs current ${currImg.width}×${currImg.height}`);
        failures++;
        continue;
    }

    const { width, height } = baseImg;
    const diff = new PNG({ width, height });
    const totalPixels = width * height;

    const mismatchedPixels = pixelmatch(
        baseImg.data,
        currImg.data,
        diff.data,
        width,
        height,
        { threshold: 0.1 },
    );

    const diffPercent = ((mismatchedPixels / totalPixels) * 100);
    const passed = diffPercent < THRESHOLD;

    if (passed) {
        console.log(`  ✅ PASS  ${file} (${diffPercent.toFixed(3)}%)`);
        passes++;
    } else {
        console.log(`  ❌ FAIL  ${file} (${diffPercent.toFixed(3)}% > ${THRESHOLD}%)`);
        // Write diff image
        const diffPath = path.join(DIFF_DIR, `diff-${file}`);
        fs.writeFileSync(diffPath, PNG.sync.write(diff));
        console.log(`          → diff saved to screenshots/diff/diff-${file}`);
        failures++;
    }
}

// ── Summary ───────────────────────────────────────────────
console.log(`\n═══════════════════════════════════════════════`);
console.log(`  Passed:  ${passes}`);
console.log(`  Failed:  ${failures}`);
console.log(`  Skipped: ${skipped}`);
console.log(`═══════════════════════════════════════════════\n`);

if (failures > 0) {
    console.error(`❌ ${failures} screenshot(s) exceeded the ${THRESHOLD}% threshold.`);
    process.exit(1);
} else {
    console.log('✅ All screenshots within threshold.');
    process.exit(0);
}
