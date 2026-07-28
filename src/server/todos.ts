import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { Todos } from "../backend/schema.ts";
import { getDb } from "../db.ts";

export type Todo = typeof Todos.$inferSelect;

export const getTodos = createServerFn({ method: "GET" }).handler(() =>
  getDb().select().from(Todos).orderBy(Todos.id),
);

export const createTodo = createServerFn({ method: "POST" })
  .validator((payload: unknown): { text: string } => {
    const text = (payload as { text?: unknown } | null)?.text;
    if (typeof text !== "string" || text.trim().length === 0) {
      throw new Error("text is required");
    }
    return { text: text.trim() };
  })
  .handler(async ({ data }) => {
    const [row] = await getDb()
      .insert(Todos)
      .values({ text: data.text })
      .returning();
    return row;
  });

export const toggleTodo = createServerFn({ method: "POST" })
  .validator((payload: unknown): { id: number; done: boolean } => {
    const { id, done } = (payload ?? {}) as { id?: unknown; done?: unknown };
    if (typeof id !== "number" || typeof done !== "boolean") {
      throw new Error("id (number) and done (boolean) are required");
    }
    return { id, done };
  })
  .handler(async ({ data }) => {
    const [row] = await getDb()
      .update(Todos)
      .set({ done: data.done })
      .where(eq(Todos.id, data.id))
      .returning();
    if (!row) throw new Error(`Todo ${data.id} not found`);
    return row;
  });

export const deleteTodo = createServerFn({ method: "POST" })
  .validator((payload: unknown): { id: number } => {
    const id = (payload as { id?: unknown } | null)?.id;
    if (typeof id !== "number") throw new Error("id is required");
    return { id };
  })
  .handler(async ({ data }) => {
    const [row] = await getDb()
      .delete(Todos)
      .where(eq(Todos.id, data.id))
      .returning();
    if (!row) throw new Error(`Todo ${data.id} not found`);
    return row.id;
  });
