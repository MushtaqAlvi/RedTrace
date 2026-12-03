import { el } from "../../../utils/dom";
import type { Note, Ticket } from "../../../utils/types";

export function notesView(notes: Note[], tickets: Ticket[]) {
  const ticketNames = new Map(
    tickets.map((ticket) => [
      ticket.id,
      `#${ticket.issueId} ${ticket.subject}`,
    ]),
  );
  const ticketIds = new Map(
    tickets.map((ticket) => [ticket.id, String(ticket.issueId)]),
  );
  const textFilter = el("input", {
    type: "search",
    placeholder: "Note text contains...",
    "aria-label": "Search note text",
  }) as HTMLInputElement;
  const ticketFilter = el("input", {
    type: "search",
    inputmode: "numeric",
    placeholder: "Ticket ID...",
    "aria-label": "Search by ticket ID",
  }) as HTMLInputElement;
  const count = el("p", { className: "results-count" });
  const list = el("div", { className: "notes-results" });

  const updateResults = () => {
    const bodyQuery = textFilter.value.trim().toLowerCase();
    const ticketQuery = ticketFilter.value.trim().toLowerCase();
    const matches = notes.filter(
      (note) =>
        note.body.toLowerCase().includes(bodyQuery) &&
        (ticketIds.get(note.ticketId) ?? "").includes(ticketQuery),
    );
    count.textContent = `${matches.length} ${matches.length === 1 ? "note" : "notes"}`;
    list.replaceChildren(
      ...(matches.length
        ? matches.map((note) =>
            noteCard(note, ticketNames.get(note.ticketId) || "Removed issue"),
          )
        : [
            el("p", {
              className: "muted",
              text: "No notes match these filters.",
            }),
          ]),
    );
  };
  textFilter.addEventListener("input", updateResults);
  ticketFilter.addEventListener("input", updateResults);
  updateResults();

  return el(
    "section",
    { className: "panel notes-workspace" },
    el("h2", { text: "Search private notes" }),
    el("div", { className: "note-filter-row" }, textFilter, ticketFilter),
    count,
    list,
  );
}

function noteCard(note: Note, ticketName: string) {
  return el(
    "article",
    { className: "note" },
    el("small", {
      text: `${ticketName} - ${note.category} - ${new Date(note.updatedAt).toLocaleString()}`,
    }),
    el("p", { text: note.body }),
  );
}
