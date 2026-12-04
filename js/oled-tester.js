/**
 * OLED Tester: Near-black IRE stepper, Burn-in color sweeps,
 * and 3x3 panel uniformity self-check widget.
 */
(function () {
    'use strict';

    var PATTERNS = [
        { id: 'ire-0', name: '0% Pure Black', hex: '#000000', rgb: 'rgb(0,0,0)', tag: '0% IRE' },
        { id: 'ire-2', name: '2% Near-Black', hex: '#050505', rgb: 'rgb(5,5,5)', tag: '2% IRE' },
        { id: 'ire-5', name: '5% Near-Black', hex: '#0d0d0d', rgb: 'rgb(13,13,13)', tag: '5% IRE' },
        { id: 'ire-10', name: '10% Dark Gray', hex: '#1a1a1a', rgb: 'rgb(26,26,26)', tag: '10% IRE' },
        { id: 'ire-20', name: '20% Shadow Gray', hex: '#333333', rgb: 'rgb(51,51,51)', tag: '20% IRE' },
        { id: 'color-red', name: 'Pure Red Sweep', hex: '#ff0000', rgb: 'rgb(255,0,0)', tag: 'Burn-In Sweep' },
        { id: 'color-green', name: 'Pure Green Sweep', hex: '#00ff00', rgb: 'rgb(0,255,0)', tag: 'Burn-In Sweep' },
        { id: 'color-blue', name: 'Pure Blue Sweep', hex: '#0000ff', rgb: 'rgb(0,0,255)', tag: 'Burn-In Sweep' },
        { id: 'color-cyan', name: 'Cyan Sweep', hex: '#00ffff', rgb: 'rgb(0,255,255)', tag: 'Burn-In Sweep' },
        { id: 'color-magenta', name: 'Magenta Sweep', hex: '#ff00ff', rgb: 'rgb(255,0,255)', tag: 'Burn-In Sweep' },
        { id: 'color-yellow', name: 'Yellow Sweep', hex: '#ffff00', rgb: 'rgb(255,255,0)', tag: 'Burn-In Sweep' },
        { id: 'color-gray50', name: '50% Uniformity Gray', hex: '#808080', rgb: 'rgb(128,128,128)', tag: 'Burn-In Sweep' },
        { id: 'color-white', name: '100% Pure White', hex: '#ffffff', rgb: 'rgb(255,255,255)', tag: 'Burn-In Sweep' }
    ];

    var ZONE_STATES = [
        { key: 'clean', label: 'Clean' },
        { key: 'banding', label: 'Vertical Banding' },
        { key: 'tint', label: 'Pink/Green Tint' },
        { key: 'burnin', label: 'Burn-In Shadow' }
    ];

    var CYCLE_INTERVAL_MS = 10000;

    function init() {
        var root = document.querySelector('[data-oled-tester]');
        var overlay = document.getElementById('oled-fs-overlay');
        if (!root || !overlay) {
            return;
        }

        var els = {
            patternName: root.querySelector('[data-oled="pattern-name"]'),
            patternHex: root.querySelector('[data-oled="pattern-hex"]'),
            stepIndex: root.querySelector('[data-oled="step-index"]'),
            cycleStatus: root.querySelector('[data-oled="cycle-status"]'),
            previewBox: root.querySelector('[data-oled="preview-box"]'),
            previewTag: root.querySelector('[data-oled="preview-tag"]'),
            toggleCycleBtn: root.querySelector('[data-oled-action="toggle-cycle"]'),
            uniformitySummary: root.querySelector('[data-oled="uniformity-summary"]'),
            fsHud: overlay.querySelector('[data-oled="fs-hud"]'),
            fsName: overlay.querySelector('[data-oled="fs-name"]'),
            fsCode: overlay.querySelector('[data-oled="fs-code"]'),
            fsCycleBtn: overlay.querySelector('[data-oled-action="fs-cycle"]')
        };

        var patternButtons = root.querySelectorAll('[data-oled-pattern]');
        var zoneButtons = root.querySelectorAll('.oled-zone');

        var state = {
            currentIndex: 0,
            autoCycle: false,
            cycleTimer: null,
            fsOpen: false,
            hudHidden: false,
            zoneStatuses: new Array(9).fill('clean')
        };

        function trackOledEvent(eventName, action, resultType, options) {
            if (!window.ScreenSizeAnalytics || typeof window.ScreenSizeAnalytics.track !== 'function') {
                return;
            }
            window.ScreenSizeAnalytics.track(eventName, {
                tool_action: action,
                result_type: resultType
            }, options);
        }

        function renderPattern() {
            var p = PATTERNS[state.currentIndex];
            els.patternName.textContent = p.name;
            els.patternHex.textContent = p.hex + ' (' + p.rgb + ')';
            els.stepIndex.textContent = (state.currentIndex + 1) + ' / ' + PATTERNS.length;

            els.previewBox.style.backgroundColor = p.hex;
            els.previewTag.textContent = p.tag + ' — ' + p.hex;

            overlay.style.backgroundColor = p.hex;
            els.fsName.textContent = p.name;
            els.fsCode.textContent = p.hex + ' · ' + (state.currentIndex + 1) + ' / ' + PATTERNS.length;

            patternButtons.forEach(function (btn) {
                btn.classList.toggle('is-selected', btn.getAttribute('data-oled-pattern') === p.id);
            });
        }

        function stepPattern(delta) {
            state.currentIndex = (state.currentIndex + delta + PATTERNS.length) % PATTERNS.length;
            renderPattern();
        }

        function selectPatternById(id) {
            var idx = PATTERNS.findIndex(function (p) { return p.id === id; });
            if (idx !== -1) {
                state.currentIndex = idx;
                renderPattern();
            }
        }

        function setAutoCycle(enabled) {
            state.autoCycle = enabled;
            if (state.cycleTimer) {
                window.clearInterval(state.cycleTimer);
                state.cycleTimer = null;
            }
            if (enabled) {
                state.cycleTimer = window.setInterval(function () {
                    stepPattern(1);
                }, CYCLE_INTERVAL_MS);
                trackOledEvent('screen_test_started', 'auto_cycle', 'oled_cycle', {
                    onceKey: 'oled_tester:auto_cycle'
                });
            }
            var label = enabled ? 'Auto 10s Cycle: On' : 'Auto 10s Cycle: Off';
            els.toggleCycleBtn.textContent = label;
            els.toggleCycleBtn.setAttribute('aria-pressed', enabled ? 'true' : 'false');
            els.fsCycleBtn.textContent = enabled ? 'Auto 10s: On' : 'Auto 10s: Off';
            els.cycleStatus.textContent = enabled ? '10s Auto' : 'Manual';
        }

        function openFullscreen() {
            state.fsOpen = true;
            state.hudHidden = false;
            els.fsHud.hidden = false;
            overlay.hidden = false;
            overlay.setAttribute('aria-hidden', 'false');
            if (overlay.requestFullscreen) {
                overlay.requestFullscreen().catch(function () {});
            }
            overlay.focus();
            trackOledEvent('screen_test_started', 'open_fullscreen', 'oled_fullscreen');
        }

        function closeFullscreen() {
            var wasOpen = state.fsOpen;
            state.fsOpen = false;
            overlay.hidden = true;
            overlay.setAttribute('aria-hidden', 'true');
            if (document.fullscreenElement) {
                document.exitFullscreen().catch(function () {});
            }
            if (wasOpen) {
                trackOledEvent('screen_test_exited', 'exit_fullscreen', 'oled_fullscreen');
            }
        }

        function toggleHud() {
            state.hudHidden = !state.hudHidden;
            els.fsHud.hidden = state.hudHidden;
        }

        // Pattern buttons
        patternButtons.forEach(function (btn) {
            btn.addEventListener('click', function () {
                var patternId = btn.getAttribute('data-oled-pattern') || '';
                selectPatternById(patternId);
                var bucket = patternId.indexOf('ire-') === 0 ? 'near_black_ire' : 'burnin_color_sweep';
                if (window.ScreenSizeAnalytics && typeof window.ScreenSizeAnalytics.trackToolResult === 'function') {
                    window.ScreenSizeAnalytics.trackToolResult({
                        tool_action: 'select_pattern',
                        result_type: bucket
                    }, { onceKey: 'oled_tester:pattern:' + bucket });
                }
            });
        });

        root.querySelector('[data-oled-action="open-fullscreen"]').addEventListener('click', openFullscreen);
        els.toggleCycleBtn.addEventListener('click', function () {
            setAutoCycle(!state.autoCycle);
        });

        // Fullscreen overlay controls
        overlay.querySelector('[data-oled-action="fs-prev"]').addEventListener('click', function (e) {
            e.stopPropagation();
            stepPattern(-1);
        });
        overlay.querySelector('[data-oled-action="fs-next"]').addEventListener('click', function (e) {
            e.stopPropagation();
            stepPattern(1);
        });
        els.fsCycleBtn.addEventListener('click', function (e) {
            e.stopPropagation();
            setAutoCycle(!state.autoCycle);
        });
        overlay.querySelector('[data-oled-action="fs-hide-hud"]').addEventListener('click', function (e) {
            e.stopPropagation();
            toggleHud();
        });
        overlay.querySelector('[data-oled-action="fs-exit"]').addEventListener('click', function (e) {
            e.stopPropagation();
            closeFullscreen();
        });

        overlay.addEventListener('click', function (e) {
            if (e.target === overlay) {
                if (state.hudHidden) {
                    toggleHud();
                } else {
                    stepPattern(1);
                }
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
                stepPattern(1);
            } else if (e.key === 'ArrowLeft') {
                e.preventDefault();
                stepPattern(-1);
            } else if (e.key === 'h' || e.key === 'H') {
                e.preventDefault();
                toggleHud();
            }
        });

        document.addEventListener('fullscreenchange', function () {
            if (!document.fullscreenElement && state.fsOpen) {
                state.fsOpen = false;
                overlay.hidden = true;
                overlay.setAttribute('aria-hidden', 'true');
            }
        });

        // 3x3 Uniformity Self-Check
        function updateUniformitySummary() {
            var counts = { clean: 0, banding: 0, tint: 0, burnin: 0 };
            state.zoneStatuses.forEach(function (st) {
                counts[st] = (counts[st] || 0) + 1;
            });

            if (counts.burnin > 0) {
                els.uniformitySummary.innerHTML =
                    '<strong>Diagnosis: Document for warranty claim or run pixel refresh</strong>' +
                    '<span>' + counts.burnin + ' zone(s) show burn-in shadow. Run one manual Pixel Refresh cycle and retest on 50% Gray. If the shadow remains fixed, photograph the screen on 50% Gray and Red for a warranty claim.</span>';
            } else if (counts.tint >= 3 || (counts.banding >= 4 && counts.tint >= 1)) {
                els.uniformitySummary.innerHTML =
                    '<strong>Diagnosis: Run pixel refresh and recheck straight-on</strong>' +
                    '<span>Multiple zones show tint or banding (' + counts.banding + ' banding, ' + counts.tint + ' tint). View from dead center, run one compensation cycle, and retest after 4 hours of mixed content.</span>';
            } else if (counts.banding > 0 || counts.tint > 0) {
                els.uniformitySummary.innerHTML =
                    '<strong>Diagnosis: Normal OLED variance</strong>' +
                    '<span>Mild banding (' + counts.banding + ' zone) or slight tint (' + counts.tint + ' zone) at near-black IRE levels is normal on OLED panels and usually disappears in real content.</span>';
            } else {
                els.uniformitySummary.innerHTML =
                    '<strong>Diagnosis: Normal OLED variance</strong>' +
                    '<span>All 9 zones are marked Clean. If you only notice faint texture at 2% or 5% IRE in a pitch-black room, that is normal OLED near-black behavior.</span>';
            }
        }

        zoneButtons.forEach(function (btn) {
            btn.addEventListener('click', function () {
                var idx = parseInt(btn.getAttribute('data-zone'), 10);
                var currentKey = state.zoneStatuses[idx];
                var currentPos = ZONE_STATES.findIndex(function (s) { return s.key === currentKey; });
                var next = ZONE_STATES[(currentPos + 1) % ZONE_STATES.length];
                state.zoneStatuses[idx] = next.key;
                btn.setAttribute('data-status', next.key);
                btn.querySelector('strong').textContent = next.label;
                updateUniformitySummary();
                trackOledEvent('screen_test_completed', 'uniformity_check', 'uniformity_3x3', {
                    onceKey: 'oled_tester:uniformity'
                });
            });
        });

        root.querySelector('[data-oled-action="reset-uniformity"]').addEventListener('click', function () {
            state.zoneStatuses.fill('clean');
            zoneButtons.forEach(function (btn) {
                btn.setAttribute('data-status', 'clean');
                btn.querySelector('strong').textContent = 'Clean';
            });
            updateUniformitySummary();
        });

        window.addEventListener('pagehide', function () {
            if (state.cycleTimer) {
                window.clearInterval(state.cycleTimer);
                state.cycleTimer = null;
            }
        });

        renderPattern();
        updateUniformitySummary();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
