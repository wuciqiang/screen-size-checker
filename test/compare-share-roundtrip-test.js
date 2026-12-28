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
        const relativePath = pathname.replace(/^\/+/, '') || 'devices/compare.html';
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

function loadLocale(lang) {
    return JSON.parse(fs.readFileSync(path.join(repoRoot, 'locales', lang, 'translation.json'), 'utf8'));
}

async function createTrackedContext(browser, lang, viewport, clipboardMode = 'ok', consentAllowed = true) {
    const translations = loadLocale(lang);
    const context = await browser.newContext({ viewport });
    await context.addInitScript(({ dict, mode, initialConsent }) => {
        window.__compareTestEvents = [];
        window.__copiedClipboardText = '';
        window.__consentAllowed = initialConsent;
        window.ScreenSizeConsent = {
            canUseAnalytics: () => window.__consentAllowed,
            getState: () => ({ analytics: window.__consentAllowed, ready: window.__consentAllowed })
        };
        window.gtag = function (type, name, params) {
            if (type === 'event') {
                window.__compareTestEvents.push({ name, params: Object.assign({}, params) });
            }
        };
        window.i18next = {
            exists: key => Object.prototype.hasOwnProperty.call(dict, key),
            t: (key, options = {}) => Object.prototype.hasOwnProperty.call(dict, key)
                ? dict[key]
                : (options.defaultValue || key),
            on: () => {}
        };
        if (mode === 'ok') {
            Object.defineProperty(navigator, 'clipboard', {
                configurable: true,
                value: {
                    writeText: text => {
                        window.__copiedClipboardText = String(text);
                        return Promise.resolve();
                    }
                }
            });
        } else if (mode === 'deny') {
            Object.defineProperty(navigator, 'clipboard', {
                configurable: true,
                value: {
                    writeText: () => Promise.reject(new Error('Permission denied'))
                }
            });
            document.execCommand = () => false;
        } else if (mode === 'pending-deny') {
            window.__pendingClipboardRejectors = [];
            Object.defineProperty(navigator, 'clipboard', {
                configurable: true,
                value: {
                    writeText: () => new Promise((_, reject) => {
                        window.__pendingClipboardRejectors.push(() => reject(new Error('Late deny')));
                    })
                }
            });
            document.execCommand = () => false;
        }
    }, { dict: translations, mode: clipboardMode, initialConsent: consentAllowed });

    const page = await context.newPage();
    await page.route('**/*', route => {
        const hostname = new URL(route.request().url()).hostname;
        return hostname === '127.0.0.1' || hostname === 'localhost'
            ? route.continue()
            : route.abort();
    });
    await page.route('**/js/app.js*', route => route.abort());
    await page.route('**/js/consent-runtime.js*', route => route.abort());
    return { context, page };
}

async function openComparePage(page, origin, urlPath) {
    await page.goto(`${origin}${urlPath}`, { waitUntil: 'domcontentloaded' });
    await page.addScriptTag({ url: `${origin}/js/screen-comparison-fixed.js` });
    await page.waitForFunction(() => document.getElementById('compare-btn')?.dataset.initialized === 'true');
}

async function run() {
    assert.ok(fs.existsSync(path.join(buildRoot, 'devices', 'compare.html')),
        'multilang-build is missing; run npm run multilang-build first');
    const executablePath = resolveBrowserExecutable();
    assert.ok(executablePath, 'Chromium, Chrome, or Edge is required for this test.');

    const shotDir = process.env.COMPARE_SHOT_DIR || '';
    if (shotDir) fs.mkdirSync(shotDir, { recursive: true });

    const { origin, server } = await startStaticServer();
    const browser = await chromium.launch({ executablePath, headless: true });
    const consoleErrors = [];

    try {
        // 1. Sender flow: bare load -> 27" 16:9 vs 34" custom 21:9 -> copy share URL
        const sender = await createTrackedContext(browser, 'en', { width: 1280, height: 820 }, 'ok');
        sender.page.on('pageerror', err => consoleErrors.push(`sender: ${err.message}`));
        await openComparePage(sender.page, origin, '/devices/compare.html');

        assert.strictEqual(await sender.page.evaluate(() => window.location.search), '', 'bare load must keep empty search');
        assert.strictEqual(await sender.page.locator('#compare-quick-edit-btn').isVisible(), false, 'bare load hides quick edit button');
        // Unchanged focus + blur on bare load must NOT mutate URL
        await sender.page.focus('#size1-input');
        await sender.page.evaluate(() => document.getElementById('size1-input').blur());
        await sender.page.waitForTimeout(160);
        assert.strictEqual(await sender.page.evaluate(() => window.location.search), '', 'unchanged blur on bare load must not mutate search');

        // Clearing default 24 -> Compare hides results/share -> typing 24 back + blur must restore results/share while keeping bare URL clean
        await sender.page.fill('#size1-input', '');
        await sender.page.click('#compare-btn');
        assert.strictEqual(await sender.page.evaluate(() => document.getElementById('comparison-results').classList.contains('visible')), false, 'invalid Compare hides results');
        await sender.page.fill('#size1-input', '24');
        await sender.page.evaluate(() => document.getElementById('size1-input').blur());
        await sender.page.waitForTimeout(180);
        assert.strictEqual(await sender.page.evaluate(() => document.getElementById('comparison-results').classList.contains('visible')), true, 'restoring original 24 must make results visible again');
        assert.strictEqual(await sender.page.evaluate(() => document.getElementById('share-options').style.display !== 'none'), true, 'restoring original 24 must make share options visible again');
        assert.strictEqual(await sender.page.evaluate(() => window.location.search), '', 'restoring original 24 on bare load must keep bare URL empty');
        await sender.page.click('#unit-inches');
        await sender.page.waitForTimeout(80);
        assert.strictEqual(await sender.page.evaluate(() => window.location.search), '', 'clicking already-active unit on bare load must not mutate search');
        let events = await sender.page.evaluate(() => window.__compareTestEvents);
        assert.strictEqual(events.filter(e => e.params.tool_action === 'shared_link_open').length, 0, 'bare load must not emit shared_link_open');

        // Dark-mode WCAG contrast check on #compare-quick-copy-btn and #share-url-btn (#070a11 text on dark accent)
        await sender.page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
        await sender.page.waitForFunction(
            () => window.getComputedStyle(document.getElementById('compare-quick-copy-btn')).color === 'rgb(7, 10, 17)',
            { timeout: 2000 }
        );
        const darkBtnColor = await sender.page.evaluate(() => window.getComputedStyle(document.getElementById('compare-quick-copy-btn')).color);
        const darkFooterBtnColor = await sender.page.evaluate(() => window.getComputedStyle(document.getElementById('share-url-btn')).color);
        assert.strictEqual(darkBtnColor, 'rgb(7, 10, 17)', `dark-mode quick copy button must use #070a11 text, got: ${darkBtnColor}`);
        assert.strictEqual(darkFooterBtnColor, 'rgb(7, 10, 17)', `dark-mode bottom copy button must use #070a11 text, got: ${darkFooterBtnColor}`);
        await sender.page.evaluate(() => document.documentElement.removeAttribute('data-theme'));

        // Sender preset + browser back must NOT expose receiver-only Edit screens button; pending debounce must not clobber popstate back to bare URL
        await sender.page.click('[data-compare-preset][data-size1="27"][data-size2="32"]');
        await sender.page.waitForTimeout(80);
        await sender.page.fill('#size1-input', '29');
        await sender.page.evaluate(() => window.history.back());
        await sender.page.waitForTimeout(260);
        assert.strictEqual(await sender.page.evaluate(() => window.location.search), '', 'pending debounce must be cancelled when popping back to bare URL');
        assert.strictEqual(await sender.page.locator('#size1-input').inputValue(), '24', 'popping back to bare URL restores default size1');
        assert.strictEqual(await sender.page.locator('#compare-quick-edit-btn').isVisible(), false, 'sender popstate must not expose Edit screens button');

        // Scientific notation input (3e1) must serialize canonically as decimal (s1=30) so receiver accepts it
        await sender.page.fill('#size1-input', '3e1');
        await sender.page.waitForTimeout(220);
        const sciSearch = await sender.page.evaluate(() => window.location.search);
        assert.ok(sciSearch.includes('s1=30&') && !sciSearch.includes('3e1'), `scientific notation must serialize as decimal, got: ${sciSearch}`);

        await sender.page.selectOption('#aspect1-select', '16x9');
        await sender.page.fill('#size1-input', '27');
        await sender.page.selectOption('#unit1-select', 'inches');
        await sender.page.selectOption('#aspect2-select', 'custom');
        await sender.page.fill('#custom-width2', '21');
        await sender.page.fill('#custom-height2', '9');
        await sender.page.fill('#size2-input', '34');
        await sender.page.selectOption('#unit2-select', 'inches');
        await sender.page.waitForTimeout(250);

        const liveUrlAfterSenderEdit = await sender.page.evaluate(() => window.location.search);
        assert.ok(liveUrlAfterSenderEdit.includes('s1=27') && liveUrlAfterSenderEdit.includes('a2=custom') && liveUrlAfterSenderEdit.includes('cw2=21') && liveUrlAfterSenderEdit.includes('ch2=9') && liveUrlAfterSenderEdit.includes('s2=34'),
            `live edit must keep URL synced, got: ${liveUrlAfterSenderEdit}`);

        await sender.page.click('#compare-quick-copy-btn');
        await sender.page.waitForTimeout(100);
        const copiedUrl1 = await sender.page.evaluate(() => window.__copiedClipboardText);
        assert.ok(copiedUrl1.includes('a2=custom&cw2=21&ch2=9&s2=34&u2=inches&unit=inches&compare=true'), `unexpected copied URL: ${copiedUrl1}`);

        events = await sender.page.evaluate(() => window.__compareTestEvents);
        assert.strictEqual(events.filter(e => e.name === 'copy_result' && e.params.tool_action === 'copy_share_url').length, 1, 'sender copy must emit copy_share_url');

        // Rapid double-click on copy button must restore original label instead of sticking on "Link copied"
        await sender.page.click('#compare-quick-copy-btn');
        await sender.page.waitForTimeout(80);
        await sender.page.click('#compare-quick-copy-btn');
        await sender.page.waitForTimeout(2200);
        assert.strictEqual((await sender.page.locator('#compare-quick-copy-btn').innerText()).trim(), 'Copy Link', 'rapid double-click must restore Copy Link label');
        await sender.context.close();

        // 2. Clean receiver session: reopen copied URL -> verify inputs/visual/title -> edit to mixed cm -> re-copy -> reload dedupe
        const receiverPath = new URL(copiedUrl1).pathname + new URL(copiedUrl1).search;
        const receiver = await createTrackedContext(browser, 'en', { width: 1280, height: 820 }, 'ok');
        receiver.page.on('pageerror', err => consoleErrors.push(`receiver: ${err.message}`));
        await openComparePage(receiver.page, origin, receiverPath);

        const reopened = await receiver.page.evaluate(() => ({
            a1: document.getElementById('aspect1-select').value,
            s1: document.getElementById('size1-input').value,
            u1: document.getElementById('unit1-select').value,
            a2: document.getElementById('aspect2-select').value,
            cw2: document.getElementById('custom-width2').value,
            ch2: document.getElementById('custom-height2').value,
            s2: document.getElementById('size2-input').value,
            u2: document.getElementById('unit2-select').value,
            custom2Visible: document.getElementById('custom-ratio2').style.display === 'flex',
            title: document.getElementById('comparison-title').textContent.trim(),
            areaDelta: document.getElementById('readout-area-delta').textContent.trim(),
            hasCanvas: !!document.querySelector('#comparison-visual canvas'),
            quickEditVisible: !document.getElementById('compare-quick-edit-btn').hidden
        }));
        assert.deepStrictEqual(reopened, {
            a1: '16x9', s1: '27', u1: 'inches',
            a2: 'custom', cw2: '21', ch2: '9', s2: '34', u2: 'inches',
            custom2Visible: true,
            title: '27 in 16x9 display vs 34 in 21x9 display',
            areaDelta: '+34.37%',
            hasCanvas: true,
            quickEditVisible: true
        });
        if (shotDir) {
            await receiver.page.screenshot({ path: path.join(shotDir, 'compare-receiver-desktop-1280.png') });
        }

        events = await receiver.page.evaluate(() => window.__compareTestEvents);
        assert.strictEqual(events.filter(e => e.name === 'tool_result_view' && e.params.tool_action === 'shared_link_open' && e.params.entry_source === 'external').length, 1,
            'clean receiver must emit external shared_link_open once');

        // Reload same URL -> must NOT double-count shared_link_open
        await receiver.page.reload({ waitUntil: 'domcontentloaded' });
        await receiver.page.addScriptTag({ url: `${origin}/js/screen-comparison-fixed.js` });
        await receiver.page.waitForFunction(() => document.getElementById('compare-btn')?.dataset.initialized === 'true');
        events = await receiver.page.evaluate(() => window.__compareTestEvents);
        assert.strictEqual(events.filter(e => e.params.tool_action === 'shared_link_open').length, 0,
            'reloading same shared URL must not double-count shared_link_open');

        // Edit Display 2 to mixed cm (86.36 cm) and switch output unit to cm
        await receiver.page.fill('#size2-input', '86.36');
        await receiver.page.selectOption('#unit2-select', 'cm');
        await receiver.page.waitForTimeout(250);
        const mixedSearch = await receiver.page.evaluate(() => window.location.search);
        assert.ok(mixedSearch.includes('u1=inches') && mixedSearch.includes('s2=86.36') && mixedSearch.includes('u2=cm'),
            `mixed-unit edit must sync URL immediately, got: ${mixedSearch}`);

        events = await receiver.page.evaluate(() => window.__compareTestEvents);
        assert.strictEqual(events.filter(e => e.name === 'comparison_calculated' && e.params.tool_action === 'shared_link_edit').length, 1,
            'receiver editing a shared comparison must emit shared_link_edit once');

        // Reload after receiver edit, then edit again -> must NOT emit a second shared_link_edit for same shared session
        await receiver.page.reload({ waitUntil: 'domcontentloaded' });
        await receiver.page.addScriptTag({ url: `${origin}/js/screen-comparison-fixed.js` });
        await receiver.page.waitForFunction(() => document.getElementById('compare-btn')?.dataset.initialized === 'true');
        await receiver.page.fill('#size1-input', '28');
        await receiver.page.waitForTimeout(220);
        events = await receiver.page.evaluate(() => window.__compareTestEvents);
        assert.strictEqual(events.filter(e => e.params.tool_action === 'shared_link_edit').length, 0,
            'reloading after receiver edit and editing again must not double-count shared_link_edit');
        await receiver.page.fill('#size1-input', '27');
        await receiver.page.waitForTimeout(220);

        // Fresh navigation away and back to same shared URL in same tab MUST count as a new shared_link_open
        await openComparePage(receiver.page, origin, '/devices/compare.html');
        await openComparePage(receiver.page, origin, receiverPath);
        events = await receiver.page.evaluate(() => window.__compareTestEvents);
        assert.strictEqual(events.filter(e => e.params.tool_action === 'shared_link_open').length, 1,
            'leaving and opening same shared link via a fresh navigation must emit shared_link_open again');
        // Restore mixed-unit edit before unit-cm + language-modal checks
        await receiver.page.fill('#size2-input', '86.36');
        await receiver.page.selectOption('#unit2-select', 'cm');
        await receiver.page.waitForTimeout(220);

        // Switch output unit to cm and re-copy
        await receiver.page.click('#unit-cm');
        await receiver.page.waitForTimeout(100);
        await receiver.page.click('#share-url-btn');
        await receiver.page.waitForTimeout(100);
        const copiedUrl2 = await receiver.page.evaluate(() => window.__copiedClipboardText);
        assert.ok(copiedUrl2.includes('u1=inches') && copiedUrl2.includes('s2=86.36') && copiedUrl2.includes('u2=cm') && copiedUrl2.includes('unit=cm'),
            `re-copied mixed URL mismatch: ${copiedUrl2}`);

        // Cross-language switch via language-modal preserves the latest live-edited mixed-unit params
        await receiver.page.addScriptTag({ url: `${origin}/js/language-modal.js`, type: 'module' });
        await receiver.page.waitForFunction(() => typeof window.LanguageModal === 'function');
        const ptTargetUrl = await receiver.page.evaluate(() => new window.LanguageModal().getTargetUrl('pt'));
        assert.ok(
            ptTargetUrl.startsWith('/pt/devices/compare') &&
            ptTargetUrl.includes('u1=inches') &&
            ptTargetUrl.includes('s2=86.36') &&
            ptTargetUrl.includes('u2=cm') &&
            ptTargetUrl.includes('unit=cm'),
            `language switcher must preserve live mixed-unit comparison params, got: ${ptTargetUrl}`
        );

        // Browser back / forward sync across discrete state changes
        await receiver.page.click('[data-compare-preset][data-size1="27"][data-size2="32"]');
        await receiver.page.waitForTimeout(100);
        await receiver.page.click('[data-compare-preset][data-size1="14"][data-size2="16"]');
        await receiver.page.waitForTimeout(100);
        assert.strictEqual(await receiver.page.locator('#size1-input').inputValue(), '14');
        await receiver.page.evaluate(() => window.history.back());
        await receiver.page.waitForFunction(() => document.getElementById('size1-input')?.value === '27', { timeout: 5000 });
        assert.strictEqual(await receiver.page.locator('#size1-input').inputValue(), '27', 'browser back must restore previous preset size1');
        assert.strictEqual(await receiver.page.locator('#size2-input').inputValue(), '32', 'browser back must restore previous preset size2');
        await receiver.page.evaluate(() => window.history.forward());
        await receiver.page.waitForFunction(() => document.getElementById('size1-input')?.value === '14', { timeout: 5000 });
        assert.strictEqual(await receiver.page.locator('#size1-input').inputValue(), '14', 'browser forward must restore next preset size1');
        assert.strictEqual(await receiver.page.locator('#size2-input').inputValue(), '16', 'browser forward must restore next preset size2');
        await receiver.context.close();

        // 3. Cross-language reopen: /ja/ (default cm) respects explicit unit=inches, and legacy URL without unit falls back to ja cm
        const jaExplicit = await createTrackedContext(browser, 'ja', { width: 1280, height: 820 }, 'ok');
        await openComparePage(jaExplicit.page, origin, '/ja/devices/compare.html?a1=16x9&s1=27&u1=inches&a2=custom&cw2=21&ch2=9&s2=86.36&u2=cm&unit=inches&compare=true');
        assert.strictEqual(await jaExplicit.page.locator('#unit-inches').getAttribute('aria-pressed'), 'true', 'ja explicit unit=inches must stay inches');
        assert.strictEqual(await jaExplicit.page.locator('#unit2-select').inputValue(), 'cm', 'ja mixed u2=cm must be preserved');
        assert.match(await jaExplicit.page.locator('#readout-d1-dims').innerText(), /23\.53 × 13\.24″/);
        await jaExplicit.context.close();

        const jaLegacy = await createTrackedContext(browser, 'ja', { width: 1280, height: 820 }, 'ok');
        await openComparePage(jaLegacy.page, origin, '/ja/devices/compare.html?a1=16x9&s1=27&a2=21x9&s2=34&compare=true');
        assert.strictEqual(await jaLegacy.page.locator('#unit-cm').getAttribute('aria-pressed'), 'true', 'ja legacy URL without unit must keep cm default');
        assert.match(await jaLegacy.page.locator('#readout-d1-dims').innerText(), /59\.77 × 33\.62 cm/);
        await jaLegacy.context.close();

        // 3b. Legacy exponential share links (?s1=3e1 and ?s1=.3e2) must both restore cleanly as 30 vs 27
        for (const expUrl of [
            '/devices/compare.html?s1=3e1&s2=27&compare=true',
            '/devices/compare.html?s1=.3e2&s2=27&compare=true'
        ]) {
            const legacyExp = await createTrackedContext(browser, 'en', { width: 1280, height: 820 }, 'ok');
            await openComparePage(legacyExp.page, origin, expUrl);
            assert.strictEqual(await legacyExp.page.locator('#size1-input').inputValue(), '30', `legacy ${expUrl} must normalize to 30`);
            assert.strictEqual(await legacyExp.page.locator('#compare-url-status').isVisible(), false, `legacy ${expUrl} must not trigger invalid notice`);
            await legacyExp.context.close();
        }

        // 3c. Preset as first receiver edit (pushState) -> back -> reload -> edit again must NOT emit duplicate shared_link_edit (both with and without sessionStorage)
        for (const disableStorage of [false, true]) {
            const presetBack = await createTrackedContext(browser, 'en', { width: 1280, height: 820 }, 'ok');
            if (disableStorage) {
                await presetBack.context.addInitScript(() => {
                    Object.defineProperty(window, 'sessionStorage', {
                        configurable: true,
                        get() { throw new Error('Storage disabled'); }
                    });
                });
            }
            await openComparePage(presetBack.page, origin, receiverPath);
            await presetBack.page.click('[data-compare-preset][data-size1="27"][data-size2="32"]');
            await presetBack.page.waitForTimeout(100);
            let presetEvents = await presetBack.page.evaluate(() => window.__compareTestEvents);
            assert.strictEqual(presetEvents.filter(e => e.params.tool_action === 'shared_link_edit').length, 1,
                `preset first edit must emit shared_link_edit once (disableStorage=${disableStorage})`);
            await presetBack.page.evaluate(() => window.history.back());
            await presetBack.page.waitForFunction(() => document.getElementById('size2-input')?.value === '34', { timeout: 5000 });
            await presetBack.page.reload({ waitUntil: 'domcontentloaded' });
            await presetBack.page.addScriptTag({ url: `${origin}/js/screen-comparison-fixed.js` });
            await presetBack.page.waitForFunction(() => document.getElementById('compare-btn')?.dataset.initialized === 'true');
            await presetBack.page.fill('#size1-input', '28');
            await presetBack.page.waitForTimeout(200);
            presetEvents = await presetBack.page.evaluate(() => window.__compareTestEvents);
            assert.strictEqual(presetEvents.filter(e => e.params.tool_action === 'shared_link_edit').length, 0,
                `preset edit -> back -> reload -> edit must not double-count shared_link_edit (disableStorage=${disableStorage})`);
            await presetBack.context.close();
        }

        // 4. Invalid / missing-side / zero / negative / bogus / non-HTML-standard numeric params gracefully recover with notice
        const invalidCases = [
            '/devices/compare.html?a1=custom&cw1=0&ch1=9&s1=27&u1=inches&a2=16x9&s2=-5&u2=inches&unit=inches&compare=true',
            '/devices/compare.html?a1=bogus&s1=27&a2=16x9&s2=34&compare=true',
            '/devices/compare.html?a1=custom&cw1=21&s1=27&a2=16x9&s2=34&compare=true',
            '/devices/compare.html?s1=27.&s2=34&compare=true',
            '/devices/compare.html?s1=%2B27&s2=34&compare=true',
            '/devices/compare.html?s1=+27&s2=34&compare=true',
            '/devices/compare.html?s1=0x1b&s2=34&compare=true',
            '/devices/compare.html?a1=custom&cw1=0x10&ch1=9&s1=27&s2=34&compare=true'
        ];
        for (const badPath of invalidCases) {
            const bad = await createTrackedContext(browser, 'en', { width: 1280, height: 820 }, 'ok');
            await openComparePage(bad.page, origin, badPath);
            const state = await bad.page.evaluate(() => ({
                resultsVisible: document.getElementById('comparison-results').classList.contains('visible'),
                shareVisible: document.getElementById('share-options').style.display !== 'none',
                hasCanvas: !!document.querySelector('#comparison-visual canvas'),
                noticeVisible: !document.getElementById('compare-url-status').hidden,
                s1: document.getElementById('size1-input').value,
                s2: document.getElementById('size2-input').value,
                sharedEvents: window.__compareTestEvents.filter(e => e.params.tool_action === 'shared_link_open').length
            }));
            assert.deepStrictEqual(state, {
                resultsVisible: true,
                shareVisible: true,
                hasCanvas: true,
                noticeVisible: true,
                s1: '24',
                s2: '27',
                sharedEvents: 0
            }, `invalid URL recovery failed for ${badPath}`);
            await bad.context.close();
        }

        // 5. Clipboard permission denied fallback shows manual copy box and does NOT emit false copy success
        const noClip = await createTrackedContext(browser, 'en', { width: 390, height: 844 }, 'deny');
        await openComparePage(noClip.page, origin, receiverPath);
        await noClip.page.click('#compare-quick-copy-btn');
        await noClip.page.waitForTimeout(150);
        const manualBoxVisible = await noClip.page.locator('#compare-manual-copy-box').isVisible();
        const manualInputVal = await noClip.page.locator('#compare-manual-copy-input').inputValue();
        const manualAriaLabelledBy = await noClip.page.locator('#compare-manual-copy-input').getAttribute('aria-labelledby');
        const manualOverflow390 = await noClip.page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        assert.strictEqual(manualBoxVisible, true, 'manual copy fallback must appear when clipboard is blocked');
        assert.strictEqual(manualAriaLabelledBy, 'compare-manual-copy-hint', 'manual copy input must have accessible name via aria-labelledby');
        assert.ok(manualOverflow390 <= 1, `390px with manual copy box open must not overflow (overflow=${manualOverflow390})`);
        assert.ok(manualInputVal.includes('a2=custom&cw2=21&ch2=9&s2=34'), `manual input must hold current share URL, got: ${manualInputVal}`);
        const noClipEvents = await noClip.page.evaluate(() => window.__compareTestEvents);
        assert.strictEqual(noClipEvents.filter(e => e.name === 'copy_result').length, 0, 'blocked clipboard must not log copy_result');
        if (shotDir) {
            await noClip.page.locator('#compare-quick-actions').scrollIntoViewIfNeeded();
            await noClip.page.screenshot({ path: path.join(shotDir, 'compare-manual-copy-390.png') });
        }
        // Clearing input (invalid state) must immediately hide manual copy box so stale URL cannot be copied
        await noClip.page.fill('#size2-input', '');
        await noClip.page.waitForTimeout(80);
        assert.strictEqual(await noClip.page.locator('#compare-manual-copy-box').isVisible(), false, 'manual copy fallback must hide even when input is cleared');
        await noClip.context.close();

        // 5b. Late async clipboard rejection after user edits must NOT resurrect stale manual copy box
        const lateDeny = await createTrackedContext(browser, 'en', { width: 320, height: 844 }, 'pending-deny');
        await openComparePage(lateDeny.page, origin, receiverPath);
        await lateDeny.page.click('#compare-quick-copy-btn');
        await lateDeny.page.fill('#size2-input', '32');
        await lateDeny.page.waitForTimeout(200);
        await lateDeny.page.evaluate(() => {
            window.__pendingClipboardRejectors.forEach(fn => fn());
        });
        await lateDeny.page.waitForTimeout(100);
        assert.strictEqual(await lateDeny.page.locator('#compare-manual-copy-box').isVisible(), false, 'stale async clipboard rejection must not reopen fallback box');
        await lateDeny.context.close();

        // 5c. Async consent resolution: shared_link_open & shared_link_edit survive reload before consent resolves, then flush once
        const asyncConsent = await createTrackedContext(browser, 'en', { width: 1280, height: 820 }, 'ok', false);
        await openComparePage(asyncConsent.page, origin, receiverPath);
        await asyncConsent.page.fill('#size2-input', '32');
        await asyncConsent.page.waitForTimeout(220);
        let asyncEvents = await asyncConsent.page.evaluate(() => window.__compareTestEvents);
        assert.strictEqual(asyncEvents.filter(e => e.params.tool_action === 'shared_link_open').length, 0,
            'shared_link_open must not fire before consent allows analytics');
        assert.strictEqual(asyncEvents.filter(e => e.params.tool_action === 'shared_link_edit').length, 0,
            'shared_link_edit must not fire before consent allows analytics');
        // Reload while consent is still unresolved, then grant consent -> both pending events must flush exactly once
        await asyncConsent.page.reload({ waitUntil: 'domcontentloaded' });
        await asyncConsent.page.addScriptTag({ url: `${origin}/js/screen-comparison-fixed.js` });
        await asyncConsent.page.waitForFunction(() => document.getElementById('compare-btn')?.dataset.initialized === 'true');
        await asyncConsent.page.evaluate(() => {
            window.__consentAllowed = true;
            window.dispatchEvent(new CustomEvent('screenSizeConsentReady', { detail: { analytics: true } }));
            window.dispatchEvent(new CustomEvent('screenSizeConsentChanged', { detail: { analytics: true } }));
        });
        await asyncConsent.page.waitForTimeout(80);
        asyncEvents = await asyncConsent.page.evaluate(() => window.__compareTestEvents);
        assert.strictEqual(asyncEvents.filter(e => e.params.tool_action === 'shared_link_open').length, 1,
            'shared_link_open must survive pre-consent reload and flush once on consent');
        assert.strictEqual(asyncEvents.filter(e => e.params.tool_action === 'shared_link_edit').length, 1,
            'shared_link_edit must survive pre-consent reload and flush once on consent');
        await asyncConsent.context.close();

        // 6. Narrow mobile 390px and 320px receiver layout (PT & EN) zero overflow + quick edit focus
        for (const [lang, width, pagePath] of [
            ['en', 390, `/devices/compare.html?a1=16x9&s1=27&u1=inches&a2=custom&cw2=21&ch2=9&s2=86.36&u2=cm&unit=inches&compare=true`],
            ['pt', 390, `/pt/devices/compare.html?a1=16x9&s1=27&u1=inches&a2=custom&cw2=21&ch2=9&s2=86.36&u2=cm&unit=inches&compare=true`],
            ['en', 320, `/devices/compare.html?a1=16x9&s1=27&u1=inches&a2=custom&cw2=21&ch2=9&s2=86.36&u2=cm&unit=inches&compare=true`]
        ]) {
            const mob = await createTrackedContext(browser, lang, { width, height: 844 }, 'ok');
            await openComparePage(mob.page, origin, pagePath);
            const overflow = await mob.page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
            assert.ok(overflow <= 1, `${lang} ${width}px must not overflow horizontally (overflow=${overflow})`);
            assert.strictEqual(await mob.page.locator('#compare-quick-copy-btn').isVisible(), true, `${lang} ${width}px quick copy visible`);
            assert.strictEqual(await mob.page.locator('#compare-quick-edit-btn').isVisible(), true, `${lang} ${width}px quick edit visible`);
            if (shotDir && width === 390) {
                await mob.page.locator('#comparison-title').scrollIntoViewIfNeeded();
                await mob.page.screenshot({ path: path.join(shotDir, `compare-shared-${lang}-390.png`) });
            }
            await mob.page.click('#compare-quick-edit-btn');
            const activeId = await mob.page.evaluate(() => document.activeElement && document.activeElement.id);
            assert.strictEqual(activeId, 'size2-input', `${lang} ${width}px quick edit must focus #size2-input`);
            await mob.context.close();
        }

        assert.strictEqual(consoleErrors.length, 0, `Unexpected page errors: ${consoleErrors.join('; ')}`);
    } finally {
        await browser.close();
        if (typeof server.closeAllConnections === 'function') server.closeAllConnections();
        await new Promise(resolve => server.close(resolve));
    }

    console.log('[compare-share-roundtrip] All sender/receiver roundtrip, mixed-unit, cross-locale, history, invalid-param, clipboard-fallback, and mobile checks passed.');
}

run().catch(error => {
    console.error(error && error.stack ? error.stack : error);
    process.exit(1);
});
