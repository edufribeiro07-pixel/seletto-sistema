import './globals.css';
import { Anton, Quicksand } from 'next/font/google';
const titulo = Anton({ weight: '400', subsets: ['latin'], variable: '--f-titulo' });
const corpo = Quicksand({ weight: ['500', '700'], subsets: ['latin'], variable: '--f-corpo' });
export const metadata = { title: 'Seletto · Cotações', description: 'Sistema de cotações da Seletto Seguros', robots: { index: false, follow: false }, appleWebApp: { capable: true, title: 'Seletto', statusBarStyle: 'default' }, icons: { icon: [{ url: '/icone-192.png?v=2', sizes: '192x192', type: 'image/png' }, { url: '/icon.svg', type: 'image/svg+xml' }], apple: [{ url: '/apple-touch-icon.png?v=2', sizes: '180x180' }] } };
export const viewport = { themeColor: '#1b22a7' };
export default function Layout({ children }) {
  return <html lang="pt-BR" className={`${titulo.variable} ${corpo.variable}`}><body>{children}</body></html>;
}
