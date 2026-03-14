import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { TodoCreateInput } from './TodoCreateInput';

vi.mock('../../hooks/useTodos', () => ({
  useCreateTodo: vi.fn(),
}));

import { useCreateTodo } from '../../hooks/useTodos';

describe('TodoCreateInput', () => {
  it('Test 1: renders input field', () => {
    vi.mocked(useCreateTodo).mockReturnValue({
      mutate: vi.fn(),
      isPending: false,
    } as any);

    render(<TodoCreateInput />);

    expect(screen.getByPlaceholderText('新しいTodoを追加...')).toBeInTheDocument();
  });

  it('Test 2: pressing Enter with value calls mutate', async () => {
    const mockMutate = vi.fn();
    vi.mocked(useCreateTodo).mockReturnValue({
      mutate: mockMutate,
      isPending: false,
    } as any);

    const user = userEvent.setup();
    render(<TodoCreateInput />);

    const input = screen.getByPlaceholderText('新しいTodoを追加...');
    await user.type(input, 'Buy milk');
    await user.keyboard('{Enter}');

    expect(mockMutate).toHaveBeenCalledWith(
      { title: 'Buy milk' },
      expect.any(Object)
    );
  });

  it('Test 3: pressing Enter with empty value does not call mutate', async () => {
    const mockMutate = vi.fn();
    vi.mocked(useCreateTodo).mockReturnValue({
      mutate: mockMutate,
      isPending: false,
    } as any);

    const user = userEvent.setup();
    render(<TodoCreateInput />);

    const input = screen.getByPlaceholderText('新しいTodoを追加...');
    await user.click(input);
    await user.keyboard('{Enter}');

    expect(mockMutate).not.toHaveBeenCalled();
  });

  it('Test 4: input is cleared after successful Enter', async () => {
    let successCallback: (() => void) | undefined;
    const mockMutate = vi.fn((_, opts) => {
      successCallback = opts?.onSuccess;
    });
    vi.mocked(useCreateTodo).mockReturnValue({
      mutate: mockMutate,
      isPending: false,
    } as any);

    const user = userEvent.setup();
    render(<TodoCreateInput />);

    const input = screen.getByPlaceholderText('新しいTodoを追加...');
    await user.type(input, 'Task to clear');
    await user.keyboard('{Enter}');

    // Simulate successful mutation
    successCallback?.();

    expect((input as HTMLInputElement).value).toBe('');
  });
});
