(function (window, document) {
    'use strict';

    var PRODUCTION_HOST = /(^|\.)screensizechecker\.com$/;
    var GOOGLE_ANALYTICS_ID = 'G-X0Y5SZGFMX';
    var ADSENSE_CLIENT = 'ca-pub-9212629010224868';
    var STORAGE_KEY = 'screenSizeConsent';
    var REGION_STORAGE_KEY = 'screenSizeRegion';
    var AD_SHIELD_STORAGE_KEY = 'ssc_block_ads';
    var REGION_PATTERN = /^[A-Z]{2}$/;
    var CMP_REGIONS = {
        AT: true, BE: true, BG: true, HR: true, CY: true, CZ: true, DK: true,
        EE: true, FI: true, FR: true, DE: true, GR: true, HU: true, IE: true,
        IT: true, LV: true, LT: true, LU: true, MT: true, NL: true, PL: true,
        PT: true, RO: true, SK: true, SI: true, ES: true, SE: true,
        IS: true, LI: true, NO: true, GB: true, CH: true
    };
    var DENIED = {
        ad_storage: 'denied',
        analytics_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied'
    };
    var state = {
        region: null,
        analytics: false,
        advertising: false,
        explicit: null,
        gpc: Boolean(window.navigator && window.navigator.globalPrivacyControl),
        ready: false,
        googleAnalyticsLoaded: false,
        adsenseLoaded: false,
        clarityLoaded: false
    };
    var tcfListenerBound = false;
    var tcfPollAttempts = 0;
    var tcfPollTimer = null;

    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function gtag() {
        if (arguments[0] === 'event' && !state.analytics) {
            return;
        }
        window.dataLayer.push(arguments);
    };
    window.gtag('consent', 'default', DENIED);

    function isProductionHost() {
        return PRODUCTION_HOST.test(window.location.hostname || '');
    }

    function readSavedChoice() {
        try {
            var raw = window.localStorage.getItem(STORAGE_KEY);
            if (!raw) {
                return null;
            }
            var parsed = JSON.parse(raw);
            if (!parsed || typeof parsed.analytics !== 'boolean' || typeof parsed.advertising !== 'boolean') {
                return null;
            }
            return {
                analytics: parsed.analytics,
                advertising: parsed.advertising
            };
        } catch (error) {
            return null;
        }
    }

    function updateGoogleConsent(analytics, advertising, adUserData, adPersonalization) {
        var grantedAdUserData = typeof adUserData === 'boolean' ? adUserData : advertising;
        var grantedAdPersonalization = typeof adPersonalization === 'boolean' ? adPersonalization : advertising;
        var values = {
            ad_storage: advertising ? 'granted' : 'denied',
            analytics_storage: analytics ? 'granted' : 'denied',
            ad_user_data: grantedAdUserData ? 'granted' : 'denied',
            ad_personalization: grantedAdPersonalization ? 'granted' : 'denied'
        };
        window.gtag('consent', 'update', values);
        state.analytics = analytics;
        state.advertising = advertising;
        if (typeof window.dispatchEvent === 'function' && typeof window.CustomEvent === 'function') {
            window.dispatchEvent(new window.CustomEvent('screenSizeConsentChanged', { detail: getPublicState() }));
        }
    }

    function getPublicState() {
        return {
            region: state.region,
            analytics: state.analytics,
            advertising: state.advertising,
            explicit: Boolean(state.explicit),
            gpc: state.gpc,
            ready: state.ready
        };
    }

    function appendScript(id, src, attributes) {
        if (document.getElementById(id)) {
            return;
        }
        var script = document.createElement('script');
        script.id = id;
        script.async = true;
        script.src = src;
        Object.keys(attributes || {}).forEach(function (key) {
            script.setAttribute(key, attributes[key]);
        });
        document.head.appendChild(script);
    }

    function loadGoogleAnalytics() {
        if (state.googleAnalyticsLoaded) {
            return;
        }
        state.googleAnalyticsLoaded = true;
        appendScript('screen-size-google-analytics', 'https://www.googletagmanager.com/gtag/js?id=' + GOOGLE_ANALYTICS_ID);
        window.gtag('js', new Date());
        window.gtag('config', GOOGLE_ANALYTICS_ID);
    }

    function syncClarityConsent(analytics, advertising) {
        var consentPayload = {
            ad_Storage: advertising ? 'granted' : 'denied',
            analytics_Storage: analytics ? 'granted' : 'denied'
        };
        if (analytics && !state.clarityLoaded) {
            state.clarityLoaded = true;
            var projectId = 'xi2qv9v3dh';
            window.clarity = window.clarity || function () {
                (window.clarity.q = window.clarity.q || []).push(arguments);
            };
            window.clarity('consentv2', consentPayload);
            appendScript('screen-size-clarity', 'https://www.clarity.ms/tag/' + projectId);
            return;
        }
        if (state.clarityLoaded && typeof window.clarity === 'function') {
            window.clarity('consentv2', consentPayload);
        }
    }

    function isAdsenseShielded() {
        if (!isProductionHost()) {
            return true;
        }
        if (window.__SSC_FORCE_BLOCK_ADS__ === true) {
            return true;
        }
        if (window.navigator && window.navigator.webdriver === true && window.__SSC_ALLOW_WEBDRIVER_ADS_TEST__ !== true) {
            return true;
        }
        try {
            var search = String((window.location && window.location.search) || '');
            if (/[?&](?:noads|dev_no_ads)=1(?:&|$)/.test(search)) {
                return true;
            }
            if (window.localStorage && typeof window.localStorage.getItem === 'function' && window.localStorage.getItem(AD_SHIELD_STORAGE_KEY) === '1') {
                return true;
            }
        } catch (error) {
            // Ignore storage/location access errors in restricted contexts.
        }
        return false;
    }

    function loadAdsense() {
        if (state.adsenseLoaded || isAdsenseShielded()) {
            return;
        }
        state.adsenseLoaded = true;
        appendScript('screen-size-adsense', 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + ADSENSE_CLIENT, {
            crossorigin: 'anonymous'
        });
    }

    function parseRegion(text) {
        var match = String(text || '').match(/(?:^|\n)loc=([A-Za-z]{2})(?:\n|$)/);
        if (!match) {
            return null;
        }
        var code = match[1].toUpperCase();
        return code === 'XX' ? null : code;
    }

    function isCmpRegion(region) {
        return Boolean(region && CMP_REGIONS[region]);
    }

    function readCachedRegion() {
        try {
            if (window.sessionStorage && typeof window.sessionStorage.getItem === 'function') {
                var cached = window.sessionStorage.getItem(REGION_STORAGE_KEY);
                if (cached && REGION_PATTERN.test(cached)) {
                    return cached;
                }
            }
        } catch (error) {
            return null;
        }
        return null;
    }

    function writeCachedRegion(region) {
        if (!region || !REGION_PATTERN.test(region)) {
            return;
        }
        try {
            if (window.sessionStorage && typeof window.sessionStorage.setItem === 'function') {
                window.sessionStorage.setItem(REGION_STORAGE_KEY, region);
            }
        } catch (error) {
            // Ignore storage access errors in restricted contexts.
        }
    }

    function fetchRegion() {
        var cachedRegion = readCachedRegion();
        if (cachedRegion) {
            return Promise.resolve(cachedRegion);
        }
        if (typeof window.fetch !== 'function' || typeof window.AbortController !== 'function') {
            return Promise.resolve(null);
        }
        var controller = new AbortController();
        var timer = window.setTimeout(function () { controller.abort(); }, 800);
        return window.fetch('/cdn-cgi/trace', { cache: 'no-store', signal: controller.signal })
            .then(function (response) {
                if (!response.ok) {
                    throw new Error('region lookup failed');
                }
                return response.text();
            })
            .then(function (text) {
                var region = parseRegion(text);
                writeCachedRegion(region);
                return region;
            })
            .catch(function () { return null; })
            .finally(function () { window.clearTimeout(timer); });
    }

    function showFallbackDialog() {
        var existing = document.querySelector('[data-consent-dialog]');
        if (existing) {
            existing.remove();
        }
        var dialog = document.createElement('div');
        dialog.className = 'consent-dialog-backdrop';
        dialog.setAttribute('data-consent-dialog', 'true');
        dialog.innerHTML = '<div class="consent-dialog" role="dialog" aria-modal="true" aria-labelledby="consent-dialog-title">' +
            '<h2 id="consent-dialog-title">Privacy choices</h2>' +
            (state.region === 'US' && !state.gpc
                ? '<label><input type="checkbox" data-consent-analytics ' + (state.analytics ? 'checked' : '') + '> Analytics</label>' +
                  '<label><input type="checkbox" data-consent-advertising ' + (state.advertising ? 'checked' : '') + '> Advertising</label>' +
                  '<div class="consent-dialog-actions"><button type="button" data-consent-save>Save choices</button><button type="button" data-consent-accept>Accept all</button>'
                : '<p>Privacy choices are managed by Google Privacy &amp; Messaging for this region.</p><div class="consent-dialog-actions">') +
            '<button type="button" data-consent-close>Close</button></div></div>';
        document.body.appendChild(dialog);
        var close = function () { dialog.remove(); };
        dialog.querySelector('[data-consent-close]').addEventListener('click', close);
        var save = dialog.querySelector('[data-consent-save]');
        if (save) {
            save.addEventListener('click', function () {
                updatePreferences(
                    dialog.querySelector('[data-consent-analytics]').checked,
                    dialog.querySelector('[data-consent-advertising]').checked
                );
                close();
            });
        }
        var accept = dialog.querySelector('[data-consent-accept]');
        if (accept) {
            accept.addEventListener('click', function () {
                updatePreferences(true, true);
                close();
            });
        }
    }

    function openPrivacyChoices() {
        if (isCmpRegion(state.region) || !state.region || state.gpc) {
            if (window.googlefc && typeof window.googlefc.showRevocationMessage === 'function') {
                window.googlefc.showRevocationMessage();
                return true;
            }
            if (window.googlefc && Array.isArray(window.googlefc.callbackQueue)) {
                window.googlefc.callbackQueue.push({
                    CONSENT_API_READY: function () {
                        if (window.googlefc && typeof window.googlefc.showRevocationMessage === 'function') {
                            window.googlefc.showRevocationMessage();
                        }
                    }
                });
                return true;
            }
        }
        showFallbackDialog();
        return true;
    }

    function hasPurpose(consents, id) {
        return Boolean(consents && (consents[id] === true || consents[String(id)] === true));
    }

    function handleTcfEvent(tcData, success) {
        if (!success || !tcData) {
            return;
        }
        var status = tcData.eventStatus || tcData.tcStatus;
        if (status !== 'tcloaded' && status !== 'useractioncomplete') {
            return;
        }
        var analytics = false;
        var adStorage = false;
        var adUserData = false;
        var adPersonalization = false;
        if (tcData.gdprApplies === false) {
            analytics = true;
            adStorage = true;
            adUserData = true;
            adPersonalization = true;
        } else {
            var consents = (tcData.purpose && tcData.purpose.consents) || {};
            var hasP1 = hasPurpose(consents, 1);
            adStorage = hasP1;
            adUserData = Boolean(hasP1 && hasPurpose(consents, 7));
            adPersonalization = Boolean(hasP1 && hasPurpose(consents, 3) && hasPurpose(consents, 4));
            analytics = Boolean(hasP1 && (hasPurpose(consents, 8) || (hasPurpose(consents, 9) && hasPurpose(consents, 10))));
        }
        updateGoogleConsent(analytics, adStorage, adUserData, adPersonalization);
        syncClarityConsent(analytics, adPersonalization);
        if (analytics) {
            loadGoogleAnalytics();
        }
        if (adStorage) {
            loadAdsense();
        }
    }

    function tryBindTcf() {
        if (tcfListenerBound) {
            if (tcfPollTimer) {
                window.clearTimeout(tcfPollTimer);
                tcfPollTimer = null;
            }
            return true;
        }
        if (typeof window.__tcfapi === 'function') {
            tcfListenerBound = true;
            if (tcfPollTimer) {
                window.clearTimeout(tcfPollTimer);
                tcfPollTimer = null;
            }
            try {
                window.__tcfapi('addEventListener', 2, handleTcfEvent);
            } catch (error) {
                tcfListenerBound = false;
            }
            return tcfListenerBound;
        }
        return false;
    }

    function pollForTcf() {
        if (tryBindTcf() || tcfPollAttempts >= 50) {
            tcfPollTimer = null;
            return;
        }
        tcfPollAttempts += 1;
        tcfPollTimer = window.setTimeout(pollForTcf, 200);
    }

    function setupCmpTcfListener() {
        if (tryBindTcf()) {
            return;
        }
        window.googlefc = window.googlefc || {};
        window.googlefc.callbackQueue = window.googlefc.callbackQueue || [];
        window.googlefc.callbackQueue.push({
            CONSENT_API_READY: tryBindTcf,
            CONSENT_DATA_READY: tryBindTcf
        });
        if (!tcfPollTimer && typeof window.setTimeout === 'function') {
            tcfPollAttempts = 0;
            tcfPollTimer = window.setTimeout(pollForTcf, 200);
        }
    }

    function updatePreferences(analytics, advertising) {
        if (isCmpRegion(state.region) || !state.region || state.gpc) {
            return false;
        }
        state.explicit = { analytics: Boolean(analytics), advertising: Boolean(advertising) };
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state.explicit));
        updateGoogleConsent(state.explicit.analytics, state.explicit.advertising);
        if (state.analytics) {
            loadGoogleAnalytics();
        }
        syncClarityConsent(state.analytics, state.advertising);
        if (state.advertising) {
            loadAdsense();
        }
        return true;
    }

    function resolveConsent(region) {
        state.region = region;
        if (state.gpc) {
            state.ready = true;
            return;
        }
        if (!region || isCmpRegion(region)) {
            updateGoogleConsent(false, false);
            loadGoogleAnalytics();
            loadAdsense();
            setupCmpTcfListener();
        } else {
            state.explicit = readSavedChoice();
            var choice = state.explicit || { analytics: true, advertising: true };
            updateGoogleConsent(choice.analytics, choice.advertising);
            if (state.analytics) {
                loadGoogleAnalytics();
                syncClarityConsent(state.analytics, state.advertising);
            }
            if (state.advertising) {
                loadAdsense();
            }
        }
        state.ready = true;
        if (typeof window.dispatchEvent === 'function' && typeof window.CustomEvent === 'function') {
            window.dispatchEvent(new window.CustomEvent('screenSizeConsentReady', { detail: getPublicState() }));
        }
    }

    window.ScreenSizeConsent = {
        canUseAnalytics: function () { return state.analytics; },
        canUseAdvertising: function () { return state.advertising && !isAdsenseShielded(); },
        isAdsenseShielded: isAdsenseShielded,
        getState: getPublicState,
        openPrivacyChoices: openPrivacyChoices,
        updatePreferences: updatePreferences
    };

    document.addEventListener('click', function (event) {
        var trigger = event.target && event.target.closest ? event.target.closest('[data-privacy-settings]') : null;
        if (trigger) {
            event.preventDefault();
            openPrivacyChoices();
        }
    });

    if (isProductionHost()) {
        fetchRegion().then(resolveConsent);
    } else {
        state.ready = true;
    }
})(window, document);
