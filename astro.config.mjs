// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://rondisach.ch',
  // Seiten als /impressum.html usw. ausgeben, damit alte Links weiter funktionieren.
  // CSS direkt in die Seite schreiben statt separat laden: Die Seite erscheint schneller.
  build: { format: 'file', inlineStylesheets: 'always' },
  // Die Ofenmiete gibt es nicht mehr: alte Links auf die Startseite umleiten.
  redirects: { '/ofen-mieten': '/' },
  integrations: [
    sitemap({
      filter: (page) => !page.includes('buchung-storno') && !page.includes('bewerten'),
      // Gleiche Adressen wie in den canonical-Links (/impressionen.html statt /impressionen)
      serialize: (item) => ({ ...item, url: item.url.replace(/^(https:\/\/rondisach\.ch\/.+?)\/?$/, '$1.html') }),
    }),
  ],
  // Die Entwickler-Leiste unten im Browser nur ausblenden – sie erscheint ohnehin nie auf der echten Website.
  devToolbar: { enabled: false },
  // Three.js wird nur für den 3D-Hero nachgeladen; die Grösse ist bewusst.
  vite: { build: { chunkSizeWarningLimit: 700 } },
});
