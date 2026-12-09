import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Рабочая среда — Кукар Ярослав · Product Builder',
  description:
    'Четыре продукта в работе вместо списка навыков: SDK с 194 тестами и гейтом сборки, разбор чужого харнесса для ИИ, Java-учёт, ночная смена. Каждый факт проверяется по коду.',
  authors: [{ name: 'Кукар Ярослав' }],
  openGraph: {
    title: 'Рабочая среда — Кукар Ярослав · Product Builder',
    description:
      'Четыре продукта в работе. Реальные диффы, реальные гейты, честные пробелы.',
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

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}
