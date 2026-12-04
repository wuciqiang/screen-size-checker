/**
 * Touch Screen Test: Dead-Zone Grid Scan, Multi-Touch Counter & Drawing Pad,
 * and 30-Second Ghost Touch Detector.
 */
(function () {
    'use strict';

    var CELL_TARGET_PX = 44;
    var GHOST_DURATION_MS = 30000;
    var FINGER_COLORS = [
        '#2563eb', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6',
        '#06b6d4', '#ef4444', '#84cc16', '#f97316', '#14b8a6'
    ];

    function init() {
        var root = document.querySelector('[data-touch-screen-test]');
        if (!root) {
            return;
        }

        var els = {
            activeTouches: root.querySelector('[data-tst="active-touches"]'),
            maxTouches: root.querySelector('[data-tst="max-touches"]'),
            reportedMax: root.querySelector('[data-tst="reported-max"]'),
            reportedMaxInline: root.querySelector('[data-tst="reported-max-inline"]'),
            gridCleared: root.querySelector('[data-tst="grid-cleared"]'),
            lastCoords: root.querySelector('[data-tst="last-coords"]'),
            gridStatus: root.querySelector('[data-tst="grid-status"]'),
            multiStatus: root.querySelector('[data-tst="multi-status"]'),
            ghostStatus: root.querySelector('[data-tst="ghost-status"]'),
            gridWrap: root.querySelector('[data-tst="grid-wrap"]'),
            gridCanvas: root.querySelector('#tst-grid-canvas'),
            multiCanvas: root.querySelector('#tst-multi-canvas'),
            fsExit: root.querySelector('[data-tst-action="exit-fullscreen"]'),
            ghostZone: root.querySelector('[data-tst="ghost-zone"]'),
            ghostTimer: root.querySelector('[data-tst="ghost-timer"]'),
            ghostPrompt: root.querySelector('[data-tst="ghost-prompt"]'),
            ghostVerdict: root.querySelector('[data-tst="ghost-verdict"]'),
            ghostLog: root.querySelector('[data-tst="ghost-log"]')
        };

        var reportedMaxPoints = typeof navigator.maxTouchPoints === 'number'
            ? navigator.maxTouchPoints
            : 0;
        els.reportedMax.textContent = String(reportedMaxPoints);
        if (els.reportedMaxInline) {
            els.reportedMaxInline.textContent = String(reportedMaxPoints);
        }

        var state = {
            mode: 'grid',
            maxSimultaneous: 0,
            activePointers: new Map(),
            cols: 0,
            rows: 0,
            clearedCells: new Set(),
            gridTrails: [],
            isGridFullscreen: false,
            multiTrails: [],
            ghostRunning: false,
            ghostStartTs: 0,
            ghostRaf: null,
            ghostHits: 0
        };

        function trackTouchEvent(eventName, action, resultType, options) {
            if (!window.ScreenSizeAnalytics || typeof window.ScreenSizeAnalytics.track !== 'function') {
                return;
            }
            window.ScreenSizeAnalytics.track(eventName, {
                tool_action: action,
                result_type: resultType
            }, options);
        }

        function isDarkTheme() {
            return document.documentElement.getAttribute('data-theme') === 'dark';
        }

        function updateReadout(x, y) {
            var activeCount = state.activePointers.size;
            if (activeCount > state.maxSimultaneous) {
                state.maxSimultaneous = activeCount;
            }
            els.activeTouches.textContent = String(activeCount);
            els.maxTouches.textContent = String(state.maxSimultaneous);
            if (typeof x === 'number' && typeof y === 'number') {
                els.lastCoords.textContent = Math.round(x) + ', ' + Math.round(y);
            }
        }

        // --- Tab switching ---
        var tabs = root.querySelectorAll('[data-tst-mode]');
        var panels = root.querySelectorAll('[data-tst-panel]');

        function switchMode(mode) {
            state.mode = mode;
            tabs.forEach(function (tab) {
                var active = tab.getAttribute('data-tst-mode') === mode;
                tab.classList.toggle('is-active', active);
                tab.setAttribute('aria-selected', active ? 'true' : 'false');
                tab.setAttribute('tabindex', active ? '0' : '-1');
            });
            panels.forEach(function (panel) {
                panel.hidden = panel.getAttribute('data-tst-panel') !== mode;
            });
            if (mode === 'grid') {
                resizeGridCanvas(false);
            } else if (mode === 'multitouch') {
                resizeMultiCanvas();
            }
        }

        tabs.forEach(function (tab) {
            tab.addEventListener('click', function () {
                var targetMode = tab.getAttribute('data-tst-mode');
                switchMode(targetMode);
                if (targetMode) {
                    trackTouchEvent('screen_test_started', 'switch_mode', targetMode, {
                        onceKey: 'touch_screen_test:mode:' + targetMode
                    });
                }
            });
        });

        // --- Mode 1: Dead-Zone Grid Scan ---
        var gridCtx = els.gridCanvas.getContext('2d');

        function updateGridStatus() {
            var total = state.cols * state.rows;
            var cleared = state.clearedCells.size;
            var pct = total > 0 ? Math.round((cleared / total) * 100) : 0;
            els.gridCleared.textContent = cleared + ' / ' + total + ' (' + pct + '%)';

            if (total > 0 && cleared >= total) {
                els.gridStatus.textContent = 'All cells responsive — 0 dead zones detected';
                els.gridStatus.className = 'tst-badge is-pass';
                trackTouchEvent('screen_test_completed', 'grid_cleared', 'dead_zone_grid', {
                    onceKey: 'touch_screen_test:grid_completed'
                });
            } else {
                var remaining = Math.max(0, total - cleared);
                els.gridStatus.textContent = remaining + ' cells remaining';
                els.gridStatus.className = 'tst-badge';
            }
        }

        function resizeGridCanvas(resetCleared) {
            var rect = els.gridWrap.getBoundingClientRect();
            var w = Math.max(240, Math.floor(rect.width));
            var h = Math.max(240, Math.floor(rect.height));
            var dpr = Math.min(window.devicePixelRatio || 1, 2);

            els.gridCanvas.width = Math.floor(w * dpr);
            els.gridCanvas.height = Math.floor(h * dpr);
            gridCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

            var newCols = Math.max(4, Math.floor(w / CELL_TARGET_PX));
            var newRows = Math.max(4, Math.floor(h / CELL_TARGET_PX));
            if (resetCleared || newCols !== state.cols || newRows !== state.rows) {
                state.cols = newCols;
                state.rows = newRows;
                state.clearedCells.clear();
                state.gridTrails = [];
            }
            updateGridStatus();
            drawGrid();
        }

        function drawGrid() {
            var rect = els.gridWrap.getBoundingClientRect();
            var w = Math.max(240, Math.floor(rect.width));
            var h = Math.max(240, Math.floor(rect.height));
            var dark = state.isGridFullscreen || isDarkTheme();

            gridCtx.clearRect(0, 0, w, h);
            gridCtx.fillStyle = dark ? '#0b0c0f' : '#f8fafc';
            gridCtx.fillRect(0, 0, w, h);

            var cellW = w / state.cols;
            var cellH = h / state.rows;

            for (var r = 0; r < state.rows; r++) {
                for (var c = 0; c < state.cols; c++) {
                    var key = r + ',' + c;
                    var x = c * cellW;
                    var y = r * cellH;
                    if (state.clearedCells.has(key)) {
                        gridCtx.fillStyle = '#10b981';
                        gridCtx.fillRect(x + 1, y + 1, cellW - 2, cellH - 2);
                    } else {
                        gridCtx.strokeStyle = dark ? '#27272a' : '#d4d4d8';
                        gridCtx.lineWidth = 1;
                        gridCtx.strokeRect(x + 0.5, y + 0.5, cellW - 1, cellH - 1);
                    }
                }
            }

            // Draw recent touch trail
            if (state.gridTrails.length > 1) {
                gridCtx.strokeStyle = 'rgba(37, 99, 235, 0.85)';
                gridCtx.lineWidth = 3;
                gridCtx.lineCap = 'round';
                gridCtx.lineJoin = 'round';
                gridCtx.beginPath();
                for (var i = 0; i < state.gridTrails.length; i++) {
                    var pt = state.gridTrails[i];
                    if (i === 0 || pt.breakLine) {
                        gridCtx.moveTo(pt.x, pt.y);
                    } else {
                        gridCtx.lineTo(pt.x, pt.y);
                    }
                }
                gridCtx.stroke();
            }

            // Draw active touch rings
            state.activePointers.forEach(function (pt) {
                gridCtx.beginPath();
                gridCtx.arc(pt.x, pt.y, 18, 0, Math.PI * 2);
                gridCtx.strokeStyle = '#ffffff';
                gridCtx.lineWidth = 2.5;
                gridCtx.stroke();
            });
        }

        function markGridCellAt(clientX, clientY) {
            var rect = els.gridCanvas.getBoundingClientRect();
            var x = clientX - rect.left;
            var y = clientY - rect.top;
            if (x < 0 || y < 0 || x >= rect.width || y >= rect.height) {
                return null;
            }
            var col = Math.min(state.cols - 1, Math.max(0, Math.floor((x / rect.width) * state.cols)));
            var row = Math.min(state.rows - 1, Math.max(0, Math.floor((y / rect.height) * state.rows)));
            var key = row + ',' + col;
            if (!state.clearedCells.has(key)) {
                state.clearedCells.add(key);
                if (state.clearedCells.size === 1) {
                    trackTouchEvent('screen_test_started', 'grid_scan', 'dead_zone_grid', {
                        onceKey: 'touch_screen_test:grid_started'
                    });
                }
                updateGridStatus();
            }
            return { x: x, y: y };
        }

        function setGridFullscreen(enable) {
            state.isGridFullscreen = enable;
            els.gridWrap.classList.toggle('is-fullscreen', enable);
            els.fsExit.hidden = !enable;
            if (enable) {
                if (els.gridWrap.requestFullscreen) {
                    els.gridWrap.requestFullscreen().catch(function () {});
                }
            } else if (document.fullscreenElement) {
                document.exitFullscreen().catch(function () {});
            }
            window.requestAnimationFrame(function () {
                resizeGridCanvas(true);
            });
        }

        document.addEventListener('fullscreenchange', function () {
            if (!document.fullscreenElement && state.isGridFullscreen) {
                state.isGridFullscreen = false;
                els.gridWrap.classList.remove('is-fullscreen');
                els.fsExit.hidden = true;
                resizeGridCanvas(true);
            }
        });

        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && state.isGridFullscreen) {
                setGridFullscreen(false);
            }
        });

        root.querySelector('[data-tst-action="reset-grid"]').addEventListener('click', function () {
            resizeGridCanvas(true);
        });
        root.querySelector('[data-tst-action="fullscreen-grid"]').addEventListener('click', function () {
            setGridFullscreen(true);
        });
        els.fsExit.addEventListener('click', function () {
            setGridFullscreen(false);
        });

        // Pointer events on Grid Canvas
        els.gridCanvas.addEventListener('pointerdown', function (e) {
            e.preventDefault();
            if (els.gridCanvas.setPointerCapture) {
                try { els.gridCanvas.setPointerCapture(e.pointerId); } catch (_) {}
            }
            var pt = markGridCellAt(e.clientX, e.clientY);
            if (pt) {
                state.activePointers.set(e.pointerId, pt);
                state.gridTrails.push({ x: pt.x, y: pt.y, breakLine: true });
                if (state.gridTrails.length > 400) {
                    state.gridTrails.shift();
                }
                updateReadout(pt.x, pt.y);
                drawGrid();
            }
        });

        els.gridCanvas.addEventListener('pointermove', function (e) {
            if (!state.activePointers.has(e.pointerId)) {
                return;
            }
            e.preventDefault();
            var pt = markGridCellAt(e.clientX, e.clientY);
            if (pt) {
                state.activePointers.set(e.pointerId, pt);
                state.gridTrails.push({ x: pt.x, y: pt.y, breakLine: false });
                if (state.gridTrails.length > 400) {
                    state.gridTrails.shift();
                }
                updateReadout(pt.x, pt.y);
                drawGrid();
            }
        });

        function releaseGridPointer(e) {
            if (state.activePointers.has(e.pointerId)) {
                state.activePointers.delete(e.pointerId);
                updateReadout();
                drawGrid();
            }
        }
        els.gridCanvas.addEventListener('pointerup', releaseGridPointer);
        els.gridCanvas.addEventListener('pointercancel', releaseGridPointer);

        // --- Mode 2: Multi-Touch Counter & Drawing Pad ---
        var multiCtx = els.multiCanvas.getContext('2d');

        function resizeMultiCanvas() {
            var wrap = els.multiCanvas.parentElement;
            var rect = wrap.getBoundingClientRect();
            var w = Math.max(240, Math.floor(rect.width));
            var h = Math.max(240, Math.floor(rect.height));
            var dpr = Math.min(window.devicePixelRatio || 1, 2);

            els.multiCanvas.width = Math.floor(w * dpr);
            els.multiCanvas.height = Math.floor(h * dpr);
            multiCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
            drawMulti();
        }

        function getColorForPointer(pointerId) {
            return FINGER_COLORS[Math.abs(pointerId) % FINGER_COLORS.length];
        }

        function drawMulti() {
            var wrap = els.multiCanvas.parentElement;
            var rect = wrap.getBoundingClientRect();
            var w = Math.max(240, Math.floor(rect.width));
            var h = Math.max(240, Math.floor(rect.height));
            var dark = isDarkTheme();

            multiCtx.clearRect(0, 0, w, h);
            multiCtx.fillStyle = dark ? '#0b0c0f' : '#f8fafc';
            multiCtx.fillRect(0, 0, w, h);

            // Subtle crosshairs
            multiCtx.strokeStyle = dark ? '#1f2937' : '#e5e7eb';
            multiCtx.lineWidth = 1;
            multiCtx.beginPath();
            multiCtx.moveTo(w / 2, 0);
            multiCtx.lineTo(w / 2, h);
            multiCtx.moveTo(0, h / 2);
            multiCtx.lineTo(w, h / 2);
            multiCtx.stroke();

            // Draw stored trails
            state.multiTrails.forEach(function (trail) {
                if (trail.points.length < 2) {
                    return;
                }
                multiCtx.strokeStyle = trail.color;
                multiCtx.lineWidth = 3;
                multiCtx.lineCap = 'round';
                multiCtx.lineJoin = 'round';
                multiCtx.beginPath();
                trail.points.forEach(function (pt, idx) {
                    if (idx === 0) {
                        multiCtx.moveTo(pt.x, pt.y);
                    } else {
                        multiCtx.lineTo(pt.x, pt.y);
                    }
                });
                multiCtx.stroke();
            });

            // Draw active finger halos + info
            var index = 0;
            state.activePointers.forEach(function (pt, id) {
                index++;
                var color = getColorForPointer(id);
                var radius = pt.radius ? Math.max(24, Math.min(54, pt.radius)) : 30;

                multiCtx.beginPath();
                multiCtx.arc(pt.x, pt.y, radius, 0, Math.PI * 2);
                multiCtx.fillStyle = color + '33';
                multiCtx.fill();
                multiCtx.strokeStyle = color;
                multiCtx.lineWidth = 3;
                multiCtx.stroke();

                var label = '#' + index + ' (' + Math.round(pt.x) + ',' + Math.round(pt.y) + ')';
                if (typeof pt.pressure === 'number' && pt.pressure > 0 && pt.pressure !== 0.5) {
                    label += ' p:' + pt.pressure.toFixed(2);
                }
                multiCtx.font = '600 12px system-ui, sans-serif';
                multiCtx.fillStyle = dark ? '#fafafa' : '#09090b';
                multiCtx.fillText(label, pt.x + radius + 6, pt.y + 4);
            });

            els.multiStatus.textContent = state.activePointers.size + ' active | Peak: ' + state.maxSimultaneous + ' / ' + reportedMaxPoints + ' reported';
        }

        function getMultiPoint(e) {
            var rect = els.multiCanvas.getBoundingClientRect();
            return {
                x: e.clientX - rect.left,
                y: e.clientY - rect.top,
                pressure: e.pressure,
                radius: (e.width && e.height) ? Math.max(e.width, e.height) / 2 : 0
            };
        }

        els.multiCanvas.addEventListener('pointerdown', function (e) {
            e.preventDefault();
            if (els.multiCanvas.setPointerCapture) {
                try { els.multiCanvas.setPointerCapture(e.pointerId); } catch (_) {}
            }
            var pt = getMultiPoint(e);
            state.activePointers.set(e.pointerId, pt);
            trackTouchEvent('screen_test_started', 'multitouch_touch', 'multitouch', {
                onceKey: 'touch_screen_test:multi_started'
            });
            var trail = { id: e.pointerId, color: getColorForPointer(e.pointerId), points: [pt] };
            state.multiTrails.push(trail);
            if (state.multiTrails.length > 40) {
                state.multiTrails.shift();
            }
            updateReadout(pt.x, pt.y);
            drawMulti();
        });

        els.multiCanvas.addEventListener('pointermove', function (e) {
            if (!state.activePointers.has(e.pointerId)) {
                return;
            }
            e.preventDefault();
            var pt = getMultiPoint(e);
            state.activePointers.set(e.pointerId, pt);
            trackTouchEvent('screen_test_started', 'multitouch_touch', 'multitouch', {
                onceKey: 'touch_screen_test:multi_started'
            });
            for (var i = state.multiTrails.length - 1; i >= 0; i--) {
                if (state.multiTrails[i].id === e.pointerId) {
                    state.multiTrails[i].points.push(pt);
                    if (state.multiTrails[i].points.length > 250) {
                        state.multiTrails[i].points.shift();
                    }
                    break;
                }
            }
            updateReadout(pt.x, pt.y);
            drawMulti();
        });

        function releaseMultiPointer(e) {
            if (state.activePointers.has(e.pointerId)) {
                state.activePointers.delete(e.pointerId);
                updateReadout();
                drawMulti();
            }
        }
        els.multiCanvas.addEventListener('pointerup', releaseMultiPointer);
        els.multiCanvas.addEventListener('pointercancel', releaseMultiPointer);

        root.querySelector('[data-tst-action="clear-multi"]').addEventListener('click', function () {
            state.multiTrails = [];
            drawMulti();
        });

        // --- Mode 3: 30-Second Ghost Touch Detector ---
        function resetGhostTest() {
            state.ghostRunning = false;
            state.ghostHits = 0;
            if (state.ghostRaf) {
                window.cancelAnimationFrame(state.ghostRaf);
                state.ghostRaf = null;
            }
            els.ghostZone.classList.remove('is-running', 'is-pass', 'is-fail');
            els.ghostTimer.textContent = '30.0s';
            els.ghostStatus.textContent = 'Hands-off check: 30s remaining';
            els.ghostStatus.className = 'tst-badge';
            els.ghostPrompt.textContent = 'Press Start, then take your hands off the screen for 30 seconds.';
            els.ghostVerdict.hidden = true;
            els.ghostVerdict.textContent = '';
            els.ghostVerdict.className = 'tst-ghost-verdict';
            els.ghostLog.innerHTML = '';
        }

        function finishGhostTest() {
            state.ghostRunning = false;
            if (state.ghostRaf) {
                window.cancelAnimationFrame(state.ghostRaf);
                state.ghostRaf = null;
            }
            els.ghostZone.classList.remove('is-running');
            els.ghostTimer.textContent = '0.0s';
            els.ghostVerdict.hidden = false;

            if (state.ghostHits === 0) {
                els.ghostZone.classList.add('is-pass');
                els.ghostStatus.textContent = '0 phantom touches in 30s — pass';
                els.ghostStatus.className = 'tst-badge is-pass';
                els.ghostVerdict.textContent = '0 phantom touches in 30s — pass';
                els.ghostVerdict.className = 'tst-ghost-verdict is-pass';
                trackTouchEvent('screen_test_completed', 'ghost_complete', 'ghost_pass');
            } else {
                els.ghostZone.classList.add('is-fail');
                els.ghostStatus.textContent = state.ghostHits + ' ghost touch(es) detected';
                els.ghostStatus.className = 'tst-badge is-fail';
                els.ghostVerdict.textContent = 'Ghost touch detected (check charger/cable interference or screen protector)';
                els.ghostVerdict.className = 'tst-ghost-verdict is-fail';
                trackTouchEvent('screen_test_completed', 'ghost_complete', 'ghost_detected');
            }
        }

        function tickGhostTest(now) {
            if (!state.ghostRunning) {
                return;
            }
            var elapsed = now - state.ghostStartTs;
            var remaining = Math.max(0, GHOST_DURATION_MS - elapsed);
            els.ghostTimer.textContent = (remaining / 1000).toFixed(1) + 's';
            els.ghostStatus.textContent = 'Monitoring... ' + Math.ceil(remaining / 1000) + 's left';

            if (remaining <= 0) {
                finishGhostTest();
                return;
            }
            state.ghostRaf = window.requestAnimationFrame(tickGhostTest);
        }

        function startGhostTest() {
            resetGhostTest();
            state.ghostRunning = true;
            state.ghostStartTs = performance.now();
            trackTouchEvent('screen_test_started', 'ghost_start', 'ghost_touch');
            els.ghostZone.classList.add('is-running');
            els.ghostPrompt.textContent = 'Do not touch the screen. Monitoring for phantom inputs...';
            state.ghostRaf = window.requestAnimationFrame(tickGhostTest);
        }

        function recordGhostHit(clientX, clientY) {
            if (!state.ghostRunning) {
                return;
            }
            state.ghostHits++;
            var rect = els.ghostZone.getBoundingClientRect();
            var x = Math.round(clientX - rect.left);
            var y = Math.round(clientY - rect.top);
            var elapsedSec = ((performance.now() - state.ghostStartTs) / 1000).toFixed(2);

            updateReadout(x, y);
            els.ghostZone.classList.add('is-fail');
            els.ghostVerdict.hidden = false;
            els.ghostVerdict.className = 'tst-ghost-verdict is-fail';
            els.ghostVerdict.textContent = 'Ghost touch detected (check charger/cable interference or screen protector)';

            var li = document.createElement('li');
            li.textContent = 't+' + elapsedSec + 's — Phantom touch at (' + x + ', ' + y + ')';
            els.ghostLog.prepend(li);
        }

        els.ghostZone.addEventListener('pointerdown', function (e) {
            if (state.ghostRunning) {
                e.preventDefault();
                recordGhostHit(e.clientX, e.clientY);
            }
        });

        root.querySelector('[data-tst-action="start-ghost"]').addEventListener('click', startGhostTest);
        root.querySelector('[data-tst-action="reset-ghost"]').addEventListener('click', resetGhostTest);

        window.addEventListener('resize', function () {
            if (state.mode === 'grid') {
                resizeGridCanvas(false);
            } else if (state.mode === 'multitouch') {
                resizeMultiCanvas();
            }
        });

        window.addEventListener('pagehide', function () {
            if (state.ghostRaf) {
                window.cancelAnimationFrame(state.ghostRaf);
                state.ghostRaf = null;
            }
            state.ghostRunning = false;
        });

        // Initial render
        resizeGridCanvas(true);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
