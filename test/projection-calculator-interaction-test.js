#!/usr/bin/env node

const assert = require('assert');
const fs = require('fs');
const http = require('http');
const path = require('path');
const { chromium } = require('playwright');

const repoRoot = path.join(__dirname, '..');
const buildRoot = path.join(repoRoot, 'multilang-build');

function resolveBrowserExecutable() {
    const envPath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
    if (envPath && fs.existsSync(envPath)) return envPath;

    const bundledPath = chromium.executablePath();
    if (bundledPath && fs.existsSync(bundledPath)) return bundledPath;

    const candidates = process.platform === 'win32'
        ? [
            'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
            'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
            'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
            'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
        ]
        : ['/usr/bin/google-chrome', '/usr/bin/chromium'];

    return candidates.find(candidate => fs.existsSync(candidate)) || null;
}

function startStaticServer() {
    const server = http.createServer((request, response) => {
        const pathname = decodeURIComponent(new URL(request.url, 'http://127.0.0.1').pathname);
        const relativePath = pathname.replace(/^\/+/, '') || 'devices/projection-calculator.html';
        let filePath = path.join(buildRoot, relativePath);
        if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
            const htmlCandidate = `${filePath}.html`;
            if (fs.existsSync(htmlCandidate) && fs.statSync(htmlCandidate).isFile()) {
                filePath = htmlCandidate;
            }
        }

        if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
            response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
            response.end('Not found');
            return;
        }

        const types = {
            '.css': 'text/css; charset=utf-8',
            '.html': 'text/html; charset=utf-8',
            '.js': 'application/javascript; charset=utf-8',
            '.json': 'application/json; charset=utf-8',
            '.png': 'image/png',
            '.svg': 'image/svg+xml'
        };
        response.writeHead(200, {
            'Content-Type': types[path.extname(filePath)] || 'application/octet-stream'
        });
        fs.createReadStream(filePath).pipe(response);
    });

    return new Promise(resolve => {
        server.listen(0, '127.0.0.1', () => resolve({
            origin: `http://127.0.0.1:${server.address().port}`,
            server
        }));
    });
}

function assertStaticSsrContract() {
    const pages = [
        { lang: 'en', file: 'devices/projection-calculator.html' },
        { lang: 'zh', file: 'zh/devices/projection-calculator.html' },
        { lang: 'de', file: 'de/devices/projection-calculator.html' },
        { lang: 'es', file: 'es/devices/projection-calculator.html' },
        { lang: 'pt', file: 'pt/devices/projection-calculator.html' },
        { lang: 'fr', file: 'fr/devices/projection-calculator.html' }
    ];

    for (const p of pages) {
        const html = fs.readFileSync(path.join(buildRoot, p.file), 'utf8');
        assert.ok(html.includes('id="main-result">90<'), `${p.file}: SSR #main-result must be 90`);
        assert.ok(html.includes('id="screen-label">90"<'), `${p.file}: SSR SVG #screen-label must be 90"`);
        assert.ok(html.includes('id="distance-label">3.0m<'), `${p.file}: SSR SVG #distance-label must be 3.0m`);
        assert.ok(html.includes('id="foot-lamberts">103.2 fL<'), `${p.file}: SSR #foot-lamberts must be neutral 103.2 fL`);
        assert.ok(!html.includes('(undefined)'), `${p.file}: SSR HTML must not contain (undefined)`);
    }

    const expectedMeta = [
        {
            file: 'pt/devices/projection-calculator.html',
            title: 'Calculadora de Distância do Projetor: Tela em Polegadas',
            maxTitle: 60
        },
        {
            file: 'fr/devices/projection-calculator.html',
            title: "Calculateur de distance vidéoprojecteur et taille d'écran",
            maxTitle: 60
        },
        {
            file: 'de/devices/projection-calculator.html',
            title: 'Beamer-Abstand berechnen: Leinwandgröße & Sitzabstand',
            maxTitle: 60
        },
        {
            file: 'zh/devices/projection-calculator.html',
            title: '投影仪距离计算器：按投影比计算屏幕尺寸与投射距离',
            maxTitle: 35
        }
    ];

    for (const item of expectedMeta) {
        const html = fs.readFileSync(path.join(buildRoot, item.file), 'utf8');
        const title = (html.match(/<title[^>]*>([^<]+)<\/title>/i) || [])[1]?.trim() || '';
        const ogTitle = (html.match(/<meta\s+property="og:title"\s+content="([^"]+)"/i) || [])[1]?.trim() || '';
        const desc = (html.match(/<meta\s+name="description"\s+content="([^"]+)"/i) || [])[1]?.trim() || '';
        const ogDesc = (html.match(/<meta\s+property="og:description"\s+content="([^"]+)"/i) || [])[1]?.trim() || '';
        assert.strictEqual(title, item.title, `${item.file}: unexpected <title>`);
        assert.strictEqual(ogTitle, item.title, `${item.file}: og:title must match <title>`);
        assert.ok(title.length <= item.maxTitle, `${item.file}: title length ${title.length} > ${item.maxTitle}`);
        assert.strictEqual(ogDesc, desc, `${item.file}: og:description must match meta description`);
        assert.ok(desc.length <= 160, `${item.file}: meta description too long (${desc.length})`);
    }
}

async function run() {
    assertStaticSsrContract();

    const executablePath = resolveBrowserExecutable();
    assert.ok(executablePath, 'No Chromium executable found for Playwright test');

    const { origin, server } = await startStaticServer();
    const browser = await chromium.launch({ headless: true, executablePath });

    try {
        // 1. Multi-locale live load (all 6 languages): verify zero "(undefined)" and localized fL ratings
        const localeCases = [
            { path: '/devices/projection-calculator', expectedFl: '103.2 fL (Bright Room)', expectedUnitFt: 'feet' },
            { path: '/pt/devices/projection-calculator', expectedFl: '103.2 fL (Sala clara)', expectedUnitFt: 'pés' },
            { path: '/de/devices/projection-calculator', expectedFl: '103.2 fL (Heller Raum)', expectedUnitFt: 'ft' },
            { path: '/fr/devices/projection-calculator', expectedFl: '103.2 fL (Pièce lumineuse)', expectedUnitFt: 'pieds' },
            { path: '/es/devices/projection-calculator', expectedFl: '103.2 fL (Sala iluminada)', expectedUnitFt: 'ft' },
            { path: '/zh/devices/projection-calculator', expectedFl: '103.2 fL (明亮客厅)', expectedUnitFt: '英尺' }
        ];

        for (const tc of localeCases) {
            const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
            const page = await context.newPage();
            const errors = [];
            page.on('pageerror', err => errors.push(String(err)));

            await page.goto(`${origin}${tc.path}`, { waitUntil: 'networkidle' });
            await page.waitForFunction(
                expected => document.getElementById('foot-lamberts')?.textContent?.trim() === expected,
                tc.expectedFl,
                { timeout: 6000 }
            );

            const initial = await page.evaluate(() => ({
                mainResult: document.getElementById('main-result')?.textContent?.trim(),
                screenWidth: document.getElementById('screen-width')?.textContent?.trim(),
                screenHeight: document.getElementById('screen-height')?.textContent?.trim(),
                screenArea: document.getElementById('screen-area')?.textContent?.trim(),
                footLamberts: document.getElementById('foot-lamberts')?.textContent?.trim(),
                svgScreen: document.getElementById('screen-label')?.textContent?.trim(),
                overflowX: document.documentElement.scrollWidth > window.innerWidth
            }));

            assert.strictEqual(initial.mainResult, '90', `${tc.path}: initial mainResult`);
            assert.strictEqual(initial.screenWidth, '79" / 200cm', `${tc.path}: initial screenWidth`);
            assert.strictEqual(initial.screenHeight, '44" / 113cm', `${tc.path}: initial screenHeight`);
            assert.strictEqual(initial.screenArea, '2.3 m² / 24.2 ft²', `${tc.path}: initial screenArea`);
            assert.strictEqual(initial.footLamberts, tc.expectedFl, `${tc.path}: localized fL`);
            assert.ok(!initial.footLamberts.includes('undefined'), `${tc.path}: fL leaked undefined`);
            assert.strictEqual(initial.svgScreen, '90"', `${tc.path}: SVG screen label`);
            assert.strictEqual(initial.overflowX, false, `${tc.path}: horizontal overflow on desktop`);
            assert.strictEqual(errors.length, 0, `${tc.path}: pageerror: ${errors.join('; ')}`);

            // Switch to Mode 2 ("Calculate Distance") and verify #distance-unit remains visible & functional
            await page.click('#mode-screen');
            const mode2M = await page.evaluate(() => {
                const unitRect = document.getElementById('distance-unit').getBoundingClientRect();
                return {
                    unitVisible: unitRect.width > 40 && unitRect.height >= 36,
                    mainResult: document.getElementById('main-result')?.textContent?.trim(),
                    svgDist: document.getElementById('distance-label')?.textContent?.trim(),
                    svgScreen: document.getElementById('screen-label')?.textContent?.trim()
                };
            });
            assert.strictEqual(mode2M.unitVisible, true, `${tc.path}: #distance-unit hidden in Mode 2`);
            assert.strictEqual(mode2M.mainResult, '3.32', `${tc.path}: Mode 2 meters result`);
            assert.strictEqual(mode2M.svgDist, '3.3m', `${tc.path}: Mode 2 SVG distance`);
            assert.strictEqual(mode2M.svgScreen, '100"', `${tc.path}: Mode 2 SVG screen`);

            // Switch distance unit to feet while in Mode 2
            await page.selectOption('#distance-unit', 'ft');
            await page.waitForFunction(
                () => document.getElementById('main-result')?.textContent?.trim() === '10.9',
                null,
                { timeout: 3000 }
            );
            const mode2Ft = await page.evaluate(() => ({
                mainResult: document.getElementById('main-result')?.textContent?.trim(),
                resultUnit: document.getElementById('result-unit')?.textContent?.trim(),
                viewingDistance: document.getElementById('viewing-distance')?.textContent?.trim(),
                svgDist: document.getElementById('distance-label')?.textContent?.trim()
            }));
            assert.strictEqual(mode2Ft.mainResult, '10.9', `${tc.path}: Mode 2 feet result`);
            assert.strictEqual(mode2Ft.resultUnit, tc.expectedUnitFt, `${tc.path}: Mode 2 feet unit`);
            assert.ok(mode2Ft.viewingDistance.endsWith('ft'), `${tc.path}: viewing distance should be in ft`);
            assert.strictEqual(mode2Ft.svgDist, '10.9ft', `${tc.path}: SVG distance should be in ft`);

            await context.close();
        }

        // 2. Exact 21:9 vs 2.35:1 math + invalid input & lumens error handling on EN
        {
            const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
            const page = await context.newPage();
            await page.goto(`${origin}/devices/projection-calculator`, { waitUntil: 'networkidle' });
            await page.click('#mode-screen');

            // 21:9 at 100" diagonal, throwRatio 1.5 -> 3.50m
            await page.selectOption('#projection-aspect-ratio', '21:9');
            await page.waitForFunction(
                () => document.getElementById('main-result')?.textContent?.trim() === '3.50',
                null,
                { timeout: 3000 }
            );

            // 2.35:1 at 100" diagonal, throwRatio 1.5 -> 3.51m (distinguished from 21:9)
            await page.selectOption('#projection-aspect-ratio', '2.35:1');
            await page.waitForFunction(
                () => document.getElementById('main-result')?.textContent?.trim() === '3.51',
                null,
                { timeout: 3000 }
            );

            // Clear screen size -> all result cards including #foot-lamberts must reset to '--'
            await page.fill('#screen-size', '');
            await page.waitForFunction(
                () => document.getElementById('main-result')?.textContent?.trim() === '--',
                null,
                { timeout: 3000 }
            );
            const cleared = await page.evaluate(() => ({
                mainResult: document.getElementById('main-result')?.textContent?.trim(),
                footLamberts: document.getElementById('foot-lamberts')?.textContent?.trim(),
                screenError: document.getElementById('screen-size-error')?.textContent?.trim()
            }));
            assert.strictEqual(cleared.footLamberts, '--', 'footLamberts must reset to -- when main input is invalid');
            assert.ok(cleared.screenError.length > 0, 'screen-size-error must be populated');

            // Restore screen size, then test invalid lumens (empty, 0, negative, out-of-range) + a11y attributes
            await page.fill('#screen-size', '100');
            await page.waitForFunction(
                () => document.getElementById('main-result')?.textContent?.trim() === '3.51',
                null,
                { timeout: 3000 }
            );
            for (const badVal of ['', '0', '-50', '25000']) {
                await page.fill('#projector-lumens', badVal);
                await page.waitForFunction(
                    () => document.getElementById('foot-lamberts')?.textContent?.trim() === '--',
                    null,
                    { timeout: 3000 }
                );
                const badLumens = await page.evaluate(() => ({
                    mainResult: document.getElementById('main-result')?.textContent?.trim(),
                    footLamberts: document.getElementById('foot-lamberts')?.textContent?.trim(),
                    lumensError: document.getElementById('lumens-error')?.textContent?.trim(),
                    ariaInvalid: document.getElementById('projector-lumens')?.getAttribute('aria-invalid'),
                    ariaDescribedBy: document.getElementById('projector-lumens')?.getAttribute('aria-describedby'),
                    errorRole: document.getElementById('lumens-error')?.getAttribute('role'),
                    errorLive: document.getElementById('lumens-error')?.getAttribute('aria-live'),
                    overflowX: document.documentElement.scrollWidth > window.innerWidth
                }));
                assert.strictEqual(badLumens.mainResult, '3.51', `main result stays valid for lumens=${badVal}`);
                assert.strictEqual(badLumens.footLamberts, '--', `footLamberts must be -- for lumens=${badVal}`);
                assert.ok(badLumens.lumensError.length > 0, `lumens-error populated for lumens=${badVal}`);
                assert.strictEqual(badLumens.ariaInvalid, 'true', `aria-invalid must be true for lumens=${badVal}`);
                assert.strictEqual(badLumens.ariaDescribedBy, 'lumens-error', 'lumens aria-describedby');
                assert.strictEqual(badLumens.errorRole, 'alert', 'lumens-error role=alert');
                assert.strictEqual(badLumens.errorLive, 'polite', 'lumens-error aria-live=polite');
                assert.strictEqual(badLumens.overflowX, false, 'no horizontal overflow on 390px mobile');
            }

            // Invalid input while switching mode: result label & unit must still reflect active mode
            await page.fill('#projector-lumens', '2500');
            await page.click('#mode-distance');
            await page.fill('#throw-ratio', '');
            await page.waitForFunction(
                () => document.getElementById('main-result')?.textContent?.trim() === '--',
                null,
                { timeout: 3000 }
            );
            await page.click('#mode-screen');
            const invalidModeSwitch = await page.evaluate(() => ({
                mainResult: document.getElementById('main-result')?.textContent?.trim(),
                resultLabel: document.getElementById('result-label')?.textContent?.trim(),
                resultUnit: document.getElementById('result-unit')?.textContent?.trim()
            }));
            assert.strictEqual(invalidModeSwitch.mainResult, '--', 'invalid mode switch stays --');
            assert.strictEqual(invalidModeSwitch.resultLabel, 'Distance Required', 'label updates on invalid mode switch');
            assert.strictEqual(invalidModeSwitch.resultUnit, 'meters', 'unit updates on invalid mode switch');

            // Passive locale events must NOT emit synthetic GA4 trackCalculatorCompleted events
            await page.fill('#throw-ratio', '1.5');
            await page.waitForFunction(
                () => document.getElementById('main-result')?.textContent?.trim() === '3.51',
                null,
                { timeout: 3000 }
            );
            const analyticsCheck = await page.evaluate(() => {
                let calls = 0;
                const orig = window.ScreenSizeAnalytics?.trackCalculatorCompleted;
                window.ScreenSizeAnalytics = Object.assign({}, window.ScreenSizeAnalytics || {}, {
                    trackCalculatorCompleted: () => { calls += 1; }
                });
                const prev = calls;
                window.dispatchEvent(new CustomEvent('translationsUpdated'));
                window.dispatchEvent(new CustomEvent('languageChanged'));
                document.dispatchEvent(new CustomEvent('i18nextInitialized'));
                const afterPassive = calls;
                if (orig) window.ScreenSizeAnalytics.trackCalculatorCompleted = orig;
                return { prev, afterPassive };
            });
            assert.strictEqual(analyticsCheck.afterPassive, analyticsCheck.prev, 'passive locale events must not fire GA4');

            await context.close();
        }

        // 3. Resilience test: locale JSON fails on /fr/ -> zero "(undefined)", zero English leaks in labels or validation errors
        {
            const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
            const page = await context.newPage();
            await page.route('**/locales/fr/translation.json*', route => route.fulfill({ status: 500, body: 'fail' }));
            await page.goto(`${origin}/fr/devices/projection-calculator`, { waitUntil: 'networkidle' });
            await page.waitForTimeout(400);

            const frFallback = await page.evaluate(() => ({
                mainResult: document.getElementById('main-result')?.textContent?.trim(),
                resultLabel: document.getElementById('result-label')?.textContent?.trim(),
                resultUnit: document.getElementById('result-unit')?.textContent?.trim(),
                footLamberts: document.getElementById('foot-lamberts')?.textContent?.trim()
            }));
            assert.strictEqual(frFallback.mainResult, '90', 'FR fallback mainResult');
            assert.strictEqual(frFallback.resultLabel, "Taille d'écran", 'FR fallback must keep SSR resultLabel');
            assert.strictEqual(frFallback.resultUnit, 'pouces', 'FR fallback must keep SSR resultUnit');
            assert.strictEqual(frFallback.footLamberts, '103.2 fL', 'FR fallback must not leak undefined or English Bright Room');

            // Mode 2 under locale 500 must show localized result label "Distance requise" (not button text "Calculer la distance")
            await page.click('#mode-screen');
            const frMode2 = await page.evaluate(() => ({
                resultLabel: document.getElementById('result-label')?.textContent?.trim(),
                resultUnit: document.getElementById('result-unit')?.textContent?.trim()
            }));
            assert.strictEqual(frMode2.resultLabel, 'Distance requise', 'FR Mode 2 fallback must be Distance requise');
            assert.strictEqual(frMode2.resultUnit, 'mètres', 'FR Mode 2 fallback unit must be mètres');

            // Invalid inputs under locale 500 must produce French errors, never English fallback strings
            const frErrorCases = [
                { selector: '#screen-size', value: '', errorId: 'screen-size-error', expected: 'Veuillez entrer un nombre valide' },
                { selector: '#screen-size', value: '0', errorId: 'screen-size-error', expected: 'La valeur doit être supérieure à 0' },
                { selector: '#screen-size', value: '-5', errorId: 'screen-size-error', expected: 'La valeur doit être supérieure à 0' },
                { selector: '#screen-size', value: '999', errorId: 'screen-size-error', expected: 'La valeur doit être entre 20 et 300' }
            ];
            for (const c of frErrorCases) {
                await page.fill(c.selector, c.value);
                await page.waitForFunction(
                    ({ id, exp }) => document.getElementById(id)?.textContent?.trim() === exp,
                    { id: c.errorId, exp: c.expected },
                    { timeout: 3000 }
                );
                const msg = await page.evaluate(id => document.getElementById(id)?.textContent?.trim(), c.errorId);
                assert.strictEqual(msg, c.expected, `FR 500 validation message for ${c.selector}=${c.value}`);
                assert.ok(!/Please enter|Value must be/i.test(msg), 'FR 500 must not leak English error');
            }
            await page.fill('#screen-size', '100');
            await page.fill('#projector-lumens', '50');
            await page.waitForFunction(
                () => document.getElementById('lumens-error')?.textContent?.trim() === 'La valeur doit être entre 200 et 20000',
                null,
                { timeout: 3000 }
            );

            await context.close();
        }

        console.log('✅ projection-calculator-interaction-test passed (6 locales SSR + 6 locales E2E + Mode 2 unit toggle + math + a11y + passive analytics + invalid/500 resilience)');
    } finally {
        await browser.close();
        server.close();
    }
}

run().catch(error => {
    console.error('❌ projection-calculator-interaction-test failed:', error);
    process.exit(1);
});
