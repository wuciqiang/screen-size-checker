const assert = require('assert');
const fs = require('fs');
const http = require('http');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const BUILD_DIR = path.join(ROOT, 'multilang-build');

let passedAssertions = 0;
function check(condition, message) {
    assert.ok(condition, message);
    passedAssertions += 1;
}

function walkHtmlFiles(dir) {
    const results = [];
    if (!fs.existsSync(dir)) return results;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            results.push(...walkHtmlFiles(full));
        } else if (entry.name.endsWith('.html')) {
            results.push(full);
        }
    }
    return results;
}

function resolveBuiltFile(urlPath) {
    let clean = urlPath.split('#')[0].split('?')[0];
    if (!clean || clean === '/') {
        return fs.existsSync(path.join(BUILD_DIR, 'index.html')) ? path.join(BUILD_DIR, 'index.html') : null;
    }
    if (clean.endsWith('/')) {
        const idx = path.join(BUILD_DIR, clean.slice(1), 'index.html');
        return fs.existsSync(idx) ? idx : null;
    }
    const direct = path.join(BUILD_DIR, clean.slice(1));
    if (fs.existsSync(direct) && fs.statSync(direct).isFile()) return direct;
    const withHtml = `${direct}.html`;
    if (fs.existsSync(withHtml) && fs.statSync(withHtml).isFile()) return withHtml;
    const asDir = path.join(direct, 'index.html');
    if (fs.existsSync(asDir) && fs.statSync(asDir).isFile()) return asDir;
    return null;
}

function stripScriptsAndStyles(html) {
    return html
        .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
        .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
        .replace(/<!--[\s\S]*?-->/g, ' ');
}

function startStaticServer() {
    const mimeTypes = {
        '.html': 'text/html; charset=utf-8',
        '.js': 'application/javascript; charset=utf-8',
        '.css': 'text/css; charset=utf-8',
        '.json': 'application/json; charset=utf-8',
        '.png': 'image/png',
        '.svg': 'image/svg+xml',
        '.ico': 'image/x-icon',
        '.xml': 'application/xml; charset=utf-8',
        '.txt': 'text/plain; charset=utf-8'
    };

    const server = http.createServer((req, res) => {
        const urlPath = new URL(req.url, 'http://127.0.0.1').pathname;
        const filePath = resolveBuiltFile(urlPath);
        if (!filePath) {
            res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
            res.end(`Not found: ${urlPath}`);
            return;
        }
        const ext = path.extname(filePath).toLowerCase();
        res.writeHead(200, { 'Content-Type': mimeTypes[ext] || 'application/octet-stream' });
        fs.createReadStream(filePath).pipe(res);
    });

    return new Promise(resolve => {
        server.listen(0, '127.0.0.1', () => {
            const { port } = server.address();
            resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
        });
    });
}

async function run() {
    console.log('Running Japanese 3-Page Pilot validation...');

    // 1. Exact 3-page inventory
    const jaDir = path.join(BUILD_DIR, 'ja');
    const jaFiles = walkHtmlFiles(jaDir)
        .map(file => path.relative(BUILD_DIR, file).replace(/\\/g, '/'))
        .sort();
    const expectedJaFiles = [
        'ja/devices/compare.html',
        'ja/devices/lcd-screen-tester.html',
        'ja/devices/standard-resolutions.html',
        'ja/index.html'
    ];
    assert.deepStrictEqual(jaFiles, expectedJaFiles, `Unexpected /ja/ HTML inventory: ${JSON.stringify(jaFiles)}`);
    passedAssertions += 1;

    // 2. Static SEO, hreflang, zero-leakage & internal link checks
    const pilotSpecs = [
        {
            relPath: 'ja/index.html',
            enRelPath: 'index.html',
            canonical: 'https://screensizechecker.com/ja/',
            expectedTitle: '画面サイズ・解像度確認ツール｜PC・スマホの画面解像度を自動判定',
            expectedH1: '現在の画面サイズ・解像度を確認'
        },
        {
            relPath: 'ja/devices/compare.html',
            enRelPath: 'devices/compare.html',
            canonical: 'https://screensizechecker.com/ja/devices/compare',
            expectedTitle: 'モニター・画面サイズ比較ツール｜インチをcm実寸と図で比較',
            expectedH1: 'モニター・画面サイズ比較'
        },
        {
            relPath: 'ja/devices/standard-resolutions.html',
            enRelPath: 'devices/standard-resolutions.html',
            canonical: 'https://screensizechecker.com/ja/devices/standard-resolutions',
            expectedTitle: '画面解像度一覧｜FHD・WQHD・4K・16:9モニター解像度まとめ',
            expectedH1: '画面解像度一覧（PC・モニター・スマホ）'
        },
        {
            relPath: 'ja/devices/lcd-screen-tester.html',
            enRelPath: 'devices/lcd-screen-tester.html',
            canonical: 'https://screensizechecker.com/ja/devices/lcd-screen-tester',
            expectedTitle: 'ドット抜けチェック・液晶画面テスト｜色ムラ・光漏れ・残像を確認',
            expectedH1: '液晶画面テスト（ドット抜けチェック）'
        }
    ];

    const forbiddenChinese = ['查看', '设备', '分辨率', '屏幕尺寸', '对比', '标准', '点击', '显示', '分享', '复制', '首页', '相关资源'];
    const forbiddenEnglish = [
        'OPTICAL DISPLAY LAB',
        'Quickly check your screen',
        'Frequently Asked Questions',
        'OPTICAL KNOWLEDGE BASE',
        'Popular Screen Size Matchups',
        'Why Diagonal Inches Mislead',
        'Choose Language',
        'Standard Resolutions Table',
        'INSTRUMENT DIRECTORY',
        'Screen Test Workbench',
        'Run Guided Test',
        '8 questions'
    ];

    for (const spec of pilotSpecs) {
        const html = fs.readFileSync(path.join(BUILD_DIR, spec.relPath), 'utf8');
        const enHtml = fs.readFileSync(path.join(BUILD_DIR, spec.enRelPath), 'utf8');
        const visibleHtml = stripScriptsAndStyles(html);
        const visibleText = visibleHtml.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

        check(html.includes('<html lang="ja">'), `${spec.relPath}: missing <html lang="ja">`);
        check(html.includes('<meta property="og:locale" content="ja_JP">'), `${spec.relPath}: missing og:locale ja_JP`);
        check(html.includes(`<link rel="canonical" href="${spec.canonical}">`), `${spec.relPath}: canonical mismatch`);
        check(html.includes(`>${spec.expectedTitle}</title>`), `${spec.relPath}: title mismatch`);
        check(visibleText.includes(spec.expectedH1), `${spec.relPath}: H1 mismatch`);

        // Symmetric hreflang="ja"
        const jaHreflangTag = `<link rel="alternate" hreflang="ja" href="${spec.canonical}">`;
        check(html.includes(jaHreflangTag), `${spec.relPath}: missing self hreflang="ja"`);
        check(enHtml.includes(jaHreflangTag), `${spec.enRelPath}: missing symmetric hreflang="ja"`);

        // Zero unreplaced {{...}} placeholders
        const unreplaced = html.match(/\{\{[^}]+\}\}/g);
        check(!unreplaced, `${spec.relPath}: unreplaced template placeholders: ${unreplaced && unreplaced.join(', ')}`);

        // Zero Chinese simplified leakage in visible HTML text
        for (const token of forbiddenChinese) {
            check(!visibleText.includes(token), `${spec.relPath}: Chinese leakage "${token}"`);
        }

        // Zero English UI boilerplate leakage in visible HTML text
        for (const token of forbiddenEnglish) {
            check(!visibleText.includes(token), `${spec.relPath}: English leakage "${token}"`);
        }

        // Zero broken internal links
        const baseUrl = spec.relPath === 'ja/index.html'
            ? 'https://screensizechecker.com/ja/'
            : `https://screensizechecker.com/${spec.relPath}`;
        const hrefMatches = [...html.matchAll(/<a\b[^>]*\bhref=(["'])(.*?)\1/gi)];
        check(hrefMatches.length > 10, `${spec.relPath}: expected internal links`);

        for (const m of hrefMatches) {
            const href = m[2];
            if (!href || /^(#|mailto:|tel:|javascript:|data:)/i.test(href)) continue;
            if (/^https?:\/\//i.test(href) && !/^https?:\/\/screensizechecker\.com(\/|$)/i.test(href)) continue;
            const resolved = new URL(href, baseUrl);
            const targetFile = resolveBuiltFile(resolved.pathname);
            check(Boolean(targetFile), `${spec.relPath}: broken internal link "${href}" -> "${resolved.pathname}"`);
        }
    }

    // 3. Non-pilot pages must NOT have hreflang="ja"
    const nonPilotChecks = [
        'devices/ppi-calculator.html',
        'resolution-test.html',
        'white-screen.html',
        'blog/index.html'
    ];
    for (const relPath of nonPilotChecks) {
        const html = fs.readFileSync(path.join(BUILD_DIR, relPath), 'utf8');
        check(!html.includes('hreflang="ja"'), `${relPath}: non-pilot page should NOT have hreflang="ja"`);
    }

    // Frozen EN compare title & canonical check
    const enCompareHtml = fs.readFileSync(path.join(BUILD_DIR, 'devices/compare.html'), 'utf8');
    check(
        enCompareHtml.includes('>Screen Size Comparison Tool: Monitor & Phone Sizes</title>'),
        'EN compare frozen title was altered'
    );
    check(
        enCompareHtml.includes('<link rel="canonical" href="https://screensizechecker.com/devices/compare">'),
        'EN compare canonical was altered'
    );

    // 4. Sitemap & _redirects checks
    const sitemap = fs.readFileSync(path.join(BUILD_DIR, 'sitemap.xml'), 'utf8');
    const jaSitemapLocs = [...sitemap.matchAll(/<loc>(https:\/\/screensizechecker\.com\/ja[^<]*)<\/loc>/g)]
        .map(m => m[1])
        .sort();
    assert.deepStrictEqual(jaSitemapLocs, [
        'https://screensizechecker.com/ja/',
        'https://screensizechecker.com/ja/devices/compare',
        'https://screensizechecker.com/ja/devices/lcd-screen-tester',
        'https://screensizechecker.com/ja/devices/standard-resolutions'
    ], `Unexpected /ja/ sitemap URLs: ${JSON.stringify(jaSitemapLocs)}`);
    passedAssertions += 1;

    const redirects = fs.readFileSync(path.join(BUILD_DIR, '_redirects'), 'utf8');
    check(redirects.includes('/ja/index.html'), '_redirects missing /ja/index.html');
    check(redirects.includes('/ja/devices/compare.html'), '_redirects missing /ja/devices/compare.html');
    check(redirects.includes('/ja/devices/standard-resolutions.html'), '_redirects missing /ja/devices/standard-resolutions.html');
    check(redirects.includes('/ja/devices/lcd-screen-tester.html'), '_redirects missing /ja/devices/lcd-screen-tester.html');
    check(!redirects.includes('/ja/devices/ppi-calculator.html'), '_redirects must not contain non-pilot /ja/devices/ppi-calculator.html');
    check(!redirects.includes('/ja/white-screen.html'), '_redirects must not contain non-pilot /ja/white-screen.html');

    // 5. Playwright runtime checks
    const { server, baseUrl } = await startStaticServer();
    let browser;
    try {
        browser = await chromium.launch({ headless: true });

        const checkPageRuntime = async (urlPath, extraCheck) => {
            const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
            const page = await context.newPage();
            const consoleErrors = [];
            const pageErrors = [];
            const failedLocalRequests = [];

            await page.route('**/*', route => {
                const reqUrl = route.request().url();
                if (reqUrl.startsWith(baseUrl)) {
                    return route.continue();
                }
                if (/i18next\.min\.js|i18next@/i.test(reqUrl) && !/backend|detector/i.test(reqUrl)) {
                    return route.fulfill({
                        status: 200,
                        contentType: 'application/javascript; charset=utf-8',
                        body: `
window.i18next = (function() {
  const listeners = {};
  const store = {};
  function lookup(obj, key) {
    if (!obj || !key) return undefined;
    if (Object.prototype.hasOwnProperty.call(obj, key)) return obj[key];
    return key.split('.').reduce((acc, part) => (acc && typeof acc === 'object' ? acc[part] : undefined), obj);
  }
  const api = {
    language: 'en',
    resolvedLanguage: 'en',
    isInitialized: false,
    use() { return api; },
    async init(opts) {
      const lng = (opts && opts.lng) || document.documentElement.lang || 'en';
      api.language = lng;
      api.resolvedLanguage = lng;
      const loadPath = (opts && opts.backend && opts.backend.loadPath) || '/locales/{{lng}}/translation.json';
      const url = loadPath.replace('{{lng}}', lng).replace('{{ns}}', 'translation');
      try {
        const res = await fetch(url);
        if (res.ok) store[lng] = await res.json();
      } catch (_) {}
      api.isInitialized = true;
      (listeners.initialized || []).forEach(fn => fn());
      (listeners.loaded || []).forEach(fn => fn());
      return api.t;
    },
    async loadNamespaces(lng) {
      if (!lng || store[lng]) return;
      try {
        const res = await fetch('/locales/' + lng + '/translation.json');
        if (res.ok) store[lng] = await res.json();
      } catch (_) {}
    },
    exists(key, opts) {
      const lng = (opts && opts.lng) || api.language || 'en';
      return lookup(store[lng], key) !== undefined;
    },
    t(key, opts) {
      const lng = (opts && opts.lng) || api.language || 'en';
      const val = lookup(store[lng], key);
      if (typeof val === 'string') return val;
      return (opts && opts.defaultValue) || key;
    },
    getFixedT(lng) { return (key, opts) => api.t(key, Object.assign({}, opts, { lng })); },
    on(evt, fn) { (listeners[evt] = listeners[evt] || []).push(fn); }
  };
  return api;
})();
window.i18nextHttpBackend = {};
window.i18nextBrowserLanguageDetector = {};
`
                    });
                }
                if (/i18next/i.test(reqUrl)) {
                    return route.fulfill({ status: 200, contentType: 'application/javascript; charset=utf-8', body: '' });
                }
                if (/\.css|fonts\.googleapis/i.test(reqUrl)) {
                    return route.fulfill({ status: 200, contentType: 'text/css; charset=utf-8', body: '' });
                }
                return route.fulfill({ status: 200, contentType: 'text/plain; charset=utf-8', body: '' });
            });

            page.on('console', msg => {
                if (msg.type() === 'error') consoleErrors.push(msg.text());
            });
            page.on('pageerror', err => pageErrors.push(err.message));
            page.on('response', res => {
                if (res.url().startsWith(baseUrl) && res.status() >= 400) {
                    failedLocalRequests.push(`${res.status()} ${res.url()}`);
                }
            });

            const response = await page.goto(`${baseUrl}${urlPath}`, { waitUntil: 'networkidle' });
            check(response && response.status() === 200, `${urlPath}: expected HTTP 200`);
            await page.waitForTimeout(300);

            if (extraCheck) {
                await extraCheck(page);
            }

            check(consoleErrors.length === 0, `${urlPath}: console errors: ${consoleErrors.join('; ')}`);
            check(pageErrors.length === 0, `${urlPath}: page errors: ${pageErrors.join('; ')}`);
            check(failedLocalRequests.length === 0, `${urlPath}: failed local requests: ${failedLocalRequests.join('; ')}`);
            await context.close();
        };

        // Home (/ja/)
        await checkPageRuntime('/ja/', async page => {
            const lang = await page.evaluate(() => document.documentElement.lang);
            check(lang === 'ja', '/ja/ runtime html lang should be ja');
            const vpText = (await page.locator('#viewport-display').textContent() || '').trim();
            const resText = (await page.locator('#screen-resolution-display').textContent() || '').trim();
            check(/\d+\s*[×x]\s*\d+/.test(vpText), `/ja/ viewport did not populate: "${vpText}"`);
            check(/\d+\s*[×x]\s*\d+/.test(resText), `/ja/ screen resolution did not populate: "${resText}"`);
            const faqCount = (await page.locator('[data-faq-count]').first().textContent() || '').trim();
            check(/^\d+問$/.test(faqCount) && !/topic/i.test(faqCount), `/ja/ FAQ count should be Japanese, got "${faqCount}"`);
            const activeCards = await page.locator('#language-modal .language-card.active').count();
            check(activeCards === 7, `/ja/ language modal expected 7 active cards, got ${activeCards}`);
        });

        // Compare (/ja/devices/compare)
        await checkPageRuntime('/ja/devices/compare', async page => {
            const lang = await page.evaluate(() => document.documentElement.lang);
            check(lang === 'ja', '/ja/devices/compare runtime html lang should be ja');
            const faqCount = (await page.locator('[data-faq-count]').first().textContent() || '').trim();
            check(/^\d+問$/.test(faqCount) && !/topic/i.test(faqCount), `/ja/devices/compare FAQ count should be Japanese, got "${faqCount}"`);
            // Japanese visitors expect physical dimensions in cm by default while diagonals stay in inches
            const initWidth1 = (await page.locator('#width1').textContent() || '').trim();
            check(initWidth1.includes('cm'), `/ja/devices/compare should default to cm output, got "${initWidth1}"`);
            const initTitle = (await page.locator('#comparison-title').textContent() || '').trim();
            check(initTitle.includes('インチ（16:9）') && !initTitle.includes('16x9'), `/ja/devices/compare title should be natural Japanese, got "${initTitle}"`);
            await page.locator('[data-compare-preset][data-size1="27"][data-size2="32"]').click();
            await page.waitForTimeout(150);
            const titleText = (await page.locator('#comparison-title').textContent() || '').trim();
            check(titleText.includes('27インチ') && titleText.includes('32インチ'), `compare title did not update in Japanese: "${titleText}"`);
            await page.locator('#unit-inches').click();
            await page.waitForTimeout(150);
            const width1In = (await page.locator('#width1').textContent() || '').trim();
            check(width1In.includes('インチ'), `compare unit toggle to inches failed: "${width1In}"`);
            await page.locator('#unit-cm').click();
            await page.waitForTimeout(150);
            const width1 = (await page.locator('#width1').textContent() || '').trim();
            check(width1.includes('cm'), `compare unit toggle to cm failed: "${width1}"`);
            const compCell = (await page.locator('#comp-actual2').textContent() || '').trim();
            check(!/(更大|更小|对角线|宽度|高度|面积|宽:|高:)/.test(compCell), `compare runtime table has Chinese fallback: "${compCell}"`);
            check(/大きい|小さい|対角|幅|高さ|面積/.test(compCell), `compare runtime table expected Japanese text, got: "${compCell}"`);
        });

        // Standard Resolutions (/ja/devices/standard-resolutions)
        await checkPageRuntime('/ja/devices/standard-resolutions', async page => {
            const lang = await page.evaluate(() => document.documentElement.lang);
            check(lang === 'ja', '/ja/devices/standard-resolutions runtime html lang should be ja');
            const faqCount = (await page.locator('[data-faq-count]').first().textContent() || '').trim();
            check(/^\d+問$/.test(faqCount) && !/topic/i.test(faqCount), `/ja/devices/standard-resolutions FAQ count should be Japanese, got "${faqCount}"`);
            await page.locator('#resolution-filter-input').fill('4k');
            await page.waitForTimeout(150);
            const visibleRows = await page.locator('[data-standard-row]:visible').count();
            check(visibleRows >= 1 && visibleRows < 9, `standard-resolutions filter failed: visibleRows=${visibleRows}`);
        });

        // LCD Screen Tester (/ja/devices/lcd-screen-tester)
        await checkPageRuntime('/ja/devices/lcd-screen-tester', async page => {
            const lang = await page.evaluate(() => document.documentElement.lang);
            check(lang === 'ja', '/ja/devices/lcd-screen-tester runtime html lang should be ja');
            const previewName = (await page.locator('#lcd-preview-name').textContent() || '').trim();
            check(previewName === '黒', `/ja/devices/lcd-screen-tester preview name should be Japanese "黒", got "${previewName}"`);
            const statusText = (await page.locator('#lcd-status-text').textContent() || '').trim();
            check(statusText.includes('テスト準備完了'), `/ja/devices/lcd-screen-tester status should be Japanese, got "${statusText}"`);
            const vpText = (await page.locator('#lcd-viewport-value').textContent() || '').trim();
            check(/\d+\s*[×x]\s*\d+/.test(vpText), `/ja/devices/lcd-screen-tester viewport did not populate: "${vpText}"`);
            await page.locator('#lcd-tab-pixels').click();
            await page.waitForTimeout(100);
            await page.locator('[data-mode="solid-red"]').click();
            await page.waitForTimeout(100);
            const redName = (await page.locator('#lcd-preview-name').textContent() || '').trim();
            check(redName === '赤', `/ja/devices/lcd-screen-tester red swatch should update preview to "赤", got "${redName}"`);
            await page.locator('[data-action="start-guided"]').first().click();
            await page.waitForTimeout(200);
            const overlayHidden = await page.locator('#lcd-test-overlay').getAttribute('aria-hidden');
            check(overlayHidden === 'false', '/ja/devices/lcd-screen-tester guided overlay did not open');
            await page.keyboard.press('Escape');
            await page.waitForTimeout(150);
            const overlayClosed = await page.locator('#lcd-test-overlay').getAttribute('aria-hidden');
            check(overlayClosed === 'true', '/ja/devices/lcd-screen-tester Escape did not close overlay');
        });

        // Switching from /devices/lcd-screen-tester to ja must land on /ja/devices/lcd-screen-tester
        await checkPageRuntime('/devices/lcd-screen-tester', async page => {
            await page.locator('#language-modal-trigger').click();
            await page.locator('#language-modal.show .language-card[data-lang="ja"]').waitFor({ state: 'visible' });
            await Promise.all([
                page.waitForNavigation({ waitUntil: 'networkidle' }),
                page.locator('#language-modal.show .language-card[data-lang="ja"]').click()
            ]);
            const finalPath = new URL(page.url()).pathname;
            check(finalPath === '/ja/devices/lcd-screen-tester', `Switching from /devices/lcd-screen-tester to ja navigated to "${finalPath}" instead of "/ja/devices/lcd-screen-tester"`);
        });

        // Switching from /blog/ and /blog/device-pixel-ratio to ja must land on /ja/ (NOT 404 /ja/blog/)
        for (const blogUrl of ['/blog/', '/blog/device-pixel-ratio']) {
            await checkPageRuntime(blogUrl, async page => {
                await page.locator('#language-modal-trigger').click();
                await page.locator('#language-modal.show .language-card[data-lang="ja"]').waitFor({ state: 'visible' });
                await Promise.all([
                    page.waitForNavigation({ waitUntil: 'networkidle' }),
                    page.locator('#language-modal.show .language-card[data-lang="ja"]').click()
                ]);
                const finalPath = new URL(page.url()).pathname;
                check(finalPath === '/ja/', `Switching from ${blogUrl} to ja navigated to "${finalPath}" instead of "/ja/"`);
            });
        }
    } finally {
        if (browser) await browser.close();
        server.close();
    }

    console.log(`PASS: Japanese 4-page validation (${passedAssertions} assertions passed)`);
}

run().catch(err => {
    console.error('FAIL:', err && err.stack ? err.stack : err);
    process.exit(1);
});
