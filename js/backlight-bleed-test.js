/**
 * Backlight Bleed Test: Black-to-dim-gray stepper, auto-hiding fullscreen HUD,
 * IPS glow vs backlight bleed angle check, and 1-5 severity verdict.
 */
(function () {
    'use strict';

    var LEVELS = [
        { name: 'Pure Black (#000000)', hex: '#000000', label: 'Pure Black · #000000' },
        { name: '3% Dark Gray (#080808)', hex: '#080808', label: '3% Dark Gray · #080808' },
        { name: '7% Dim Gray (#121212)', hex: '#121212', label: '7% Dim Gray · #121212' },
        { name: '12% Shadow Detail (#1f1f1f)', hex: '#1f1f1f', label: '12% Shadow Detail · #1f1f1f' }
    ];

    var HUD_HIDE_DELAY_MS = 2500;

    function init() {
        var root = document.querySelector('[data-backlight-bleed-test]');
        var overlay = document.getElementById('bbl-fs-overlay');
        if (!root || !overlay) {
            return;
        }

        var els = {
            levelName: root.querySelector('[data-bbl="level-name"]'),
            stepIndex: root.querySelector('[data-bbl="step-index"]'),
            angleResult: root.querySelector('[data-bbl="angle-result"]'),
            verdictShort: root.querySelector('[data-bbl="verdict-short"]'),
            preview: root.querySelector('[data-bbl="preview"]'),
            previewLabel: root.querySelector('[data-bbl="preview-label"]'),
            verdictBox: root.querySelector('[data-bbl="verdict-box"]'),
            fsHud: overlay.querySelector('[data-bbl="fs-hud"]'),
            fsName: overlay.querySelector('[data-bbl="fs-name"]'),
            fsStep: overlay.querySelector('[data-bbl="fs-step"]')
        };

        var levelButtons = root.querySelectorAll('[data-bbl-level]');
        var sevButtons = root.querySelectorAll('[data-bbl-sev]');
        var angleRadios = root.querySelectorAll('input[name="bbl-angle"]');

        var state = {
            levelIndex: 0,
            angleType: null,
            severity: null,
            fsOpen: false,
            hudTimer: null
        };

        function trackBleedEvent(eventName, action, resultType, options) {
            if (!window.ScreenSizeAnalytics || typeof window.ScreenSizeAnalytics.track !== 'function') {
                return;
            }
            window.ScreenSizeAnalytics.track(eventName, {
                tool_action: action,
                result_type: resultType
            }, options);
        }

        function renderLevel() {
            var lv = LEVELS[state.levelIndex];
            els.levelName.textContent = lv.name;
            els.stepIndex.textContent = (state.levelIndex + 1) + ' / ' + LEVELS.length;
            els.preview.style.backgroundColor = lv.hex;
            els.previewLabel.textContent = lv.label;

            overlay.style.backgroundColor = lv.hex;
            els.fsName.textContent = lv.name;
            els.fsStep.textContent = 'Step ' + (state.levelIndex + 1) + ' / ' + LEVELS.length + ' · Arrow keys to step · Esc to exit';

            levelButtons.forEach(function (btn, idx) {
                btn.classList.toggle('is-selected', idx === state.levelIndex);
            });
        }

        function stepLevel(delta) {
            state.levelIndex = (state.levelIndex + delta + LEVELS.length) % LEVELS.length;
            renderLevel();
        }

        function revealHudTemporarily() {
            els.fsHud.classList.remove('is-hidden');
            if (state.hudTimer) {
                window.clearTimeout(state.hudTimer);
            }
            state.hudTimer = window.setTimeout(function () {
                if (state.fsOpen) {
                    els.fsHud.classList.add('is-hidden');
                }
            }, HUD_HIDE_DELAY_MS);
        }

        function openFullscreen() {
            state.fsOpen = true;
            overlay.hidden = false;
            overlay.setAttribute('aria-hidden', 'false');
            if (overlay.requestFullscreen) {
                overlay.requestFullscreen().catch(function () {});
            }
            revealHudTemporarily();
            overlay.focus();
            trackBleedEvent('screen_test_started', 'open_fullscreen', 'bleed_fullscreen');
        }

        function closeFullscreen() {
            var wasOpen = state.fsOpen;
            state.fsOpen = false;
            if (state.hudTimer) {
                window.clearTimeout(state.hudTimer);
                state.hudTimer = null;
            }
            overlay.hidden = true;
            overlay.setAttribute('aria-hidden', 'true');
            if (document.fullscreenElement) {
                document.exitFullscreen().catch(function () {});
            }
            if (wasOpen) {
                trackBleedEvent('screen_test_exited', 'exit_fullscreen', 'bleed_fullscreen');
            }
        }

        function updateDiagnosis() {
            if (state.angleType === 'ips-glow') {
                els.angleResult.textContent = 'Normal IPS Glow';
            } else if (state.angleType === 'bleed') {
                els.angleResult.textContent = 'Backlight Bleed';
            } else {
                els.angleResult.textContent = 'Pending';
            }

            if (!state.severity) {
                els.verdictShort.textContent = 'Rate 1–5 below';
                return;
            }

            var sev = state.severity;
            var boxClass = 'bbl-verdict-box ';
            var title = '';
            var detail = '';

            if (sev <= 2 || (state.angleType === 'ips-glow' && sev <= 3)) {
                boxClass += 'is-keep';
                title = 'Keep monitor — normal LCD behavior';
                detail = 'Severity ' + sev + ' is within normal LCD panel tolerance and should not affect real games or desktop work.';
                els.verdictShort.textContent = 'Keep monitor';
            } else if (sev === 3) {
                boxClass += 'is-adjust';
                title = 'Lower brightness to 120–160 nits & recheck';
                detail = 'Severity 3 is often driven by high factory brightness. Lower backlight brightness to 25–45% (around 120–160 nits), add bias lighting, and retest.';
                els.verdictShort.textContent = 'Lower brightness';
            } else {
                boxClass += 'is-rma';
                title = 'Strong candidate for exchange or RMA';
                detail = 'Severity ' + sev + (state.angleType === 'bleed' ? ' fixed bezel bleed' : ' severe light leak') + ' visible at normal desk brightness justifies a retailer exchange or warranty check.';
                els.verdictShort.textContent = 'Exchange / RMA';
            }

            els.verdictBox.className = boxClass;
            els.verdictBox.innerHTML = '<strong>' + title + '</strong><span>' + detail + '</span>';
        }

        levelButtons.forEach(function (btn) {
            btn.addEventListener('click', function () {
                var idx = parseInt(btn.getAttribute('data-bbl-level'), 10);
                if (!isNaN(idx)) {
                    state.levelIndex = idx;
                    renderLevel();
                    if (window.ScreenSizeAnalytics && typeof window.ScreenSizeAnalytics.trackToolResult === 'function') {
                        window.ScreenSizeAnalytics.trackToolResult({
                            tool_action: 'select_level',
                            result_type: 'dark_level'
                        }, { onceKey: 'backlight_bleed:select_level' });
                    }
                }
            });
        });

        angleRadios.forEach(function (radio) {
            radio.addEventListener('change', function () {
                if (radio.checked) {
                    state.angleType = radio.value;
                    updateDiagnosis();
                    if (window.ScreenSizeAnalytics && typeof window.ScreenSizeAnalytics.trackToolResult === 'function') {
                        window.ScreenSizeAnalytics.trackToolResult({
                            tool_action: 'angle_check',
                            result_type: state.angleType === 'ips-glow' ? 'ips_glow' : 'backlight_bleed'
                        }, { onceKey: 'backlight_bleed:angle:' + state.angleType });
                    }
                }
            });
        });

        sevButtons.forEach(function (btn) {
            btn.addEventListener('click', function () {
                var sev = parseInt(btn.getAttribute('data-bbl-sev'), 10);
                if (!isNaN(sev)) {
                    state.severity = sev;
                    sevButtons.forEach(function (b) {
                        b.classList.toggle('is-selected', b === btn);
                    });
                    updateDiagnosis();
                    var verdictCode = (sev <= 2 || (state.angleType === 'ips-glow' && sev <= 3))
                        ? 'keep'
                        : (sev === 3 ? 'adjust' : 'rma');
                    trackBleedEvent('screen_test_completed', 'severity_verdict', verdictCode);
                }
            });
        });

        root.querySelector('[data-bbl-action="start-fullscreen"]').addEventListener('click', openFullscreen);

        overlay.querySelector('[data-bbl-action="fs-prev"]').addEventListener('click', function (e) {
            e.stopPropagation();
            stepLevel(-1);
            revealHudTemporarily();
        });
        overlay.querySelector('[data-bbl-action="fs-next"]').addEventListener('click', function (e) {
            e.stopPropagation();
            stepLevel(1);
            revealHudTemporarily();
        });
        overlay.querySelector('[data-bbl-action="fs-exit"]').addEventListener('click', function (e) {
            e.stopPropagation();
            closeFullscreen();
        });

        overlay.addEventListener('mousemove', revealHudTemporarily);
        overlay.addEventListener('click', function (e) {
            if (e.target === overlay) {
                revealHudTemporarily();
            }
        });

        document.addEventListener('keydown', function (e) {
            if (!state.fsOpen) {
                return;
            }
            if (e.key === 'Escape') {
                closeFullscreen();
            } else if (e.key === 'ArrowRight' || e.key === ' ') {
                e.preventDefault();
                stepLevel(1);
                revealHudTemporarily();
            } else if (e.key === 'ArrowLeft') {
                e.preventDefault();
                stepLevel(-1);
                revealHudTemporarily();
            }
        });

        document.addEventListener('fullscreenchange', function () {
            if (!document.fullscreenElement && state.fsOpen) {
                state.fsOpen = false;
                if (state.hudTimer) {
                    window.clearTimeout(state.hudTimer);
                    state.hudTimer = null;
                }
                overlay.hidden = true;
                overlay.setAttribute('aria-hidden', 'true');
            }
        });

        window.addEventListener('pagehide', function () {
            if (state.hudTimer) {
                window.clearTimeout(state.hudTimer);
                state.hudTimer = null;
            }
        });

        renderLevel();
        updateDiagnosis();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
