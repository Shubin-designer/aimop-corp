export interface ActionExampleImage {
  src: string;
  alt?: string;
  width?: number;
  height?: number;
}

interface ActionExampleBase {
  title: string;
  copy: string;
  image?: ActionExampleImage;
}

export interface ActionAudioExample extends ActionExampleBase {
  kind: 'audio';
  audioSrc: string;
  duration: string;
}

export interface ActionTextExample extends ActionExampleBase {
  kind: 'text';
  badge?: string;
  actionLabel: string;
  actionHref?: string;
  actionDisabled?: boolean;
}

export interface ActionCallExample extends ActionExampleBase {
  kind: 'call';
  phoneHref: `tel:${string}`;
  phoneLabel: string;
}

export type ActionExample = ActionAudioExample | ActionTextExample | ActionCallExample;

const defaultImage: ActionExampleImage = {
  src: '/assets/example-holographic.png',
  alt: '',
  width: 888,
  height: 508,
};

interface DefaultActionExamplesOptions {
  phoneHref?: `tel:${string}`;
  phoneLabel?: string;
}

export function createDefaultActionExamples({
  phoneHref = 'tel:+74950856733',
  phoneLabel = '+7 (495) 085-67-33',
}: DefaultActionExamplesOptions = {}): readonly ActionExample[] {
  return [
    {
      kind: 'audio',
      title: 'Входящий звонок: консультация по продукту',
      copy: 'Клиент задаёт вопросы, AI‑агент уточняет потребность и помогает подобрать решение.',
      audioSrc: '/assets/audio/inbound-consultation.mp3',
      duration: '3:24',
      image: defaultImage,
    },
    {
      kind: 'audio',
      title: 'Входящий звонок: запись на встречу',
      copy: 'AI‑агент уточняет удобное время, собирает данные и подтверждает запись.',
      audioSrc: '/assets/audio/inbound-appointment.mp3',
      duration: '3:50',
      image: defaultImage,
    },
    {
      kind: 'text',
      title: 'Переписка в соц. сетях: уточнение цены',
      copy: 'Клиент спрашивает о цене. AI‑агент уточняет детали, отвечает на вопрос и помогает перейти к следующему шагу.',
      badge: 'Скоро',
      actionLabel: 'Открыть переписку',
      actionDisabled: true,
      image: defaultImage,
    },
    {
      kind: 'call',
      title: 'Поговорите с AI‑агентом сами',
      copy: 'Позвоните, задайте свой вопрос и оцените, как он ведёт диалог',
      phoneHref,
      phoneLabel,
      image: defaultImage,
    },
  ];
}
