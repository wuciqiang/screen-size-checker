const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const runtimeSource = fs.readFileSync(path.join(ROOT, 'js', 'consent-runtime.js'), 'utf8');

function createBrowser({ host = 'screensizechecker.com', search = '', webdriver = false, blockFlag = false, trace = 'loc=US\n', gpc = false, saved = null, cachedRegion = null, fetchError = false, tcfapi = null } = {}) {
    const scripts = [];
    const listeners = {};
    const initialEntries = [];
    if (saved) initialEntries.push(['screenSizeConsent', JSON.stringify(saved)]);
    if (blockFlag) initialEntries.push(['ssc_block_ads', '1']);
    const storage = new Map(initialEntries);
    const session = new Map(cachedRegion !== null ? [['screenSizeRegion', cachedRegion]] : []);
    let fetchCalls = 0;
    const document = {
        head: { appendChild(node) { scripts.push(node); } },
        body: { appendChild() {} },
        addEventListener(name, fn) { (listeners[name] ||= []).push(fn); },
        createElement() {
            return {
                setAttribute() {},
                addEventListener() {},
                remove() {}
            };
        },
        getElementById() { return null; },
        querySelector() { return null; }
    };
    const window = {
        location: { hostname: host, search },
        navigator: { globalPrivacyControl: gpc, webdriver },
        document,
        dataLayer: [],
        localStorage: {
            getItem(key) { return storage.get(key) || null; },
            setItem(key, value) { storage.set(key, value); }
        },
        sessionStorage: {
            getItem(key) { return session.has(key) ? session.get(key) : null; },
            setItem(key, value) { session.set(key, String(value)); }
        },
        setTimeout,
        clearTimeout,
        AbortController,
        CustomEvent: class CustomEvent { constructor(type, init) { this.type = type; this.detail = init.detail; } },
        fetch() {
            fetchCalls += 1;
            return fetchError
                ? Promise.reject(new Error('timeout'))
                : Promise.resolve({ ok: true, text: () => Promise.resolve(trace) });
        }
    };
    if (tcfapi) {
        window.__tcfapi = tcfapi;
    }
    window.window = window;
    vm.runInNewContext(runtimeSource, { window, document, Promise, Boolean, String, JSON, Array, Error, AbortController, setTimeout, clearTimeout });
    return { window, scripts, getFetchCalls: () => fetchCalls, session };
}

async function settle() {
    await new Promise(resolve => setTimeout(resolve, 20));
}

function scriptSources(scripts) {
    return scripts.map(script => script.src).filter(Boolean);
}

async function testUsDefault() {
    const { window, scripts } = createBrowser();
    await settle();
    const consentUpdates = window.dataLayer.filter(args => args[0] === 'consent' && args[1] === 'update');
    assert.deepStrictEqual(JSON.parse(JSON.stringify(consentUpdates[0][2])), {
        ad_storage: 'granted',
        analytics_storage: 'granted',
        ad_user_data: 'granted',
        ad_personalization: 'granted'
    });
    assert.ok(scriptSources(scripts).some(src => src.includes('googletagmanager')));
    assert.ok(scriptSources(scripts).some(src => src.includes('clarity.ms')));
    assert.ok(scriptSources(scripts).some(src => src.includes('googlesyndication')));
}

async function testGpc() {
    const { window, scripts } = createBrowser({ gpc: true });
    await settle();
    assert.deepStrictEqual(JSON.parse(JSON.stringify(window.dataLayer[0][2])), {
        ad_storage: 'denied',
        analytics_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied'
    });
    assert.strictEqual(scripts.length, 0);
    const length = window.dataLayer.length;
    window.gtag('event', 'blocked_event');
    assert.strictEqual(window.dataLayer.length, length);
}

async function testNonGatedDefault() {
    const { window, scripts } = createBrowser({ trace: 'loc=CA\n' });
    await settle();
    const consentUpdates = window.dataLayer.filter(args => args[0] === 'consent' && args[1] === 'update');
    assert.deepStrictEqual(JSON.parse(JSON.stringify(consentUpdates[0][2])), {
        ad_storage: 'granted',
        analytics_storage: 'granted',
        ad_user_data: 'granted',
        ad_personalization: 'granted'
    });
    assert.ok(scriptSources(scripts).some(src => src.includes('googletagmanager')));
    assert.ok(scriptSources(scripts).some(src => src.includes('clarity.ms')));
    assert.ok(scriptSources(scripts).some(src => src.includes('googlesyndication')));
}

async function testRestrictedAndTimeout() {
    for (const options of [{ trace: 'loc=DE\n' }, { fetchError: true }]) {
        const { window, scripts } = createBrowser(options);
        await settle();
        assert.strictEqual(window.ScreenSizeConsent.canUseAnalytics(), false);
        assert.ok(scriptSources(scripts).some(src => src.includes('googletagmanager')));
        assert.ok(scriptSources(scripts).some(src => src.includes('googlesyndication')));
        assert.ok(!scriptSources(scripts).some(src => src.includes('clarity.ms')));
    }
}

async function testGoogleRevocationApi() {
    const restricted = createBrowser({ trace: 'loc=DE\n' });
    await settle();
    let directCalls = 0;
    restricted.window.googlefc = { showRevocationMessage: () => { directCalls += 1; } };
    assert.strictEqual(restricted.window.ScreenSizeConsent.openPrivacyChoices(), true);
    assert.strictEqual(directCalls, 1);

    const queued = createBrowser({ trace: 'loc=DE\n' });
    await settle();
    const callbackQueue = [];
    queued.window.googlefc = { callbackQueue };
    assert.strictEqual(queued.window.ScreenSizeConsent.openPrivacyChoices(), true);
    assert.strictEqual(callbackQueue.length, 1);
    assert.ok(typeof callbackQueue[0].CONSENT_API_READY === 'function');
    let queuedCalls = 0;
    queued.window.googlefc.showRevocationMessage = () => { queuedCalls += 1; };
    callbackQueue[0].CONSENT_API_READY();
    assert.strictEqual(queuedCalls, 1);
    assert.strictEqual(queued.window.localStorage.getItem('screenSizeConsent'), null);
}

function testDeniedAnalyticsHelper() {
    const source = fs.readFileSync(path.join(ROOT, 'js', 'analytics.js'), 'utf8');
    const calls = [];
    const document = { documentElement: { lang: 'en' }, addEventListener() {}, querySelectorAll() { return []; } };
    const window = {
        location: { pathname: '/' },
        document,
        ScreenSizeConsent: { canUseAnalytics: () => false },
        gtag(...args) { calls.push(args); },
        IntersectionObserver: undefined
    };
    vm.runInNewContext(source, { window, document, Object, String, Number, Date, RegExp, Array });
    assert.strictEqual(window.ScreenSizeAnalytics.track('test_event'), false);
    assert.strictEqual(calls.length, 0);
}

function testStaticContracts() {
    const head = fs.readFileSync(path.join(ROOT, 'components', 'head.html'), 'utf8');
    const privacy = fs.readFileSync(path.join(ROOT, 'privacy-policy.html'), 'utf8');
    const terms = fs.readFileSync(path.join(ROOT, 'terms-of-service.html'), 'utf8');
    assert.ok(head.indexOf('consent-runtime.js') < head.indexOf('SEO Meta Tags'));
    assert.strictEqual((head.match(/googletagmanager\.com\/gtag/g) || []).length, 0);
    assert.strictEqual((head.match(/adsbygoogle\.js/g) || []).length, 0);
    assert.ok(privacy.includes('consent-runtime.js'));
    assert.ok(terms.includes('consent-runtime.js'));
    assert.ok(privacy.includes('August 21, 2026'));
    assert.ok(privacy.includes('Google AdSense'));
    assert.ok(privacy.includes('Privacy &amp; Messaging'));
    assert.strictEqual((head + privacy + terms).match(/data-ad-slot/g), null);

    const internalLinks = fs.readFileSync(path.join(ROOT, 'js', 'internal-links.js'), 'utf8');
    assert.ok(internalLinks.includes("window.gtag && window.ScreenSizeConsent && window.ScreenSizeConsent.canUseAnalytics()"));
}

async function testCmpTcfGrantAndRevocation() {
    let registeredCallback = null;
    const { window, scripts } = createBrowser({
        trace: 'loc=DE\n',
        tcfapi(command, version, cb) {
            if (command === 'addEventListener' && version === 2) {
                registeredCallback = cb;
            }
        }
    });
    await settle();
    assert.strictEqual(typeof registeredCallback, 'function', 'CMP region must register __tcfapi listener');
    assert.strictEqual(window.ScreenSizeConsent.canUseAnalytics(), false);
    assert.strictEqual(window.ScreenSizeConsent.canUseAdvertising(), false);

    // Grant via TCF v2
    registeredCallback({
        eventStatus: 'tcloaded',
        gdprApplies: true,
        purpose: { consents: { 1: true, 8: true } }
    }, true);
    assert.strictEqual(window.ScreenSizeConsent.canUseAnalytics(), true);
    assert.strictEqual(window.ScreenSizeConsent.canUseAdvertising(), true);
    assert.ok(scriptSources(scripts).some(src => src.includes('clarity.ms')));

    const lenBeforeEvent = window.dataLayer.length;
    window.gtag('event', 'cmp_granted_event', { test: 1 });
    assert.strictEqual(window.dataLayer.length, lenBeforeEvent + 1, 'custom gtag event should pass after CMP grant');

    // Revoke via TCF v2
    registeredCallback({
        eventStatus: 'useractioncomplete',
        gdprApplies: true,
        purpose: { consents: { 1: false, 8: false } }
    }, true);
    assert.strictEqual(window.ScreenSizeConsent.canUseAnalytics(), false);
    assert.strictEqual(window.ScreenSizeConsent.canUseAdvertising(), false);

    const lenAfterRevoke = window.dataLayer.length;
    window.gtag('event', 'cmp_revoked_event', { test: 2 });
    assert.strictEqual(window.dataLayer.length, lenAfterRevoke, 'custom gtag event must be blocked after CMP revocation');

    const clarityCalls = Array.from(window.clarity.q || []);
    const lastClarityCall = clarityCalls[clarityCalls.length - 1];
    assert.strictEqual(lastClarityCall[0], 'consentv2');
    assert.deepStrictEqual(JSON.parse(JSON.stringify(lastClarityCall[1])), {
        ad_Storage: 'denied',
        analytics_Storage: 'denied'
    });
}

async function testCmpTcfGranularPurposes() {
    for (const consents of [
        { 1: true },
        { 1: true, 2: true, 3: false, 4: false, 7: false, 8: false }
    ]) {
        let registeredCallback = null;
        const { window, scripts } = createBrowser({
            trace: 'loc=DE\n',
            tcfapi(command, version, cb) {
                if (command === 'addEventListener' && version === 2) {
                    registeredCallback = cb;
                }
            }
        });
        await settle();
        registeredCallback({
            eventStatus: 'tcloaded',
            gdprApplies: true,
            purpose: { consents }
        }, true);
        assert.strictEqual(window.ScreenSizeConsent.canUseAnalytics(), false, 'sparse/partial P1-only must keep analytics denied');
        assert.strictEqual(window.ScreenSizeConsent.canUseAdvertising(), true, 'P1 grants basic ad_storage');
        assert.ok(!scriptSources(scripts).some(src => src.includes('clarity.ms')), 'Clarity must NOT load when analytics is denied');
        const consentUpdates = window.dataLayer.filter(args => args[0] === 'consent' && args[1] === 'update');
        const latest = JSON.parse(JSON.stringify(consentUpdates[consentUpdates.length - 1][2]));
        assert.deepStrictEqual(latest, {
            ad_storage: 'granted',
            analytics_storage: 'denied',
            ad_user_data: 'denied',
            ad_personalization: 'denied'
        });
    }

    for (const consents of [
        { 1: true, 3: true, 4: true, 7: true, 8: true },
        { 1: true, 2: true, 3: true, 4: true, 7: true, 9: true, 10: true }
    ]) {
        let registeredCallback = null;
        const { window, scripts } = createBrowser({
            trace: 'loc=DE\n',
            tcfapi(command, version, cb) {
                if (command === 'addEventListener' && version === 2) {
                    registeredCallback = cb;
                }
            }
        });
        await settle();
        registeredCallback({
            eventStatus: 'useractioncomplete',
            gdprApplies: true,
            purpose: { consents }
        }, true);
        assert.strictEqual(window.ScreenSizeConsent.canUseAnalytics(), true);
        assert.strictEqual(window.ScreenSizeConsent.canUseAdvertising(), true);
        assert.ok(scriptSources(scripts).some(src => src.includes('clarity.ms')));
        const consentUpdates = window.dataLayer.filter(args => args[0] === 'consent' && args[1] === 'update');
        const latest = JSON.parse(JSON.stringify(consentUpdates[consentUpdates.length - 1][2]));
        assert.deepStrictEqual(latest, {
            ad_storage: 'granted',
            analytics_storage: 'granted',
            ad_user_data: 'granted',
            ad_personalization: 'granted'
        });
    }
}

async function testRegionSessionStorageCache() {
    const cached = createBrowser({ cachedRegion: 'US' });
    await settle();
    assert.strictEqual(cached.getFetchCalls(), 0, 'valid sessionStorage region must skip fetch');
    assert.strictEqual(cached.window.ScreenSizeConsent.getState().region, 'US');
    assert.strictEqual(cached.window.ScreenSizeConsent.canUseAnalytics(), true);

    const errored = createBrowser({ fetchError: true });
    await settle();
    assert.strictEqual(errored.getFetchCalls(), 1);
    assert.strictEqual(errored.session.has('screenSizeRegion'), false, 'fetchError must NOT cache region in sessionStorage');

    const unknownXx = createBrowser({ trace: 'loc=XX\n' });
    await settle();
    assert.strictEqual(unknownXx.window.ScreenSizeConsent.getState().region, null, 'loc=XX must resolve to null (restricted)');
    assert.strictEqual(unknownXx.window.ScreenSizeConsent.canUseAnalytics(), false);
    assert.strictEqual(unknownXx.session.has('screenSizeRegion'), false, 'loc=XX must NOT be cached in sessionStorage');
}

async function testDevAndAutomationAdShield() {
    for (const devHost of ['localhost', '127.0.0.1', 'preview.screensizechecker.pages.dev']) {
        const { window, scripts } = createBrowser({ host: devHost });
        await settle();
        assert.strictEqual(scriptSources(scripts).some(src => src.includes('googlesyndication')), false, `AdSense must never load on ${devHost}`);
        assert.strictEqual(window.ScreenSizeConsent.canUseAdvertising(), false);
        assert.strictEqual(window.ScreenSizeConsent.isAdsenseShielded(), true);
    }

    const automated = createBrowser({ host: 'screensizechecker.com', webdriver: true });
    await settle();
    assert.strictEqual(scriptSources(automated.scripts).some(src => src.includes('googlesyndication')), false, 'AdSense must never load under navigator.webdriver');
    assert.strictEqual(automated.window.ScreenSizeConsent.canUseAdvertising(), false);

    const queryOptOut = createBrowser({ host: 'screensizechecker.com', search: '?noads=1' });
    await settle();
    assert.strictEqual(scriptSources(queryOptOut.scripts).some(src => src.includes('googlesyndication')), false, 'AdSense must never load with ?noads=1');
    assert.strictEqual(queryOptOut.window.ScreenSizeConsent.canUseAdvertising(), false);

    const localOptOut = createBrowser({ host: 'screensizechecker.com', blockFlag: true });
    await settle();
    assert.strictEqual(scriptSources(localOptOut.scripts).some(src => src.includes('googlesyndication')), false, 'AdSense must never load with ssc_block_ads=1');
    assert.strictEqual(localOptOut.window.ScreenSizeConsent.canUseAdvertising(), false);
}

(async () => {
    await testUsDefault();
    await testNonGatedDefault();
    await testGpc();
    await testRestrictedAndTimeout();
    await testGoogleRevocationApi();
    await testCmpTcfGrantAndRevocation();
    await testCmpTcfGranularPurposes();
    await testRegionSessionStorageCache();
    await testDevAndAutomationAdShield();
    testDeniedAnalyticsHelper();
    testStaticContracts();
    console.log('Consent runtime, tag ordering, GPC, restricted defaults, CMP TCF, region cache, analytics gating, and policy contracts passed.');
    process.exit(0);
})().catch(error => {
    console.error(error);
    process.exit(1);
});
