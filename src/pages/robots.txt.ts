export const prerender = true;

export function GET({ site }: { site: URL | undefined }) {
  const origin = site ?? new URL('https://ai-mop.ru');

  return new Response(
    [
      'User-agent: *',
      'Allow: /',
      '',
      `Sitemap: ${new URL('/sitemap.xml', origin).href}`,
      '',
    ].join('\n'),
    { headers: { 'Content-Type': 'text/plain; charset=utf-8' } },
  );
}
