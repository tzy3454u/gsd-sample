import { TodoCreateInput } from '../components/todo/TodoCreateInput';
import { TodoList } from '../components/todo/TodoList';
import { TodoEditModal } from '../components/todo/TodoEditModal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { useUiStore } from '../stores/uiStore';
import { useDeleteTodo } from '../hooks/useTodos';

export function DashboardPage() {
  const editTodoId = useUiStore((s) => s.editTodoId);
  const setEditTodoId = useUiStore((s) => s.setEditTodoId);
  const deleteTodoId = useUiStore((s) => s.deleteTodoId);
  const setDeleteTodoId = useUiStore((s) => s.setDeleteTodoId);
  const deleteTodo = useDeleteTodo();

  return (
    <div className="p-6 space-y-4">
      <h1 className="text-2xl font-bold text-gray-800">Todo</h1>
      <TodoCreateInput />
      <TodoList />
      <TodoEditModal
        todoId={editTodoId}
        onClose={() => setEditTodoId(null)}
        onDelete={(id) => setDeleteTodoId(id)}
      />
      <ConfirmDialog
        open={deleteTodoId !== null}
        title="Todoの削除"
        message="このTodoを削除しますか？この操作は取り消せません。"
        confirmLabel="削除"
        onConfirm={() => {
          deleteTodo.mutate(deleteTodoId!, {
            onSuccess: () => {
              setDeleteTodoId(null);
              setEditTodoId(null);
            },
          });
        }}
        onCancel={() => setDeleteTodoId(null)}
        loading={deleteTodo.isPending}
      />
    </div>
  );
}
