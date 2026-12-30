// projection-calculator.js - Projector Distance Calculator functionality

const LOCALIZED_FALLBACKS = {
    en: {
        distanceResult: 'Distance Required',
        errorInvalidNumber: 'Please enter a valid number',
        errorNegativeValue: 'Value must be greater than 0',
        errorOutOfRange: 'Value must be between {{min}} and {{max}}'
    },
    zh: {
        distanceResult: '所需距离',
        errorInvalidNumber: '请输入有效的数字',
        errorNegativeValue: '值必须大于 0',
        errorOutOfRange: '值必须在 {{min}} 到 {{max}} 之间'
    },
    de: {
        distanceResult: 'Erforderlicher Abstand',
        errorInvalidNumber: 'Bitte gib eine gültige Zahl ein',
        errorNegativeValue: 'Wert muss größer als 0 sein',
        errorOutOfRange: 'Wert muss zwischen {{min}} und {{max}} liegen'
    },
    es: {
        distanceResult: 'Distancia Requerida',
        errorInvalidNumber: 'Por favor ingresa un número válido',
        errorNegativeValue: 'El valor debe ser mayor que 0',
        errorOutOfRange: 'El valor debe estar entre {{min}} y {{max}}'
    },
    pt: {
        distanceResult: 'Distância Necessária',
        errorInvalidNumber: 'Por favor, insira um número válido',
        errorNegativeValue: 'O valor deve ser maior que 0',
        errorOutOfRange: 'O valor deve estar entre {{min}} e {{max}}'
    },
    fr: {
        distanceResult: 'Distance requise',
        errorInvalidNumber: 'Veuillez entrer un nombre valide',
        errorNegativeValue: 'La valeur doit être supérieure à 0',
        errorOutOfRange: 'La valeur doit être entre {{min}} et {{max}}'
    }
};

/**
 * Projection Calculator Class
 * Handles projector distance and screen size calculations
 */
export class ProjectionCalculator {
    constructor() {
        // Current values
        this.throwRatio = 1.5;
        this.distance = 3; // meters
        this.distanceUnit = 'm';
        this.screenSize = 100; // inches diagonal
        this.aspectRatio = '16:9';
        this.mode = 'distance'; // 'distance' = calculate screen size, 'screen' = calculate distance
        
        // DOM elements
        this.elements = {};
        
        // Aspect ratio multipliers (exact width/diagonal and height/diagonal)
        const makeRatio = (w, h, name) => {
            const diag = Math.hypot(w, h);
            return { widthRatio: w / diag, heightRatio: h / diag, name };
        };
        this.aspectRatios = {
            '16:9': makeRatio(16, 9, 'Widescreen'),
            '16:10': makeRatio(16, 10, 'WUXGA'),
            '4:3': makeRatio(4, 3, 'Standard'),
            '21:9': makeRatio(21, 9, 'Ultrawide'),
            '2.35:1': makeRatio(2.35, 1, 'Cinemascope')
        };

        // SSR-localized fallback strings captured before runtime updates
        this.ssrFallbacks = {};
        
        // Conversion factors
        this.conversions = {
            mToFt: 3.28084,
            ftToM: 0.3048,
            inToCm: 2.54,
            cmToIn: 0.393701
        };
        
        // Debounce timer
        this.debounceTimer = null;
        this.debounceDelay = 200;
        this.hasUserInteraction = false;
    }
    
    /**
     * Initialize the calculator
     */
    init() {
        console.log('📽️ Initializing Projection Calculator...');
        
        try {
            this.bindElements();
            this.setupEventListeners();
            this.calculate();
            console.log('✅ Projection Calculator initialized successfully');
        } catch (error) {
            console.error('❌ Failed to initialize Projection Calculator:', error);
        }
    }
    
    /**
     * Bind DOM elements
     */
    bindElements() {
        // Mode buttons
        this.elements.modeDistance = document.getElementById('mode-distance');
        this.elements.modeScreen = document.getElementById('mode-screen');
        
        // Input groups
        this.elements.distanceInputGroup = document.getElementById('distance-input-group');
        this.elements.screenInputGroup = document.getElementById('screen-input-group');
        
        // Inputs
        this.elements.throwRatioInput = document.getElementById('throw-ratio');
        this.elements.throwRatioPreset = document.getElementById('throw-ratio-preset');
        this.elements.distanceInput = document.getElementById('projector-distance');
        this.elements.distanceUnit = document.getElementById('distance-unit');
        this.elements.screenSizeInput = document.getElementById('screen-size');
        this.elements.aspectRatioSelect = document.getElementById('projection-aspect-ratio');
        this.elements.lumensInput = document.getElementById('projector-lumens');
        this.elements.gainSelect = document.getElementById('screen-gain');
        this.elements.footLamberts = document.getElementById('foot-lamberts');
        
        // Error message elements
        this.elements.throwRatioError = document.getElementById('throw-ratio-error');
        this.elements.distanceError = document.getElementById('distance-error');
        this.elements.screenSizeError = document.getElementById('screen-size-error');
        this.elements.lumensError = document.getElementById('lumens-error');
        
        // Results
        this.elements.mainResult = document.getElementById('main-result');
        this.elements.resultLabel = document.getElementById('result-label');
        this.elements.resultUnit = document.getElementById('result-unit');
        this.elements.screenWidth = document.getElementById('screen-width');
        this.elements.screenHeight = document.getElementById('screen-height');
        this.elements.screenArea = document.getElementById('screen-area');
        this.elements.viewingDistance = document.getElementById('viewing-distance');
        
        // Diagram elements
        this.elements.diagramSvg = document.getElementById('diagram-svg');
        this.elements.lightCone = document.getElementById('light-cone');
        this.elements.screenRect = document.getElementById('screen-rect');
        this.elements.distanceLabel = document.getElementById('distance-label');
        this.elements.screenLabel = document.getElementById('screen-label');

        // Capture SSR-localized labels as safe fallbacks when i18next is not ready yet
        this.ssrFallbacks = {
            screenSizeResult: this.elements.resultLabel?.textContent?.trim() || 'Screen Size',
            inchesUnit: this.elements.resultUnit?.textContent?.trim() || 'inches',
            metersUnit: this.elements.distanceUnit?.querySelector('option[value="m"]')?.textContent?.trim() || 'meters',
            feetUnit: this.elements.distanceUnit?.querySelector('option[value="ft"]')?.textContent?.trim() || 'feet',
            distanceResult: this.getLocalizedFallback('distanceResult', 'Distance Required')
        };
    }
    
    /**
     * Setup event listeners
     */
    setupEventListeners() {
        // Mode toggle
        this.elements.modeDistance?.addEventListener('click', () => {
            this.hasUserInteraction = true;
            this.setMode('distance');
        });
        this.elements.modeScreen?.addEventListener('click', () => {
            this.hasUserInteraction = true;
            this.setMode('screen');
        });
        
        // Throw ratio preset
        this.elements.throwRatioPreset?.addEventListener('change', (e) => {
            if (e.target.value) {
                this.hasUserInteraction = true;
                this.elements.throwRatioInput.value = e.target.value;
                this.debouncedCalculate();
            }
        });
        
        // Input listeners
        const inputs = [
            this.elements.throwRatioInput,
            this.elements.distanceInput,
            this.elements.screenSizeInput
        ];
        
        inputs.forEach(input => {
            input?.addEventListener('input', () => {
                this.hasUserInteraction = true;
                this.debouncedCalculate();
            });
        });
        
        // Unit change
        this.elements.distanceUnit?.addEventListener('change', () => {
            this.hasUserInteraction = true;
            this.distanceUnit = this.elements.distanceUnit.value;
            this.debouncedCalculate();
        });
        
        // Aspect ratio change
        this.elements.aspectRatioSelect?.addEventListener('change', () => {
            this.hasUserInteraction = true;
            this.aspectRatio = this.elements.aspectRatioSelect.value;
            this.debouncedCalculate();
        });

        this.elements.lumensInput?.addEventListener('input', () => {
            this.hasUserInteraction = true;
            this.debouncedCalculate();
        });

        this.elements.gainSelect?.addEventListener('change', () => {
            this.hasUserInteraction = true;
            this.debouncedCalculate();
        });
    }
    
    /**
     * Set calculation mode
     * @param {string} mode - 'distance' or 'screen'
     */
    setMode(mode) {
        this.mode = mode;
        
        // Update button states
        this.elements.modeDistance?.classList.toggle('active', mode === 'distance');
        this.elements.modeDistance?.classList.toggle('is-active', mode === 'distance');
        this.elements.modeScreen?.classList.toggle('active', mode === 'screen');
        this.elements.modeScreen?.classList.toggle('is-active', mode === 'screen');
        
        // Show/hide input groups
        if (this.elements.distanceInputGroup && this.elements.screenInputGroup) {
            if (mode === 'distance') {
                this.elements.distanceInputGroup.style.display = 'block';
                this.elements.screenInputGroup.style.display = 'none';
            } else {
                this.elements.distanceInputGroup.style.display = 'none';
                this.elements.screenInputGroup.style.display = 'block';
            }
        }
        
        this.calculate();
    }
    
    /**
     * Debounced calculation
     */
    debouncedCalculate() {
        clearTimeout(this.debounceTimer);
        this.debounceTimer = setTimeout(() => this.calculate(), this.debounceDelay);
    }
    
    /**
     * Main calculation method
     */
    calculate() {
        try {
            // Read unit at calculate time (form restore can change it without a change event)
            if (this.elements.distanceUnit) {
                this.distanceUnit = this.elements.distanceUnit.value === 'ft' ? 'ft' : 'm';
            }
            this.aspectRatio = this.elements.aspectRatioSelect?.value || '16:9';
            
            // Validate inputs; invalid values never fall back to defaults
            this.clearFieldErrors();
            const throwRatio = this.readField(this.elements.throwRatioInput, this.elements.throwRatioError);
            const distance = this.mode === 'distance'
                ? this.readField(this.elements.distanceInput, this.elements.distanceError)
                : this.distance;
            const screenSize = this.mode === 'screen'
                ? this.readField(this.elements.screenSizeInput, this.elements.screenSizeError)
                : this.screenSize;
            
            if (throwRatio === null || distance === null || screenSize === null) {
                this.syncResultLabelAndUnit();
                this.showPlaceholders();
                return;
            }
            
            this.throwRatio = throwRatio;
            this.distance = distance;
            this.screenSize = screenSize;
            
            // Get aspect ratio data
            const arData = this.aspectRatios[this.aspectRatio];
            if (!arData) return;
            
            let screenDiagonal, distanceMeters, screenWidthInches, screenHeightInches;
            
            if (this.mode === 'distance') {
                // Mode 1: Calculate screen size from distance
                distanceMeters = this.distanceUnit === 'ft' 
                    ? this.distance * this.conversions.ftToM 
                    : this.distance;
                
                // Screen width = Distance / Throw Ratio (in same units)
                // Convert distance to inches for calculation
                const distanceInches = distanceMeters * 100 / this.conversions.inToCm;
                screenWidthInches = distanceInches / this.throwRatio;
                
                // Calculate diagonal from width using aspect ratio
                screenDiagonal = screenWidthInches / arData.widthRatio;
                screenHeightInches = screenDiagonal * arData.heightRatio;
                
                // Update result display
                this.updateResultForDistance(screenDiagonal);
            } else {
                // Mode 2: Calculate distance from screen size
                screenDiagonal = this.screenSize;
                screenWidthInches = screenDiagonal * arData.widthRatio;
                screenHeightInches = screenDiagonal * arData.heightRatio;
                
                // Distance = Throw Ratio × Screen Width
                const distanceInches = this.throwRatio * screenWidthInches;
                distanceMeters = distanceInches * this.conversions.inToCm / 100;
                
                // Update result display
                this.updateResultForScreen(distanceMeters);
            }
            
            // Update details
            this.updateDetails(screenWidthInches, screenHeightInches, screenDiagonal, distanceMeters);
            
            // Update diagram
            this.updateDiagram(distanceMeters, screenDiagonal);
            this.trackCalculatorCompleted();
            
        } catch (error) {
            console.error('Calculation error:', error);
            this.showError('Calculation error');
        }
    }
    
    /**
     * Read and validate a numeric field against its HTML min/max.
     * Shows the field error and returns null when invalid.
     */
    readField(input, errorElement) {
        if (!input) return null;
        const raw = String(input.value).trim();
        const value = raw === '' ? NaN : Number(raw);
        const min = parseFloat(input.getAttribute('min'));
        const max = parseFloat(input.getAttribute('max'));
        
        let message = null;
        if (!isFinite(value)) {
            message = this.getTranslation(
                'ppiCalculator.errorInvalidNumber',
                this.getLocalizedFallback('errorInvalidNumber', 'Please enter a valid number')
            );
        } else if (value <= 0) {
            message = this.getTranslation(
                'ppiCalculator.errorNegativeValue',
                this.getLocalizedFallback('errorNegativeValue', 'Value must be greater than 0')
            );
        } else if ((isFinite(min) && value < min) || (isFinite(max) && value > max)) {
            message = this.getRangeMessage(min, max);
        }

        if (message) {
            input.classList.add('error');
            input.setAttribute('aria-invalid', 'true');
            if (errorElement) errorElement.textContent = message;
            return null;
        }
        return value;
    }

    /**
     * Re-render current calculation when translations arrive or language changes
     * without emitting a synthetic user analytics event.
     */
    recalculateForLocaleUpdate() {
        const previousInteraction = this.hasUserInteraction;
        this.hasUserInteraction = false;
        try {
            this.calculate();
        } finally {
            this.hasUserInteraction = previousInteraction;
        }
    }

    getLocalizedFallback(key, defaultValue) {
        const lang = this.getPageLanguage();
        const table = LOCALIZED_FALLBACKS[lang] || LOCALIZED_FALLBACKS.en;
        return table[key] || defaultValue;
    }

    syncResultLabelAndUnit() {
        if (this.mode === 'distance') {
            if (this.elements.resultLabel) {
                this.elements.resultLabel.textContent = this.getTranslation(
                    'projectionCalculator.screenSizeResult',
                    this.ssrFallbacks.screenSizeResult || 'Screen Size'
                );
            }
            if (this.elements.resultUnit) {
                this.elements.resultUnit.textContent = this.getTranslation(
                    'projectionCalculator.inchesUnit',
                    this.ssrFallbacks.inchesUnit || 'inches'
                );
            }
        } else {
            if (this.elements.resultLabel) {
                this.elements.resultLabel.textContent = this.getTranslation(
                    'projectionCalculator.distanceResult',
                    this.ssrFallbacks.distanceResult || this.getLocalizedFallback('distanceResult', 'Distance Required')
                );
            }
            if (this.elements.resultUnit) {
                this.elements.resultUnit.textContent = this.distanceUnit === 'ft'
                    ? this.getTranslation('projectionCalculator.feetUnit', this.ssrFallbacks.feetUnit || 'feet')
                    : this.getTranslation('projectionCalculator.metersUnit', this.ssrFallbacks.metersUnit || 'meters');
            }
        }
    }

    getRangeMessage(min, max) {
        const translated = this.getTranslation('ppiCalculator.errorOutOfRange', '', { min, max });
        if (translated) return translated;
        const template = this.getLocalizedFallback('errorOutOfRange', 'Value must be between {{min}} and {{max}}');
        return template.replace('{{min}}', String(min)).replace('{{max}}', String(max));
    }

    /**
     * Clear all field errors
     */
    clearFieldErrors() {
        [
            [this.elements.throwRatioInput, this.elements.throwRatioError],
            [this.elements.distanceInput, this.elements.distanceError],
            [this.elements.screenSizeInput, this.elements.screenSizeError],
            [this.elements.lumensInput, this.elements.lumensError]
        ].forEach(([input, errorElement]) => {
            input?.classList.remove('error');
            input?.removeAttribute('aria-invalid');
            if (errorElement && errorElement.textContent) errorElement.textContent = '';
        });
    }
    
    /**
     * Show placeholder results while inputs are invalid
     */
    showPlaceholders() {
        ['mainResult', 'screenWidth', 'screenHeight', 'screenArea', 'viewingDistance', 'footLamberts', 'distanceLabel', 'screenLabel'].forEach(key => {
            if (this.elements[key]) {
                this.elements[key].textContent = '--';
            }
        });
    }
    
    /**
     * Update result display for distance mode (showing screen size)
     */
    updateResultForDistance(screenDiagonal) {
        if (this.elements.mainResult) {
            this.elements.mainResult.textContent = Math.round(screenDiagonal);
        }
        if (this.elements.resultLabel) {
            this.elements.resultLabel.textContent = this.getTranslation(
                'projectionCalculator.screenSizeResult',
                this.ssrFallbacks.screenSizeResult || 'Screen Size'
            );
        }
        if (this.elements.resultUnit) {
            this.elements.resultUnit.textContent = this.getTranslation(
                'projectionCalculator.inchesUnit',
                this.ssrFallbacks.inchesUnit || 'inches'
            );
        }
    }

    trackCalculatorCompleted() {
        if (!this.hasUserInteraction || !window.ScreenSizeAnalytics) {
            return;
        }

        window.ScreenSizeAnalytics.trackCalculatorCompleted({
            page_id: 'projection-calculator',
            tool_name: 'projection_calculator',
            result_type: 'projection',
            tool_action: this.mode === 'distance' ? 'calculate_screen_size' : 'calculate_distance'
        });
    }
    
    /**
     * Update result display for screen mode (showing distance)
     */
    updateResultForScreen(distanceMeters) {
        let displayValue, unitText;
        
        if (this.distanceUnit === 'ft') {
            displayValue = (distanceMeters * this.conversions.mToFt).toFixed(1);
            unitText = this.getTranslation('projectionCalculator.feetUnit', this.ssrFallbacks.feetUnit || 'feet');
        } else {
            displayValue = distanceMeters.toFixed(2);
            unitText = this.getTranslation('projectionCalculator.metersUnit', this.ssrFallbacks.metersUnit || 'meters');
        }
        
        if (this.elements.mainResult) {
            this.elements.mainResult.textContent = displayValue;
        }
        if (this.elements.resultLabel) {
            this.elements.resultLabel.textContent = this.getTranslation(
                'projectionCalculator.distanceResult',
                this.ssrFallbacks.distanceResult || 'Distance Required'
            );
        }
        if (this.elements.resultUnit) {
            this.elements.resultUnit.textContent = unitText;
        }
    }
    
    /**
     * Update detail cards
     */
    updateDetails(widthInches, heightInches, diagonal, distanceMeters) {
        // Screen width
        if (this.elements.screenWidth) {
            const widthCm = widthInches * this.conversions.inToCm;
            this.elements.screenWidth.textContent = `${Math.round(widthInches)}" / ${Math.round(widthCm)}cm`;
        }
        
        // Screen height
        if (this.elements.screenHeight) {
            const heightCm = heightInches * this.conversions.inToCm;
            this.elements.screenHeight.textContent = `${Math.round(heightInches)}" / ${Math.round(heightCm)}cm`;
        }
        
        // Screen area
        if (this.elements.screenArea) {
            const areaSqFt = (widthInches * heightInches) / 144;
            const widthM = (widthInches * this.conversions.inToCm) / 100;
            const heightM = (heightInches * this.conversions.inToCm) / 100;
            const areaSqM = widthM * heightM;
            this.elements.screenArea.textContent = `${areaSqM.toFixed(1)} m² / ${areaSqFt.toFixed(1)} ft²`;
        }
        
        // Optimal viewing distance (1.5-2.5x diagonal)
        if (this.elements.viewingDistance) {
            const minViewM = (diagonal * 1.5 * this.conversions.inToCm) / 100;
            const maxViewM = (diagonal * 2.5 * this.conversions.inToCm) / 100;
            this.elements.viewingDistance.textContent = this.distanceUnit === 'ft'
                ? `${(minViewM * this.conversions.mToFt).toFixed(1)}-${(maxViewM * this.conversions.mToFt).toFixed(1)}ft`
                : `${minViewM.toFixed(1)}-${maxViewM.toFixed(1)}m`;
        }

        // Ambient Foot-Lamberts (fL = Lumens * Gain / Area_ft2)
        if (this.elements.footLamberts) {
            const lumens = this.elements.lumensInput
                ? this.readField(this.elements.lumensInput, this.elements.lumensError)
                : 2500;
            if (lumens === null) {
                this.elements.footLamberts.textContent = '--';
                return;
            }
            const areaSqFt = (widthInches * heightInches) / 144;
            const parsedGain = parseFloat(this.elements.gainSelect?.value);
            const gain = Number.isFinite(parsedGain) && parsedGain > 0 ? parsedGain : 1.0;
            const fl = areaSqFt > 0 ? (lumens * gain) / areaSqFt : 0;
            const isEnglishPage = this.getPageLanguage() === 'en';
            const rating = fl >= 40
                ? this.getTranslation('olabCalcB.projFlBright', isEnglishPage ? 'Bright Room' : '')
                : (fl >= 22
                    ? this.getTranslation('olabCalcB.projFlDim', isEnglishPage ? 'Dim Room' : '')
                    : (fl >= 14
                        ? this.getTranslation('olabCalcB.projFlThx', isEnglishPage ? 'THX Cinema' : '')
                        : this.getTranslation('olabCalcB.projFlDark', isEnglishPage ? 'Dark Room Only' : '')));
            this.elements.footLamberts.textContent = rating
                ? `${fl.toFixed(1)} fL (${rating})`
                : `${fl.toFixed(1)} fL`;
        }
    }
    
    /**
     * Update SVG diagram
     */
    updateDiagram(distanceMeters, screenDiagonal) {
        // Update distance label
        if (this.elements.distanceLabel) {
            const distDisplay = this.distanceUnit === 'ft'
                ? `${(distanceMeters * this.conversions.mToFt).toFixed(1)}ft`
                : `${distanceMeters.toFixed(1)}m`;
            this.elements.distanceLabel.textContent = distDisplay;
        }
        
        // Update screen label
        if (this.elements.screenLabel) {
            this.elements.screenLabel.textContent = `${Math.round(screenDiagonal)}"`;
        }
        
        // Adjust screen size in diagram (proportional)
        if (this.elements.screenRect) {
            // Scale screen height based on diagonal (60-150" range maps to 60-140 SVG units)
            const minScreen = 60, maxScreen = 150;
            const minHeight = 60, maxHeight = 140;
            const clampedDiagonal = Math.max(minScreen, Math.min(maxScreen, screenDiagonal));
            const screenHeight = minHeight + ((clampedDiagonal - minScreen) / (maxScreen - minScreen)) * (maxHeight - minHeight);
            const screenY = 100 - (screenHeight / 2);
            
            this.elements.screenRect.setAttribute('height', screenHeight);
            this.elements.screenRect.setAttribute('y', screenY);
            
            // Adjust light cone to match screen
            if (this.elements.lightCone) {
                this.elements.lightCone.setAttribute('points', 
                    `40,90 40,110 360,${screenY} 360,${screenY + screenHeight}`
                );
            }
        }
    }
    
    getPageLanguage() {
        const htmlLang = (document.documentElement?.getAttribute('lang') || '').trim().toLowerCase();
        return htmlLang ? htmlLang.split('-')[0] : 'en';
    }

    /**
     * Get translation or fallback safely without leaking undefined or English into non-EN pages
     */
    getTranslation(key, fallback, options = undefined) {
        const i18n = window.i18next;
        if (!i18n || typeof i18n.t !== 'function') {
            return fallback;
        }
        const pageLang = this.getPageLanguage();
        const activeLang = (typeof i18n.language === 'string' && i18n.language.trim())
            ? i18n.language.trim().split('-')[0].toLowerCase()
            : pageLang;
        const hasBundleCheck = typeof i18n.hasResourceBundle === 'function';
        const tryLang = (lng) => {
            if (hasBundleCheck && !i18n.hasResourceBundle(lng, 'translation')) {
                return null;
            }
            const opts = Object.assign({ lng, fallbackLng: false }, options || {});
            const translated = i18n.t(key, opts);
            if (typeof translated === 'string' && translated.trim() !== '' && translated !== key) {
                return translated;
            }
            return null;
        };

        const primary = tryLang(activeLang);
        if (primary !== null) return primary;
        if (activeLang !== pageLang) {
            const byPage = tryLang(pageLang);
            if (byPage !== null) return byPage;
        }
        return fallback;
    }
    
    /**
     * Show error message
     */
    showError(message) {
        console.error('Projection Calculator error:', message);
        if (this.elements.mainResult) {
            this.elements.mainResult.textContent = '--';
        }
    }
    
    /**
     * Cleanup
     */
    destroy() {
        if (this.debounceTimer) {
            clearTimeout(this.debounceTimer);
        }
        console.log('Projection Calculator destroyed');
    }
}

/**
 * Update translations for Projection Calculator
 */
export function updateProjectionCalculatorTranslations() {
    console.log('🌍 Updating Projection Calculator translations...');
    
    const i18n = window.i18next;
    if (!i18n || !i18n.isInitialized || typeof i18n.t !== 'function') {
        console.warn('⚠️ i18next not initialized yet');
        return;
    }
    
    try {
        const htmlLang = (document.documentElement?.getAttribute('lang') || '').trim().toLowerCase();
        const pageLang = htmlLang ? htmlLang.split('-')[0] : 'en';
        const activeLang = (typeof i18n.language === 'string' && i18n.language.trim())
            ? i18n.language.trim().split('-')[0].toLowerCase()
            : pageLang;
        const hasBundle = typeof i18n.hasResourceBundle !== 'function' || i18n.hasResourceBundle(activeLang, 'translation');

        if (hasBundle) {
            // Update all elements with data-i18n attribute
            const elements = document.querySelectorAll('[data-i18n]');
            elements.forEach(element => {
                const key = element.getAttribute('data-i18n');
                if (key && (key.startsWith('projectionCalculator.') || key.startsWith('olabCalcB.'))) {
                    const translation = i18n.t(key, { lng: activeLang, fallbackLng: false });
                    if (typeof translation === 'string' && translation.trim() !== '' && translation !== key) {
                        element.textContent = translation;
                    }
                }
            });
        }

        if (window.__projectionCalculatorInstance) {
            window.__projectionCalculatorInstance.recalculateForLocaleUpdate();
        }
        
        console.log('✅ Projection Calculator translations updated');
    } catch (error) {
        console.error('❌ Error updating translations:', error);
    }
}

/**
 * Initialize Projection Calculator
 */
export function initializeProjectionCalculator() {
    if (window.__projectionCalculatorInitialized) {
        console.log('Projection Calculator already initialized');
        return;
    }

    window.__projectionCalculatorInitialized = true;
    console.log('🚀 Starting Projection Calculator initialization...');
    
    // Listen for translation updates
    window.addEventListener('translationsUpdated', updateProjectionCalculatorTranslations);
    window.addEventListener('languageChanged', updateProjectionCalculatorTranslations);
    document.addEventListener('i18nextInitialized', updateProjectionCalculatorTranslations);
    
    const boot = () => {
        const calculator = new ProjectionCalculator();
        window.__projectionCalculatorInstance = calculator;
        calculator.init();
        updateProjectionCalculatorTranslations();
    };

    // Wait for DOM
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }
}

// Auto-initialize
if (typeof window !== 'undefined') {
    // Check if we're on the projection calculator page
    if (document.getElementById('throw-ratio') || document.getElementById('projector-distance')) {
        initializeProjectionCalculator();
    }
}
