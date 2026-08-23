export interface CaseMetric {
  value: string;
  label: string;
  note?: string;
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
  image?: CaseStudyImage;
}

const dentistryBefore: readonly CaseMetric[] = [
  { value: '2400', label: 'Обработано контактов', note: '−31% от базы' },
  { value: '744', label: 'Установлено контактов', note: '31% конверсия' },
  { value: '96', label: 'Записей на приём', note: '4% от обработанных' },
  { value: '66', label: 'визитов' },
  { value: '69%', label: 'доходимость' },
];

const dentistryAfter: readonly CaseMetric[] = [
  { value: '13 800', label: 'Обработано контактов', note: '+475% рост' },
  { value: '4 968', label: 'Установлено контактов', note: '36% конверсия' },
  { value: '511', label: 'Записей на приём', note: '3.7% от обработанных' },
  { value: '363', label: 'визита' },
  { value: '71%', label: 'доходимость' },
];

export const defaultCaseStudies: readonly CaseStudy[] = [
  {
    title: 'Стоматология',
    subtitle: 'реактивировали старую базу из 13 800 контактов',
    before: dentistryBefore,
    after: dentistryAfter,
    detailsHref: '/cases/dentistry-reactivation',
    demoHref: '#demo',
  },
  {
    title: 'Кейс-2',
    subtitle: 'реактивировали старую базу из 13 800 контактов',
    before: dentistryBefore,
    after: dentistryAfter,
    detailsHref: '/cases',
    demoHref: '#demo',
  },
  {
    title: 'Кейс-3',
    subtitle: 'реактивировали старую базу из 13 800 контактов',
    before: dentistryBefore,
    after: dentistryAfter,
    detailsHref: '/cases',
    demoHref: '#demo',
  },
];
