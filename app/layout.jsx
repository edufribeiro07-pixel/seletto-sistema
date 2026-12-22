import './globals.css';
import { Anton, Figtree } from 'next/font/google';
import Tema from '@/components/Tema';
const titulo = Anton({ weight: '400', subsets: ['latin'], variable: '--f-titulo' });
const corpo = Figtree({ subsets: ['latin'], variable: '--f-corpo' });
export const metadata = { title: 'Seletto · Cotações', description: 'Sistema de cotações da Seletto Seguros', robots: { index: false, follow: false }, appleWebApp: { capable: true, title: 'Seletto', statusBarStyle: 'default' }, icons: { icon: [{ url: '/icone-192.png?v=2', sizes: '192x192', type: 'image/png' }, { url: '/icon.svg', type: 'image/svg+xml' }], apple: [{ url: '/apple-touch-icon.png?v=2', sizes: '180x180' }] } };
export const viewport = { themeColor: '#1b22a7' };
export default function Layout({ children }) {
  return <html lang="pt-BR" data-theme="light" data-astryx-theme="seletto" className={`${titulo.variable} ${corpo.variable}`}><body><Tema>{children}</Tema></body></html>;
}
