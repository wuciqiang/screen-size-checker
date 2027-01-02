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

function resolveRequestPath(urlPathname) {
    const decodedPath = decodeURIComponent(urlPathname);
    if (decodedPath === '/') return path.join(buildRoot, 'index.html');

    const normalizedPath = decodedPath.endsWith('/') ? decodedPath.slice(0, -1) : decodedPath;
    const candidate = path.join(buildRoot, normalizedPath.replace(/^\/+/, ''));
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate;
    if (!path.extname(candidate) && fs.existsSync(`${candidate}.html`)) return `${candidate}.html`;
    return null;
}

function startStaticServer() {
    const contentTypes = {
        '.css': 'text/css; charset=utf-8',
        '.html': 'text/html; charset=utf-8',
        '.ico': 'image/x-icon',
        '.js': 'application/javascript; charset=utf-8',
        '.json': 'application/json; charset=utf-8',
        '.png': 'image/png',
        '.svg': 'image/svg+xml',
        '.webp': 'image/webp'
    };

    const server = http.createServer((request, response) => {
        const filePath = resolveRequestPath(new URL(request.url, 'http://127.0.0.1').pathname);
        if (!filePath) {
            response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
            response.end('Not found');
            return;
        }

        response.writeHead(200, {
            'Content-Type': contentTypes[path.extname(filePath).toLowerCase()] || 'application/octet-stream'
        });
        fs.createReadStream(filePath).pipe(response);
    });

    return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve({
        server,
        origin: `http://127.0.0.1:${server.address().port}`
    })));
}

async function preparePage(context, origin, viewport) {
    await context.addInitScript(() => {
        window.__responsiveEvents = [];
        window.gtag = (command, eventName, payload) => {
            if (command === 'event') {
                window.__responsiveEvents.push({ eventName, payload });
            }
        };
    });
    const page = await context.newPage();
    const pageErrors = [];
    page.on('pageerror', error => pageErrors.push(error.message));
    await page.route('**/*', route => {
        const hostname = new URL(route.request().url()).hostname;
        return hostname === '127.0.0.1' || hostname === 'localhost'
            ? route.continue()
            : route.abort();
    });

    await page.goto(`${origin}/devices/responsive-tester`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.simulator-section');
    await page.waitForFunction(() => typeof window.initializeSimulator === 'function');
    await page.evaluate(() => {
        const frame = document.getElementById('simulator-frame');
        if (!frame?.style.width) window.initializeSimulator();
    });
    await page.waitForFunction(() => {
        const frame = document.getElementById('simulator-frame');
        const display = document.getElementById('simulator-size-display');
        return frame?.style.width === '1366px' && display?.textContent.includes('1366');
    });
    await page.evaluate(() => {
        if (window.ScreenSizeConsent) {
            window.ScreenSizeConsent.canUseAnalytics = () => true;
        }
    });

    return { page, pageErrors, viewport };
}

async function runDesktopFlow(browser, origin) {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const { page, pageErrors } = await preparePage(context, origin, 'desktop');

    try {
        assert.strictEqual(await page.locator('#responsive-checklist-title').textContent(), 'Responsive Testing Checklist');
        assert.strictEqual(await page.locator('.responsive-checklist').locator('li').count(), 6);
        assert.deepStrictEqual(
            await page.locator('.responsive-checklist-links a').evaluateAll(links => links.map(link => link.href)),
            [`${origin}/devices/standard-resolutions`, `${origin}/blog/viewport-basics`]
        );
        assert.strictEqual(await page.evaluate(() => window.__responsiveEvents?.length || 0), 0, 'initial render must not count as a test start');

        // Verify preset button #2 includes viewport dimensions and repeated init is idempotent
        assert.strictEqual(
            (await page.locator('.device-buttons button[data-width="390"]').textContent()).trim(),
            'iPhone 12/13/14 (390×844)'
        );
        await page.evaluate(() => window.initializeSimulator());
        assert.strictEqual(await page.locator('.resize-handle').count(), 3, 'resize handles must not duplicate on re-init');

        // Empty and non-http(s) URLs must not load recursive homepage or bypass protocol guard, and must not fire start analytics
        await page.fill('#website-url', '   ');
        await page.click('#load-website');
        assert.strictEqual(await page.$eval('#simulator-frame', node => node.getAttribute('src')), null);
        assert.strictEqual(await page.$eval('#simulator-frame', node => Boolean(node.getAttribute('srcdoc'))), true);
        assert.strictEqual(await page.evaluate(() => window.__responsiveEvents?.length || 0), 0, 'empty URL must not emit start event');

        await page.fill('#website-url', 'javascript:alert(1)');
        await page.click('#load-website');
        assert.strictEqual(await page.$eval('#simulator-frame', node => node.getAttribute('src')), null);
        assert.strictEqual(await page.evaluate(() => window.__responsiveEvents?.length || 0), 0, 'javascript: URL must not emit start event');

        await page.click('.device-buttons button[data-width="375"]');
        assert.strictEqual(await page.$eval('#simulator-size-display', node => node.textContent.includes('375 × 667')), true);
        assert.strictEqual(await page.$eval('#simulator-frame', node => `${node.style.width}|${node.style.height}`), '375px|667px');

        await page.fill('#custom-width', '600');
        await page.fill('#custom-height', '800');
        await page.click('#apply-custom-size');
        assert.strictEqual(await page.$eval('#simulator-frame', node => `${node.style.width}|${node.style.height}`), '600px|800px');

        await page.click('#rotate-device');
        assert.strictEqual(await page.$eval('#simulator-frame', node => `${node.style.width}|${node.style.height}`), '800px|600px');

        await page.fill('#website-url', `  ${origin}/  `);
        await page.click('#load-website');
        assert.strictEqual(await page.$eval('#simulator-frame', node => node.getAttribute('src')), `${origin}/`);

        const events = await page.evaluate(() => window.__responsiveEvents || []);
        const starts = events.filter(event => event.eventName === 'responsive_test_started');
        const previews = events.filter(event => event.eventName === 'tool_result_view');
        assert.strictEqual(starts.length, 1, 'responsive test start must be emitted once per page view');
        assert.strictEqual(starts[0].payload.interaction_source, 'preset');
        assert.ok(previews.some(event => event.payload.viewport_bucket === 'narrow'));
        assert.ok(previews.some(event => event.payload.viewport_bucket === 'custom'));
        assert.ok(previews.some(event => event.payload.viewport_bucket === 'medium'), 'rotate should retain a width-based medium bucket');
        assert.ok(events.every(event => !JSON.stringify(event).includes(origin)), 'analytics must not contain the entered URL');
        assert.deepStrictEqual(pageErrors, [], `desktop page errors: ${pageErrors.join(' | ')}`);
    } finally {
        await context.close();
    }
}

async function runLocaleGuards(browser, origin) {
    const specs = [
        { lang: 'en', route: '/devices/responsive-tester', minDesc: 100, maxTitle: 60, expectPrefix: 'Current Size:' },
        { lang: 'zh', route: '/zh/devices/responsive-tester', minDesc: 50, maxTitle: 60, expectPrefix: '当前尺寸：' },
        { lang: 'de', route: '/de/devices/responsive-tester', minDesc: 100, maxTitle: 60, expectPrefix: 'Aktuelle Größe:' },
        { lang: 'es', route: '/es/devices/responsive-tester', minDesc: 100, maxTitle: 60, expectPrefix: 'Tamaño Actual:' },
        { lang: 'pt', route: '/pt/devices/responsive-tester', minDesc: 100, maxTitle: 60, expectPrefix: 'Tamanho Atual:' },
        { lang: 'fr', route: '/fr/devices/responsive-tester', minDesc: 100, maxTitle: 60, expectPrefix: 'Taille actuelle :' }
    ];

    // Static SSR verification
    for (const s of specs) {
        const rel = s.lang === 'en' ? path.join('devices', 'responsive-tester.html') : path.join(s.lang, 'devices', 'responsive-tester.html');
        const html = fs.readFileSync(path.join(buildRoot, rel), 'utf8');
        const title = (html.match(/<title[^>]*>([^<]+)<\/title>/i) || [])[1]?.trim() || '';
        const desc = (html.match(/<meta\s+name="description"\s+content="([^"]+)"/i) || [])[1]?.trim() || '';
        const ogTitle = (html.match(/<meta\s+property="og:title"\s+content="([^"]+)"/i) || [])[1]?.trim() || '';
        const ogDesc = (html.match(/<meta\s+property="og:description"\s+content="([^"]+)"/i) || [])[1]?.trim() || '';
        assert.ok(title.length > 0 && title.length <= s.maxTitle, `${s.lang} title out of bounds (${title.length}): ${title}`);
        assert.ok(desc.length >= s.minDesc && desc.length <= 165, `${s.lang} desc out of bounds (${desc.length}): ${desc}`);
        assert.strictEqual(ogTitle, title, `${s.lang} og:title mismatch`);
        assert.strictEqual(ogDesc, desc, `${s.lang} og:description mismatch`);
        assert.ok(html.includes('id="simulator-size-value">1366 × 768<'), `${s.lang} missing SSR default dimensions`);
        assert.ok(html.includes('iPhone 12/13/14 (390×844)'), `${s.lang} missing preset #2 dimensions`);
    }

    // Runtime verification across all non-EN locales + 320px narrow mobile check
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await context.newPage();
    const pageErrors = [];
    page.on('pageerror', error => pageErrors.push(error.message));
    await page.route('**/*', route => {
        const hostname = new URL(route.request().url()).hostname;
        return hostname === '127.0.0.1' || hostname === 'localhost' ? route.continue() : route.abort();
    });

    try {
        for (const s of specs) {
            await page.goto(`${origin}${s.route}`, { waitUntil: 'domcontentloaded' });
            await page.waitForSelector('#simulator-size-value');
            await page.waitForFunction(() => document.getElementById('simulator-frame')?.style.width === '1366px');
            const initialText = (await page.locator('#simulator-size-display').textContent()).trim();
            assert.ok(initialText.includes(s.expectPrefix), `${s.lang} missing localized prefix: ${initialText}`);
            assert.ok(initialText.includes('1366 × 768'), `${s.lang} missing initial dimensions: ${initialText}`);
            assert.ok(!/::|：：/.test(initialText), `${s.lang} double colon regression: ${initialText}`);
            await page.click('.device-buttons button[data-width="390"]');
            const afterClick = (await page.locator('#simulator-size-display').textContent()).trim();
            assert.ok(afterClick.includes(s.expectPrefix) && afterClick.includes('390 × 844'), `${s.lang} preset click mismatch: ${afterClick}`);
            assert.strictEqual(await page.locator('.resize-handle').count(), 3, `${s.lang} resize handle count`);
        }
        assert.deepStrictEqual(pageErrors, [], `locale page errors: ${pageErrors.join(' | ')}`);
    } finally {
        await context.close();
    }
}

async function runMobileFlow(browser, origin) {
    for (const width of [390, 320]) {
        const context = await browser.newContext({ viewport: { width, height: 844 } });
        const { page, pageErrors } = await preparePage(context, origin, `mobile-${width}`);

        try {
            const geometry = await page.evaluate(() => ({
                clientWidth: document.documentElement.clientWidth,
                scrollWidth: document.documentElement.scrollWidth,
                checklistWidth: document.querySelector('.responsive-checklist-card').getBoundingClientRect().width
            }));
            assert.ok(geometry.scrollWidth <= geometry.clientWidth, `mobile-${width} page overflows: ${JSON.stringify(geometry)}`);
            assert.ok(geometry.checklistWidth <= geometry.clientWidth, `mobile-${width} checklist overflows: ${JSON.stringify(geometry)}`);

            await page.fill('#custom-width', '360');
            await page.fill('#custom-height', '720');
            await page.click('#apply-custom-size');
            assert.strictEqual(await page.$eval('#simulator-size-display', node => node.textContent.includes('360 × 720')), true);
            assert.deepStrictEqual(pageErrors, [], `mobile-${width} page errors: ${pageErrors.join(' | ')}`);
        } finally {
            await context.close();
        }
    }
}

async function run() {
    const executablePath = resolveBrowserExecutable();
    assert.ok(executablePath, 'Chromium, Chrome, or Edge is required for this test.');
    const { server, origin } = await startStaticServer();
    const browser = await chromium.launch({ executablePath, headless: true });

    try {
        await runDesktopFlow(browser, origin);
        await runLocaleGuards(browser, origin);
        await runMobileFlow(browser, origin);
    } finally {
        await browser.close();
        await new Promise(resolve => server.close(resolve));
    }

    console.log('Responsive tester 6-locale SSR/SEO/runtime, URL validation, desktop/mobile (390/320) interactions, and internal links passed.');
}

run().catch(error => {
    console.error(error && error.stack ? error.stack : error);
    process.exit(1);
});
