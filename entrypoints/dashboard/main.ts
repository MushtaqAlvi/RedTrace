import "../../assets/dashboard.css";
import { db } from "../../utils/db";
import { el } from "../../utils/dom";
import { initializeWorkspace } from "../../utils/persistence";
import type { Note, Ticket, Todo, WorkLog } from "../../utils/types";
import { activityView } from "./views/activity";
import { backupView } from "./views/backup";
import { issuesView } from "./views/issues";
import { notesView } from "./views/notes";
import { overviewView } from "./views/overview";
import { todosView } from "./views/todos";

type View = "overview" | "tickets" | "activity" | "notes" | "todos" | "backup";

const root = document.getElementById("root")!;
let view: View = "overview";

const navigation: { id: View; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "tickets", label: "Issues" },
  { id: "activity", label: "Activity" },
  { id: "notes", label: "Notes" },
  { id: "todos", label: "To-do list" },
  { id: "backup", label: "Backup & restore" },
];

async function renderApp() {
  const shell = el("div", { className: "app-shell" });
  const content = el("main", { className: "dash" });
  const title = el("h1");
  content.append(
    el(
      "header",
      { className: "dash-head" },
      el(
        "div",
        {},
        title,
        el("p", { text: "Your private Redmine workspace." }),
      ),
    ),
  );
  shell.append(sidebar(), content);
  root.replaceChildren(shell);
  await renderView(content, title);
}

async function renderView(content: HTMLElement, title: HTMLElement) {
  title.textContent = navigation.find((item) => item.id === view)!.label;
  const [tickets, logs, notes, todos] = await Promise.all([
    db.tickets.orderBy("modifiedLocalAt").reverse().toArray(),
    db.workLogs.orderBy("occurredAt").reverse().toArray(),
    db.notes.orderBy("updatedAt").reverse().toArray(),
    db.todos.orderBy("updatedAt").reverse().toArray(),
  ]);
  content.append(viewContent(tickets, logs, notes, todos));
}

function sidebar() {
  const sidebar = el("aside");
  const brand = el(
    "div",
    { className: "brand" },
    el("img", {
      src: browser.runtime.getURL("/icons/redtrace-48.png"),
      alt: "RedTrace",
    }),
    el("div", {}, "RedTrace", el("small", { text: "LOCAL REDMINE WORKSPACE" })),
  );
  const nav = el("nav");
  navigation.forEach((item) =>
    nav.append(
      el(
        "button",
        {
          className: item.id === view ? "selected" : "",
          type: "button",
          onClick: () => {
            view = item.id;
            void renderApp();
          },
        },
        item.label,
      ),
    ),
  );
  sidebar.append(
    brand,
    nav,
    el(
      "div",
      { className: "privacy" },
      el(
        "span",
        {},
        "Local only",
        el("small", { text: "Nothing is sent to Redmine" }),
      ),
    ),
    el(
      "a",
      {
        className: "project-link",
        href: "https://github.com/MushtaqAlvi/RedTrace",
        target: "_blank",
        rel: "noreferrer",
      },
      "Open source on GitHub",
    ),
  );
  return sidebar;
}

function viewContent(
  tickets: Ticket[],
  logs: WorkLog[],
  notes: Note[],
  todos: Todo[],
) {
  const refresh = async () => renderApp();
  if (view === "tickets") return issuesView(tickets, refresh);
  if (view === "activity") return activityView(logs, tickets);
  if (view === "notes") return notesView(notes, tickets, refresh);
  if (view === "todos") return todosView(todos, refresh);
  if (view === "backup") return backupView();
  return overviewView(tickets, logs, notes, todos);
}

void initializeWorkspace().then(renderApp).catch(renderApp);
