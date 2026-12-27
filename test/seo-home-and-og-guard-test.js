const assert = require('assert');
const fs = require('fs');
const path = require('path');
const MultiLangBuilder = require('../build/multilang-builder');

const BUILD_DIR = path.join(process.cwd(), 'multilang-build');

// All root EN pages currently keep og:title and twitter:title aligned with <title>.
// Keep this set empty; never allowlist new drift.
const LEGACY_EN_OG_TITLE_ALLOWLIST = new Set([]);

function readHtml(rel) {
    const full = path.join(BUILD_DIR, rel);
    assert.ok(fs.existsSync(full), `Missing built HTML: ${rel}`);
    return fs.readFileSync(full, 'utf8');
}

function decodeBasicEntities(text) {
    return text
        .replace(/&amp;/g, '&')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .trim();
}

function testRootEnOgTitleConsistency() {
    const devicesDir = path.join(BUILD_DIR, 'devices');
    const rootEnPages = [
        'index.html',
        'resolution-test.html',
        ...fs.readdirSync(devicesDir).filter(f => f.endsWith('.html')).sort().map(f => `devices/${f}`)
    ];

    assert.ok(rootEnPages.length >= 17, `Expected >= 17 root EN pages, found ${rootEnPages.length}`);

    for (const rel of rootEnPages) {
        const html = readHtml(rel);
        const title = decodeBasicEntities(html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1] || '');
        const ogTitle = decodeBasicEntities(html.match(/<meta\s+property="og:title"\s+content="([^"]+)"/i)?.[1] || '');
        const twTitle = decodeBasicEntities(html.match(/<meta\s+name="twitter:title"\s+content="([^"]+)"/i)?.[1] || '');

        assert.ok(title.length > 0, `${rel}: missing <title>`);
        assert.ok(ogTitle.length > 0, `${rel}: missing og:title`);
        assert.ok(twTitle.length > 0, `${rel}: missing twitter:title`);

        if (LEGACY_EN_OG_TITLE_ALLOWLIST.has(rel)) {
            assert.ok(
                ogTitle !== title || twTitle !== title,
                `${rel}: now matches <title>; remove it from LEGACY_EN_OG_TITLE_ALLOWLIST`
            );
            continue;
        }

        assert.strictEqual(ogTitle, title, `${rel}: og:title drifted from <title> (sync build/pages-config.json)`);
        assert.strictEqual(twTitle, title, `${rel}: twitter:title drifted from <title>`);
    }

    return rootEnPages.length;
}

function testAllSevenHomepagesIntegrity() {
    const pagesConfig = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'build', 'pages-config.json'), 'utf8'));
    const homeCfg = (pagesConfig.pages || []).find(p => p.name === 'index')?.config || {};
    const expectedDateModifiedByLang = homeCfg.date_modified_by_lang || {};
    const homeSpecs = [
        { lang: 'en', rel: 'index.html', expectedCta: '/devices/laptop-screen-size-checker' },
        { lang: 'zh', rel: 'zh/index.html', expectedCta: null },
        { lang: 'de', rel: 'de/index.html', expectedCta: '/de/devices/laptop-screen-size-checker' },
        { lang: 'es', rel: 'es/index.html', expectedCta: '/es/devices/laptop-screen-size-checker' },
        { lang: 'pt', rel: 'pt/index.html', expectedCta: '/pt/devices/laptop-screen-size-checker' },
        { lang: 'fr', rel: 'fr/index.html', expectedCta: '/fr/devices/laptop-screen-size-checker' },
        { lang: 'ja', rel: 'ja/index.html', expectedCta: null }
    ];

    for (const spec of homeSpecs) {
        const html = readHtml(spec.rel);

        // 1. Exactly one non-empty hero subtitle
        const subtitleMatches = [...html.matchAll(/<p[^>]*class="[^"]*hero-subtitle[^"]*"[^>]*>([\s\S]*?)<\/p>/gi)];
        assert.strictEqual(subtitleMatches.length, 1, `${spec.rel}: expected exactly 1 .hero-subtitle, found ${subtitleMatches.length}`);
        const subtitleText = subtitleMatches[0][1].replace(/<[^>]+>/g, '').trim();
        assert.ok(subtitleText.length >= 10, `${spec.rel}: .hero-subtitle is unexpectedly empty/short`);

        // 2. Exactly one non-empty SVG bottom caption at y="216"
        const captionMatches = [...html.matchAll(/<text[^>]*\by="216"[^>]*>([\s\S]*?)<\/text>/gi)];
        assert.strictEqual(captionMatches.length, 1, `${spec.rel}: expected exactly 1 SVG caption (y="216"), found ${captionMatches.length}`);
        const captionText = captionMatches[0][1].replace(/<[^>]+>/g, '').trim();
        assert.ok(captionText.length >= 10, `${spec.rel}: SVG caption is unexpectedly empty/short`);

        // 3. Non-empty SVG aria-label
        const svgAria = html.match(/<svg[^>]*id="bento-screen-svg"[^>]*aria-label="([^"]+)"/i)?.[1]?.trim() || '';
        assert.ok(svgAria.length >= 5, `${spec.rel}: #bento-screen-svg aria-label is empty`);

        // 4. Non-empty Screen card copy button aria-label
        const copyAria = html.match(/<button[^>]*id="screen-resolution-display"[^>]*aria-label="([^"]+)"/i)?.[1]?.trim() || '';
        assert.ok(copyAria.length >= 5, `${spec.rel}: #screen-resolution-display aria-label is empty`);

        // 5. Home size guide CTA presence & exact localized href
        const ctaMatches = [...html.matchAll(/<a[^>]*href="([^"]+)"[^>]*data-home-size-guide[^>]*>([\s\S]*?)<\/a>/gi)];
        if (spec.expectedCta) {
            assert.strictEqual(ctaMatches.length, 1, `${spec.rel}: expected 1 [data-home-size-guide] CTA`);
            assert.strictEqual(ctaMatches[0][1], spec.expectedCta, `${spec.rel}: CTA href mismatch`);
            assert.ok(ctaMatches[0][2].replace(/<[^>]+>/g, '').trim().length >= 5, `${spec.rel}: CTA text empty`);
        } else {
            assert.strictEqual(ctaMatches.length, 0, `${spec.rel}: unexpected [data-home-size-guide] CTA`);
        }

        // 6. All 7 homepages must keep description === og:description === twitter:description;
        //    non-EN homepages must also keep <title> === og:title === twitter:title.
        const desc = decodeBasicEntities(html.match(/<meta\s+name="description"\s+content="([^"]+)"/i)?.[1] || '');
        const ogDesc = decodeBasicEntities(html.match(/<meta\s+property="og:description"\s+content="([^"]+)"/i)?.[1] || '');
        const twDesc = decodeBasicEntities(html.match(/<meta\s+name="twitter:description"\s+content="([^"]+)"/i)?.[1] || '');
        assert.ok(desc.length > 0, `${spec.rel}: missing meta description`);
        assert.strictEqual(ogDesc, desc, `${spec.rel}: og:description mismatch`);
        assert.strictEqual(twDesc, desc, `${spec.rel}: twitter:description mismatch`);

        if (spec.lang === 'zh') {
            assert.ok(!/刷新率（[^）]*CSS 像素/.test(desc), `${spec.rel}: meta description must not attribute CSS pixels to refresh rate`);
            assert.ok(!/刷新率（[^）]*CSS 像素/.test(subtitleText), `${spec.rel}: hero subtitle must not attribute CSS pixels to refresh rate`);
        }

        if (spec.lang !== 'en') {
            const title = decodeBasicEntities(html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1] || '');
            const ogTitle = decodeBasicEntities(html.match(/<meta\s+property="og:title"\s+content="([^"]+)"/i)?.[1] || '');
            const twTitle = decodeBasicEntities(html.match(/<meta\s+name="twitter:title"\s+content="([^"]+)"/i)?.[1] || '');
            assert.strictEqual(ogTitle, title, `${spec.rel}: og:title mismatch`);
            assert.strictEqual(twTitle, title, `${spec.rel}: twitter:title mismatch`);
        }

        // 7. Homepage JSON-LD WebApplication.dateModified must match configured per-language dateModified
        const expectedDateMod = expectedDateModifiedByLang[spec.lang];
        assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(expectedDateMod || ''), `Missing date_modified_by_lang.${spec.lang} in build/pages-config.json`);
        const ldBlocks = [...html.matchAll(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/gi)];
        let foundWebApp = false;
        for (const m of ldBlocks) {
            const parsed = JSON.parse(m[1]);
            const nodes = Array.isArray(parsed['@graph']) ? parsed['@graph'] : [parsed];
            for (const node of nodes) {
                if (node && node['@type'] === 'WebApplication') {
                    foundWebApp = true;
                    assert.strictEqual(node.inLanguage, spec.lang, `${spec.rel}: WebApplication.inLanguage mismatch`);
                    assert.strictEqual(node.dateModified, expectedDateMod, `${spec.rel}: WebApplication.dateModified mismatch`);
                }
            }
        }
        assert.ok(foundWebApp, `${spec.rel}: missing WebApplication JSON-LD node`);
    }

    return homeSpecs.length;
}

function testDedicatedSeoDescriptionResolution() {
    const builder = new MultiLangBuilder();
    const translations = {
        aspectRatioCalculator: {
            pageDescription: 'Shared internal link card description',
            seoDescription: 'Dedicated concise SEO meta description'
        },
        ppiCalculator: {
            pageDescription: 'Fallback shared description'
        },
        iphone_page_description: 'Shared iPhone card description',
        iphone_seo_description: 'Dedicated iPhone SEO description',
        custom_seo_desc: 'Explicit seo_description_key value'
    };

    assert.strictEqual(
        builder.resolveSeoDescription(translations, { page_description_key: 'aspectRatioCalculator.pageDescription' }),
        'Dedicated concise SEO meta description',
        'Should prefer sibling *.seoDescription over shared *.pageDescription'
    );
    assert.strictEqual(
        builder.resolveSeoDescription(translations, { page_description_key: 'ppiCalculator.pageDescription' }),
        'Fallback shared description',
        'Should fall back to *.pageDescription when *.seoDescription is absent'
    );
    assert.strictEqual(
        builder.resolveSeoDescription(translations, { page_description_key: 'iphone_page_description' }),
        'Dedicated iPhone SEO description',
        'Should prefer sibling *_seo_description over shared *_page_description'
    );
    assert.strictEqual(
        builder.resolveSeoDescription(translations, {
            page_description_key: 'ppiCalculator.pageDescription',
            seo_description_key: 'custom_seo_desc'
        }),
        'Explicit seo_description_key value',
        'Should prefer explicit seo_description_key'
    );
}

function testCoreStatusStringsParity() {
    const coreJs = fs.readFileSync(path.join(process.cwd(), 'js', 'core-optimized.js'), 'utf8');
    const locales = ['en', 'zh', 'de', 'es', 'pt', 'fr', 'ja'];
    const fieldMap = [
        ['yes', 'yes'],
        ['no', 'no'],
        ['supported', 'supported'],
        ['notSupported', 'not_supported'],
        ['notAvailable', 'not_available']
    ];

    for (const lang of locales) {
        const blockRe = new RegExp(`\\b${lang}:\\s*\\{[\\s\\S]*?\\n\\s*\\}(?:,|\\s*\\n\\s*\\};)`);
        const block = coreJs.match(blockRe)?.[0] || '';
        assert.ok(block.length > 0, `Missing OLAB_UI_I18N block for ${lang} in js/core-optimized.js`);
        const tr = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'locales', lang, 'translation.json'), 'utf8'));
        for (const [jsField, jsonKey] of fieldMap) {
            const valMatch = block.match(new RegExp(`${jsField}:\\s*'([^']*)'`));
            assert.ok(valMatch, `Missing ${lang}.${jsField} in OLAB_UI_I18N`);
            assert.strictEqual(valMatch[1], tr[jsonKey], `OLAB_UI_I18N.${lang}.${jsField} drifted from locales/${lang}/translation.json:${jsonKey}`);
        }
    }
    return locales.length * fieldMap.length;
}

function run() {
    testDedicatedSeoDescriptionResolution();
    const parityCount = testCoreStatusStringsParity();
    const enCount = testRootEnOgTitleConsistency();
    const homeCount = testAllSevenHomepagesIntegrity();
    console.log(`[seo-home-and-og-guard] Passed (seoDescription isolation & ${parityCount}/35 status strings parity verified; ${enCount} root EN pages checked with ${LEGACY_EN_OG_TITLE_ALLOWLIST.size} legacy allowlisted; ${homeCount}/7 homepages hero/SVG/CTA integrity verified).`);
}

if (require.main === module) {
    run();
}

module.exports = { run, LEGACY_EN_OG_TITLE_ALLOWLIST };
