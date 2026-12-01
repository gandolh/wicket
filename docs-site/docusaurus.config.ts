import type { Config } from '@docusaurus/types'
import type * as Preset from '@docusaurus/preset-classic'


const baseUrl = process.env.DOCS_BASE ?? '/wicket/docs/'

const config: Config = {
  title: 'Wicket',
  tagline: 'One queue for every LLM call, one call at a time.',
  url: 'https://example.org',
  baseUrl,
  trailingSlash: true,
  future: { v4: true },
  onBrokenLinks: 'throw',
  onBrokenAnchors: 'warn',
  markdown: {
    // The synced .md pages parse as CommonMark, the landing .mdx as MDX. MDX for
    // everything breaks on prose: a bare `<` or `{` is JSX.
    format: 'detect',
    hooks: { onBrokenMarkdownLinks: 'throw' },
  },
  i18n: { defaultLocale: 'en', locales: ['en'] },
  presets: [
    [
      'classic',
      {
        docs: {
          routeBasePath: '/',
          sidebarPath: './sidebars.ts',
        },
        blog: false,
        theme: { customCss: './src/css/custom.css' },
      } satisfies Preset.Options,
    ],
  ],
  themes: [
    [
      '@easyops-cn/docusaurus-search-local',
      { hashed: true, docsRouteBasePath: '/', indexBlog: false, indexPages: false },
    ],
  ],
  themeConfig: {
    colorMode: { defaultMode: 'light', disableSwitch: true, respectPrefersColorScheme: false },
    navbar: {
      title: 'Wicket',
      items: [{ href: 'pathname:///reference/', label: 'API reference', position: 'right' }],
    },
  } satisfies Preset.ThemeConfig,
}

export default config
