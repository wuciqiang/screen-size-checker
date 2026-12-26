#!/usr/bin/env node

const assert = require('assert');
const fs = require('fs');
const http = require('http');
const path = require('path');
const { chromium } = require('playwright');

const repoRoot = path.join(__dirname, '..');
const buildRoot = path.join(repoRoot, 'multilang-build');

function resolveBrowserExecutable() {
    const bundledPath = chromium.executablePath();
    if (fs.existsSync(bundledPath)) {
        return bundledPath;
    }

    const candidates = process.platform === 'win32'
        ? [
            'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
            'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
            'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'
        ]
        : ['/usr/bin/google-chrome', '/usr/bin/chromium'];

    return candidates.find(candidate => fs.existsSync(candidate));
}

function resolveRequestPath(pathname) {
    if (pathname === '/') {
        return path.join(buildRoot, 'index.html');
    }

    const relativePath = decodeURIComponent(pathname).replace(/^\/+/, '');
    if (!relativePath) {
        return path.join(buildRoot, 'index.html');
    }

    const direct = path.join(buildRoot, relativePath);
    if (fs.existsSync(direct) && fs.statSync(direct).isFile()) {
        return direct;
    }

    const withHtml = path.join(buildRoot, `${relativePath.replace(/\/$/, '')}.html`);
    if (fs.existsSync(withHtml) && fs.statSync(withHtml).isFile()) {
        return withHtml;
    }

    const withIndex = path.join(buildRoot, relativePath, 'index.html');
    if (fs.existsSync(withIndex) && fs.statSync(withIndex).isFile()) {
        return withIndex;
    }

    return null;
}

function startStaticServer() {
    const server = http.createServer((request, response) => {
        const pathname = new URL(request.url, 'http://127.0.0.1').pathname;
        const filePath = resolveRequestPath(pathname);

        if (!filePath) {
            response.writeHead(404);
            response.end('Not found');
            return;
        }

        const contentTypes = {
            '.css': 'text/css; charset=utf-8',
            '.html': 'text/html; charset=utf-8',
            '.js': 'application/javascript; charset=utf-8',
            '.json': 'application/json; charset=utf-8',
            '.svg': 'image/svg+xml'
        };
        response.writeHead(200, {
            'Content-Type': contentTypes[path.extname(filePath)] || 'application/octet-stream'
        });
        fs.createReadStream(filePath).pipe(response);
    });

    return new Promise(resolve => {
        server.listen(0, '127.0.0.1', () => resolve({
            server,
            origin: `http://127.0.0.1:${server.address().port}`
        }));
    });
}

async function run() {
    const executablePath = resolveBrowserExecutable();
    assert.ok(executablePath, 'Chromium, Chrome, or Edge is required for this test.');

    const { server, origin } = await startStaticServer();
    const browser = await chromium.launch({ executablePath, headless: true });
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();
    const pageErrors = [];
    const consoleErrors = [];

    page.on('pageerror', error => pageErrors.push(error.message));
    page.on('console', msg => {
        if (msg.type() === 'error') {
            const text = msg.text();
            if (
                !text.includes('net::ERR_FAILED') &&
                !text.includes('i18next library not loaded') &&
                !text.includes('i18next libraries failed to load')
            ) {
                consoleErrors.push(text);
            }
        }
    });
    await page.route('**/*', route => {
        const hostname = new URL(route.request().url()).hostname;
        return hostname === '127.0.0.1' || hostname === 'localhost'
            ? route.continue()
            : route.abort();
    });

    try {
        // 1. /devices/refresh-rate-test
        await page.goto(`${origin}/devices/refresh-rate-test`, { waitUntil: 'domcontentloaded' });
        const h1Text = await page.$eval('h1', el => el.textContent.trim());
        assert.ok(h1Text.includes('Refresh Rate Test'), `Unexpected H1 on /devices/refresh-rate-test: ${h1Text}`);

        await page.waitForFunction(() => {
            const hz = document.querySelector('[data-rrt="hz"]')?.textContent.trim() || '';
            const samples = Number(document.querySelector('[data-rrt="samples"]')?.textContent.trim() || '0');
            return /^\d+$/.test(hz) && Number(hz) >= 24 && samples >= 30;
        }, { timeout: 10000 });

        const ssrLinks = await page.$$eval('#internal-links-container[data-ssr-rendered="true"] .internal-link-card', cards =>
            cards.map(c => c.getAttribute('href'))
        );
        assert.strictEqual(ssrLinks.length, 6, `Expected 6 SSR internal links on refresh-rate-test, got ${ssrLinks.length}`);
        assert.ok(!ssrLinks.includes('/devices/refresh-rate-test'), 'refresh-rate-test must not link to itself');

        // Simulate tab hidden -> visibilitychange
        await page.evaluate(() => {
            Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
            document.dispatchEvent(new Event('visibilitychange'));
        });
        await page.waitForFunction(() => (
            document.querySelector('[data-refresh-rate-test]')?.getAttribute('data-state') === 'paused' &&
            document.querySelector('[data-rrt="hz"]')?.textContent.trim() === '--'
        ));

        // Restore visibility & click Restart test
        await page.evaluate(() => {
            Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' });
            document.dispatchEvent(new Event('visibilitychange'));
        });
        await page.click('[data-rrt="reset"]');
        await page.waitForFunction(() => (
            document.querySelector('[data-refresh-rate-test]')?.getAttribute('data-state') === 'measuring' &&
            Number(document.querySelector('[data-rrt="samples"]')?.textContent.trim() || '0') > 0
        ), { timeout: 10000 });

        // 2. /hub/
        await page.goto(`${origin}/hub/`, { waitUntil: 'domcontentloaded' });
        const hubH1 = await page.$eval('h1', el => el.textContent.trim());
        assert.strictEqual(hubH1, 'Gaming Monitor Guides');

        const hubLinks = await page.$$eval('.gmg-page a[href]', anchors => anchors.map(a => a.getAttribute('href')));
        const expectedGuides = [
            '/hub/best-gaming-resolution',
            '/hub/1080p-vs-1440p-gaming',
            '/hub/1440p-vs-4k-gaming',
            '/hub/gaming-monitor-size-guide',
            '/hub/best-monitor-size-fps',
            '/hub/ultrawide-vs-dual-monitor-gaming',
            '/hub/ips-vs-tn-vs-va-gaming',
            '/hub/curved-vs-flat-monitor-gaming',
            '/hub/hdr-gaming-monitor-guide',
            '/hub/144hz-vs-240hz-gaming',
            '/hub/g-sync-vs-freesync-gaming',
            '/hub/gaming-monitor-vs-tv',
            '/devices/refresh-rate-test'
        ];
        for (const href of expectedGuides) {
            assert.ok(hubLinks.includes(href), `/hub/ missing expected link ${href}`);
        }

        const jsonLdItems = await page.$$eval('script[type="application/ld+json"]', scripts =>
            scripts.flatMap(s => {
                const parsed = JSON.parse(s.textContent);
                return Array.isArray(parsed['@graph']) ? parsed['@graph'] : [parsed];
            })
        );
        assert.ok(
            jsonLdItems.some(node => node['@type'] === 'CollectionPage' && node.url === 'https://screensizechecker.com/hub/'),
            '/hub/ missing valid CollectionPage JSON-LD'
        );

        // 2b. Regression P0 #1: Simulate CDN window.i18next firing 'languageChanged' after SSR init
        const ssrPreservedPage = await context.newPage();
        await ssrPreservedPage.addInitScript(() => {
            const listeners = {};
            window.i18next = {
                language: 'en',
                on(event, fn) {
                    listeners[event] = listeners[event] || [];
                    listeners[event].push(fn);
                },
                __emit(event, arg) {
                    (listeners[event] || []).forEach(fn => fn(arg));
                }
            };
        });
        await ssrPreservedPage.goto(`${origin}/devices/refresh-rate-test`, { waitUntil: 'domcontentloaded' });
        await ssrPreservedPage.waitForTimeout(250);
        await ssrPreservedPage.evaluate(() => {
            if (window.i18next && typeof window.i18next.emit === 'function') {
                window.i18next.emit('languageChanged', 'en');
            } else if (window.i18next && typeof window.i18next.__emit === 'function') {
                window.i18next.__emit('languageChanged', 'en');
            }
        });
        await ssrPreservedPage.waitForTimeout(100);
        const postI18nCardCount = await ssrPreservedPage.$$eval('#internal-links-container .internal-link-card', els => els.length);
        assert.strictEqual(postI18nCardCount, 6, `SSR internal links must survive i18next languageChanged, got ${postI18nCardCount}`);
        await ssrPreservedPage.close();

        // 2c. Regression P1 #2: Language Switcher Modal on English-only pages (/devices/refresh-rate-test and /hub/) must fall back to /<lang>/ (HTTP 200), never 404
        const langSwitchPage = await context.newPage();
        await langSwitchPage.goto(`${origin}/devices/refresh-rate-test`, { waitUntil: 'domcontentloaded' });
        await langSwitchPage.waitForTimeout(250);
        await langSwitchPage.click('#language-modal-trigger');
        await Promise.all([
            langSwitchPage.waitForURL(url => new URL(url).pathname === '/de/'),
            langSwitchPage.click('#language-modal [data-lang="de"]')
        ]);
        const deHomeH1 = await langSwitchPage.$eval('h1', el => el.textContent.trim());
        assert.ok(deHomeH1.includes('Bildschirm'), `Expected localized DE home H1 after fallback, got: ${deHomeH1}`);

        await langSwitchPage.goto(`${origin}/hub/`, { waitUntil: 'domcontentloaded' });
        await langSwitchPage.waitForTimeout(250);
        await langSwitchPage.click('#language-modal-trigger');
        await Promise.all([
            langSwitchPage.waitForURL(url => new URL(url).pathname === '/zh/'),
            langSwitchPage.click('#language-modal [data-lang="zh"]')
        ]);
        await langSwitchPage.close();

        // 2d. Regression P0 #3: Synthetic 144Hz steady VSync frames must lock Current FPS to 144 (never N+1 fencepost 145)
        const syntheticHzPage = await context.newPage();
        await syntheticHzPage.addInitScript(() => {
            const cbs = [];
            window.__rafCallbacks = cbs;
            window.requestAnimationFrame = cb => {
                cbs.push(cb);
                return cbs.length;
            };
            window.cancelAnimationFrame = () => {};
        });
        await syntheticHzPage.goto(`${origin}/devices/refresh-rate-test`, { waitUntil: 'domcontentloaded' });
        await syntheticHzPage.waitForTimeout(120);
        const syntheticReadings = await syntheticHzPage.evaluate(() => {
            const dt = 1000 / 144;
            let ts = 1000;
            const seenCurrent = [];
            for (let i = 0; i < 260; i += 1) {
                ts += dt;
                const batch = window.__rafCallbacks.splice(0, window.__rafCallbacks.length);
                batch.forEach(fn => fn(ts));
                if (i >= 190) {
                    seenCurrent.push(document.querySelector('[data-rrt="current"]')?.textContent.trim());
                }
            }
            return {
                hz: document.querySelector('[data-rrt="hz"]')?.textContent.trim(),
                seenCurrent: Array.from(new Set(seenCurrent))
            };
        });
        assert.strictEqual(syntheticReadings.hz, '144', `Expected 144Hz lock on synthetic 144Hz stream, got ${syntheticReadings.hz}`);
        assert.deepStrictEqual(syntheticReadings.seenCurrent, ['144'], `Expected rock-steady Current FPS 144 without 145 flicker, got ${JSON.stringify(syntheticReadings.seenCurrent)}`);
        await syntheticHzPage.close();

        // 2e. 3 New Zero-Ad Counterattack Tools: HTTP 200, exact TDK, 0 ad slots, interactive controls, language-modal fallback
        const newToolSpecs = [
            {
                path: '/devices/touch-screen-test',
                title: 'Touch Screen Test: Multi-Touch, Dead Zones & Ghost Touch',
                rootSelector: '[data-touch-screen-test]',
                interact: async p => {
                    await p.click('[data-tst-mode="multitouch"]');
                    const selected = await p.getAttribute('#tst-tab-multitouch', 'aria-selected');
                    assert.strictEqual(selected, 'true', 'Touch Screen Test multitouch tab failed to activate');
                }
            },
            {
                path: '/devices/oled-tester',
                title: 'OLED Tester: Burn-In, Black Level & Uniformity Check',
                rootSelector: '[data-oled-tester]',
                interact: async p => {
                    const stepText = await p.$eval('[data-oled="step-index"]', el => el.textContent.trim());
                    assert.ok(stepText.startsWith('1 /'), `Unexpected initial OLED step: ${stepText}`);
                }
            },
            {
                path: '/devices/backlight-bleed-test',
                title: 'Backlight Bleed Test: Check IPS Glow & Light Leak',
                rootSelector: '[data-backlight-bleed-test]',
                interact: async p => {
                    const levelText = await p.$eval('[data-bbl="level-name"]', el => el.textContent.trim());
                    assert.ok(levelText.includes('Pure Black'), `Unexpected initial Backlight Bleed level: ${levelText}`);
                }
            }
        ];

        for (const spec of newToolSpecs) {
            const toolPage = await context.newPage();
            const res = await toolPage.goto(`${origin}${spec.path}`, { waitUntil: 'domcontentloaded' });
            assert.strictEqual(res.status(), 200, `Expected HTTP 200 on ${spec.path}`);
            assert.strictEqual(await toolPage.title(), spec.title, `Unexpected <title> on ${spec.path}`);
            assert.strictEqual(await toolPage.locator(spec.rootSelector).count(), 1, `Missing ${spec.rootSelector} on ${spec.path}`);
            assert.strictEqual(await toolPage.locator('[data-manual-ad-slot], [data-ad-slot]').count(), 0, `${spec.path} must have 0 ad slots`);
            const ssrCardCount = await toolPage.locator('#internal-links-container[data-ssr-rendered="true"] .internal-link-card').count();
            assert.strictEqual(ssrCardCount, 6, `Expected 6 SSR internal links on ${spec.path}, got ${ssrCardCount}`);
            await spec.interact(toolPage);

            await toolPage.waitForTimeout(150);
            await toolPage.click('#language-modal-trigger');
            await Promise.all([
                toolPage.waitForURL(url => new URL(url).pathname === '/de/'),
                toolPage.click('#language-modal [data-lang="de"]')
            ]);
            await toolPage.close();
        }

        // 3. Sitemap, Blog Purge, Archive noindex, & non-English language-aware internal links check
        const sitemap = fs.readFileSync(path.join(buildRoot, 'sitemap.xml'), 'utf8');
        for (const expectedUrl of [
            'https://screensizechecker.com/hub/',
            'https://screensizechecker.com/devices/refresh-rate-test',
            'https://screensizechecker.com/devices/touch-screen-test',
            'https://screensizechecker.com/devices/oled-tester',
            'https://screensizechecker.com/devices/backlight-bleed-test'
        ]) {
            assert.ok(sitemap.includes(`<loc>${expectedUrl}</loc>`), `sitemap.xml missing ${expectedUrl}`);
        }

        for (const deletedSlug of [
            'black_myth_guide',
            'container-queries-guide',
            'responsive-debugging-checklist',
            'media-queries-essentials'
        ]) {
            assert.ok(!sitemap.includes(deletedSlug), `sitemap.xml must not include deleted blog slug ${deletedSlug}`);
            assert.ok(
                !fs.existsSync(path.join(buildRoot, 'blog', `${deletedSlug}.html`)),
                `Deleted blog post ${deletedSlug}.html must not be built`
            );
        }

        assert.ok(!sitemap.includes('/blog/tag/'), 'sitemap.xml must not include /blog/tag/ archive URLs');
        assert.ok(!sitemap.includes('/blog/category/'), 'sitemap.xml must not include /blog/category/ archive URLs');
        assert.ok(!sitemap.includes('/blog/page/'), 'sitemap.xml must not include /blog/page/ pagination URLs');

        const tagDir = path.join(buildRoot, 'blog', 'tag');
        if (fs.existsSync(tagDir)) {
            const sampleTag = fs.readdirSync(tagDir).find(f => f.endsWith('.html'));
            if (sampleTag) {
                const tagHtml = fs.readFileSync(path.join(tagDir, sampleTag), 'utf8');
                assert.match(tagHtml, /<meta name="robots" content="noindex,\s*follow/i, 'Blog tag archive must carry noindex, follow');
            }
        }
        const deTagDir = path.join(buildRoot, 'de', 'blog', 'tag');
        if (fs.existsSync(deTagDir)) {
            const deTags = fs.readdirSync(deTagDir);
            assert.ok(
                !deTags.some(name => /[\u4e00-\u9fff]/.test(name)),
                `German blog tag directory must not contain Chinese tag files: ${deTags.join(', ')}`
            );
        }

        for (const lang of ['zh', 'de', 'es', 'pt', 'fr']) {
            for (const enOnlySlug of ['refresh-rate-test', 'touch-screen-test', 'oled-tester', 'backlight-bleed-test']) {
                assert.ok(
                    !sitemap.includes(`/${lang}/devices/${enOnlySlug}`),
                    `sitemap.xml must not contain /${lang}/devices/${enOnlySlug}`
                );
                const lcdHtml = fs.readFileSync(path.join(buildRoot, lang, 'devices', 'lcd-screen-tester.html'), 'utf8');
                const langHomeHtml = fs.readFileSync(path.join(buildRoot, lang, 'index.html'), 'utf8');
                assert.ok(
                    !lcdHtml.includes(`href="/${lang}/devices/${enOnlySlug}"`),
                    `${lang}/devices/lcd-screen-tester.html must not link to non-existent /${lang}/devices/${enOnlySlug}`
                );
                assert.ok(
                    !langHomeHtml.includes(`href="/${lang}/devices/${enOnlySlug}"`) &&
                    !langHomeHtml.includes(`href="/devices/${enOnlySlug}"`),
                    `${lang}/index.html must not link to English-only ${enOnlySlug}`
                );
                assert.ok(
                    lcdHtml.includes(`href="/${lang}/devices/ppi-calculator"`),
                    `${lang} footer Tools column must link to localized /${lang}/devices/ppi-calculator`
                );
            }
            const langPage2Path = path.join(buildRoot, lang, 'blog', 'page', '2', 'index.html');
            if (fs.existsSync(langPage2Path)) {
                const langPage2Html = fs.readFileSync(langPage2Path, 'utf8');
                assert.ok(
                    langPage2Html.includes(`href="/${lang}/blog/category/`),
                    `/${lang}/blog/page/2/ sidebar must use root-relative /${lang}/blog/category/ links`
                );
            }
        }
        const enPage2Path = path.join(buildRoot, 'blog', 'page', '2', 'index.html');
        if (fs.existsSync(enPage2Path)) {
            const enPage2Html = fs.readFileSync(enPage2Path, 'utf8');
            assert.ok(
                enPage2Html.includes('href="/blog/category/'),
                '/blog/page/2/ sidebar must use root-relative /blog/category/ links'
            );
        }

        // 4. Localized Hub template chrome check (60 non-EN hubs localized, EN hubs preserved verbatim)
        const HubBuilder = require('../build/hub-builder');
        const hubBuilderInstance = new HubBuilder();
        assert.strictEqual(hubBuilderInstance.formatCategory('unknown', 'de'), 'Unknown', 'Unknown category must fall back cleanly');

        const enHubHtml = fs.readFileSync(path.join(buildRoot, 'hub', 'best-gaming-resolution.html'), 'utf8');
        assert.ok(enHubHtml.includes('OPTICAL DISPLAY GUIDE'), 'EN hub kicker preserved');
        assert.ok(enHubHtml.includes('min read'), 'EN hub reading time preserved');
        assert.ok(enHubHtml.includes('<h2>Related Content</h2>'), 'EN hub related title preserved');
        assert.ok(enHubHtml.includes('Read More →'), 'EN hub read-more CTA preserved');

        const localizedHubExpectations = [
            ['zh', '显示器与画面指南', '分钟阅读', '<h2>相关内容</h2>', '阅读全文 →'],
            ['de', 'DISPLAY-RATGEBER', 'Min. Lesezeit', '<h2>Verwandte Inhalte</h2>', 'Weiterlesen →'],
            ['es', 'GUÍA DE PANTALLAS', 'min de lectura', '<h2>Contenido relacionado</h2>', 'Leer más →'],
            ['pt', 'GUIA DE MONITORES', 'min de leitura', '<h2>Conteúdo relacionado</h2>', 'Ler mais →'],
            ['fr', 'GUIDE D’AFFICHAGE', 'min de lecture', '<h2>Contenus associés</h2>', 'Lire la suite →']
        ];
        for (const [lang, kicker, readTime, relTitle, readMore] of localizedHubExpectations) {
            const hubHtml = fs.readFileSync(path.join(buildRoot, lang, 'hub', 'best-gaming-resolution.html'), 'utf8');
            assert.ok(!hubHtml.includes('OPTICAL DISPLAY GUIDE'), `/${lang}/hub/ must not leak English kicker`);
            assert.ok(!hubHtml.includes('min read'), `/${lang}/hub/ must not leak English reading time`);
            assert.ok(!hubHtml.includes('<h2>Related Content</h2>'), `/${lang}/hub/ must not leak English Related Content heading`);
            assert.ok(!hubHtml.includes('Read More →'), `/${lang}/hub/ must not leak English Read More CTA`);
            assert.ok(hubHtml.includes(kicker), `/${lang}/hub/ missing localized kicker`);
            assert.ok(hubHtml.includes(readTime), `/${lang}/hub/ missing localized reading time`);
            assert.ok(hubHtml.includes(relTitle), `/${lang}/hub/ missing localized related title`);
            assert.ok(hubHtml.includes(readMore), `/${lang}/hub/ missing localized read-more CTA`);
        }
        const frHubHtml = fs.readFileSync(path.join(buildRoot, 'fr', 'hub', 'best-gaming-resolution.html'), 'utf8');
        assert.ok(!frHubHtml.includes('April 30, 2026'), '/fr/hub/best-gaming-resolution must format date in fr-FR rather than en-US');
        assert.ok(frHubHtml.includes('avril'), '/fr/hub/best-gaming-resolution must display French month name');

        assert.deepStrictEqual(pageErrors, [], `Page errors detected: ${pageErrors.join(' | ')}`);
        assert.deepStrictEqual(consoleErrors, [], `Console errors detected: ${consoleErrors.join(' | ')}`);
    } finally {
        await browser.close();
        await new Promise(resolve => server.close(resolve));
    }

    console.log('Refresh rate test, /hub/ index, sitemap, and language-aware internal links verified.');
}

run().catch(error => {
    console.error(error && error.stack ? error.stack : error);
    process.exit(1);
});
