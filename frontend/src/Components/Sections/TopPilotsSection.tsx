// Third Party
import { useQuery } from '@tanstack/react-query';
import { BaseModal, FetchingLoader, ModalSize, formatCompactNumber, useModalQueryState } from 'aa-geuthur-react';
import { useTranslation } from 'react-i18next';

// AA Killstats
import { fetchTopAttackers, fetchTopVictims, killboardQueryKeys } from '@/Api/calls/killboard';
import type { TopPilotSchema } from '@/Api/schema';
import QueryError from '@/Components/Killboard/QueryError';

// Styles
import styles from '@/Components/Sections/TopPilotSection.module.css';

export interface TopPilotsSectionProps {
    year: number | 'all';
    month: number | 'all';
    entityType: string;
    entityId: number;
    modalId?: string;
    show?: boolean;
    onHide?: () => void;
    asModal?: boolean;
}

function PilotCard({ title }: { title: string }) {
    const { t } = useTranslation();
    return (
        <div className={`${styles['ks-inner-panel']} ${styles['ks-inner-card']}`}>
            <h3 className={styles['ks-pilot-panel-title']}>{title}</h3>
            <div className={styles['ks-inner-default-div']}>
                <FetchingLoader message={t('Loading pilots...')} />
            </div>
        </div>
    );
}

function PilotList({
    pilots,
    title,
    isVictims,
    isLoading,
    error,
    onRetry,
}: {
    pilots?: TopPilotSchema[];
    title: string;
    isVictims: boolean;
    isLoading: boolean;
    error: Error | null;
    onRetry: () => void;
}) {
    const { t } = useTranslation();

    if (isLoading) return <PilotCard title={title} />;

    if (error && !pilots) {
        return (
            <div className={styles['ks-inner-panel']}>
                <h3 className={styles['ks-pilot-panel-title']}>{title}</h3>
                <QueryError error={error} onRetry={onRetry} />
            </div>
        );
    }

    if (!pilots?.length) {
        return (
            <div className={styles['ks-inner-panel']}>
                <h3 className={styles['ks-pilot-panel-title']}>{title}</h3>
                <p style={{ color: '#a1a1aa', fontSize: '.875rem' }}>{t('No data available.')}</p>
            </div>
        );
    }

    return (
        <div className={styles['ks-inner-panel']}>
            <h3 className={styles['ks-pilot-panel-title']}>{title}</h3>
            <div className={styles['ks-inner-div']}>
                {pilots.map((pilot, idx) => (
                    <div key={pilot.character_id} className={styles['ks-pilot-row']}>
                        <div className={styles['ks-pilot-rank']}>{idx + 1}</div>
                        <a
                            className="aa-cursor-pointer"
                            href={`https://zkillboard.com/character/${pilot.character_id}/`}
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            <img
                                src={`https://images.evetech.net/characters/${pilot.character_id}/portrait?size=64`}
                                alt={pilot.character_name}
                                className={styles['ks-pilot-avatar']}
                            />
                        </a>
                        <div style={{ flex: 1, minWidth: 0 }}>
                            <div className="ks-external">
                                <a
                                    href={`https://zkillboard.com/character/${pilot.character_id}/`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className={styles['ks-pilot-name']}
                                >
                                    {pilot.character_name}
                                </a>
                            </div>
                            {pilot.main_name && (
                                <div className="ks-external">
                                    {t('Main: {{name}}', { name: pilot.main_name })}
                                </div>
                            )}
                        </div>
                        <div style={{ textAlign: 'right' }}>
                            <div style={{ fontSize: '.75rem', fontWeight: 700, color: isVictims ? '#fb7185' : '#34d399' }}>
                                {isVictims
                                    ? t('{{count}} Losses', { count: pilot.count })
                                    : t('{{count}} Kills', { count: pilot.count })}
                            </div>
                            <div style={{ fontSize: '.75rem', color: '#a1a1aa', fontFamily: 'monospace' }}>
                                {t('{{amount}}', { amount: formatCompactNumber(pilot.total_value, "ISK") })}
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

export function TopPilotsSection({
    year,
    month,
    entityType,
    entityId,
    modalId = 'top-pilots',
    show,
    onHide,
    asModal = true,
}: TopPilotsSectionProps) {
    const { t } = useTranslation();
    const { activeModal, closeModal } = useModalQueryState();

    const isModalOpen = show !== undefined ? show : activeModal === modalId;
    const handleClose = onHide ?? closeModal;

    const shouldFetch = asModal ? isModalOpen : true;

    const {
        data: attackersData,
        isLoading: isLoadingAttackers,
        error: attackersError,
        refetch: refetchAttackers,
    } = useQuery({
        queryKey: killboardQueryKeys.topAttackers(year, month, entityType, entityId),
        queryFn: () => fetchTopAttackers(year, month, entityType, entityId),
        enabled: shouldFetch,
    });

    const {
        data: victimsData,
        isLoading: isLoadingVictims,
        error: victimsError,
        refetch: refetchVictims,
    } = useQuery({
        queryKey: killboardQueryKeys.topVictims(year, month, entityType, entityId),
        queryFn: () => fetchTopVictims(year, month, entityType, entityId),
        enabled: shouldFetch,
    });

    const content = (
        <div className={styles['ks-top-pilots-layout']}>
            <PilotList
                pilots={attackersData?.pilots}
                title={t('Top 10 Attackers')}
                isVictims={false}
                isLoading={isLoadingAttackers}
                error={attackersError}
                onRetry={() => void refetchAttackers()}
            />
            <PilotList
                pilots={victimsData?.pilots}
                title={t('Top 10 Victims')}
                isVictims={true}
                isLoading={isLoadingVictims}
                error={victimsError}
                onRetry={() => void refetchVictims()}
            />
        </div>
    );

    if (!asModal) {
        return content;
    }

    return (
        <BaseModal
            show={isModalOpen}
            onHide={handleClose}
            title={t('Top 10 Pilots')}
            size={ModalSize.extraLarge}
        >
            {content}
        </BaseModal>
    );
}

export { TopPilotsSection as TopPilotsModal };
export default TopPilotsSection;
