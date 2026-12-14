const assert = require('assert');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const read = relative => fs.readFileSync(path.join(ROOT, relative), 'utf8');
const products = JSON.parse(read('data/affiliate-products.json'));
const manualAds = JSON.parse(read('data/manual-ad-slots.json'));
const analyticsSource = read('js/analytics.js');
const manualAdConfig = require('../build/manual-ad-config');
const ComponentBuilder = require('../build/component-builder');
const affiliateSource = read('components/affiliate-product-recommendations.html');

function collectFiles(dir, extensions) {
    const results = [];
    if (!fs.existsSync(dir)) return results;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            results.push(...collectFiles(fullPath, extensions));
        } else if (extensions.some(ext => entry.name.endsWith(ext))) {
            results.push(fullPath);
        }
    }
    return results;
}

assert.strictEqual(products.marketplace, 'amazon.com');
assert.strictEqual(products.affiliateTag, 'screensizechecker-20');
assert.match(products.affiliateTag, /^[a-z0-9-]+$/);
assert.deepStrictEqual(products.contexts.compare, products.contexts['best-monitor-size-fps']);
assert.strictEqual(products.contexts.compare.length, 3);

for (const product of Object.values(products.products)) {
    assert.strictEqual(product.enabled, false, `${product.id} must stay disabled while Amazon Associates is retired`);
    assert.match(product.asin, /^B[A-Z0-9]{9}$/);
    assert.strictEqual(new URL(product.affiliateUrl).searchParams.get('tag'), products.affiliateTag);
    assert.ok(product.model && product.specs.length && product.bestFor && product.reason && product.limitation);
    assert.strictEqual(product.image, null, `${product.id} must remain text-only until image rights are verified`);
}

const compareSource = read('components/compare-content.html');
const fpsSource = read('hub-content/best-monitor-size-fps.md');
assert.ok(!compareSource.includes('data-affiliate-product-component='), 'compare-content.html must not embed Amazon affiliate module');
assert.ok(!fpsSource.includes('data-affiliate-product-component='), 'best-monitor-size-fps.md must not embed Amazon affiliate module');
assert.ok(compareSource.includes('data-manual-ad-position="compare_results_after"'));
assert.ok(fpsSource.includes('data-manual-ad-position="best_monitor_size_fps_after_guidance"'));
assert.ok(affiliateSource.includes('tag={{affiliate_tag}}'));
assert.strictEqual((affiliateSource.match(/data-affiliate-marketplace="amazon\.com"/g) || []).length, 2);

// Guard all source directories against re-introducing affiliate component mounts or direct includes.
for (const dir of ['components', 'hub-content', 'blog-content']) {
    for (const filePath of collectFiles(path.join(ROOT, dir), ['.html', '.md'])) {
        const rel = path.relative(ROOT, filePath).replace(/\\/g, '/');
        if (rel === 'components/affiliate-product-recommendations.html') continue;
        const src = fs.readFileSync(filePath, 'utf8');
        assert.ok(!src.includes('data-affiliate-product-component='), `${rel} must not embed data-affiliate-product-component`);
        assert.ok(!src.includes('affiliate-product-recommendations'), `${rel} must not reference affiliate-product-recommendations`);
    }
}

// Guard ComponentBuilder against direct or variable-based rendering of retired affiliate component.
const builder = new ComponentBuilder();
builder.loadComponents();
for (const template of [
    '<div data-affiliate-product-component="compare"></div>',
    '{{component:affiliate-product-recommendations}}',
    '{{component:{{slot}}}}',
    '{{component:affiliate-{{suffix}}}}'
]) {
    const rendered = builder.processAllComponents(template, {
        slot: 'affiliate-product-recommendations',
        suffix: 'product-recommendations',
        affiliate_tag: products.affiliateTag
    });
    assert.strictEqual(rendered.trim(), '', `Retired affiliate template "${template}" must render empty`);
}

// Guard public output: retired build-only product JSON must never be published.
assert.ok(
    !fs.existsSync(path.join(ROOT, 'multilang-build', 'data', 'affiliate-products.json')),
    'multilang-build/data/affiliate-products.json must not be copied to public output'
);

// Guard every published HTML and JSON artifact under multilang-build/.
const bannedOutputPattern = /amazon\.com\/|amzn\.to|screensizechecker-20|qianshuixia-20|As an Amazon Associate|data-affiliate-module|data-affiliate-link|data-affiliate-product-id/i;
const publicArtifacts = collectFiles(path.join(ROOT, 'multilang-build'), ['.html', '.json']);
assert.ok(publicArtifacts.length > 0, 'Expected generated public HTML/JSON artifacts under multilang-build/');
for (const filePath of publicArtifacts) {
    const rel = path.relative(ROOT, filePath).replace(/\\/g, '/');
    const content = fs.readFileSync(filePath, 'utf8');
    assert.ok(!bannedOutputPattern.test(content), `Published artifact ${rel} must not contain Amazon affiliate links, tags, or disclosures`);
}

const compareOutput = read('multilang-build/devices/compare.html');
const fpsOutput = read('multilang-build/hub/best-monitor-size-fps.html');
const zhCompareOutput = read('multilang-build/zh/devices/compare.html');
const zhFpsOutput = read('multilang-build/zh/hub/best-monitor-size-fps.html');
for (const [output, slot] of [
    [compareOutput, manualAds.slots.compare_results_after],
    [fpsOutput, manualAds.slots.best_monitor_size_fps_after_guidance]
]) {
    assert.ok(!output.includes('data-ad-slot=""')); // empty slots use data-manual-ad-slot, never a fake ad request
    assert.match(slot, /^[1-9]\d*$/);
    assert.ok(output.includes(`data-manual-ad-slot="${slot}"`));
    assert.match(output, /data-ad-client="ca-pub-9212629010224868"/);
    assert.ok(!output.includes('aggregateRating'));
    assert.ok(!output.includes('itemprop="review"'));
    assert.ok(!output.includes('itemprop="offers"'));
    assert.ok(!output.includes('class="affiliate-product-image"'));
}
assert.strictEqual((zhCompareOutput.match(/data-affiliate-product-id=/g) || []).length, 0);
assert.strictEqual((zhFpsOutput.match(/data-affiliate-product-id=/g) || []).length, 0);
assert.strictEqual((fpsOutput.match(/data-manual-ad-slot=/g) || []).length, 2, 'best-monitor-size-fps must have exactly 2 manual-ad slots in Stage 2');
assert.ok(read('multilang-build/hub/1440p-vs-4k-gaming.html').includes('data-manual-ad-position="ssc_content_bottom"'), '1440p-vs-4k-gaming must have ssc_content_bottom');
assert.ok(zhFpsOutput.includes('data-manual-ad-position="ssc_content_bottom"'), 'zh best-monitor-size-fps must have ssc_content_bottom');
assert.strictEqual(manualAdConfig.getSlot('ssc_top_leaderboard'), manualAds.slots.ssc_top_leaderboard);
assert.strictEqual(manualAdConfig.getSlot('ssc_below_workspace'), manualAds.slots.ssc_below_workspace);
assert.strictEqual(manualAdConfig.getSlot('ssc_content_bottom'), manualAds.slots.ssc_content_bottom);
assert.strictEqual(manualAdConfig.getSlot('compare_results_after'), manualAds.slots.compare_results_after);
assert.strictEqual(manualAdConfig.getSlot('best_monitor_size_fps_after_guidance'), manualAds.slots.best_monitor_size_fps_after_guidance);
for (const position of ['ssc_top_leaderboard', 'ssc_below_workspace', 'ssc_content_bottom', 'compare_results_after', 'best_monitor_size_fps_after_guidance']) {
    assert.match(manualAdConfig.getSlot(position), manualAdConfig.SLOT_ID_PATTERN, `${position} must have a valid numeric slot ID`);
}
const zeroAdPages = [
    'multilang-build/white-screen.html',
    'multilang-build/devices/lcd-screen-tester.html',
    'multilang-build/devices/touch-screen-test.html',
    'multilang-build/devices/oled-tester.html',
    'multilang-build/devices/backlight-bleed-test.html',
    'multilang-build/privacy-policy.html',
    'multilang-build/terms-of-service.html',
    'multilang-build/about.html'
];
for (const lang of ['zh', 'de', 'es', 'pt', 'fr']) {
    zeroAdPages.push(`multilang-build/${lang}/devices/lcd-screen-tester.html`);
}
for (const colorSlug of [
    'white-screen', 'black-screen', 'red-screen', 'green-screen', 'blue-screen',
    'yellow-screen', 'orange-screen', 'purple-screen', 'pink-screen', 'gray-screen'
]) {
    zeroAdPages.push(`multilang-build/${colorSlug}.html`);
    for (const lang of ['zh', 'de', 'es', 'pt', 'fr']) {
        zeroAdPages.push(`multilang-build/${lang}/${colorSlug}.html`);
    }
}
for (const zeroAdFile of zeroAdPages) {
    const content = read(zeroAdFile);
    assert.ok(!content.includes('data-manual-ad-slot'), `${zeroAdFile} must have 0 manual ad slots`);
    assert.ok(!content.includes('data-ad-slot'), `${zeroAdFile} must have 0 ad slots`);
}
assert.strictEqual(manualAdConfig.getClient(), manualAds.client);
assert.ok(manualAdConfig.SLOT_ID_PATTERN.test('123456'));
assert.ok(!manualAdConfig.SLOT_ID_PATTERN.test('123 456'));
assert.ok(manualAdConfig.CLIENT_ID_PATTERN.test(manualAds.client));

const manualAdsSource = read('js/manual-ads.js');
assert.ok(manualAdsSource.includes('canUseAdvertising'));
assert.ok(manualAdsSource.includes('isValidSlotId'));
assert.ok(manualAdsSource.includes('isValidClientId'));
assert.ok(manualAdsSource.includes("window.adsbygoogle.push({})"));
assert.ok(manualAdsSource.includes("data-manual-ad-initialized"));
assert.ok(manualAdsSource.includes("document.createElement('ins')"));
assert.ok(analyticsSource.includes("product_id: link.getAttribute('data-affiliate-product')"));
assert.ok(analyticsSource.includes("marketplace: link.getAttribute('data-affiliate-marketplace')"));

console.log('Affiliate product, language scope, disclosure, and configured manual-ad slot contracts passed.');
