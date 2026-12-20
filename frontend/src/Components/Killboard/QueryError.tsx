// Third Party
import { Alert, Button } from 'react-bootstrap';
import { useTranslation } from 'react-i18next';

export interface QueryErrorProps {
    error: Error;
    onRetry: () => void;
}

/** Message of a failed request with a button to load the data again. */
export default function QueryError({ error, onRetry }: QueryErrorProps) {
    const { t } = useTranslation();

    return (
        <Alert variant="danger" className="d-flex flex-wrap align-items-center justify-content-between gap-3 m-0">
            <span>{error.message || t('Failed to load the data.')}</span>
            <Button size="sm" variant="outline-light" onClick={onRetry}>
                {t('Try again')}
            </Button>
        </Alert>
    );
}
