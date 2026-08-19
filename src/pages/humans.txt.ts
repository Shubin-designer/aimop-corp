export const prerender = true;

const body = `/* ORGANIZATION */
Название: АИ МОП
Сайт: https://ai-mop.ru
Контакты: https://ai-mop.ru/contacts

/* SITE */
Язык: русский
Страна: Россия
Стандарты: HTML5, CSS, JavaScript
`;

export function GET() {
  return new Response(body, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
