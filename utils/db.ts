import Dexie, { type EntityTable } from 'dexie';
import type { Delivery, Environment, Note, Rejection, Savelist, SavelistRevision, Settings, Ticket, WorkLog } from './types';

class RedTraceDB extends Dexie {
  tickets!: EntityTable<Ticket, 'id'>; notes!: EntityTable<Note, 'id'>; environments!: EntityTable<Environment, 'id'>; workLogs!: EntityTable<WorkLog, 'id'>; savelists!: EntityTable<Savelist, 'id'>; savelistRevisions!: EntityTable<SavelistRevision, 'id'>; deliveries!: EntityTable<Delivery, 'id'>; rejections!: EntityTable<Rejection, 'id'>; settings!: EntityTable<Settings & { id: string }, 'id'>;
  constructor() { super('redtrace'); this.version(1).stores({ tickets: 'id, [instanceUrl+issueId], issueId, personalStatus, project, modifiedLocalAt', notes: 'id, ticketId, pinned, updatedAt, category', environments: 'id, name', workLogs: 'id, ticketId, occurredAt, environmentId, activityType', savelists: 'id, ticketId, name, readiness', savelistRevisions: 'id, savelistId, [savelistId+number]', deliveries: 'id, ticketId, status, deliveredAt', rejections: 'id, deliveryId, ticketId, rejectedAt', settings: 'id' }); }
}
export const db = new RedTraceDB();
export const DEFAULT_SETTINGS: Settings = { configuredOrigins: [], customStatuses: [], theme: 'system' };
