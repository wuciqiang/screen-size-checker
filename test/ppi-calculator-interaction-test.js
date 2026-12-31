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
        const relativePath = pathname.replace(/^\/+/, '') || 'devices/ppi-calculator.html';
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

const LOCALE_SPECS = [
    {
        lang: 'en',
        file: 'devices/ppi-calculator.html',
        path: '/devices/ppi-calculator',
        expectedDensityLow: 'Low Density',
        expectedDensityVeryHigh: 'Very High Density',
        expectedContextStd: 'Standard resolution display.',
        expectedContextPro: 'Very high-resolution display, excellent for professional creative work.',
        expectedPpdDefault: '48.6 PPD (Crisp)',
        expectedPpdPhone: '206.1 PPD (Retina)',
        expectedRangeErr: 'Value must be between 1 and 20000'
    },
    {
        lang: 'es',
        file: 'es/devices/ppi-calculator.html',
        path: '/es/devices/ppi-calculator',
        expectedTitle: 'Calculadora PPI: Densidad de Píxeles, Resolución y Pantalla',
        maxTitle: 60,
        expectedDensityLow: 'Densidad Baja',
        expectedDensityVeryHigh: 'Densidad Muy Alta',
        expectedContextStd: 'Pantalla de resolución estándar.',
        expectedContextPro: 'Pantalla de densidad muy alta, excelente para trabajo creativo profesional.',
        expectedPpdDefault: '48.6 PPD (Nítido)',
        expectedPpdPhone: '206.1 PPD (Retina)',
        expectedRangeErr: 'El valor debe estar entre 1 y 20000'
    },
    {
        lang: 'pt',
        file: 'pt/devices/ppi-calculator.html',
        path: '/pt/devices/ppi-calculator',
        expectedTitle: 'Calculadora PPI: Densidade de Pixels (Monitor, Celular, TV)',
        maxTitle: 60,
        expectedDensityLow: 'Baixa Densidade',
        expectedDensityVeryHigh: 'Densidade Muito Alta',
        expectedContextStd: 'Display de resolução padrão.',
        expectedContextPro: 'Display de resolução muito alta, excelente para trabalho criativo profissional.',
        expectedPpdDefault: '48.6 PPD (Nítido)',
        expectedPpdPhone: '206.1 PPD (Retina)',
        expectedRangeErr: 'O valor deve estar entre 1 e 20000'
    },
    {
        lang: 'fr',
        file: 'fr/devices/ppi-calculator.html',
        path: '/fr/devices/ppi-calculator',
        expectedTitle: 'Calculateur PPI : densité de pixels (écran, mobile, TV)',
        maxTitle: 60,
        expectedDensityLow: 'Faible densité',
        expectedDensityVeryHigh: 'Très haute densité',
        expectedContextStd: 'Écran de résolution standard.',
        expectedContextPro: 'Écran très haute résolution, excellent pour le travail créatif professionnel.',
        expectedPpdDefault: '48.6 PPD (Net)',
        expectedPpdPhone: '206.1 PPD (Retina)',
        expectedRangeErr: 'La valeur doit être entre 1 et 20000'
    },
    {
        lang: 'de',
        file: 'de/devices/ppi-calculator.html',
        path: '/de/devices/ppi-calculator',
        expectedDensityLow: 'Niedrige Dichte',
        expectedDensityVeryHigh: 'Sehr hohe Dichte',
        expectedContextStd: 'Display mit Standardauflösung.',
        expectedContextPro: 'Display mit sehr hoher Pixeldichte für präzise Kreativarbeit.',
        expectedPpdDefault: '48.6 PPD (Scharf)',
        expectedPpdPhone: '206.1 PPD (Retina)',
        expectedRangeErr: 'Wert muss zwischen 1 und 20000 liegen'
    },
    {
        lang: 'zh',
        file: 'zh/devices/ppi-calculator.html',
        path: '/zh/devices/ppi-calculator',
        expectedTitle: 'PPI 计算器：按分辨率计算屏幕像素密度与点距',
        maxTitle: 30,
        minDescLen: 50,
        expectedDensityLow: '低密度',
        expectedDensityVeryHigh: '超高密度',
        expectedContextStd: '标准分辨率显示器。',
        expectedContextPro: '超高分辨率显示器，非常适合专业创意工作。',
        expectedPpdDefault: '48.6 PPD (清晰)',
        expectedPpdPhone: '206.1 PPD (视网膜级)',
        expectedRangeErr: '值必须在 1 到 20000 之间'
    }
];

function assertStaticSsrContract() {
    for (const spec of LOCALE_SPECS) {
        const html = fs.readFileSync(path.join(buildRoot, spec.file), 'utf8');
        assert.ok(html.includes('id="ppi-result">108.79<'), `${spec.file}: SSR #ppi-result must be 108.79`);
        assert.ok(html.includes('id="ppi-live-value">108.79<'), `${spec.file}: SSR #ppi-live-value must be 108.79`);
        assert.ok(html.includes('id="ppi-dot-pitch">0.233 mm<'), `${spec.file}: SSR #ppi-dot-pitch must be 0.233 mm`);
        assert.ok(html.includes('id="ppi-retina-distance">80 cm<'), `${spec.file}: SSR #ppi-retina-distance must be 80 cm`);
        assert.ok(html.includes('id="ppi-ppd-value">48.6 PPD<'), `${spec.file}: SSR #ppi-ppd-value must be neutral 48.6 PPD`);
        assert.ok(html.includes('id="pixel-diagonal">2,937<'), `${spec.file}: SSR #pixel-diagonal must be 2,937`);
        assert.ok(html.includes(`id="screen-density" data-i18n="ppiCalculator.lowDensity">${spec.expectedDensityLow}<`), `${spec.file}: SSR #screen-density mismatch`);
        assert.ok(html.includes(`id="context-comment" style="display: block;" data-i18n="ppiCalculator.context.standard">${spec.expectedContextStd}<`), `${spec.file}: SSR #context-comment mismatch`);
        assert.ok(html.includes('id="horizontal-pixels-error" role="alert" aria-live="polite"'), `${spec.file}: missing alert role on horizontal error`);
        assert.ok(html.includes('id="vertical-pixels-error" role="alert" aria-live="polite"'), `${spec.file}: missing alert role on vertical error`);
        assert.ok(html.includes('id="diagonal-inches-error" role="alert" aria-live="polite"'), `${spec.file}: missing alert role on diagonal error`);
        assert.ok(!html.includes('(undefined)'), `${spec.file}: SSR must not contain (undefined)`);

        if (spec.expectedTitle) {
            const title = (html.match(/<title[^>]*>([^<]+)<\/title>/i) || [])[1]?.trim() || '';
            const ogTitle = (html.match(/<meta\s+property="og:title"\s+content="([^"]+)"/i) || [])[1]?.trim() || '';
            const desc = (html.match(/<meta\s+name="description"\s+content="([^"]+)"/i) || [])[1]?.trim() || '';
            const ogDesc = (html.match(/<meta\s+property="og:description"\s+content="([^"]+)"/i) || [])[1]?.trim() || '';
            assert.strictEqual(title, spec.expectedTitle, `${spec.file}: unexpected <title>`);
            assert.strictEqual(ogTitle, spec.expectedTitle, `${spec.file}: og:title must match <title>`);
            assert.ok(title.length <= spec.maxTitle, `${spec.file}: title length ${title.length} > ${spec.maxTitle}`);
            assert.strictEqual(ogDesc, desc, `${spec.file}: og:description must match meta description`);
            if (spec.minDescLen) {
                assert.ok(desc.length >= spec.minDescLen, `${spec.file}: meta description too short (${desc.length})`);
            }
        }
    }
}

async function run() {
    assertStaticSsrContract();

    const executablePath = resolveBrowserExecutable();
    assert.ok(executablePath, 'No Chromium executable found for Playwright test');

    const { origin, server } = await startStaticServer();
    const browser = await chromium.launch({ headless: true, executablePath });

    try {
        // 1. Live multi-locale verification across all 6 languages
        for (const spec of LOCALE_SPECS) {
            const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
            const page = await context.newPage();
            const errors = [];
            page.on('pageerror', err => errors.push(String(err)));

            await page.goto(`${origin}${spec.path}`, { waitUntil: 'networkidle' });
            await page.waitForFunction(
                expected => document.getElementById('ppi-ppd-value')?.textContent?.trim() === expected,
                spec.expectedPpdDefault,
                { timeout: 6000 }
            );

            const initial = await page.evaluate(() => ({
                ppiResult: document.getElementById('ppi-result')?.textContent?.trim(),
                dotPitch: document.getElementById('ppi-dot-pitch')?.textContent?.trim(),
                retinaDistance: document.getElementById('ppi-retina-distance')?.textContent?.trim(),
                ppdValue: document.getElementById('ppi-ppd-value')?.textContent?.trim(),
                pixelDiagonal: document.getElementById('pixel-diagonal')?.textContent?.trim(),
                screenDensity: document.getElementById('screen-density')?.textContent?.trim(),
                liveDensity: document.getElementById('ppi-live-density')?.textContent?.trim(),
                contextComment: document.getElementById('context-comment')?.textContent?.trim(),
                activePresetDiag: document.querySelector('.ppi-preset-btn.is-active')?.getAttribute('data-diagonal'),
                activePresetPressed: document.querySelector('.ppi-preset-btn.is-active')?.getAttribute('aria-pressed'),
                overflowX: document.documentElement.scrollWidth > window.innerWidth
            }));

            assert.strictEqual(initial.ppiResult, '108.79', `${spec.path}: initial PPI`);
            assert.strictEqual(initial.dotPitch, '0.233 mm', `${spec.path}: initial dot pitch`);
            assert.strictEqual(initial.retinaDistance, '80 cm', `${spec.path}: initial retina distance`);
            assert.strictEqual(initial.ppdValue, spec.expectedPpdDefault, `${spec.path}: localized PPD acuity`);
            assert.strictEqual(initial.pixelDiagonal, '2,937', `${spec.path}: initial pixel diagonal`);
            assert.strictEqual(initial.screenDensity, spec.expectedDensityLow, `${spec.path}: localized density tier`);
            assert.strictEqual(initial.liveDensity, spec.expectedDensityLow, `${spec.path}: localized mobile density tier`);
            assert.strictEqual(initial.contextComment, spec.expectedContextStd, `${spec.path}: localized context comment`);
            assert.strictEqual(initial.activePresetDiag, '27', `${spec.path}: default 27" preset active`);
            assert.strictEqual(initial.activePresetPressed, 'true', `${spec.path}: default preset aria-pressed`);
            assert.ok(!initial.screenDensity.includes('ppiCalculator.'), `${spec.path}: raw i18n key leaked in density`);
            assert.ok(!initial.contextComment.includes('ppiCalculator.'), `${spec.path}: raw i18n key leaked in comment`);
            assert.strictEqual(initial.overflowX, false, `${spec.path}: desktop horizontal overflow`);
            assert.strictEqual(errors.length, 0, `${spec.path}: pageerror: ${errors.join('; ')}`);

            // Click 6.1" phone preset and verify high-density & localized context comment
            await page.click('.ppi-preset-btn[data-diagonal="6.1"]');
            const phone = await page.evaluate(() => ({
                ppiResult: document.getElementById('ppi-result')?.textContent?.trim(),
                dotPitch: document.getElementById('ppi-dot-pitch')?.textContent?.trim(),
                retinaDistance: document.getElementById('ppi-retina-distance')?.textContent?.trim(),
                ppdValue: document.getElementById('ppi-ppd-value')?.textContent?.trim(),
                screenDensity: document.getElementById('screen-density')?.textContent?.trim(),
                contextComment: document.getElementById('context-comment')?.textContent?.trim(),
                activePresetDiag: document.querySelector('.ppi-preset-btn.is-active')?.getAttribute('data-diagonal')
            }));
            assert.strictEqual(phone.ppiResult, '461.44', `${spec.path}: phone preset PPI`);
            assert.strictEqual(phone.dotPitch, '0.055 mm', `${spec.path}: phone preset dot pitch`);
            assert.strictEqual(phone.retinaDistance, '19 cm', `${spec.path}: phone preset retina distance`);
            assert.strictEqual(phone.ppdValue, spec.expectedPpdPhone, `${spec.path}: phone preset localized PPD`);
            assert.strictEqual(phone.screenDensity, spec.expectedDensityVeryHigh, `${spec.path}: phone preset density`);
            assert.strictEqual(phone.contextComment, spec.expectedContextPro, `${spec.path}: phone preset context comment`);
            assert.strictEqual(phone.activePresetDiag, '6.1', `${spec.path}: phone preset active highlight`);

            await context.close();
        }

        // 2. Clearing input, stale blur bug fix, out-of-range a11y, slider, and passive locale GA4 guard (ES mobile 390px)
        {
            const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
            const page = await context.newPage();
            const errors = [];
            page.on('pageerror', err => errors.push(String(err)));

            await page.goto(`${origin}/es/devices/ppi-calculator`, { waitUntil: 'networkidle' });
            await page.waitForFunction(
                () => document.getElementById('ppi-ppd-value')?.textContent?.trim() === '48.6 PPD (Nítido)',
                { timeout: 6000 }
            );

            // Prove analytics spy works on real user interaction (sets hasUserInteraction=true),
            // then assert passive locale events do NOT emit any additional GA4 completion
            await page.evaluate(() => {
                window.__ppiAnalyticsCount = 0;
                window.ScreenSizeAnalytics = {
                    trackCalculatorCompleted: () => { window.__ppiAnalyticsCount += 1; }
                };
            });
            await page.click('.ppi-preset-btn[data-diagonal="24"]');
            const afterRealInteraction = await page.evaluate(() => window.__ppiAnalyticsCount);
            assert.strictEqual(afterRealInteraction, 1, 'Real user preset click must emit 1 GA4 completion');

            const afterPassiveEvents = await page.evaluate(() => {
                window.dispatchEvent(new CustomEvent('translationsUpdated'));
                window.dispatchEvent(new CustomEvent('languageChanged'));
                document.dispatchEvent(new CustomEvent('i18nextInitialized'));
                return window.__ppiAnalyticsCount;
            });
            assert.strictEqual(afterPassiveEvents, 1, 'Passive locale events after user interaction must not emit extra GA4 completions');

            // Restore default 27" preset before clear/blur assertions
            await page.click('.ppi-preset-btn[data-diagonal="27"]');

            // Clear horizontal input -> must clear & hide contextComment (no stale comment!)
            await page.fill('#horizontal-pixels', '');
            await page.waitForTimeout(380);
            const cleared = await page.evaluate(() => ({
                ppiResult: document.getElementById('ppi-result')?.textContent?.trim(),
                detailsDisplay: getComputedStyle(document.getElementById('result-details')).display,
                contextText: document.getElementById('context-comment')?.textContent?.trim(),
                contextDisplay: getComputedStyle(document.getElementById('context-comment')).display,
                activePresets: document.querySelectorAll('.ppi-preset-btn.is-active').length,
                overflowX: document.documentElement.scrollWidth > window.innerWidth
            }));
            assert.strictEqual(cleared.ppiResult, '--', 'Empty input must reset PPI to --');
            assert.strictEqual(cleared.detailsDisplay, 'none', 'Empty input must hide result details');
            assert.strictEqual(cleared.contextText, '', 'Empty input must clear stale context comment');
            assert.strictEqual(cleared.contextDisplay, 'none', 'Empty input must hide context comment');
            assert.strictEqual(cleared.activePresets, 0, 'Empty input must clear active preset');
            assert.strictEqual(cleared.overflowX, false, 'Mobile 390px must have no horizontal overflow');

            // Restore 2560, then immediately type 0 and blur BEFORE debounce -> must validate live value 0 (not stale 2560!)
            await page.fill('#horizontal-pixels', '2560');
            await page.waitForTimeout(380);
            await page.evaluate(() => {
                const inp = document.getElementById('horizontal-pixels');
                inp.value = '0';
                inp.dispatchEvent(new Event('blur', { bubbles: true }));
            });
            const blurZero = await page.evaluate(() => ({
                err: document.getElementById('horizontal-pixels-error')?.textContent?.trim(),
                ariaInvalid: document.getElementById('horizontal-pixels')?.getAttribute('aria-invalid'),
                ariaDescribedBy: document.getElementById('horizontal-pixels')?.getAttribute('aria-describedby')
            }));
            assert.strictEqual(blurZero.err, 'El valor debe ser mayor que 0', 'Blur on 0 must show localized negative error immediately');
            assert.strictEqual(blurZero.ariaInvalid, 'true', 'Invalid input must set aria-invalid=true');
            assert.ok(blurZero.ariaDescribedBy.includes('horizontal-pixels-error'), 'Invalid input must link error id in aria-describedby');

            // Out-of-range error check
            await page.fill('#horizontal-pixels', '99999');
            await page.waitForTimeout(380);
            const rangeState = await page.evaluate(() => ({
                err: document.getElementById('horizontal-pixels-error')?.textContent?.trim(),
                ariaInvalid: document.getElementById('horizontal-pixels')?.getAttribute('aria-invalid'),
                ariaDescribedBy: document.getElementById('horizontal-pixels')?.getAttribute('aria-describedby')
            }));
            assert.strictEqual(rangeState.err, 'El valor debe estar entre 1 y 20000', 'Out-of-range must show localized Spanish range error');
            assert.strictEqual(rangeState.ariaInvalid, 'true');
            assert.ok(rangeState.ariaDescribedBy.includes('horizontal-pixels-error'));

            // Recover valid input & adjust viewing distance slider
            await page.fill('#horizontal-pixels', '2560');
            await page.waitForTimeout(380);
            await page.evaluate(() => {
                const slider = document.getElementById('ppi-viewing-distance');
                slider.value = '100';
                slider.dispatchEvent(new Event('input', { bubbles: true }));
            });
            const recovered = await page.evaluate(() => ({
                ppiResult: document.getElementById('ppi-result')?.textContent?.trim(),
                err: document.getElementById('horizontal-pixels-error')?.textContent?.trim(),
                ariaInvalid: document.getElementById('horizontal-pixels')?.getAttribute('aria-invalid'),
                ariaDescribedBy: document.getElementById('horizontal-pixels')?.getAttribute('aria-describedby'),
                distLabel: document.getElementById('ppi-viewing-distance-label')?.textContent?.trim(),
                ppdValue: document.getElementById('ppi-ppd-value')?.textContent?.trim()
            }));
            assert.strictEqual(recovered.ppiResult, '108.79');
            assert.strictEqual(recovered.err, '');
            assert.strictEqual(recovered.ariaInvalid, null);
            assert.strictEqual(recovered.ariaDescribedBy, 'horizontal-pixels-help');
            assert.strictEqual(recovered.distLabel, '100 cm');
            assert.strictEqual(recovered.ppdValue, '74.8 PPD (Retina)');
            assert.strictEqual(errors.length, 0, `Mobile ES pageerror: ${errors.join('; ')}`);

            await context.close();
        }

        // 3. Resilience test: locale JSON returns HTTP 500 -> zero raw keys, zero English/Chinese leaks
        {
            const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
            const page = await context.newPage();
            await page.route('**/locales/es/translation.json*', route => route.fulfill({ status: 500, body: 'Server error' }));
            await page.goto(`${origin}/es/devices/ppi-calculator`, { waitUntil: 'networkidle' });
            await page.waitForTimeout(400);

            await page.fill('#horizontal-pixels', '99999');
            await page.waitForTimeout(380);
            const fallbackErr = await page.evaluate(() => ({
                err: document.getElementById('horizontal-pixels-error')?.textContent?.trim()
            }));
            assert.strictEqual(fallbackErr.err, 'El valor debe estar entre 1 y 20000', 'HTTP 500 locale failure must fall back to Spanish error, not Chinese/English');

            await page.click('.ppi-preset-btn[data-diagonal="6.1"]');
            const fallbackPreset = await page.evaluate(() => ({
                density: document.getElementById('screen-density')?.textContent?.trim(),
                comment: document.getElementById('context-comment')?.textContent?.trim(),
                ppd: document.getElementById('ppi-ppd-value')?.textContent?.trim()
            }));
            assert.strictEqual(fallbackPreset.density, 'Densidad Muy Alta');
            assert.strictEqual(fallbackPreset.comment, 'Pantalla de densidad muy alta, excelente para trabajo creativo profesional.');
            assert.strictEqual(fallbackPreset.ppd, '206.1 PPD (Retina)');

            await context.close();
        }

        console.log('PASS: ppi-calculator 6-locale SSR, runtime i18n, preset sync, validation, a11y, and 500-fallback verified.');
    } finally {
        await browser.close();
        server.close();
    }
}

run().catch(error => {
    console.error('FAIL:', error);
    process.exit(1);
});
