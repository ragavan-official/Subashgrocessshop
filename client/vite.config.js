import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

function seoEnvPlugin(mode) {
  return {
    name: 'inject-optional-seo-tags',
    transformIndexHtml(html) {
      const env = loadEnv(mode, process.cwd(), 'VITE_');
      const gsc = (env.VITE_GOOGLE_SITE_VERIFICATION || '').trim();
      const ga = (env.VITE_GA_MEASUREMENT_ID || '').trim();
      const tags = [];

      if (gsc) {
        tags.push({
          tag: 'meta',
          attrs: { name: 'google-site-verification', content: gsc },
          injectTo: 'head',
        });
      }

      if (ga && /^[A-Za-z0-9-]+$/.test(ga)) {
        tags.push(
          {
            tag: 'script',
            attrs: {
              async: true,
              src: `https://www.googletagmanager.com/gtag/js?id=${ga}`,
            },
            injectTo: 'head',
          },
          {
            tag: 'script',
            children: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${ga}');`,
            injectTo: 'head',
          }
        );
      }

      return tags.length ? { html, tags } : html;
    },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), seoEnvPlugin(mode)],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom', 'react-router-dom'],
          'motion-vendor': ['framer-motion'],
        },
      },
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5001',
        changeOrigin: true,
      },
      '/uploads': {
        target: 'http://localhost:5001',
        changeOrigin: true,
      },
    },
  },
}));
