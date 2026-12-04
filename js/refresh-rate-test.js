/**
 * Refresh rate test: estimates display refresh rate from requestAnimationFrame
 * intervals and shows a rolling 1-second FPS readout. The result is an estimate
 * of what the browser delivers, not a hardware measurement.
 */
(function () {
    'use strict';

    var COMMON_RATES = [30, 48, 50, 60, 75, 90, 100, 120, 144, 165, 180, 200, 240, 280, 360, 480];
    var SNAP_TOLERANCE = 0.03;
    var MIN_INTERVALS = 30;
    var MAX_INTERVALS = 240;
    var FPS_WINDOW_MS = 1000;
    var UI_UPDATE_MS = 250;
    var THROTTLE_MEDIAN_MS = 50;
    var STALL_MS = 1000;

    function median(values) {
        if (!values.length) {
            return null;
        }
        var sorted = values.slice().sort(function (a, b) { return a - b; });
        var mid = Math.floor(sorted.length / 2);
        return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
    }

    function snapRate(hz) {
        var best = null;
        COMMON_RATES.forEach(function (rate) {
            var deviation = Math.abs(hz - rate) / rate;
            if (deviation < SNAP_TOLERANCE && (best === null || deviation < best.deviation)) {
                best = { rate: rate, deviation: deviation };
            }
        });
        return best ? { value: best.rate, snapped: true } : { value: Math.round(hz), snapped: false };
    }

    function init() {
        var root = document.querySelector('[data-refresh-rate-test]');
        if (!root) {
            return;
        }

        var els = {
            hz: root.querySelector('[data-rrt="hz"]'),
            note: root.querySelector('[data-rrt="note"]'),
            interval: root.querySelector('[data-rrt="interval"]'),
            samples: root.querySelector('[data-rrt="samples"]'),
            current: root.querySelector('[data-rrt="current"]'),
            min: root.querySelector('[data-rrt="min"]'),
            avg: root.querySelector('[data-rrt="avg"]'),
            status: root.querySelector('[data-rrt="status"]'),
            throttle: root.querySelector('[data-rrt="throttle"]'),
            reset: root.querySelector('[data-rrt="reset"]')
        };

        var rafId = null;
        var watchdogId = null;
        var state;

        function freshState() {
            return {
                lastTs: null,
                intervals: [],
                windowFrames: [],
                windowStart: null,
                emaFps: null,
                minFps: null,
                activeFrames: 0,
                activeStart: null,
                lastFrameAt: null,
                lastUiRenderAt: null,
                hzLockedFirstRender: false,
                stalled: false
            };
        }

        state = freshState();

        function isHidden() {
            return document.visibilityState === 'hidden';
        }

        function setStatus(text, mode) {
            els.status.textContent = text;
            root.setAttribute('data-state', mode);
        }

        function render(forceUi) {
            var now = state.lastFrameAt;
            var med = median(state.intervals);
            var slow = med !== null && state.intervals.length >= 10 && med > THROTTLE_MEDIAN_MS;
            els.throttle.hidden = !(slow || state.stalled);

            var justReachedMinSamples = med && state.intervals.length >= MIN_INTERVALS && !state.hzLockedFirstRender;
            if (!forceUi && !justReachedMinSamples && state.lastUiRenderAt !== null && now !== null && (now - state.lastUiRenderAt) < UI_UPDATE_MS) {
                return;
            }
            state.lastUiRenderAt = now;
            els.samples.textContent = String(state.intervals.length);

            var snap = null;
            if (med && state.intervals.length >= MIN_INTERVALS) {
                var firstLock = !state.hzLockedFirstRender;
                state.hzLockedFirstRender = true;
                snap = snapRate(1000 / med);
                els.hz.textContent = String(snap.value);
                els.note.textContent = snap.snapped
                    ? 'Hz (estimated, rounded to standard display rate)'
                    : 'Hz (estimated, unrounded)';
                els.interval.textContent = med.toFixed(2) + ' ms';
                if (firstLock && window.ScreenSizeAnalytics && typeof window.ScreenSizeAnalytics.trackToolResult === 'function') {
                    window.ScreenSizeAnalytics.trackToolResult({
                        tool_action: 'hz_locked',
                        result_type: snap.snapped ? 'standard_hz' : 'unrounded_hz'
                    }, { onceKey: 'refresh_rate_test:hz_locked' });
                }
            } else if (med) {
                els.hz.textContent = '--';
                els.note.textContent = 'Hz (estimated) - collecting samples';
                els.interval.textContent = med.toFixed(2) + ' ms';
            }

            if (state.windowStart !== null && now !== null && now - state.windowStart >= FPS_WINDOW_MS && state.windowFrames.length >= 2) {
                var firstInWin = state.windowFrames[0];
                var lastInWin = state.windowFrames[state.windowFrames.length - 1];
                var spanMs = lastInWin - firstInWin;
                if (spanMs > 0) {
                    // Use exact (N - 1) intervals over spanMs to eliminate the N vs N+1 fencepost flicker.
                    var rawFps = (state.windowFrames.length - 1) * 1000 / spanMs;
                    state.emaFps = state.emaFps === null ? rawFps : (state.emaFps * 0.72 + rawFps * 0.28);

                    // Check if any recent interval dropped a frame (> 1.45x median interval).
                    var recentCount = Math.min(state.intervals.length, Math.max(15, Math.round(rawFps * 0.5)));
                    var hasRecentDrop = false;
                    if (med) {
                        for (var i = state.intervals.length - recentCount; i < state.intervals.length; i++) {
                            if (i >= 0 && state.intervals[i] > med * 1.45) {
                                hasRecentDrop = true;
                                break;
                            }
                        }
                    }

                    var displayFps = Math.round(state.emaFps);
                    if (snap && snap.snapped && !hasRecentDrop && Math.abs(state.emaFps - snap.value) / snap.value < 0.012) {
                        displayFps = snap.value;
                    }

                    els.current.textContent = String(displayFps);
                    if (state.minFps === null || displayFps < state.minFps) {
                        state.minFps = displayFps;
                    }
                    els.min.textContent = String(state.minFps);
                }

                var elapsed = now - state.activeStart;
                if (elapsed > 0) {
                    var avgRaw = state.activeFrames * 1000 / elapsed;
                    if (snap && snap.snapped && Math.abs(avgRaw - snap.value) < 0.35) {
                        avgRaw = snap.value;
                    }
                    els.avg.textContent = avgRaw.toFixed(1);
                }
            }
        }

        function onFrame(ts) {
            rafId = null;
            if (isHidden()) {
                return;
            }

            state.lastFrameAt = ts;
            state.stalled = false;
            if (state.activeStart === null) {
                state.activeStart = ts;
            }
            if (state.windowStart === null) {
                state.windowStart = ts;
            }

            if (state.lastTs !== null) {
                state.intervals.push(ts - state.lastTs);
                if (state.intervals.length > MAX_INTERVALS) {
                    state.intervals.shift();
                }
                state.activeFrames++;
            }
            state.lastTs = ts;

            state.windowFrames.push(ts);
            while (state.windowFrames.length && ts - state.windowFrames[0] > FPS_WINDOW_MS) {
                state.windowFrames.shift();
            }

            setStatus('Measuring', 'measuring');
            render();
            rafId = window.requestAnimationFrame(onFrame);
        }

        function start() {
            if (rafId === null && !isHidden()) {
                state.lastTs = null;
                state.windowFrames = [];
                state.windowStart = null;
                state.activeStart = null;
                state.activeFrames = 0;
                state.lastFrameAt = window.performance.now();
                setStatus('Measuring', 'measuring');
                rafId = window.requestAnimationFrame(onFrame);
            }
        }

        function stop() {
            if (rafId !== null) {
                window.cancelAnimationFrame(rafId);
                rafId = null;
            }
        }

        function clearReadout() {
            els.hz.textContent = '--';
            els.note.textContent = 'Hz (estimated)';
            els.interval.textContent = '--';
            els.samples.textContent = '0';
            els.current.textContent = '--';
            els.min.textContent = '--';
            els.avg.textContent = '--';
            els.throttle.hidden = true;
        }

        function onVisibilityChange() {
            if (isHidden()) {
                // Frames in a background tab are throttled by the browser, so drop this segment.
                stop();
                state = freshState();
                clearReadout();
                setStatus('Paused while the tab is in the background', 'paused');
            } else {
                stop();
                clearReadout();
                state = freshState();
                start();
            }
        }

        function watchdog() {
            if (isHidden() || state.lastFrameAt === null) {
                return;
            }
            var now = window.performance.now();
            if (now - state.lastFrameAt > STALL_MS) {
                state.stalled = true;
                els.throttle.hidden = false;
            }
        }

        els.reset.addEventListener('click', function () {
            if (window.ScreenSizeAnalytics && typeof window.ScreenSizeAnalytics.track === 'function') {
                window.ScreenSizeAnalytics.track('screen_test_started', {
                    tool_action: 'restart',
                    result_type: 'refresh_rate'
                });
            }
            stop();
            clearReadout();
            state = freshState();
            start();
        });

        document.addEventListener('visibilitychange', onVisibilityChange);
        watchdogId = window.setInterval(watchdog, 500);
        window.addEventListener('pagehide', function () {
            stop();
            window.clearInterval(watchdogId);
        });

        clearReadout();
        if (isHidden()) {
            setStatus('Paused while the tab is in the background', 'paused');
        } else {
            start();
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
