import { bindRussianTypography } from './russian-typography';

export interface LegalDocumentBlock {
  type: 'heading' | 'paragraph' | 'list';
  text?: string;
  items?: string[];
}

interface ParseOptions {
  skipStartsWith?: string;
  subheadingPattern?: RegExp;
  paragraphStarts?: string[];
}

const PAGE_NUMBER_PATTERN = /^\s*\d+\s*$/u;
const SECTION_HEADING_PATTERN = /^\d+\.\s+(?!\d)/u;
const NUMBERED_ITEM_PATTERN = /^\d+\)\s*/u;
const CLAUSE_PATTERN = /^\d+(?:\.\d+)+\.?\s*/u;
const BULLET_PATTERN = /^●\s*/u;

export function parseLegalDocument(raw: string, options: ParseOptions = {}) {
  const paragraphs: string[] = [];
  let currentParagraph = '';

  const flushParagraph = () => {
    const normalized = currentParagraph.replace(/\s+/gu, ' ').trim();
    if (normalized) paragraphs.push(normalized);
    currentParagraph = '';
  };

  for (const sourceLine of raw.replaceAll('\f', '\n').replaceAll('\u200b', '').split('\n')) {
    const line = sourceLine.trim();
    if (PAGE_NUMBER_PATTERN.test(line)) continue;
    if (!line) {
      flushParagraph();
      continue;
    }

    const currentIsBullet = BULLET_PATTERN.test(currentParagraph);
    const currentIsSubheading = Boolean(options.subheadingPattern?.test(currentParagraph));
    const startsSemanticSentence = /^[А-ЯЁ]/u.test(line);
    const closesSemanticBlock = /[.;:]$/u.test(currentParagraph);
    const separatesSemanticBlock = Boolean(currentParagraph)
      && (currentIsBullet || currentIsSubheading)
      && closesSemanticBlock
      && startsSemanticSentence;
    const startsClause = CLAUSE_PATTERN.test(line) && !currentParagraph.endsWith('п.');
    const startsExplicitParagraph = Boolean(
      currentParagraph
      && options.paragraphStarts?.some((paragraphStart) => line.startsWith(paragraphStart)),
    );

    const beginsNewBlock = BULLET_PATTERN.test(line)
      || NUMBERED_ITEM_PATTERN.test(line)
      || startsClause
      || SECTION_HEADING_PATTERN.test(line)
      || Boolean(options.subheadingPattern?.test(line))
      || startsExplicitParagraph
      || separatesSemanticBlock;

    if (beginsNewBlock && currentParagraph) flushParagraph();
    currentParagraph = currentParagraph ? `${currentParagraph} ${line}` : line;
  }

  flushParagraph();

  const filteredParagraphs = paragraphs
    .filter((paragraph) => !options.skipStartsWith || !paragraph.startsWith(options.skipStartsWith));

  const blocks: LegalDocumentBlock[] = [];

  for (const paragraph of filteredParagraphs) {
    if (BULLET_PATTERN.test(paragraph)) {
      const item = bindRussianTypography(paragraph.replace(BULLET_PATTERN, ''));
      const previous = blocks.at(-1);

      if (previous?.type === 'list') previous.items?.push(item);
      else blocks.push({ type: 'list', items: [item] });
      continue;
    }

    const isHeading = SECTION_HEADING_PATTERN.test(paragraph)
      || Boolean(options.subheadingPattern?.test(paragraph));

    blocks.push({
      type: isHeading ? 'heading' : 'paragraph',
      text: bindRussianTypography(paragraph),
    });
  }

  return blocks;
}
