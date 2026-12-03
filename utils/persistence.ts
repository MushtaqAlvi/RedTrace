import { db } from "./db";
import type { Note, Settings, Ticket, Todo, WorkLog } from "./types";

const SNAPSHOT_KEY = "redtrace-workspace-snapshot-v1";

export interface WorkspaceSnapshot {
  tickets: Ticket[];
  notes: Note[];
  workLogs: WorkLog[];
  todos: Todo[];
  settings: (Settings & { id: string })[];
}

function storageArea() {
  return typeof browser === "undefined" ? undefined : browser.storage?.local;
}

async function readWorkspace(): Promise<WorkspaceSnapshot> {
  const [tickets, notes, workLogs, todos, settings] = await Promise.all([
    db.tickets.toArray(),
    db.notes.toArray(),
    db.workLogs.toArray(),
    db.todos.toArray(),
    db.settings.toArray(),
  ]);
  return { tickets, notes, workLogs, todos, settings };
}

export async function saveWorkspaceSnapshot() {
  const storage = storageArea();
  if (!storage) return;
  await storage.set({ [SNAPSHOT_KEY]: await readWorkspace() });
}

export async function clearWorkspaceSnapshot() {
  const storage = storageArea();
  if (!storage) return;
  await storage.remove(SNAPSHOT_KEY);
}

// IndexedDB normally survives an extension reload. The snapshot is a recovery
// guard for interrupted upgrades or browser storage repairs within the same ID.
export async function restoreWorkspaceSnapshot() {
  const storage = storageArea();
  if (!storage) return;

  const current = await readWorkspace();
  if (Object.values(current).some((records) => records.length > 0)) {
    await storage.set({ [SNAPSHOT_KEY]: current });
    return;
  }

  const value = await storage.get(SNAPSHOT_KEY);
  const snapshot = value[SNAPSHOT_KEY] as WorkspaceSnapshot | undefined;
  if (!snapshot || !Array.isArray(snapshot.tickets)) return;

  await db.transaction(
    "rw",
    [db.tickets, db.notes, db.workLogs, db.todos, db.settings],
    async () => {
      await Promise.all([
        db.tickets.bulkPut(snapshot.tickets ?? []),
        db.notes.bulkPut(snapshot.notes ?? []),
        db.workLogs.bulkPut(snapshot.workLogs ?? []),
        db.todos.bulkPut(snapshot.todos ?? []),
        db.settings.bulkPut(snapshot.settings ?? []),
      ]);
    },
  );
}

let initialization: Promise<void> | undefined;

export function initializeWorkspace() {
  initialization ??= restoreWorkspaceSnapshot();
  return initialization;
}
