export interface SiteLink {
  label: string;
  href: string;
  compact?: boolean;
  external?: boolean;
  hidden?: boolean;
  icon?: string;
}

export interface NavigationMenuGroup {
  label?: string;
  tone?: 'default' | 'muted';
  hidden?: boolean;
  links: SiteLink[];
}

export interface PrimaryNavigationItem extends SiteLink {
  key: 'product' | 'solutions' | 'partners' | 'company';
  menu: NavigationMenuGroup[];
}

export interface FooterGroup {
  title: string;
  href?: string;
  hidden?: boolean;
  links: SiteLink[];
}

const caseNavigationLinks: SiteLink[] = [
  { label: 'Стоматология', href: '/cases/dentistry', icon: 'dental' },
  { label: 'Бьюти', href: '/cases/beauty', icon: 'perfume' },
  { label: 'БФЛ', href: '/cases/bfl', icon: 'scale' },
  { label: 'HR', href: '/cases/hr', icon: 'users-group' },
  { label: 'Логистика', href: '/cases/logistics', icon: 'box-seam' },
];

const industryNavigationLinks: SiteLink[] = [
  { label: 'Бьюти', href: '/industries/beauty', icon: 'perfume' },
];

export const primaryNavigation: PrimaryNavigationItem[] = [
  {
    key: 'product',
    label: 'Продукт',
    href: '/product',
    menu: [{
      links: [
        { label: 'Голосовые AI‑агенты', href: '/product/voice-agents', icon: 'microphone' },
        { label: 'Текстовые AI‑агенты', href: '/product/text-agents', icon: 'message' },
        { label: 'Интеграции', href: '/product/integrations', icon: 'sitemap', hidden: true },
        { label: 'Безопасность', href: '/product/security', icon: 'shield', hidden: true },
        { label: 'Стоимость', href: '/pricing', icon: 'currency-ruble' },
      ],
    }],
  },
  {
    key: 'solutions',
    label: 'Решения',
    href: '/solutions',
    menu: [
      {
        label: 'Применение',
        links: [
          { label: 'Обработка входящих', href: '/solutions/inbound', icon: 'phone-incoming' },
          { label: 'Квалификация лидов', href: '/solutions/lead-qualification', icon: 'user-bolt' },
          { label: 'Реактивация базы', href: '/solutions/reactivation', icon: 'sparkles' },
          { label: 'Исходящие коммуникации', href: '/solutions/outbound', icon: 'phone-outgoing' },
          { label: 'Клиентская поддержка', href: '/solutions/customer-support', icon: 'heart-handshake' },
        ],
      },
      {
        label: 'Отрасли',
        tone: 'muted',
        links: industryNavigationLinks,
      },
      {
        label: 'Кейсы',
        tone: 'muted',
        links: caseNavigationLinks,
      },
    ],
  },
  {
    key: 'partners',
    label: 'Партнёрам',
    href: '/for-partners',
    menu: [{
      links: [
        { label: 'Стать партнёром', href: '/for-partners/apply', icon: 'user-bolt' },
        { label: 'Агентская программа', href: '/for-partners/agent-program', icon: 'user-plus', hidden: true },
        { label: 'Технологическое партнёрство', href: '/for-partners/technology-program', icon: 'user-star', hidden: true },
      ],
    }],
  },
  {
    key: 'company',
    label: 'Компания',
    href: '/company',
    menu: [
      {
        label: 'Компания',
        links: [
          { label: 'О компании', href: '/company', icon: 'stack-2' },
          { label: 'Карьера', href: '/company/careers', icon: 'trending-up', hidden: true },
          { label: 'Контакты', href: '/contacts', icon: 'phone' },
          { label: 'Блог', href: '/blog', icon: 'book' },
        ],
      },
      {
        label: 'Поддержка',
        tone: 'muted',
        hidden: true,
        links: [
          { label: 'Документация', href: '/docs', icon: 'file-text' },
          { label: 'Центр помощи', href: '/help', icon: 'help' },
        ],
      },
      {
        label: 'Медиа',
        tone: 'muted',
        links: [
          { label: 'VK', href: 'https://vk.com/aimop', icon: 'brand-vk', external: true },
          { label: 'Max', href: 'https://max.ru/id9724229465_biz', icon: 'brand-max', external: true },
          { label: 'Telegram', href: 'https://t.me/aimopru', icon: 'brand-telegram', external: true },
        ],
      },
    ],
  },
];

export const footerGroups: FooterGroup[] = [
  {
    title: 'Продукт',
    href: '/product',
    links: [
      { label: 'Голосовые AI‑агенты', href: '/product/voice-agents' },
      { label: 'Текстовые AI‑агенты', href: '/product/text-agents', compact: true },
      { label: 'Интеграции', href: '/product/integrations', hidden: true },
      { label: 'Безопасность', href: '/product/security', hidden: true },
      { label: 'Стоимость', href: '/pricing' },
    ],
  },
  {
    title: 'Применение',
    links: [
      { label: 'Обработка входящих', href: '/solutions/inbound' },
      { label: 'Квалификация лидов', href: '/solutions/lead-qualification', compact: true },
      { label: 'Реактивация базы', href: '/solutions/reactivation' },
      { label: 'Исходящие коммуникации', href: '/solutions/outbound' },
      { label: 'Клиентская поддержка', href: '/solutions/customer-support' },
    ],
  },
  {
    title: 'Отрасли',
    links: industryNavigationLinks,
  },
  {
    title: 'Кейсы',
    href: '/cases',
    links: caseNavigationLinks,
  },
  {
    title: 'Партнёрам',
    href: '/for-partners',
    links: [
      { label: 'Агентская программа', href: '/for-partners/agent-program', compact: true, hidden: true },
      { label: 'Технологическое партнёрство', href: '/for-partners/technology-program', hidden: true },
      { label: 'Стать партнёром', href: '/for-partners/apply' },
    ],
  },
  {
    title: 'Компания',
    links: [
      { label: 'О компании', href: '/company' },
      { label: 'Карьера', href: '/company/careers', compact: true, hidden: true },
      { label: 'Контакты', href: '/contacts' },
      { label: 'Блог', href: '/blog' },
    ],
  },
  {
    title: 'Поддержка',
    hidden: true,
    links: [
      { label: 'Документация', href: '/docs' },
      { label: 'Центр помощи', href: '/help', compact: true },
    ],
  },
  {
    title: 'Медиа',
    links: [
      { label: 'Telegram', href: 'https://t.me/aimopru', external: true },
      { label: 'MAX', href: 'https://max.ru/id9724229465_biz', external: true },
      { label: 'VK', href: 'https://vk.com/aimop', external: true },
      { label: 'RuTube', href: 'https://rutube.ru/channel/69585448/', external: true },
      { label: 'vc.ru', href: 'https://vc.ru/id5911751', external: true },
    ],
  },
];

export const legalLinks: SiteLink[] = [
  { label: 'Политика конфиденциальности', href: '/legal/privacy' },
  { label: 'Согласие на обработку данных', href: '/legal/consent' },
  { label: 'Публичная оферта', href: '/legal/offer' },
  { label: 'Условия оплаты', href: '/legal/payment' },
  { label: 'Политика файлов cookie', href: '/legal/cookies' },
];

// Only concrete URLs belong in the sitemap. Dynamic templates such as
// /cases/[case-name] are added automatically when their pages are created.
export const sitemapRoutes = [
  '/',
  '/product',
  '/product/voice-agents',
  '/product/text-agents',
  '/product/integrations',
  '/product/security',
  '/pricing',
  '/solutions',
  '/solutions/inbound',
  '/solutions/lead-qualification',
  '/solutions/reactivation',
  '/solutions/outbound',
  '/solutions/customer-support',
  '/industries',
  '/industries/real-estate',
  '/industries/stomatology',
  '/industries/beauty',
  '/industries/fitness',
  '/industries/repair',
  '/industries/hr',
  '/industries/legal',
  '/industries/education',
  '/industries/logistics',
  '/industries/construction',
  '/cases',
  '/cases/dentistry',
  '/cases/beauty',
  '/cases/bfl',
  '/cases/hr',
  '/cases/logistics',
  '/for-partners',
  '/for-partners/agent-program',
  '/for-partners/technology-program',
  '/for-partners/apply',
  '/company',
  '/company/careers',
  '/contacts',
  '/blog',
  '/resources',
  '/docs',
  '/help',
  '/legal/privacy',
  '/legal/consent',
  '/legal/terms',
  '/legal/offer',
  '/legal/payment',
  '/legal/cookies',
] as const;
