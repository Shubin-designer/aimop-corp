import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://ai-mop.ru',
  output: 'static',
  redirects: {
    '/about': '/product',
    '/agent-program': '/for-partners/agent-program',
    '/partners': '/for-partners/apply',
    '/partners/agency': '/for-partners/agent-program',
    '/partners/technology': '/for-partners/technology-program',
    '/for-partners/agency': '/for-partners/agent-program',
    '/for-partners/technology': '/for-partners/technology-program',
    '/career': '/company/careers',
    '/industries/dentistry': '/industries/stomatology',
    '/docs/АИМОП_ПОЛИТИКА_ОБРАБОТКИ_ПД.pdf': '/legal/privacy',
    '/docs/АИМОП_СОГЛАСИЕ_НА_ОБРАБОТКУ_ПД (1).pdf': '/legal/consent',
  },
});
