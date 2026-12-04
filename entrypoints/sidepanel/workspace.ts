import { markdownEditor } from "../../components/markdown-editor";
import { db } from "../../utils/db";
import { el } from "../../utils/dom";
import { renderMarkdown } from "../../utils/markdown";
import {
  addWorkLog,
  changeTicketStatus,
  deleteNote,
  getSavedTicket,
  saveDetectedTicket,
  saveNote,
} from "../../utils/services";
import {
  ACTIVITY_TYPES,
  PERSONAL_STATUSES,
  type ExtractedTicket,
  type Note,
  type PersonalStatus,
  type Ticket,
} from "../../utils/types";

type PanelTab = "overview" | "notes" | "activity";

let tab: PanelTab = "overview";
let editingNoteId: string | undefined;

export async function renderPanel(
  source: ExtractedTicket | undefined,
  refresh: () => Promise<void>,
) {
  const openDashboard = () =>
    void browser.tabs.create({
      url: browser.runtime.getURL("/dashboard.html"),
    });
  const shell = el("main", { className: "sidebar-shell" });
  shell.append(panelHeader(openDashboard));

  if (!source) {
    shell.append(emptyState(openDashboard));
    return shell;
  }

  const saved = await getSavedTicket(source);
  shell.append(await issueWorkspace(source, saved, refresh));
  return shell;
}

function panelHeader(openDashboard: () => void) {
  return el(
    "header",
    { className: "sidebar-header" },
    el(
      "div",
      { className: "sidebar-brand" },
      el("img", {
        src: browser.runtime.getURL("/icons/redtrace-48.png"),
        alt: "",
      }),
      el("span", { text: "RedTrace" }),
    ),
    el(
      "button",
      { className: "dashboard-button", type: "button", onClick: openDashboard },
      "Dashboard",
    ),
  );
}

function emptyState(openDashboard: () => void) {
  return el(
    "section",
    { className: "empty-state" },
    el("h1", { text: "No Redmine issue open" }),
    el("p", {
      text: "Open a Redmine issue in this browser tab. RedTrace reads visible issue details but does not save it until you choose to add it.",
    }),
    el(
      "button",
      { className: "primary-button", type: "button", onClick: openDashboard },
      "Open dashboard",
    ),
  );
}

async function issueWorkspace(
  source: ExtractedTicket,
  saved: Ticket | undefined,
  refresh: () => Promise<void>,
) {
  const ticketId =
    saved?.id ?? `${source.instanceUrl.replace(/\/$/, "")}#${source.issueId}`;
  const [notes, logs] = await Promise.all([
    db.notes.where("ticketId").equals(ticketId).reverse().sortBy("updatedAt"),
    db.workLogs
      .where("ticketId")
      .equals(ticketId)
      .reverse()
      .sortBy("occurredAt"),
  ]);
  const heading = issueHeading(source, saved, refresh);
  const tabs = tabNavigation(refresh);
  const content =
    tab === "overview"
      ? overview(source, saved, notes.length, logs.length, refresh)
      : tab === "notes"
        ? notesTab(source, saved, notes, refresh)
        : activityTab(source, saved, logs, refresh);
  return el("div", {}, heading, tabs, content);
}

function issueHeading(
  source: ExtractedTicket,
  saved: Ticket | undefined,
  refresh: () => Promise<void>,
) {
  const controls = saved
    ? el("span", { className: "saved-badge", text: "Saved" })
    : el(
        "button",
        {
          className: "save-issue-button",
          type: "button",
          onClick: async () => {
            await saveDetectedTicket(source);
            await refresh();
          },
        },
        "Add issue",
      );
  return el(
    "section",
    { className: "issue-heading" },
    el(
      "div",
      { className: "issue-heading-top" },
      el("span", { className: "issue-number", text: `#${source.issueId}` }),
      controls,
    ),
    el("h1", { text: source.subject }),
    el("p", {
      text: `${source.project || "Redmine issue"}${source.redmineStatus ? ` - ${source.redmineStatus}` : ""}`,
    }),
    el(
      "a",
      { href: source.url, target: "_blank", rel: "noreferrer" },
      "Open issue",
    ),
  );
}

function tabNavigation(refresh: () => Promise<void>) {
  const nav = el("nav", {
    className: "panel-tabs",
    "aria-label": "Issue workspace",
  });
  const items: { id: PanelTab; label: string }[] = [
    { id: "overview", label: "Overview" },
    { id: "notes", label: "Notes" },
    { id: "activity", label: "Activity" },
  ];
  for (const item of items) {
    nav.append(
      el(
        "button",
        {
          className: tab === item.id ? "active" : "",
          type: "button",
          onClick: () => {
            tab = item.id;
            void refresh();
          },
        },
        item.label,
      ),
    );
  }
  return nav;
}

function overview(
  source: ExtractedTicket,
  saved: Ticket | undefined,
  noteCount: number,
  logCount: number,
  refresh: () => Promise<void>,
) {
  const select = el("select", {
    value: saved?.personalStatus ?? "To do",
  }) as HTMLSelectElement;
  PERSONAL_STATUSES.forEach((status) =>
    select.append(
      el("option", {
        value: status,
        text: status,
        selected: status === (saved?.personalStatus ?? "To do"),
      }),
    ),
  );
  select.addEventListener("change", async () => {
    const ticket = saved ?? (await saveDetectedTicket(source));
    await changeTicketStatus(ticket.id, select.value as PersonalStatus);
    await refresh();
  });
  return el(
    "section",
    { className: "panel-content" },
    el("label", { className: "field-label" }, "My status", select),
    el(
      "dl",
      { className: "facts" },
      fact("Redmine status", source.redmineStatus || "Not available"),
      fact("Project", source.project || "Not available"),
      fact("Notes", noteCount),
      fact("Activity entries", logCount),
    ),
    el("p", {
      className: "local-notice",
      text: saved
        ? "Private data stays in this browser."
        : "This issue is not saved yet. Adding a note, activity, status, or clicking Add issue will save it.",
    }),
  );
}

function notesTab(
  source: ExtractedTicket,
  saved: Ticket | undefined,
  notes: Note[],
  refresh: () => Promise<void>,
) {
  const activeNote = notes.find((note) => note.id === editingNoteId);
  const content = el("section", { className: "panel-content" });
  const editor = markdownEditor({
    initialValue: activeNote?.body,
    saveLabel: activeNote ? "Save changes" : "Save note",
    onSave: async (body) => {
      const ticket = saved ?? (await saveDetectedTicket(source));
      await saveNote(
        ticket.id,
        {
          body,
          category: activeNote?.category ?? "Note",
          pinned: activeNote?.pinned ?? false,
        },
        activeNote?.id,
      );
      editingNoteId = undefined;
      await refresh();
    },
    onCancel: activeNote
      ? () => {
          editingNoteId = undefined;
          void refresh();
        }
      : undefined,
  });
  content.append(editor);
  if (notes.length) {
    const list = el("div", { className: "item-list" });
    notes.forEach((note) => list.append(noteCard(note, refresh)));
    content.append(list);
  } else
    content.append(
      el("p", {
        className: "empty-copy",
        text: "No private notes for this issue yet.",
      }),
    );
  return content;
}

function activityTab(
  source: ExtractedTicket,
  saved: Ticket | undefined,
  logs: {
    activityType: string;
    description: string;
    occurredAt: string;
    minutes: number;
  }[],
  refresh: () => Promise<void>,
) {
  const type = el("select") as HTMLSelectElement;
  ACTIVITY_TYPES.forEach((activity) =>
    type.append(el("option", { value: activity, text: activity })),
  );
  const description = el("textarea", {
    placeholder: "What happened?",
  }) as HTMLTextAreaElement;
  const minutes = el("input", {
    type: "number",
    min: "0",
    value: "0",
  }) as HTMLInputElement;
  const save = async () => {
    const text = description.value.trim();
    if (!text) return;
    const ticket = saved ?? (await saveDetectedTicket(source));
    await addWorkLog({
      ticketId: ticket.id,
      occurredAt: new Date().toISOString(),
      activityType: type.value,
      description: text,
      minutes: Math.max(0, Number(minutes.value) || 0),
    });
    await refresh();
  };
  const content = el(
    "section",
    { className: "panel-content" },
    el("label", { className: "field-label" }, "Type", type),
    description,
    el(
      "div",
      { className: "activity-actions" },
      el("label", { className: "field-label" }, "Minutes", minutes),
      el(
        "button",
        {
          className: "primary-button",
          type: "button",
          onClick: () => void save(),
        },
        "Add activity",
      ),
    ),
  );
  if (logs.length) {
    const list = el("div", { className: "item-list" });
    logs.forEach((log) =>
      list.append(
        activityCard(
          log.activityType,
          `${new Date(log.occurredAt).toLocaleString()} - ${log.minutes} min`,
          log.description,
        ),
      ),
    );
    content.append(list);
  } else
    content.append(
      el("p", {
        className: "empty-copy",
        text: "No activity has been recorded for this issue.",
      }),
    );
  return content;
}

function activityCard(label: string, timestamp: string, body: string) {
  return el(
    "article",
    { className: "item-card" },
    el("small", { text: `${label} - ${timestamp}` }),
    el("p", { text: body }),
  );
}

function noteCard(note: Note, refresh: () => Promise<void>) {
  return el(
    "article",
    { className: "item-card" },
    el("small", {
      text: `${note.category} - ${new Date(note.updatedAt).toLocaleString()}`,
    }),
    renderMarkdown(note.body),
    el(
      "div",
      { className: "note-actions" },
      el(
        "button",
        {
          className: "secondary-button",
          type: "button",
          onClick: () => {
            editingNoteId = note.id;
            void refresh();
          },
        },
        "Edit",
      ),
      el(
        "button",
        {
          className: "danger-button",
          type: "button",
          onClick: async () => {
            if (!window.confirm("Delete this private note?")) return;
            await deleteNote(note.id);
            if (editingNoteId === note.id) editingNoteId = undefined;
            await refresh();
          },
        },
        "Delete",
      ),
    ),
  );
}

function fact(label: string, value: string | number) {
  return el("div", {}, el("dt", { text: label }), el("dd", { text: value }));
}
