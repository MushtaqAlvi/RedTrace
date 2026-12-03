import Dexie, { type EntityTable } from "dexie";
import type { Note, Settings, Ticket, Todo, WorkLog } from "./types";

class RedTraceDB extends Dexie {
  tickets!: EntityTable<Ticket, "id">;
  notes!: EntityTable<Note, "id">;
  workLogs!: EntityTable<WorkLog, "id">;
  todos!: EntityTable<Todo, "id">;
  settings!: EntityTable<Settings & { id: string }, "id">;

  constructor() {
    super("redtrace");

    // Do not remove historical stores. Upgrades must preserve users' browser data.
    this.version(1).stores({
      tickets:
        "id, [instanceUrl+issueId], issueId, personalStatus, project, modifiedLocalAt",
      notes: "id, ticketId, pinned, updatedAt, category",
      environments: "id, name",
      workLogs: "id, ticketId, occurredAt, environmentId, activityType",
      savelists: "id, ticketId, name, readiness",
      savelistRevisions: "id, savelistId, [savelistId+number]",
      deliveries: "id, ticketId, status, deliveredAt",
      rejections: "id, deliveryId, ticketId, rejectedAt",
      settings: "id",
    });
    this.version(2).stores({
      tickets:
        "id, [instanceUrl+issueId], issueId, personalStatus, project, modifiedLocalAt",
      notes: "id, ticketId, pinned, updatedAt, category",
      workLogs: "id, ticketId, occurredAt, activityType",
      settings: "id",
      environments: "id, name",
      savelists: "id, ticketId, name, readiness",
      savelistRevisions: "id, savelistId, [savelistId+number]",
      deliveries: "id, ticketId, status, deliveredAt",
      rejections: "id, deliveryId, ticketId, rejectedAt",
    });
    this.version(3).stores({
      tickets:
        "id, [instanceUrl+issueId], issueId, personalStatus, project, modifiedLocalAt",
      notes: "id, ticketId, pinned, updatedAt, category",
      workLogs: "id, ticketId, occurredAt, activityType",
      todos: "id, completed, updatedAt",
      settings: "id",
      environments: "id, name",
      savelists: "id, ticketId, name, readiness",
      savelistRevisions: "id, savelistId, [savelistId+number]",
      deliveries: "id, ticketId, status, deliveredAt",
      rejections: "id, deliveryId, ticketId, rejectedAt",
    });
  }
}

export const db = new RedTraceDB();
export const DEFAULT_SETTINGS: Settings = {
  configuredOrigins: [],
  customStatuses: [],
  theme: "system",
};
