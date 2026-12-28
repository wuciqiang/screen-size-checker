/**
 * 简化版 Screen Size Comparison Tool
 */

console.log('Simplified screen comparison script loaded!');

// 检查DOM状态
function checkDOMState() {
    console.log('🔍 DOM readyState:', document.readyState);
    console.log('🔍 Compare button exists:', !!document.getElementById('compare-btn'));
    return document.readyState === 'complete' || document.readyState === 'interactive';
}

console.log('🔍 Initial DOM check:', checkDOMState());

// 多种方式确保DOM加载完成
function initializeComparison() {
    console.log('🚀 Initializing comparison tool...');
    console.log('🔍 Final DOM check:', checkDOMState());

    // 常量
    var CM_PER_INCH = 2.54;
    var OFFLINE_EN_FALLBACKS = {
        '更小': 'smaller',
        '更大': 'larger',
        '对角线': 'Diagonal',
        '宽': 'W',
        '高': 'H',
        '面积': 'Area',
        '对角线差异': 'Diagonal difference',
        '宽度差异': 'Width difference',
        '高度差异': 'Height difference',
        '面积差异': 'Area difference',
        '已复制链接!': 'Link copied!'
    };
    var OFFLINE_JA_FALLBACKS = {
        '更小': '小さい',
        '更大': '大きい',
        '对角线': '対角',
        '宽': '幅',
        '高': '高さ',
        '面积': '面積',
        '对角线差异': '対角線の差',
        '宽度差异': '幅の差',
        '高度差异': '高さの差',
        '面积差异': '面積の差',
        '已复制链接!': '比較リンクをコピーしました！'
    };
    var COMPARE_UI_STRINGS = {
        en: {
            copyLink: 'Copy Link',
            copiedLink: 'Link copied',
            editScreens: 'Edit screens',
            invalidNotice: 'Some shared link values were invalid. Showing the default 24" vs 27" comparison.',
            manualCopyHint: 'Clipboard access was blocked. Copy this link manually:'
        },
        zh: {
            copyLink: '复制链接',
            copiedLink: '链接已复制',
            editScreens: '修改屏幕尺寸',
            invalidNotice: '分享链接中的部分参数无效，已显示默认的 24" 与 27" 对比。',
            manualCopyHint: '浏览器未授权剪贴板，请手动复制下方链接：'
        },
        de: {
            copyLink: 'Link kopieren',
            copiedLink: 'Link kopiert',
            editScreens: 'Bildschirme ändern',
            invalidNotice: 'Einige Link-Parameter waren ungültig. Es wird der Standardvergleich 24" vs. 27" angezeigt.',
            manualCopyHint: 'Zugriff auf die Zwischenablage blockiert. Link manuell kopieren:'
        },
        es: {
            copyLink: 'Copiar Enlace',
            copiedLink: 'Enlace copiado',
            editScreens: 'Editar pantallas',
            invalidNotice: 'Algunos parámetros del enlace no son válidos. Se muestra la comparación predeterminada de 24" vs 27".',
            manualCopyHint: 'El portapapeles está bloqueado. Copia este enlace manualmente:'
        },
        pt: {
            copyLink: 'Copiar Link',
            copiedLink: 'Link copiado',
            editScreens: 'Editar telas',
            invalidNotice: 'Alguns parâmetros do link são inválidos. Exibindo a comparação padrão de 24" vs 27".',
            manualCopyHint: 'Acesso à área de transferência bloqueado. Copie este link manualmente:'
        },
        fr: {
            copyLink: 'Copier le lien',
            copiedLink: 'Lien copié',
            editScreens: 'Modifier les écrans',
            invalidNotice: 'Certains paramètres du lien sont invalides. Affichage de la comparaison par défaut 24" vs 27".',
            manualCopyHint: 'Accès au presse-papiers bloqué. Copiez ce lien manuellement :'
        },
        ja: {
            copyLink: '比較URLをコピー',
            copiedLink: 'リンクをコピーしました！',
            editScreens: '画面サイズを変更',
            invalidNotice: '共有リンクの一部パラメータが無効なため、既定の 24インチと27インチの比較を表示しています。',
            manualCopyHint: 'クリップボードへのアクセスが制限されています。下のURLを手動でコピーしてください：'
        }
    };
    var COMPARE_PARAM_KEYS = ['a1', 'a2', 'cw1', 'ch1', 'cw2', 'ch2', 's1', 's2', 'u1', 'u2', 'unit', 'compare'];
    var DEFAULT_COMPARE_STATE = {
        a1: '16x9',
        cw1: '16',
        ch1: '9',
        s1: '24',
        u1: 'inches',
        a2: '16x9',
        cw2: '16',
        ch2: '9',
        s2: '27',
        u2: 'inches'
    };
    var SHARED_SESSIONS_STORAGE_KEY = 'ssc_compare_shared_sessions';
    var currentUnit = 'inches';
    var lastCalculatedDisplay1 = null;
    var lastCalculatedDisplay2 = null;
    var shouldTrackComparison = false;
    var sharedSessionId = null;
    var hasValidSharedEntry = false;
    var sharedEntrySource = 'external';
    var initialSharedSignature = '';
    var lastSyncedSignature = '';
    var hasTrackedSharedOpen = false;
    var hasTrackedSharedEdit = false;
    var pendingSharedOpen = false;
    var pendingSharedEdit = false;
    var consentListenersBound = false;
    var copyRequestToken = 0;
    var quickActionBar = null;
    var quickCopyBtn = null;
    var quickEditBtn = null;
    var statusNoticeEl = null;
    var manualCopyBoxEl = null;
    var manualCopyInputEl = null;
    var copyFeedbackTimers = new WeakMap();

    // 获取必要的DOM元素
    var compareBtn = document.getElementById('compare-btn');
    if (compareBtn && compareBtn.dataset.initialized === 'true') {
        console.log('Comparison tool already initialized');
        return;
    }
    var comparisonResults = document.getElementById('comparison-results');
    var aspect1Select = document.getElementById('aspect1-select');
    var aspect2Select = document.getElementById('aspect2-select');
    var customRatio1 = document.getElementById('custom-ratio1');
    var customRatio2 = document.getElementById('custom-ratio2');
    var customWidth1 = document.getElementById('custom-width1');
    var customHeight1 = document.getElementById('custom-height1');
    var customWidth2 = document.getElementById('custom-width2');
    var customHeight2 = document.getElementById('custom-height2');
    var size1Input = document.getElementById('size1-input');
    var size2Input = document.getElementById('size2-input');
    var unit1Select = document.getElementById('unit1-select');
    var unit2Select = document.getElementById('unit2-select');
    var unitInches = document.getElementById('unit-inches');
    var unitCm = document.getElementById('unit-cm');
    var comparisonTitle = document.getElementById('comparison-title');
    var comparisonVisual = document.getElementById('comparison-visual');
    var presetButtons = document.querySelectorAll('[data-compare-preset]');
    var themeObserver = null;

    function getCanvasTextColor() {
        var element = comparisonVisual || document.body;
        // Read the theme token directly: inherited color can still be transitioning.
        var color = element ? window.getComputedStyle(element).getPropertyValue('--text-primary').trim() : '';
        return color || '#000';
    }

    if (window.MutationObserver) {
        themeObserver = new MutationObserver(function() {
            if (lastCalculatedDisplay1 && lastCalculatedDisplay2) {
                updateVisual(lastCalculatedDisplay1, lastCalculatedDisplay2);
            }
        });
        themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme'] });
        if (document.body) themeObserver.observe(document.body, { attributes: true, attributeFilter: ['class', 'data-theme'] });
    }

    // 表格元素
    var display1Header = document.getElementById('display1-header');
    var display2Header = document.getElementById('display2-header');
    var comparison1Header = document.getElementById('comparison1-header');
    var comparison2Header = document.getElementById('comparison2-header');
    var width1Cell = document.getElementById('width1');
    var width2Cell = document.getElementById('width2');
    var height1Cell = document.getElementById('height1');
    var height2Cell = document.getElementById('height2');
    var area1Cell = document.getElementById('area1');
    var area2Cell = document.getElementById('area2');
    var as4x3_1Cell = document.getElementById('as-4x3-1');
    var as4x3_2Cell = document.getElementById('as-4x3-2');
    var as16x9_1Cell = document.getElementById('as-16x9-1');
    var as16x9_2Cell = document.getElementById('as-16x9-2');
    var as235x1_1Cell = document.getElementById('as-235x1-1');
    var as235x1_2Cell = document.getElementById('as-235x1-2');
    var compActual1Cell = document.getElementById('comp-actual1');
    var compActual2Cell = document.getElementById('comp-actual2');
    var comp4x3_1Cell = document.getElementById('comp-4x3-1');
    var comp4x3_2Cell = document.getElementById('comp-4x3-2');
    var comp16x9_1Cell = document.getElementById('comp-16x9-1');
    var comp16x9_2Cell = document.getElementById('comp-16x9-2');
    var comp235x1_1Cell = document.getElementById('comp-235x1-1');
    var comp235x1_2Cell = document.getElementById('comp-235x1-2');

    console.log('Compare button in simplified script:', compareBtn);
    console.log('🔍 Debug info:', {
        compareBtn: !!compareBtn,
        comparisonResults: !!comparisonResults,
        aspect1Select: !!aspect1Select,
        aspect2Select: !!aspect2Select,
        size1Input: !!size1Input,
        size2Input: !!size2Input
    });

    function invalidateCopyFallback() {
        copyRequestToken += 1;
        hideManualCopyFallback();
    }

    // Instant live redraw when inputs/selects change (separates re-render recovery from URL sync)
    function applyLiveComparisonUpdate(pushHistory) {
        if (!validateComparisonInputs(false)) {
            invalidateCopyFallback();
            return;
        }
        var nextSig = getCurrentComparisonSignature();
        if (!nextSig) return;
        var resultsHidden = !!(comparisonResults && !comparisonResults.classList.contains('visible'));
        var sigChanged = nextSig !== lastSyncedSignature;
        if (!sigChanged && !resultsHidden) {
            return;
        }
        invalidateCopyFallback();
        if (sigChanged) {
            clearInvalidNotice();
        }
        if (compareDisplays()) {
            lastSyncedSignature = nextSig;
            if (sigChanged) {
                updateURLWithCurrentState(true, !!pushHistory);
                trackSharedReceiverEditIfNeeded();
            }
        }
    }

    var scheduleLiveCompare = debounce(function() {
        applyLiveComparisonUpdate(false);
    }, 120);

    // 处理"Other"选项的显示/隐藏
    if (aspect1Select) {
        aspect1Select.addEventListener('change', function() {
            scheduleLiveCompare.cancel();
            invalidateCopyFallback();
            if (this.value === 'custom' && customRatio1) {
                customRatio1.style.display = 'flex';
            } else if (customRatio1) {
                customRatio1.style.display = 'none';
            }
            applyLiveComparisonUpdate(false);
        });
    }

    if (aspect2Select) {
        aspect2Select.addEventListener('change', function() {
            scheduleLiveCompare.cancel();
            invalidateCopyFallback();
            if (this.value === 'custom' && customRatio2) {
                customRatio2.style.display = 'flex';
            } else if (customRatio2) {
                customRatio2.style.display = 'none';
            }
            applyLiveComparisonUpdate(false);
        });
    }

    [size1Input, size2Input, customWidth1, customHeight1, customWidth2, customHeight2].forEach(function(input) {
        if (!input) return;
        input.addEventListener('input', function() {
            invalidateCopyFallback();
            scheduleLiveCompare();
        });
        input.addEventListener('blur', function() {
            scheduleLiveCompare.cancel();
            applyLiveComparisonUpdate(false);
        });
    });
    [unit1Select, unit2Select].forEach(function(select) {
        if (select) {
            select.addEventListener('change', function() {
                scheduleLiveCompare.cancel();
                invalidateCopyFallback();
                applyLiveComparisonUpdate(false);
            });
        }
    });

    // 单位切换事件
    if (unitInches) {
        unitInches.addEventListener('click', function() {
            scheduleLiveCompare.cancel();
            if (currentUnit === 'inches') return;
            invalidateCopyFallback();
            clearInvalidNotice();
            switchUnit('inches', false, true);
        });
    }

    if (unitCm) {
        unitCm.addEventListener('click', function() {
            scheduleLiveCompare.cancel();
            if (currentUnit === 'cm') return;
            invalidateCopyFallback();
            clearInvalidNotice();
            switchUnit('cm', false, true);
        });
    }

    updateOutputUnitButtons();

    presetButtons.forEach(function(button) {
        button.addEventListener('click', function() {
            scheduleLiveCompare.cancel();
            invalidateCopyFallback();
            clearInvalidNotice();
            applyComparisonPreset(button);
            shouldTrackComparison = true;
            if (compareDisplays()) {
                lastSyncedSignature = getCurrentComparisonSignature();
                trackSharedReceiverEditIfNeeded();
                updateURLWithCurrentState(true, true);
            }
        });
    });

    // 比较按钮点击事件
    if (compareBtn) {
        console.log('✅ Found compare button, adding event listener');
        compareBtn.addEventListener('click', function(event) {
            console.log('🎯 Compare button clicked in simplified script!', event);
            console.log('📊 Button state:', {
                disabled: compareBtn.disabled,
                classList: compareBtn.classList.toString(),
                style: compareBtn.style.cssText
            });
            try {
                scheduleLiveCompare.cancel();
                invalidateCopyFallback();
                clearInvalidNotice();
                shouldTrackComparison = true;
                if (compareDisplays()) {
                    lastSyncedSignature = getCurrentComparisonSignature();
                    trackSharedReceiverEditIfNeeded();
                    updateURLWithCurrentState(true, true);
                }
                // 更新URL，以便分享
            } catch (error) {
                console.error('❌ Error in compareDisplays:', error);
            }
        });
        console.log('✅ Event listener added to compare button');
        compareBtn.dataset.initialized = 'true';
    } else {
        console.error('❌ Compare button not found! Available buttons:', 
            Array.from(document.querySelectorAll('button')).map(btn => ({
                id: btn.id,
                classList: btn.classList.toString(),
                text: btn.textContent.trim()
            })));
    }
    
    // 添加分享按钮事件监听
    var shareUrlBtn = document.getElementById('share-url-btn');
    if (shareUrlBtn) {
        shareUrlBtn.addEventListener('click', function() {
            copyCurrentUrlToClipboard(shareUrlBtn);
        });
    }

    // 添加社交媒体分享按钮事件监听
    var shareFacebookBtn = document.getElementById('share-facebook-btn');
    var shareTwitterBtn = document.getElementById('share-twitter-btn');
    var shareLinkedInBtn = document.getElementById('share-linkedin-btn');
    var sharePinterestBtn = document.getElementById('share-pinterest-btn');
    
    if (shareFacebookBtn) {
        shareFacebookBtn.addEventListener('click', function() {
            shareToSocialMedia('facebook');
        });
    }
    
    if (shareTwitterBtn) {
        shareTwitterBtn.addEventListener('click', function() {
            shareToSocialMedia('twitter');
        });
    }
    
    if (shareLinkedInBtn) {
        shareLinkedInBtn.addEventListener('click', function() {
            shareToSocialMedia('linkedin');
        });
    }
    
    if (sharePinterestBtn) {
        sharePinterestBtn.addEventListener('click', function() {
            shareToSocialMedia('pinterest');
        });
    }
    
    var i18nListenersBound = false;
    function rerenderVisibleComparison() {
        syncDynamicUILabels();
        if (lastCalculatedDisplay1 && lastCalculatedDisplay2 && comparisonResults && comparisonResults.classList.contains('visible')) {
            var comparison = calculateComparison(lastCalculatedDisplay1, lastCalculatedDisplay2);
            updateTitle(
                lastCalculatedDisplay1,
                lastCalculatedDisplay1.aspectRatio,
                lastCalculatedDisplay2,
                lastCalculatedDisplay2.aspectRatio,
                currentUnit
            );
            updateTables(lastCalculatedDisplay1, lastCalculatedDisplay2, comparison);
            updateVisual(lastCalculatedDisplay1, lastCalculatedDisplay2);
            updateReadoutStrip(lastCalculatedDisplay1, lastCalculatedDisplay2, comparison);
        }
    }
    function bindI18nListeners() {
        if (i18nListenersBound || !window.i18next || typeof window.i18next.on !== 'function') {
            return;
        }
        i18nListenersBound = true;
        window.i18next.on('initialized', rerenderVisibleComparison);
        window.i18next.on('loaded', rerenderVisibleComparison);
        window.i18next.on('languageChanged', rerenderVisibleComparison);
        rerenderVisibleComparison();
    }

    // 窗口大小变化时更新可视化
    window.addEventListener('resize', debounce(rerenderVisibleComparison, 250));

    function getCurrentLangCode() {
        var raw = ((document.documentElement && document.documentElement.lang) || 'en').toLowerCase().split('-')[0];
        return Object.prototype.hasOwnProperty.call(COMPARE_UI_STRINGS, raw) ? raw : 'en';
    }

    function getUiString(key) {
        var lang = getCurrentLangCode();
        var dict = COMPARE_UI_STRINGS[lang] || COMPARE_UI_STRINGS.en;
        return dict[key] || COMPARE_UI_STRINGS.en[key] || '';
    }

    function isJapanesePage() {
        return getCurrentLangCode() === 'ja';
    }

    function getDefaultOutputUnit() {
        return isJapanesePage() ? 'cm' : 'inches';
    }

    function setOutputUnitUI(unit) {
        if (unit !== 'inches' && unit !== 'cm') return;
        currentUnit = unit;
        if (unit === 'inches') {
            if (unitInches) unitInches.classList.add('active');
            if (unitCm) unitCm.classList.remove('active');
        } else {
            if (unitInches) unitInches.classList.remove('active');
            if (unitCm) unitCm.classList.add('active');
        }
        updateOutputUnitButtons();
    }

    function resetControlsToDefaults() {
        if (aspect1Select) aspect1Select.value = DEFAULT_COMPARE_STATE.a1;
        if (customWidth1) customWidth1.value = DEFAULT_COMPARE_STATE.cw1;
        if (customHeight1) customHeight1.value = DEFAULT_COMPARE_STATE.ch1;
        if (customRatio1) customRatio1.style.display = 'none';
        if (size1Input) size1Input.value = DEFAULT_COMPARE_STATE.s1;
        if (unit1Select) unit1Select.value = DEFAULT_COMPARE_STATE.u1;

        if (aspect2Select) aspect2Select.value = DEFAULT_COMPARE_STATE.a2;
        if (customWidth2) customWidth2.value = DEFAULT_COMPARE_STATE.cw2;
        if (customHeight2) customHeight2.value = DEFAULT_COMPARE_STATE.ch2;
        if (customRatio2) customRatio2.style.display = 'none';
        if (size2Input) size2Input.value = DEFAULT_COMPARE_STATE.s2;
        if (unit2Select) unit2Select.value = DEFAULT_COMPARE_STATE.u2;

        setOutputUnitUI(getDefaultOutputUnit());
    }

    function ensureDynamicUIElements() {
        var visualCard = document.querySelector('.compare-visual-card');
        if (visualCard && !quickActionBar) {
            quickActionBar = document.createElement('div');
            quickActionBar.id = 'compare-quick-actions';
            quickActionBar.className = 'compare-quick-actions';

            quickCopyBtn = document.createElement('button');
            quickCopyBtn.type = 'button';
            quickCopyBtn.id = 'compare-quick-copy-btn';
            quickCopyBtn.className = 'compare-quick-btn compare-quick-copy-btn';
            quickCopyBtn.addEventListener('click', function() {
                copyCurrentUrlToClipboard(quickCopyBtn);
            });

            quickEditBtn = document.createElement('button');
            quickEditBtn.type = 'button';
            quickEditBtn.id = 'compare-quick-edit-btn';
            quickEditBtn.className = 'compare-quick-btn compare-quick-edit-btn';
            quickEditBtn.hidden = true;
            quickEditBtn.addEventListener('click', function() {
                var target = document.querySelector('.comparison-selectors') || size2Input || size1Input;
                if (target && typeof target.scrollIntoView === 'function') {
                    target.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }
                if (size2Input && typeof size2Input.focus === 'function') {
                    size2Input.focus({ preventScroll: true });
                    if (typeof size2Input.select === 'function') size2Input.select();
                }
            });

            quickActionBar.appendChild(quickCopyBtn);
            quickActionBar.appendChild(quickEditBtn);
            visualCard.appendChild(quickActionBar);
        }

        if (visualCard && !statusNoticeEl) {
            statusNoticeEl = document.createElement('div');
            statusNoticeEl.id = 'compare-url-status';
            statusNoticeEl.className = 'compare-url-status';
            statusNoticeEl.setAttribute('role', 'status');
            statusNoticeEl.setAttribute('aria-live', 'polite');
            statusNoticeEl.hidden = true;
            visualCard.insertBefore(statusNoticeEl, visualCard.firstChild);
        }

        syncDynamicUILabels();
    }

    function syncDynamicUILabels() {
        if (quickCopyBtn && !copyFeedbackTimers.has(quickCopyBtn)) {
            quickCopyBtn.textContent = getLocalizedText('share_copy_link', getUiString('copyLink'));
        }
        if (quickEditBtn) {
            quickEditBtn.textContent = getUiString('editScreens');
        }
        if (statusNoticeEl && !statusNoticeEl.hidden) {
            statusNoticeEl.textContent = getUiString('invalidNotice');
        }
        if (manualCopyBoxEl && !manualCopyBoxEl.hidden) {
            var hintEl = manualCopyBoxEl.querySelector('.compare-manual-copy-hint');
            if (hintEl) hintEl.textContent = getUiString('manualCopyHint');
        }
    }

    function showInvalidNotice() {
        ensureDynamicUIElements();
        if (statusNoticeEl) {
            statusNoticeEl.textContent = getUiString('invalidNotice');
            statusNoticeEl.hidden = false;
        }
    }

    function clearInvalidNotice() {
        if (statusNoticeEl) {
            statusNoticeEl.hidden = true;
            statusNoticeEl.textContent = '';
        }
    }

    function hideManualCopyFallback() {
        if (manualCopyBoxEl) {
            manualCopyBoxEl.hidden = true;
        }
    }

    function showManualCopyFallback(urlText, anchorBtn) {
        var host = (anchorBtn && anchorBtn.parentElement) || quickActionBar || document.getElementById('share-options');
        if (!host) return;
        if (!manualCopyBoxEl) {
            manualCopyBoxEl = document.createElement('div');
            manualCopyBoxEl.id = 'compare-manual-copy-box';
            manualCopyBoxEl.className = 'compare-manual-copy-box';
            manualCopyBoxEl.setAttribute('role', 'status');

            var hint = document.createElement('span');
            hint.id = 'compare-manual-copy-hint';
            hint.className = 'compare-manual-copy-hint';

            manualCopyInputEl = document.createElement('input');
            manualCopyInputEl.type = 'text';
            manualCopyInputEl.readOnly = true;
            manualCopyInputEl.id = 'compare-manual-copy-input';
            manualCopyInputEl.className = 'compare-manual-copy-input';
            manualCopyInputEl.setAttribute('aria-labelledby', 'compare-manual-copy-hint');
            manualCopyInputEl.addEventListener('focus', function() {
                manualCopyInputEl.select();
            });

            manualCopyBoxEl.appendChild(hint);
            manualCopyBoxEl.appendChild(manualCopyInputEl);
        }

        if (manualCopyBoxEl.parentElement !== host) {
            host.appendChild(manualCopyBoxEl);
        }
        var hintNode = manualCopyBoxEl.querySelector('.compare-manual-copy-hint');
        if (hintNode) hintNode.textContent = getUiString('manualCopyHint');
        manualCopyInputEl.value = urlText;
        manualCopyBoxEl.hidden = false;
        manualCopyInputEl.focus();
        manualCopyInputEl.select();
    }

    function bindConsentListeners() {
        if (consentListenersBound || typeof window.addEventListener !== 'function') return;
        consentListenersBound = true;
        window.addEventListener('screenSizeConsentReady', flushPendingShareAnalytics);
        window.addEventListener('screenSizeConsentChanged', flushPendingShareAnalytics);
        window.addEventListener('load', flushPendingShareAnalytics, { once: true });
    }

    // 检查URL参数并初始化页面，并在首次加载时直接渲染默认对比（不修改URL、不触发点击埋点）
    ensureDynamicUIElements();
    bindConsentListeners();
    applyURLStateFromLocation(true);
    bindI18nListeners();
    document.addEventListener('i18nextInitialized', bindI18nListeners);
    window.addEventListener('load', bindI18nListeners, { once: true });
    window.addEventListener('popstate', function() {
        scheduleLiveCompare.cancel();
        invalidateCopyFallback();
        applyURLStateFromLocation(false);
    });

    // 切换单位（英寸/厘米）
    function switchUnit(unit, skipUrlUpdate, pushHistory) {
        if (unit !== 'inches' && unit !== 'cm') return;
        if (unit === currentUnit) return;
        setOutputUnitUI(unit);

        // 如果已有比较结果，重新计算
        if (comparisonResults && comparisonResults.classList.contains('visible')) {
            compareDisplays();
            lastSyncedSignature = getCurrentComparisonSignature();
            if (!skipUrlUpdate) {
                trackSharedReceiverEditIfNeeded();
                updateURLWithCurrentState(true, !!pushHistory);
            }
        }
    }

    function applyComparisonPreset(button) {
        aspect1Select.value = button.dataset.aspect1 || '16x9';
        aspect2Select.value = button.dataset.aspect2 || '16x9';
        size1Input.value = button.dataset.size1 || '24';
        size2Input.value = button.dataset.size2 || '27';
        unit1Select.value = button.dataset.unit1 || 'inches';
        unit2Select.value = button.dataset.unit2 || unit1Select.value;

        if (customRatio1) {
            customRatio1.style.display = aspect1Select.value === 'custom' ? 'flex' : 'none';
        }
        if (customRatio2) {
            customRatio2.style.display = aspect2Select.value === 'custom' ? 'flex' : 'none';
        }
    }

    // 比较两个显示器
    function compareDisplays() {
        if (!validateComparisonInputs(true)) {
            hideComparisonResults();
            return false;
        }
        if (comparisonResults) comparisonResults.classList.add('visible');

        // 获取显示器1的信息
        var aspect1 = getAspectRatio(aspect1Select.value, customWidth1.value, customHeight1.value);
        var size1 = parseFloat(size1Input.value);
        var unit1 = unit1Select.value;

        // 获取显示器2的信息
        var aspect2 = getAspectRatio(aspect2Select.value, customWidth2.value, customHeight2.value);
        var size2 = parseFloat(size2Input.value);
        var unit2 = unit2Select.value;

        // 统一单位为英寸进行计算
        var size1Inches = unit1 === 'cm' ? size1 / CM_PER_INCH : size1;
        var size2Inches = unit2 === 'cm' ? size2 / CM_PER_INCH : size2;

        // 计算详细尺寸
        var display1 = calculateDisplayDimensions(size1Inches, aspect1);
        var display2 = calculateDisplayDimensions(size2Inches, aspect2);
        
        // 保存计算结果，用于窗口大小变化时更新
        lastCalculatedDisplay1 = display1;
        lastCalculatedDisplay2 = display2;

        // 计算不同宽高比下的对角线尺寸
        display1.as4x3 = calculateDiagonalForAspect(display1.area, { width: 4, height: 3 });
        display1.as16x9 = calculateDiagonalForAspect(display1.area, { width: 16, height: 9 });
        display1.as235x1 = calculateDiagonalForAspect(display1.area, { width: 2.35, height: 1 });

        display2.as4x3 = calculateDiagonalForAspect(display2.area, { width: 4, height: 3 });
        display2.as16x9 = calculateDiagonalForAspect(display2.area, { width: 16, height: 9 });
        display2.as235x1 = calculateDiagonalForAspect(display2.area, { width: 2.35, height: 1 });

        // 计算对比差异百分比
        var comparison = calculateComparison(display1, display2);

        // 更新标题
        updateTitle(display1, aspect1, display2, aspect2, currentUnit);

        // 更新表格
        updateTables(display1, display2, comparison);

        // 更新高对比度摘要条
        updateReadoutStrip(display1, display2, comparison);

        // 更新可视化
        updateVisual(display1, display2);
        
        // 显示分享选项
        var shareOptions = document.getElementById('share-options');
        if (shareOptions) {
            shareOptions.style.display = 'block';
        }

        if (shouldTrackComparison && window.ScreenSizeAnalytics) {
            window.ScreenSizeAnalytics.trackComparison({
                page_id: 'compare',
                tool_action: 'calculate',
                result_type: 'comparison'
            });
        }
        shouldTrackComparison = false;
        return true;
    }

    function updateOutputUnitButtons() {
        if (unitInches) unitInches.setAttribute('aria-pressed', currentUnit === 'inches' ? 'true' : 'false');
        if (unitCm) unitCm.setAttribute('aria-pressed', currentUnit === 'cm' ? 'true' : 'false');
    }
    
    function hideComparisonResults() {
        if (comparisonResults) comparisonResults.classList.remove('visible');
        var shareOptions = document.getElementById('share-options');
        if (shareOptions) shareOptions.style.display = 'none';
        lastCalculatedDisplay1 = null;
        lastCalculatedDisplay2 = null;
    }

    function selectHasValue(select, value) {
        if (!select || !value) return false;
        return Array.prototype.some.call(select.options || [], function(option) { return option.value === value; });
    }

    function validPositiveInput(input, min, max) {
        if (!input) return false;
        if (typeof input.checkValidity === 'function' && !input.checkValidity()) return false;
        var raw = String(input.value || '').trim();
        if (!raw) return false;
        var value = Number(raw);
        var minVal = typeof min === 'number' ? min : 1;
        return Number.isFinite(value) && value >= minVal && (!max || value <= max);
    }

    function validateComparisonInputs(showNativeError) {
        var valid = validPositiveInput(size1Input, 1, 200) && validPositiveInput(size2Input, 1, 200);
        valid = valid && selectHasValue(aspect1Select, aspect1Select && aspect1Select.value);
        valid = valid && selectHasValue(aspect2Select, aspect2Select && aspect2Select.value);
        valid = valid && selectHasValue(unit1Select, unit1Select && unit1Select.value);
        valid = valid && selectHasValue(unit2Select, unit2Select && unit2Select.value);
        if (aspect1Select && aspect1Select.value === 'custom') {
            valid = valid && validPositiveInput(customWidth1, 1, 100) && validPositiveInput(customHeight1, 1, 100);
        }
        if (aspect2Select && aspect2Select.value === 'custom') {
            valid = valid && validPositiveInput(customWidth2, 1, 100) && validPositiveInput(customHeight2, 1, 100);
        }
        if (!valid && showNativeError) {
            [size1Input, size2Input, customWidth1, customHeight1, customWidth2, customHeight2].some(function(input) {
                if (!input || typeof input.reportValidity !== 'function' || input.checkValidity()) return false;
                input.reportValidity();
                return true;
            });
        }
        return valid;
    }

    // debounce函数，支持 cancel 防止过时定时器覆盖 popstate/离散操作
    function debounce(func, wait) {
        var timeout;
        var debounced = function() {
            var context = this, args = arguments;
            clearTimeout(timeout);
            timeout = setTimeout(function() {
                timeout = null;
                func.apply(context, args);
            }, wait);
        };
        debounced.cancel = function() {
            if (timeout) {
                clearTimeout(timeout);
                timeout = null;
            }
        };
        return debounced;
    }

    function resolveOfflineFallback(defaultText) {
        var docLang = (document.documentElement && document.documentElement.lang || 'en').toLowerCase();
        if (docLang.startsWith('ja') && Object.prototype.hasOwnProperty.call(OFFLINE_JA_FALLBACKS, defaultText)) {
            return OFFLINE_JA_FALLBACKS[defaultText];
        }
        if (!docLang.startsWith('zh') && Object.prototype.hasOwnProperty.call(OFFLINE_EN_FALLBACKS, defaultText)) {
            return OFFLINE_EN_FALLBACKS[defaultText];
        }
        return defaultText;
    }

    // 获取本地化文本
    function getLocalizedText(key, defaultText) {
        var docLang = (document.documentElement && document.documentElement.lang || 'en').toLowerCase();
        var jaFallback = docLang.startsWith('ja') && Object.prototype.hasOwnProperty.call(OFFLINE_JA_FALLBACKS, defaultText)
            ? OFFLINE_JA_FALLBACKS[defaultText]
            : null;
        // 检查是否存在i18next库和translate函数
        if (window.i18next && typeof window.i18next.t === 'function') {
            var hasExists = typeof window.i18next.exists === 'function';
            if (hasExists && !window.i18next.exists(key)) return jaFallback || defaultText;
            var translated = window.i18next.t(key, { defaultValue: jaFallback || defaultText });
            if (typeof translated !== 'string' || !translated) return jaFallback || defaultText;
            return hasExists || translated !== key ? translated : (jaFallback || defaultText);
        }
        return resolveOfflineFallback(defaultText);
    }

    // 获取宽高比
    function getAspectRatio(aspectValue, customWidth, customHeight) {
        if (aspectValue === 'custom') {
            return {
                width: parseFloat(customWidth) || 16,
                height: parseFloat(customHeight) || 9
            };
        }

        switch (aspectValue) {
            case '16x9':
                return { width: 16, height: 9 };
            case '16x10':
                return { width: 16, height: 10 };
            case '2.35x1':
                return { width: 2.35, height: 1 };
            case '21x9':
                return { width: 21, height: 9 };
            case '32x9':
                return { width: 32, height: 9 };
            case '4x3':
                return { width: 4, height: 3 };
            case '3x2':
                return { width: 3, height: 2 };
            case '5x3':
                return { width: 5, height: 3 };
            case '5x4':
                return { width: 5, height: 4 };
            case '1x1':
                return { width: 1, height: 1 };
            default:
                return { width: 16, height: 9 };
        }
    }

    // 计算显示器尺寸
    function calculateDisplayDimensions(diagonal, aspectRatio) {
        var ratio = aspectRatio.width / aspectRatio.height;
        var height = Math.sqrt((diagonal * diagonal) / (1 + ratio * ratio));
        var width = height * ratio;
        var area = width * height;

        return {
            diagonal: diagonal,
            width: width,
            height: height,
            area: area,
            aspectRatio: aspectRatio
        };
    }

    // 计算特定宽高比的对角线尺寸（基于相同面积）
    function calculateDiagonalForAspect(area, aspectRatio) {
        var ratio = aspectRatio.width / aspectRatio.height;
        var height = Math.sqrt(area / ratio);
        var width = height * ratio;
        return Math.sqrt(width * width + height * height);
    }

    // 计算两个显示器的对比数据
    function calculateComparison(display1, display2) {
        // 计算实际对比
        var diagonalDiff = ((display2.diagonal - display1.diagonal) / display1.diagonal) * 100;
        var widthDiff = ((display2.width - display1.width) / display1.width) * 100;
        var heightDiff = ((display2.height - display1.height) / display1.height) * 100;
        var areaDiff = ((display2.area - display1.area) / display1.area) * 100;

        // 计算宽高比差异
        var ratio1 = display1.aspectRatio.width / display1.aspectRatio.height;
        var ratio2 = display2.aspectRatio.width / display2.aspectRatio.height;
        var ratioDiff = ((ratio2 - ratio1) / ratio1) * 100;

        // 计算4:3对比
        var diagonal4x3Diff = ((display2.as4x3 - display1.as4x3) / display1.as4x3) * 100;
        var area4x3Diff = (((display2.as4x3 * display2.as4x3) - (display1.as4x3 * display1.as4x3)) / (display1.as4x3 * display1.as4x3)) * 100;

        // 计算16:9对比
        var diagonal16x9Diff = ((display2.as16x9 - display1.as16x9) / display1.as16x9) * 100;
        var area16x9Diff = (((display2.as16x9 * display2.as16x9) - (display1.as16x9 * display1.as16x9)) / (display1.as16x9 * display1.as16x9)) * 100;

        // 计算2.35:1对比
        var diagonal235x1Diff = ((display2.as235x1 - display1.as235x1) / display1.as235x1) * 100;
        var area235x1Diff = (((display2.as235x1 * display2.as235x1) - (display1.as235x1 * display1.as235x1)) / (display1.as235x1 * display1.as235x1)) * 100;

        return {
            actual: {
                diagonalDiff: diagonalDiff,
                widthDiff: widthDiff,
                heightDiff: heightDiff,
                areaDiff: areaDiff,
                ratioDiff: ratioDiff
            },
            as4x3: {
                diagonalDiff: diagonal4x3Diff,
                areaDiff: area4x3Diff
            },
            as16x9: {
                diagonalDiff: diagonal16x9Diff,
                areaDiff: area16x9Diff
            },
            as235x1: {
                diagonalDiff: diagonal235x1Diff,
                areaDiff: area235x1Diff
            }
        };
    }

    // 更新标题
    function updateTitle(display1, aspect1, display2, aspect2, unit) {
        var isJa = isJapanesePage();
        var unitText = unit === 'cm' ? 'cm' : 'in';
        var conversion = unit === 'cm' ? CM_PER_INCH : 1;
        var size1 = formatNumber(display1.diagonal * conversion);
        var size2 = formatNumber(display2.diagonal * conversion);
        var isMobile = window.innerWidth < 768;

        // 格式化宽高比显示
        var aspect1Text = formatAspectRatioText(aspect1, isJa);
        var aspect2Text = formatAspectRatioText(aspect2, isJa);

        var displayWord = getLocalizedText('display', 'display');
        var vsWord = getLocalizedText('vs', 'vs');
        
        var title;
        var header1;
        var header2;

        if (isJa) {
            // 日本語では対角サイズは「インチ」表記が一般的（入力単位がcmのときのみcm表記）
            var jaSize1 = unit1Select && unit1Select.value === 'cm'
                ? formatNumber(display1.diagonal * CM_PER_INCH) + 'cm'
                : formatNumber(display1.diagonal) + 'インチ';
            var jaSize2 = unit2Select && unit2Select.value === 'cm'
                ? formatNumber(display2.diagonal * CM_PER_INCH) + 'cm'
                : formatNumber(display2.diagonal) + 'インチ';
            header1 = jaSize1 + '（' + aspect1Text + '）';
            header2 = jaSize2 + '（' + aspect2Text + '）';
            title = header1 + ' ' + vsWord + ' ' + header2;
        } else {
            // 在移动设备上使用更简洁的标题格式
            if (isMobile) {
                title = size1 + ' ' + unitText + ' ' + aspect1Text + ' ' + vsWord + ' ' + size2 + ' ' + unitText + ' ' + aspect2Text;
            } else {
                title = size1 + ' ' + unitText + ' ' + aspect1Text + ' ' + displayWord + ' ' + 
                       vsWord + ' ' + size2 + ' ' + unitText + ' ' + aspect2Text + ' ' + displayWord;
            }
            header1 = size1 + ' ' + unitText + ' ' + aspect1Text;
            header2 = size2 + ' ' + unitText + ' ' + aspect2Text;
        }
        
        comparisonTitle.textContent = title;

        // 更新表头 - 保持简洁的表头格式
        display1Header.textContent = header1;
        display2Header.textContent = header2;
        comparison1Header.textContent = header1;
        comparison2Header.textContent = header2;
    }

    // 格式化宽高比文本
    function formatAspectRatioText(aspectRatio, useColon) {
        if (aspectRatio.width === 2.35 && aspectRatio.height === 1) {
            return '2.35:1';
        }
        return aspectRatio.width + (useColon ? ':' : 'x') + aspectRatio.height;
    }

    // 更新表格
    function updateTables(display1, display2, comparison) {
        // 设置当前单位
        var unit = currentUnit;
        var isJa = isJapanesePage();
        var unitSuffix = unit === 'inches' ? (isJa ? ' インチ' : ' inches') : ' cm';
        var areaSuffix = unit === 'inches' ? (isJa ? ' in²' : ' inches²') : ' cm²';
        
        // 检测是否为移动设备
        var isMobile = window.innerWidth < 768;
        
        // 移动设备下使用简化的单位后缀
        if (isMobile) {
            unitSuffix = unit === 'inches' ? '″' : ' cm';
            areaSuffix = unit === 'inches' ? '″²' : ' cm²';
        }

        // 转换数值到当前单位
        var width1Value = formatNumber(unit === 'cm' ? display1.width * CM_PER_INCH : display1.width);
        var width2Value = formatNumber(unit === 'cm' ? display2.width * CM_PER_INCH : display2.width);
        var height1Value = formatNumber(unit === 'cm' ? display1.height * CM_PER_INCH : display1.height);
        var height2Value = formatNumber(unit === 'cm' ? display2.height * CM_PER_INCH : display2.height);
        var area1Value = formatNumber(unit === 'cm' ? display1.area * CM_PER_INCH * CM_PER_INCH : display1.area);
        var area2Value = formatNumber(unit === 'cm' ? display2.area * CM_PER_INCH * CM_PER_INCH : display2.area);

        // 转换等效对角线尺寸
        var as4x3_1Value = formatNumber(unit === 'cm' ? display1.as4x3 * CM_PER_INCH : display1.as4x3);
        var as4x3_2Value = formatNumber(unit === 'cm' ? display2.as4x3 * CM_PER_INCH : display2.as4x3);
        var as16x9_1Value = formatNumber(unit === 'cm' ? display1.as16x9 * CM_PER_INCH : display1.as16x9);
        var as16x9_2Value = formatNumber(unit === 'cm' ? display2.as16x9 * CM_PER_INCH : display2.as16x9);
        var as235x1_1Value = formatNumber(unit === 'cm' ? display1.as235x1 * CM_PER_INCH : display1.as235x1);
        var as235x1_2Value = formatNumber(unit === 'cm' ? display2.as235x1 * CM_PER_INCH : display2.as235x1);

        // 更新基本尺寸表格
        width1Cell.textContent = width1Value + unitSuffix;
        width2Cell.textContent = width2Value + unitSuffix;
        height1Cell.textContent = height1Value + unitSuffix;
        height2Cell.textContent = height2Value + unitSuffix;
        area1Cell.textContent = area1Value + areaSuffix;
        area2Cell.textContent = area2Value + areaSuffix;
        as4x3_1Cell.textContent = as4x3_1Value + unitSuffix;
        as4x3_2Cell.textContent = as4x3_2Value + unitSuffix;
        as16x9_1Cell.textContent = as16x9_1Value + unitSuffix;
        as16x9_2Cell.textContent = as16x9_2Value + unitSuffix;
        as235x1_1Cell.textContent = as235x1_1Value + unitSuffix;
        as235x1_2Cell.textContent = as235x1_2Value + unitSuffix;

        // 更新对比表格
        // 实际比例下的对比
        var actualCompText1 = formatDetailedComparison(comparison.actual, false, isMobile);
        var actualCompText2 = formatDetailedComparison(comparison.actual, true, isMobile);
        compActual1Cell.innerHTML = actualCompText1;
        compActual2Cell.innerHTML = actualCompText2;

        // 4:3比例下的对比
        var comp4x3Text1 = formatComparison(comparison.as4x3.diagonalDiff, comparison.as4x3.areaDiff, false, isMobile);
        var comp4x3Text2 = formatComparison(comparison.as4x3.diagonalDiff, comparison.as4x3.areaDiff, true, isMobile);
        comp4x3_1Cell.innerHTML = comp4x3Text1;
        comp4x3_2Cell.innerHTML = comp4x3Text2;

        // 16:9比例下的对比
        var comp16x9Text1 = formatComparison(comparison.as16x9.diagonalDiff, comparison.as16x9.areaDiff, false, isMobile);
        var comp16x9Text2 = formatComparison(comparison.as16x9.diagonalDiff, comparison.as16x9.areaDiff, true, isMobile);
        comp16x9_1Cell.innerHTML = comp16x9Text1;
        comp16x9_2Cell.innerHTML = comp16x9Text2;

        // 2.35:1比例下的对比
        var comp235x1Text1 = formatComparison(comparison.as235x1.diagonalDiff, comparison.as235x1.areaDiff, false, isMobile);
        var comp235x1Text2 = formatComparison(comparison.as235x1.diagonalDiff, comparison.as235x1.areaDiff, true, isMobile);
        comp235x1_1Cell.innerHTML = comp235x1Text1;
        comp235x1_2Cell.innerHTML = comp235x1Text2;
    }

    function updateReadoutStrip(display1, display2, comparison) {
        var d1Label = document.getElementById('readout-d1-label');
        var d2Label = document.getElementById('readout-d2-label');
        var d1Dims = document.getElementById('readout-d1-dims');
        var d2Dims = document.getElementById('readout-d2-dims');
        var areaDelta = document.getElementById('readout-area-delta');
        if (!d1Dims || !d2Dims || !areaDelta) return;

        var unit = currentUnit;
        var factor = unit === 'cm' ? CM_PER_INCH : 1;
        var unitShort = unit === 'cm' ? ' cm' : '″';

        if (d1Label && display1Header) d1Label.textContent = display1Header.textContent;
        if (d2Label && display2Header) d2Label.textContent = display2Header.textContent;

        d1Dims.textContent = formatNumber(display1.width * factor) + ' × ' + formatNumber(display1.height * factor) + unitShort;
        d2Dims.textContent = formatNumber(display2.width * factor) + ' × ' + formatNumber(display2.height * factor) + unitShort;

        var diff = comparison && comparison.actual ? comparison.actual.areaDiff : 0;
        var sign = diff >= 0 ? '+' : '';
        areaDelta.textContent = sign + formatNumber(diff) + '%';
    }

    // 格式化详细比较文本，包含更多对比指标
    function formatDetailedComparison(comparisonData, isSecond, isMobile) {
        // 反转第一个设备的值，使其显示为比第二个设备小/大
        var diagonalDiff = isSecond ? comparisonData.diagonalDiff : inversePercentage(comparisonData.diagonalDiff);
        var widthDiff = isSecond ? comparisonData.widthDiff : inversePercentage(comparisonData.widthDiff);
        var heightDiff = isSecond ? comparisonData.heightDiff : inversePercentage(comparisonData.heightDiff);
        var areaDiff = isSecond ? comparisonData.areaDiff : inversePercentage(comparisonData.areaDiff);
        
        // 获取本地化文本
        var largerText = getLocalizedText('larger', '更大');
        var smallerText = getLocalizedText('smaller', '更小');
        
        // 在移动设备上使用更简洁的文本
        if (isMobile) {
            largerText = '↑';
            smallerText = '↓';
        }

        // 创建可视化的百分比指示器
        var diagonalIndicator = createPercentageIndicator(diagonalDiff, isMobile);
        var widthIndicator = createPercentageIndicator(widthDiff, isMobile);
        var heightIndicator = createPercentageIndicator(heightDiff, isMobile);
        var areaIndicator = createPercentageIndicator(areaDiff, isMobile);

        // 格式化文本
        var diagonalText = diagonalDiff >= 0 ?
            formatNumber(diagonalDiff) + '% ' + largerText :
            formatNumber(-diagonalDiff) + '% ' + smallerText;
        
        var widthText = widthDiff >= 0 ?
            formatNumber(widthDiff) + '% ' + largerText :
            formatNumber(-widthDiff) + '% ' + smallerText;
        
        var heightText = heightDiff >= 0 ?
            formatNumber(heightDiff) + '% ' + largerText :
            formatNumber(-heightDiff) + '% ' + smallerText;
        
        var areaText = areaDiff >= 0 ?
            formatNumber(areaDiff) + '% ' + largerText :
            formatNumber(-areaDiff) + '% ' + smallerText;

        // 添加高亮类
        var diagonalClass = Math.abs(diagonalDiff) > 10 ? 'highlight' : '';
        var widthClass = Math.abs(widthDiff) > 10 ? 'highlight' : '';
        var heightClass = Math.abs(heightDiff) > 10 ? 'highlight' : '';
        var areaClass = Math.abs(areaDiff) > 20 ? 'highlight' : '';
        
        // 创建HTML
        var html = '<div class="comparison-cell">';
        
        // 在移动设备上可能使用更紧凑的布局
        if (isMobile) {
            // 对角线
            html += '<div class="' + diagonalClass + ' comparison-value" title="' + 
                    getLocalizedText('diagonal_diff', '对角线差异') + '">' + 
                    diagonalText + ' ' + diagonalIndicator + '</div>';
            
            // 面积（重要性更高，始终显示）
            html += '<div class="' + areaClass + ' comparison-value" title="' + 
                    getLocalizedText('area_diff', '面积差异') + '">' + 
                    areaText + ' ' + areaIndicator + '</div>';
        } else {
            // 对角线
            html += '<div class="' + diagonalClass + ' comparison-value" title="' + 
                    getLocalizedText('diagonal_diff', '对角线差异') + '">' + 
                    '<span>' + getLocalizedText('diagonal_short', '对角线') + ':</span> ' +
                    diagonalText + ' ' + diagonalIndicator + '</div>';
            
            // 宽度
            html += '<div class="' + widthClass + ' comparison-value" title="' + 
                    getLocalizedText('width_diff', '宽度差异') + '">' + 
                    '<span>' + getLocalizedText('width_short', '宽') + ':</span> ' +
                    widthText + ' ' + widthIndicator + '</div>';
            
            // 高度
            html += '<div class="' + heightClass + ' comparison-value" title="' + 
                    getLocalizedText('height_diff', '高度差异') + '">' + 
                    '<span>' + getLocalizedText('height_short', '高') + ':</span> ' +
                    heightText + ' ' + heightIndicator + '</div>';
            
            // 面积
            html += '<div class="' + areaClass + ' comparison-value" title="' + 
                    getLocalizedText('area_diff', '面积差异') + '">' + 
                    '<span>' + getLocalizedText('area_short', '面积') + ':</span> ' +
                    areaText + ' ' + areaIndicator + '</div>';
        }
        
        html += '</div>';
        return html;
    }

    // 格式化比较文本
    function formatComparison(diagonalDiff, areaDiff, isSecond, isMobile) {
        // 反转第一个设备的值，使其显示为比第二个设备小/大
        if (!isSecond) {
            diagonalDiff = inversePercentage(diagonalDiff);
            areaDiff = inversePercentage(areaDiff);
        }
        
        // 获取本地化文本
        var largerDiagonalText = getLocalizedText('larger_diagonal', 'larger diagonal');
        var smallerDiagonalText = getLocalizedText('smaller_diagonal', 'smaller diagonal');
        var largerAreaText = getLocalizedText('larger_area', 'larger area');
        var smallerAreaText = getLocalizedText('smaller_area', 'smaller area');
        
        // 在移动设备上使用更简洁的文本
        if (isMobile) {
            largerDiagonalText = getLocalizedText('larger', '↑');
            smallerDiagonalText = getLocalizedText('smaller', '↓');
            largerAreaText = getLocalizedText('larger', '↑');
            smallerAreaText = getLocalizedText('smaller', '↓');
        }

        // 创建可视化的百分比指示器
        var diagonalIndicator = createPercentageIndicator(diagonalDiff, isMobile);
        var areaIndicator = createPercentageIndicator(areaDiff, isMobile);

        var diagonalText = diagonalDiff >= 0 ?
            formatNumber(diagonalDiff) + '% ' + largerDiagonalText :
            formatNumber(-diagonalDiff) + '% ' + smallerDiagonalText;

        var areaText = areaDiff >= 0 ?
            formatNumber(areaDiff) + '% ' + largerAreaText :
            formatNumber(-areaDiff) + '% ' + smallerAreaText;

        // 添加高亮类
        var diagonalClass = Math.abs(diagonalDiff) > 10 ? 'highlight' : '';
        var areaClass = Math.abs(areaDiff) > 20 ? 'highlight' : '';
        
        // 在移动设备上使用更紧凑的布局
        if (isMobile) {
            return '<div class="comparison-cell">' +
                   '<div class="' + diagonalClass + ' comparison-value">' + 
                   diagonalText + ' ' + diagonalIndicator + 
                   '</div>' +
                   '<div class="' + areaClass + ' comparison-value">' + 
                   areaText + ' ' + areaIndicator + 
                   '</div>' +
                   '</div>';
        } else {
            return '<div class="comparison-cell">' +
                   '<div class="' + diagonalClass + ' comparison-value">' + 
                   diagonalText + ' ' + diagonalIndicator + 
                   '</div>' +
                   '<div class="' + areaClass + ' comparison-value">' + 
                   areaText + ' ' + areaIndicator + 
                   '</div>' +
                   '</div>';
        }
    }

    // 创建百分比指示器的HTML
    function createPercentageIndicator(percentage, isMobile) {
        var absPercentage = Math.abs(percentage);
        var isPositive = percentage >= 0;
        var maxWidth = isMobile ? 40 : 60; // 移动设备上使用较小的指示器
        
        // 限制指示器的最大宽度
        var width = Math.min(absPercentage * 0.8, maxWidth);
        // 确保即使是小百分比也有最小宽度
        width = Math.max(width, 3);
        
        var isDarkMode = document.documentElement.getAttribute('data-theme') === 'dark';
        var color = isPositive
            ? (isDarkMode ? '#4ade80' : '#15803d')
            : (isDarkMode ? '#fb7185' : '#be123c');
        
        var barStyle = 'display:inline-block; width:' + width + 'px; height:8px; ' +
                      'background-color:' + color + '; margin:0 5px; vertical-align:middle; ' +
                      'border-radius:4px;';
        
        var arrow = isPositive ? '▲' : '▼';
        var arrowColor = 'color:' + color + ';';
        
        // 在移动设备上可能只返回条形指示器，以节省空间
        if (isMobile && absPercentage < 5) {
            return '<span style="' + arrowColor + '">' + arrow + '</span>';
        } else {
            return '<span style="' + barStyle + '"></span>' + 
                   '<span style="' + arrowColor + '">' + arrow + '</span>';
        }
    }

    // 格式化数字，保留两位小数
    function formatNumber(number) {
        // 检测是否为移动设备
        var isMobile = window.innerWidth < 768;
        
        // 移动设备下，尽量减少小数位数
        if (isMobile) {
            // 如果数字大于10，只保留一位小数
            if (number >= 10) {
                return parseFloat(number.toFixed(1));
            }
            // 如果数字小于10但大于1，保留一位小数
            else if (number >= 1) {
                return parseFloat(number.toFixed(1));
            }
            // 极小的数值保留两位小数
            else {
                return parseFloat(number.toFixed(2));
            }
        }
        
        // 桌面设备保持两位小数
        return parseFloat(number.toFixed(2));
    }

    // 更新可视化
    function updateVisual(display1, display2) {
        if (!comparisonVisual) {
            console.warn('Comparison visual container not found');
            return;
        }
        
        // 获取容器尺寸
        var containerWidth = comparisonVisual.clientWidth;
        var containerHeight = comparisonVisual.clientHeight;
        
        // 确保容器有有效尺寸
        if (containerWidth <= 0 || containerHeight <= 0) {
            console.warn('Invalid container dimensions:', containerWidth, containerHeight);
            return;
        }

        // 清除旧内容
        while (comparisonVisual.firstChild) {
            comparisonVisual.removeChild(comparisonVisual.firstChild);
        }
        
        // 创建Canvas元素
        var canvas = document.createElement('canvas');
        
        // 设置Canvas的实际分辨率（考虑设备像素比）
        var dpr = window.devicePixelRatio || 1;
        canvas.width = containerWidth * dpr;
        canvas.height = containerHeight * dpr;
        
        // 设置Canvas的显示尺寸
        canvas.style.width = containerWidth + 'px';
        canvas.style.height = containerHeight + 'px';
        
        comparisonVisual.appendChild(canvas);
        
        var ctx = canvas.getContext('2d');
        
        // 缩放上下文以匹配设备像素比
        ctx.scale(dpr, dpr);
        
        // 找出两个显示器中较大的尺寸，用于缩放
        var maxWidth = Math.max(display1.width, display2.width);
        var maxHeight = Math.max(display1.height, display2.height);

        // 计算缩放因子（保持宽高比），为移动端留更多边距
        var padding = window.innerWidth <= 768 ? 0.7 : 0.8;
        var scaleFactorWidth = (containerWidth * padding) / maxWidth;
        var scaleFactorHeight = (containerHeight * padding) / maxHeight;
        var scaleFactor = Math.min(scaleFactorWidth, scaleFactorHeight);

        // 计算缩放后的尺寸
        var scaledWidth1 = display1.width * scaleFactor;
        var scaledHeight1 = display1.height * scaleFactor;
        var scaledWidth2 = display2.width * scaleFactor;
        var scaledHeight2 = display2.height * scaleFactor;

        // 计算位置（居中）
        var left1 = (containerWidth - scaledWidth1) / 2;
        var top1 = (containerHeight - scaledHeight1) / 2;
        var left2 = (containerWidth - scaledWidth2) / 2;
        var top2 = (containerHeight - scaledHeight2) / 2;

        var isDarkTheme = document.documentElement.getAttribute('data-theme') === 'dark';
        var d1Fill = isDarkTheme ? 'rgba(96, 165, 250, 0.24)' : 'rgba(15, 82, 186, 0.20)';
        var d1Stroke = isDarkTheme ? 'rgba(96, 165, 250, 0.92)' : 'rgba(15, 82, 186, 0.90)';
        var d2Fill = isDarkTheme ? 'rgba(56, 189, 248, 0.20)' : 'rgba(14, 116, 144, 0.18)';
        var d2Stroke = isDarkTheme ? 'rgba(56, 189, 248, 0.90)' : 'rgba(14, 116, 144, 0.88)';

        // 绘制显示器2（底层 — Prism Cyan）
        ctx.fillStyle = d2Fill;
        ctx.strokeStyle = d2Stroke;
        ctx.lineWidth = 2;
        ctx.fillRect(left2, top2, scaledWidth2, scaledHeight2);
        ctx.strokeRect(left2, top2, scaledWidth2, scaledHeight2);
        
        // 绘制显示器1（上层 — Calibrated Sapphire）
        ctx.fillStyle = d1Fill;
        ctx.strokeStyle = d1Stroke;
        ctx.fillRect(left1, top1, scaledWidth1, scaledHeight1);
        ctx.strokeRect(left1, top1, scaledWidth1, scaledHeight1);
        
        // 绘制尺寸信息 - 显示器1
        var unit = currentUnit === 'inches' ? 'in' : 'cm';
        var width1Text = formatNumber(currentUnit === 'inches' ? display1.width : display1.width * CM_PER_INCH) + unit;
        var height1Text = formatNumber(currentUnit === 'inches' ? display1.height : display1.height * CM_PER_INCH) + unit;
        
        // 根据屏幕尺寸调整字体大小
        var fontSize = window.innerWidth <= 480 ? 10 : (window.innerWidth <= 768 ? 11 : 12);
        var canvasFontFamily = 'Inter, -apple-system, Segoe UI, PingFang SC, Microsoft YaHei UI, sans-serif';
        
        ctx.fillStyle = getCanvasTextColor();
        ctx.font = 'bold ' + fontSize + 'px ' + canvasFontFamily;
        ctx.textAlign = 'center';
        // 宽度标注
        ctx.fillText(width1Text, left1 + scaledWidth1/2, top1 - 5);
        // 高度标注
        ctx.save();
        ctx.translate(left1 - 5, top1 + scaledHeight1/2);
        ctx.rotate(-Math.PI/2);
        ctx.fillText(height1Text, 0, 0);
        ctx.restore();
        
        // 绘制尺寸信息 - 显示器2
        var width2Text = formatNumber(currentUnit === 'inches' ? display2.width : display2.width * CM_PER_INCH) + unit;
        var height2Text = formatNumber(currentUnit === 'inches' ? display2.height : display2.height * CM_PER_INCH) + unit;
        
        ctx.fillStyle = getCanvasTextColor();
        // 宽度标注
        ctx.fillText(width2Text, left2 + scaledWidth2/2, top2 + scaledHeight2 + 15);
        // 高度标注
        ctx.save();
        ctx.translate(left2 + scaledWidth2 + 15, top2 + scaledHeight2/2);
        ctx.rotate(Math.PI/2);
        ctx.fillText(height2Text, 0, 0);
        ctx.restore();
        
        // 添加图例 - 根据屏幕尺寸调整位置和大小
        var isMobile = window.innerWidth <= 768;
        var legendX = isMobile ? 5 : 10;
        var legendY = isMobile ? 10 : 20;
        var legendSize = isMobile ? 12 : 15;
        var legendFontSize = isMobile ? 10 : 12;
        
        // 显示器1图例
        ctx.fillStyle = d1Fill;
        ctx.strokeStyle = d1Stroke;
        ctx.fillRect(legendX, legendY, legendSize, legendSize);
        ctx.strokeRect(legendX, legendY, legendSize, legendSize);
        
        ctx.fillStyle = getCanvasTextColor();
        ctx.font = legendFontSize + 'px ' + canvasFontFamily;
        ctx.textAlign = 'left';
        var display1Name = display1Header.textContent || getLocalizedText('display_1', 'Display 1');
        ctx.fillText(display1Name, legendX + legendSize + 5, legendY + legendSize - 2);
        
        // 显示器2图例
        legendY += legendSize + (isMobile ? 8 : 10);
        ctx.fillStyle = d2Fill;
        ctx.strokeStyle = d2Stroke;
        ctx.fillRect(legendX, legendY, legendSize, legendSize);
        ctx.strokeRect(legendX, legendY, legendSize, legendSize);
        
        ctx.fillStyle = getCanvasTextColor();
        ctx.font = legendFontSize + 'px ' + canvasFontFamily;
        var display2Name = display2Header.textContent || getLocalizedText('display_2', 'Display 2');
        ctx.fillText(display2Name, legendX + legendSize + 5, legendY + legendSize - 2);
        
        // 添加对角线尺寸信息
        var diag1Text = formatNumber(currentUnit === 'inches' ? display1.diagonal : display1.diagonal * CM_PER_INCH) + unit;
        var diag2Text = formatNumber(currentUnit === 'inches' ? display2.diagonal : display2.diagonal * CM_PER_INCH) + unit;
        
        var diagonalLabel = getLocalizedText('diagonal', 'diagonal');
        
        // 绘制对角线 - 显示器1
        ctx.strokeStyle = d1Stroke;
        ctx.beginPath();
        ctx.moveTo(left1, top1);
        ctx.lineTo(left1 + scaledWidth1, top1 + scaledHeight1);
        ctx.stroke();
        
        // 对角线文字
        ctx.fillStyle = getCanvasTextColor();
        ctx.save();
        var angle = Math.atan2(scaledHeight1, scaledWidth1);
        ctx.translate(left1 + scaledWidth1/2, top1 + scaledHeight1/2);
        ctx.rotate(angle);
        ctx.fillText(diag1Text + ' ' + diagonalLabel, 0, -5);
        ctx.restore();
        
        // 绘制对角线 - 显示器2
        ctx.strokeStyle = d2Stroke;
        ctx.beginPath();
        ctx.moveTo(left2, top2);
        ctx.lineTo(left2 + scaledWidth2, top2 + scaledHeight2);
        ctx.stroke();
        
        // 对角线文字
        ctx.fillStyle = getCanvasTextColor();
        ctx.save();
        var angle = Math.atan2(scaledHeight2, scaledWidth2);
        ctx.translate(left2 + scaledWidth2/2, top2 + scaledHeight2/2);
        ctx.rotate(angle);
        ctx.fillText(diag2Text + ' ' + diagonalLabel, 0, 15);
        ctx.restore();
    }

    function formatCanonicalDecimal(rawValue, min, max) {
        var num = Number(String(rawValue || '').trim());
        if (!Number.isFinite(num) || num < min || num > max) return String(rawValue || '').trim();
        return String(num);
    }

    function buildStateSearchParams(setCompareTrue) {
        var params = new URLSearchParams();

        // 显示器1参数（统一序列化为规范十进制，避免 3e1/1e2 破坏往返）
        params.set('a1', aspect1Select.value);
        if (aspect1Select.value === 'custom') {
            params.set('cw1', formatCanonicalDecimal(customWidth1.value, 1, 100));
            params.set('ch1', formatCanonicalDecimal(customHeight1.value, 1, 100));
        }
        params.set('s1', formatCanonicalDecimal(size1Input.value, 1, 200));
        params.set('u1', unit1Select.value);

        // 显示器2参数
        params.set('a2', aspect2Select.value);
        if (aspect2Select.value === 'custom') {
            params.set('cw2', formatCanonicalDecimal(customWidth2.value, 1, 100));
            params.set('ch2', formatCanonicalDecimal(customHeight2.value, 1, 100));
        }
        params.set('s2', formatCanonicalDecimal(size2Input.value, 1, 200));
        params.set('u2', unit2Select.value);

        // 当前单位
        params.set('unit', currentUnit);

        // 添加一个参数表示是否应该显示比较结果
        if (setCompareTrue) {
            params.set('compare', 'true');
        }

        return params;
    }

    function getCurrentComparisonSignature() {
        if (!validateComparisonInputs(false)) return '';
        return buildStateSearchParams(false).toString();
    }

    function generateSharedSessionId() {
        return 's_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
    }

    function readSharedSessionsMap() {
        try {
            if (!window.sessionStorage) return {};
            var raw = window.sessionStorage.getItem(SHARED_SESSIONS_STORAGE_KEY);
            if (!raw) return {};
            var parsed = JSON.parse(raw);
            return parsed && typeof parsed === 'object' ? parsed : {};
        } catch (err) {
            return {};
        }
    }

    function saveSharedSessionRecord(id, record) {
        if (!id || !record) return;
        try {
            if (!window.sessionStorage) return;
            var map = readSharedSessionsMap();
            map[id] = record;
            var keys = Object.keys(map);
            if (keys.length > 20) {
                keys.slice(0, keys.length - 20).forEach(function(oldKey) {
                    delete map[oldKey];
                });
            }
            window.sessionStorage.setItem(SHARED_SESSIONS_STORAGE_KEY, JSON.stringify(map));
        } catch (err) {
            // ignore sessionStorage restrictions
        }
    }

    function loadSharedSessionRecord(id) {
        if (!id) return null;
        var map = readSharedSessionsMap();
        var rec = map[id];
        return rec && typeof rec === 'object' ? rec : null;
    }

    function buildHistoryState(nextSearch) {
        var prev = (window.history && window.history.state && typeof window.history.state === 'object')
            ? window.history.state
            : {};
        return Object.assign({}, prev, {
            compareSearch: nextSearch,
            sscSharedSessionId: sharedSessionId,
            sscSharedEntry: hasValidSharedEntry,
            sscSharedEntrySource: sharedEntrySource,
            sscSharedInitialSig: initialSharedSignature,
            sscSharedOpenStatus: hasTrackedSharedOpen ? 'sent' : (pendingSharedOpen ? 'pending' : 'none'),
            sscSharedEditStatus: hasTrackedSharedEdit ? 'sent' : (pendingSharedEdit ? 'pending' : 'none')
        });
    }

    function persistSharedSessionState() {
        if (sharedSessionId && hasValidSharedEntry) {
            saveSharedSessionRecord(sharedSessionId, {
                entrySource: sharedEntrySource,
                initialSig: initialSharedSignature,
                openStatus: hasTrackedSharedOpen ? 'sent' : (pendingSharedOpen ? 'pending' : 'none'),
                editStatus: hasTrackedSharedEdit ? 'sent' : (pendingSharedEdit ? 'pending' : 'none')
            });
        }
        if (!window.history || typeof window.history.replaceState !== 'function' || !window.location) {
            return;
        }
        try {
            window.history.replaceState(
                buildHistoryState(window.location.search || ''),
                document.title,
                window.location.pathname + (window.location.search || '') + (window.location.hash || '')
            );
        } catch (err) {
            // ignore history restrictions
        }
    }

    // 更新URL参数以反映当前状态
    function updateURLWithCurrentState(setCompareTrue, pushHistory) {
        if (!validateComparisonInputs(false)) return;
        if (!window.history || !window.location) {
            return; // 如果不支持history API，则不执行操作
        }

        var params = buildStateSearchParams(setCompareTrue);
        var nextSearch = '?' + params.toString();
        if (window.location.search === nextSearch) {
            return;
        }

        // 构建URL
        var url = window.location.pathname + nextSearch + (window.location.hash || '');

        // URL 已变化，立即取消旧复制回调并关闭可能残留旧链接的手动复制框
        invalidateCopyFallback();

        var stateObj = buildHistoryState(nextSearch);
        // 离散切换支持浏览器前进/后退，连续输入用 replaceState 避免刷爆历史栈
        if (pushHistory && typeof window.history.pushState === 'function') {
            window.history.pushState(stateObj, document.title, url);
        } else {
            window.history.replaceState(stateObj, document.title, url);
        }
    }

    function parseStrictParamNumber(rawValue, min, max) {
        if (rawValue === null || rawValue === undefined) return null;
        var raw = String(rawValue);
        // 接受 HTML number 规范的十进制与旧版指数写法（含 3e1、.3e2），同时拒绝前置 '+'、空格、尾点(27.)与十六进制
        if (!/^(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(raw)) return null;
        var num = Number(raw);
        if (!Number.isFinite(num) || num < min || num > max) return null;
        return String(num);
    }

    function parseComparisonURLParams(searchString) {
        var params = new URLSearchParams(searchString || '');
        var hasCompareParams = COMPARE_PARAM_KEYS.some(function(key) {
            return params.has(key);
        });
        if (!hasCompareParams) {
            return {
                hasCompareParams: false,
                isValid: true,
                hasScreenValues: false,
                state: null
            };
        }

        var invalid = false;
        var state = {
            a1: DEFAULT_COMPARE_STATE.a1,
            cw1: DEFAULT_COMPARE_STATE.cw1,
            ch1: DEFAULT_COMPARE_STATE.ch1,
            s1: DEFAULT_COMPARE_STATE.s1,
            u1: DEFAULT_COMPARE_STATE.u1,
            a2: DEFAULT_COMPARE_STATE.a2,
            cw2: DEFAULT_COMPARE_STATE.cw2,
            ch2: DEFAULT_COMPARE_STATE.ch2,
            s2: DEFAULT_COMPARE_STATE.s2,
            u2: DEFAULT_COMPARE_STATE.u2,
            unit: getDefaultOutputUnit()
        };

        var hasScreenValues = ['a1', 'a2', 'cw1', 'ch1', 'cw2', 'ch2', 's1', 's2', 'u1', 'u2'].some(function(key) {
            return params.has(key);
        });

        // 显示器1参数校验
        if (params.has('a1')) {
            var a1Val = params.get('a1');
            if (!selectHasValue(aspect1Select, a1Val)) {
                invalid = true;
            } else {
                state.a1 = a1Val;
            }
        }
        if (state.a1 === 'custom') {
            var parsedCw1 = params.has('cw1') ? parseStrictParamNumber(params.get('cw1'), 1, 100) : null;
            var parsedCh1 = params.has('ch1') ? parseStrictParamNumber(params.get('ch1'), 1, 100) : null;
            if (parsedCw1 === null || parsedCh1 === null) {
                invalid = true;
            } else {
                state.cw1 = parsedCw1;
                state.ch1 = parsedCh1;
            }
        }
        if (params.has('s1')) {
            var parsedS1 = parseStrictParamNumber(params.get('s1'), 1, 200);
            if (parsedS1 === null) {
                invalid = true;
            } else {
                state.s1 = parsedS1;
            }
        }
        if (params.has('u1')) {
            var u1Val = params.get('u1');
            if (!selectHasValue(unit1Select, u1Val)) {
                invalid = true;
            } else {
                state.u1 = u1Val;
            }
        }

        // 显示器2参数校验
        if (params.has('a2')) {
            var a2Val = params.get('a2');
            if (!selectHasValue(aspect2Select, a2Val)) {
                invalid = true;
            } else {
                state.a2 = a2Val;
            }
        }
        if (state.a2 === 'custom') {
            var parsedCw2 = params.has('cw2') ? parseStrictParamNumber(params.get('cw2'), 1, 100) : null;
            var parsedCh2 = params.has('ch2') ? parseStrictParamNumber(params.get('ch2'), 1, 100) : null;
            if (parsedCw2 === null || parsedCh2 === null) {
                invalid = true;
            } else {
                state.cw2 = parsedCw2;
                state.ch2 = parsedCh2;
            }
        }
        if (params.has('s2')) {
            var parsedS2 = parseStrictParamNumber(params.get('s2'), 1, 200);
            if (parsedS2 === null) {
                invalid = true;
            } else {
                state.s2 = parsedS2;
            }
        }
        if (params.has('u2')) {
            var u2Val = params.get('u2');
            if (!selectHasValue(unit2Select, u2Val)) {
                invalid = true;
            } else {
                state.u2 = u2Val;
            }
        }

        // 输出单位校验
        if (params.has('unit')) {
            var unitVal = params.get('unit');
            if (unitVal !== 'inches' && unitVal !== 'cm') {
                invalid = true;
            } else {
                state.unit = unitVal;
            }
        }

        return {
            hasCompareParams: true,
            isValid: !invalid,
            hasScreenValues: hasScreenValues || params.get('compare') === 'true',
            state: state
        };
    }

    function applyParsedStateToControls(state) {
        if (aspect1Select) aspect1Select.value = state.a1;
        if (customRatio1) {
            customRatio1.style.display = state.a1 === 'custom' ? 'flex' : 'none';
        }
        if (customWidth1) customWidth1.value = state.cw1;
        if (customHeight1) customHeight1.value = state.ch1;
        if (size1Input) size1Input.value = state.s1;
        if (unit1Select) unit1Select.value = state.u1;

        if (aspect2Select) aspect2Select.value = state.a2;
        if (customRatio2) {
            customRatio2.style.display = state.a2 === 'custom' ? 'flex' : 'none';
        }
        if (customWidth2) customWidth2.value = state.cw2;
        if (customHeight2) customHeight2.value = state.ch2;
        if (size2Input) size2Input.value = state.s2;
        if (unit2Select) unit2Select.value = state.u2;

        setOutputUnitUI(state.unit);
    }

    function getNavigationType() {
        try {
            var navEntries = window.performance && typeof window.performance.getEntriesByType === 'function'
                ? window.performance.getEntriesByType('navigation')
                : null;
            if (navEntries && navEntries.length > 0 && navEntries[0].type) {
                return navEntries[0].type;
            }
        } catch (err) {
            // ignore performance API restrictions
        }
        return 'navigate';
    }

    function detectSharedVisitMeta() {
        var navType = getNavigationType();
        var isReloadOrBackForward = navType === 'reload' || navType === 'back_forward';
        var histState = (window.history && window.history.state && typeof window.history.state === 'object')
            ? window.history.state
            : null;
        var hasHistoryFlag = !!(histState && typeof histState.sscSharedEntry === 'boolean');
        var existingSessionId = (histState && typeof histState.sscSharedSessionId === 'string' && histState.sscSharedSessionId)
            ? histState.sscSharedSessionId
            : null;
        var storedRecord = existingSessionId ? loadSharedSessionRecord(existingSessionId) : null;

        var isInternalReferrer = false;
        try {
            if (document.referrer) {
                var refUrl = new URL(document.referrer);
                isInternalReferrer = refUrl.origin === window.location.origin;
            }
        } catch (err) {
            isInternalReferrer = false;
        }

        var entrySource = (storedRecord && storedRecord.entrySource)
            || (hasHistoryFlag && histState.sscSharedEntrySource)
            || (isInternalReferrer ? 'internal' : 'external');

        if (isReloadOrBackForward || hasHistoryFlag) {
            var isShared = hasHistoryFlag ? histState.sscSharedEntry : false;
            var openStatus = (storedRecord && storedRecord.openStatus)
                || (histState && histState.sscSharedOpenStatus)
                || 'none';
            var editStatus = (storedRecord && storedRecord.editStatus)
                || (histState && histState.sscSharedEditStatus)
                || 'none';
            var initialSig = (storedRecord && storedRecord.initialSig)
                || (histState && histState.sscSharedInitialSig)
                || '';
            return {
                sessionId: isShared ? (existingSessionId || generateSharedSessionId()) : null,
                isSharedSession: isShared,
                openStatus: isShared ? openStatus : 'none',
                editStatus: isShared ? editStatus : 'none',
                initialSig: initialSig,
                entrySource: entrySource
            };
        }

        return {
            sessionId: generateSharedSessionId(),
            isSharedSession: true,
            openStatus: 'pending',
            editStatus: 'none',
            initialSig: '',
            entrySource: entrySource
        };
    }

    function attemptTrackSharedLinkOpen() {
        if (hasTrackedSharedOpen || !pendingSharedOpen) return false;
        if (!window.ScreenSizeAnalytics || typeof window.ScreenSizeAnalytics.trackToolResult !== 'function') {
            return false;
        }
        var sent = window.ScreenSizeAnalytics.trackToolResult({
            page_id: 'compare',
            tool_name: 'screen_compare',
            tool_action: 'shared_link_open',
            result_type: 'comparison',
            entry_source: sharedEntrySource
        }, {
            onceKey: 'compare:shared_link_open'
        });
        if (sent === true) {
            hasTrackedSharedOpen = true;
            pendingSharedOpen = false;
            persistSharedSessionState();
            return true;
        }
        return false;
    }

    function attemptTrackSharedReceiverEdit() {
        if (!hasValidSharedEntry || hasTrackedSharedEdit || !pendingSharedEdit) return false;
        if (!window.ScreenSizeAnalytics || typeof window.ScreenSizeAnalytics.trackComparison !== 'function') {
            return false;
        }
        var sent = window.ScreenSizeAnalytics.trackComparison({
            page_id: 'compare',
            tool_name: 'screen_compare',
            tool_action: 'shared_link_edit',
            result_type: 'comparison',
            entry_source: sharedEntrySource
        }, {
            onceKey: 'compare:shared_link_edit'
        });
        if (sent === true) {
            hasTrackedSharedEdit = true;
            pendingSharedEdit = false;
            persistSharedSessionState();
            return true;
        }
        return false;
    }

    function flushPendingShareAnalytics() {
        attemptTrackSharedLinkOpen();
        attemptTrackSharedReceiverEdit();
    }

    function trackSharedReceiverEditIfNeeded() {
        if (!hasValidSharedEntry || hasTrackedSharedEdit) return;
        var currentSig = getCurrentComparisonSignature();
        if (!currentSig || currentSig === initialSharedSignature) return;
        pendingSharedEdit = true;
        persistSharedSessionState();
        attemptTrackSharedReceiverEdit();
    }

    // 从URL参数初始化或还原页面（支持首次加载与浏览器前进/后退）
    function applyURLStateFromLocation(isInitialLoad) {
        var search = (window.location && window.location.search) || '';
        var parsed = parseComparisonURLParams(search);

        if (!parsed.hasCompareParams) {
            clearInvalidNotice();
            resetControlsToDefaults();
            if (quickEditBtn) quickEditBtn.hidden = true;
            compareDisplays();
            lastSyncedSignature = getCurrentComparisonSignature();
            return;
        }

        if (!parsed.isValid) {
            resetControlsToDefaults();
            if (quickEditBtn) quickEditBtn.hidden = true;
            showInvalidNotice();
            compareDisplays();
            lastSyncedSignature = getCurrentComparisonSignature();
            return;
        }

        clearInvalidNotice();
        applyParsedStateToControls(parsed.state);
        if (!compareDisplays()) {
            resetControlsToDefaults();
            if (quickEditBtn) quickEditBtn.hidden = true;
            showInvalidNotice();
            compareDisplays();
            lastSyncedSignature = getCurrentComparisonSignature();
            return;
        }

        lastSyncedSignature = getCurrentComparisonSignature();

        if (isInitialLoad && parsed.hasScreenValues) {
            var visitMeta = detectSharedVisitMeta();
            sharedSessionId = visitMeta.sessionId;
            hasValidSharedEntry = visitMeta.isSharedSession;
            sharedEntrySource = visitMeta.entrySource;
            hasTrackedSharedOpen = visitMeta.openStatus === 'sent';
            pendingSharedOpen = visitMeta.openStatus === 'pending';
            hasTrackedSharedEdit = visitMeta.editStatus === 'sent';
            pendingSharedEdit = visitMeta.editStatus === 'pending';
            initialSharedSignature = visitMeta.initialSig || lastSyncedSignature;
            if (hasValidSharedEntry) {
                persistSharedSessionState();
                flushPendingShareAnalytics();
            }
        } else if (!isInitialLoad && hasValidSharedEntry && parsed.hasScreenValues) {
            // 同会话内 popstate 回到早期条目时，将当前会话已推进的去重/待发状态回写到该历史条目（不依赖 sessionStorage）
            persistSharedSessionState();
        }

        if (quickEditBtn) {
            quickEditBtn.hidden = !(hasValidSharedEntry && parsed.hasScreenValues);
        }
    }
    
    // 社交媒体分享
    function shareToSocialMedia(platform) {
        if (!validateComparisonInputs(true)) return;
        updateURLWithCurrentState(true, false); // 确保URL包含最新状态并设置compare=true
        
        var currentUrl = encodeURIComponent(window.location.href);
        var title = encodeURIComponent(document.title);
        var description = encodeURIComponent(comparisonTitle.textContent || getLocalizedText('display_comparison', 'Display Comparison'));
        var imageUrl = ''; // 可以添加一张默认的分享图片
        
        var shareUrl = '';
        
        switch (platform) {
            case 'facebook':
                shareUrl = 'https://www.facebook.com/sharer/sharer.php?u=' + currentUrl;
                break;
            case 'twitter':
                shareUrl = 'https://twitter.com/intent/tweet?url=' + currentUrl + 
                          '&text=' + description;
                break;
            case 'linkedin':
                shareUrl = 'https://www.linkedin.com/sharing/share-offsite/?url=' + currentUrl;
                break;
            case 'pinterest':
                // Pinterest需要图片URL
                shareUrl = 'https://pinterest.com/pin/create/button/?url=' + currentUrl + 
                          '&description=' + description;
                if (imageUrl) {
                    shareUrl += '&media=' + encodeURIComponent(imageUrl);
                }
                break;
            default:
                console.error('Unsupported platform: ' + platform);
                return;
        }
        
        // 打开分享窗口
        window.open(shareUrl, '_blank', 'width=600,height=400');
    }

    // 复制当前URL到剪贴板
    function copyCurrentUrlToClipboard(triggerBtn) {
        if (!validateComparisonInputs(true)) return;
        scheduleLiveCompare.cancel();
        updateURLWithCurrentState(true, false); // 确保URL包含最新状态
        lastSyncedSignature = getCurrentComparisonSignature();
        invalidateCopyFallback();

        var reqToken = copyRequestToken;
        var currentUrl = window.location.href;
        var targetBtn = triggerBtn || document.getElementById('share-url-btn');

        // 尝试使用Clipboard API
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            navigator.clipboard.writeText(currentUrl).then(function() {
                if (reqToken !== copyRequestToken) return;
                trackShareUrlCopy();
                showCopySuccessMessage(targetBtn);
            }).catch(function(err) {
                if (reqToken !== copyRequestToken) return;
                console.error('Failed to copy: ', err);
                fallbackCopyMethod(currentUrl, targetBtn, reqToken);
            });
        } else {
            fallbackCopyMethod(currentUrl, targetBtn, reqToken);
        }
    }

    // 后备复制方法
    function fallbackCopyMethod(text, triggerBtn, reqToken) {
        if (typeof reqToken === 'number' && reqToken !== copyRequestToken) return;
        var textArea = document.createElement('textarea');
        textArea.value = text;
        textArea.setAttribute('readonly', '');
        textArea.style.top = '0';
        textArea.style.left = '0';
        textArea.style.position = 'fixed';
        textArea.style.opacity = '0';

        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();

        var successful = false;
        try {
            successful = typeof document.execCommand === 'function' && !!document.execCommand('copy');
        } catch (err) {
            console.error('Fallback: Unable to copy', err);
            successful = false;
        }

        document.body.removeChild(textArea);

        if (typeof reqToken === 'number' && reqToken !== copyRequestToken) return;
        if (successful) {
            trackShareUrlCopy();
            showCopySuccessMessage(triggerBtn);
        } else {
            showManualCopyFallback(text, triggerBtn);
        }
    }

    function inversePercentage(value) {
        var base = 1 + value / 100;
        return base === 0 ? -100 : (-value / base);
    }

    function trackShareUrlCopy() {
        if (window.ScreenSizeAnalytics) {
            window.ScreenSizeAnalytics.trackCopy({
                page_id: 'compare',
                tool_name: 'screen_compare',
                tool_action: 'copy_share_url',
                result_type: 'comparison',
                entry_source: hasValidSharedEntry ? sharedEntrySource : 'direct'
            });
        }
    }

    // 显示复制成功消息（防连点把已复制文本覆盖为默认标签）
    function showCopySuccessMessage(triggerBtn) {
        var btn = triggerBtn || document.getElementById('share-url-btn');
        if (!btn) return;
        if (!btn.dataset.originalLabel) {
            btn.dataset.originalLabel = btn.textContent;
        }
        var existingTimer = copyFeedbackTimers.get(btn);
        if (existingTimer) {
            clearTimeout(existingTimer);
        }
        btn.textContent = getLocalizedText('copied_link', getUiString('copiedLink'));
        var timerId = setTimeout(function() {
            copyFeedbackTimers.delete(btn);
            btn.textContent = btn.id === 'compare-quick-copy-btn'
                ? getLocalizedText('share_copy_link', getUiString('copyLink'))
                : btn.dataset.originalLabel;
        }, 2000);
        copyFeedbackTimers.set(btn, timerId);
    }

    // 默认对比已在初始化时直接渲染
}

// 多种方式确保脚本能正确初始化
if (document.readyState === 'loading') {
    console.log('📝 DOM still loading, waiting for DOMContentLoaded');
    document.addEventListener('DOMContentLoaded', function() {
        console.log('🚀 DOMContentLoaded fired, initializing comparison tool');
        initializeComparison();
    });
} else {
    console.log('📝 DOM already loaded, initializing immediately');
    initializeComparison();
}

// 备用初始化方法
setTimeout(function() {
    if (!document.getElementById('compare-btn') || !document.getElementById('compare-btn').dataset.initialized) {
        console.log('🔄 Backup initialization triggered');
        initializeComparison();
    }
}, 1000);
