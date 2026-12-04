import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { db } from "../utils/db";
import { restoreWorkspaceSnapshot } from "../utils/persistence";
import {
  addWorkLog,
  createTicket,
  createTodo,
  clearWorkspace,
  deleteTicket,
  deleteTickets,
  deleteNote,
  deleteTodo,
  saveDetectedTicket,
  saveNote,
  updateTicket,
  updateTodo,
} from "../utils/services";

const extensionStorage = new Map<string, unknown>();

beforeEach(async () => {
  Object.assign(globalThis, {
    browser: {
      storage: {
        local: {
          get: async (key: string) => ({ [key]: extensionStorage.get(key) }),
          set: async (values: Record<string, unknown>) => {
            Object.entries(values).forEach(([key, value]) =>
              extensionStorage.set(key, value),
            );
          },
          remove: async (key: string) => extensionStorage.delete(key),
        },
      },
    },
  });
  await Promise.all([
    db.tickets.clear(),
    db.notes.clear(),
    db.workLogs.clear(),
    db.todos.clear(),
    db.settings.clear(),
  ]);
  extensionStorage.clear();
});

afterEach(async () => {
  await Promise.all([
    db.tickets.clear(),
    db.notes.clear(),
    db.workLogs.clear(),
    db.todos.clear(),
    db.settings.clear(),
  ]);
});

describe("workspace data operations", () => {
  it("creates, updates, and deletes a saved issue with its local children", async () => {
    const ticket = await createTicket({
      instanceUrl: "https://redmine.example.com/",
      issueId: 124,
      subject: "Initial subject",
      url: "https://redmine.example.com/issues/124",
      project: "Payments",
      redmineStatus: "New",
      personalStatus: "To do",
      tags: ["important"],
    });
    await saveNote(ticket.id, {
      body: "Private context",
      category: "Note",
      pinned: false,
    });
    await addWorkLog({
      ticketId: ticket.id,
      occurredAt: new Date().toISOString(),
      activityType: "Work",
      description: "Reviewed",
      minutes: 15,
    });
    const updated = await updateTicket(ticket.id, {
      instanceUrl: ticket.instanceUrl,
      issueId: 125,
      subject: "Updated subject",
      url: ticket.url,
      project: "Payments",
      redmineStatus: "In progress",
      personalStatus: "In progress",
      tags: ["important", "review"],
    });
    expect(updated).toMatchObject({
      subject: "Updated subject",
      personalStatus: "In progress",
      tags: ["important", "review"],
    });
    expect(updated.issueId).toBe(125);
    await expect(
      db.notes.where("ticketId").equals(updated.id).count(),
    ).resolves.toBe(1);
    await expect(
      db.workLogs.where("ticketId").equals(updated.id).count(),
    ).resolves.toBe(1);
    await deleteTicket(updated.id);
    await expect(db.tickets.get(updated.id)).resolves.toBeUndefined();
    await expect(
      db.notes.where("ticketId").equals(updated.id).count(),
    ).resolves.toBe(0);
    await expect(
      db.workLogs.where("ticketId").equals(updated.id).count(),
    ).resolves.toBe(0);
  });

  it("supports to-do CRUD operations", async () => {
    const todo = await createTodo({
      title: "Prepare release",
      description: "Run both browser builds",
    });
    const completed = await updateTodo(todo.id, {
      title: "Prepare release",
      description: "Run both browser builds",
      completed: true,
    });
    expect(completed.completed).toBe(true);
    await deleteTodo(todo.id);
    await expect(db.todos.get(todo.id)).resolves.toBeUndefined();
  });

  it("edits and deletes an individual private note", async () => {
    const ticket = await createTicket({
      instanceUrl: "https://redmine.example.com",
      issueId: 150,
      subject: "Note editing",
      url: "https://redmine.example.com/issues/150",
      personalStatus: "To do",
      tags: [],
    });
    const note = await saveNote(ticket.id, {
      body: "Original note",
      category: "Note",
      pinned: false,
    });
    const updated = await saveNote(
      ticket.id,
      { body: "**Updated** note", category: "Note", pinned: false },
      note.id,
    );
    expect(updated).toMatchObject({ id: note.id, body: "**Updated** note" });
    await deleteNote(note.id);
    await expect(db.notes.get(note.id)).resolves.toBeUndefined();
  });

  it("bulk deletes selected issues with their linked notes and activity", async () => {
    const first = await createTicket({
      instanceUrl: "https://redmine.example.com",
      issueId: 201,
      subject: "First bulk issue",
      url: "https://redmine.example.com/issues/201",
      personalStatus: "To do",
      tags: [],
    });
    const second = await createTicket({
      instanceUrl: "https://redmine.example.com",
      issueId: 202,
      subject: "Second bulk issue",
      url: "https://redmine.example.com/issues/202",
      personalStatus: "To do",
      tags: [],
    });
    await saveNote(first.id, {
      body: "Delete with first issue",
      category: "Note",
      pinned: false,
    });
    await addWorkLog({
      ticketId: second.id,
      occurredAt: new Date().toISOString(),
      activityType: "Work",
      description: "Delete with second issue",
      minutes: 5,
    });

    await deleteTickets([first.id, second.id]);

    await expect(db.tickets.count()).resolves.toBe(0);
    await expect(db.notes.count()).resolves.toBe(0);
    await expect(db.workLogs.count()).resolves.toBe(0);
  });

  it("recovers an empty IndexedDB workspace from the extension storage snapshot", async () => {
    const ticket = await saveDetectedTicket({
      instanceUrl: "https://redmine.example.com",
      issueId: 125,
      subject: "Persist me",
      url: "https://redmine.example.com/issues/125",
    });
    await saveNote(ticket.id, {
      body: "Persisted note",
      category: "Note",
      pinned: false,
    });
    await Promise.all([
      db.tickets.clear(),
      db.notes.clear(),
      db.workLogs.clear(),
      db.todos.clear(),
      db.settings.clear(),
    ]);
    await restoreWorkspaceSnapshot();
    await expect(db.tickets.get(ticket.id)).resolves.toMatchObject({
      subject: "Persist me",
    });
    await expect(
      db.notes.where("ticketId").equals(ticket.id).count(),
    ).resolves.toBe(1);
  });

  it("clears every local workspace record and its recovery snapshot", async () => {
    const ticket = await saveDetectedTicket({
      instanceUrl: "https://redmine.example.com",
      issueId: 126,
      subject: "Clear me",
      url: "https://redmine.example.com/issues/126",
    });
    await saveNote(ticket.id, {
      body: "Clear this note",
      category: "Note",
      pinned: false,
    });
    await createTodo({ title: "Clear this to-do", description: "" });
    expect(extensionStorage.size).toBeGreaterThan(0);

    await clearWorkspace();

    await expect(db.tickets.count()).resolves.toBe(0);
    await expect(db.notes.count()).resolves.toBe(0);
    await expect(db.workLogs.count()).resolves.toBe(0);
    await expect(db.todos.count()).resolves.toBe(0);
    expect(extensionStorage.size).toBe(0);
  });
});
