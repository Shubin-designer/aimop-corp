import {
  beautyCasePage,
  bflCasePage,
  dentistryCasePage,
  hrCasePage,
  logisticsCasePage,
} from './case-pages';

export interface CaseMetric {
  value: string;
  label: string;
  note?: string;
  cardSpan?: 2 | 3;
}

export interface CaseStudyImage {
  src: string;
  alt: string;
  width?: number;
  height?: number;
}

export interface CaseStudy {
  title: string;
  subtitle: string;
  before: readonly CaseMetric[];
  after: readonly CaseMetric[];
  detailsHref: string;
  demoHref: string;
  metricColumns?: 2 | 3;
  image?: CaseStudyImage;
}

export interface CaseOverview {
  title: string;
  copy: string;
  href: string;
  image: CaseStudyImage;
}

export const allCaseOverviews: readonly CaseOverview[] = [
  {
    title: 'Стоматология',
    copy: dentistryCasePage.hero.title,
    href: `/cases/${dentistryCasePage.slug}`,
    image: dentistryCasePage.hero.image,
  },
  {
    title: 'Бьюти',
    copy: beautyCasePage.hero.title,
    href: `/cases/${beautyCasePage.slug}`,
    image: beautyCasePage.hero.image,
  },
  {
    title: 'HR',
    copy: hrCasePage.hero.title,
    href: `/cases/${hrCasePage.slug}`,
    image: hrCasePage.hero.image,
  },
  {
    title: 'Логистика',
    copy: logisticsCasePage.hero.title,
    href: `/cases/${logisticsCasePage.slug}`,
    image: logisticsCasePage.hero.image,
  },
  {
    title: 'Банкротство физических лиц',
    copy: bflCasePage.hero.title,
    href: `/cases/${bflCasePage.slug}`,
    image: bflCasePage.hero.image,
  },
];

export const beautyCaseStudy: CaseStudy = {
  title: 'Бьюти',
  subtitle: 'на 67% увеличили число состоявшихся визитов',
  before: beautyCasePage.results.before,
  after: beautyCasePage.results.after.map((metric, index) => (
    index === beautyCasePage.results.after.length - 1
      ? { ...metric, cardSpan: 2 as const }
      : metric
  )),
  detailsHref: '/cases/beauty',
  demoHref: '#demo',
  image: beautyCasePage.hero.image,
};

export const defaultCaseStudies: readonly CaseStudy[] = [
  {
    title: 'Стоматология',
    subtitle: 'реактивировали старую базу из 13 800 контактов',
    before: dentistryCasePage.results.before,
    after: dentistryCasePage.results.after,
    detailsHref: '/cases/dentistry',
    demoHref: '#demo',
    image: dentistryCasePage.hero.image,
  },
  {
    title: 'Банкротство физических лиц',
    subtitle: 'увеличили число состоявшихся консультаций на 52%',
    before: bflCasePage.results.before,
    after: bflCasePage.results.after,
    detailsHref: '/cases/bfl',
    demoHref: '#demo',
    image: {
      src: '/assets/cases/bfl-hero.webp',
      alt: 'Судейский молоток на рабочем столе',
      width: 1920,
      height: 1280,
    },
  },
  beautyCaseStudy,
  {
    title: 'Логистика',
    subtitle: 'в 7 раз увеличили ежемесячный охват базы потенциальных клиентов',
    before: logisticsCasePage.results.before,
    after: logisticsCasePage.results.after,
    detailsHref: '/cases/logistics',
    demoHref: '#demo',
    metricColumns: 2,
    image: logisticsCasePage.hero.image,
  },
];
