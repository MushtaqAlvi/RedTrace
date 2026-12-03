import { el } from "../../../utils/dom";
import { createTodo, deleteTodo, updateTodo } from "../../../utils/services";
import type { Todo } from "../../../utils/types";

type Refresh = () => Promise<void>;

export function todosView(todos: Todo[], refresh: Refresh) {
  const form = todoCreateForm(refresh);
  const list = el("div", { className: "todo-list" });
  if (todos.length)
    todos.forEach((todo) => list.append(todoRow(todo, refresh)));
  else
    list.append(el("p", { className: "muted", text: "No to-do items yet." }));
  return el(
    "section",
    { className: "todo-workspace" },
    form,
    el(
      "section",
      { className: "panel" },
      el("h2", { text: "To-do list" }),
      list,
    ),
  );
}

function todoCreateForm(refresh: Refresh) {
  const form = el("form", {
    className: "panel todo-create-form",
  }) as HTMLFormElement;
  const title = el("input", {
    placeholder: "What needs to be done?",
    required: true,
  }) as HTMLInputElement;
  const description = el("textarea", {
    placeholder: "Optional details",
  }) as HTMLTextAreaElement;
  form.append(
    el("h2", { text: "Add to-do" }),
    el("label", { className: "field-label" }, "Title", title),
    el("label", { className: "field-label" }, "Details", description),
    el("button", { type: "submit" }, "Add to-do"),
  );
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!title.value.trim()) return;
    await createTodo({ title: title.value, description: description.value });
    await refresh();
  });
  return form;
}

function todoRow(todo: Todo, refresh: Refresh) {
  const checked = el("input", {
    type: "checkbox",
    checked: todo.completed,
    "aria-label": `Mark ${todo.title} complete`,
  }) as HTMLInputElement;
  checked.addEventListener("change", async () => {
    await updateTodo(todo.id, {
      title: todo.title,
      description: todo.description,
      completed: checked.checked,
    });
    await refresh();
  });
  const details = el("details", { className: "edit-details" });
  const editForm = el("form", { className: "edit-form" }) as HTMLFormElement;
  const title = el("input", {
    value: todo.title,
    required: true,
  }) as HTMLInputElement;
  const description = el("textarea", {
    text: todo.description,
  }) as HTMLTextAreaElement;
  editForm.append(
    el("label", { className: "field-label" }, "Title", title),
    el("label", { className: "field-label" }, "Details", description),
    el("button", { type: "submit" }, "Save to-do"),
  );
  editForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    await updateTodo(todo.id, {
      title: title.value,
      description: description.value,
      completed: todo.completed,
    });
    await refresh();
  });
  details.append(el("summary", { text: "Edit" }), editForm);
  const remove = el(
    "button",
    {
      className: "danger-button",
      type: "button",
      onClick: async () => {
        if (!window.confirm(`Delete to-do \"${todo.title}\"?`)) return;
        await deleteTodo(todo.id);
        await refresh();
      },
    },
    "Delete",
  );
  return el(
    "article",
    { className: `todo-row${todo.completed ? " completed" : ""}` },
    checked,
    el(
      "div",
      { className: "todo-copy" },
      el("strong", { text: todo.title }),
      todo.description ? el("p", { text: todo.description }) : null,
    ),
    el("div", { className: "row-actions" }, details, remove),
  );
}
