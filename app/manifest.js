export default function manifest() {
  return {
    name: 'Seletto Seguros', short_name: 'Seletto', start_url: '/', display: 'standalone',
    background_color: '#1b22a7', theme_color: '#1b22a7', lang: 'pt-BR',
    icons: [
      { src: '/icone-192.png?v=2', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icone-512.png?v=2', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icone-512.png?v=2', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
