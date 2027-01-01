import {readFileSync} from 'node:fs';
import path from 'node:path';
import {themes as prismThemes} from 'prism-react-renderer';
import type {Config, PluginConfig} from '@docusaurus/types';
import type {UserThemeConfig as ThemeConfig} from '@docusaurus/theme-common';
import type {} from '@docusaurus/theme-classic';

/** The Production project, shared with the marketing site (shiftcontrol.io), journey and the app
 * (app.shiftcontrol.io). One key across those hostnames means the `.shiftcontrol.io` cookie
 * carries one distinct_id from the first marketing page to signup. Marketing and app traffic
 * are separated by `$host`. The demo deliberately stays on the separate Marketing project, so
 * mock identities never reach Production. Docs previously had its own project
 * (`phc_gx4Hhx...`), kept read-only for the history that cannot be migrated. */
const POSTHOG_KEY = "phc_yQZZBywymfBd8QpwnsG7vxkIKKb6akeQXN3a2ymyqCO";
const POSTHOG_HOST = "https://velocity.shiftcontrol.io";

/** A dev server shares the production project, so an `npm start` pageview is indistinguishable
 * from a real visit. This is what posthog-docusaurus gave us as `enableInDevelopment: false`. */
const POSTHOG_ENABLED = process.env.NODE_ENV === "production";

/** Every ShiftControl hostname is a separate Captain Compliance site with its own banner and
 * transparency report, so this access token belongs to docs.shiftcontrol.io alone and must not
 * be reused on the other domains. Gated on production alongside PostHog: the banner has
 * nothing to gate when PostHog is absent, and a dev server would otherwise file its clicks
 * as real consent decisions against the live docs site's records. The banner draws only on
 * docs.shiftcontrol.io anyway — measured 2026-09-09 on both localhost and a pages.dev
 * preview, where it fetches its configuration and renders nothing. */
const CONSENT_BANNER_SRC =
    "https://api-prod.cptn.co/banner/script?accessToken=06237770-9831-4cf1-ae21-e8e10d172915";

/** Mirrors the site's light/dark mode onto the banner's `cc-light` hook. Inlined for the
 * same reason as the snippet below — it has to be watching before the banner can paint —
 * and gated alongside the banner it serves, since nothing else reads the class. */
const CONSENT_COLOR_MODE_SNIPPET = readFileSync(
    path.join(__dirname, 'src/analytics/consentColorMode.js'),
    'utf8',
);

/** PostHog is inlined from a real .js file rather than written here as a template literal: it
 * needs `before_send` and a Captain Compliance consent bridge, both of which are functions, and
 * its referrer regex uses backslashes a template literal would consume. The replacement is a
 * function so a `$` in the key or host cannot be read as a replacement pattern. */
const POSTHOG_SNIPPET = readFileSync(
    path.join(__dirname, 'src/analytics/posthog.js'),
    'utf8',
)
    .replaceAll('__POSTHOG_KEY__', () => POSTHOG_KEY)
    .replaceAll('__POSTHOG_HOST__', () => POSTHOG_HOST);

const config: Config = {
    title: 'ShiftControl Documentation',
    tagline: 'Manage identities, groups, and SaaS applications from one platform.',
    favicon: 'img/favicon.png',

    url: 'https://docs.shiftcontrol.io',
    baseUrl: '/',
    future: {
        faster: {
            swcHtmlMinimizer: true,
        },
    },

    // Cloudflare Pages forces trailing slashes via 308 redirect.
    // This ensures Docusaurus-generated links match the final URL,
    // eliminating redirect chains and fixing canonical URL consistency.
    trailingSlash: true,

    onBrokenLinks: 'throw',
    onBrokenAnchors: 'warn',
    markdown: {
        hooks: {
            onBrokenMarkdownLinks: 'warn',
        }
    },

    i18n: {
        defaultLocale: 'en',
        locales: ['en'],
    },

    headTags: [
        ...(POSTHOG_ENABLED
            ? [
                  {
                      tagName: 'link',
                      attributes: { rel: 'preconnect', href: POSTHOG_HOST },
                  },
                  // Colour-mode bridge. Ahead of the banner script so the observers are
                  // installed before it can render, and ahead of Docusaurus's own theme
                  // script, which is a preBodyTag — the first `data-theme` value therefore
                  // reaches this snippet as a mutation rather than an initial read.
                  {
                      tagName: 'script',
                      attributes: {},
                      innerHTML: CONSENT_COLOR_MODE_SNIPPET,
                  },
                  // Consent authority. `async` because Docusaurus emits headTags ahead of the
                  // stylesheets and only defers its own bundles, so without it a slow
                  // api-prod.cptn.co blocks the parser and white-screens every page. Nothing
                  // needs it to win a race: PostHog holds its own storage and events until
                  // the bridge reports a decision, whenever the banner arrives.
                  {
                      tagName: 'script',
                      attributes: { src: CONSENT_BANNER_SRC, async: true },
                  },
                  {
                      tagName: 'script',
                      attributes: {},
                      innerHTML: POSTHOG_SNIPPET,
                  },
              ]
            : []),
        {
            tagName: 'script',
            attributes: {
                type: 'application/ld+json',
            },
            innerHTML: JSON.stringify({
                '@context': 'https://schema.org/',
                '@type': 'Organization',
                name: 'ShiftControl',
                url: 'https://shiftcontrol.io/',
                logo: 'https://docs.shiftcontrol.io/img/logo/light.svg',
                sameAs: [
                    'https://www.linkedin.com/company/shift-control-io',
                    'https://github.com/shiftcontrol-io',
                ],
            }),
        },
        {
            tagName: 'script',
            attributes: {
                type: 'application/ld+json',
            },
            innerHTML: JSON.stringify({
                '@context': 'https://schema.org/',
                '@type': 'WebSite',
                name: 'ShiftControl Documentation',
                url: 'https://docs.shiftcontrol.io/',
            }),
        },
    ],

    themes: [
        [
            '@docusaurus/theme-classic',
            {
                customCss: './src/css/custom.css',
            },
        ],
        [
            require.resolve('docusaurus-lunr-search'),
            {
                indexBaseUrl: true,
                maxHits: 5,
            },
        ],
    ],

    themeConfig: {
        colorMode: {
            defaultMode: 'dark',
            disableSwitch: false,
            respectPrefersColorScheme: true,
        },
        image: 'img/shiftcontrol_social.png',
        metadata: [
            {name: 'keywords', content: 'ShiftControl, identity management, SaaS management, JumpCloud, Google Workspace, user provisioning, group management, IT administration'},
            {name: 'twitter:card', content: 'summary_large_image'},
            {property: 'og:type', content: 'website'},
            {property: 'og:site_name', content: 'ShiftControl Documentation'},
        ],
        navbar: {
            title: 'Documentation',
            logo: {
                alt: 'ShiftControl',
                src: '/img/logo/light.svg',
                srcDark: '/img/logo/dark.svg',
            },
            items: [
                {
                    type: 'docSidebar',
                    sidebarId: 'mainSideBar',
                    position: 'left',
                    label: 'Quickstart',
                },
                {
                    type: 'docSidebar',
                    sidebarId: 'employeeGuideSideBar',
                    position: 'left',
                    label: 'Employee Guide',
                },
                {
                    type: 'docSidebar',
                    sidebarId: 'appGuidesSideBar',
                    position: 'left',
                    label: 'App Guides',
                },
                {
                    type: 'search',
                    position: 'right',
                },
            ],
        },
        footer: {
            links: [
                {
                    html: '<a href="https://www.linkedin.com/company/shift-control-io" target="_blank" rel="noopener noreferrer">\n' +
                        '        <svg\n' +
                        '            xmlns="http://www.w3.org/2000/svg"\n' +
                        '            width="1.5em"\n' +
                        '            height="1.5em"\n' +
                        '            viewBox="0 0 24 24"\n' +
                        '        >\n' +
                        '            <path fill="currentColor" d="M20.47 2H3.53a1.45 1.45 0 0 0-1.47 1.43v17.14A1.45 1.45 0 0 0 3.53 22h16.94a1.45 1.45 0 0 0 1.47-1.43V3.43A1.45 1.45 0 0 0 20.47 2M8.09 18.74h-3v-9h3ZM6.59 8.48a1.56 1.56 0 1 1 0-3.12a1.57 1.57 0 1 1 0 3.12m12.32 10.26h-3v-4.83c0-1.21-.43-2-1.52-2A1.65 1.65 0 0 0 12.85 13a2 2 0 0 0-.1.73v5h-3v-9h3V11a3 3 0 0 1 2.71-1.5c2 0 3.45 1.29 3.45 4.06Z" />\n' +
                        '        </svg>\n' +
                        '    </a>',
                },
                {
                    html: '<a href="https://github.com/shiftcontrol-io" target="_blank" rel="noopener noreferrer">\n' +
                        '<svg xmlns="http://www.w3.org/2000/svg" width="1.5em" height="1.5em" viewBox="0 0 24 24">\n' +
                        '    <g fill="none">\n' +
                        '        <g clip-path="url(#akarIconsGithubFill0)">\n' +
                        '            <path fill="currentColor" fill-rule="evenodd" d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385c.6.105.825-.255.825-.57c0-.285-.015-1.23-.015-2.235c-3.015.555-3.795-.735-4.035-1.41c-.135-.345-.72-1.41-1.23-1.695c-.42-.225-1.02-.78-.015-.795c.945-.015 1.62.87 1.845 1.23c1.08 1.815 2.805 1.305 3.495.99c.105-.78.42-1.305.765-1.605c-2.67-.3-5.46-1.335-5.46-5.925c0-1.305.465-2.385 1.23-3.225c-.12-.3-.54-1.53.12-3.18c0 0 1.005-.315 3.3 1.23c.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23c.66 1.65.24 2.88.12 3.18c.765.84 1.23 1.905 1.23 3.225c0 4.605-2.805 5.625-5.475 5.925c.435.375.81 1.095.81 2.22c0 1.605-.015 2.895-.015 3.3c0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12" clip-rule="evenodd" />\n' +
                        '        </g>\n' +
                        '        <defs>\n' +
                        '            <clipPath id="akarIconsGithubFill0">\n' +
                        '                <path fill="#fff" d="M0 0h24v24H0z" />\n' +
                        '            </clipPath>\n' +
                        '        </defs>\n' +
                        '    </g>\n' +
                        '</svg>' +
                        '</a>',
                },
            ],
            copyright: `Copyright © ${new Date().getFullYear()} Shift Control Pte. Ltd.`,
        },
        prism: {
            theme: prismThemes.github,
            darkTheme: prismThemes.dracula,
        },
        zoom: {
            selector: '.markdown img',
            background: {
                light: 'rgb(255, 255, 255)',
                dark: 'rgb(50, 50, 50)'
            },
            config: {}
        }
    } satisfies ThemeConfig & {zoom: Record<string, unknown>},
    clientModules: [
        require.resolve('./src/clientModules/posthogPageview.ts'),
        require.resolve('./src/clientModules/zoomReattach.ts'),
    ],
    plugins: [
        [
            '@docusaurus/plugin-content-docs',
            {
                routeBasePath: '/',
                sidebarPath: './sidebars.ts',
                editUrl: 'https://github.com/ShiftControl-io/documentation/edit/main',
            },
        ],
        '@docusaurus/plugin-content-pages',
        ...(process.env.NODE_ENV === 'production'
            ? [[
                  '@docusaurus/plugin-sitemap',
                  {
                      lastmod: 'date',
                      changefreq: 'weekly',
                      priority: 0.5,
                      filename: 'sitemap.xml',
                  },
              ] satisfies PluginConfig]
            : ['@docusaurus/plugin-debug']),
        'docusaurus-plugin-image-zoom',
        [
            '@docusaurus/plugin-client-redirects',
            {
                // Preserve legacy /onboarding/* URLs after the May 2026 restructure that
                // promoted Self-Service onboarding into Get Started and moved the
                // JumpCloud guided-setup pages under Using ShiftControl → JumpCloud.
                redirects: [
                    {
                        from: '/using-shiftcontrol/task-management',
                        to: '/using-shiftcontrol/Apps/App-discovery',
                    },
                    {
                        from: '/using-shiftcontrol/Integrations/guides/DreamTeam',
                        to: '/using-shiftcontrol/Integrations/guides/Shapes',
                    },
                    {
                        from: '/onboarding/Self-service-onboarding',
                        to: '/getting-started/Onboarding',
                    },
                    {
                        // Short-lived URL from the first restructure (2026-05-15); kept
                        // for any inbound links that happened to capture the interim path.
                        from: '/getting-started/Self-service-onboarding',
                        to: '/getting-started/Onboarding',
                    },
                    {
                        from: '/onboarding/Onboarding-intro',
                        to: '/using-shiftcontrol/JumpCloud/Guided-setup/Onboarding-intro',
                    },
                    {
                        from: '/onboarding/Before-onboarding',
                        to: '/using-shiftcontrol/JumpCloud/Guided-setup/Before-onboarding',
                    },
                    {
                        from: '/onboarding/During-onboarding',
                        to: '/using-shiftcontrol/JumpCloud/Guided-setup/During-onboarding',
                    },
                    {
                        from: '/onboarding/After-onboarding',
                        to: '/using-shiftcontrol/JumpCloud/Guided-setup/After-onboarding',
                    },
                    {
                        // The old generated-index category page
                        from: '/onboarding',
                        to: '/getting-started/Onboarding',
                    },
                    {
                        // Renamed 2026-05-15: 'OAuth flow' was too jargon-heavy as a
                        // page title; the page is now 'Google Workspace App Authorization'.
                        from: '/using-shiftcontrol/Integrations/guides/Google-Workspace-OAuth-flow',
                        to: '/using-shiftcontrol/Integrations/guides/Google-Workspace-App-Authorization',
                    },
                    {
                        // Removed 2026-05-15: the MCP tools reference page was created in
                        // this same PR but pulled before merge — the v1 tool surface is
                        // moving too fast to maintain a reference page right now. We'll
                        // rebuild it once the surface stabilizes.
                        from: '/ai-assistants/MCP-tools-reference',
                        to: '/ai-assistants/Introduction',
                    },
                ],
            },
        ],
    ],
};

export default config;
