// Third Party
import { TriangleAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export interface QueryErrorProps {
    error: Error;
    onRetry: () => void;
}

/** Message of a failed request with a button to load the data again. */
export default function QueryError({ error, onRetry }: QueryErrorProps) {
    const { t } = useTranslation();

    return (
        <div
            role="alert"
            className="aa-panel-lg d-flex flex-wrap align-items-center justify-content-between gap-3"
        >
            <span className="d-flex align-items-center gap-2">
                <TriangleAlert size="18" className="text-danger flex-shrink-0" aria-hidden="true" />
                {error.message || t('Failed to load the data.')}
            </span>
            <button type="button" className="ks-banner-btn" onClick={onRetry}>
                {t('Try again')}
            </button>
        </div>
    );
}
