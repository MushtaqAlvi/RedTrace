import '../../assets/dashboard.css';
import { el } from '../../utils/dom';
import { db } from '../../utils/db';
import { exportBackup, exportExcel, importBackup } from '../../utils/services';
import type { Note, Ticket, WorkLog } from '../../utils/types';

type View = 'overview' | 'tickets' | 'activity' | 'notes' | 'backup';
const root = document.getElementById('root')!;
let view: View = 'overview';
let query = '';

const navigation: { id: View; label: string }[] = [
  { id: 'overview', label: 'Overview' }, { id: 'tickets', label: 'Issues' }, { id: 'activity', label: 'Activity' }, { id: 'notes', label: 'Notes' }, { id: 'backup', label: 'Backup & restore' },
];

void render();

async function render() {
  const [tickets, logs, notes] = await Promise.all([
    db.tickets.orderBy('modifiedLocalAt').reverse().toArray(),
    db.workLogs.orderBy('occurredAt').reverse().toArray(),
    db.notes.orderBy('updatedAt').reverse().toArray(),
  ]);
  const shell = el('div', { className: 'app-shell' });
  const sidebar = el('aside');
  const brand = el('div', { className: 'brand' }, el('img', { src: browser.runtime.getURL('/icons/redtrace-48.png'), alt: 'RedTrace' }), el('div', {}, 'RedTrace', el('small', { text: 'LOCAL REDMINE WORKSPACE' })));
  const nav = el('nav');
  for (const item of navigation) nav.append(el('button', { className: item.id === view ? 'selected' : '', type: 'button', onClick: () => { view = item.id; void render(); } }, item.label));
  sidebar.append(brand, nav, el('div', { className: 'privacy' }, el('span', {}, 'Local only', el('small', { text: 'Nothing is sent to Redmine' }))), el('a', { className: 'project-link', href: 'https://github.com/MushtaqAlvi/RedTrace', target: '_blank', rel: 'noreferrer' }, 'Open source on GitHub'));

  const main = el('main', { className: 'dash' });
  const header = el('header', { className: 'dash-head' }, el('div', {}, el('h1', { text: navigation.find(item => item.id === view)?.label ?? 'RedTrace' }), el('p', { text: 'Your private Redmine workspace.' })));
  const search = el('input', { placeholder: 'Search issues...', value: query, type: 'search', onInput: (event: Event) => { query = (event.target as HTMLInputElement).value; if (view === 'tickets') void render(); } });
  header.append(el('label', { className: 'search' }, search));
  main.append(header, await viewContent(tickets, logs, notes));
  shell.append(sidebar, main);
  root.replaceChildren(shell);
}

async function viewContent(tickets: Ticket[], logs: WorkLog[], notes: Note[]): Promise<HTMLElement> {
  if (view === 'tickets') return ticketsView(tickets);
  if (view === 'activity') return activityView(logs, tickets);
  if (view === 'notes') return notesView(notes, tickets);
  if (view === 'backup') return backupView();
  return overviewView(tickets, logs, notes);
}

function overviewView(tickets: Ticket[], logs: WorkLog[], notes: Note[]) {
  const stats = el('section', { className: 'stat-grid' }, stat('Tracked issues', tickets.length), stat('In progress', tickets.filter(ticket => ticket.personalStatus === 'In progress').length), stat('Done', tickets.filter(ticket => ticket.personalStatus === 'Done').length), stat('Activity entries', logs.length));
  const recent = el('section', { className: 'panel' }, el('h2', { text: 'Recently updated' }));
  if (tickets.length) tickets.slice(0, 6).forEach(ticket => recent.append(ticketRow(ticket))); else recent.append(el('p', { className: 'muted', text: 'No issues tracked yet. Open a Redmine issue, then use the RedTrace browser sidebar.' }));
  const metrics = el('section', { className: 'panel' }, el('h2', { text: 'Workspace activity' }), metric(notes.length, 'Private notes'), metric(`${logs.reduce((total, log) => total + log.minutes, 0)} min`, 'Recorded time'), metric(tickets.filter(ticket => ticket.personalStatus === 'Blocked').length, 'Blocked issues'));
  return el('div', {}, stats, el('section', { className: 'dashboard-grid' }, recent, metrics));
}

function ticketsView(tickets: Ticket[]) {
  const matches = tickets.filter(ticket => `${ticket.issueId} ${ticket.subject} ${ticket.project ?? ''} ${ticket.personalStatus}`.toLowerCase().includes(query.toLowerCase()));
  const table = el('table');
  const headRow = el('tr');
  ['Issue', 'Project', 'Redmine', 'My status', 'Updated'].forEach(label => headRow.append(el('th', { text: label })));
  table.append(el('thead', {}, headRow));
  const body = el('tbody');
  matches.forEach(ticket => body.append(el('tr', {}, el('td', {}, el('a', { href: ticket.url, target: '_blank', rel: 'noreferrer', text: `#${ticket.issueId}` }), el('br'), el('small', { text: ticket.subject })), el('td', { text: ticket.project || '—' }), el('td', { text: ticket.redmineStatus || '—' }), el('td', {}, el('span', { className: 'pill', text: ticket.personalStatus })), el('td', { text: new Date(ticket.modifiedLocalAt).toLocaleDateString() }))));
  table.append(body);
  return el('section', { className: 'panel table-panel' }, table, !matches.length ? el('p', { className: 'muted', text: 'No matching issues.' }) : null);
}

function activityView(logs: WorkLog[], tickets: Ticket[]) {
  const ticketNames = new Map(tickets.map(ticket => [ticket.id, `#${ticket.issueId} ${ticket.subject}`]));
  const panel = el('section', { className: 'panel' });
  logs.forEach(log => panel.append(el('div', { className: 'ticket-row' }, el('div', {}, el('strong', { text: log.activityType }), el('span', { text: `${ticketNames.get(log.ticketId) || 'Removed issue'} · ${new Date(log.occurredAt).toLocaleString()} · ${log.minutes} min` }), el('p', { text: log.description })))));
  if (!logs.length) panel.append(el('p', { className: 'muted', text: 'No activity yet.' }));
  return panel;
}

function notesView(notes: Note[], tickets: Ticket[]) {
  const ticketNames = new Map(tickets.map(ticket => [ticket.id, `#${ticket.issueId} ${ticket.subject}`]));
  const panel = el('section', { className: 'panel' });
  notes.forEach(note => panel.append(el('article', { className: 'note' }, el('small', { text: `${ticketNames.get(note.ticketId) || 'Removed issue'} · ${note.category} · ${new Date(note.updatedAt).toLocaleString()}` }), el('p', { text: note.body }))));
  if (!notes.length) panel.append(el('p', { className: 'muted', text: 'No private notes yet.' }));
  return panel;
}

function backupView() {
  const toast = el('div', { className: 'toast', hidden: true });
  const showToast = (message: string) => { toast.textContent = message; toast.removeAttribute('hidden'); window.setTimeout(() => toast.setAttribute('hidden', ''), 2500); };
  const download = (blob: Blob, name: string) => { const url = URL.createObjectURL(blob); const anchor = el('a', { href: url, download: name }); anchor.click(); URL.revokeObjectURL(url); };
  const exportJson = async () => { download(new Blob([JSON.stringify(await exportBackup(), null, 2)], { type: 'application/json' }), `redtrace-backup-${new Date().toISOString().slice(0, 10)}.json`); showToast('JSON backup downloaded'); };
  const exportSpreadsheet = async () => { download(new Blob([await exportExcel()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), 'redtrace-export.xlsx'); showToast('Excel export downloaded'); };
  const input = el('input', { type: 'file', accept: 'application/json', onChange: async (event: Event) => { const file = (event.target as HTMLInputElement).files?.[0]; if (!file) return; try { await importBackup(JSON.parse(await file.text())); showToast('Backup merged successfully'); } catch (error) { showToast(error instanceof Error ? error.message : 'Restore failed'); } finally { (event.target as HTMLInputElement).value = ''; } } });
  return el('section', { className: 'backup-grid' }, el('div', { className: 'panel' }, el('h2', { text: 'Export your workspace' }), el('p', { text: 'Download a JSON backup or an Excel workbook. Exports are plaintext; use secure storage before sharing them.' }), el('div', { className: 'actions' }, el('button', { type: 'button', onClick: () => void exportJson() }, 'Export JSON'), el('button', { className: 'secondary', type: 'button', onClick: () => void exportSpreadsheet() }, 'Export Excel'))), el('div', { className: 'panel' }, el('h2', { text: 'Restore backup' }), el('p', { text: 'Import a RedTrace backup to merge locally stored issues, notes, and activity into this browser profile.' }), input), toast);
}

function stat(label: string, value: string | number) { return el('div', { className: 'stat' }, el('span', { text: label }), el('strong', { text: value })); }
function metric(value: string | number, label: string) { return el('div', { className: 'metric' }, el('strong', { text: value }), el('span', { text: label })); }
function ticketRow(ticket: Ticket) { return el('div', { className: 'ticket-row' }, el('div', {}, el('strong', { text: `#${ticket.issueId} · ${ticket.subject}` }), el('span', { text: `${ticket.project || 'Unassigned project'} · updated ${new Date(ticket.modifiedLocalAt).toLocaleDateString()}` })), el('em', { text: ticket.personalStatus })); }
