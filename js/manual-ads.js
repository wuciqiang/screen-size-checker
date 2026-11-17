(function (window, document) {
    'use strict';
    if (window.__screenSizeManualAds) return;
    window.__screenSizeManualAds = true;
    var productionHost = /(^|\.)screensizechecker\.com$/.test(window.location.hostname || '');
    var pending = new Set();
    var pendingReach = new Set();
    var reachedPositions = new Set();
    var suspended = false;
    var listenersBound = false;
    var observer = window.IntersectionObserver ? new window.IntersectionObserver(checkPending, { rootMargin: '300px 0px' }) : null;
    // Natural reach is independent of the advertising preload boundary.
    // Zero-area edge contact is also "intersecting"; the positive threshold
    // ensures a second notification when that contact becomes visible area.
    var reachObserver = window.IntersectionObserver ? new window.IntersectionObserver(checkReached, { rootMargin: '0px', threshold: [0, Number.EPSILON] }) : null;

    var DEFAULT_SLOT_SPEC = { minWidth: 250, maxWidth: 970, height: 250, minViewportWidth: 0 };
    var SLOT_SPECS = {
        ssc_top_leaderboard: { minWidth: 728, maxWidth: 970, height: 90, minViewportWidth: 820 },
        ssc_below_workspace: DEFAULT_SLOT_SPEC,
        ssc_content_bottom: DEFAULT_SLOT_SPEC,
        compare_results_after: DEFAULT_SLOT_SPEC,
        best_monitor_size_fps_after_guidance: DEFAULT_SLOT_SPEC
    };

    function isValidSlotId(value) { return /^[1-9]\d*$/.test(value); }
    function isValidClientId(value) { return /^ca-pub-\d+$/.test(value); }
    function getSlotSpec(slot) {
        var position = slot.getAttribute('data-manual-ad-position') || '';
        return SLOT_SPECS[position] || DEFAULT_SLOT_SPEC;
    }
    function getViewportWidth() {
        return document.documentElement.clientWidth || window.innerWidth || 0;
    }
    function isFullscreenActive() {
        return Boolean(
            document.fullscreenElement ||
            document.webkitFullscreenElement ||
            (document.body && (
                document.body.classList.contains('lcd-test-active') ||
                document.body.classList.contains('pure-color-fullscreen') ||
                document.body.classList.contains('fullscreen-active')
            ))
        );
    }
    function isDevOrAutomationAdShielded() {
        if (window.__SSC_TEST_MOCK_ADS__ === true) {
            return false;
        }
        if (!productionHost) {
            return true;
        }
        if (window.__SSC_FORCE_BLOCK_ADS__ === true) {
            return true;
        }
        if (window.navigator && window.navigator.webdriver === true) {
            return true;
        }
        try {
            var search = String((window.location && window.location.search) || '');
            if (/[?&](?:noads|dev_no_ads)=1(?:&|$)/.test(search)) {
                return true;
            }
            if (window.localStorage && typeof window.localStorage.getItem === 'function' && window.localStorage.getItem('ssc_block_ads') === '1') {
                return true;
            }
        } catch (error) {
            // Ignore storage access errors.
        }
        return false;
    }
    function syncShieldedAttr() {
        if (isDevOrAutomationAdShielded()) {
            document.documentElement.setAttribute('data-ads-shielded', 'true');
        } else {
            document.documentElement.removeAttribute('data-ads-shielded');
        }
    }
    function allowed() {
        return !isDevOrAutomationAdShielded() && isVisible() && window.ScreenSizeConsent && window.ScreenSizeConsent.canUseAdvertising();
    }
    function isVisible() {
        return !suspended && document.visibilityState !== 'hidden' && !document.hidden;
    }
    function isMeasuredPosition(slot) {
        return Boolean(slot.getAttribute('data-manual-ad-position'));
    }
    function pruneIncompatibleSlots() {
        var viewportWidth = getViewportWidth();
        Array.prototype.forEach.call(document.querySelectorAll('[data-manual-ad-slot]'), function (slot) {
            var spec = getSlotSpec(slot);
            var content = slot.querySelector('[data-manual-ad-content]');
            if (spec.minViewportWidth > 0 && (viewportWidth < spec.minViewportWidth || (content && content.clientWidth > 0 && content.clientWidth < spec.minWidth))) {
                if (content) {
                    if (observer) observer.unobserve(content);
                    if (reachObserver) reachObserver.unobserve(content);
                }
                pending.delete(slot);
                pendingReach.delete(slot);
                slot.remove();
            }
        });
    }
    function checkReached() {
        if (!isVisible() || !window.ScreenSizeAnalytics || typeof window.ScreenSizeAnalytics.track !== 'function') return;
        pendingReach.forEach(function (slot) {
            var content = slot.querySelector('[data-manual-ad-content]');
            if (!content) return;
            var rect = content.getBoundingClientRect();
            var viewportWidth = document.documentElement.clientWidth || window.innerWidth;
            var viewportHeight = document.documentElement.clientHeight || window.innerHeight;
            if (rect.width <= 0 || rect.height <= 0 || rect.top >= viewportHeight || rect.bottom <= 0 ||
                rect.left >= viewportWidth || rect.right <= 0) return;
            var position = slot.getAttribute('data-manual-ad-position');
            // Only a successful, consent-gated helper call consumes this page's reach.
            if (!reachedPositions.has(position) && !window.ScreenSizeAnalytics.track('manual_ad_slot_reached', {
                tool_name: 'manual_ads',
                tool_action: 'slot_reached'
            }, { dedupeMs: 0 })) return;
            reachedPositions.add(position);
            pendingReach.delete(slot);
            if (reachObserver) reachObserver.unobserve(content);
        });
    }
    function checkSlots() {
        pruneIncompatibleSlots();
        checkPending();
        checkReached();
    }
    function initializeSlot(slot) {
        if (!allowed() || isFullscreenActive() || slot.getAttribute('data-manual-ad-initialized') === 'true') return;
        var content = slot.querySelector('[data-manual-ad-content]');
        if (!content) return;
        var spec = getSlotSpec(slot);
        var rect = content.getBoundingClientRect();
        if (rect.width < spec.minWidth || rect.height <= 0 || rect.top > window.innerHeight + 300 || rect.bottom < -300) return;
        var ad = document.createElement('ins');
        ad.className = 'adsbygoogle';
        // Google supports expandable width with a declared fixed height in inline CSS.
        ad.style.cssText = 'display:block;min-width:' + spec.minWidth + 'px;max-width:' + spec.maxWidth + 'px;width:100%;height:' + spec.height + 'px;margin:0 auto';
        ad.setAttribute('data-ad-client', slot.getAttribute('data-ad-client'));
        ad.setAttribute('data-ad-slot', slot.getAttribute('data-manual-ad-slot'));
        content.appendChild(ad);
        slot.setAttribute('data-manual-ad-initialized', 'true');
        if (!window.adsbygoogle) window.adsbygoogle = [];
        try {
            window.adsbygoogle.push({});
        } catch (error) {
            slot.removeAttribute('data-manual-ad-initialized');
            ad.remove();
            console.warn('Manual ad request failed; placement remains reserved.', error);
        } finally {
            pending.delete(slot);
            if (observer) observer.unobserve(content);
        }
    }
    function checkPending() {
        if (!allowed() || isFullscreenActive()) return;
        pending.forEach(initializeSlot);
    }
    function initializeAll() {
        syncShieldedAttr();
        pruneIncompatibleSlots();
        Array.prototype.forEach.call(document.querySelectorAll('[data-manual-ad-slot]'), function (slot) {
            if (!isValidSlotId((slot.getAttribute('data-manual-ad-slot') || '').trim()) ||
                !isValidClientId((slot.getAttribute('data-ad-client') || '').trim())) {
                if (productionHost) slot.remove();
                return;
            }
            var content = slot.querySelector('[data-manual-ad-content]');
            if (!content) return;
            if (isMeasuredPosition(slot) && !reachedPositions.has(slot.getAttribute('data-manual-ad-position')) && !pendingReach.has(slot)) {
                pendingReach.add(slot);
                if (reachObserver) reachObserver.observe(content);
            }
            if (slot.getAttribute('data-manual-ad-initialized') === 'true' || pending.has(slot)) return;
            pending.add(slot);
            if (observer) observer.observe(content);
        });
        checkSlots();
    }
    function bindListeners() {
        if (listenersBound) return;
        listenersBound = true;
        window.addEventListener('screenSizeConsentReady', initializeAll);
        window.addEventListener('screenSizeConsentChanged', initializeAll);
        document.addEventListener('visibilitychange', checkSlots);
        document.addEventListener('fullscreenchange', checkSlots);
        window.addEventListener('resize', checkSlots);
        if (!observer) window.addEventListener('scroll', checkSlots, { passive: true });
    }
    window.addEventListener('pagehide', function () {
        suspended = true;
        if (observer) observer.disconnect();
        if (reachObserver) reachObserver.disconnect();
        window.removeEventListener('screenSizeConsentReady', initializeAll);
        window.removeEventListener('screenSizeConsentChanged', initializeAll);
        document.removeEventListener('visibilitychange', checkSlots);
        document.removeEventListener('fullscreenchange', checkSlots);
        window.removeEventListener('resize', checkSlots);
        if (!observer) window.removeEventListener('scroll', checkSlots);
        listenersBound = false;
    });
    window.addEventListener('pageshow', function () {
        suspended = false;
        bindListeners();
        pending.forEach(function (slot) {
            if (observer) observer.observe(slot.querySelector('[data-manual-ad-content]'));
        });
        pendingReach.forEach(function (slot) {
            if (reachObserver) reachObserver.observe(slot.querySelector('[data-manual-ad-content]'));
        });
        checkSlots();
    });
    bindListeners();
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initializeAll, { once: true });
    else {
        initializeAll();
        // The deferred helper in the body may not be ready yet. Retry only
        // measurement at DOM readiness, without adding an advertising attempt.
        if (document.readyState === 'interactive') document.addEventListener('DOMContentLoaded', checkReached, { once: true });
    }
})(window, document);
