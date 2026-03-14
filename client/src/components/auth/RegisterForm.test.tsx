import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router';
import { RegisterForm } from './RegisterForm';

// Mock useRegister hook
vi.mock('../../hooks/useAuth', () => ({
  useRegister: vi.fn(),
}));

import { useRegister } from '../../hooks/useAuth';

function renderRegisterForm(onSuccess = vi.fn()) {
  const queryClient = new QueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <RegisterForm onSuccess={onSuccess} />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('RegisterForm', () => {
  it('Test 1: renders username, password input fields', () => {
    vi.mocked(useRegister).mockReturnValue({
      mutate: vi.fn(),
      isPending: false,
      error: null,
    } as any);

    renderRegisterForm();

    expect(screen.getByLabelText(/ユーザー名/i)).toBeInTheDocument();
    expect(screen.getByLabelText('パスワード')).toBeInTheDocument();
  });

  it('Test 2: shows validation error for username not starting with letter', async () => {
    vi.mocked(useRegister).mockReturnValue({
      mutate: vi.fn(),
      isPending: false,
      error: null,
    } as any);

    const user = userEvent.setup();
    renderRegisterForm();

    const usernameInput = screen.getByLabelText(/ユーザー名/i);
    await user.type(usernameInput, '123user');
    await user.tab();

    expect(
      await screen.findByText(/ユーザー名は英字で始まり/i)
    ).toBeInTheDocument();
  });

  it('Test 3: shows validation error when password lacks a digit', async () => {
    vi.mocked(useRegister).mockReturnValue({
      mutate: vi.fn(),
      isPending: false,
      error: null,
    } as any);

    const user = userEvent.setup();
    renderRegisterForm();

    const passwordInput = screen.getByLabelText('パスワード');
    await user.type(passwordInput, 'onlyletters');
    await user.tab();

    expect(
      await screen.findByText(/パスワードには数字を1文字以上含めてください/i)
    ).toBeInTheDocument();
  });

  it('Test 4: password field has show/hide toggle', async () => {
    vi.mocked(useRegister).mockReturnValue({
      mutate: vi.fn(),
      isPending: false,
      error: null,
    } as any);

    const user = userEvent.setup();
    renderRegisterForm();

    const passwordInput = screen.getByLabelText('パスワード');
    expect(passwordInput).toHaveAttribute('type', 'password');

    const toggleButton = screen.getByRole('button', { name: /パスワードを表示/i });
    await user.click(toggleButton);

    expect(passwordInput).toHaveAttribute('type', 'text');
    expect(screen.getByRole('button', { name: /パスワードを隠す/i })).toBeInTheDocument();
  });
});
