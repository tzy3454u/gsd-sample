import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router';
import { LoginForm } from './LoginForm';

// Mock useLogin hook
vi.mock('../../hooks/useAuth', () => ({
  useLogin: vi.fn(),
}));

import { useLogin } from '../../hooks/useAuth';

function renderLoginForm(onSuccess = vi.fn()) {
  const queryClient = new QueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <LoginForm onSuccess={onSuccess} />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('LoginForm', () => {
  it('Test 1: renders username and password input fields', () => {
    vi.mocked(useLogin).mockReturnValue({
      mutate: vi.fn(),
      isPending: false,
      error: null,
    } as any);

    renderLoginForm();

    expect(screen.getByLabelText(/ユーザー名/i)).toBeInTheDocument();
    expect(screen.getByLabelText('パスワード')).toBeInTheDocument();
  });

  it('Test 2: shows validation error when username is empty on submit', async () => {
    vi.mocked(useLogin).mockReturnValue({
      mutate: vi.fn(),
      isPending: false,
      error: null,
    } as any);

    const user = userEvent.setup();
    renderLoginForm();

    // Submit with empty fields to trigger validation
    const submitButton = screen.getByRole('button', { name: 'ログイン' });
    await user.click(submitButton);

    expect(await screen.findByText('ユーザー名を入力してください')).toBeInTheDocument();
  });

  it('Test 3: shows validation error when password is empty on submit', async () => {
    vi.mocked(useLogin).mockReturnValue({
      mutate: vi.fn(),
      isPending: false,
      error: null,
    } as any);

    const user = userEvent.setup();
    renderLoginForm();

    // Fill username but leave password empty
    await user.type(screen.getByLabelText(/ユーザー名/i), 'testuser');

    const submitButton = screen.getByRole('button', { name: 'ログイン' });
    await user.click(submitButton);

    expect(await screen.findByText('パスワードを入力してください')).toBeInTheDocument();
  });

  it('Test 4: password field type toggles between password and text when eye icon button is clicked', async () => {
    vi.mocked(useLogin).mockReturnValue({
      mutate: vi.fn(),
      isPending: false,
      error: null,
    } as any);

    const user = userEvent.setup();
    renderLoginForm();

    const passwordInput = screen.getByLabelText('パスワード');
    expect(passwordInput).toHaveAttribute('type', 'password');

    const toggleButton = screen.getByRole('button', { name: /パスワードを表示/i });
    await user.click(toggleButton);

    expect(passwordInput).toHaveAttribute('type', 'text');
    expect(screen.getByRole('button', { name: /パスワードを隠す/i })).toBeInTheDocument();
  });

  it('Test 5: submit button is disabled while mutation is pending', () => {
    vi.mocked(useLogin).mockReturnValue({
      mutate: vi.fn(),
      isPending: true,
      error: null,
    } as any);

    renderLoginForm();

    const submitButton = screen.getByRole('button', { name: /ログイン中/i });
    expect(submitButton).toBeDisabled();
  });

  it('Test 6: displays API error message at the top of the form when login fails', () => {
    const apiError = {
      error: { code: 'AUTH_FAILED', message: 'パスワードが違います' },
    };

    vi.mocked(useLogin).mockReturnValue({
      mutate: vi.fn(),
      isPending: false,
      error: apiError,
    } as any);

    renderLoginForm();

    expect(screen.getByText('パスワードが違います')).toBeInTheDocument();
  });
});
