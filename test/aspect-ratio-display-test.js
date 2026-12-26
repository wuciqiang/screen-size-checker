#!/usr/bin/env node
// Unit test for formatAspectRatioDisplay (js/utils.js) and its classic-script copy in js/core-optimized.js.
// Run: node test/aspect-ratio-display-test.js  (or npm run test:aspect-display)

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const read = relativePath => fs.readFileSync(path.join(root, relativePath), 'utf8');

// utils.js is an ES module without a package "type"; evaluate it with exports stripped.
function loadUtils() {
    const source = read('js/utils.js').replace(/^export\s+/gm, '');
    const context = {};
    vm.runInNewContext(`${source}\nthis.calculateAspectRatio = calculateAspectRatio; this.formatAspectRatioDisplay = formatAspectRatioDisplay;`, context);
    return context;
}

// core-optimized.js carries a classic copy: extract calculateAspectRatio + the display helper.
function loadCoreCopy() {
    const source = read('js/core-optimized.js');
    const start = source.indexOf('function calculateAspectRatio');
    const end = source.indexOf('// ====== ', source.indexOf('function formatAspectRatioDisplay'));
    assert.ok(start !== -1 && end !== -1, 'core-optimized.js copy not found');
    const context = {};
    vm.runInNewContext(`${source.slice(start, end)}\nthis.formatAspectRatioDisplay = formatAspectRatioDisplay;`, context);
    return context;
}

const utils = loadUtils();
const core = loadCoreCopy();

const cases = [
    [1366, 900, '\u2248 3:2 (683:450)'],
    [1920, 1080, '16:9'],
    [2560, 1080, '21:9'],
    [1440, 900, '16:10'],
    [390, 844, '\u2248 9:19.5 (195:422)'],
    [1366, 768, '\u2248 16:9 (683:384)'],
    [1280, 1024, '5:4'],
    [1, 1, '1:1'],
    [0, 0, '--'],
    [0, 1440, '--'],
    [2560, 0, '--']
];

for (const [w, h, expected] of cases) {
    assert.strictEqual(utils.formatAspectRatioDisplay(w, h), expected, `utils ${w}x${h}`);
    assert.strictEqual(core.formatAspectRatioDisplay(w, h), expected, `core-optimized copy ${w}x${h}`);
}

// Not close to any common ratio and reduced terms > 50 -> decimal form
assert.strictEqual(utils.formatAspectRatioDisplay(1451, 1000), '1.45:1');
// Not close to any common ratio, small reduced terms -> unchanged
assert.strictEqual(utils.formatAspectRatioDisplay(7, 5), '7:5');

// calculateAspectRatio itself must be unchanged for existing callers
assert.strictEqual(utils.calculateAspectRatio(1366, 900), '683:450');
assert.strictEqual(utils.calculateAspectRatio(1440, 900), '16:10');

// resolution-test.js must use the shared helper rather than its own gcd
const resolutionTest = read('js/resolution-test.js');
assert.ok(resolutionTest.includes("import { formatAspectRatioDisplay } from './utils.js'"), 'resolution-test imports helper');
assert.ok(!/function gcd/.test(resolutionTest), 'resolution-test has no private gcd');

// Screen aspect ratio must be derived from screen resolution (not browser viewport) across all display paths
const headHtml = read('components/head.html');
assert.ok(
    headHtml.includes('window.formatAspectRatioDisplay(screen.width, screen.height)'),
    'components/head.html inline script must pass screen.width/screen.height to formatAspectRatioDisplay'
);
assert.ok(
    !headHtml.includes('window.formatAspectRatioDisplay(window.innerWidth, window.innerHeight)'),
    'components/head.html inline script must not use window.innerWidth/innerHeight for screen aspect ratio'
);

const coreSource = read('js/core-optimized.js');
assert.ok(
    coreSource.includes('info.aspectRatio = formatAspectRatioDisplay(info.screenWidth, info.screenHeight);'),
    'core-optimized.js collectDeviceInfo must use screenWidth/screenHeight'
);
assert.ok(
    coreSource.includes("['Screen Aspect Ratio', formatAspectRatioDisplay(screen.width, screen.height)]"),
    'core-optimized.js Display Pass PNG must label Screen Aspect Ratio and use screen.width/screen.height'
);
assert.ok(
    coreSource.includes("updateElementText('aspect-ratio', formatAspectRatioDisplay(screenWidth, screenHeight));"),
    'core-optimized.js resize handler must use screenWidth/screenHeight'
);

const detectorSource = read('js/device-detector.js');
assert.ok(
    detectorSource.includes('info.aspectRatio = formatAspectRatioDisplay(info.screenWidth, info.screenHeight);'),
    'device-detector.js collectDeviceInfoOptimized must use screenWidth/screenHeight'
);
assert.ok(
    detectorSource.includes('deviceInfoCache.aspectRatio = formatAspectRatioDisplay(deviceInfoCache.screenWidth, deviceInfoCache.screenHeight);'),
    'device-detector.js performViewportUpdate must use screenWidth/screenHeight'
);

// Runtime regression: non-fullscreen window (1819x1202) on 2560x1440 monitor must report 16:9
const collectStart = coreSource.indexOf('function collectDeviceInfo()');
const collectEnd = coreSource.indexOf('function detectOperatingSystem()', collectStart);
assert.ok(collectStart !== -1 && collectEnd !== -1, 'collectDeviceInfo block not found');
const calcStart = coreSource.indexOf('function calculateAspectRatio');
const calcEnd = coreSource.indexOf('// ====== ', coreSource.indexOf('function formatAspectRatioDisplay'));
const runtimeCtx = {
    window: { screen: { width: 2560, height: 1440, colorDepth: 24 }, innerWidth: 1819, innerHeight: 1202, devicePixelRatio: 1 },
    navigator: { userAgent: 'Mozilla/5.0', cookieEnabled: true, maxTouchPoints: 0 },
    detectOperatingSystem: () => 'Windows 11',
    detectBrowser: () => 'Chrome'
};
vm.runInNewContext(
    `${coreSource.slice(calcStart, calcEnd)}\n${coreSource.slice(collectStart, collectEnd)}\nthis.result = collectDeviceInfo();`,
    runtimeCtx
);
assert.strictEqual(runtimeCtx.result.aspectRatio, '16:9', '2560x1440 screen with 1819x1202 viewport must report 16:9');
assert.strictEqual(runtimeCtx.result.viewportWidth, 1819);
assert.strictEqual(runtimeCtx.result.viewportHeight, 1202);

// Localized best-gaming-resolution hubs must not leak English FAQ heading
for (const [lang, expectedHeading] of [
    ['de', '## Häufig gestellte Fragen'],
    ['es', '## Preguntas Frecuentes'],
    ['fr', '## Questions Fréquentes'],
    ['pt', '## Perguntas Frequentes'],
    ['zh', '## 常见问题']
]) {
    const md = read(`hub-content/best-gaming-resolution.${lang}.md`);
    assert.ok(!md.includes('## Frequently Asked Questions'), `${lang} hub markdown must not leak English FAQ heading`);
    assert.ok(md.includes(expectedHeading), `${lang} hub markdown must include localized FAQ heading`);
}

console.log(`aspect-ratio-display-test: passed (${cases.length} table cases x 2 implementations + screen-ratio & localized FAQ assertions)`);
