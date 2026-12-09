import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Рабочая среда — Кукар Ярослав · Product Builder',
  description:
    'Четыре продукта в работе вместо списка навыков: SDK с 194 тестами и гейтом сборки, разбор чужого харнесса для ИИ, Java-учёт, ночная смена. Каждый факт проверяется по коду.',
  authors: [{ name: 'Кукар Ярослав' }],
  openGraph: {
    title: 'Рабочая среда — Кукар Ярослав · Product Builder',
    description: 'Четыре продукта в работе. Реальные диффы, реальные гейты, честные пробелы.',
    type: 'website',
    locale: 'ru_RU',
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: '#0b0d10',
  width: 'device-width',
  initialScale: 1,
};

/**
 * Font paths have to carry the base path: a project Pages site lives under
 * /<repo>/, so `/fonts/x.woff2` from CSS points at the domain root and 404s.
 * Declared here rather than in globals.css because only here can the path be
 * built from the environment. Two subsets per family (cyrillic, latin) and
 * `unicode-range` so a browser downloads the one it renders.
 */
const BASE = process.env.NEXT_PUBLIC_BASE_PATH || '';

const fonts = `
@font-face{font-family:'Onest';src:url('${BASE}/fonts/onest-cyrillic.woff2') format('woff2');unicode-range:U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116;font-weight:100 900;font-display:swap}
@font-face{font-family:'Onest';src:url('${BASE}/fonts/onest-latin.woff2') format('woff2');unicode-range:U+0000-00FF,U+2000-206F,U+2190-21BB;font-weight:100 900;font-display:swap}
@font-face{font-family:'JetBrains Mono';src:url('${BASE}/fonts/jbmono-cyrillic.woff2') format('woff2');unicode-range:U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116;font-weight:100 800;font-display:swap}
@font-face{font-family:'JetBrains Mono';src:url('${BASE}/fonts/jbmono-latin.woff2') format('woff2');unicode-range:U+0000-00FF,U+2000-206F;font-weight:100 800;font-display:swap}
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <head>
        <style dangerouslySetInnerHTML={{ __html: fonts }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
