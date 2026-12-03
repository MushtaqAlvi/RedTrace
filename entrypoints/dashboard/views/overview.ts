import { el } from "../../../utils/dom";
import type { Note, Ticket, Todo, WorkLog } from "../../../utils/types";

export function overviewView(
  tickets: Ticket[],
  logs: WorkLog[],
  notes: Note[],
  todos: Todo[],
) {
  const stats = el(
    "section",
    { className: "stat-grid" },
    stat("Saved issues", tickets.length),
    stat(
      "In progress",
      tickets.filter((ticket) => ticket.personalStatus === "In progress")
        .length,
    ),
    stat("Open to-dos", todos.filter((todo) => !todo.completed).length),
    stat("Activity entries", logs.length),
  );
  const recent = el(
    "section",
    { className: "panel" },
    el("h2", { text: "Recently updated issues" }),
  );
  if (tickets.length)
    tickets.slice(0, 6).forEach((ticket) => recent.append(ticketRow(ticket)));
  else
    recent.append(
      el("p", {
        className: "muted",
        text: "No issues saved yet. Add an issue from the RedTrace panel or the Issues screen.",
      }),
    );
  const metrics = el(
    "section",
    { className: "panel" },
    el("h2", { text: "Workspace activity" }),
    metric(notes.length, "Private notes"),
    metric(
      `${logs.reduce((total, log) => total + log.minutes, 0)} min`,
      "Recorded time",
    ),
    metric(todos.filter((todo) => todo.completed).length, "Completed to-dos"),
  );
  return el(
    "div",
    { className: "view-content" },
    stats,
    el("section", { className: "dashboard-grid" }, recent, metrics),
  );
}

function stat(label: string, value: string | number) {
  return el(
    "div",
    { className: "stat" },
    el("span", { text: label }),
    el("strong", { text: value }),
  );
}

function metric(value: string | number, label: string) {
  return el(
    "div",
    { className: "metric" },
    el("strong", { text: value }),
    el("span", { text: label }),
  );
}

function ticketRow(ticket: Ticket) {
  return el(
    "div",
    { className: "ticket-row" },
    el(
      "div",
      {},
      el("strong", { text: `#${ticket.issueId} - ${ticket.subject}` }),
      el("span", {
        text: `${ticket.project || "No project"} - updated ${new Date(ticket.modifiedLocalAt).toLocaleDateString()}`,
      }),
    ),
    el("em", { text: ticket.personalStatus }),
  );
}
