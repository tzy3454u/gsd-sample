import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { MemoryRouter, Routes, Route } from 'react-router';
import { ProtectedRoute } from './ProtectedRoute';

// Mock useAuth hook
vi.mock('../hooks/useAuth', () => ({
  useAuth: vi.fn(),
}));

import { useAuth } from '../hooks/useAuth';

function renderProtectedRoute(initialEntries = ['/']) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <Routes>
        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<div>Protected Content</div>} />
        </Route>
        <Route path="/login" element={<div>Login Page</div>} />
      </Routes>
    </MemoryRouter>
  );
}

describe('ProtectedRoute', () => {
  it('Test 1: renders loading spinner when auth is loading', () => {
    vi.mocked(useAuth).mockReturnValue({
      user: undefined,
      isLoading: true,
      isAuthenticated: false,
    });

    renderProtectedRoute();

    // Spinner is an animate-spin div, not text content
    const spinner = document.querySelector('.animate-spin');
    expect(spinner).toBeInTheDocument();
  });

  it('Test 2: redirects to /login when user is null', () => {
    vi.mocked(useAuth).mockReturnValue({
      user: null,
      isLoading: false,
      isAuthenticated: false,
    });

    renderProtectedRoute();

    expect(screen.getByText('Login Page')).toBeInTheDocument();
  });

  it('Test 3: renders children (Outlet) when user is authenticated', () => {
    vi.mocked(useAuth).mockReturnValue({
      user: { id: 1, username: 'testuser' },
      isLoading: false,
      isAuthenticated: true,
    });

    renderProtectedRoute();

    expect(screen.getByText('Protected Content')).toBeInTheDocument();
  });
});
