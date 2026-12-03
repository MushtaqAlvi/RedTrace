import { el } from "../../../utils/dom";
import {
  createTicket,
  deleteTicket,
  deleteTickets,
  updateTicket,
} from "../../../utils/services";
import {
  PERSONAL_STATUSES,
  type PersonalStatus,
  type Ticket,
} from "../../../utils/types";

type Refresh = () => Promise<void>;

export function issuesView(tickets: Ticket[], refresh: Refresh) {
  const shell = el("section", { className: "issues-workspace" });
  const selectedIds = new Set<string>();
  const filter = el("input", {
    className: "issue-search-input",
    type: "search",
    placeholder: "Search saved issues by ID, subject, project, or status",
    "aria-label": "Search saved issues",
  }) as HTMLInputElement;
  const results = el("div", { className: "issues-results" });
  const count = el("p", { className: "results-count" });
  const selectAll = el("input", {
    className: "select-all-issues",
    type: "checkbox",
    "aria-label": "Select all matching issues",
  }) as HTMLInputElement;
  const selectionCount = el("span", { className: "selection-count" });
  const deleteSelected = el(
    "button",
    {
      className: "danger-button",
      type: "button",
      disabled: true,
      onClick: async () => {
        const selected = [...selectedIds];
        if (!selected.length) return;
        if (
          !window.confirm(
            `Delete ${selected.length} selected ${selected.length === 1 ? "issue" : "issues"} and their local notes and activity?`,
          )
        ) {
          return;
        }
        await deleteTickets(selected);
        selectedIds.clear();
        await refresh();
      },
    },
    "Delete selected",
  ) as HTMLButtonElement;

  const updateSelectionControls = (matches: Ticket[]) => {
    const selectedMatches = matches.filter((ticket) =>
      selectedIds.has(ticket.id),
    );
    selectAll.checked =
      matches.length > 0 && selectedMatches.length === matches.length;
    selectAll.indeterminate = selectedMatches.length > 0 && !selectAll.checked;
    selectAll.disabled = matches.length === 0;
    deleteSelected.disabled = selectedIds.size === 0;
    selectionCount.textContent = selectedIds.size
      ? `${selectedIds.size} selected`
      : "None selected";
  };

  const updateResults = () => {
    const query = filter.value.trim().toLowerCase();
    const matches = tickets.filter((ticket) =>
      searchableTicket(ticket).includes(query),
    );
    count.textContent = `${matches.length} saved ${matches.length === 1 ? "issue" : "issues"}`;
    updateSelectionControls(matches);
    results.replaceChildren(
      ...(matches.length
        ? matches.map((ticket) =>
            issueRow(ticket, selectedIds, updateResults, refresh),
          )
        : [el("p", { className: "muted", text: "No matching saved issues." })]),
    );
  };
  selectAll.addEventListener("change", () => {
    const query = filter.value.trim().toLowerCase();
    const matches = tickets.filter((ticket) =>
      searchableTicket(ticket).includes(query),
    );
    matches.forEach((ticket) => {
      if (selectAll.checked) selectedIds.add(ticket.id);
      else selectedIds.delete(ticket.id);
    });
    updateResults();
  });
  filter.addEventListener("input", updateResults);
  updateResults();

  shell.append(
    el(
      "div",
      { className: "issue-filter-sticky" },
      filter,
      count,
      el(
        "div",
        { className: "bulk-actions" },
        el(
          "label",
          { className: "select-all-label" },
          selectAll,
          "Select matching",
        ),
        selectionCount,
        deleteSelected,
      ),
    ),
    issueCreateForm(refresh),
    results,
  );
  return shell;
}

function issueCreateForm(refresh: Refresh) {
  const details = el("details", { className: "issue-create-details" });
  const form = el("form", {
    className: "panel issue-create-form",
  }) as HTMLFormElement;
  const instanceUrl = input("Redmine URL", "https://redmine.example.com");
  const issueId = input("Ticket ID", "123", "number");
  const subject = input("Subject", "Issue subject");
  const url = input("Issue URL", "https://redmine.example.com/issues/123");
  const project = input("Project", "Optional");
  const status = input("Redmine status", "Optional");
  const message = el("p", { className: "form-message", hidden: true });
  form.append(
    el("h2", { text: "Add saved issue" }),
    el("p", {
      className: "muted",
      text: "Use this for an issue you want to track without opening its Redmine page.",
    }),
    el(
      "div",
      { className: "form-grid" },
      instanceUrl.wrap,
      issueId.wrap,
      subject.wrap,
      url.wrap,
      project.wrap,
      status.wrap,
    ),
    message,
    el("button", { type: "submit" }, "Add issue"),
  );
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    try {
      await createTicket({
        instanceUrl: instanceUrl.control.value,
        issueId: Number(issueId.control.value),
        subject: subject.control.value,
        url: url.control.value,
        project: project.control.value,
        redmineStatus: status.control.value,
        personalStatus: "To do",
        tags: [],
      });
      form.reset();
      await refresh();
    } catch (error) {
      message.textContent =
        error instanceof Error ? error.message : "Could not add the issue.";
      message.removeAttribute("hidden");
    }
  });
  details.append(el("summary", { text: "Add issue manually" }), form);
  return details;
}

function issueRow(
  ticket: Ticket,
  selectedIds: Set<string>,
  updateResults: () => void,
  refresh: Refresh,
) {
  const checkbox = el("input", {
    className: "issue-select-checkbox",
    type: "checkbox",
    checked: selectedIds.has(ticket.id),
    "aria-label": `Select #${ticket.issueId}`,
  }) as HTMLInputElement;
  checkbox.addEventListener("change", () => {
    if (checkbox.checked) selectedIds.add(ticket.id);
    else selectedIds.delete(ticket.id);
    updateResults();
  });
  const row = el(
    "article",
    { className: "issue-row" },
    checkbox,
    el(
      "div",
      { className: "issue-row-summary" },
      el("a", {
        href: ticket.url,
        target: "_blank",
        rel: "noreferrer",
        text: `#${ticket.issueId}`,
      }),
      el("strong", { text: ticket.subject }),
      el("span", {
        text: `${ticket.project || "No project"} - ${ticket.redmineStatus || "No Redmine status"}`,
      }),
    ),
    el("span", { className: "pill", text: ticket.personalStatus }),
  );
  const actions = el("div", { className: "row-actions" });
  const edit = editIssueForm(ticket, refresh);
  const deleteButton = el(
    "button",
    {
      className: "danger-button",
      type: "button",
      onClick: async () => {
        if (
          !window.confirm(
            `Delete #${ticket.issueId} and its local notes and activity?`,
          )
        )
          return;
        await deleteTicket(ticket.id);
        await refresh();
      },
    },
    "Delete",
  );
  actions.append(edit, deleteButton);
  row.append(actions);
  return row;
}

function editIssueForm(ticket: Ticket, refresh: Refresh) {
  const details = el("details", { className: "edit-details" });
  const form = el("form", { className: "edit-form" }) as HTMLFormElement;
  const instanceUrl = input("Redmine URL", "", "url", ticket.instanceUrl);
  const issueId = input("Ticket ID", "", "number", String(ticket.issueId));
  const subject = input("Subject", "", "text", ticket.subject);
  const url = input("Issue URL", "", "url", ticket.url);
  const project = input("Project", "", "text", ticket.project || "");
  const redmineStatus = input(
    "Redmine status",
    "",
    "text",
    ticket.redmineStatus || "",
  );
  const tags = input("Tags", "Comma separated", "text", ticket.tags.join(", "));
  const status = el("select") as HTMLSelectElement;
  PERSONAL_STATUSES.forEach((value) =>
    status.append(
      el("option", {
        value,
        text: value,
        selected: value === ticket.personalStatus,
      }),
    ),
  );
  form.append(
    el(
      "div",
      { className: "form-grid" },
      instanceUrl.wrap,
      issueId.wrap,
      subject.wrap,
      url.wrap,
      project.wrap,
      redmineStatus.wrap,
      tags.wrap,
      el("label", { className: "field-label" }, "My status", status),
    ),
    el("button", { type: "submit" }, "Save changes"),
  );
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    await updateTicket(ticket.id, {
      instanceUrl: instanceUrl.control.value,
      issueId: Number(issueId.control.value),
      subject: subject.control.value,
      url: url.control.value,
      project: project.control.value,
      redmineStatus: redmineStatus.control.value,
      personalStatus: status.value as PersonalStatus,
      tags: tags.control.value.split(","),
    });
    await refresh();
  });
  details.append(el("summary", { text: "Edit" }), form);
  return details;
}

function input(label: string, placeholder: string, type = "text", value = "") {
  const control = el("input", {
    type,
    placeholder,
    value,
    required:
      label === "Redmine URL" ||
      label === "Ticket ID" ||
      label === "Subject" ||
      label === "Issue URL",
  }) as HTMLInputElement;
  return {
    control,
    wrap: el("label", { className: "field-label" }, label, control),
  };
}

function searchableTicket(ticket: Ticket) {
  return `${ticket.issueId} ${ticket.subject} ${ticket.project ?? ""} ${ticket.redmineStatus ?? ""} ${ticket.personalStatus} ${ticket.tags.join(" ")}`.toLowerCase();
}
