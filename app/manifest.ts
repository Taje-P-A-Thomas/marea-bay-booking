import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Marea Bay',
    short_name: 'Marea Bay',
    description: 'Book rooms and tours at Marea Bay, a concept beach hotel.',
    start_url: '/en',
    display: 'standalone',
    background_color: '#0b3b3c',
    theme_color: '#0b3b3c',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}
