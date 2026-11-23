/**
 * Mega Menu JavaScript - Phase 0.2
 * Handles navigation menu interactions, mobile menu, and accessibility
 */

(function() {
    'use strict';
    
    // ========================================
    // Mobile Menu Toggle
    // ========================================
    function initMobileMenu() {
        const toggle = document.getElementById('mobile-menu-toggle');
        const nav = document.getElementById('main-nav');
        const overlay = document.getElementById('mobile-menu-overlay');
        
        if (!toggle || !nav) {
            console.warn('Mobile menu elements not found:', { toggle: !!toggle, nav: !!nav, overlay: !!overlay });
            return;
        }
        
        // Toggle mobile menu
        toggle.addEventListener('click', function(e) {
            console.log('Mobile menu toggle clicked');
            e.preventDefault();
            e.stopPropagation();
            
            this.classList.toggle('active');
            nav.classList.toggle('active');
            if (overlay) overlay.classList.toggle('active');
            
            // Prevent body scroll when menu is open
            // Use overflow hidden only, avoid position fixed which blocks nav scrolling
            const isActive = nav.classList.contains('active');
            document.body.style.overflow = isActive ? 'hidden' : '';
            
            console.log('Menu active:', isActive);
        }, { passive: false });
        
        // Close menu when overlay is clicked
        if (overlay) {
            overlay.addEventListener('click', function() {
                toggle.classList.remove('active');
                nav.classList.remove('active');
                this.classList.remove('active');
                document.body.style.overflow = '';
            });
        }
        
        // Close menu when window is resized to desktop
        window.addEventListener('resize', function() {
            if (window.innerWidth > 768) {
                toggle.classList.remove('active');
                nav.classList.remove('active');
                if (overlay) overlay.classList.remove('active');
                document.body.style.overflow = '';
            }
        });
    }
    
    // ========================================
    // Mobile Dropdown Expansion
    // ========================================
    function initMobileDropdowns() {
        const navItems = document.querySelectorAll('.nav-item.has-megamenu, .nav-item.has-dropdown');
        
        navItems.forEach(item => {
            const link = item.querySelector('.nav-link');
            
            if (!link) return;
            
            // Remove old event listeners by cloning
            const newLink = link.cloneNode(true);
            link.parentNode.replaceChild(newLink, link);
            
            // Add click handler
            newLink.addEventListener('click', function(e) {
                // Only prevent default and toggle on mobile
                if (window.innerWidth <= 768) {
                    e.preventDefault();
                    e.stopPropagation();
                    
                    console.log('Mobile dropdown clicked:', item.className);
                    
                    // Toggle expanded class
                    item.classList.toggle('expanded');
                    
                    // Close other expanded items
                    navItems.forEach(otherItem => {
                        if (otherItem !== item) {
                            otherItem.classList.remove('expanded');
                        }
                    });
                }
            });
        });
        
        console.log('Mobile dropdowns initialized:', navItems.length);
    }
    
    // ========================================
    // Keyboard Navigation (Accessibility)
    // ========================================
    function initKeyboardNav() {
        const navItems = document.querySelectorAll('.nav-item');
        
        navItems.forEach(item => {
            const link = item.querySelector('.nav-link');
            
            if (!link) return;
            
            // Handle keyboard navigation
            link.addEventListener('keydown', function(e) {
                // Open dropdown with Enter or Space
                if (e.key === 'Enter' || e.key === ' ') {
                    if (item.classList.contains('has-megamenu') || item.classList.contains('has-dropdown')) {
                        e.preventDefault();
                        item.classList.toggle('expanded');
                    }
                }
                
                // Close dropdown with Escape
                if (e.key === 'Escape') {
                    item.classList.remove('expanded');
                    link.focus();
                }
            });
        });
        
        // Close dropdowns when clicking outside
        document.addEventListener('click', function(e) {
            if (!e.target.closest('.nav-item')) {
                navItems.forEach(item => {
                    item.classList.remove('expanded');
                });
            }
        });
    }
    
    // ========================================
    // Hover Intent (Delayed hover for better UX)
    // ========================================
    function initHoverIntent() {
        const navItems = document.querySelectorAll('.nav-item.has-megamenu, .nav-item.has-dropdown');
        
        navItems.forEach(item => {
            let showTimeout;
            let hideTimeout;

            item.addEventListener('mouseenter', function() {
                clearTimeout(showTimeout);
                clearTimeout(hideTimeout);
                
                // Add slight delay before showing menu (prevents accidental opens)
                showTimeout = setTimeout(() => {
                    this.classList.add('hover');
                }, 100);
            });
            
            item.addEventListener('mouseleave', function() {
                clearTimeout(showTimeout);
                hideTimeout = setTimeout(() => {
                    this.classList.remove('hover');
                }, 150);
            });
        });
    }
    
    // ========================================
    // Scroll Behavior (Shrink header on scroll)
    // ========================================
    function initScrollBehavior() {
        const header = document.querySelector('.header-v2');
        if (!header) return;
        
        let lastScroll = 0;
        const scrollThreshold = 100;
        
        window.addEventListener('scroll', function() {
            const currentScroll = window.pageYOffset;
            
            // Add scrolled class after threshold
            if (currentScroll > scrollThreshold) {
                header.classList.add('scrolled');
            } else {
                header.classList.remove('scrolled');
            }
            
            // Hide header on scroll down, show on scroll up
            if (currentScroll > lastScroll && currentScroll > scrollThreshold) {
                header.classList.add('hide');
            } else {
                header.classList.remove('hide');
            }
            
            lastScroll = currentScroll;
        });
    }
    
    // ========================================
    // Active Link Highlighting
    // ========================================
    function initActiveLinks() {
        const normalizePath = value => String(value || '').replace(/\.html$/, '').replace(/\/+$/, '') || '/';
        const currentPath = normalizePath(window.location.pathname);
        const directLinks = Array.from(document.querySelectorAll('.nav-menu > .nav-item > .nav-link:not(.nav-link-dropdown)'));
        let matchedDirect = null;

        directLinks.forEach(link => {
            const href = link.getAttribute('href');
            if (!href || href === '#') return;
            let linkPath = href;
            try {
                linkPath = new URL(href, window.location.origin).pathname;
            } catch (e) {
                linkPath = href;
            }
            if (normalizePath(linkPath) === currentPath) {
                matchedDirect = link;
            }
        });

        if (matchedDirect) {
            document.querySelectorAll('.nav-link.active').forEach(link => link.classList.remove('active'));
            matchedDirect.classList.add('active');
            const navItem = matchedDirect.closest('.nav-item');
            if (navItem) navItem.classList.add('active');
            return;
        }

        const hasServerActive = document.querySelector('.nav-link.active');
        if (hasServerActive) {
            return;
        }
    }
    
    // ========================================
    // Analytics Tracking (Optional)
    // ========================================
    function initAnalytics() {
        const megaMenuLinks = document.querySelectorAll('.mega-menu a, .dropdown-menu a');
        
        megaMenuLinks.forEach(link => {
            link.addEventListener('click', function() {
                const linkText = this.textContent.trim();
                const linkHref = this.getAttribute('href');
                const menuType = this.closest('.mega-menu') ? 'mega-menu' : 'dropdown';
                
                // Send low-cardinality navigation event to analytics (if available)
                if (window.ScreenSizeAnalytics) {
                    window.ScreenSizeAnalytics.track('navigation_click', {
                        page_id: window.CURRENT_PAGE_ID || undefined,
                        from_page: window.CURRENT_PAGE_ID || undefined,
                        category: 'site_navigation',
                        menu_type: menuType
                    });
                }
                
                // Console log for debugging
                console.log('Nav click:', { menuType, linkText, linkHref });
            });
        });
    }
    
    // ========================================
    // Header & Drawer Live Telemetry Readout
    // ========================================
    function initHeaderLiveReadout() {
        const vpPill = document.getElementById('header-live-vp');
        const mmRes = document.getElementById('mm-live-res');
        const mmVp = document.getElementById('mm-live-vp');
        const mmDpr = document.getElementById('mm-live-dpr');

        const sync = () => {
            const vw = window.innerWidth || 0;
            const vh = window.innerHeight || 0;
            const sw = window.screen ? window.screen.width : 0;
            const sh = window.screen ? window.screen.height : 0;
            const dpr = Number((window.devicePixelRatio || 1).toFixed(2));
            const vpText = `${vw} × ${vh}`;
            if (vpPill) vpPill.textContent = vpText;
            if (mmVp) mmVp.textContent = vpText;
            if (mmRes && sw && sh) mmRes.textContent = `${sw} × ${sh}`;
            if (mmDpr) mmDpr.textContent = `${dpr}x`;
        };

        sync();
        let timer;
        window.addEventListener('resize', () => {
            clearTimeout(timer);
            timer = setTimeout(sync, 60);
        }, { passive: true });
    }

    // ========================================
    // Global Optical Command Palette (Ctrl+K / /)
    // ========================================
    function initOpticalCmdPalette() {
        if (document.getElementById('optical-cmd-palette')) return;

        const rawLang = (document.documentElement.lang || 'en').toLowerCase().split('-')[0];
        const supportedLangs = ['en', 'zh', 'de', 'es', 'pt', 'fr', 'ja'];
        const fullLangs = ['en', 'zh', 'de', 'es', 'pt', 'fr'];
        const lang = supportedLangs.includes(rawLang) ? rawLang : 'en';
        const isEn = lang === 'en';
        const prefix = isEn ? '' : `/${lang}`;
        const fullPrefix = fullLangs.includes(lang) ? prefix : '';
        const homeHref = isEn ? '/' : `/${lang}/`;

        const cmdI18n = {
            en: {
                ariaLabel: 'Optical Lab quick command palette',
                placeholder: 'Jump to any display tool, viewport table, or guide...',
                searchAria: 'Search tools and guides',
                empty: 'No matching tools found.',
                footHint: '↑ ↓ to select · Enter to open',
                cats: { home: 'Home', checkup: 'Checkup', tool: 'Tool', panel: 'Panel', calc: 'Calculator', dev: 'Dev', ref: 'Reference', devices: 'Devices', color: 'Color', blog: 'Blog' },
                titles: [
                    'Live Screen Size & Viewport Detector',
                    '60-Second 5D Display Pass',
                    'Screen Resolution Test & Checker',
                    'LCD Dead Pixel & Color Tester',
                    'Compare Screen Sizes Side-by-Side',
                    'PPI Pixel Density & Retina Calculator',
                    'Aspect Ratio Calculator & Resizer',
                    'Projector Throw Distance Calculator',
                    'Responsive Viewport Tester',
                    'Standard Screen Resolutions Table',
                    'iPhone Viewport Sizes',
                    'iPad Viewport Sizes',
                    'Android & Foldable Viewports',
                    'Laptop Screen Size Checker',
                    'Pure White Screen (Light & Pixel Check)',
                    'Pure Black Screen (Backlight & OLED)',
                    'Display Engineering Blog'
                ]
            },
            zh: {
                ariaLabel: '光学实验室快捷命令面板',
                placeholder: '搜索并跳转任意屏幕检测工具、视口速查表或指南...',
                searchAria: '搜索工具与指南',
                empty: '未找到匹配的工具。',
                footHint: '↑ ↓ 选择 · Enter 打开',
                cats: { home: '首页', checkup: '体检', tool: '工具', panel: '面板', calc: '计算器', dev: '开发', ref: '参考', devices: '设备', color: '纯色', blog: '博客' },
                titles: [
                    '实时屏幕尺寸与视口检测器',
                    '60 秒 5D 屏幕体检',
                    '屏幕分辨率检测与核验工具',
                    'LCD 坏点与色彩均匀性检测',
                    '屏幕尺寸同屏对比工具',
                    'PPI 像素密度与视网膜距离计算器',
                    '宽高比计算器与尺寸换算',
                    '投影仪投射比与距离计算器',
                    '响应式视口断点测试工具',
                    '标准屏幕分辨率规格速查表',
                    'iPhone 视口尺寸表',
                    'iPad 视口尺寸表',
                    'Android 与折叠屏视口表',
                    '笔记本电脑屏幕尺寸检测',
                    '纯白屏幕（补光与坏点排查）',
                    '纯黑屏幕（漏光与 OLED 检测）',
                    '显示工程技术博客'
                ]
            },
            de: {
                ariaLabel: 'Optical Lab Schnellbefehlspalette',
                placeholder: 'Zu Display-Tool, Viewport-Tabelle oder Guide springen...',
                searchAria: 'Tools und Guides durchsuchen',
                empty: 'Keine passenden Tools gefunden.',
                footHint: '↑ ↓ Auswählen · Enter zum Öffnen',
                cats: { home: 'Start', checkup: 'Check', tool: 'Tool', panel: 'Panel', calc: 'Rechner', dev: 'Dev', ref: 'Referenz', devices: 'Geräte', color: 'Farbe', blog: 'Blog' },
                titles: [
                    'Live-Bildschirmgröße & Viewport-Detektor',
                    '60-Sekunden-5D-Display-Check',
                    'Bildschirmauflösungs-Test & Checker',
                    'LCD-Pixelfehler- & Farbtester',
                    'Bildschirmgrößen direkt vergleichen',
                    'PPI-Pixeldichte- & Retina-Rechner',
                    'Seitenverhältnis-Rechner & Skalierer',
                    'Beamer-Projektionsabstand-Rechner',
                    'Responsive Viewport-Tester',
                    'Standard-Bildschirmauflösungen',
                    'iPhone-Viewport-Größen',
                    'iPad-Viewport-Größen',
                    'Android & Foldable Viewports',
                    'Laptop-Bildschirmgrößen-Checker',
                    'Reiner Weißbildschirm (Licht & Pixel)',
                    'Reiner Schwarzbildschirm (Bleed & OLED)',
                    'Display-Engineering-Blog'
                ]
            },
            es: {
                ariaLabel: 'Paleta de comandos rápida de Optical Lab',
                placeholder: 'Ir a cualquier herramienta, tabla de viewport o guía...',
                searchAria: 'Buscar herramientas y guías',
                empty: 'No se encontraron herramientas coincidentes.',
                footHint: '↑ ↓ para elegir · Enter para abrir',
                cats: { home: 'Inicio', checkup: 'Chequeo', tool: 'Herramienta', panel: 'Panel', calc: 'Calculadora', dev: 'Dev', ref: 'Referencia', devices: 'Dispositivos', color: 'Color', blog: 'Blog' },
                titles: [
                    'Detector de tamaño de pantalla y viewport en vivo',
                    'Pase de pantalla 5D de 60 segundos',
                    'Prueba y verificador de resolución de pantalla',
                    'Probador LCD de píxeles muertos y color',
                    'Comparar tamaños de pantalla lado a lado',
                    'Calculadora de densidad PPI y Retina',
                    'Calculadora de relación de aspecto',
                    'Calculadora de distancia de proyección',
                    'Probador de viewport responsive',
                    'Tabla de resoluciones estándar',
                    'Tamaños de viewport de iPhone',
                    'Tamaños de viewport de iPad',
                    'Viewports de Android y plegables',
                    'Comprobador de pantalla de portátil',
                    'Pantalla blanca pura (luz y píxeles)',
                    'Pantalla negra pura (fugas y OLED)',
                    'Blog de ingeniería de pantallas'
                ]
            },
            pt: {
                ariaLabel: 'Paleta de comandos rápida do Optical Lab',
                placeholder: 'Ir para qualquer ferramenta, tabela de viewport ou guia...',
                searchAria: 'Pesquisar ferramentas e guias',
                empty: 'Nenhuma ferramenta correspondente encontrada.',
                footHint: '↑ ↓ para selecionar · Enter para abrir',
                cats: { home: 'Início', checkup: 'Cheque', tool: 'Ferramenta', panel: 'Painel', calc: 'Calculadora', dev: 'Dev', ref: 'Referência', devices: 'Dispositivos', color: 'Cor', blog: 'Blog' },
                titles: [
                    'Detector ao vivo de tela e viewport',
                    'Passe 5D de tela em 60 segundos',
                    'Teste e verificador de resolução de tela',
                    'Testador LCD de dead pixel e cor',
                    'Comparar tamanhos de tela lado a lado',
                    'Calculadora de densidade PPI e Retina',
                    'Calculadora de proporção de tela',
                    'Calculadora de distância do projetor',
                    'Testador de viewport responsivo',
                    'Tabela de resoluções padrão',
                    'Tamanhos de viewport do iPhone',
                    'Tamanhos de viewport do iPad',
                    'Viewports de Android e dobráveis',
                    'Verificador de tela de notebook',
                    'Tela branca pura (luz e pixels)',
                    'Tela preta pura (vazamento e OLED)',
                    'Blog de engenharia de displays'
                ]
            },
            fr: {
                ariaLabel: 'Palette de commandes rapide Optical Lab',
                placeholder: 'Aller vers un outil d\'affichage, tableau viewport ou guide...',
                searchAria: 'Rechercher des outils et guides',
                empty: 'Aucun outil correspondant trouvé.',
                footHint: '↑ ↓ pour choisir · Entrée pour ouvrir',
                cats: { home: 'Accueil', checkup: 'Bilan', tool: 'Outil', panel: 'Dalle', calc: 'Calculateur', dev: 'Dev', ref: 'Référence', devices: 'Appareils', color: 'Couleur', blog: 'Blog' },
                titles: [
                    'Détecteur en direct de taille d\'écran et viewport',
                    'Passe d\'écran 5D en 60 secondes',
                    'Test et vérificateur de résolution d\'écran',
                    'Testeur LCD de pixels morts et couleurs',
                    'Comparer des tailles d\'écran côte à côte',
                    'Calculateur de densité PPI et Retina',
                    'Calculateur de ratio d\'aspect',
                    'Calculateur de distance de projection',
                    'Testeur de viewport responsive',
                    'Tableau des résolutions standard',
                    'Tailles de viewport iPhone',
                    'Tailles de viewport iPad',
                    'Viewports Android et pliables',
                    'Vérificateur d\'écran d\'ordinateur portable',
                    'Écran blanc pur (lumière et pixels)',
                    'Écran noir pur (fuites et OLED)',
                    'Blog d\'ingénierie d\'affichage'
                ]
            },
            ja: {
                ariaLabel: 'クイックコマンドパレット',
                placeholder: '画面サイズ・解像度・比較ツールを検索...',
                searchAria: 'ツールとガイドを検索',
                empty: '該当するツールが見つかりません。',
                footHint: '↑ ↓ で選択 · Enter で開く',
                cats: { home: 'ホーム', checkup: '診断', tool: 'ツール', panel: 'パネル', calc: '計算', dev: '開発', ref: '一覧', devices: '端末', color: '単色', blog: 'ブログ' },
                titles: [
                    '画面サイズ・解像度リアルタイム確認',
                    '60秒 5項目ディスプレイ診断',
                    '画面解像度テスト・詳細チェッカー',
                    'LCD ドット抜け・色ムラテスト',
                    'モニター・画面サイズ比較（インチ / cm）',
                    'PPI 画素密度・Retina距離計算ツール',
                    'アスペクト比計算ツール',
                    'プロジェクター投射距離計算ツール',
                    'レスポンシブ・ビューポート確認ツール',
                    '画面解像度一覧（FHD・WQHD・4K・16:9）',
                    'iPhone 画面サイズ・ビューポート一覧',
                    'iPad 画面サイズ・ビューポート一覧',
                    'Android・折りたたみ端末 ビューポート一覧',
                    'ノートPC 画面サイズ確認ツール',
                    'ホワイトスクリーン（単色・ドット抜け確認）',
                    'ブラックスクリーン（光漏れ・OLED確認）',
                    'ディスプレイ技術ブログ'
                ]
            }
        };
        const tCmd = cmdI18n[lang] || cmdI18n.en;

        const items = [
            { title: tCmd.titles[0], cat: tCmd.cats.home, url: homeHref, kw: 'home screen resolution viewport dpr display pass 屏幕 分辨率 视口 画面サイズ 解像度 確認 ビューポート' },
            { title: tCmd.titles[1], cat: tCmd.cats.checkup, url: `${homeHref}#display-pass-lab`, kw: '5d pass hz subpixel hdr touch export card 体检 刷新率 診断 リフレッシュレート' },
            { title: tCmd.titles[2], cat: tCmd.cats.tool, url: `${fullPrefix}/resolution-test`, kw: 'resolution test 4k 1440p 1080p aspect ratio 分辨率 测试 解像度 テスト' },
            { title: tCmd.titles[3], cat: tCmd.cats.panel, url: `${fullPrefix}/devices/lcd-screen-tester`, kw: 'lcd dead pixel stuck pixel uniformity ghosting 坏点 漏光 ドット抜け テスト' },
            { title: tCmd.titles[4], cat: tCmd.cats.calc, url: `${prefix}/devices/compare`, kw: 'compare monitors dimensions physical width height 对比 尺寸 モニター サイズ 比較 インチ cm' },
            { title: tCmd.titles[5], cat: tCmd.cats.calc, url: `${fullPrefix}/devices/ppi-calculator`, kw: 'ppi pixels per inch dot pitch retina ppd 像素密度 视网膜 画素密度' },
            { title: tCmd.titles[6], cat: tCmd.cats.calc, url: `${fullPrefix}/devices/aspect-ratio-calculator`, kw: 'aspect ratio 16:9 21:9 4:3 ultrawide 宽高比 アスペクト比' },
            { title: tCmd.titles[7], cat: tCmd.cats.calc, url: `${fullPrefix}/devices/projection-calculator`, kw: 'projector throw ratio lumens screen size 投影仪 プロジェクター' },
            { title: tCmd.titles[8], cat: tCmd.cats.dev, url: `${fullPrefix}/devices/responsive-tester`, kw: 'responsive breakpoints mobile tablet desktop 响应式 レスポンシブ' },
            { title: tCmd.titles[9], cat: tCmd.cats.ref, url: `${prefix}/devices/standard-resolutions`, kw: 'hd fhd qhd wqhd uhd 4k 5k 8k 标准分辨率 解像度 一覧 モニター' },
            { title: tCmd.titles[10], cat: tCmd.cats.devices, url: `${fullPrefix}/devices/iphone-viewport-sizes`, kw: 'iphone ios css viewport dpr 苹果' },
            { title: tCmd.titles[11], cat: tCmd.cats.devices, url: `${fullPrefix}/devices/ipad-viewport-sizes`, kw: 'ipad tablet viewport stage manager 平板' },
            { title: tCmd.titles[12], cat: tCmd.cats.devices, url: `${fullPrefix}/devices/android-viewport-sizes`, kw: 'android galaxy pixel foldable dp 安卓 折叠屏' },
            { title: tCmd.titles[13], cat: tCmd.cats.devices, url: `${fullPrefix}/devices/laptop-screen-size-checker`, kw: 'macbook laptop 13 14 15 16 inch 笔记本 ノートパソコン' },
            { title: tCmd.titles[14], cat: tCmd.cats.color, url: `${fullPrefix}/white-screen`, kw: 'white screen dead pixel lighting 纯白 ホワイトスクリーン' },
            { title: tCmd.titles[15], cat: tCmd.cats.color, url: `${fullPrefix}/black-screen`, kw: 'black screen bleed oled glow 纯黑 ブラックスクリーン' },
            { title: tCmd.titles[16], cat: tCmd.cats.blog, url: fullPrefix ? `${fullPrefix}/blog/` : '/blog/', kw: 'articles guides dpi scaling 博客 文章 ブログ' }
        ];

        if (isEn) {
            items.push(
                { title: 'Refresh Rate Test (Hz & Frame Time)', cat: 'Panel', url: '/devices/refresh-rate-test', kw: 'hz fps 144hz 240hz frame pacing jitter' },
                { title: 'OLED Burn-In & Uniformity Tester', cat: 'Panel', url: '/devices/oled-tester', kw: 'oled burn in gray uniformity banding abl' },
                { title: 'Backlight Bleed & IPS Glow Test', cat: 'Panel', url: '/devices/backlight-bleed-test', kw: 'backlight bleed ips glow dark room' },
                { title: 'Touch Screen Multi-Touch & Dead Zone Test', cat: 'Panel', url: '/devices/touch-screen-test', kw: 'touchscreen multitouch ghost touch digitizer' },
                { title: 'All Gaming Monitor Buying Guides', cat: 'Hub', url: '/hub/', kw: 'gaming monitor hub guides' },
                { title: 'Best Gaming Resolution Guide', cat: 'Hub', url: '/hub/best-gaming-resolution', kw: 'gaming resolution 1080p 1440p 4k' },
                { title: '1080p vs 1440p Gaming', cat: 'Hub', url: '/hub/1080p-vs-1440p-gaming', kw: '1080p 1440p fps gpu' },
                { title: '1440p vs 4K Gaming', cat: 'Hub', url: '/hub/1440p-vs-4k-gaming', kw: '1440p 4k ppi sharpness' },
                { title: '144Hz vs 240Hz Refresh Rate', cat: 'Hub', url: '/hub/144hz-vs-240hz-gaming', kw: '144hz 240hz esports motion' },
                { title: 'HDR Gaming Monitor Guide', cat: 'Hub', url: '/hub/hdr-gaming-monitor-guide', kw: 'hdr1000 true black oled dimming' }
            );
        }

        const backdrop = document.createElement('div');
        backdrop.id = 'optical-cmd-palette';
        backdrop.className = 'olab-cmd-backdrop';
        backdrop.hidden = true;
        backdrop.setAttribute('role', 'dialog');
        backdrop.setAttribute('aria-modal', 'true');
        backdrop.setAttribute('aria-label', tCmd.ariaLabel);
        backdrop.innerHTML = `
            <div class="olab-cmd-dialog">
                <div class="olab-cmd-head">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                    <input type="search" class="olab-cmd-input" id="olab-cmd-input" placeholder="${tCmd.placeholder}" aria-label="${tCmd.searchAria}" autocomplete="off">
                    <button type="button" class="olab-cmd-close" id="olab-cmd-close">ESC</button>
                </div>
                <ul class="olab-cmd-list" id="olab-cmd-list" role="listbox"></ul>
                <div class="olab-cmd-empty" id="olab-cmd-empty" hidden>${tCmd.empty}</div>
                <div class="olab-cmd-foot">
                    <span>${tCmd.footHint}</span>
                    <span>Ctrl+K / /</span>
                </div>
            </div>
        `;
        document.body.appendChild(backdrop);

        const input = document.getElementById('olab-cmd-input');
        const list = document.getElementById('olab-cmd-list');
        const empty = document.getElementById('olab-cmd-empty');
        const closeBtn = document.getElementById('olab-cmd-close');
        let filtered = items.slice();
        let activeIndex = 0;

        const render = () => {
            const q = (input.value || '').trim().toLowerCase();
            filtered = q
                ? items.filter(it => `${it.title} ${it.cat} ${it.kw}`.toLowerCase().includes(q))
                : items.slice();
            if (activeIndex >= filtered.length) activeIndex = 0;

            list.innerHTML = '';
            empty.hidden = filtered.length > 0;
            filtered.slice(0, 12).forEach((item, idx) => {
                const li = document.createElement('li');
                const a = document.createElement('a');
                a.href = item.url;
                a.className = `olab-cmd-item${idx === activeIndex ? ' is-selected' : ''}`;
                a.setAttribute('role', 'option');
                a.setAttribute('aria-selected', idx === activeIndex ? 'true' : 'false');
                a.innerHTML = `<span class="olab-cmd-item-title">${item.title}</span><span class="olab-cmd-item-cat">${item.cat}</span>`;
                a.addEventListener('mouseenter', () => {
                    activeIndex = idx;
                    list.querySelectorAll('.olab-cmd-item').forEach((el, i) => el.classList.toggle('is-selected', i === activeIndex));
                });
                li.appendChild(a);
                list.appendChild(li);
            });
        };

        const open = () => {
            backdrop.hidden = false;
            input.value = '';
            activeIndex = 0;
            render();
            requestAnimationFrame(() => input.focus());
        };

        const close = () => {
            backdrop.hidden = true;
        };

        document.querySelectorAll('#olab-cmd-trigger, [data-open-cmd-palette]').forEach(btn => {
            btn.addEventListener('click', e => {
                e.preventDefault();
                open();
            });
        });

        closeBtn.addEventListener('click', close);
        backdrop.addEventListener('click', e => {
            if (e.target === backdrop) close();
        });
        input.addEventListener('input', () => {
            activeIndex = 0;
            render();
        });

        input.addEventListener('keydown', e => {
            const visibleCount = Math.min(filtered.length, 12);
            if (e.key === 'ArrowDown') {
                e.preventDefault();
                if (visibleCount > 0) {
                    activeIndex = (activeIndex + 1) % visibleCount;
                    render();
                }
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                if (visibleCount > 0) {
                    activeIndex = (activeIndex - 1 + visibleCount) % visibleCount;
                    render();
                }
            } else if (e.key === 'Enter') {
                const target = filtered[activeIndex];
                if (target) {
                    e.preventDefault();
                    window.location.href = target.url;
                }
            } else if (e.key === 'Escape') {
                e.preventDefault();
                close();
            }
        });

        document.addEventListener('keydown', e => {
            const tag = (e.target && e.target.tagName) ? e.target.tagName.toUpperCase() : '';
            const isEditable = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target && e.target.isContentEditable);

            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                if (backdrop.hidden) open();
                else close();
                return;
            }
            if (e.key === '/' && !isEditable && !e.ctrlKey && !e.metaKey && !e.altKey) {
                e.preventDefault();
                open();
                return;
            }
            if (e.key === 'Escape' && !backdrop.hidden) {
                close();
            }
        });
    }

    // ========================================
    // Universal Filterable & Searchable FAQ Hubs
    // ========================================
    function initOlabFaqHubs() {
        const hubs = document.querySelectorAll('[data-olab-faq]');
        hubs.forEach(hub => {
            if (hub.dataset.olabFaqBound === '1') return;
            hub.dataset.olabFaqBound = '1';
            const chips = Array.from(hub.querySelectorAll('[data-faq-chip]'));
            const search = hub.querySelector('[data-faq-search]');
            const items = Array.from(hub.querySelectorAll('.olab-faq-item'));
            const countEl = hub.querySelector('[data-faq-count]');
            const emptyEl = hub.querySelector('[data-faq-empty]');
            let activeCat = 'all';

            const applyFilter = () => {
                const q = search ? search.value.trim().toLowerCase() : '';
                let shown = 0;
                items.forEach(item => {
                    const cat = (item.getAttribute('data-faq-cat') || '').toLowerCase();
                    const catMatch = activeCat === 'all' || cat === activeCat;
                    const textMatch = !q || item.textContent.toLowerCase().includes(q);
                    const visible = catMatch && textMatch;
                    item.hidden = !visible;
                    if (visible) shown += 1;
                });
                if (countEl) {
                    const faqLang = (document.documentElement.lang || 'en').slice(0, 2).toLowerCase();
                    const topicLabels = {
                        en: shown === 1 ? 'topic' : 'topics',
                        zh: '个主题',
                        de: shown === 1 ? 'Thema' : 'Themen',
                        es: shown === 1 ? 'tema' : 'temas',
                        pt: shown === 1 ? 'tópico' : 'tópicos',
                        fr: shown === 1 ? 'sujet' : 'sujets',
                        ja: '問'
                    };
                    countEl.textContent = faqLang === 'ja'
                        ? `${shown}${topicLabels.ja}`
                        : `${shown} ${topicLabels[faqLang] || topicLabels.en}`;
                }
                if (emptyEl) {
                    emptyEl.hidden = shown > 0;
                }
            };

            chips.forEach(chip => {
                chip.addEventListener('click', () => {
                    activeCat = (chip.getAttribute('data-faq-chip') || 'all').toLowerCase();
                    chips.forEach(c => c.classList.toggle('is-active', c === chip));
                    applyFilter();
                });
            });

            if (search) {
                search.addEventListener('input', applyFilter);
            }

            applyFilter();
        });
    }

    // ========================================
    // Initialize All Functions
    // ========================================
    function init() {
        // Wait for DOM to be ready
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', init);
            return;
        }
        
        // Initialize all features
        initMobileMenu();
        initMobileDropdowns();
        initKeyboardNav();
        initHoverIntent();
        initScrollBehavior();
        initActiveLinks();
        initHeaderLiveReadout();
        initOpticalCmdPalette();
        initOlabFaqHubs();
        initAnalytics();
        
        console.log('✅ Mega Menu initialized');
    }
    
    // Start initialization
    init();
    
})();
