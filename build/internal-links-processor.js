const fs = require('fs');
const path = require('path');

/**
 * 内链处理器 - 在构建时处理内链配置和验证
 */
class InternalLinksProcessor {
    constructor() {
        this.rootPath = path.join(__dirname, '..');
        this.configPath = path.join(this.rootPath, 'data', 'internal-links-config.json');
        this.config = null;
        this.translationsCache = new Map();
        this.loadConfig();
    }

    getTranslationsForLanguage(language) {
        const lang = language || 'en';
        if (this.translationsCache.has(lang)) {
            return this.translationsCache.get(lang);
        }
        const filePath = path.join(this.rootPath, 'locales', lang, 'translation.json');
        let parsed = null;
        try {
            if (fs.existsSync(filePath)) {
                parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
            }
        } catch (error) {
            parsed = null;
        }
        this.translationsCache.set(lang, parsed);
        return parsed;
    }

    escapeHtml(value) {
        return String(value == null ? '' : value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    getCategorySvg(category) {
        const icons = {
            detection: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"></rect><path d="M8 21h8"></path><path d="M12 17v4"></path><circle cx="12" cy="10" r="2.5"></circle></svg>',
            calculator: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="2" width="16" height="20" rx="2"></rect><line x1="8" y1="6" x2="16" y2="6"></line><line x1="8" y1="10" x2="16" y2="10"></line><line x1="8" y1="14" x2="12" y2="14"></line><line x1="8" y1="18" x2="12" y2="18"></line></svg>',
            'device-info': '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="2" width="14" height="20" rx="2"></rect><line x1="12" y1="18" x2="12.01" y2="18"></line></svg>',
            tools: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"></rect><line x1="8" y1="21" x2="16" y2="21"></line><line x1="12" y1="17" x2="12" y2="21"></line></svg>',
            reference: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg>',
            guide: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"></polygon></svg>',
            content: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line></svg>'
        };
        return icons[category] || icons.tools;
    }

    getCategoryBadgeKey(category) {
        const badgeKeys = {
            main: 'link_badge_detection',
            detection: 'link_badge_detection',
            calculator: 'link_badge_calculator',
            reference: 'link_badge_reference',
            'device-info': 'link_badge_reference',
            tools: 'link_badge_tools',
            guide: 'link_badge_guide',
            content: 'link_badge_guide'
        };
        return badgeKeys[category] || 'link_badge_tools';
    }

    normalizePageContext(rawPageId) {
        let id = String(rawPageId || '').trim().replace(/-(en|zh|de|es|pt|fr|ja)$/, '');
        if (!id || id === 'index' || id === 'index-root') {
            return { selfId: 'home', clusterKey: 'home', clusterTargets: null };
        }
        if (id === 'blog-index' || /^blog-(index|page|category|tag)/.test(id)) {
            return { selfId: 'blog', clusterKey: 'blog', clusterTargets: null };
        }
        if (id.startsWith('hub-')) {
            let clusterTargets;
            if (/1080p|1440p|4k|gaming-resolution/.test(id)) {
                clusterTargets = ['standard-resolutions', 'ppi-calculator', 'compare', 'home', 'lcd-screen-tester', 'hub-best-monitor-size-fps', 'gaming-monitor-guides-index'];
            } else if (/144hz|240hz|ips|hdr|g-sync|freesync/.test(id)) {
                clusterTargets = ['refresh-rate-test', 'lcd-screen-tester', 'resolution-test', 'compare', 'standard-resolutions', 'ppi-calculator', 'home'];
            } else {
                clusterTargets = ['compare', 'ppi-calculator', 'aspect-ratio-calculator', 'projection-calculator', 'standard-resolutions', 'lcd-screen-tester', 'refresh-rate-test'];
            }
            return { selfId: id, clusterKey: id, clusterTargets };
        }
        if (id.startsWith('blog-post-')) {
            let clusterTargets;
            if (/laptop/.test(id)) {
                clusterTargets = ['laptop-screen-size-checker', 'compare', 'ppi-calculator', 'standard-resolutions', 'home', 'aspect-ratio-calculator'];
            } else if (/viewport|media-queries|container-queries|responsive|android-17|cheat-sheet/.test(id)) {
                clusterTargets = ['responsive-tester', 'iphone-viewport-sizes', 'android-viewport-sizes', 'ipad-viewport-sizes', 'home', 'standard-resolutions'];
            } else if (/pixel-ratio|check-screen-resolution|measure-monitor/.test(id)) {
                clusterTargets = ['home', 'resolution-test', 'ppi-calculator', 'compare', 'standard-resolutions', 'lcd-screen-tester'];
            } else {
                clusterTargets = ['compare', 'standard-resolutions', 'ppi-calculator', 'lcd-screen-tester', 'hub-1440p-vs-4k-gaming', 'home'];
            }
            return { selfId: id, clusterKey: id, clusterTargets };
        }
        return { selfId: id, clusterKey: id, clusterTargets: null };
    }

    hasUrlForLanguage(page, language) {
        if (!page || !page.urls) return false;
        const lang = language || 'en';
        if (Array.isArray(page.enabledLanguages) && !page.enabledLanguages.includes(lang)) {
            return false;
        }
        return typeof page.urls[lang] === 'string';
    }

    buildCleanHref(rawUrl, language) {
        let cleaned = String(rawUrl || '').replace(/^\/+/, '').replace(/\.html$/, '');
        if (cleaned === 'index') cleaned = '';
        if (language === 'en' || !language) {
            return cleaned ? `/${cleaned}` : '/';
        }
        return cleaned ? `/${language}/${cleaned}` : `/${language}/`;
    }

    renderStaticLinksHtml(pageId, language) {
        if (!this.config || !this.config.pages) return '';
        const settings = this.config.displaySettings || {};
        const maxItems = settings.maxItems || 6;
        const excludeCurrent = settings.excludeCurrent !== false;
        const prioritizeCategory = settings.prioritizeCategory !== false;
        const ctx = this.normalizePageContext(pageId);
        const currentPage = this.config.pages[ctx.selfId];
        const currentCategory = currentPage ? currentPage.category : null;
        const categories = this.config.categories || {};
        const recommendations = this.config.recommendations || {};
        const translations = this.getTranslationsForLanguage(language) || this.getTranslationsForLanguage('en') || {};
        const fallbackTranslations = this.getTranslationsForLanguage('en') || {};

        const preferredIds = ctx.clusterTargets || recommendations[ctx.clusterKey] || [];
        const selected = [];
        const seen = new Set();

        for (const targetId of preferredIds) {
            if (selected.length >= maxItems) break;
            if (!targetId || seen.has(targetId)) continue;
            if (excludeCurrent && targetId === ctx.selfId) continue;
            const targetPage = this.config.pages[targetId];
            if (!this.hasUrlForLanguage(targetPage, language)) continue;
            seen.add(targetId);
            selected.push(targetPage);
        }

        if (selected.length < maxItems) {
            const fallbackCandidates = Object.values(this.config.pages).filter(page => {
                if (!page || !page.id || seen.has(page.id)) return false;
                if (excludeCurrent && page.id === ctx.selfId) return false;
                return this.hasUrlForLanguage(page, language);
            });

            fallbackCandidates.sort((a, b) => {
                if (prioritizeCategory && currentCategory) {
                    const aSame = a.category === currentCategory ? 0 : 1;
                    const bSame = b.category === currentCategory ? 0 : 1;
                    if (aSame !== bSame) return aSame - bSame;
                }
                const catA = (categories[a.category] && categories[a.category].priority) || 99;
                const catB = (categories[b.category] && categories[b.category].priority) || 99;
                if (catA !== catB) return catA - catB;
                return (a.priority || 99) - (b.priority || 99);
            });

            for (const page of fallbackCandidates) {
                if (selected.length >= maxItems) break;
                seen.add(page.id);
                selected.push(page);
            }
        }

        return selected.slice(0, maxItems).map(page => {
            const rawUrl = (page.urls && (typeof page.urls[language] === 'string' ? page.urls[language] : page.urls.en)) || '';
            const href = this.buildCleanHref(rawUrl, language);
            const title = this.getNestedTranslation(translations, page.titleKey)
                || this.getNestedTranslation(fallbackTranslations, page.titleKey)
                || page.id;
            const description = this.getNestedTranslation(translations, page.descriptionKey)
                || this.getNestedTranslation(fallbackTranslations, page.descriptionKey)
                || '';
            const badgeKey = this.getCategoryBadgeKey(page.category);
            const badgeLabel = this.getNestedTranslation(translations, badgeKey)
                || this.getNestedTranslation(fallbackTranslations, badgeKey)
                || page.category;
            return `<a href="${this.escapeHtml(href)}" class="internal-link-card tool-mini-card" data-category="${this.escapeHtml(page.category || '')}" data-page-id="${this.escapeHtml(page.id)}"><span class="link-icon" aria-hidden="true">${this.getCategorySvg(page.category)}</span><div class="link-content"><div class="link-header-row"><span class="link-title" data-i18n="${this.escapeHtml(page.titleKey || '')}">${this.escapeHtml(title)}</span><span class="link-role-badge" data-i18n="${this.escapeHtml(badgeKey)}">${this.escapeHtml(badgeLabel)}</span></div><span class="link-description" data-i18n="${this.escapeHtml(page.descriptionKey || '')}">${this.escapeHtml(description)}</span></div><span class="link-arrow" aria-hidden="true">→</span></a>`;
        }).join('\n');
    }

    /**
     * 加载内链配置
     */
    loadConfig() {
        try {
            if (fs.existsSync(this.configPath)) {
                const configContent = fs.readFileSync(this.configPath, 'utf8');
                this.config = JSON.parse(configContent);
                console.log(' Internal links config loaded');
            } else {
                console.warn('  Internal links config not found:', this.configPath);
                this.config = null;
            }
        } catch (error) {
            console.error(' Error loading internal links config:', error.message);
            this.config = null;
        }
    }

    /**
     * 验证内链配置
     */
    validateConfig() {
        if (!this.config) {
            return { valid: false, errors: ['Config not loaded'] };
        }

        const errors = [];
        const warnings = [];

        // 验证基本结构
        if (!this.config.pages || typeof this.config.pages !== 'object') {
            errors.push('Missing or invalid pages configuration');
        }

        if (!this.config.categories || typeof this.config.categories !== 'object') {
            errors.push('Missing or invalid categories configuration');
        }

        // 验证页面配置
        if (this.config.pages) {
            Object.entries(this.config.pages).forEach(([pageId, pageConfig]) => {
                // 验证必需字段
                if (!pageConfig.id) {
                    errors.push(`Page ${pageId}: missing id field`);
                }

                if (!pageConfig.category) {
                    errors.push(`Page ${pageId}: missing category field`);
                }

                if (!pageConfig.urls || typeof pageConfig.urls !== 'object') {
                    errors.push(`Page ${pageId}: missing or invalid urls field`);
                } else {
                    // 验证URL配置
                    const requiredLanguages = Array.isArray(pageConfig.enabledLanguages)
                        ? pageConfig.enabledLanguages
                        : ['en', 'zh'];
                    requiredLanguages.forEach(lang => {
                        if (typeof pageConfig.urls[lang] !== 'string') {
                            warnings.push(`Page ${pageId}: missing URL for language ${lang}`);
                        }
                    });
                }

                if (!pageConfig.titleKey) {
                    warnings.push(`Page ${pageId}: missing titleKey field`);
                }

                if (!pageConfig.descriptionKey) {
                    warnings.push(`Page ${pageId}: missing descriptionKey field`);
                }

                // 验证分类是否存在
                if (pageConfig.category && this.config.categories && !this.config.categories[pageConfig.category]) {
                    warnings.push(`Page ${pageId}: category '${pageConfig.category}' not defined in categories`);
                }
            });
        }

        // 验证分类配置
        if (this.config.categories) {
            Object.entries(this.config.categories).forEach(([categoryId, categoryConfig]) => {
                if (typeof categoryConfig.priority !== 'number') {
                    warnings.push(`Category ${categoryId}: priority should be a number`);
                }

                if (typeof categoryConfig.maxItems !== 'number') {
                    warnings.push(`Category ${categoryId}: maxItems should be a number`);
                }
            });
        }

        return {
            valid: errors.length === 0,
            errors,
            warnings
        };
    }

    /**
     * 验证翻译键是否存在
     */
    validateTranslationKeys(translations) {
        if (!this.config || !this.config.pages) {
            return { valid: true, missingKeys: [] };
        }

        const missingKeys = [];
        const allKeys = new Set();

        // 收集所有使用的翻译键
        Object.values(this.config.pages).forEach(page => {
            if (page.titleKey) allKeys.add(page.titleKey);
            if (page.descriptionKey) allKeys.add(page.descriptionKey);
        });

        // 检查每种语言的翻译
        ['en', 'zh'].forEach(lang => {
            const langTranslations = translations.get(lang);
            if (!langTranslations) {
                missingKeys.push(`Missing translations for language: ${lang}`);
                return;
            }

            allKeys.forEach(key => {
                if (!this.getNestedTranslation(langTranslations, key)) {
                    missingKeys.push(`Missing translation for key '${key}' in language '${lang}'`);
                }
            });
        });

        return {
            valid: missingKeys.length === 0,
            missingKeys
        };
    }

    /**
     * 获取嵌套的翻译值
     */
    getNestedTranslation(translations, key) {
        if (!key || !translations) return null;
        
        const keys = key.split('.');
        let current = translations;
        
        for (const k of keys) {
            if (current && typeof current === 'object' && current.hasOwnProperty(k)) {
                current = current[k];
            } else {
                return null;
            }
        }
        
        return typeof current === 'string' ? current : null;
    }

    /**
     * 处理页面内链注入
     */
    processPageLinks(html, pageId, language = 'zh') {
        if (!this.config) {
            console.warn('  Internal links config not available, skipping link processing');
            return html;
        }

        // 检查页面是否包含内链组件占位符
        const hasInternalLinksComponent = html.includes('{{component:internal-links}}') || 
                                        html.includes('id="internal-links-container"');

        if (!hasInternalLinksComponent) {
            // 如果页面没有内链组件，不需要处理
            return html;
        }

        // 注入内链配置到页面中（用于JavaScript运行时使用）
        const configScript = `
<script>
// 内链配置注入（构建时生成）
window.INTERNAL_LINKS_CONFIG = ${JSON.stringify(this.config)};
window.CURRENT_PAGE_ID = '${pageId}';
window.CURRENT_LANGUAGE = '${language}';
</script>`;

        // SSR static internal links injection into #internal-links-container
        const staticLinksHtml = this.renderStaticLinksHtml(pageId, language);
        if (staticLinksHtml) {
            html = html.replace(
                /<div\s+class="internal-links-grid"\s+id="internal-links-container"[^>]*>[\s\S]*?<\/div>\s*<\/div>\s*<\/section>/,
                `<div class="internal-links-grid" id="internal-links-container" data-ssr-rendered="true">\n${staticLinksHtml}\n        </div>\n    </div>\n</section>`
            );
        }

        // 在</head>标签前插入配置脚本
        if (html.includes('</head>')) {
            html = html.replace('</head>', `${configScript}\n</head>`);
        } else {
            // 如果没有</head>标签，在<body>标签后插入
            html = html.replace('<body>', `<body>\n${configScript}`);
        }

        console.log(` Processed internal links for page: ${pageId} (${language})`);
        return html;
    }

    /**
     * 生成内链统计报告
     */
    generateReport() {
        if (!this.config) {
            return null;
        }

        const report = {
            timestamp: new Date().toISOString(),
            totalPages: Object.keys(this.config.pages).length,
            totalCategories: Object.keys(this.config.categories).length,
            pagesByCategory: {},
            languageSupport: {}
        };

        // 按分类统计页面
        Object.values(this.config.pages).forEach(page => {
            const category = page.category || 'uncategorized';
            if (!report.pagesByCategory[category]) {
                report.pagesByCategory[category] = 0;
            }
            report.pagesByCategory[category]++;
        });

        // 统计语言支持
        const languages = ['en', 'zh'];
        languages.forEach(lang => {
            report.languageSupport[lang] = {
                totalPages: 0,
                missingUrls: []
            };

            Object.entries(this.config.pages).forEach(([pageId, page]) => {
                if (page.urls && typeof page.urls[lang] === 'string') {
                    report.languageSupport[lang].totalPages++;
                } else {
                    report.languageSupport[lang].missingUrls.push(pageId);
                }
            });
        });

        return report;
    }

    /**
     * 运行完整的内链处理流程
     */
    process(translations) {
        console.log('\n Processing internal links...');

        // 验证配置
        const configValidation = this.validateConfig();
        if (!configValidation.valid) {
            console.error(' Internal links config validation failed:');
            configValidation.errors.forEach(error => console.error(`   - ${error}`));
            return { success: false, errors: configValidation.errors };
        }

        if (configValidation.warnings.length > 0) {
            console.warn('  Internal links config warnings:');
            configValidation.warnings.forEach(warning => console.warn(`   - ${warning}`));
        }

        // 验证翻译键
        if (translations) {
            const translationValidation = this.validateTranslationKeys(translations);
            if (!translationValidation.valid) {
                console.warn('  Internal links translation validation warnings:');
                translationValidation.missingKeys.forEach(key => console.warn(`   - ${key}`));
            }
        }

        // 生成报告
        const report = this.generateReport();
        if (report) {
            const reportPath = path.join(this.rootPath, 'build', 'internal-links-report.json');
            fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
            console.log(` Internal links report saved to: ${reportPath}`);
        }

        console.log(' Internal links processing completed');
        return { success: true, report };
    }
}

module.exports = InternalLinksProcessor;
