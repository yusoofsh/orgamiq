import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import type { Todo } from "../server/todos.ts";
import {
  createTodo,
  deleteTodo,
  getTodos,
  toggleTodo,
} from "../server/todos.ts";

export const Route = createFileRoute("/")({
  loader: () => getTodos(),
  component: Home,
});

function Home() {
  const serverTodos = Route.useLoaderData();
  const router = useRouter();
  // Optimistic local copy: mutations update it instantly, and it re-syncs
  // whenever the loader refetches after `router.invalidate()`.
  const [todos, setTodos] = useState(serverTodos);
  useEffect(() => setTodos(serverTodos), [serverTodos]);
  const refresh = () => router.invalidate();

  const onAdd = async (text: string) => {
    setTodos((list) => [
      ...list,
      { id: -Date.now(), text, done: false, createdAt: new Date() },
    ]);
    try {
      await createTodo({ data: { text } });
    } catch (cause) {
      console.error("createTodo failed:", cause);
    }
    refresh();
  };

  const onToggle = async (todo: Todo) => {
    setTodos((list) =>
      list.map((t) => (t.id === todo.id ? { ...t, done: !t.done } : t)),
    );
    try {
      await toggleTodo({ data: { id: todo.id, done: !todo.done } });
    } catch (cause) {
      console.error("toggleTodo failed:", cause);
      refresh();
    }
  };

  const onDelete = async (todo: Todo) => {
    setTodos((list) => list.filter((t) => t.id !== todo.id));
    try {
      await deleteTodo({ data: { id: todo.id } });
    } catch (cause) {
      console.error("deleteTodo failed:", cause);
      refresh();
    }
  };

  return (
    <main style={{ maxWidth: 540, margin: "0 auto", padding: "3rem 1.25rem" }}>
      <h1 style={{ marginTop: 0, fontSize: "1.75rem" }}>Todos</h1>
      <TodoForm onAdd={onAdd} />
      {todos.length === 0 ? (
        <p style={{ color: "#64748b" }}>No todos yet.</p>
      ) : (
        <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
          {todos.map((todo) => (
            <li
              key={todo.id}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.75rem",
                padding: "0.625rem 0",
                borderBottom: "1px solid #e2e8f0",
              }}
            >
              <input
                type="checkbox"
                checked={todo.done}
                onChange={() => onToggle(todo)}
              />
              <span
                style={{
                  flex: 1,
                  textDecoration: todo.done ? "line-through" : "none",
                  color: todo.done ? "#94a3b8" : "inherit",
                }}
              >
                {todo.text}
              </span>
              <button
                type="button"
                onClick={() => onDelete(todo)}
                style={{
                  border: "none",
                  background: "none",
                  color: "#ef4444",
                  cursor: "pointer",
                }}
              >
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}

function TodoForm(props: Readonly<{ onAdd: (text: string) => void }>) {
  const [text, setText] = useState("");

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const value = text.trim();
        if (!value) return;
        props.onAdd(value);
        setText("");
      }}
      style={{ display: "flex", gap: "0.5rem", marginBottom: "1.25rem" }}
    >
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="What needs to be done?"
        style={{
          flex: 1,
          padding: "0.5rem 0.75rem",
          border: "1px solid #cbd5e1",
          borderRadius: 6,
          fontSize: "1rem",
        }}
      />
      <button
        type="submit"
        style={{
          padding: "0.5rem 1rem",
          border: "none",
          borderRadius: 6,
          background: "#0f172a",
          color: "#fff",
          cursor: "pointer",
        }}
      >
        Add
      </button>
    </form>
  );
}
