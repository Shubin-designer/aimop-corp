const SHORT_RUSSIAN_SEQUENCE = /(^|[\s(«„“"—–-])((?:(?:а|без|бы|в|во|для|до|же|за|и|из|или|к|ко|ли|на|над|не|ни|но|о|об|обо|от|по|под|при|с|со|у)\s+)+)(?=\S)/giu;
const LEGAL_REFERENCE = /(^|[\s(«„“"—–-])((?:п\.|пункт(?:а|е|у|ом)?|раздел(?:а|е|у|ом)?|стать(?:я|и|е|ю)|част(?:ь|и|ью)|№|N))\s+(?=\d)/giu;
const ORGANIZATION_ABBREVIATION = /(^|[\s(«„“"—–-])((?:ООО|АО|ПАО|ИП|ИНН|ОГРН|СНИЛС|РФ|г\.|д\.|ул\.))\s+(?=\S)/gu;

export function bindRussianTypography(value: string) {
  return value
    .replace(/AI-агент/giu, 'AI\u2011агент')
    .replace(
      SHORT_RUSSIAN_SEQUENCE,
      (_match, boundary: string, sequence: string) => `${boundary}${sequence.replace(/\s+/gu, '\u00a0')}`,
    )
    .replace(LEGAL_REFERENCE, '$1$2\u00a0')
    .replace(ORGANIZATION_ABBREVIATION, '$1$2\u00a0');
}
