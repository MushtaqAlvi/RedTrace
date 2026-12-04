// @vitest-environment jsdom

import { describe, expect, it } from "vitest";
import { issuesView } from "../entrypoints/dashboard/views/issues";
import { notesView } from "../entrypoints/dashboard/views/notes";
import type { Note, Ticket } from "../utils/types";

const ticket = (issueId: number, subject: string): Ticket => ({
  id: `https://redmine.example.com#${issueId}`,
  instanceUrl: "https://redmine.example.com",
  issueId,
  subject,
  url: `https://redmine.example.com/issues/${issueId}`,
  personalStatus: "To do",
  tags: [],
  createdLocalAt: "2026-01-01T00:00:00.000Z",
  modifiedLocalAt: "2026-01-01T00:00:00.000Z",
});

describe("dashboard filters", () => {
  it("keeps the issue search focused while changing only its result list", () => {
    const view = issuesView(
      [ticket(101, "First issue"), ticket(202, "Second issue")],
      async () => undefined,
    );
    document.body.append(view);
    const input = view.querySelector<HTMLInputElement>(".issue-search-input")!;
    input.focus();
    input.value = "202";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    expect(document.activeElement).toBe(input);
    expect(view.querySelector(".issues-results")?.textContent).toContain(
      "Second issue",
    );
    expect(view.querySelector(".issues-results")?.textContent).not.toContain(
      "First issue",
    );
  });

  it("selects matching issues and enables the bulk delete action", () => {
    const view = issuesView(
      [ticket(101, "First issue"), ticket(202, "Second issue")],
      async () => undefined,
    );
    document.body.append(view);
    const checkboxes = [
      ...view.querySelectorAll<HTMLInputElement>('input[type="checkbox"]'),
    ];
    const selectAll = checkboxes[0]!;
    const firstIssue = checkboxes[1]!;
    const bulkDelete = view.querySelector<HTMLButtonElement>(
      ".bulk-actions .danger-button",
    )!;

    expect(bulkDelete.disabled).toBe(true);
    firstIssue.checked = true;
    firstIssue.dispatchEvent(new Event("change", { bubbles: true }));
    expect(bulkDelete.disabled).toBe(false);
    expect(view.querySelector(".selection-count")?.textContent).toBe(
      "1 selected",
    );

    selectAll.checked = true;
    selectAll.dispatchEvent(new Event("change", { bubbles: true }));
    expect(view.querySelector(".selection-count")?.textContent).toBe(
      "2 selected",
    );
  });

  it("filters notes by both note text and saved ticket ID", () => {
    const first = ticket(101, "First issue");
    const second = ticket(202, "Second issue");
    const notes: Note[] = [
      {
        id: "note-1",
        ticketId: first.id,
        body: "Need API review",
        category: "Note",
        pinned: false,
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
      {
        id: "note-2",
        ticketId: second.id,
        body: "Prepare demo",
        category: "Note",
        pinned: false,
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
    ];
    const view = notesView(notes, [first, second], async () => undefined);
    document.body.append(view);
    const inputs = [...view.querySelectorAll<HTMLInputElement>("input")];
    const text = inputs[0]!;
    const issue = inputs[1]!;
    text.value = "demo";
    issue.value = "202";
    text.dispatchEvent(new Event("input", { bubbles: true }));
    issue.dispatchEvent(new Event("input", { bubbles: true }));
    expect(view.textContent).toContain("Prepare demo");
    expect(view.textContent).not.toContain("Need API review");
  });
});
