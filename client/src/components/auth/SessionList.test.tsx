import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router';
import { SessionList } from './SessionList';

// Mock useSessions and useRevokeSession hooks
vi.mock('../../hooks/useSessions', () => ({
  useSessions: vi.fn(),
  useRevokeSession: vi.fn(),
}));

import { useSessions, useRevokeSession } from '../../hooks/useSessions';

const now = Date.now();
const mockSessions = [
  { id: 'abc', createdAt: now - 7200000, lastAccessedAt: now - 300000, current: true },
  { id: 'def', createdAt: now - 86400000, lastAccessedAt: now - 3600000, current: false },
];

function renderSessionList() {
  const queryClient = new QueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <SessionList />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('SessionList', () => {
  it('Test 1: renders session list with createdAt and lastAccessedAt as relative time', () => {
    vi.mocked(useSessions).mockReturnValue({
      data: mockSessions,
      isLoading: false,
      isError: false,
    } as any);
    vi.mocked(useRevokeSession).mockReturnValue({
      mutate: vi.fn(),
      isPending: false,
    } as any);

    renderSessionList();

    // Should show relative time text (date-fns formatDistanceToNow with ja locale)
    const createdLabels = screen.getAllByText(/作成:/);
    expect(createdLabels.length).toBeGreaterThan(0);
    const lastAccessLabels = screen.getAllByText(/最終アクセス:/);
    expect(lastAccessLabels.length).toBeGreaterThan(0);
  });

  it('Test 2: current session shows "現在" badge', () => {
    vi.mocked(useSessions).mockReturnValue({
      data: mockSessions,
      isLoading: false,
      isError: false,
    } as any);
    vi.mocked(useRevokeSession).mockReturnValue({
      mutate: vi.fn(),
      isPending: false,
    } as any);

    renderSessionList();

    expect(screen.getByText('現在')).toBeInTheDocument();
  });

  it('Test 3: current session revoke button is disabled', () => {
    vi.mocked(useSessions).mockReturnValue({
      data: mockSessions,
      isLoading: false,
      isError: false,
    } as any);
    vi.mocked(useRevokeSession).mockReturnValue({
      mutate: vi.fn(),
      isPending: false,
    } as any);

    renderSessionList();

    const revokeButtons = screen.getAllByRole('button', { name: '無効化' });
    // Find buttons - the current session's button should be disabled
    const disabledButton = revokeButtons.find(btn => btn.hasAttribute('disabled'));
    expect(disabledButton).toBeDefined();
  });

  it('Test 4: non-current session revoke button is enabled', () => {
    vi.mocked(useSessions).mockReturnValue({
      data: mockSessions,
      isLoading: false,
      isError: false,
    } as any);
    vi.mocked(useRevokeSession).mockReturnValue({
      mutate: vi.fn(),
      isPending: false,
    } as any);

    renderSessionList();

    const revokeButtons = screen.getAllByRole('button', { name: '無効化' });
    const enabledButton = revokeButtons.find(btn => !btn.hasAttribute('disabled'));
    expect(enabledButton).toBeDefined();
    expect(enabledButton).not.toBeDisabled();
  });

  it('Test 5: clicking revoke button opens confirmation dialog', async () => {
    vi.mocked(useSessions).mockReturnValue({
      data: mockSessions,
      isLoading: false,
      isError: false,
    } as any);
    vi.mocked(useRevokeSession).mockReturnValue({
      mutate: vi.fn(),
      isPending: false,
    } as any);

    const user = userEvent.setup();
    renderSessionList();

    const revokeButtons = screen.getAllByRole('button', { name: '無効化' });
    const enabledButton = revokeButtons.find(btn => !btn.hasAttribute('disabled'));
    await user.click(enabledButton!);

    expect(screen.getByText('セッションの無効化')).toBeInTheDocument();
  });
});
