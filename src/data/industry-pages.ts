import { beautyCaseStudy, type CaseStudy } from './case-studies';
import type { HeroIconName } from './icon-names';

export interface IndustryBenefit {
  icon: HeroIconName;
  title: string;
  copy: string;
}

export interface IndustryCapability {
  icon: HeroIconName;
  title: string;
  copy: string;
}

export interface IndustryPageContent {
  slug: string;
  seoTitle: string;
  seoDescription: string;
  serviceName: string;
  serviceType: string;
  agentPhoneHref: `tel:${string}`;
  hero: {
    overline: string;
    title: string;
    accent: string;
    copy: string;
  };
  painPoints: readonly string[];
  benefits: readonly IndustryBenefit[];
  caseStudies: readonly CaseStudy[];
  capabilities: {
    title: string;
    copy: string;
    items: readonly IndustryCapability[];
  };
  demo: {
    resultContext: string;
    copy: string;
  };
}

export const beautyIndustryPage: IndustryPageContent = {
  slug: '/industries/beauty',
  seoTitle: 'AI‑агент для бьюти-бизнеса — АИ МОП',
  seoDescription: 'AI‑агент отвечает на обращения, консультирует, записывает клиентов, подтверждает визиты и помогает возвращать клиентскую базу.',
  serviceName: 'AI‑агент для бьюти-бизнеса',
  serviceType: 'Автоматизация звонков, сообщений и записи клиентов в бьюти-бизнесе',
  agentPhoneHref: 'tel:+79024010260',
  hero: {
    overline: '[ AI‑агент для бьюти-бизнеса ]',
    title: 'Больше новых записей',
    accent: 'и повторных визитов',
    copy: 'AI‑агент отвечает на звонки и сообщения, уточняет запрос, выполняет типовые действия и сохраняет данные в привычные CRM',
  },
  painPoints: [
    'Клиент заинтересован, но до визита доходит не всегда',
    'Часть клиентов теряется между первым вопросом, записью и следующим посещением',
    'Клиент отменил визит, а предложить освободившееся время другому человеку не успели',
    'После посещения клиенту не напомнили, когда пора записаться снова',
  ],
  benefits: [
    {
      icon: 'messages',
      title: 'Отвечает и консультирует',
      copy: 'Принимает звонки и сообщения, рассказывает об услугах, стоимости, акциях, филиалах и специалистах.',
    },
    {
      icon: 'clock-hour-4',
      title: 'Записывает на удобное время',
      copy: 'Проверяет расписание, помогает выбрать филиал, специалиста и время, а затем создаёт запись в подключённой системе.',
    },
    {
      icon: 'replace-user',
      title: 'Подтверждает и переносит визиты',
      copy: 'Напоминает о записи, получает подтверждение, помогает перенести визит и предлагает освободившееся время другим клиентам.',
    },
    {
      icon: 'user-check',
      title: 'Возвращает клиентов',
      copy: 'Связывается с теми, кто не дошёл до первого визита, давно не приходил или прервал курс, а также напоминает о следующей процедуре.',
    },
  ],
  caseStudies: [beautyCaseStudy],
  capabilities: {
    title: 'Настройте AI‑агента под свой бизнес',
    copy: 'Подключите нужные каналы и сервисы, добавьте актуальную информацию об услугах и определите, как AI‑агент общается с клиентами и когда передаёт диалог сотруднику.',
    items: [
      {
        icon: 'phone',
        title: 'Звонки и сообщения',
        copy: 'Отвечает на звонки и сообщения из подключённых каналов независимо от времени обращения.',
      },
      {
        icon: 'calendar-check',
        title: 'Актуальное расписание',
        copy: 'Видит свободное время и помогает выбрать филиал, специалиста и удобное время для визита.',
      },
      {
        icon: 'file-text-spark',
        title: 'Запись в вашу систему',
        copy: 'Создаёт и изменяет записи непосредственно в CRM или сервисе, где команда ведёт расписание.',
      },
      {
        icon: 'clipboard-list',
        title: 'Услуги, цены и акции',
        copy: 'Использует актуальную информацию о процедурах, стоимости, специальных предложениях, филиалах и специалистах.',
      },
      {
        icon: 'mood-smile',
        title: 'Правила общения',
        copy: 'Соблюдает заданный тон, задаёт необходимые вопросы и действует в установленных вами границах.',
      },
      {
        icon: 'user-plus',
        title: 'Передача сотруднику',
        copy: 'Подключает человека в предусмотренных ситуациях и передаёт ему историю разговора вместе с собранными данными.',
      },
    ],
  },
  demo: {
    resultContext: 'работать в вашем бизнесе',
    copy: 'На демонстрации разберём ваш сценарий, покажем платформу и возможные интеграции. После встречи будет понятно, какие задачи можно передать AI‑агенту и с чего начать запуск.',
  },
};
