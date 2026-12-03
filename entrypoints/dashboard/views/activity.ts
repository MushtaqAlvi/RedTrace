import { el } from "../../../utils/dom";
import type { Ticket, WorkLog } from "../../../utils/types";

export function activityView(logs: WorkLog[], tickets: Ticket[]) {
  const ticketNames = new Map(
    tickets.map((ticket) => [
      ticket.id,
      `#${ticket.issueId} ${ticket.subject}`,
    ]),
  );
  const panel = el("section", { className: "panel activity-workspace" });
  logs.forEach((log) =>
    panel.append(
      el(
        "div",
        { className: "ticket-row" },
        el(
          "div",
          {},
          el("strong", { text: log.activityType }),
          el("span", {
            text: `${ticketNames.get(log.ticketId) || "Removed issue"} - ${new Date(log.occurredAt).toLocaleString()} - ${log.minutes} min`,
          }),
          el("p", { text: log.description }),
        ),
      ),
    ),
  );
  if (!logs.length)
    panel.append(el("p", { className: "muted", text: "No activity yet." }));
  return panel;
}
