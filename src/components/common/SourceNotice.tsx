import { useTranslation } from 'react-i18next';

/**
 * Disclaimer ricorrente sui dati e sugli asset (stesso stile discreto della `SourceNote` delle pagine SEO).
 * Tradotto via i18n.
 */
export function SourceNotice() {
  const { t } = useTranslation();
  return (
    <aside className="text-xs text-fg leading-relaxed border-t border-line pt-4">
      <span className="font-semibold text-fg-strong">{t('sources.sourceNoticeShort')}</span>{' '}
      {t('sources.sourceNotice')}
    </aside>
  );
}
