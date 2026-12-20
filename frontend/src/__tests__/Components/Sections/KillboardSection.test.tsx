// React
import { MemoryRouter } from 'react-router-dom';

// Third Party
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { describe, expect, it, vi } from 'vitest';

// AA Killstats
import {
    fetchCombatSummary,
    fetchHallStats,
    fetchKillmails,
    fetchTopAttackers,
    fetchTopVictims,
} from '@/Api/calls/killboard';
import KillboardSection from '@/Components/Sections/KillboardSection';
import TopPilotsSection from '@/Components/Sections/TopPilotsSection';

vi.mock('@/Api/calls/killboard', async (importOriginal) => {
    const pending = () => new Promise(() => undefined);
    return {
        ...await importOriginal<typeof import('@/Api/calls/killboard')>(),
        fetchKillmails: vi.fn(),
        fetchCombatSummary: vi.fn(pending),
        fetchHallStats: vi.fn(pending),
        fetchTopAttackers: vi.fn(pending),
        fetchTopVictims: vi.fn(pending),
    };
});

const makePage = (name: string) => ({
    total: 120,
    killmails: [{
        killmail_id: 1,
        killmail_date: '2026-01-02T03:04:05Z',
        victim_id: 1,
        victim_name: name,
        victim_ship_id: 587,
        victim_ship_name: 'Rifter',
        final_blow_id: 2,
        final_blow_name: 'Hunter',
        solar_system_name: 'Jita',
        security_status: 0.9,
        pilot_count: 3,
        total_value: 1000000,
        is_loss: false,
        zkb_link: 'https://zkillboard.com/kill/1/',
    }],
});

describe('KillboardSection', () => {
    it('keeps the rows of the old page dimmed until the next page arrives', async () => {
        const user = userEvent.setup();
        let resolveNextPage: (value: unknown) => void = () => undefined;
        vi.mocked(fetchKillmails)
            .mockResolvedValueOnce(makePage('Old Page Victim') as never)
            .mockReturnValueOnce(new Promise((resolve) => { resolveNextPage = resolve; }) as never);

        const { container } = render(
            <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
                <NuqsTestingAdapter>
                    <MemoryRouter>
                        <KillboardSection entityType="alliance" entityId={1} />
                    </MemoryRouter>
                </NuqsTestingAdapter>
            </QueryClientProvider>,
        );
        await screen.findByText('Old Page Victim');

        await user.click(screen.getByRole('button', { name: 'Next Page' }));

        await waitFor(() => expect(container.querySelector('.opacity-50')).not.toBeNull());
        expect(screen.getByText('Old Page Victim')).toBeDefined();

        resolveNextPage(makePage('New Page Victim'));

        await screen.findByText('New Page Victim');
        expect(screen.queryByText('Old Page Victim')).toBeNull();
        expect(container.querySelector('.opacity-50')).toBeNull();
    });

    it('shows the error of a failed request and loads the data again on demand', async () => {
        const user = userEvent.setup();
        vi.mocked(fetchCombatSummary).mockRejectedValueOnce(new Error('Failed to load summary'));
        vi.mocked(fetchHallStats).mockRejectedValueOnce(new Error('Failed to load hall'));
        // The query of the killmails retries once
        vi.mocked(fetchKillmails)
            .mockRejectedValueOnce(new Error('Failed to load killmails'))
            .mockRejectedValueOnce(new Error('Failed to load killmails'))
            .mockResolvedValueOnce(makePage('Loaded Victim') as never);

        render(
            <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false, retryDelay: 0 } } })}>
                <NuqsTestingAdapter>
                    <MemoryRouter>
                        <KillboardSection entityType="alliance" entityId={1} />
                    </MemoryRouter>
                </NuqsTestingAdapter>
            </QueryClientProvider>,
        );

        await screen.findByText('Failed to load summary');
        await screen.findByText('Failed to load hall');
        const alert = (await screen.findByText('Failed to load killmails')).closest('[role="alert"]') as HTMLElement;
        expect(screen.queryByText('No killmails found.')).toBeNull();

        await user.click(within(alert).getByRole('button', { name: 'Try again' }));

        await screen.findByText('Loaded Victim');
        expect(screen.queryByText('Failed to load killmails')).toBeNull();
    });

    it('shows a failed request of the top pilots in its own list', async () => {
        vi.mocked(fetchTopAttackers).mockRejectedValueOnce(new Error('Failed to load top attackers'));
        vi.mocked(fetchTopVictims).mockResolvedValueOnce({ pilots: [] } as never);

        render(
            <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
                <NuqsTestingAdapter>
                    <MemoryRouter>
                        <TopPilotsSection year="all" month="all" entityType="alliance" entityId={1} asModal={false} />
                    </MemoryRouter>
                </NuqsTestingAdapter>
            </QueryClientProvider>,
        );

        await screen.findByText('Failed to load top attackers');
        expect(await screen.findAllByText('No data available.')).toHaveLength(1);
    });
});
