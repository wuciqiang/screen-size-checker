// core-optimized.js - Phase 1.1 JavaScript濠电偞娼欓崥瀣晪闁?
// 闂備浇妗ㄩ悞锕€顭囧▎鎾崇畺閹兼番鍔岄崘鈧紓浣割儓濞夋洘淇婇崶顒佺厱闁哄啫鍊搁弸娆撴煕韫囨枂顏囩亽闂佺偨鍎村▍鏇㈠磻閵夆晜鐓ユ繛鎴烆焾鐎氫即鏌涢敐鍫燁仩濞存粍鎮傞獮鍫ュ箼閻闂佽崵濮村ú顓㈠绩闁秵鍎戝ù鐓庣摠閺咁剟鎮橀悙璺轰汗缂佺姳绮欓弻鐔兼⒐閹邦喖濡芥繝鈷€鍐х€殿喖鐏氬鍕緞瀹€鈧幊婵嬫⒑閸涘﹥顥栫紒缁樼箞閸┾偓妞ゆ帊鐒﹂～妤冪磼妫版繂浜為柍褜鍓涢幊鎾诲嫉椤掑嫬姹查柨婵嗩槸缁?
console.log('濡絽鍟悾?Starting core-optimized.js...');

// ====== 闂備礁鎼粔鍫曗€﹂崼銏㈢处闁诡垎灞芥櫊闂侀潧顦崕鍗烆嚗閺冨牊鐓曢柟杈剧到琚氶梺?======

/**
 * Debounce function to limit function calls
 */
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

/**
 * Calculate aspect ratio from width and height
 */
function calculateAspectRatio(width, height) {
    const gcd = (a, b) => {
        while (b !== 0) {
            const temp = b;
            b = a % b;
            a = temp;
        }
        return a;
    };

    const divisor = gcd(width, height);
    if (!divisor || !isFinite(divisor)) {
        return '--';
    }
    const aspectWidth = width / divisor;
    const aspectHeight = height / divisor;

    const commonRatios = {
        '16:9': [16, 9],
        '16:10': [16, 10],
        '4:3': [4, 3],
        '3:2': [3, 2],
        '21:9': [21, 9],
        '1:1': [1, 1]
    };

    for (const [ratio, [w, h]] of Object.entries(commonRatios)) {
        if (aspectWidth === w && aspectHeight === h) {
            return ratio;
        }
    }

    // Reduced forms that are marketed under a common name (8:5 panels are 16:10, ultrawides are 21:9)
    const ratioAliases = {
        '8:5': '16:10',
        '7:3': '21:9',
        '64:27': '21:9',
        '43:18': '21:9',
        '12:5': '21:9'
    };
    const alias = ratioAliases[`${aspectWidth}:${aspectHeight}`];
    if (alias) {
        return alias;
    }

    return `${aspectWidth}:${aspectHeight}`;
}

// Friendly aspect-ratio label for display. Keep calculateAspectRatio untouched; this wraps it.
// Classic-script copy of formatAspectRatioDisplay in js/utils.js (keep in sync;
// test/aspect-ratio-display-test.js checks parity).
const DISPLAY_COMMON_RATIOS = [
    ['16:9', 16, 9], ['16:10', 16, 10], ['4:3', 4, 3], ['3:2', 3, 2], ['5:4', 5, 4],
    ['21:9', 21, 9], ['32:9', 32, 9], ['1:1', 1, 1],
    ['9:16', 9, 16], ['10:16', 10, 16], ['3:4', 3, 4], ['2:3', 2, 3], ['9:19.5', 9, 19.5]
];

function formatAspectRatioDisplay(width, height) {
    if (!(width > 0 && height > 0)) {
        return '--';
    }
    const ratio = calculateAspectRatio(width, height);
    if (ratio === '--') {
        return ratio;
    }
    if (DISPLAY_COMMON_RATIOS.some(([name]) => name === ratio)) {
        return ratio;
    }

    const [aspectWidth, aspectHeight] = ratio.split(':').map(Number);
    const value = aspectWidth / aspectHeight;
    let closest = null;
    let closestError = Infinity;
    for (const [name, w, h] of DISPLAY_COMMON_RATIOS) {
        const target = w / h;
        const error = Math.abs(value - target) / target;
        if (error <= 0.03 && error < closestError) {
            closest = name;
            closestError = error;
        }
    }
    if (closest) {
        return `≈ ${closest} (${ratio})`;
    }
    if (aspectWidth > 50 || aspectHeight > 50) {
        return `${value.toFixed(2)}:1`;
    }
    return ratio;
}

// ====== 闂佽崵濮抽悞锕傚磿閹跺壙鍥敆閳ь剝鐏嬮梺閫炲苯澧棁澶愭倵閿濆骸浜炲鐟邦儔閻擃偊宕惰閺嗘瑥鈹戦鐣屾创闁?======

let deviceInfoCache = null;
let cacheTimestamp = 0;
const CACHE_DURATION = 30000;

/**
 * Format DPR with up to 2 decimals, trailing zeros trimmed.
 */
function formatDpr(value) {
    const dpr = Number(value) || 1;
    return String(parseFloat(dpr.toFixed(2)));
}

/**
 * 闂備浇銆€閸嬫捇鏌涢锝嗙闁艰尙濞€閹鎷呴悷鏉垮Б濡炪倧瀵岄崜姘辩矚闁秴鐒洪柛鎰屽懐顦ラ梻浣瑰缁嬫垿鎮ч崨顖涱潟妞ゆ挶鍨圭粈宀勬煛瀹ュ骸浜滄い锝呫偢閺岋繝宕奸銏犫挄缂?
 */
function collectDeviceInfo() {
    const info = {
        screenWidth: window.screen.width,
        screenHeight: window.screen.height,
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight,
        devicePixelRatio: window.devicePixelRatio || 1,
        colorDepth: window.screen.colorDepth || 'Unknown',
        userAgent: navigator.userAgent,
        cookiesEnabled: navigator.cookieEnabled,
        touchSupported: 'ontouchstart' in window || navigator.maxTouchPoints > 0
    };

    info.aspectRatio = formatAspectRatioDisplay(info.screenWidth, info.screenHeight);
    info.operatingSystem = detectOperatingSystem();
    info.browserInfo = detectBrowser();

    return info;
}

/**
 * 婵犵妲呴崑鈧柛瀣尰缁绘盯寮堕幋顓炲壉闂佺懓銈搁弨閬嶅箯閸涱収鐓ラ柛娑欐綑閸樻瑧绱? */
function detectOperatingSystem() {
    const userAgent = navigator.userAgent;

    if (userAgent.includes('Windows')) {
        if (userAgent.includes('Windows NT 10.0')) {
            return userAgent.includes('Chrome/110') || userAgent.includes('Edg/110') ? 'Windows 11' : 'Windows 10';
        }
        return 'Windows';
    } else if (userAgent.includes('Mac')) {
        return 'macOS';
    } else if (userAgent.includes('Linux')) {
        return 'Linux';
    } else if (userAgent.includes('Android')) {
        return 'Android';
    } else if (userAgent.includes('iPhone') || userAgent.includes('iPad')) {
        return 'iOS';
    }

    return 'Unknown';
}

/**
 * 婵犵妲呴崑鈧柛瀣尰缁绘盯寮堕幋顓炲壉缂備椒娴囧畷鐢稿箟閹绢喖閱囨繝闈涙川瑜版粍绻涢敐鍛闁告挻绻冪€?
 */
function detectBrowser() {
    const userAgent = navigator.userAgent;

    if (userAgent.includes('Chrome') && !userAgent.includes('Edg')) {
        const version = userAgent.match(/Chrome\/(\d+)/)?.[1];
        return `Chrome ${version || ''}`.trim();
    } else if (userAgent.includes('Edg')) {
        const version = userAgent.match(/Edg\/(\d+)/)?.[1];
        return `Edge ${version || ''}`.trim();
    } else if (userAgent.includes('Firefox')) {
        const version = userAgent.match(/Firefox\/(\d+)/)?.[1];
        return `Firefox ${version || ''}`.trim();
    } else if (userAgent.includes('Safari') && !userAgent.includes('Chrome')) {
        const version = userAgent.match(/Version\/(\d+)/)?.[1];
        return `Safari ${version || ''}`.trim();
    }

    return 'Unknown';
}

/**
 * 闂備礁鎼ú銈夋偤閵娾晛钃熷┑鐘插婵ジ鏌熼鍡楁湰鏍￠梻浣告惈鐎氼剚鏅舵禒瀣︽慨姗嗗幘閳瑰秹鏌嶉埡浣告殨缂?
 */
function updateDisplay() {
    try {
        const deviceInfo = collectDeviceInfo();
        applyDeviceInfo(deviceInfo);
        deviceInfoCache = deviceInfo;
        cacheTimestamp = Date.now();
        if (window.ScreenSizeAnalytics && /^\/(?:zh|de|es|pt|fr|ja)?\/?$/.test(window.location.pathname.replace(/\/index\.html$/, '/'))) {
            window.ScreenSizeAnalytics.trackToolResult({
                page_id: 'home',
                tool_name: 'screen_size_checker',
                result_type: 'viewport'
            }, { onceKey: 'home_tool_result_view' });
        }
        console.log('Device information updated successfully');
    } catch (error) {
        console.error('Error during device detection:', error);
        setFallbackValues();
    }
}

/**
 * 闂佸湱鍘ч悺銊ヮ潖婵犳艾鏋侀柕鍫濇处婵ジ鏌熼鍡楁湰鏍″┑鐑囩到濞茬娀宕滃┑鍥ь嚤闁告稒娼欑粈鍡涙煟瑜忛崵?
 */
let homeInteractiveBound = false;
let homeHzLocked = false;
let homeLastHz = 60;

const OLAB_UI_I18N = {
    en: {
        live: 'Live',
        canvasIdle: 'Canvas: Idle (0% CPU)',
        canvasActive: 'Canvas: Active',
        pointer: (x, y, px, py, hz) => `Pointer: ${x}, ${y} CSS (${px}×${py} phys) · ${hz} Hz`,
        calibrated: n => `${n} / 5 Calibrated`,
        sampling: 'Sampling...',
        hzLocked: hz => `${hz} Hz Locked`,
        hzRes: (hz, avg, dev) => `Locked ${hz} Hz · ${avg} ms/frame · ±${dev} ms jitter`,
        subpixelActive: hex => `Active subpixel field: ${hex} (click swatch to cycle)`,
        subpixelClean: 'Subpixel RGBW/Black inspection marked clean.',
        hdrHigh: 'HDR High',
        hdrSdr: 'SDR Standard',
        gamutRes: (g, h, d) => `Detected Gamut: ${g} · Dynamic Range: ${h} · ${d}-bit`,
        reflexRes: hz => `Measured peak pointer/touch polling: ${hz} Hz`,
        reflexPeak: hz => `Peak ${hz} Hz`,
        exportedPng: 'Exported 1200×675 PNG Spec Card',
        copiedBadge: 'Copied Reddit/Discord Spec Badge',
        copyFailed: 'Copy failed',
        inUnit: 'in',
        cmUnit: 'cm',
        retinaTag: ' (Retina)',
        scaleNote: (pctScale, dpr, pctW, cssW) => `At ${pctScale}% OS scaling (DPR ${dpr}), CSS viewport shrinks to ${pctW}% width (${cssW} px) while text renders sharper.`,
        screenWord: 'Screen',
        viewportWord: 'Viewport',
        wide: 'Wide',
        portrait: 'Portrait',
        square: 'Square',
        areaWord: 'area',
        yes: 'Yes',
        no: 'No',
        supported: 'Supported',
        notSupported: 'Not supported',
        notAvailable: 'Not available'
    },
    zh: {
        live: '实时',
        canvasIdle: '画布：休眠 (0% CPU)',
        canvasActive: '画布：活动中',
        pointer: (x, y, px, py, hz) => `指针：${x}, ${y} CSS (${px}×${py} 物理) · ${hz} Hz`,
        calibrated: n => `已校准 ${n} / 5`,
        sampling: '采样中...',
        hzLocked: hz => `已锁定 ${hz} Hz`,
        hzRes: (hz, avg, dev) => `已锁定 ${hz} Hz · ${avg} ms/帧 · ±${dev} ms 抖动`,
        subpixelActive: hex => `当前子像素色场：${hex}（点击色块切换）`,
        subpixelClean: 'RGBW/纯黑子像素均匀性检查已标记为正常。',
        hdrHigh: 'HDR 高动态',
        hdrSdr: 'SDR 标准',
        gamutRes: (g, h, d) => `检测到色域：${g} · 动态范围：${h} · ${d}-bit`,
        reflexRes: hz => `测得指针/触控峰值轮询率：${hz} Hz`,
        reflexPeak: hz => `峰值 ${hz} Hz`,
        exportedPng: '已导出 1200×675 PNG 规格卡',
        copiedBadge: '已复制 Reddit/Discord 规格徽章',
        copyFailed: '复制失败',
        inUnit: '英寸',
        cmUnit: 'cm',
        retinaTag: ' (视网膜)',
        scaleNote: (pctScale, dpr, pctW, cssW) => `在 ${pctScale}% 系统缩放（DPR ${dpr}）下，CSS 视口宽度缩至 ${pctW}%（${cssW} px），文字渲染更锐利。`,
        screenWord: '屏幕',
        viewportWord: '视口',
        wide: '横屏',
        portrait: '竖屏',
        square: '方形',
        areaWord: '面积占比',
        yes: '是',
        no: '否',
        supported: '支持',
        notSupported: '不支持',
        notAvailable: '不可用'
    },
    de: {
        live: 'Live',
        canvasIdle: 'Canvas: Leerlauf (0% CPU)',
        canvasActive: 'Canvas: Aktiv',
        pointer: (x, y, px, py, hz) => `Zeiger: ${x}, ${y} CSS (${px}×${py} phys) · ${hz} Hz`,
        calibrated: n => `${n} / 5 kalibriert`,
        sampling: 'Messung...',
        hzLocked: hz => `${hz} Hz fixiert`,
        hzRes: (hz, avg, dev) => `${hz} Hz fixiert · ${avg} ms/Frame · ±${dev} ms Jitter`,
        subpixelActive: hex => `Aktives Subpixel-Feld: ${hex} (Klicken zum Wechseln)`,
        subpixelClean: 'Subpixel-RGBW/Schwarz-Prüfung als sauber markiert.',
        hdrHigh: 'HDR Hoch',
        hdrSdr: 'SDR Standard',
        gamutRes: (g, h, d) => `Farbraum: ${g} · Dynamik: ${h} · ${d}-Bit`,
        reflexRes: hz => `Gemessene Zeiger-/Touch-Abfragerate: ${hz} Hz`,
        reflexPeak: hz => `Spitze ${hz} Hz`,
        exportedPng: '1200×675 PNG-Spezifikationskarte exportiert',
        copiedBadge: 'Reddit/Discord-Badge kopiert',
        copyFailed: 'Kopieren fehlgeschlagen',
        inUnit: 'Zoll',
        cmUnit: 'cm',
        retinaTag: ' (Retina)',
        scaleNote: (pctScale, dpr, pctW, cssW) => `Bei ${pctScale}% OS-Skalierung (DPR ${dpr}) schrumpft der CSS-Viewport auf ${pctW}% Breite (${cssW} px), während Text schärfer wird.`,
        screenWord: 'Bildschirm',
        viewportWord: 'Viewport',
        wide: 'Querformat',
        portrait: 'Hochformat',
        square: 'Quadratisch',
        areaWord: 'Fläche',
        yes: 'Ja',
        no: 'Nein',
        supported: 'Unterstützt',
        notSupported: 'Nicht unterstützt',
        notAvailable: 'Nicht verfügbar'
    },
    es: {
        live: 'En vivo',
        canvasIdle: 'Canvas: Inactivo (0% CPU)',
        canvasActive: 'Canvas: Activo',
        pointer: (x, y, px, py, hz) => `Puntero: ${x}, ${y} CSS (${px}×${py} fís) · ${hz} Hz`,
        calibrated: n => `${n} / 5 calibrado`,
        sampling: 'Midiendo...',
        hzLocked: hz => `${hz} Hz fijado`,
        hzRes: (hz, avg, dev) => `${hz} Hz fijado · ${avg} ms/fotograma · ±${dev} ms jitter`,
        subpixelActive: hex => `Campo de subpíxel activo: ${hex} (clic para cambiar)`,
        subpixelClean: 'Inspección de subpíxeles RGBW/Negro marcada limpia.',
        hdrHigh: 'HDR Alto',
        hdrSdr: 'SDR Estándar',
        gamutRes: (g, h, d) => `Gama detectada: ${g} · Rango dinámico: ${h} · ${d}-bit`,
        reflexRes: hz => `Tasa pico de sondeo puntero/táctil: ${hz} Hz`,
        reflexPeak: hz => `Pico ${hz} Hz`,
        exportedPng: 'Tarjeta PNG de 1200×675 exportada',
        copiedBadge: 'Insignia de Reddit/Discord copiada',
        copyFailed: 'Error al copiar',
        inUnit: 'pulg',
        cmUnit: 'cm',
        retinaTag: ' (Retina)',
        scaleNote: (pctScale, dpr, pctW, cssW) => `Al ${pctScale}% de escala del sistema (DPR ${dpr}), el viewport CSS se reduce al ${pctW}% (${cssW} px) y el texto es más nítido.`,
        screenWord: 'Pantalla',
        viewportWord: 'Viewport',
        wide: 'Horizontal',
        portrait: 'Vertical',
        square: 'Cuadrado',
        areaWord: 'área',
        yes: 'Sí',
        no: 'No',
        supported: 'Compatible',
        notSupported: 'No compatible',
        notAvailable: 'No disponible'
    },
    pt: {
        live: 'Ao vivo',
        canvasIdle: 'Canvas: Ocioso (0% CPU)',
        canvasActive: 'Canvas: Ativo',
        pointer: (x, y, px, py, hz) => `Ponteiro: ${x}, ${y} CSS (${px}×${py} fís) · ${hz} Hz`,
        calibrated: n => `${n} / 5 calibrado`,
        sampling: 'Amostrando...',
        hzLocked: hz => `${hz} Hz travado`,
        hzRes: (hz, avg, dev) => `${hz} Hz travado · ${avg} ms/quadro · ±${dev} ms jitter`,
        subpixelActive: hex => `Campo de subpixel ativo: ${hex} (clique para alternar)`,
        subpixelClean: 'Inspeção de subpixels RGBW/Preto marcada como limpa.',
        hdrHigh: 'HDR Alto',
        hdrSdr: 'SDR Padrão',
        gamutRes: (g, h, d) => `Gama detectada: ${g} · Faixa dinâmica: ${h} · ${d}-bit`,
        reflexRes: hz => `Taxa de pico de ponteiro/toque: ${hz} Hz`,
        reflexPeak: hz => `Pico ${hz} Hz`,
        exportedPng: 'Cartão PNG 1200×675 exportado',
        copiedBadge: 'Badge do Reddit/Discord copiado',
        copyFailed: 'Falha ao copiar',
        inUnit: 'pol',
        cmUnit: 'cm',
        retinaTag: ' (Retina)',
        scaleNote: (pctScale, dpr, pctW, cssW) => `Em ${pctScale}% de escala do sistema (DPR ${dpr}), o viewport CSS reduz para ${pctW}% (${cssW} px) com texto mais nítido.`,
        screenWord: 'Tela',
        viewportWord: 'Viewport',
        wide: 'Paisagem',
        portrait: 'Retrato',
        square: 'Quadrado',
        areaWord: 'área',
        yes: 'Sim',
        no: 'Não',
        supported: 'Suportado',
        notSupported: 'Não suportado',
        notAvailable: 'Indisponível'
    },
    fr: {
        live: 'En direct',
        canvasIdle: 'Canvas : Inactif (0% CPU)',
        canvasActive: 'Canvas : Actif',
        pointer: (x, y, px, py, hz) => `Pointeur : ${x}, ${y} CSS (${px}×${py} phys) · ${hz} Hz`,
        calibrated: n => `${n} / 5 calibré`,
        sampling: 'Mesure...',
        hzLocked: hz => `${hz} Hz verrouillé`,
        hzRes: (hz, avg, dev) => `${hz} Hz verrouillé · ${avg} ms/image · ±${dev} ms gigue`,
        subpixelActive: hex => `Champ sous-pixel actif : ${hex} (cliquer pour changer)`,
        subpixelClean: 'Inspection sous-pixels RGBW/Noir marquée conforme.',
        hdrHigh: 'HDR Élevé',
        hdrSdr: 'SDR Standard',
        gamutRes: (g, h, d) => `Gamut détecté : ${g} · Plage dynamique : ${h} · ${d}-bit`,
        reflexRes: hz => `Fréquence d'échantillonnage pointeur/tactile : ${hz} Hz`,
        reflexPeak: hz => `Pic ${hz} Hz`,
        exportedPng: 'Carte PNG 1200×675 exportée',
        copiedBadge: 'Badge Reddit/Discord copié',
        copyFailed: 'Échec de la copie',
        inUnit: 'po',
        cmUnit: 'cm',
        retinaTag: ' (Retina)',
        scaleNote: (pctScale, dpr, pctW, cssW) => `À ${pctScale}% de mise à l'échelle (DPR ${dpr}), le viewport CSS passe à ${pctW}% (${cssW} px) avec un texte plus net.`,
        screenWord: 'Écran',
        viewportWord: 'Viewport',
        wide: 'Paysage',
        portrait: 'Portrait',
        square: 'Carré',
        areaWord: 'surface',
        yes: 'Oui',
        no: 'Non',
        supported: 'Supporté',
        notSupported: 'Non supporté',
        notAvailable: 'Non disponible'
    },
    ja: {
        live: 'リアルタイム計測中',
        canvasIdle: '描画テスト：待機中 (CPU 0%)',
        canvasActive: '描画テスト：動作中',
        pointer: (x, y, px, py, hz) => `マウス座標：${x}, ${y} CSS (${px}×${py} 物理) · ${hz} Hz`,
        calibrated: n => `${n} / 5 完了`,
        sampling: '計測中...',
        hzLocked: hz => `${hz} Hz 検出済み`,
        hzRes: (hz, avg, dev) => `${hz} Hz 確定 · ${avg} ms/フレーム · 揺らぎ ±${dev} ms`,
        subpixelActive: hex => `単色チェック中：${hex}（クリックで切替）`,
        subpixelClean: 'RGBW・黒の単色目視チェック完了。',
        hdrHigh: 'HDR 対応',
        hdrSdr: 'SDR 標準',
        gamutRes: (g, h, d) => `検出色域：${g} · ダイナミックレンジ：${h} · ${d}-bit`,
        reflexRes: hz => `マウス／タッチ最大応答レート：${hz} Hz`,
        reflexPeak: hz => `最大 ${hz} Hz`,
        exportedPng: '1200×675 PNG スペックカードを保存しました',
        copiedBadge: 'X・Discord用スペックバッジをコピーしました',
        copyFailed: 'コピーに失敗しました',
        inUnit: 'インチ',
        cmUnit: 'cm',
        retinaTag: '（Retina相当）',
        scaleNote: (pctScale, dpr, pctW, cssW) => `OSスケーリング ${pctScale}%（DPR ${dpr}）では、CSSビューポート幅が ${pctW}%（${cssW} px）になり文字がより滑らかに表示されます。`,
        screenWord: '画面',
        viewportWord: 'ビューポート',
        wide: '横向き',
        portrait: '縦向き',
        square: '正方形',
        areaWord: '占有率',
        yes: '有効',
        no: '無効',
        supported: '対応',
        notSupported: '非対応',
        notAvailable: '取得不可'
    }
};

function getOlabUi() {
    const lang = (document.documentElement.lang || 'en').slice(0, 2).toLowerCase();
    return OLAB_UI_I18N[lang] || OLAB_UI_I18N.en;
}

function getLocalizedStatus(i18nKey, uiKey) {
    const pageLang = (document.documentElement.lang || 'en').slice(0, 2).toLowerCase();
    if (typeof i18next !== 'undefined' && i18next.isInitialized && typeof i18next.t === 'function') {
        const hasPageBundle = typeof i18next.hasResourceBundle === 'function'
            ? i18next.hasResourceBundle(pageLang, 'translation')
            : ((i18next.language || '').slice(0, 2).toLowerCase() === pageLang);
        if (hasPageBundle) {
            const translated = i18next.t(i18nKey, { lng: pageLang, fallbackLng: false });
            if (translated && translated !== i18nKey) {
                return translated;
            }
        }
    }
    const ui = OLAB_UI_I18N[pageLang] || OLAB_UI_I18N.en;
    return ui[uiKey] || OLAB_UI_I18N.en[uiKey];
}

function refreshLocalizedDeviceStatuses(info) {
    if (!info) return;
    const cookiesEl = document.getElementById('cookies-enabled');
    const touchEl = document.getElementById('touch-support');
    if (cookiesEl) cookiesEl.removeAttribute('data-status-fallback');
    if (touchEl) touchEl.removeAttribute('data-status-fallback');

    const cookiesStatus = info.cookiesEnabled
        ? getLocalizedStatus('yes', 'yes')
        : getLocalizedStatus('no', 'no');
    updateElementText('cookies-enabled', cookiesStatus);

    const touchStatus = info.touchSupported
        ? getLocalizedStatus('supported', 'supported')
        : getLocalizedStatus('not_supported', 'notSupported');
    updateElementText('touch-support', touchStatus);
}

function initHomeInteractiveExtras() {
    if (homeInteractiveBound) return;
    homeInteractiveBound = true;
    const ui = getOlabUi();

    // 1. Lightweight VSync Refresh Rate Sampler (auto-stops once locked -> 0% idle CPU)
    const hzEl = document.getElementById('bento-live-hz');
    const hzPill = document.getElementById('olab-live-hz-pill');
    const sampleHz = onDone => {
        if (typeof window.requestAnimationFrame !== 'function') return;
        const stamps = [];
        const standardRates = [30, 50, 60, 75, 90, 100, 120, 144, 165, 180, 240, 300, 360, 480];
        const step = ts => {
            if (document.visibilityState === 'hidden') {
                stamps.length = 0;
                window.requestAnimationFrame(step);
                return;
            }
            stamps.push(ts);
            if (stamps.length < 70 && (stamps[stamps.length - 1] - stamps[0]) < 950) {
                window.requestAnimationFrame(step);
                return;
            }
            const span = stamps[stamps.length - 1] - stamps[0];
            if (stamps.length >= 20 && span > 100) {
                const rawHz = ((stamps.length - 1) * 1000) / span;
                let best = Math.round(rawHz);
                let minErr = 0.06;
                for (const rate of standardRates) {
                    const err = Math.abs(rawHz - rate) / rate;
                    if (err <= minErr) {
                        minErr = err;
                        best = rate;
                    }
                }
                const intervals = [];
                for (let i = 1; i < stamps.length; i += 1) {
                    intervals.push(stamps[i] - stamps[i - 1]);
                }
                const avgMs = intervals.reduce((a, b) => a + b, 0) / Math.max(1, intervals.length);
                const maxDev = Math.max(...intervals.map(v => Math.abs(v - avgMs)));
                homeLastHz = best;
                if (hzEl) hzEl.textContent = `${best} Hz`;
                if (hzPill) {
                    hzPill.removeAttribute('data-i18n');
                    hzPill.textContent = `${best} Hz ${ui.live}`;
                }
                const specPlateHz = document.getElementById('spec-plate-hz');
                if (specPlateHz) specPlateHz.textContent = `${best} Hz`;
                homeHzLocked = true;
                if (typeof onDone === 'function') onDone({ best, rawHz, avgMs, maxDev });
            }
        };
        window.requestAnimationFrame(step);
    };

    if ((hzEl || hzPill) && !homeHzLocked) {
        sampleHz();
    }

    // 2. On-Demand Canvas 2D Optical Telemetry Overlay (0% CPU when idle or hidden)
    const stage = document.getElementById('olab-viewfinder-stage');
    const canvas = document.getElementById('optical-telemetry-canvas');
    const pointerOut = document.getElementById('olab-pointer-readout');
    const sleepBadge = document.getElementById('olab-canvas-sleep-badge');

    if (stage && canvas && canvas.getContext) {
        const ctx = canvas.getContext('2d');
        let rafId = 0;
        let idleTimer = 0;
        let active = false;
        let pointerX = -1;
        let pointerY = -1;
        let lastMoveTime = 0;
        let pointerHz = 0;
        let resizeGlow = 0;
        const trail = [];
        const particles = [];

        const resizeCanvas = () => {
            const rect = stage.getBoundingClientRect();
            const dpr = Math.min(2, window.devicePixelRatio || 1);
            const w = Math.max(1, Math.round(rect.width));
            const h = Math.max(1, Math.round(rect.height));
            if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
                canvas.width = Math.round(w * dpr);
                canvas.height = Math.round(h * dpr);
            }
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            return { w, h };
        };

        const sleepNow = () => {
            active = false;
            if (rafId) {
                cancelAnimationFrame(rafId);
                rafId = 0;
            }
            const { w, h } = resizeCanvas();
            ctx.clearRect(0, 0, w, h);
            if (sleepBadge) sleepBadge.textContent = ui.canvasIdle;
        };

        const renderFrame = () => {
            if (!active || document.visibilityState === 'hidden') {
                sleepNow();
                return;
            }
            const { w, h } = resizeCanvas();
            ctx.clearRect(0, 0, w, h);

            const accent = '56, 189, 248';

            if (resizeGlow > 0.02) {
                ctx.save();
                ctx.strokeStyle = `rgba(${accent}, ${resizeGlow.toFixed(2)})`;
                ctx.lineWidth = 3;
                ctx.strokeRect(4, 4, w - 8, h - 8);
                ctx.restore();
                resizeGlow *= 0.88;
            }

            if (trail.length > 1) {
                ctx.save();
                ctx.beginPath();
                for (let i = 0; i < trail.length; i += 1) {
                    const pt = trail[i];
                    if (i === 0) ctx.moveTo(pt.x, pt.y);
                    else ctx.lineTo(pt.x, pt.y);
                }
                ctx.strokeStyle = `rgba(${accent}, 0.42)`;
                ctx.lineWidth = 1.6;
                ctx.stroke();
                ctx.restore();
            }

            if (pointerX >= 0 && pointerY >= 0) {
                ctx.save();
                ctx.strokeStyle = `rgba(${accent}, 0.35)`;
                ctx.setLineDash([4, 4]);
                ctx.beginPath();
                ctx.moveTo(pointerX, 0);
                ctx.lineTo(pointerX, h);
                ctx.moveTo(0, pointerY);
                ctx.lineTo(w, pointerY);
                ctx.stroke();
                ctx.setLineDash([]);

                // RGB Subpixel Magnifier Ring (r = 22) + 3 vertical RGB subpixel bars at center
                const ringColors = ['#ef4444', '#22c55e', '#3b82f6'];
                ringColors.forEach((col, idx) => {
                    ctx.beginPath();
                    ctx.arc(pointerX + (idx - 1) * 2.5, pointerY, 22, idx * 2.1, idx * 2.1 + 1.8);
                    ctx.strokeStyle = col;
                    ctx.lineWidth = 1.8;
                    ctx.stroke();

                    ctx.fillStyle = col;
                    ctx.fillRect(pointerX - 4.5 + idx * 3.5, pointerY - 5, 2.2, 10);
                });
                ctx.restore();
            }

            for (let i = particles.length - 1; i >= 0; i -= 1) {
                const p = particles[i];
                p.x += p.vx;
                p.y += p.vy;
                p.life -= 0.04;
                if (p.life <= 0) {
                    particles.splice(i, 1);
                    continue;
                }
                ctx.fillStyle = `rgba(${p.rgb}, ${p.life.toFixed(2)})`;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                ctx.fill();
            }

            if (particles.length > 0 || resizeGlow > 0.04) {
                rafId = requestAnimationFrame(renderFrame);
            } else {
                rafId = 0;
            }
        };

        const wakeUp = () => {
            if (document.visibilityState === 'hidden') return;
            active = true;
            if (sleepBadge) sleepBadge.textContent = ui.canvasActive;
            if (!rafId) rafId = requestAnimationFrame(renderFrame);
            clearTimeout(idleTimer);
            idleTimer = setTimeout(sleepNow, 450);
        };

        stage.addEventListener('pointermove', e => {
            const rect = stage.getBoundingClientRect();
            pointerX = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
            pointerY = Math.max(0, Math.min(rect.height, e.clientY - rect.top));
            const now = performance.now();
            if (lastMoveTime > 0) {
                const dt = now - lastMoveTime;
                if (dt > 1 && dt < 200) {
                    pointerHz = Math.round(1000 / dt);
                }
            }
            lastMoveTime = now;
            trail.push({ x: pointerX, y: pointerY });
            if (trail.length > 14) trail.shift();

            if (pointerOut) {
                const dpr = window.devicePixelRatio || 1;
                const px = Math.round(pointerX * dpr);
                const py = Math.round(pointerY * dpr);
                pointerOut.textContent = ui.pointer(Math.round(pointerX), Math.round(pointerY), px, py, pointerHz);
            }
            wakeUp();
        }, { passive: true });

        stage.addEventListener('pointerleave', () => {
            pointerX = -1;
            pointerY = -1;
            trail.length = 0;
            sleepNow();
        });

        window.addEventListener('resize', () => {
            resizeGlow = 0.75;
            wakeUp();
        }, { passive: true });

        window.addEventListener('olab:copied', () => {
            const { w, h } = resizeCanvas();
            const cx = pointerX >= 0 ? pointerX : w / 2;
            const cy = pointerY >= 0 ? pointerY : h / 2;
            const rgbs = ['239,68,68', '34,197,94', '59,130,246'];
            for (let i = 0; i < 18; i += 1) {
                const angle = (Math.PI * 2 * i) / 18;
                const speed = 1.6 + (i % 3) * 0.9;
                particles.push({
                    x: cx,
                    y: cy,
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed,
                    r: 2.4,
                    life: 1,
                    rgb: rgbs[i % 3]
                });
            }
            wakeUp();
        });

        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'hidden') sleepNow();
        });
    }

    // 3. Act 2: 60-Second 5D Display Pass
    const passLab = document.getElementById('display-pass-lab');
    if (passLab) {
        const doneState = { 1: true, 2: false, 3: false, 4: false, 5: false };
        const stageNames = { 2: 'hz', 3: 'subpixel', 4: 'gamut', 5: 'reflex' };
        const passMeta = {
            hz: `${homeLastHz} Hz`,
            gamut: 'sRGB',
            hdr: 'SDR',
            pointerHz: '-- Hz'
        };

        const trackPassEvent = (eventName, params, options) => {
            if (!window.ScreenSizeAnalytics || typeof window.ScreenSizeAnalytics.track !== 'function') {
                return;
            }
            window.ScreenSizeAnalytics.track(eventName, Object.assign({
                tool_name: 'display_pass_5d'
            }, params || {}), options);
        };

        const updatePassScore = () => {
            const count = Object.values(doneState).filter(Boolean).length;
            const pct = count * 20;
            const rank = count === 5 ? 'S+' : count === 4 ? 'S' : count >= 3 ? 'A' : 'B';
            const ringFg = document.getElementById('pass-ring-fg');
            const rankEl = document.getElementById('pass-rank-badge');
            const pctEl = document.getElementById('pass-pct-text');
            const pillEl = document.getElementById('pass-progress-pill');
            if (ringFg) ringFg.setAttribute('stroke-dashoffset', String((314.16 * (1 - pct / 100)).toFixed(2)));
            if (rankEl) rankEl.textContent = rank;
            if (pctEl) pctEl.textContent = `${pct}%`;
            if (pillEl) pillEl.textContent = ui.calibrated(count);

            document.querySelectorAll('.olab-pass-energy-bar [data-energy-seg]').forEach(seg => {
                const idx = Number(seg.getAttribute('data-energy-seg'));
                seg.classList.toggle('is-lit', Boolean(doneState[idx]));
            });

            const specRes = document.getElementById('spec-plate-res');
            const specVp = document.getElementById('spec-plate-vp');
            const specHz = document.getElementById('spec-plate-hz');
            const specColor = document.getElementById('spec-plate-color');
            if (specRes) specRes.textContent = `${screen.width} × ${screen.height}`;
            if (specVp) specVp.textContent = `${window.innerWidth} × ${window.innerHeight}`;
            if (specHz) specHz.textContent = passMeta.hz || `${homeLastHz} Hz`;
            if (specColor) specColor.textContent = `${screen.colorDepth}-bit · ${passMeta.gamut}`;
        };

        const markDone = num => {
            const wasDone = Boolean(doneState[num]);
            doneState[num] = true;
            const el = document.getElementById(`pass-stage-${num}`);
            if (el) el.classList.add('is-done');
            updatePassScore();
            if (!wasDone && stageNames[num]) {
                const stageKey = stageNames[num];
                trackPassEvent('screen_test_started', {
                    tool_action: 'start_pass',
                    result_type: stageKey
                }, { onceKey: 'display_pass_5d:started' });
                trackPassEvent('tool_result_view', {
                    tool_action: 'stage_complete',
                    result_type: stageKey
                }, { onceKey: `display_pass_5d:stage:${stageKey}` });
                const totalDone = Object.values(doneState).filter(Boolean).length;
                if (totalDone === 5) {
                    trackPassEvent('screen_test_completed', {
                        tool_action: 'complete_all',
                        result_type: 'display_pass_5d'
                    }, { onceKey: 'display_pass_5d:completed' });
                }
            }
        };

        const runHzBtn = document.getElementById('pass-run-hz');
        if (runHzBtn) {
            runHzBtn.addEventListener('click', () => {
                runHzBtn.textContent = ui.sampling;
                sampleHz(({ best, avgMs, maxDev }) => {
                    passMeta.hz = `${best} Hz`;
                    const out = document.getElementById('pass-res-2');
                    if (out) out.textContent = ui.hzRes(best, avgMs.toFixed(2), maxDev.toFixed(2));
                    runHzBtn.textContent = ui.hzLocked(best);
                    markDone(2);
                });
            });
        }

        const subBtn = document.getElementById('pass-subpixel-btn');
        const confirmPixelBtn = document.getElementById('pass-confirm-pixel');
        const colors = ['#ef4444', '#22c55e', '#3b82f6', '#ffffff', '#000000'];
        let colorIdx = 0;
        if (subBtn) {
            subBtn.addEventListener('click', () => {
                colorIdx = (colorIdx + 1) % colors.length;
                subBtn.style.background = colors[colorIdx];
                const out = document.getElementById('pass-res-3');
                if (out) out.textContent = ui.subpixelActive(colors[colorIdx].toUpperCase());
            });
        }
        if (confirmPixelBtn) {
            confirmPixelBtn.addEventListener('click', () => {
                const out = document.getElementById('pass-res-3');
                if (out) out.textContent = ui.subpixelClean;
                markDone(3);
            });
        }

        const gamutBtn = document.getElementById('pass-run-gamut');
        if (gamutBtn) {
            gamutBtn.addEventListener('click', () => {
                const mm = q => (window.matchMedia ? window.matchMedia(q).matches : false);
                const gamut = mm('(color-gamut: rec2020)') ? 'Rec.2020'
                    : mm('(color-gamut: p3)') ? 'Display-P3'
                    : 'sRGB';
                const hdr = mm('(dynamic-range: high)') ? ui.hdrHigh : ui.hdrSdr;
                passMeta.gamut = gamut;
                passMeta.hdr = hdr;
                const out = document.getElementById('pass-res-4');
                if (out) out.textContent = ui.gamutRes(gamut, hdr, screen.colorDepth);
                gamutBtn.textContent = `${gamut} / ${hdr}`;
                markDone(4);
            });
        }

        const reflexPad = document.getElementById('pass-reflex-pad');
        if (reflexPad) {
            let lastT = 0;
            let bestInputHz = 0;
            const handleSample = () => {
                const now = performance.now();
                if (lastT > 0) {
                    const dt = now - lastT;
                    if (dt > 1 && dt < 250) {
                        const hz = Math.round(1000 / dt);
                        if (hz > bestInputHz) bestInputHz = hz;
                        passMeta.pointerHz = `${bestInputHz} Hz`;
                        const out = document.getElementById('pass-res-5');
                        if (out) out.textContent = ui.reflexRes(bestInputHz);
                        reflexPad.textContent = ui.reflexPeak(bestInputHz);
                        markDone(5);
                    }
                }
                lastT = now;
            };
            reflexPad.addEventListener('pointermove', handleSample, { passive: true });
            reflexPad.addEventListener('pointerdown', handleSample, { passive: true });
        }

        const exportBtn = document.getElementById('olab-export-png-btn');
        if (exportBtn) {
            exportBtn.addEventListener('click', () => {
                const c = document.createElement('canvas');
                c.width = 1200;
                c.height = 675;
                const g = c.getContext('2d');
                if (!g) return;
                g.fillStyle = '#070a11';
                g.fillRect(0, 0, 1200, 675);
                g.strokeStyle = '#1e293b';
                g.lineWidth = 2;
                g.strokeRect(28, 28, 1144, 619);

                // Corner registration ticks
                g.strokeStyle = '#38bdf8';
                g.lineWidth = 2;
                g.beginPath();
                g.moveTo(42, 62); g.lineTo(42, 42); g.lineTo(62, 42);
                g.moveTo(1138, 42); g.lineTo(1158, 42); g.lineTo(1158, 62);
                g.moveTo(42, 613); g.lineTo(42, 633); g.lineTo(62, 633);
                g.moveTo(1138, 633); g.lineTo(1158, 633); g.lineTo(1158, 613);
                g.stroke();

                // RGB pip bars
                ['#ef4444', '#22c55e', '#3b82f6'].forEach((col, idx) => {
                    g.fillStyle = col;
                    g.fillRect(64 + idx * 8, 68, 5, 18);
                });

                g.fillStyle = '#38bdf8';
                g.font = '700 18px Inter, Segoe UI, sans-serif';
                g.fillText('SCREENSIZECHECKER.COM · OPTICAL DISPLAY LAB 5D PASS', 98, 84);

                g.fillStyle = '#f8fafc';
                g.font = '800 46px Inter, Segoe UI, sans-serif';
                g.fillText(`${screen.width} × ${screen.height}  (DPR ${formatDpr(window.devicePixelRatio || 1)})`, 64, 160);

                const rank = document.getElementById('pass-rank-badge')?.textContent || 'B';
                g.fillStyle = '#4ade80';
                g.font = '800 32px Inter, Segoe UI, sans-serif';
                g.fillText(`RANK ${rank}`, 960, 155);

                const rows = [
                    ['CSS Viewport', `${window.innerWidth} × ${window.innerHeight}`],
                    ['Screen Aspect Ratio', formatAspectRatioDisplay(screen.width, screen.height)],
                    ['Refresh Rate', passMeta.hz],
                    ['Color Gamut / HDR', `${passMeta.gamut} · ${passMeta.hdr} (${screen.colorDepth}-bit)`],
                    ['Input Polling', passMeta.pointerHz],
                    ['Platform', `${detectOperatingSystem()} · ${detectBrowser()}`]
                ];
                rows.forEach(([k, v], i) => {
                    const y = 240 + i * 62;
                    g.fillStyle = '#0e1422';
                    g.fillRect(64, y - 34, 1072, 48);
                    g.fillStyle = '#94a3b8';
                    g.font = '600 19px Inter, Segoe UI, sans-serif';
                    g.fillText(k, 84, y - 4);
                    g.fillStyle = '#f8fafc';
                    g.font = '700 21px Inter, Segoe UI, sans-serif';
                    g.fillText(v, 420, y - 4);
                });

                const link = document.createElement('a');
                link.download = `display-pass-${screen.width}x${screen.height}.png`;
                link.href = c.toDataURL('image/png');
                link.click();
                trackPassEvent('download_result', {
                    tool_action: 'export_png',
                    result_type: 'display_pass_card'
                });
                showToast(ui.exportedPng);
            });
        }

        const badgeBtn = document.getElementById('olab-copy-badge-btn');
        if (badgeBtn) {
            badgeBtn.addEventListener('click', async () => {
                const rank = document.getElementById('pass-rank-badge')?.textContent || 'B';
                const summary = `[Display Pass ${rank}] Screen ${screen.width}×${screen.height} | Viewport ${window.innerWidth}×${window.innerHeight} | DPR ${formatDpr(window.devicePixelRatio || 1)} | ${passMeta.hz} | ${passMeta.gamut} ${passMeta.hdr} — screensizechecker.com`;
                const ok = await copyToClipboard(summary);
                if (ok && window.ScreenSizeAnalytics && typeof window.ScreenSizeAnalytics.trackCopy === 'function') {
                    window.ScreenSizeAnalytics.trackCopy({
                        tool_name: 'display_pass_5d',
                        tool_action: 'copy_badge',
                        result_type: 'display_pass_badge'
                    });
                }
                showToast(ok ? ui.copiedBadge : ui.copyFailed);
            });
        }

        updatePassScore();
    }

    // 4. Act 3A: Retina Acuity Slider
    const diagRange = document.getElementById('retina-diag-range');
    const distRange = document.getElementById('retina-dist-range');
    if (diagRange && distRange) {
        let resW = 1920;
        let resH = 1080;
        const updateRetina = () => {
            const diag = Number(diagRange.value) || 27;
            const distCm = Number(distRange.value) || 65;
            const ppi = Math.sqrt(resW * resW + resH * resH) / diag;
            const distIn = distCm / 2.54;
            const ppd = (2 * distIn * ppi * Math.tan(Math.PI / 360));
            const minRetinaCm = Math.round((3438 / ppi) * 2.54);
            const dv = document.getElementById('retina-diag-val');
            const dtv = document.getElementById('retina-dist-val');
            const ppiOut = document.getElementById('retina-ppi-out');
            const ppdOut = document.getElementById('retina-ppd-out');
            const minOut = document.getElementById('retina-min-dist-out');
            if (dv) dv.textContent = `${diag} ${ui.inUnit}`;
            if (dtv) dtv.textContent = `${distCm} ${ui.cmUnit}`;
            if (ppiOut) ppiOut.textContent = `${Math.round(ppi)} PPI`;
            if (ppdOut) ppdOut.textContent = `${Math.round(ppd)} PPD${ppd >= 60 ? ui.retinaTag : ''}`;
            if (minOut) minOut.textContent = `${minRetinaCm} ${ui.cmUnit}`;
        };
        const trackRetinaInteraction = () => {
            if (window.ScreenSizeAnalytics && typeof window.ScreenSizeAnalytics.trackCalculatorCompleted === 'function') {
                window.ScreenSizeAnalytics.trackCalculatorCompleted({
                    tool_name: 'retina_acuity_lab',
                    tool_action: 'adjust',
                    result_type: 'retina_ppd'
                }, { onceKey: 'home:retina_acuity_lab' });
            }
        };
        document.querySelectorAll('[data-retina-res]').forEach(btn => {
            btn.addEventListener('click', () => {
                const [w, h] = (btn.getAttribute('data-retina-res') || '1920x1080').split('x').map(Number);
                resW = w || 1920;
                resH = h || 1080;
                document.querySelectorAll('[data-retina-res]').forEach(b => b.classList.toggle('is-active', b === btn));
                updateRetina();
                trackRetinaInteraction();
            });
        });
        diagRange.addEventListener('input', () => {
            updateRetina();
            trackRetinaInteraction();
        });
        distRange.addEventListener('input', () => {
            updateRetina();
            trackRetinaInteraction();
        });
        updateRetina();
    }

    // 5. Act 3B: OS Scaling Live CSS Viewport Simulator
    const scaleChips = document.querySelectorAll('[data-sim-scale]');
    if (scaleChips.length > 0) {
        scaleChips.forEach(chip => {
            chip.addEventListener('click', () => {
                if (window.ScreenSizeAnalytics && typeof window.ScreenSizeAnalytics.trackToolResult === 'function') {
                    window.ScreenSizeAnalytics.trackToolResult({
                        tool_name: 'os_scaling_sim',
                        tool_action: 'select_scale',
                        result_type: 'css_viewport_scale'
                    }, { onceKey: 'home:os_scaling_sim' });
                }
            });
        });
    }

    // 6. Homepage Tool Matrix & Context Internal Link Click Tracking (low-cardinality slug)
    const homeMatrixLinks = document.querySelectorAll('.olab-tool-matrix .olab-tool-tile, [data-resolution-context-link], [data-home-size-guide]');
    if (homeMatrixLinks.length > 0) {
        homeMatrixLinks.forEach(anchor => {
            anchor.addEventListener('click', () => {
                if (!window.ScreenSizeAnalytics || typeof window.ScreenSizeAnalytics.track !== 'function') {
                    return;
                }
                const rawHref = anchor.getAttribute('href') || '';
                const cleanPath = rawHref.split('?')[0].split('#')[0].replace(/\/+$/, '');
                const targetSlug = cleanPath.split('/').filter(Boolean).pop() || 'home';
                window.ScreenSizeAnalytics.track('internal_link_click', {
                    tool_name: anchor.hasAttribute('data-home-size-guide') ? 'home_size_guide' : 'home_tool_matrix',
                    tool_action: 'open_tool',
                    result_type: targetSlug
                }, { dedupeMs: 0 });
            });
        });
    }

    if (scaleChips.length > 0) {
        const updateScaleSim = scale => {
            const physW = Math.max(1280, (window.screen && window.screen.width ? window.screen.width : 1920) * (window.devicePixelRatio || 1));
            const physH = Math.max(720, (window.screen && window.screen.height ? window.screen.height : 1080) * (window.devicePixelRatio || 1));
            const cssW = Math.round(physW / scale);
            const cssH = Math.round(physH / scale);
            const pct = Math.round((1 / scale) * 100);
            const physOut = document.getElementById('sim-phys-out');
            const cssOut = document.getElementById('sim-css-out');
            const fill = document.getElementById('sim-css-fill');
            const note = document.getElementById('sim-note-out');
            if (physOut) physOut.textContent = `${Math.round(physW)} × ${Math.round(physH)}`;
            if (cssOut) cssOut.textContent = `${cssW} × ${cssH}`;
            if (fill) fill.style.width = `${pct}%`;
            if (note) note.textContent = ui.scaleNote(Math.round(scale * 100), scale, pct, cssW);
        };
        scaleChips.forEach(chip => {
            chip.addEventListener('click', () => {
                const scale = Number(chip.getAttribute('data-sim-scale')) || 1;
                scaleChips.forEach(c => c.classList.toggle('is-active', c === chip));
                updateScaleSim(scale);
            });
        });
        updateScaleSim(1);
    }
}

function updateBentoDashboard(deviceInfo) {
    initHomeInteractiveExtras();
    const ui = getOlabUi();

    const sw = Math.max(1, Number(deviceInfo.screenWidth) || 1920);
    const sh = Math.max(1, Number(deviceInfo.screenHeight) || 1080);
    const vw = Math.max(1, Number(deviceInfo.viewportWidth) || window.innerWidth || sw);
    const vh = Math.max(1, Number(deviceInfo.viewportHeight) || window.innerHeight || sh);
    const areaPct = Math.min(100, Math.max(1, Math.round((vw * vh) / Math.max(1, sw * sh) * 100)));

    const screenRect = document.getElementById('bento-svg-screen');
    const viewportRect = document.getElementById('bento-svg-viewport');
    const screenLabel = document.getElementById('bento-svg-screen-label');
    const viewportLabel = document.getElementById('bento-svg-viewport-label');

    if (screenRect && viewportRect) {
        const maxW = 440;
        const maxH = 132;
        const scale = Math.min(maxW / sw, maxH / sh);
        const rw = Math.max(88, Math.round(sw * scale));
        const rh = Math.max(52, Math.round(sh * scale));
        const rx = Math.round((520 - rw) / 2);
        const ry = Math.max(26, Math.round((186 - rh) / 2));

        screenRect.setAttribute('x', rx);
        screenRect.setAttribute('y', ry);
        screenRect.setAttribute('width', rw);
        screenRect.setAttribute('height', rh);

        const rulerLeft = document.getElementById('bento-ruler-h-left');
        const rulerRight = document.getElementById('bento-ruler-h-right');
        const rulerY = Math.max(12, ry - 10);
        if (rulerLeft) {
            rulerLeft.setAttribute('x1', rx);
            rulerLeft.setAttribute('x2', Math.max(rx, 195));
            rulerLeft.setAttribute('y1', rulerY);
            rulerLeft.setAttribute('y2', rulerY);
        }
        if (rulerRight) {
            rulerRight.setAttribute('x1', Math.min(rx + rw, 325));
            rulerRight.setAttribute('x2', rx + rw);
            rulerRight.setAttribute('y1', rulerY);
            rulerRight.setAttribute('y2', rulerY);
        }

        const innerMaxW = Math.max(40, rw - 8);
        const innerMaxH = Math.max(24, rh - 8);
        const vRatioW = Math.min(1, Math.max(0.08, vw / sw));
        const vRatioH = Math.min(1, Math.max(0.08, vh / sh));
        const vrw = Math.max(40, Math.round(innerMaxW * vRatioW));
        const vrh = Math.max(22, Math.round(innerMaxH * vRatioH));
        const vrx = rx + 4;
        const vry = ry + 4;

        viewportRect.setAttribute('x', vrx);
        viewportRect.setAttribute('y', vry);
        viewportRect.setAttribute('width', vrw);
        viewportRect.setAttribute('height', vrh);

        const d1 = document.getElementById('bento-svg-dot-1');
        const d2 = document.getElementById('bento-svg-dot-2');
        const d3 = document.getElementById('bento-svg-dot-3');
        if (d1 && d2 && d3) {
            d1.setAttribute('cx', vrx + 8); d1.setAttribute('cy', vry + 8);
            d2.setAttribute('cx', vrx + 15); d2.setAttribute('cy', vry + 8);
            d3.setAttribute('cx', vrx + 22); d3.setAttribute('cy', vry + 8);
        }

        if (screenLabel) {
            screenLabel.setAttribute('x', 260);
            screenLabel.setAttribute('y', Math.max(15, ry - 7));
            screenLabel.textContent = `${ui.screenWord}: ${sw} × ${sh}`;
        }
        if (viewportLabel) {
            viewportLabel.setAttribute('x', vrx + Math.round(vrw / 2));
            viewportLabel.setAttribute('y', vry + Math.round(vrh / 2) + 4);
            if (vrw >= 195 && vrh >= 40) {
                viewportLabel.setAttribute('font-size', vrw >= 230 ? '13' : '12');
                viewportLabel.textContent = `${ui.viewportWord}: ${vw} × ${vh} (${areaPct}%)`;
            } else if (vrw >= 150) {
                viewportLabel.setAttribute('font-size', '11.5');
                viewportLabel.textContent = `${ui.viewportWord}: ${vw} × ${vh}`;
            } else if (vrw >= 96 && vrh >= 32) {
                viewportLabel.setAttribute('font-size', '10.5');
                viewportLabel.textContent = `${vw}×${vh} (${areaPct}%)`;
            } else {
                viewportLabel.setAttribute('font-size', '10');
                viewportLabel.textContent = `${vw}×${vh}`;
            }
        }
    }

    const orientationEl = document.getElementById('bento-orientation-pill');
    if (orientationEl) {
        orientationEl.removeAttribute('data-i18n');
        orientationEl.textContent = sw > sh ? ui.wide : sw < sh ? ui.portrait : ui.square;
    }

    const maxEdge = Math.max(sw, sh);
    const activeTier = maxEdge >= 5120 ? '5K+ Studio'
        : maxEdge >= 3840 ? '4K UHD'
        : maxEdge >= 2560 ? '1440p QHD'
        : maxEdge >= 1920 ? '1080p FHD'
        : 'HD Ready';

    const resTierTag = document.getElementById('olab-res-tier-tag');
    if (resTierTag) resTierTag.textContent = activeTier;

    const areaPctTag = document.getElementById('olab-area-pct-tag');
    if (areaPctTag) areaPctTag.textContent = `${areaPct}% ${ui.areaWord}`;

    const totalPixelsEl = document.getElementById('olab-total-pixels');
    if (totalPixelsEl) totalPixelsEl.textContent = (sw * sh).toLocaleString('en-US');

    const passRes1 = document.getElementById('pass-res-1');
    if (passRes1) {
        passRes1.removeAttribute('data-i18n');
        passRes1.textContent = `${ui.screenWord} ${sw} × ${sh} · ${ui.viewportWord} ${vw} × ${vh} · DPR ${formatDpr(deviceInfo.devicePixelRatio || 1)}`;
    }

    const specPlateRes = document.getElementById('spec-plate-res');
    if (specPlateRes) specPlateRes.textContent = `${sw} × ${sh}`;
    const specPlateVp = document.getElementById('spec-plate-vp');
    if (specPlateVp) specPlateVp.textContent = `${vw} × ${vh}`;
}

function applyDeviceInfo(deviceInfo) {
    requestAnimationFrame(() => {
        updateScreenResolution(deviceInfo);
        updateViewportSize(deviceInfo);
        updateBentoDashboard(deviceInfo);
        updateElementText('dpr', formatDpr(deviceInfo.devicePixelRatio));
        updateElementText('color-depth', `${deviceInfo.colorDepth}-bit`);
        updateElementText('os-info', deviceInfo.operatingSystem);
        updateElementText('browser-info', deviceInfo.browserInfo);
        // Use localized labels for cookie/touch statuses (safe even before i18next loads or offline).
        refreshLocalizedDeviceStatuses(deviceInfo);
        updateElementText('user-agent', deviceInfo.userAgent);
        updateElementText('aspect-ratio', deviceInfo.aspectRatio);
    });
}

/**
 * 闂備礁鎼ú銈夋偤閵娾晛钃熷┑鐘插濞岊亪鐓崶銊﹀暗妞ゆ柨閰ｉ弻娑㈠箳閹寸儐妫ユ俊鐐茬摠閹倿骞冮幎钘夌倞闁靛鑵归弸鏍磽娴ｆ彃浜? */
function updateScreenResolution(deviceInfo) {
    const resolution = deviceInfo.screenWidth + ' × ' + deviceInfo.screenHeight;
    const screenResolutionDisplay = document.getElementById('screen-resolution-display');

    if (screenResolutionDisplay) {
        if (screenResolutionDisplay.dataset && screenResolutionDisplay.dataset.displayFormat === 'value') {
            screenResolutionDisplay.removeAttribute('data-i18n');
            screenResolutionDisplay.textContent = resolution;
            return;
        }
        const detectingSpan = screenResolutionDisplay.querySelector('span[data-i18n="detecting"]');
        if (detectingSpan) {
            detectingSpan.parentNode.removeChild(detectingSpan);
        }

        let labelSpan = screenResolutionDisplay.querySelector('span[data-i18n="screen_resolution"]');
        let valueSpan = screenResolutionDisplay.querySelector('span:not([data-i18n])');

        if (!labelSpan) {
            labelSpan = document.createElement('span');
            labelSpan.setAttribute('data-i18n', 'screen_resolution');
            labelSpan.textContent = 'Screen Resolution';
            screenResolutionDisplay.innerHTML = '';
            screenResolutionDisplay.appendChild(labelSpan);
            screenResolutionDisplay.appendChild(document.createTextNode(': '));
        }

        if (!valueSpan) {
            valueSpan = document.createElement('span');
            screenResolutionDisplay.appendChild(valueSpan);
        }

        valueSpan.removeAttribute('data-i18n');
        valueSpan.textContent = resolution;
    }
}

/**
 * 闂備礁鎼ú銈夋偤閵娾晛钃熷┑鐘插閸犲棝鏌涢埄鍐炬當缂傚秵鎹囬幃妯跨疀閹惧瓨鍎撳銈嗘处閸欏啫顕ｆ导鏉戠鐟滃绂?
 */
function updateViewportSize(deviceInfo) {
    const viewport = deviceInfo.viewportWidth + ' × ' + deviceInfo.viewportHeight;
    const viewportDisplay = document.getElementById('viewport-display');

    if (viewportDisplay) {
        viewportDisplay.removeAttribute('data-i18n');
        viewportDisplay.textContent = viewport;
    }
}

/**
 * 闂佽娴烽幊鎾凰囬鐐茬煑闊洦绋戦崡鎶芥倵濞戞鎴︽偂閳ь剟姊虹粙璺ㄧ闁哥喐澹嗙划鍫濈暆閸曨偅顥濋梺鎼炲劘閸斿秹骞忛柆宥嗙厱闁归偊鍓氶崳瑙勩亜?
 */
function updateElementText(id, text) {
    const element = document.getElementById(id);
    if (element) {
        // 婵犵數鍋為幐鎼佸箠濡　鏋嶇€圭妯卼a-i18n闂佽绻掗崑鐔煎磻閻愬搫鐒垫い鎴墮濞诧缚绨烘繝娈垮枟缁哄潡宕规總闈╃稏妞?8next闂佽崵鍠愬ú鏍涘☉妯?
        element.removeAttribute('data-i18n');
        // 婵犵數鍋為幐鎼佸箠濡　鏋嶉幖杈剧岛閸嬫挸鈽夊▎蹇擃潓闂佸憡蓱閹告儳危閹扮増鍋愰柛顭戝亞閺嗙嚳ata-i18n
        const children = element.querySelectorAll('[data-i18n]');
        children.forEach(child => child.removeAttribute('data-i18n'));
        // Set text/value based on element type.
        if (element.tagName === 'TEXTAREA' || element.tagName === 'INPUT') {
            element.value = String(text);
        } else {
            element.textContent = text;
        }
        console.log(`Updated ${id}: ${text}`);
    } else {
        console.warn(`Element not found: ${id}`);
    }
}

/**
 * 闂佽崵濮崇粈浣规櫠娴犲鍋柛鈩冪⊕閳锋梻鈧箍鍎卞ú顓㈡偘閹剧粯鐓? */
function setFallbackValues() {
    console.log('Setting fallback values...');

    updateElementText('viewport-display', 'Detection failed');
    updateElementText('aspect-ratio', 'Not available');
    updateElementText('dpr', 'Not available');
    updateElementText('color-depth', 'Not available');
    updateElementText('os-info', 'Not available');
    updateElementText('browser-info', 'Not available');
    const notAvailable = getLocalizedStatus('not_available', 'notAvailable');
    const cookiesEl = document.getElementById('cookies-enabled');
    const touchEl = document.getElementById('touch-support');
    if (cookiesEl) cookiesEl.setAttribute('data-status-fallback', 'not_available');
    if (touchEl) touchEl.setAttribute('data-status-fallback', 'not_available');
    updateElementText('cookies-enabled', notAvailable);
    updateElementText('touch-support', notAvailable);
    updateElementText('user-agent', 'Not available');
}

// ====== 濠电偞鍨堕幐鎼佲€﹂悜濮愨偓鍌炴偩鐏炶棄顕ч梺鐓庮潟閸婃宕洪悩缁樼厸鐎广儱娴傞悞鍓х磼濞差亞鐣虹€规洘绻堥幃銏㈡嫚閹绘帒绠?======

/**
 * 闂備礁鎲＄敮妤冩崲閸岀儑缍栭柟鐗堟緲缁€宀勬煛瀹ュ繒鐣遍柣锔界矊铻為柣妤€鐗滈悞浠嬫⒑椤旂⒈鍤熺紒? */
function initializeTheme() {
    const savedTheme = localStorage.getItem('theme') || 'light';
    applyTheme(savedTheme);
    updateThemeIcon(savedTheme);
}

/**
 * 闂備礁鎲＄敮鎺懨洪敃鈧悾鐑藉矗婢跺备鏋栨繝鐢靛У閸戝綊寮?
 */
function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';

    applyTheme(newTheme);
    localStorage.setItem('theme', newTheme);
    updateThemeIcon(newTheme);

    setTimeout(() => {
        const appliedTheme = document.documentElement.getAttribute('data-theme');
        window.dispatchEvent(new CustomEvent('themeChanged', {
            detail: { oldTheme: currentTheme, newTheme: appliedTheme }
        }));
    }, 50);
}

/**
 * 闂佸湱鍘ч悺銊ヮ潖婵犳艾鏋侀柕鍫濇閳绘柨鈹戦悩鍐插毈闁?
 */
function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
}

/**
 * 闂備礁鎼ú銈夋偤閵娾晛钃熷┑鐘插暟閳绘柨鈹戦悩鍐插毈闁哄棭鍨堕弻娑㈠Ψ瑜嶆禍楣冩煟?
 */
function updateThemeIcon(theme) {
    const themeToggle = document.getElementById('theme-toggle');
    if (themeToggle) {
        themeToggle.setAttribute('aria-pressed', theme === 'dark' ? 'true' : 'false');
    }
}

// ====== 濠电姰鍨煎▔娑氱矓閹绢喖鏄ユ俊銈呮噹缁€澶愭煟閺冨浂鍤欓柛妯绘尦閺屸€愁吋閸ュ墎鍔哥紓?======

/**
 * 婵犮垼娉涚粔鎾春濡ゅ懎妫橀柛銉ｅ妽閹烽亶鏌涢幒鎾寸凡濠㈠厜鍋撻柣鐘冲姇閻°劌顭?
 */
async function copyToClipboard(text) {
    try {
        if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(text);
            return true;
        } else {
            // Fallback for older browsers
            const textArea = document.createElement('textarea');
            textArea.value = text;
            textArea.style.position = 'fixed';
            textArea.style.left = '-999999px';
            textArea.style.top = '-999999px';
            document.body.appendChild(textArea);
            textArea.focus();
            textArea.select();

            const result = document.execCommand('copy');
            document.body.removeChild(textArea);
            return result;
        }
    } catch (error) {
        console.error('Copy to clipboard failed:', error);
        return false;
    }
}


const COPY_TEXT_FALLBACKS = {
    copied_success: { en: 'Copied!', zh: 'Copied!', de: 'Kopiert!', es: 'Copiado!', ja: 'コピーしました！' },
    copy_failed: { en: 'Copy failed', zh: 'Copy failed', de: 'Kopieren fehlgeschlagen', es: 'Error al copiar', ja: 'コピーに失敗しました' },
    all_info_copied: { en: 'All information copied!', zh: 'All information copied!', de: 'Alle Informationen kopiert!', es: 'Toda la informacion copiada!', ja: 'すべての画面情報をコピーしました！' },
    copy_all_failed: { en: 'Copy failed', zh: 'Copy failed', de: 'Kopieren fehlgeschlagen', es: 'Error al copiar', ja: 'コピーに失敗しました' },
    screen_resolution: { en: 'Screen Resolution', zh: 'Screen Resolution', de: 'Bildschirmaufloesung', es: 'Resolucion de Pantalla', ja: '画面解像度' },
    viewport_size: { en: 'Viewport Size', zh: 'Viewport Size', de: 'Viewport-Groesse', es: 'Tamano del Viewport', ja: 'ビューポートサイズ' },
    aspect_ratio: { en: 'Aspect Ratio', zh: 'Aspect Ratio', de: 'Seitenverhaeltnis', es: 'Relacion de Aspecto', ja: 'アスペクト比' },
    device_pixel_ratio: { en: 'Device Pixel Ratio (DPR)', zh: 'Device Pixel Ratio (DPR)', de: 'Device Pixel Ratio (DPR)', es: 'Relacion de Pixeles del Dispositivo (DPR)', ja: 'デバイスピクセル比（DPR）' },
    color_depth: { en: 'Color Depth', zh: 'Color Depth', de: 'Farbtiefe', es: 'Profundidad de Color', ja: '色深度' },
    operating_system: { en: 'Operating System', zh: 'Operating System', de: 'Betriebssystem', es: 'Sistema Operativo', ja: 'OS' },
    browser: { en: 'Browser', zh: 'Browser', de: 'Browser', es: 'Navegador', ja: 'ブラウザ' },
    cookies_enabled: { en: 'Cookies Enabled', zh: 'Cookies Enabled', de: 'Cookies aktiviert', es: 'Cookies Habilitadas', ja: 'Cookie有効' },
    touch_support: { en: 'Touch Support', zh: 'Touch Support', de: 'Touch-Unterstuetzung', es: 'Soporte Tactil', ja: 'タッチ対応' },
    user_agent: { en: 'User Agent', zh: 'User Agent', de: 'User Agent', es: 'User Agent', ja: 'ユーザーエージェント' }
};

function normalizeCopyLang(rawLang) {
    return (rawLang || 'en').toLowerCase().split('-')[0];
}

function getCurrentCopyLang() {
    const htmlLang = document.documentElement ? document.documentElement.lang : '';
    const storedLang = (() => {
        try {
            return localStorage.getItem('i18nextLng') || localStorage.getItem('lang') || '';
        } catch (_) {
            return '';
        }
    })();
    const i18nLang = (typeof i18next !== 'undefined' && (i18next.resolvedLanguage || i18next.language))
        ? (i18next.resolvedLanguage || i18next.language)
        : '';

    return normalizeCopyLang(storedLang || htmlLang || i18nLang || 'en');
}

function getCopyText(key) {
    const lang = getCurrentCopyLang();

    if (typeof i18next !== 'undefined' && typeof i18next.t === 'function') {
        let translated = '';

        if (typeof i18next.getFixedT === 'function') {
            translated = i18next.getFixedT(lang)(key);
        } else {
            translated = i18next.t(key, { lng: lang });
        }

        if (translated && translated !== key) {
            return translated;
        }
    }

    const fallback = COPY_TEXT_FALLBACKS[key] || COPY_TEXT_FALLBACKS.copy_failed;
    return fallback[lang] || fallback.en;
}

/**
 * 婵犮垼娉涚€氼噣骞冩繝鍐ㄧ窞鐎广儱鎳庨悡鎴︽煙缁嬫妯€闁瑰憡濞婇幃娆撴偡閺夋寧鐦栨繛瀛樼矊椤戝嫬鈻?
 */
async function handleCopyClick(event) {
    const trigger = event.target.closest('[data-clipboard-target]');
    if (!trigger) {
        return;
    }

    const targetId = trigger.getAttribute('data-clipboard-target');
    const targetElement = document.getElementById(targetId);

    if (!targetElement) {
        console.error("Target element with id '" + targetId + "' not found");
        return;
    }

    try {
        const textToCopy = targetElement.textContent || targetElement.innerText;
        const success = await copyToClipboard(textToCopy);
        const message = success ? getCopyText('copied_success') : getCopyText('copy_failed');
        if (success && window.ScreenSizeAnalytics) {
            window.ScreenSizeAnalytics.trackCopy({
                page_id: 'home',
                tool_name: 'screen_size_checker',
                tool_action: trigger.classList.contains('copy-btn') ? 'copy_single' : 'copy_value',
                result_type: targetId || 'viewport'
            });
        }
        if (success) {
            window.dispatchEvent(new CustomEvent('olab:copied', { detail: { targetId } }));
        }
        showToast(message, success ? 1800 : 3000);
    } catch (error) {
        console.error('Copy failed:', error);
        showToast(getCopyText('copy_failed'), 3000);
    }
}

/**
 * 濠电姰鍨煎▔娑氱矓閹绢喖鏄ユ俊銈呮噹缁犮儵鏌嶈閸撶喎顕ｉ崹顐㈢窞濠㈣泛顦辩粻姘舵⒑? */
async function copyAllInfo() {
    try {
        updateViewportDisplay();
        const info = [];

        const dataElements = [
            { labelKey: 'viewport_size', id: 'viewport-display' },
            { labelKey: 'screen_resolution', id: 'screen-resolution-display' },
            { labelKey: 'aspect_ratio', id: 'aspect-ratio' },
            { labelKey: 'device_pixel_ratio', id: 'dpr' },
            { labelKey: 'color_depth', id: 'color-depth' },
            { labelKey: 'operating_system', id: 'os-info' },
            { labelKey: 'browser', id: 'browser-info' },
            { labelKey: 'cookies_enabled', id: 'cookies-enabled' },
            { labelKey: 'touch_support', id: 'touch-support' },
            { labelKey: 'user_agent', id: 'user-agent' }
        ];

        for (const item of dataElements) {
            const element = document.getElementById(item.id);
            if (!element) continue;

            let value = '';
            if (element.tagName === 'TEXTAREA' || element.tagName === 'INPUT') {
                value = element.value;
            } else if (item.id === 'screen-resolution-display') {
                const span = element.querySelector('span:last-child');
                value = span ? span.textContent : element.textContent;
            } else {
                value = element.textContent || element.innerText;
            }

            const cleaned = (value || '').trim();
            if (cleaned) {
                info.push(`${getCopyText(item.labelKey)}: ${cleaned}`);
            }
        }

        if (info.length === 0) {
            console.warn('No information to copy');
            showToast(getCopyText('copy_all_failed'), 3000);
            return false;
        }

        const textToCopy = info.join('\n');
        const success = await copyToClipboard(textToCopy);

        if (success) {
            if (window.ScreenSizeAnalytics) {
                window.ScreenSizeAnalytics.trackCopy({
                    page_id: 'home',
                    tool_name: 'screen_size_checker',
                    tool_action: 'copy_all',
                    result_type: 'device_summary'
                });
            }
            window.dispatchEvent(new CustomEvent('olab:copied', { detail: { targetId: 'copy-all-info' } }));
            showToast(getCopyText('all_info_copied'));
        } else {
            showToast(getCopyText('copy_all_failed'), 3000);
        }

        return success;
    } catch (error) {
        console.error('Failed to copy all info:', error);
        showToast(getCopyText('copy_all_failed'), 3000);
        return false;
    }
}

// ====== 闂佽崵濮村ù鍌炲矗閳ь剟鏌嶇拠鑼ⅵ鐎规洘绻堥幃銏㈡嫚閹绘帒绠ｉ梻浣告惈缁夊爼鈥﹂崼銏㈢处?======

/**
 * 闂佽绨肩徊缁樼珶閸儱鏄ラ柛娑欐綑缁€鍡涙煟濡も偓閻楀棝鎯佽ぐ鎺撳€甸悷娆忓娴溿垺銇勯弴妯虹伄闁硅櫕鐩崺鈧?
 */
function navigateToLanguage(newLang) {
    const currentPath = window.location.pathname;
    const currentSearch = window.location.search;
    const currentHash = window.location.hash;

    localStorage.setItem('i18nextLng', newLang);

    let newPath;

    if (currentPath.includes('/multilang-build/')) {
        const buildMatch = currentPath.match(/^(.*)\/multilang-build\/([a-z]{2})(\/.*)?$/);
        if (buildMatch) {
            const basePath = buildMatch[1] || '';
            const currentLang = buildMatch[2];
            const pathAfterLang = buildMatch[3] || '/index.html';

            if (currentLang === newLang) return;

            if (newLang === 'en') {
                if (pathAfterLang.startsWith('/blog/')) {
                    newPath = `${basePath}/multilang-build/en${pathAfterLang}`;
                } else {
                    newPath = `${basePath}/multilang-build${pathAfterLang}`;
                }
            } else {
                newPath = `${basePath}/multilang-build/${newLang}${pathAfterLang}`;
            }
        } else {
            if (newLang === 'en') {
                newPath = `/multilang-build/index.html`;
            } else {
                newPath = `/multilang-build/${newLang}/index.html`;
            }
        }
    } else {
        const pathParts = currentPath.split('/').filter(part => part);
        let currentLang = 'en';
        let pagePath = '';

        if (pathParts.length === 0) {
            currentLang = 'en';
            pagePath = '';
        } else {
            const possibleLang = pathParts[0];
            const supportedLangs = ['en', 'zh', 'de', 'es', 'fr', 'it', 'ja', 'ko', 'pt', 'ru'];

            if (supportedLangs.includes(possibleLang)) {
                currentLang = possibleLang;
                pagePath = pathParts.slice(1).join('/');
            } else {
                currentLang = 'en';
                pagePath = pathParts.join('/');
            }
        }

        if (currentLang === newLang) return;

        let fallbackPath = '';
        if (pagePath && typeof document !== 'undefined' && typeof document.querySelector === 'function') {
            const hasAnyHreflang = Boolean(document.querySelector('link[rel="alternate"][hreflang]'));
            const hasTargetHreflang = Boolean(document.querySelector(`link[rel="alternate"][hreflang="${newLang}"]`));
            if (hasAnyHreflang && !hasTargetHreflang) {
                const blogEnabledLangs = ['en', 'zh', 'de', 'es', 'pt', 'fr'];
                if (pagePath.startsWith('blog/') && blogEnabledLangs.includes(newLang)) {
                    fallbackPath = newLang === 'en' ? '/blog/' : `/${newLang}/blog/`;
                } else {
                    fallbackPath = newLang === 'en' ? '/' : `/${newLang}/`;
                }
            }
        }

        if (fallbackPath) {
            newPath = fallbackPath;
        } else if (newLang === 'en') {
            if (pagePath) {
                newPath = `/${pagePath}`;
            } else {
                newPath = '/';
            }
        } else {
            newPath = pagePath ? `/${newLang}/${pagePath}` : `/${newLang}/`;
        }
    }

    const newUrl = newPath + currentSearch + currentHash;
    window.location.href = newUrl;
}

// ====== FAQ闂備礁鎲″濠氬窗閺囥垹绀傛慨妞诲亾鐎殿喚鏅划娆戞崉閵娿儺娲?======

/**
 * 闂佽崵濮崇粈浣规櫠娴犲鍋柛婊咁浌Q闂備礁鎲＄敮鎺懨洪敃鈧悾鐑藉蓟閵夈儳顦梺缁樻椤曆囧储?
 */
function setupFAQToggles() {
    const faqQuestions = document.querySelectorAll('.faq-question');

    faqQuestions.forEach(question => {
        question.addEventListener('click', () => {
            const faqItem = question.closest('.faq-item');
            const isExpanded = question.getAttribute('aria-expanded') === 'true';
            const answer = faqItem.querySelector('.faq-answer');

            // 闂備胶顭堢换鎴炵箾婵犲伣娑㈠箻椤旇偐顓奸梺閫炲苯澧寸€殿喖鐏氱换鍛村礌閹佃鲸淇婇悙顏勨偓鏇烇耿閸楃伝?
            document.querySelectorAll('.faq-question').forEach(q => {
                const item = q.closest('.faq-item');
                if (item) {
                    item.classList.remove('active');
                    q.setAttribute('aria-expanded', 'false');

                    const ans = item.querySelector('.faq-answer');
                    if (ans) {
                        ans.style.maxHeight = '0px';
                        ans.setAttribute('hidden', '');
                    }
                }
            });

            // 闂備礁鎲＄敮鎺懨洪敃鈧悾鐑芥嚑闊弓姹楅梺瑙勫劤閸熷潡路閸涱収娓婚柕鍫濇噺鐠愨剝绻?
            if (!isExpanded) {
                faqItem.classList.add('active');
                question.setAttribute('aria-expanded', 'true');

                if (answer) {
                    answer.removeAttribute('hidden');
                    answer.style.maxHeight = '0px';
                    answer.style.overflow = 'hidden';

                    answer.style.maxHeight = 'none';
                    answer.style.display = 'block';
                    const height = answer.scrollHeight;

                    answer.style.maxHeight = '0px';
                    answer.offsetHeight;
                    answer.style.maxHeight = height + 'px';

                    setTimeout(() => {
                        answer.style.maxHeight = '200px';
                    }, 300);
                }

                question.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }
        });
    });
}

// ====== Toast闂傚倷绶￠崑鍛潩閵娾晜鍋傞柨鐔哄Т缁€澶愭煟閺冨浂鍤欓柛?======

/**
 * 闂備礁鎼€氼剚鏅舵禒瀣︽慨婵嗘湞ast闂傚倷绶￠崑鍛潩閵娾晜鍋?
 */
function showToast(message, duration = 2000) {
    const toast = document.getElementById('toast');
    const toastMessage = toast?.querySelector('.toast-message');

    if (toast && toastMessage) {
        toastMessage.textContent = message;
        toast.classList.add('show');

        setTimeout(() => {
            toast.classList.remove('show');
        }, duration);
    }
}

// ====== 濠电偞鍨堕幑渚€顢氳瀹曞綊宕归锝呭伎闁诲函缍嗘禍婊堫敋瑜旈弻娑㈠箣閿濆憛鎾绘煛?======

let isInitialized = false;

/**
 * 闂備礁鎲＄敮妤冩崲閸岀儑缍栭柟鐗堟緲缁€宀勬煛瀹擃喖鎳庨悾銊╂⒑? */
function initializeApp() {
    if (isInitialized) return;

    try {
        console.log('Starting optimized application initialization...');

        // 缂傚倷鐒﹂弻銊╊敄閸涱厾鏆ら柛鈩冪☉缁犮儳鎲搁幋锔衡偓渚€骞嬮敂钘夊壄闂佸憡娲﹂崑鍕亹閻樼粯鈷戞繛鍡樺劤閺嬫盯鏌涢妸銉т粵闁逛究鍔庨埀顒婄秵娴滄粓顢?
        updateInitialDisplayValues();
        initializeTheme();
        setupBasicEventListeners();

        // Defer non-critical tasks.
        setTimeout(() => {
            updateDisplay();
            setupAdvancedEventListeners();
        }, 50);

        isInitialized = true;
        console.log('Critical application initialization completed!');

    } catch (error) {
        console.error('Failed to initialize application:', error);
        showErrorMessage();
        updateInitialDisplayValues();

        try {
            initializeTheme();
            setupBasicEventListeners();
        } catch (fallbackError) {
            console.error('Even fallback initialization failed:', fallbackError);
        }
    }
}

/**
 * 闂備礁鎼ú銈夋偤閵娾晛钃熷┑鐘叉搐缁€鍡樼節闂堟稒锛嶆繛鍏碱殜閺岋繝宕熼鈶╂寖闂侀潧娲﹀畝绋跨暦? */
function updateInitialDisplayValues() {
    try {
        const viewportDisplay = document.getElementById('viewport-display');
        if (viewportDisplay) {
            const width = window.innerWidth;
            const height = window.innerHeight;

            viewportDisplay.removeAttribute('data-i18n');

            const detectingSpan = viewportDisplay.querySelector('span[data-i18n="detecting"]');
            if (detectingSpan) {
                viewportDisplay.innerHTML = '';
            }

            viewportDisplay.textContent = width + ' × ' + height;
        }

        const screenResolutionDisplay = document.getElementById('screen-resolution-display');
        if (screenResolutionDisplay) {
            const screenWidth = window.screen.width;
            const screenHeight = window.screen.height;
            if (screenResolutionDisplay.dataset && screenResolutionDisplay.dataset.displayFormat === 'value') {
                screenResolutionDisplay.removeAttribute('data-i18n');
                screenResolutionDisplay.textContent = screenWidth + ' × ' + screenHeight;
            } else {
                const detectingSpan = screenResolutionDisplay.querySelector('span[data-i18n="detecting"]');
            if (detectingSpan && detectingSpan.parentNode) {
                detectingSpan.parentNode.removeChild(detectingSpan);
            }

            let labelSpan = screenResolutionDisplay.querySelector('span[data-i18n="screen_resolution"]');
            let valueSpan = screenResolutionDisplay.querySelector('span:not([data-i18n])');

            if (!labelSpan) {
                labelSpan = screenResolutionDisplay.querySelector('span:first-child') || document.createElement('span');
                labelSpan.setAttribute('data-i18n', 'screen_resolution');
                labelSpan.textContent = 'Screen Resolution';

                if (!labelSpan.parentNode) {
                    screenResolutionDisplay.appendChild(labelSpan);
                }
            }

            let colonNode = null;
            for (let i = 0; i < screenResolutionDisplay.childNodes.length; i++) {
                const node = screenResolutionDisplay.childNodes[i];
                if (node.nodeType === Node.TEXT_NODE && node.textContent.includes(':')) {
                    colonNode = node;
                    break;
                }
            }

            if (!colonNode) {
                colonNode = document.createTextNode(': ');
                screenResolutionDisplay.appendChild(colonNode);
            }

            if (!valueSpan) {
                valueSpan = document.createElement('span');
                screenResolutionDisplay.appendChild(valueSpan);
            }

            valueSpan.removeAttribute('data-i18n');
            valueSpan.textContent = screenWidth + ' × ' + screenHeight;
            }
        }
    } catch (error) {
        console.error('Error updating initial display values:', error);
    }
}

/**
 * 闂佽崵濮崇粈浣规櫠娴犲鍋柛鈩冪☉閺勩儵鏌ц箛姘煎殐闁衡偓閵娿儍鐟邦煥閸愭儳鍓┑鐐叉閸ㄤ粙骞嗛崟顖氱婵犻潧娲ら崜鍫曟⒑? */
function setupBasicEventListeners() {
    console.log('Setting up basic event listeners...');

    const themeToggle = document.getElementById('theme-toggle');
    if (themeToggle) {
        console.log('Found theme toggle button, binding click event');
        themeToggle.addEventListener('click', toggleTheme);
    }

    setupBasicLanguageSelector();

    const debouncedDisplayRefresh = debounce(updateViewportDisplay, 100);
    window.addEventListener('resize', debouncedDisplayRefresh);
    window.addEventListener('focus', debouncedDisplayRefresh);

    setupFAQToggles();
    setupNavigationActiveState();
    // setupInternalLinks(); // 闁诲氦顫夐悺鏇犱焊椤忓棛绱﹂柤娴嬫櫇閻捇鎮归崶銊ョ祷闁?internal-links.js 婵犵妲呴崹顏堝焵椤掑啯鐝柛?

    console.log('Basic event listeners setup completed');
}

/**
 * 闂佽崵濮崇粈浣规櫠娴犲鍋柛鈩冿供濞堟淇婇姘ュ仮闁绘稒鎸搁湁婵犲﹤鍠氶崕搴㈢箾閸℃劕鐏查柟顖氬楠炲鈹戦崶褍澹庨梻? */
function setupAdvancedEventListeners() {
    console.log('Setting up advanced event listeners...');

    // 濠电姰鍨煎▔娑氱矓閹绢喖鏄ユ俊銈呮噹缁犳澘顭块懜闈涘閻忓骏绠戦湁婵犲﹤鍠氶崕搴㈢箾?
    document.addEventListener('click', async (event) => {
        if (event.target.closest('[data-clipboard-target]')) {
            event.preventDefault();
            await handleCopyClick(event);
        }
    });

    // Copy all info button
    const copyAllBtn = document.getElementById('copy-all-info') || document.getElementById('copy-all-btn');
    if (copyAllBtn) {
        copyAllBtn.addEventListener('click', async () => {
            try {
                const result = await copyAllInfo();
                if (!result) {
                    const message = getCopyText('copy_all_failed');
                    showToast(message, 3000);
                }
            } catch (e) {
                console.error('Copy all info failed:', e);
                const message = getCopyText('copy_all_failed');
                showToast(message, 3000);
            }
        });
    }

    console.log('Advanced event listeners setup completed');
}

/**
 * 闂佽崵濮崇粈浣规櫠娴犲鍋柛鈩冪憿閸嬫挻鎷呴崘顭戞闂佺硶鏅涢幊搴ㄥ煘閹达箑鐒垫い鎺嗗亾閻撱倝鏌ゆ慨鎰偓鏇犵懅闂? */
function setupNavigationActiveState() {
    // Skip client-side update when active nav already exists.
    const hasServerSideActive = document.querySelector('.nav-link.active');
    
    // If server already marked active nav, skip client update.
    if (hasServerSideActive) {
        console.log('Navigation state already set by server, skipping client-side update');
        return;
    }
    
    const currentPath = window.location.pathname;
    const navLinks = document.querySelectorAll('.nav-link');

    navLinks.forEach(link => {
        const href = link.getAttribute('href');
        if (href) {
            // Remove any existing active classes
            link.classList.remove('active');

            // Check if this link matches the current page
            if (href === currentPath ||
                (href === 'index.html' && (currentPath === '/' || currentPath.endsWith('/index.html'))) ||
                (href === currentPath.split('/').pop())) {
                link.classList.add('active');
            }
        }
    });
}

/**
 * 闂佽崵濮崇粈浣规櫠娴犲鍋柛鈩冪☉缁€鍐煕濞戞鎽犻柟宕囧█閺屾盯寮崒姘亞闂?
 */
function setupInternalLinks() {
    const container = document.getElementById('internal-links-container');
    const loading = document.getElementById('internal-links-loading');

    if (!container) {
        console.log('Internal links container not found');
        return;
    }

    // Simulate loading delay for better UX
    setTimeout(() => {
        try {
            const links = generateInternalLinks();
            renderInternalLinks(container, links);

            if (loading) {
                loading.style.display = 'none';
            }
        } catch (error) {
            console.error('Error setting up internal links:', error);
            if (loading) {
                loading.innerHTML = '<span class="error-text">Failed to load resources</span>';
            }
        }
    }, 300);
}

/**
 * 婵犵妲呴崑鈧柛瀣尰缁绘盯寮堕幋顓炲壈缂傚倸绉撮澶婄暦濠婂喚鍚嬮柛顐亜濞堁囨煟閻旈娈遍柛?
 */
function detectCurrentLanguage() {
    const path = window.location.pathname;

    // 濠电偛顕慨鏉戭潩閿曞倹鍎楅柟顖嗗苯娈梺鍛婃处娴滐綁宕㈤浣风箚妞ゆ劗鍠庢禍鎯р攽閻愬瓨缍戞い鎴濈墦椤㈡岸濮€閵忊€虫疁闂?
    if (path.includes('/zh/') || path.endsWith('/zh')) {
        return 'zh';
    }
    if (path.includes('/en/') || path.endsWith('/en')) {
        return 'en';
    }

    // Detect from local storage.
    const storedLang = localStorage.getItem('i18nextLng') || localStorage.getItem('lang');
    if (storedLang && ['en', 'zh'].includes(storedLang)) {
        return storedLang;
    }

    // Detect from html lang.
    const htmlLang = document.documentElement.getAttribute('lang');
    if (htmlLang && ['en', 'zh'].includes(htmlLang)) {
        return htmlLang;
    }

    // 濠殿喗甯楃粙鎺椻€﹂崼銉晣缂備焦蓱娴溿倝鏌￠崒娑橆嚋缂佲偓閳ь剟姊洪崗鍏碱潡濡炲瓨鎮傚?
    return 'en';
}

/**
 * 闂佽崵濮撮鍛村疮椤栫偛姹查柨婵嗩槹閸庡海绱掔€ｎ偒鍎ラ柛銈囧█閹绗熼姘变哗缂?
 */
function adjustRelativePath(url, currentPath) {
    // If already relative, return as-is.
    if (!url.startsWith('/')) {
        return url;
    }

    // 闂佽崵鍠愰悷杈╁緤妤ｅ啯鍊甸柛濠勫枂娴滃綊鏌熼幆褍鏆辨い銈呮嚇閹绗熼姘变哗缂?
    const pathParts = currentPath.split('/').filter(part => part);
    const urlParts = url.split('/').filter(part => part);

    // Detect current path language and depth.
    let currentLang = 'en';
    let currentDepth = 0;
    let isInLanguageDir = false;
    let isInBlogDir = false;

    // 闂備礁鎲＄敮鎺懳涘▎鎾村€甸柛濠勫枂娴滃綊鏌熼幆褍鏆辨い銈呮嚇閹绗熼姘变哗缂備礁澧庨崑鐔烘閹烘绠婚悗鐢电《閸?
    if (pathParts.length >= 1 && ['en', 'zh'].includes(pathParts[0])) {
        currentLang = pathParts[0];
        isInLanguageDir = true;
        currentDepth = 1;

        // Check whether current page is inside /blog/.
        if (pathParts.length >= 2 && pathParts[1] === 'blog') {
            isInBlogDir = true;
            currentDepth = 2;
        }
    }

    // Build relative path for current directory depth.
    if (isInLanguageDir && isInBlogDir) {
        // 闁荤喐绮庢晶妤呭箰閸涘﹥娅犻柣妯款嚙閹瑰爼鏌曟繛鍨姎閻熸瑱绠撻幃妤呯嵁閸喚浼勫┑鐐插级婵粙濡甸幇鏉垮嵆婵浜幉? /en/blog/xxx
        if (urlParts[0] === 'blog') {
            // 闂佽崵濮撮幖顐︽偪閸ヮ灐褰掑幢濞戞顦梺鍝勵槸閻忔繄鎲撮敃鍌涘€垫鐐茬仢閻忔煡鏌曢崱妤婃█婵? blog/index.html -> ../blog/index.html
            return '../' + urlParts.join('/');
        } else {
            // 闂佽崵濮撮幖顐︽偪閸ヮ灐褰掑幢濞戞顦梺鍝勵槸閵囨妲愰敐澶嬬厱闊洦娲栭崢鎾煏閸℃妯€婵? devices/xxx.html -> ../../devices/xxx.html
            return '../../' + urlParts.join('/');
        }
    } else if (isInLanguageDir && !isInBlogDir) {
        // 闁荤喐绮庢晶妤呭箰閸涘﹥娅犻柣妯款嚙閹瑰爼鏌曟繝搴ｅ帥闁搞倖妫冮幃椋庝焊娴ｉ晲澹曢梻浣哄劦閺呪晠宕伴弽顐ょ鐎广儱妫涢埢鏃堟倵閿濆倹娅囩紒瀣嚙閳藉骞樺畷鍥嗐垺绻濋埀顒勵敂閸繄顢呭┑顔斤供閸擄箓宕ラ崒鐐寸厽闁冲搫锕ら弸娑氱磽? /en/xxx
        if (urlParts[0] === 'blog') {
            // 闂佽崵濮撮幖顐︽偪閸ヮ灐褰掑幢濞戞顦梺鍝勵槸閻忔繄鎲撮敃鍌涘€垫鐐茬仢閻忔煡鏌曢崱妤婃█婵? blog/index.html -> ./blog/index.html
            return urlParts.join('/');
        } else {
            // 闂佽崵濮撮幖顐︽偪閸ヮ灐褰掑幢濞戞顦梺鍝勵槸閵囨妲愰敐澶嬬厱闊洦娲栭崢鎾煏閸℃妯€婵? devices/xxx.html -> ./devices/xxx.html
            return urlParts.join('/');
        }
    } else {
        // 闁荤喐绮庢晶妤呭箰閸涘﹥娅犻柣妯款嚙閹瑰爼鏌曟繝蹇擃洭濠㈢懓鐭傞弻锝夊煛婵犲倹鐏堢紓鍌氱Т缁夌數绮? /xxx
        if (urlParts[0] === 'blog') {
            // 闂佽崵濮撮幖顐︽偪閸ヮ灐褰掑幢濞戞顦梺鍝勵槸閻忔繄鎲撮敃鍌涘€垫鐐茬仢閻忔煡鏌曢崱妤婃█婵☆偄鍟撮敐鐐侯敊閸撗屾Х闂傚倸鍊稿ú鐘诲磻閹剧粯鍋￠柡鍥ㄦ皑閸斿秹鏌涜閿曨亜鐣峰┑瀣亹濞撴凹鍨板▓褔鏌ｉ悢椋庢闁稿鎹囬弻娑㈠箻瀹曞泦銈囩磼? blog/index.html -> en/blog/index.html
            return currentLang + '/' + urlParts.join('/');
        } else {
            // 闂佽崵濮撮幖顐︽偪閸ヮ灐褰掑幢濞戞顦梺鍝勵槸閵囨妲愰敐澶嬬厱闊洦娲栭崢鎾煏閸℃妯€婵? devices/xxx.html -> devices/xxx.html
            return urlParts.join('/');
        }
    }
}

/**
 * 闂備焦鐪归崹濠氬窗閹版澘鍨傛慨妯挎硾缁€鍐煕濞戞鎽犻柟宕囧█閺屸剝鎷呴崫鍕垫毉閻?
 */
function generateInternalLinks() {
    const currentPath = window.location.pathname;
    const currentPageId = getCurrentPageId(currentPath);
    const allLinks = [];

    // 闂備礁鎲￠崝鏇㈠箠濮椻偓楠炴绺介崨濠勫帎閻庡箍鍎卞ú銊╁几閸岀偞鐓涘ù锝呮惈椤ｈ偐鈧?- 闂備胶纭堕弲鐐差浖閵娧嗗С闁荤偟鐏恡ernal-links-config.json
    const INTERNAL_LINKS_CONFIG = {
        pages: {
            "iphone-viewport-sizes": {
                id: "iphone-viewport-sizes",
                category: "device-info",
                priority: 1,                icon: "📱",
                urls: {
                    "en": "devices/iphone-viewport-sizes.html",
                    "zh": "devices/iphone-viewport-sizes.html"
                },
                title: "iPhone Viewport Sizes",
                description: "Complete list of iPhone viewport sizes for all models"
            },
            "ipad-viewport-sizes": {
                id: "ipad-viewport-sizes",
                category: "device-info",
                priority: 2,
                icon: "📱",
                urls: {
                    "en": "devices/ipad-viewport-sizes.html",
                    "zh": "devices/ipad-viewport-sizes.html"
                },
                title: "iPad Viewport Sizes",
                description: "Complete list of iPad viewport sizes for all models"
            },
            "android-viewport-sizes": {
                id: "android-viewport-sizes",
                category: "device-info",
                priority: 3,
                icon: "📱",
                urls: {
                    "en": "devices/android-viewport-sizes.html",
                    "zh": "devices/android-viewport-sizes.html"
                },
                title: "Android Viewport Sizes",
                description: "Common Android device viewport sizes and resolutions"
            },
            "ppi-calculator": {
                id: "ppi-calculator",
                category: "calculator",
                priority: 1,
                icon: "📱",
                urls: {
                    "en": "devices/ppi-calculator.html",
                    "zh": "devices/ppi-calculator.html"
                },
                title: "PPI Calculator",
                description: "Calculate pixels per inch for any display"
            },
            "aspect-ratio-calculator": {
                id: "aspect-ratio-calculator",
                category: "calculator",
                priority: 2,
                icon: "📱",
                urls: {
                    "en": "devices/aspect-ratio-calculator.html",
                    "zh": "devices/aspect-ratio-calculator.html"
                },
                title: "Aspect Ratio Calculator",
                description: "Calculate and convert aspect ratios for displays"
            },
            "compare": {
                id: "compare",
                category: "tools",
                priority: 1,
                icon: "📱",
                urls: {
                    "en": "devices/compare.html",
                    "zh": "devices/compare.html"
                },
                title: "Screen Size Comparison",
                description: "Compare different screen sizes side by side"
            },
            "standard-resolutions": {
                id: "standard-resolutions",
                category: "reference",
                priority: 1,
                icon: "📱",
                urls: {
                    "en": "devices/standard-resolutions.html",
                    "zh": "devices/standard-resolutions.html"
                },
                title: "Standard Screen Resolutions",
                description: "Common screen resolutions and their uses"
            },
            "responsive-tester": {
                id: "responsive-tester",
                category: "tools",
                priority: 2,
                icon: "📱",
                urls: {
                    "en": "devices/responsive-tester.html",
                    "zh": "devices/responsive-tester.html"
                },
                title: "Responsive Design Tester",
                description: "Test your website on different screen sizes"
            },
            "blog": {
                id: "blog",
                category: "content",
                priority: 1,
                icon: "📱",
                urls: {
                    "en": "blog/index.html",
                    "zh": "blog/index.html"
                },
                title: "Blog",
                description: "Latest articles about screen sizes and responsive design"
            }
        },
        categories: {
            "device-info": {
                name: "Device Info",
                maxItems: 4
            },
            "calculator": {
                name: "Calculators",
                maxItems: 3
            },
            "tools": {
                name: "Tools",
                maxItems: 3
            },
            "reference": {
                name: "Reference",
                maxItems: 2
            },
            "content": {
                name: "Content",
                maxItems: 1
            }
        },
        display: {
            maxTotal: 9
        },
        rules: {
            excludeCurrent: true,
            prioritizeCategory: true,
            fallbackToAll: true
        }
    };

    // 婵犵妲呴崑鈧柛瀣尰缁绘盯寮堕幋顓炲壈缂傚倸绉撮澶婄暦濠婂喚鍚嬮柛顐亜濞堁囨煟閻旈娈遍柛?
    const currentLang = detectCurrentLanguage();

    // 闂備浇銆€閸嬫捇鏌涢锝嗙闁艰尙濞€閺岀喓鍠婂Ο杞板闂備礁鎼悧鍡浰囬悽绋课ュ鑸靛姈椤ュ牓鏌曡箛瀣仾闁伙綁浜跺娲礈瑜嶆禍楣冩偨?
    for (const [pageKey, page] of Object.entries(INTERNAL_LINKS_CONFIG.pages)) {
        // 闂佽崵濮撮幖顐︽偪閸モ晜宕查柛鎰靛幑娴滃綊鏌熼幆褍鏆辨い銈呮噹椤啴濡堕崶銊︽瘓濠?
        if (page.id === currentPageId) {
            continue;
        }

        // 闂備礁鍚嬮崕鎶藉床閼艰翰浜归柛銉墯閻掑鏌涚仦鍓ь暡闁稿鍊楅幉鎼佹偋閸喎纰嶆繝鈷€鍛ラ柟椋庡█椤㈡﹢鍩﹂埀顒勫几閸涘瓨鐓熼柕濞垮劚閻庣ΖL
        let url = page.urls[currentLang] || page.urls.en || Object.values(page.urls)[0];

        // 闂備礁鎼粔鐑斤綖婢跺﹦鏆ゅù锝咁潟娴滃綊鏌熼幆褍鏆辨い銈呮噹椤啴濡堕崶銊︽瘓濠电偛鍚嬫竟鍡涘箲閸曨垼鏁嶆慨妯夸含閻涱噣鏌ｉ悩宸剰闁哥噥鍨跺鎶芥晲婢跺鍓紓浣割儐椤戞瑩宕甸悩缁樺仯濞撴凹鍨伴悘鐘电磼?
        url = adjustRelativePath(url, currentPath);

        allLinks.push({
            ...page,
            url: url,
            categoryName: INTERNAL_LINKS_CONFIG.categories[page.category]?.name || page.category
        });
    }

    // Sort by priority and cap the result count.
    allLinks.sort((a, b) => (a.priority || 999) - (b.priority || 999));

    return allLinks.slice(0, INTERNAL_LINKS_CONFIG.display.maxTotal);
}

/**
 * 闂備礁鍚嬮崕鎶藉床閼艰翰浜归柛銉簵娴滃綊鏌熼幆褍鏆辨い銈呮噹椤啴濡堕崶銊︽瘓濠电偠鍋愬绡?
 */
function getCurrentPageId(path) {
    const pathParts = path.split('/').filter(part => part);
    const fileName = pathParts[pathParts.length - 1] || '';

    if (fileName.includes('iphone')) return 'iphone-viewport-sizes';
    if (fileName.includes('ipad')) return 'ipad-viewport-sizes';
    if (fileName.includes('android')) return 'android-viewport-sizes';
    if (fileName.includes('ppi')) return 'ppi-calculator';
    if (fileName.includes('aspect')) return 'aspect-ratio-calculator';
    if (fileName.includes('responsive')) return 'responsive-tester';
    if (fileName.includes('compare')) return 'compare';
    if (fileName.includes('standard')) return 'standard-resolutions';
    if (fileName.includes('blog')) return 'blog';

    return 'home';
}

/**
 * 婵犵數鍋為幐绋款嚕閸洘鍋傞悗锝庡枛缁€鍐煕濞戞鎽犻柟宕囧█閺屾盯骞掑鍛ギ闂侀潧妫楅ˇ闈浳? */
function renderInternalLinks(container, links) {
    if (!links || links.length === 0) {
        container.innerHTML = '<div class="no-links">No related resources available</div>';
        return;
    }

    const grid = document.createElement('div');
    grid.className = 'internal-links-grid';

    links.forEach(link => {
        const card = createInternalLinkCard(link);
        grid.appendChild(card);
    });

    container.innerHTML = '';
    container.appendChild(grid);
}

/**
 * 闂備礁鎲＄敮妤冪矙閹寸姷纾介柟鎹愵嚙缁€鍐煕濞戞鎽犻柟宕囧█閺屾稑螖鐎ｎ剛锛熸繝鈷€鍕⒌鐎规洘顨婂畷姗€顢旈崱鈺傂?
 */
function createInternalLinkCard(link) {
    const template = document.getElementById('internal-link-template');
    const card = template ? template.content.cloneNode(true) : createDefaultLinkCard();

    const linkElement = card.querySelector('.internal-link-card');
    if (linkElement) {
        linkElement.href = link.url;
        linkElement.setAttribute('data-category', link.category);
        linkElement.setAttribute('data-page-id', link.id);

        const icon = linkElement.querySelector('.link-icon');
        if (icon) {
            icon.textContent = link.icon || getLinkIcon(link.category);
        }

        const title = linkElement.querySelector('.link-title');
        if (title) {
            title.textContent = link.title;
        }

        const description = linkElement.querySelector('.link-description');
        if (description) {
            description.textContent = link.description;
        }
    }

    return card;
}

/**
 * 闂備礁鎲＄敮妤冪矙閹寸姷纾介柟鐐儗濞撹埖淇婇娑卞劌闁告艾娲娲礈瑜嶆禍楣冩偨椤栨稒灏︾€规洩绻濋弫宥夊礋椤愵偅姣?
 */
function createDefaultLinkCard() {
    const fragment = document.createDocumentFragment();
    const link = document.createElement('a');
    link.className = 'internal-link-card';
    link.innerHTML = `
        <span class="link-icon" aria-hidden="true">濡絽鍟幊?/span>
        <div class="link-content">
            <span class="link-title"></span>
            <span class="link-description"></span>
        </div>
    `;
    fragment.appendChild(link);
    return fragment;
}

/**
 * 闂備礁鍚嬮崕鎶藉床閼艰翰浜归柛銉墯閻擄綁鏌ｉ幇闈涘濠㈣泛绉归弻娑㈠Ψ瑜嶆禍楣冩煟?
 */
function getLinkIcon(category) {
    const icons = {
        'device-info': '📱',
        'calculator': '🧮',
        'tools': '🛠️',
        'reference': '📚',
        'content': '📄'
    };

    return icons[category] || '📋';
}

/**
 * 闂佽崵濮崇粈浣规櫠娴犲鍋柛鈩冪☉閺勩儵鏌ц箛姘煎殐闁衡偓閵娾晜鍋ｉ柛銉ㄦ硾瀵劑鏌嶇拠鑼ⅵ闁哄苯鎳忓鍕偓锝庝憾娴犳挳姊? */
function setupBasicLanguageSelector() {
    const languageModalTrigger = document.getElementById('language-modal-trigger');
    const languageModal = document.getElementById('language-modal');
    const languageModalClose = document.getElementById('language-modal-close');
    const languageModalBackdrop = document.getElementById('language-modal-backdrop');

    if (languageModalTrigger && languageModal) {
        if (languageModal.dataset.basicSelectorBound === 'true') {
            console.log('Basic language modal already initialized, skipping duplicate binding');
            return;
        }

        languageModal.dataset.basicSelectorBound = 'true';
        console.log('Setting up basic language modal');

        languageModalTrigger.addEventListener('click', (event) => {
            event.preventDefault();
            languageModal.classList.add('show');
            languageModal.setAttribute('aria-hidden', 'false');
            document.body.style.overflow = 'hidden';
        });

        const closeModal = () => {
            languageModal.classList.remove('show');
            languageModal.setAttribute('aria-hidden', 'true');
            document.body.style.overflow = '';
        };

        if (languageModalClose) {
            languageModalClose.addEventListener('click', closeModal);
        }

        if (languageModalBackdrop) {
            languageModalBackdrop.addEventListener('click', closeModal);
        }

        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && languageModal.classList.contains('show')) {
                closeModal();
            }
        });

        const languageCards = languageModal.querySelectorAll('.language-card:not(.disabled)');
        languageCards.forEach(card => {
            card.addEventListener('click', (event) => {
                event.preventDefault();
                const newLang = card.getAttribute('data-lang');

                const originalContent = card.innerHTML;
                card.innerHTML = '<div class="lang-name">Loading...</div>';

                try {
                    const modal = document.getElementById('language-modal');
                    if (modal) {
                        modal.classList.remove('show');
                        modal.setAttribute('aria-hidden', 'true');
                        document.body.style.overflow = '';
                    }

                    navigateToLanguage(newLang);
                } catch (error) {
                    console.error('Error changing language:', error);
                    card.innerHTML = originalContent;
                    alert('Language switch failed. Please try again.');
                }
            });
        });
    }
}

/**
 * 闂佸搫娲ら悺銊╁蓟婵犲嫭鍠嗛柛鈩冾殔缂嶆捇鏌￠崟顐⑩挃闁?
 */
function updateViewportDisplay() {
    const viewportDisplay = document.getElementById('viewport-display');
    const screenResolutionDisplay = document.getElementById('screen-resolution-display');
    const width = window.innerWidth;
    const height = window.innerHeight;
    const screenWidth = window.screen.width;
    const screenHeight = window.screen.height;

    if (viewportDisplay) {
        viewportDisplay.removeAttribute('data-i18n');
        viewportDisplay.textContent = width + ' × ' + height;
    }

    if (screenResolutionDisplay) {
        if (screenResolutionDisplay.dataset && screenResolutionDisplay.dataset.displayFormat === 'value') {
            screenResolutionDisplay.removeAttribute('data-i18n');
            screenResolutionDisplay.textContent = screenWidth + ' × ' + screenHeight;
        } else {
            const valueSpan = screenResolutionDisplay.querySelector('span:not([data-i18n])');
            if (valueSpan) {
                valueSpan.textContent = screenWidth + ' × ' + screenHeight;
            }
        }
    }

    updateElementText('aspect-ratio', formatAspectRatioDisplay(screenWidth, screenHeight));
    updateElementText('dpr', formatDpr(window.devicePixelRatio || 1));
    updateBentoDashboard({
        screenWidth,
        screenHeight,
        viewportWidth: width,
        viewportHeight: height
    });
}

/**
 * 闂備礁鎼€氼剚鏅舵禒瀣︽慨妯垮煐閻撱儲绻涢崱妯轰刊闁搞倖鐗楃换娑㈠箣濠靛牆顤€婵?
 */
function showErrorMessage() {
    const mainContent = document.querySelector('.main-content');
    if (mainContent) {
        const errorDiv = document.createElement('div');
        errorDiv.className = 'error-message';
        errorDiv.innerHTML = '<h2>Something went wrong</h2>' +
            '<p>We could not load all device information. Please refresh the page and try again.</p>' +
            '<button onclick="window.location.reload()">Reload page</button>';
        mainContent.insertBefore(errorDiv, mainContent.firstChild);
    }
}

// ====== 闂備胶鍘ч〃搴㈢濠婂嫭鍙忛柍鍝勬噹缁€鍡樼節闂堟稒锛嶆繛鍏碱殜閺?======

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeApp);
} else {
    setTimeout(initializeApp, 0);
}

setTimeout(() => {
    if (!isInitialized) {
        console.log('Fallback initialization...');
        initializeApp();
    }
}, 100);

// Refresh translated values after i18next initialization or runtime translation updates.
function scheduleLocalizedStatusRefresh() {
    setTimeout(() => {
        if (deviceInfoCache) {
            refreshLocalizedDeviceStatuses(deviceInfoCache);
            return;
        }
        const cookiesEl = document.getElementById('cookies-enabled');
        const touchEl = document.getElementById('touch-support');
        if (cookiesEl?.getAttribute('data-status-fallback') === 'not_available' || touchEl?.getAttribute('data-status-fallback') === 'not_available') {
            const notAvailable = getLocalizedStatus('not_available', 'notAvailable');
            if (cookiesEl?.getAttribute('data-status-fallback') === 'not_available') updateElementText('cookies-enabled', notAvailable);
            if (touchEl?.getAttribute('data-status-fallback') === 'not_available') updateElementText('touch-support', notAvailable);
        }
    }, 100);
}
document.addEventListener('i18nextInitialized', scheduleLocalizedStatusRefresh);
window.addEventListener('translationsUpdated', scheduleLocalizedStatusRefresh);

// ====== 闁诲海鏁搁崢褔宕甸銏犵闁靛鍎冲﹢浼存煕閹达絽袚闁?======

if (typeof window !== 'undefined') {
    window.toggleTheme = toggleTheme;
    window.applyTheme = applyTheme;
    window.updateThemeIcon = updateThemeIcon;
    window.initializeTheme = initializeTheme;
    window.copyToClipboard = copyToClipboard;
    window.handleCopyClick = handleCopyClick;
    window.copyAllInfo = copyAllInfo;
    window.showToast = showToast;
    window.navigateToLanguage = navigateToLanguage;
    window.updateDisplay = updateDisplay;
    window.calculateAspectRatio = calculateAspectRatio;
    window.formatAspectRatioDisplay = formatAspectRatioDisplay;
    window.debounce = debounce;

    console.log('Core functions exposed to global scope for compatibility');
}

// Functions are already exposed to global scope for compatibility

console.log('core-optimized.js loaded successfully');
