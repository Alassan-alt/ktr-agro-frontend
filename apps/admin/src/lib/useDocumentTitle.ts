import { useEffect } from 'react';

const DEFAULT_TITLE = 'KTR AGRO — Back-office';
const TITLE_SUFFIX = ' · Back-office KTR AGRO';

/**
 * Remplace les « metadata » de Next : définit le titre de l'onglet pour la page courante.
 * Sans argument, le titre par défaut est utilisé.
 */
export function useDocumentTitle(title?: string) {
  useEffect(() => {
    document.title = title ? `${title}${TITLE_SUFFIX}` : DEFAULT_TITLE;
  }, [title]);
}
