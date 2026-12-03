import { db, DEFAULT_SETTINGS } from "./db";
import { ticketKey, uid } from "./id";
import { clearWorkspaceSnapshot, saveWorkspaceSnapshot } from "./persistence";
import type {
  ExtractedTicket,
  Note,
  PersonalStatus,
  Settings,
  Ticket,
  TicketInput,
  Todo,
  WorkLog,
} from "./types";

const now = () => new Date().toISOString();
const normalizeOrigin = (value: string) => value.trim().replace(/\/$/, "");

function toTicket(source: ExtractedTicket, existing?: Ticket): Ticket {
  const timestamp = now();
  const instanceUrl = normalizeOrigin(source.instanceUrl);
  return {
    id: ticketKey(instanceUrl, source.issueId),
    ...source,
    instanceUrl,
    personalStatus: existing?.personalStatus ?? "To do",
    tags: existing?.tags ?? [],
    createdLocalAt: existing?.createdLocalAt ?? timestamp,
    modifiedLocalAt: timestamp,
  };
}

export async function getSavedTicket(source: ExtractedTicket) {
  return db.tickets.get(
    ticketKey(normalizeOrigin(source.instanceUrl), source.issueId),
  );
}

export async function saveDetectedTicket(source: ExtractedTicket) {
  const existing = await getSavedTicket(source);
  const ticket = toTicket(source, existing);
  await db.tickets.put(ticket);
  await saveWorkspaceSnapshot();
  return ticket;
}

export async function createTicket(input: TicketInput) {
  const instanceUrl = normalizeOrigin(input.instanceUrl);
  if (!Number.isInteger(input.issueId) || input.issueId <= 0) {
    throw new Error("Ticket ID must be a positive whole number.");
  }
  const id = ticketKey(instanceUrl, input.issueId);
  if (await db.tickets.get(id))
    throw new Error(
      "This issue is already saved. Edit the existing issue instead.",
    );
  const timestamp = now();
  const ticket: Ticket = {
    ...input,
    id,
    instanceUrl,
    subject: input.subject.trim(),
    url: input.url.trim(),
    project: input.project?.trim() || undefined,
    redmineStatus: input.redmineStatus?.trim() || undefined,
    tags: input.tags.map((tag) => tag.trim()).filter(Boolean),
    createdLocalAt: timestamp,
    modifiedLocalAt: timestamp,
  };
  await db.tickets.add(ticket);
  await saveWorkspaceSnapshot();
  return ticket;
}

export async function updateTicket(id: string, changes: Partial<TicketInput>) {
  const existing = await db.tickets.get(id);
  if (!existing) throw new Error("The saved issue no longer exists.");
  const instanceUrl = normalizeOrigin(
    changes.instanceUrl ?? existing.instanceUrl,
  );
  const issueId = changes.issueId ?? existing.issueId;
  if (!Number.isInteger(issueId) || issueId <= 0) {
    throw new Error("Ticket ID must be a positive whole number.");
  }
  const nextId = ticketKey(instanceUrl, issueId);
  if (nextId !== id && (await db.tickets.get(nextId))) {
    throw new Error(
      "Another saved issue already uses that Redmine URL and ticket ID.",
    );
  }
  const ticket: Ticket = {
    ...existing,
    ...changes,
    id: nextId,
    instanceUrl,
    issueId,
    subject: (changes.subject ?? existing.subject).trim(),
    url: (changes.url ?? existing.url).trim(),
    project: (changes.project ?? existing.project)?.trim() || undefined,
    redmineStatus:
      (changes.redmineStatus ?? existing.redmineStatus)?.trim() || undefined,
    tags: (changes.tags ?? existing.tags)
      .map((tag) => tag.trim())
      .filter(Boolean),
    modifiedLocalAt: now(),
  };
  await db.transaction("rw", [db.tickets, db.notes, db.workLogs], async () => {
    if (nextId !== id) {
      const [notes, logs] = await Promise.all([
        db.notes.where("ticketId").equals(id).toArray(),
        db.workLogs.where("ticketId").equals(id).toArray(),
      ]);
      await Promise.all([
        db.tickets.delete(id),
        db.tickets.put(ticket),
        db.notes.bulkPut(notes.map((note) => ({ ...note, ticketId: nextId }))),
        db.workLogs.bulkPut(logs.map((log) => ({ ...log, ticketId: nextId }))),
      ]);
    } else await db.tickets.put(ticket);
  });
  await saveWorkspaceSnapshot();
  return ticket;
}

export async function changeTicketStatus(
  id: string,
  personalStatus: PersonalStatus,
) {
  const ticket = await db.tickets.get(id);
  if (!ticket) throw new Error("The saved issue no longer exists.");
  return updateTicket(id, { personalStatus });
}

export async function deleteTicket(id: string) {
  await deleteTickets([id]);
}

export async function deleteTickets(ids: Iterable<string>) {
  const ticketIds = [...new Set(ids)];
  if (!ticketIds.length) return;
  await db.transaction("rw", [db.tickets, db.notes, db.workLogs], async () => {
    await Promise.all([
      db.tickets.bulkDelete(ticketIds),
      db.notes.where("ticketId").anyOf(ticketIds).delete(),
      db.workLogs.where("ticketId").anyOf(ticketIds).delete(),
    ]);
  });
  await saveWorkspaceSnapshot();
}

export async function saveNote(
  ticketId: string,
  values: Pick<Note, "body" | "category" | "pinned">,
  id?: string,
) {
  const timestamp = now();
  const previous = id ? await db.notes.get(id) : undefined;
  const note: Note = {
    id: id ?? uid("note"),
    ticketId,
    body: values.body.trim(),
    category: values.category,
    pinned: values.pinned,
    createdAt: previous?.createdAt ?? timestamp,
    updatedAt: timestamp,
  };
  await db.notes.put(note);
  await saveWorkspaceSnapshot();
  return note;
}

export async function deleteNote(id: string) {
  await db.notes.delete(id);
  await saveWorkspaceSnapshot();
}

export async function addWorkLog(values: Omit<WorkLog, "id">) {
  const record: WorkLog = { ...values, id: uid("log") };
  await db.workLogs.add(record);
  await saveWorkspaceSnapshot();
  return record;
}

export async function createTodo(values: Pick<Todo, "title" | "description">) {
  const timestamp = now();
  const todo: Todo = {
    id: uid("todo"),
    title: values.title.trim(),
    description: values.description.trim(),
    completed: false,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
  await db.todos.add(todo);
  await saveWorkspaceSnapshot();
  return todo;
}

export async function updateTodo(
  id: string,
  changes: Pick<Todo, "title" | "description" | "completed">,
) {
  const todo = await db.todos.get(id);
  if (!todo) throw new Error("The to-do item no longer exists.");
  const next: Todo = {
    ...todo,
    ...changes,
    title: changes.title.trim(),
    description: changes.description.trim(),
    updatedAt: now(),
  };
  await db.todos.put(next);
  await saveWorkspaceSnapshot();
  return next;
}

export async function deleteTodo(id: string) {
  await db.todos.delete(id);
  await saveWorkspaceSnapshot();
}

export async function clearWorkspace() {
  await Promise.all(db.tables.map((table) => table.clear()));
  await clearWorkspaceSnapshot();
}

export async function settings(): Promise<Settings> {
  return (await db.settings.get("settings")) ?? DEFAULT_SETTINGS;
}

export async function saveSettings(next: Settings) {
  await db.settings.put({ ...next, id: "settings" });
  await saveWorkspaceSnapshot();
}

export async function exportBackup() {
  const [tickets, notes, workLogs, todos, storedSettings] = await Promise.all([
    db.tickets.toArray(),
    db.notes.toArray(),
    db.workLogs.toArray(),
    db.todos.toArray(),
    db.settings.toArray(),
  ]);
  return {
    format: "redtrace-backup",
    version: 3,
    exportedAt: now(),
    data: { tickets, notes, workLogs, todos, settings: storedSettings },
  };
}

export async function importBackup(
  payload: unknown,
  mode: "merge" | "replace" = "merge",
) {
  const backup = payload as {
    format?: string;
    version?: number;
    data?: Record<string, unknown[]>;
  };
  if (
    backup.format !== "redtrace-backup" ||
    ![1, 2, 3].includes(backup.version ?? 0) ||
    !backup.data
  ) {
    throw new Error("Not a valid RedTrace backup.");
  }
  const tableNames = [
    "tickets",
    "notes",
    "workLogs",
    "todos",
    "settings",
  ] as const;
  await db.transaction(
    "rw",
    [db.tickets, db.notes, db.workLogs, db.todos, db.settings],
    async () => {
      if (mode === "replace")
        await Promise.all(tableNames.map((table) => db.table(table).clear()));
      for (const table of tableNames) {
        const values = backup.data?.[table];
        if (Array.isArray(values) && values.length)
          await db.table(table).bulkPut(values);
      }
    },
  );
  await saveWorkspaceSnapshot();
}

const escapeXml = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&apos;",
      })[character]!,
  );

const columnName = (index: number) => {
  let value = "";
  for (
    let current = index + 1;
    current;
    current = Math.floor((current - 1) / 26)
  ) {
    value = String.fromCharCode(65 + ((current - 1) % 26)) + value;
  }
  return value;
};

const spreadsheetText = (value: unknown) => {
  const text =
    typeof value === "string"
      ? value
      : value == null
        ? ""
        : typeof value === "object"
          ? JSON.stringify(value)
          : String(value);
  return /^[=+\-@]/.test(text) ? `'${text}` : text;
};

const worksheetXml = (rows: object[]) => {
  const headers = Array.from(new Set(rows.flatMap((row) => Object.keys(row))));
  const values = headers.length
    ? [
        headers,
        ...rows.map((row) =>
          headers.map((header) => (row as Record<string, unknown>)[header]),
        ),
      ]
    : [];
  const xmlRows = values
    .map(
      (row, rowIndex) =>
        `<row r="${rowIndex + 1}">${row
          .map((value, columnIndex) => {
            const ref = `${columnName(columnIndex)}${rowIndex + 1}`;
            if (typeof value === "number" && Number.isFinite(value))
              return `<c r="${ref}"><v>${value}</v></c>`;
            if (typeof value === "boolean")
              return `<c r="${ref}" t="b"><v>${value ? 1 : 0}</v></c>`;
            return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(spreadsheetText(value))}</t></is></c>`;
          })
          .join("")}</row>`,
    )
    .join("");
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${xmlRows}</sheetData></worksheet>`;
};

export async function exportExcel() {
  const [tickets, logs, notes, todos] = await Promise.all([
    db.tickets.toArray(),
    db.workLogs.toArray(),
    db.notes.toArray(),
    db.todos.toArray(),
  ]);
  const sheets = [
    { name: "Issues", rows: tickets },
    { name: "Work Logs", rows: logs },
    { name: "Notes", rows: notes },
    { name: "To-do", rows: todos },
  ];
  const { strToU8, zipSync } = await import("fflate");
  const workbookSheets = sheets
    .map(
      (sheet, index) =>
        `<sheet name="${sheet.name}" sheetId="${index + 1}" r:id="rId${index + 1}"/>`,
    )
    .join("");
  const relationships = sheets
    .map(
      (_, index) =>
        `<Relationship Id="rId${index + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${index + 1}.xml"/>`,
    )
    .join("");
  const files: Record<string, Uint8Array> = {
    "[Content_Types].xml": strToU8(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${sheets.map((_, index) => `<Override PartName="/xl/worksheets/sheet${index + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}</Types>`,
    ),
    "_rels/.rels": strToU8(
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
    ),
    "xl/workbook.xml": strToU8(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${workbookSheets}</sheets></workbook>`,
    ),
    "xl/_rels/workbook.xml.rels": strToU8(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${relationships}</Relationships>`,
    ),
  };
  for (const [index, sheet] of sheets.entries())
    files[`xl/worksheets/sheet${index + 1}.xml`] = strToU8(
      worksheetXml(sheet.rows),
    );
  return zipSync(files);
}
