// ppi-calculator.js - PPI Calculator functionality

const LOCALIZED_FALLBACKS = {
    en: {
        lowDensity: 'Low Density',
        mediumDensity: 'Medium Density',
        highDensity: 'High Density',
        veryHighDensity: 'Very High Density',
        contextStandard: 'Standard resolution display.',
        contextRetina: "High-resolution 'Retina' display, great for sharp text and images.",
        contextProfessional: 'Very high-resolution display, excellent for professional creative work.',
        acuityRetina: 'Retina',
        acuityCrisp: 'Crisp',
        acuityVisibleGrid: 'Visible grid',
        errorInvalidNumber: 'Please enter a valid number',
        errorNegativeValue: 'Value must be greater than 0',
        errorOutOfRange: 'Value must be between {{min}} and {{max}}',
        errorCalculation: 'An error occurred during calculation'
    },
    zh: {
        lowDensity: '低密度',
        mediumDensity: '中等密度',
        highDensity: '高密度',
        veryHighDensity: '超高密度',
        contextStandard: '标准分辨率显示器。',
        contextRetina: '高分辨率"Retina"显示器，非常适合清晰的文字和图像。',
        contextProfessional: '超高分辨率显示器，非常适合专业创意工作。',
        acuityRetina: '视网膜级',
        acuityCrisp: '清晰',
        acuityVisibleGrid: '可见像素格',
        errorInvalidNumber: '请输入有效的数字',
        errorNegativeValue: '值必须大于 0',
        errorOutOfRange: '值必须在 {{min}} 到 {{max}} 之间',
        errorCalculation: '计算过程中出现错误'
    },
    de: {
        lowDensity: 'Niedrige Dichte',
        mediumDensity: 'Mittlere Dichte',
        highDensity: 'Hohe Dichte',
        veryHighDensity: 'Sehr hohe Dichte',
        contextStandard: 'Display mit Standardauflösung.',
        contextRetina: 'Hochauflösendes Retina-Display für scharfe Texte und klare Bilder.',
        contextProfessional: 'Display mit sehr hoher Pixeldichte für präzise Kreativarbeit.',
        acuityRetina: 'Retina',
        acuityCrisp: 'Scharf',
        acuityVisibleGrid: 'Sichtbares Raster',
        errorInvalidNumber: 'Bitte gib eine gültige Zahl ein',
        errorNegativeValue: 'Wert muss größer als 0 sein',
        errorOutOfRange: 'Wert muss zwischen {{min}} und {{max}} liegen',
        errorCalculation: 'Bei der Berechnung ist ein Fehler aufgetreten'
    },
    es: {
        lowDensity: 'Densidad Baja',
        mediumDensity: 'Densidad Media',
        highDensity: 'Densidad Alta',
        veryHighDensity: 'Densidad Muy Alta',
        contextStandard: 'Pantalla de resolución estándar.',
        contextRetina: 'Pantalla de alta resolución «Retina», ideal para texto e imágenes nítidos.',
        contextProfessional: 'Pantalla de densidad muy alta, excelente para trabajo creativo profesional.',
        acuityRetina: 'Retina',
        acuityCrisp: 'Nítido',
        acuityVisibleGrid: 'Rejilla visible',
        errorInvalidNumber: 'Por favor ingresa un número válido',
        errorNegativeValue: 'El valor debe ser mayor que 0',
        errorOutOfRange: 'El valor debe estar entre {{min}} y {{max}}',
        errorCalculation: 'Ocurrió un error durante el cálculo'
    },
    pt: {
        lowDensity: 'Baixa Densidade',
        mediumDensity: 'Densidade Média',
        highDensity: 'Alta Densidade',
        veryHighDensity: 'Densidade Muito Alta',
        contextStandard: 'Display de resolução padrão.',
        contextRetina: "Display de alta resolução 'Retina', excelente para textos e imagens nítidos.",
        contextProfessional: 'Display de resolução muito alta, excelente para trabalho criativo profissional.',
        acuityRetina: 'Retina',
        acuityCrisp: 'Nítido',
        acuityVisibleGrid: 'Grade visível',
        errorInvalidNumber: 'Por favor, insira um número válido',
        errorNegativeValue: 'O valor deve ser maior que 0',
        errorOutOfRange: 'O valor deve estar entre {{min}} e {{max}}',
        errorCalculation: 'Ocorreu um erro durante o cálculo'
    },
    fr: {
        lowDensity: 'Faible densité',
        mediumDensity: 'Densité moyenne',
        highDensity: 'Haute densité',
        veryHighDensity: 'Très haute densité',
        contextStandard: 'Écran de résolution standard.',
        contextRetina: 'Écran haute résolution « Retina », idéal pour un texte et des images nets.',
        contextProfessional: 'Écran très haute résolution, excellent pour le travail créatif professionnel.',
        acuityRetina: 'Retina',
        acuityCrisp: 'Net',
        acuityVisibleGrid: 'Grille visible',
        errorInvalidNumber: 'Veuillez entrer un nombre valide',
        errorNegativeValue: 'La valeur doit être supérieure à 0',
        errorOutOfRange: 'La valeur doit être entre {{min}} et {{max}}',
        errorCalculation: 'Une erreur est survenue lors du calcul'
    }
};

/**
 * PPI Calculator Class
 * Handles PPI calculation logic and user interface interactions
 */
export class PPICalculator {
    constructor() {
        this.horizontalPixels = 0;
        this.verticalPixels = 0;
        this.diagonalInches = 0;
        this.result = 0;
        this.isValid = false;

        // DOM elements
        this.elements = {
            horizontalInput: null,
            verticalInput: null,
            diagonalInput: null,
            resultValue: null,
            pixelDiagonal: null,
            screenDensity: null,
            resultDetails: null,
            contextComment: null,
            presetButtons: [],
            errorElements: {}
        };

        this.baseDescribedBy = {};

        // Validation constraints
        this.constraints = {
            pixels: { min: 1, max: 20000 },
            diagonal: { min: 0.1, max: 300 }
        };

        // Debounce timer
        this.debounceTimer = null;
        this.debounceDelay = 300;
        this.hasUserInteraction = false;
    }

    /**
     * Initialize the calculator
     */
    init() {
        console.log('🧮 Initializing PPI Calculator...');

        try {
            this.bindElements();
            this.setupEventListeners();
            this.calculate({ suppressAnalytics: true });
            console.log('✅ PPI Calculator initialized successfully');
        } catch (error) {
            console.error('❌ Failed to initialize PPI Calculator:', error);
        }
    }

    /**
     * Bind DOM elements
     */
    bindElements() {
        this.elements.horizontalInput = document.getElementById('horizontal-pixels');
        this.elements.verticalInput = document.getElementById('vertical-pixels');
        this.elements.diagonalInput = document.getElementById('diagonal-inches');
        this.elements.resultValue = document.getElementById('ppi-result');
        this.elements.pixelDiagonal = document.getElementById('pixel-diagonal');
        this.elements.screenDensity = document.getElementById('screen-density');
        this.elements.resultDetails = document.getElementById('result-details');
        this.elements.contextComment = document.getElementById('context-comment');
        this.elements.liveValue = document.getElementById('ppi-live-value');
        this.elements.liveDensity = document.getElementById('ppi-live-density');
        this.elements.dotPitch = document.getElementById('ppi-dot-pitch');
        this.elements.viewingDistance = document.getElementById('ppi-viewing-distance');
        this.elements.viewingDistanceLabel = document.getElementById('ppi-viewing-distance-label');
        this.elements.ppdValue = document.getElementById('ppi-ppd-value');
        this.elements.retinaDistance = document.getElementById('ppi-retina-distance');
        this.elements.ppdBar = document.getElementById('ppi-ppd-bar');
        this.elements.presetButtons = Array.from(document.querySelectorAll('.ppi-preset-btn'));

        // Error message elements
        this.elements.errorElements = {
            horizontal: document.getElementById('horizontal-pixels-error'),
            vertical: document.getElementById('vertical-pixels-error'),
            diagonal: document.getElementById('diagonal-inches-error')
        };

        // Validate that all required elements exist
        const requiredElements = [
            'horizontalInput', 'verticalInput', 'diagonalInput',
            'resultValue', 'pixelDiagonal', 'screenDensity', 'resultDetails'
        ];

        for (const elementName of requiredElements) {
            if (!this.elements[elementName]) {
                throw new Error(`Required element not found: ${elementName}`);
            }
        }

        // Prevent bulk i18n.js [data-i18n] sweeps from overwriting live calculated readouts
        [this.elements.screenDensity, this.elements.liveDensity, this.elements.contextComment].forEach(el => {
            if (el && el.hasAttribute('data-i18n')) {
                el.removeAttribute('data-i18n');
            }
        });

        // Ensure error elements are accessible live regions
        Object.values(this.elements.errorElements).forEach(errEl => {
            if (errEl) {
                errEl.setAttribute('role', 'alert');
                errEl.setAttribute('aria-live', 'polite');
            }
        });

        // Preserve baseline aria-describedby ids for each input
        [this.elements.horizontalInput, this.elements.verticalInput, this.elements.diagonalInput].forEach(inp => {
            if (inp && inp.id) {
                this.baseDescribedBy[inp.id] = (inp.getAttribute('aria-describedby') || '').trim();
            }
        });
    }

    /**
     * Setup event listeners
     */
    setupEventListeners() {
        // Input event listeners with debouncing
        this.elements.horizontalInput.addEventListener('input', () => {
            this.hasUserInteraction = true;
            this.debouncedCalculate();
        });

        this.elements.verticalInput.addEventListener('input', () => {
            this.hasUserInteraction = true;
            this.debouncedCalculate();
        });

        this.elements.diagonalInput.addEventListener('input', () => {
            this.hasUserInteraction = true;
            this.debouncedCalculate();
        });

        // Blur event listeners for immediate validation
        this.elements.horizontalInput.addEventListener('blur', () => {
            this.validateInput('horizontal');
        });

        this.elements.verticalInput.addEventListener('blur', () => {
            this.validateInput('vertical');
        });

        this.elements.diagonalInput.addEventListener('blur', () => {
            this.validateInput('diagonal');
        });

        // Prevent invalid characters
        [this.elements.horizontalInput, this.elements.verticalInput, this.elements.diagonalInput].forEach(input => {
            input.addEventListener('keypress', (e) => {
                const allowedKeys = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '.', 'Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 'Tab'];
                if (!allowedKeys.includes(e.key) && !e.ctrlKey && !e.metaKey) {
                    e.preventDefault();
                }
            });
        });

        this.elements.presetButtons.forEach(button => {
            button.addEventListener('click', () => {
                this.applyPreset(button);
            });
        });

        if (this.elements.viewingDistance) {
            this.elements.viewingDistance.addEventListener('input', () => {
                this.updateAcuityMeter();
            });
        }
    }

    /**
     * Apply a common screen preset and calculate immediately.
     * @param {HTMLButtonElement} button - Preset button with data values
     */
    applyPreset(button) {
        const width = button.getAttribute('data-width');
        const height = button.getAttribute('data-height');
        const diagonal = button.getAttribute('data-diagonal');

        if (!width || !height || !diagonal) {
            return;
        }

        clearTimeout(this.debounceTimer);
        this.elements.horizontalInput.value = width;
        this.elements.verticalInput.value = height;
        this.elements.diagonalInput.value = diagonal;
        this.hasUserInteraction = true;
        this.calculate();
    }

    /**
     * Keep preset button active highlight and aria-pressed synced with current inputs
     */
    syncActivePreset() {
        const h = Number(this.elements.horizontalInput.value.trim());
        const v = Number(this.elements.verticalInput.value.trim());
        const d = Number(this.elements.diagonalInput.value.trim());
        const hasValues = Number.isFinite(h) && Number.isFinite(v) && Number.isFinite(d)
            && this.elements.horizontalInput.value.trim() !== ''
            && this.elements.verticalInput.value.trim() !== ''
            && this.elements.diagonalInput.value.trim() !== '';

        this.elements.presetButtons.forEach(button => {
            const bw = Number(button.getAttribute('data-width'));
            const bh = Number(button.getAttribute('data-height'));
            const bd = Number(button.getAttribute('data-diagonal'));
            const isMatch = hasValues && bw === h && bh === v && Math.abs(bd - d) < 1e-6;
            button.classList.toggle('is-active', isMatch);
            button.setAttribute('aria-pressed', isMatch ? 'true' : 'false');
        });
    }

    /**
     * Debounced calculation to improve performance
     */
    debouncedCalculate() {
        clearTimeout(this.debounceTimer);
        this.debounceTimer = setTimeout(() => {
            this.calculate();
        }, this.debounceDelay);
    }

    /**
     * Re-render dynamic localized labels without firing analytics
     */
    recalculateForLocaleUpdate() {
        this.calculate({ suppressAnalytics: true });
    }

    /**
     * Parse live numeric value directly from an input element
     */
    parseLiveInput(inputElement) {
        if (!inputElement) return { raw: '', badInput: false, value: NaN };
        const badInput = Boolean(inputElement.validity && inputElement.validity.badInput);
        const raw = (inputElement.value || '').trim();
        const value = raw === '' ? NaN : Number(raw);
        return { raw, badInput, value };
    }

    /**
     * Main calculation method
     */
    calculate(options = {}) {
        try {
            const horizontalValid = this.validateInput('horizontal');
            const verticalValid = this.validateInput('vertical');
            const diagonalValid = this.validateInput('diagonal');

            this.syncActivePreset();

            this.isValid = horizontalValid && verticalValid && diagonalValid;

            if (this.isValid) {
                this.horizontalPixels = Number(this.elements.horizontalInput.value.trim());
                this.verticalPixels = Number(this.elements.verticalInput.value.trim());
                this.diagonalInches = Number(this.elements.diagonalInput.value.trim());

                const pixelDiagonal = Math.sqrt(
                    this.horizontalPixels * this.horizontalPixels +
                    this.verticalPixels * this.verticalPixels
                );

                this.result = pixelDiagonal / this.diagonalInches;

                this.updateResult();
                this.updateDetails(pixelDiagonal);
                if (!options.suppressAnalytics) {
                    this.trackCalculatorCompleted();
                }
            } else {
                this.horizontalPixels = 0;
                this.verticalPixels = 0;
                this.diagonalInches = 0;
                this.result = 0;
                this.clearResults();
            }
        } catch (error) {
            console.error('Calculation error:', error);
            this.showError('calculation', this.getErrorMessage('calculationError'));
        }
    }

    /**
     * Validate individual input using live DOM value (never stale cached numbers)
     * @param {string} inputType - Type of input ('horizontal', 'vertical', 'diagonal')
     * @returns {boolean} - Whether the input is valid
     */
    validateInput(inputType) {
        let constraints, inputElement, errorElement;

        switch (inputType) {
            case 'horizontal':
                constraints = this.constraints.pixels;
                inputElement = this.elements.horizontalInput;
                errorElement = this.elements.errorElements.horizontal;
                break;
            case 'vertical':
                constraints = this.constraints.pixels;
                inputElement = this.elements.verticalInput;
                errorElement = this.elements.errorElements.vertical;
                break;
            case 'diagonal':
                constraints = this.constraints.diagonal;
                inputElement = this.elements.diagonalInput;
                errorElement = this.elements.errorElements.diagonal;
                break;
            default:
                return false;
        }

        // Clear previous error state
        this.clearError(inputElement, errorElement);

        const { raw, badInput, value } = this.parseLiveInput(inputElement);

        if (badInput) {
            this.showInputError(inputElement, errorElement, this.getErrorMessage('invalidNumber'));
            return false;
        }

        // Empty input: invalid for calculation, do not show an intrusive error
        if (raw === '') {
            return false;
        }

        // Check if value is a valid finite number
        if (!Number.isFinite(value)) {
            this.showInputError(inputElement, errorElement, this.getErrorMessage('invalidNumber'));
            return false;
        }

        // Check if value is positive
        if (value <= 0) {
            this.showInputError(inputElement, errorElement, this.getErrorMessage('negativeValue'));
            return false;
        }

        // Check if value is within range
        if (value < constraints.min || value > constraints.max) {
            this.showInputError(
                inputElement,
                errorElement,
                this.getErrorMessage('outOfRange', constraints.min, constraints.max)
            );
            return false;
        }

        return true;
    }

    /**
     * Update the result display
     */
    updateResult() {
        if (this.isValid && this.result > 0) {
            const roundedResult = Math.round(this.result * 100) / 100;
            this.elements.resultValue.textContent = roundedResult.toFixed(2);
            this.elements.resultDetails.style.display = 'block';
        } else {
            this.elements.resultValue.textContent = '--';
            this.elements.resultDetails.style.display = 'none';
        }
    }

    /**
     * Mirror result and density label into the mobile live result bar (optional element)
     */
    syncLiveResult() {
        if (this.elements.liveValue) {
            this.elements.liveValue.textContent = this.elements.resultValue.textContent;
        }
        if (this.elements.liveDensity) {
            const hasResult = this.isValid && this.result > 0;
            this.elements.liveDensity.textContent = hasResult ? this.elements.screenDensity.textContent : '';
        }
    }

    /**
     * Get contextual comment based on PPI value
     * @returns {string} - Contextual comment for the PPI result
     */
    getContextualComment() {
        if (this.result < 150) {
            return this.getTranslation(
                'ppiCalculator.context.standard',
                this.getLocalizedFallback('contextStandard')
            );
        } else if (this.result <= 300) {
            return this.getTranslation(
                'ppiCalculator.context.retina',
                this.getLocalizedFallback('contextRetina')
            );
        }
        return this.getTranslation(
            'ppiCalculator.context.professional',
            this.getLocalizedFallback('contextProfessional')
        );
    }

    /**
     * Update additional details
     * @param {number} pixelDiagonal - Calculated pixel diagonal
     */
    updateDetails(pixelDiagonal) {
        if (this.elements.pixelDiagonal) {
            this.elements.pixelDiagonal.textContent = Math.round(pixelDiagonal).toLocaleString('en-US');
        }

        if (this.elements.screenDensity) {
            let densityCategory = '';
            if (this.result < 120) {
                densityCategory = this.getTranslation(
                    'ppiCalculator.lowDensity',
                    this.getLocalizedFallback('lowDensity')
                );
            } else if (this.result < 200) {
                densityCategory = this.getTranslation(
                    'ppiCalculator.mediumDensity',
                    this.getLocalizedFallback('mediumDensity')
                );
            } else if (this.result < 300) {
                densityCategory = this.getTranslation(
                    'ppiCalculator.highDensity',
                    this.getLocalizedFallback('highDensity')
                );
            } else {
                densityCategory = this.getTranslation(
                    'ppiCalculator.veryHighDensity',
                    this.getLocalizedFallback('veryHighDensity')
                );
            }
            this.elements.screenDensity.textContent = densityCategory;
        }

        // Update contextual comment
        if (this.elements.contextComment) {
            const contextComment = this.getContextualComment();
            this.elements.contextComment.textContent = contextComment;
            this.elements.contextComment.style.display = 'block';
        }
        this.syncLiveResult();
        this.updateAcuityMeter();
    }

    /**
     * Update subpixel dot pitch (mm) and viewing-distance PPD acuity meter
     */
    updateAcuityMeter() {
        const distCm = this.elements.viewingDistance ? parseFloat(this.elements.viewingDistance.value) || 65 : 65;
        if (this.elements.viewingDistanceLabel) {
            this.elements.viewingDistanceLabel.textContent = `${distCm} cm`;
        }
        if (!this.isValid || !(this.result > 0)) {
            if (this.elements.dotPitch) this.elements.dotPitch.textContent = '--';
            if (this.elements.ppdValue) this.elements.ppdValue.textContent = '--';
            if (this.elements.retinaDistance) this.elements.retinaDistance.textContent = '--';
            if (this.elements.ppdBar) this.elements.ppdBar.style.width = '0%';
            return;
        }
        const dotPitchMm = 25.4 / this.result;
        const ppd = 2 * (distCm / 2.54) * Math.tan(Math.PI / 360) * this.result;
        const retinaCm = Math.round((60 / (2 * Math.tan(Math.PI / 360) * this.result)) * 2.54);
        if (this.elements.dotPitch) {
            this.elements.dotPitch.textContent = `${dotPitchMm.toFixed(3)} mm`;
        }
        if (this.elements.ppdValue) {
            const acuityTag = ppd >= 60
                ? this.getTranslation('olabCalcA.acuityRetina', this.getLocalizedFallback('acuityRetina'))
                : (ppd >= 45
                    ? this.getTranslation('olabCalcA.acuityCrisp', this.getLocalizedFallback('acuityCrisp'))
                    : this.getTranslation('olabCalcA.acuityVisibleGrid', this.getLocalizedFallback('acuityVisibleGrid')));
            this.elements.ppdValue.textContent = `${ppd.toFixed(1)} PPD (${acuityTag})`;
        }
        if (this.elements.retinaDistance) {
            this.elements.retinaDistance.textContent = `${retinaCm} cm`;
        }
        if (this.elements.ppdBar) {
            const pct = Math.min(100, Math.max(8, Math.round((ppd / 90) * 100)));
            this.elements.ppdBar.style.width = `${pct}%`;
        }
    }

    /**
     * Clear all results including contextual comment
     */
    clearResults() {
        this.elements.resultValue.textContent = '--';
        this.elements.resultDetails.style.display = 'none';
        if (this.elements.pixelDiagonal) {
            this.elements.pixelDiagonal.textContent = '--';
        }
        if (this.elements.screenDensity) {
            this.elements.screenDensity.textContent = '--';
        }
        if (this.elements.contextComment) {
            this.elements.contextComment.textContent = '';
            this.elements.contextComment.style.display = 'none';
        }
        if (this.elements.liveValue) {
            this.elements.liveValue.textContent = '--';
        }
        if (this.elements.liveDensity) {
            this.elements.liveDensity.textContent = '';
        }
        if (this.elements.dotPitch) this.elements.dotPitch.textContent = '--';
        if (this.elements.ppdValue) this.elements.ppdValue.textContent = '--';
        if (this.elements.retinaDistance) this.elements.retinaDistance.textContent = '--';
        if (this.elements.ppdBar) this.elements.ppdBar.style.width = '0%';
    }

    /**
     * Show input error with smooth animation and accessibility attributes
     * @param {HTMLElement} inputElement - Input element
     * @param {HTMLElement} errorElement - Error message element
     * @param {string} message - Error message
     */
    showInputError(inputElement, errorElement, message) {
        inputElement.classList.add('error');
        inputElement.setAttribute('aria-invalid', 'true');
        if (errorElement) {
            errorElement.textContent = message;
            if (errorElement.id) {
                const base = this.baseDescribedBy[inputElement.id] || '';
                const ids = base ? `${base} ${errorElement.id}` : errorElement.id;
                inputElement.setAttribute('aria-describedby', ids);
            }
            // Force reflow to ensure content is set before CSS animation
            errorElement.offsetHeight;
        }
    }

    /**
     * Clear input error and restore baseline accessibility attributes
     * @param {HTMLElement} inputElement - Input element
     * @param {HTMLElement} errorElement - Error message element
     */
    clearError(inputElement, errorElement) {
        inputElement.classList.remove('error');
        inputElement.removeAttribute('aria-invalid');
        const base = this.baseDescribedBy[inputElement.id];
        if (base) {
            inputElement.setAttribute('aria-describedby', base);
        } else {
            inputElement.removeAttribute('aria-describedby');
        }
        if (errorElement && errorElement.textContent) {
            errorElement.textContent = '';
        }
    }

    /**
     * Clear all errors with animation
     */
    clearAllErrors() {
        const errorElements = [
            this.elements.errorElements.horizontal,
            this.elements.errorElements.vertical,
            this.elements.errorElements.diagonal
        ];

        const inputElements = [
            this.elements.horizontalInput,
            this.elements.verticalInput,
            this.elements.diagonalInput
        ];

        errorElements.forEach((errorElement, index) => {
            if (errorElement && inputElements[index]) {
                this.clearError(inputElements[index], errorElement);
            }
        });
    }

    getPageLanguage() {
        const htmlLang = (document.documentElement?.getAttribute('lang') || '').trim().toLowerCase();
        return htmlLang ? htmlLang.split('-')[0] : 'en';
    }

    getLocalizedFallback(field, options = null) {
        const pageLang = this.getPageLanguage();
        const dict = LOCALIZED_FALLBACKS[pageLang] || LOCALIZED_FALLBACKS.en;
        let text = dict[field] || LOCALIZED_FALLBACKS.en[field] || '';
        if (options && text) {
            Object.entries(options).forEach(([k, v]) => {
                text = text.replace(new RegExp(`\\{\\{${k}\\}\\}`, 'g'), String(v));
            });
        }
        return text;
    }

    /**
     * Get translation or localized fallback safely without leaking undefined, raw keys, or English/Chinese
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
     * Get localized error message
     * @param {string} errorType - Type of error
     * @param {number} min - Minimum value (for range errors)
     * @param {number} max - Maximum value (for range errors)
     * @returns {string} - Localized error message
     */
    getErrorMessage(errorType, min, max) {
        switch (errorType) {
            case 'invalidNumber':
                return this.getTranslation(
                    'ppiCalculator.errorInvalidNumber',
                    this.getLocalizedFallback('errorInvalidNumber')
                );
            case 'negativeValue':
                return this.getTranslation(
                    'ppiCalculator.errorNegativeValue',
                    this.getLocalizedFallback('errorNegativeValue')
                );
            case 'outOfRange':
                return this.getTranslation(
                    'ppiCalculator.errorOutOfRange',
                    this.getLocalizedFallback('errorOutOfRange', { min, max }),
                    { min, max }
                );
            case 'calculationError':
                return this.getTranslation(
                    'ppiCalculator.errorCalculation',
                    this.getLocalizedFallback('errorCalculation')
                );
            default:
                return this.getLocalizedFallback('errorInvalidNumber');
        }
    }

    /**
     * Show general error message
     * @param {string} type - Error type
     * @param {string} message - Error message
     */
    showError(type, message) {
        console.error(`PPI Calculator ${type} error:`, message);
    }

    trackCalculatorCompleted() {
        if (!this.hasUserInteraction || !window.ScreenSizeAnalytics) {
            return;
        }

        window.ScreenSizeAnalytics.trackCalculatorCompleted({
            page_id: 'ppi-calculator',
            tool_name: 'ppi_calculator',
            result_type: 'ppi'
        });
    }

    /**
     * Cleanup method
     */
    destroy() {
        if (this.debounceTimer) {
            clearTimeout(this.debounceTimer);
        }
        console.log('PPI Calculator destroyed');
    }
}

/**
 * Update PPI Calculator translations
 */
export function updatePPICalculatorTranslations() {
    console.log('🌍 Updating PPI Calculator translations...');

    const i18n = window.i18next;
    if (!i18n || !i18n.isInitialized || typeof i18n.t !== 'function') {
        console.warn('⚠️ i18next not initialized yet, skipping PPI calculator translation update');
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
            const elementsToTranslate = document.querySelectorAll('[data-i18n]');
            elementsToTranslate.forEach(element => {
                const key = element.getAttribute('data-i18n');
                if (key && (key.startsWith('ppiCalculator.') || key.startsWith('olabCalcA.'))) {
                    const translation = i18n.t(key, { lng: activeLang, fallbackLng: false });
                    if (typeof translation === 'string' && translation.trim() !== '' && translation !== key) {
                        element.textContent = translation;
                    }
                }
            });

            const placeholderElements = document.querySelectorAll('[data-i18n-placeholder]');
            placeholderElements.forEach(element => {
                const key = element.getAttribute('data-i18n-placeholder');
                if (key && (key.startsWith('ppiCalculator.') || key.startsWith('olabCalcA.'))) {
                    const translation = i18n.t(key, { lng: activeLang, fallbackLng: false });
                    if (typeof translation === 'string' && translation.trim() !== '' && translation !== key) {
                        element.placeholder = translation;
                    }
                }
            });
        }

        if (window.__ppiCalculatorInstance) {
            window.__ppiCalculatorInstance.recalculateForLocaleUpdate();
        }

        console.log('✅ PPI Calculator translations updated successfully');
    } catch (error) {
        console.error('❌ Error updating PPI Calculator translations:', error);
    }
}

/**
 * Initialize PPI Calculator
 * This function is called from the main application
 */
export function initializePPICalculator() {
    if (window.__ppiCalculatorInitialized) {
        console.log('PPI Calculator already initialized');
        return;
    }

    window.__ppiCalculatorInitialized = true;
    console.log('🚀 Starting PPI Calculator initialization...');

    window.addEventListener('translationsUpdated', updatePPICalculatorTranslations);
    window.addEventListener('languageChanged', updatePPICalculatorTranslations);
    document.addEventListener('i18nextInitialized', updatePPICalculatorTranslations);

    const boot = () => {
        const calculator = new PPICalculator();
        window.__ppiCalculatorInstance = calculator;
        calculator.init();
        updatePPICalculatorTranslations();
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }
}

// Auto-initialize if this script is loaded directly (for testing)
if (typeof window !== 'undefined' && window.location.pathname.includes('/ppi-calculator')) {
    if (!document.currentScript || !document.currentScript.type || document.currentScript.type !== 'module') {
        initializePPICalculator();
    }
}
