#!/usr/bin/env node

/**
 * Guard test for:
 * 1) Compare page mathematical accuracy (unrounded formula -> rounded display)
 *    across all locale files and built static HTML defaults (zero "--"/"---" placeholders).
 * 2) Aspect-ratio calculator schema hygiene across all built locales
 *    (no deprecated HowTo, no 404 guide image, no stale screensize.cc domain,
 *    no hardcoded English FAQPage leaked into non-English pages).
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');

const repoRoot = path.join(__dirname, '..');
const buildRoot = path.join(repoRoot, 'multilang-build');
const CM_PER_INCH = 2.54;

function calc16x9(diagonalInches) {
    const ratio = 16 / 9;
    const heightIn = Math.sqrt((diagonalInches * diagonalInches) / (1 + ratio * ratio));
    const widthIn = heightIn * ratio;
    const areaIn2 = widthIn * heightIn;
    const widthCm = widthIn * CM_PER_INCH;
    const heightCm = heightIn * CM_PER_INCH;
    const areaCm2 = areaIn2 * CM_PER_INCH * CM_PER_INCH;
    const diagFor = (w, h) => {
        const r = w / h;
        const hh = Math.sqrt(areaIn2 / r);
        const ww = hh * r;
        return Math.sqrt(ww * ww + hh * hh);
    };
    return {
        widthIn,
        heightIn,
        areaIn2,
        widthCm,
        heightCm,
        areaCm2,
        as4x3In: diagFor(4, 3),
        as16x9In: diagFor(16, 9),
        as235x1In: diagFor(2.35, 1)
    };
}

function fmt2(n) {
    return String(parseFloat(n.toFixed(2)));
}

function extractElementText(html, id) {
    const re = new RegExp(`id="${id}"[^>]*>([^<]+)<`, 'i');
    const match = html.match(re);
    assert.ok(match, `Missing element #${id}`);
    return match[1].trim();
}

function verifyFormulaAndLocales() {
    const d24 = calc16x9(24);
    const d27 = calc16x9(27);
    const areaDiffPct = ((d27.areaIn2 - d24.areaIn2) / d24.areaIn2) * 100;

    assert.strictEqual(d24.areaIn2.toFixed(1), '246.1', '24-inch 16:9 exact area in in^2');
    assert.strictEqual(d27.areaIn2.toFixed(1), '311.5', '27-inch 16:9 exact area in in^2');
    assert.strictEqual(Math.round(d24.areaCm2), 1588, '24-inch 16:9 exact area in cm^2');
    assert.strictEqual(Math.round(d27.areaCm2), 2010, '27-inch 16:9 exact area in cm^2');
    assert.strictEqual(areaDiffPct.toFixed(1), '26.6', '27 vs 24 area delta pct');

    const localesDir = path.join(repoRoot, 'locales');
    const locales = fs.readdirSync(localesDir).filter(name =>
        fs.existsSync(path.join(localesDir, name, 'translation.json'))
    );
    assert.ok(locales.length >= 7, 'Expected at least 7 locale files');

    locales.forEach(lang => {
        const data = JSON.parse(
            fs.readFileSync(path.join(localesDir, lang, 'translation.json'), 'utf8')
        );
        const lead = data?.olabCalcA?.cmpFaq1Lead;
        assert.ok(typeof lead === 'string' && lead.length > 0, `${lang}: missing olabCalcA.cmpFaq1Lead`);

        // Must never contain the legacy cm^2/10-as-in^2 unit error
        assert.ok(
            !/201[.,]0\s*in²|158[.,]8\s*in²/i.test(lead),
            `${lang}: cmpFaq1Lead still contains broken area unit (${lead})`
        );

        if (lang !== 'ja') {
            assert.ok(/311[.,]5\s*in²/.test(lead), `${lang}: cmpFaq1Lead missing 311.5 in² (${lead})`);
            assert.ok(/246[.,]1\s*in²/.test(lead), `${lang}: cmpFaq1Lead missing 246.1 in² (${lead})`);
            assert.ok(/2[.,\s\u00a0]?010\s*cm²/.test(lead), `${lang}: cmpFaq1Lead missing 2,010 cm² (${lead})`);
            assert.ok(/1[.,\s\u00a0]?588\s*cm²/.test(lead), `${lang}: cmpFaq1Lead missing 1,588 cm² (${lead})`);
        }
    });

    return { d24, d27, areaDiffPct };
}

function verifyBuiltComparePages({ d24, d27, areaDiffPct }) {
    const compareLangs = ['en', 'zh', 'de', 'es', 'pt', 'fr', 'ja'];
    const idsToCheck = [
        'readout-d1-dims', 'readout-d2-dims', 'readout-area-delta',
        'width1', 'width2', 'height1', 'height2', 'area1', 'area2',
        'as-4x3-1', 'as-4x3-2', 'as-16x9-1', 'as-16x9-2', 'as-235x1-1', 'as-235x1-2',
        'comp-actual1', 'comp-actual2', 'comp-4x3-1', 'comp-4x3-2',
        'comp-16x9-1', 'comp-16x9-2', 'comp-235x1-1', 'comp-235x1-2'
    ];

    compareLangs.forEach(lang => {
        const relPath = lang === 'en'
            ? path.join('devices', 'compare.html')
            : path.join(lang, 'devices', 'compare.html');
        const fullPath = path.join(buildRoot, relPath);
        assert.ok(fs.existsSync(fullPath), `Built compare page missing: ${relPath}`);
        const html = fs.readFileSync(fullPath, 'utf8');

        assert.ok(!/201[.,]0\s*in²|158[.,]8\s*in²/i.test(html), `${relPath}: leaked broken FAQ area`);

        idsToCheck.forEach(id => {
            const val = extractElementText(html, id);
            assert.ok(!/^-{2,3}$/.test(val), `${relPath}: #${id} must not be static placeholder "${val}"`);
        });

        const isJa = lang === 'ja';
        const expectedD1Dims = isJa
            ? `${fmt2(d24.widthCm)} × ${fmt2(d24.heightCm)} cm`
            : `${fmt2(d24.widthIn)} × ${fmt2(d24.heightIn)}″`;
        const expectedD2Dims = isJa
            ? `${fmt2(d27.widthCm)} × ${fmt2(d27.heightCm)} cm`
            : `${fmt2(d27.widthIn)} × ${fmt2(d27.heightIn)}″`;

        assert.strictEqual(extractElementText(html, 'readout-d1-dims'), expectedD1Dims, `${relPath}: readout-d1-dims mismatch`);
        assert.strictEqual(extractElementText(html, 'readout-d2-dims'), expectedD2Dims, `${relPath}: readout-d2-dims mismatch`);
        assert.strictEqual(extractElementText(html, 'readout-area-delta'), `+${fmt2(areaDiffPct)}%`, `${relPath}: readout-area-delta mismatch`);

        const expectedArea1 = isJa ? `${fmt2(d24.areaCm2)} cm²` : `${fmt2(d24.areaIn2)} inches²`;
        const expectedArea2 = isJa ? `${fmt2(d27.areaCm2)} cm²` : `${fmt2(d27.areaIn2)} inches²`;
        assert.strictEqual(extractElementText(html, 'area1'), expectedArea1, `${relPath}: area1 mismatch`);
        assert.strictEqual(extractElementText(html, 'area2'), expectedArea2, `${relPath}: area2 mismatch`);

        const expected4x3_1 = isJa ? `${fmt2(d24.as4x3In * CM_PER_INCH)} cm` : `${fmt2(d24.as4x3In)} inches`;
        const expected235_2 = isJa ? `${fmt2(d27.as235x1In * CM_PER_INCH)} cm` : `${fmt2(d27.as235x1In)} inches`;
        assert.strictEqual(extractElementText(html, 'as-4x3-1'), expected4x3_1, `${relPath}: as-4x3-1 mismatch`);
        assert.strictEqual(extractElementText(html, 'as-235x1-2'), expected235_2, `${relPath}: as-235x1-2 mismatch`);
    });
}

function verifyAspectRatioSchemaHygiene() {
    const i18nJs = fs.readFileSync(path.join(repoRoot, 'js', 'i18n.js'), 'utf8');
    assert.ok(!/screensize\.cc/i.test(i18nJs), 'js/i18n.js must not reference retired domain screensize.cc');
    assert.ok(!/aspect-ratio-calculator-guide\.jpg/i.test(i18nJs), 'js/i18n.js must not reference missing guide image');

    const aspectLangs = ['en', 'zh', 'de', 'es', 'pt', 'fr'];
    aspectLangs.forEach(lang => {
        const relPath = lang === 'en'
            ? path.join('devices', 'aspect-ratio-calculator.html')
            : path.join(lang, 'devices', 'aspect-ratio-calculator.html');
        const fullPath = path.join(buildRoot, relPath);
        assert.ok(fs.existsSync(fullPath), `Built aspect-ratio page missing: ${relPath}`);
        const html = fs.readFileSync(fullPath, 'utf8');

        assert.ok(!/"@type"\s*:\s*"HowTo"/i.test(html), `${relPath}: deprecated HowTo JSON-LD must be removed`);
        assert.ok(!/aspect-ratio-calculator-guide\.jpg/i.test(html), `${relPath}: missing 404 image reference must be removed`);
        assert.ok(!/screensize\.cc/i.test(html), `${relPath}: retired domain screensize.cc must not appear`);
        assert.ok(/"@type"\s*:\s*"WebApplication"/i.test(html), `${relPath}: WebApplication JSON-LD must remain intact`);

        const jsonLdScripts = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)];
        assert.ok(jsonLdScripts.length >= 1, `${relPath}: expected at least one valid JSON-LD block`);
        const allTypes = [];
        jsonLdScripts.forEach((m, idx) => {
            const parsed = JSON.parse(m[1]);
            const nodes = Array.isArray(parsed['@graph']) ? parsed['@graph'] : [parsed];
            nodes.forEach(node => {
                const t = node && node['@type'];
                if (t) allTypes.push(t);
                assert.notStrictEqual(t, 'HowTo', `${relPath}: JSON-LD #${idx} must not contain HowTo`);
                if (lang !== 'en') {
                    assert.notStrictEqual(t, 'FAQPage', `${relPath}: non-English page must not leak hardcoded English FAQPage JSON-LD`);
                }
            });
        });
        assert.ok(allTypes.includes('WebApplication'), `${relPath}: JSON-LD must include WebApplication`);
    });
}

function run() {
    const expected = verifyFormulaAndLocales();
    verifyBuiltComparePages(expected);
    verifyAspectRatioSchemaHygiene();
    console.log('[compare-accuracy-and-schema-guard] All formula, static SSR defaults, and cross-locale schema checks passed.');
}

run();
