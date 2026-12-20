// React
import { useState } from 'react';

// Third Party
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useModalQueryState } from 'aa-geuthur-react';
import { Trophy, Users } from 'lucide-react';
import { createParser, useQueryState } from 'nuqs';
import { useTranslation } from 'react-i18next';

// AA Killstats
import {
    fetchCombatSummary,
    fetchHallStats,
    fetchKillmails,
    killboardQueryKeys,
} from '@/Api/calls/killboard';
import KillboardFilterBar from '@/Components/Killboard/KillboardFilterBar';
import KillboardHallOfFame from '@/Components/Killboard/KillboardHallOfFame';
import KillboardStats from '@/Components/Killboard/KillboardStats';
import KillboardTable from '@/Components/Killboard/KillboardTable';
import QueryError from '@/Components/Killboard/QueryError';
import TopPilotsSection from '@/Components/Sections/TopPilotsSection';

// Styles
import styles from '@/Components/Sections/KillboardSection.module.css';

export interface KillboardSectionProps {
    entityType: string;
    entityId: number;
}

const currentYear = new Date().getFullYear();
const currentMonth = new Date().getMonth() + 1;

const parseYear = createParser<number | 'all'>({
    parse(v) {
        if (v === 'all') return 'all';
        const n = parseInt(v, 10);
        return isNaN(n) ? null : n;
    },
    serialize: String,
}).withDefault(currentYear);

const parseMonth = createParser<number | 'all'>({
    parse(v) {
        if (v === 'all') return 'all';
        const n = parseInt(v, 10);
        return isNaN(n) || n < 1 || n > 12 ? null : n;
    },
    serialize: String,
}).withDefault(currentMonth);

export default function KillboardSection({ entityType, entityId }: KillboardSectionProps) {
    const { t } = useTranslation();

    const [year, setYear] = useQueryState('year', parseYear);
    const [month, setMonth] = useQueryState('month', parseMonth);
    const [killmailMode, setKillmailMode] = useState<'all' | 'kills' | 'losses'>('all');
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(25);
    const { openModal } = useModalQueryState();

    const {
        data: summaryData,
        isLoading: isLoadingSummary,
        error: summaryError,
        refetch: refetchSummary,
    } = useQuery({
        queryKey: killboardQueryKeys.combatSummary(year, month, entityType, entityId),
        queryFn: () => fetchCombatSummary(year, month, entityType, entityId),
    });

    const {
        data: hallData,
        isLoading: isLoadingHall,
        error: hallError,
        refetch: refetchHall,
    } = useQuery({
        queryKey: killboardQueryKeys.hallStats(year, month, entityType, entityId),
        queryFn: () => fetchHallStats(year, month, entityType, entityId),
    });

    const {
        data: killmailsData,
        isLoading: isLoadingKillmails,
        isFetching: isFetchingKillmails,
        isPlaceholderData: isKeepingOldKillmails,
        error: killmailsError,
        refetch: refetchKillmails,
    } = useQuery({
        queryKey: killboardQueryKeys.killmails(year, month, entityType, entityId, killmailMode, page, pageSize),
        queryFn: () => fetchKillmails(year, month, entityType, entityId, killmailMode, page, pageSize),
        placeholderData: keepPreviousData,
        refetchInterval: 60_000,
        refetchIntervalInBackground: false,
        retry: 1,
    });

    return (
        <div className={styles['killboard-section']}>
            <KillboardFilterBar
                year={year}
                month={month}
                onYearChange={(newYear) => { setYear(newYear); setPage(1); }}
                onMonthChange={(newMonth) => { setMonth(newMonth); setPage(1); }}
            />

            {summaryError && !summaryData ? (
                <QueryError error={summaryError} onRetry={() => void refetchSummary()} />
            ) : (
                <KillboardStats data={summaryData} isLoading={isLoadingSummary} />
            )}

            {/* Banner with button to open Top 10 Modal */}
            <div className="aa-panel-lg ks-banner">
                <div className="ks-banner-inner">
                    <div className="ks-icon-badge" style={{ color: '#fbbf24' }}>
                        <Trophy size="20" />
                    </div>
                    <div>
                        <h4 className="ks-banner-title">
                            {t('Top 10 Rankings')}
                        </h4>
                        <p className="ks-banner-subtitle">
                            {t('View the most active attackers and highest loss pilots.')}
                        </p>
                    </div>
                </div>
                <button
                    className="ks-banner-btn"
                    onClick={() => openModal('top-pilots')}
                >
                    <Users size="16" />
                    <span>{t('Open Top 10 Pilots')}</span>
                </button>
            </div>

            {hallError && !hallData ? (
                <QueryError error={hallError} onRetry={() => void refetchHall()} />
            ) : (
                <KillboardHallOfFame data={hallData} isLoading={isLoadingHall} />
            )}

            {/* Killmail Log Table */}
            <div className={styles['killmail-log-container']}>
                <div className="aa-panel-lg ks-log-header">
                    <h3 className="ks-log-title">
                        <span>{t('Killmails Log')}</span>
                        {killmailsData?.total !== undefined && (
                            <span className="ks-count-badge">
                                {killmailsData.total}
                            </span>
                        )}
                    </h3>

                    {/* Mode Filter */}
                    <div className="aa-tab-bar" style={{ alignSelf: 'flex-start' }}>
                        <button
                            onClick={() => { setKillmailMode('all'); setPage(1); }}
                            className={`ks-tab-btn${killmailMode === 'all' ? ' active ks-tab-btn-all' : ''}`}
                            style={{ padding: '4px 12px' }}
                        >
                            {t('All')}
                        </button>
                        <button
                            onClick={() => { setKillmailMode('kills'); setPage(1); }}
                            className={`ks-tab-btn${killmailMode === 'kills' ? ' active ks-tab-btn-kills' : ''}`}
                            style={{ padding: '4px 12px' }}
                        >
                            {t('Kills')}
                        </button>
                        <button
                            onClick={() => { setKillmailMode('losses'); setPage(1); }}
                            className={`ks-tab-btn${killmailMode === 'losses' ? ' active ks-tab-btn-losses' : ''}`}
                            style={{ padding: '4px 12px' }}
                        >
                            {t('Losses')}
                        </button>
                    </div>
                </div>

                {killmailsError && !killmailsData ? (
                    <QueryError error={killmailsError} onRetry={() => void refetchKillmails()} />
                ) : (
                    <KillboardTable
                        data={killmailsData?.killmails ?? []}
                        total={killmailsData?.total ?? 0}
                        page={page}
                        pageSize={pageSize}
                        onPageChange={setPage}
                        onPageSizeChange={(newSize) => { setPageSize(newSize); setPage(1); }}
                        isLoading={isLoadingKillmails || isKeepingOldKillmails}
                        isFetching={isFetchingKillmails}
                    />
                )}
            </div>

            <TopPilotsSection
                year={year}
                month={month}
                entityType={entityType}
                entityId={entityId}
            />
        </div>
    );
}
