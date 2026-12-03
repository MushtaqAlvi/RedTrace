import '../../assets/sidebar.css';
import { el } from '../../utils/dom';
import { db } from '../../utils/db';
import { addWorkLog, saveNote } from '../../utils/services';
import { ACTIVITY_TYPES, PERSONAL_STATUSES, type PersonalStatus, type Ticket } from '../../utils/types';

type PanelTab = 'overview' | 'notes' | 'activity';
const root = document.getElementById('root')!;
let ticket: Ticket | undefined;
let tab: PanelTab = 'overview';

browser.runtime.onMessage.addListener((message: unknown) => {
  const candidate = message as { type?: string; ticket?: Ticket };
  if (candidate.type === 'redtrace:active-ticket' && candidate.ticket) {
    ticket = candidate.ticket;
    void render();
  }
});

void browser.runtime.sendMessage({ type: 'redtrace:get-active-ticket' })
  .then((active: Ticket | undefined) => { ticket = active; return render(); })
  .catch(() => render());

async function render() {
  const shell = el('main', { className: 'sidebar-shell' });
  const openDashboard = () => void browser.tabs.create({ url: browser.runtime.getURL('/dashboard.html') });
  shell.append(el('header', { className: 'sidebar-header' }, el('div', { className: 'sidebar-brand' }, el('img', { src: browser.runtime.getURL('/icons/redtrace-48.png'), alt: '' }), el('span', { text: 'RedTrace' })), el('button', { className: 'dashboard-button', type: 'button', onClick: openDashboard }, 'Dashboard')));
  if (!ticket) shell.append(emptyState(openDashboard));
  else shell.append(await workspace(ticket));
  root.replaceChildren(shell);
}

function emptyState(openDashboard: () => void) {
  return el('section', { className: 'empty-state' }, el('h1', { text: 'No Redmine issue open' }), el('p', { text: 'Open a Redmine issue in this browser tab. RedTrace will read the visible issue details and keep your notes and activity in this browser only.' }), el('button', { className: 'primary-button', type: 'button', onClick: openDashboard }, 'Open dashboard'));
}

async function workspace(activeTicket: Ticket) {
  const [notes, logs] = await Promise.all([
    db.notes.where('ticketId').equals(activeTicket.id).reverse().sortBy('updatedAt'),
    db.workLogs.where('ticketId').equals(activeTicket.id).reverse().sortBy('occurredAt'),
  ]);
  const heading = el('section', { className: 'issue-heading' }, el('span', { className: 'issue-number', text: `#${activeTicket.issueId}` }), el('h1', { text: activeTicket.subject }), el('p', { text: `${activeTicket.project || 'Redmine issue'}${activeTicket.redmineStatus ? ` · ${activeTicket.redmineStatus}` : ''}` }), el('a', { href: activeTicket.url, target: '_blank', rel: 'noreferrer' }, 'Open issue ↗'));
  const tabs = el('nav', { className: 'panel-tabs', 'aria-label': 'Issue workspace' });
  for (const item of [{ id: 'overview' as const, label: 'Overview' }, { id: 'notes' as const, label: 'Notes' }, { id: 'activity' as const, label: 'Activity' }]) tabs.append(el('button', { className: tab === item.id ? 'active' : '', type: 'button', onClick: () => { tab = item.id; void render(); } }, item.label));
  const content = tab === 'overview' ? overview(activeTicket, notes.length, logs.length) : tab === 'notes' ? notesTab(activeTicket.id, notes) : activityTab(activeTicket.id, logs);
  return el('div', {}, heading, tabs, content);
}

function overview(activeTicket: Ticket, noteCount: number, logCount: number) {
  const select = el('select', { value: activeTicket.personalStatus, onChange: async (event: Event) => { const personalStatus = (event.target as HTMLSelectElement).value as PersonalStatus; ticket = { ...activeTicket, personalStatus, modifiedLocalAt: new Date().toISOString() }; await db.tickets.put(ticket); void render(); } });
  PERSONAL_STATUSES.forEach(status => select.append(el('option', { value: status, text: status, selected: status === activeTicket.personalStatus })));
  const facts = el('dl', { className: 'facts' }, fact('Redmine status', activeTicket.redmineStatus || 'Not available'), fact('Project', activeTicket.project || 'Not available'), fact('Notes', noteCount), fact('Activity entries', logCount));
  return el('section', { className: 'panel-content' }, el('label', { className: 'field-label' }, 'My status', select), facts, el('p', { className: 'local-notice', text: 'Private data stays in this browser. RedTrace never posts it to Redmine.' }));
}

function notesTab(ticketId: string, notes: { id: string; body: string; category: string; updatedAt: string }[]) {
  const textarea = el('textarea', { placeholder: 'Write a private note' });
  const save = async () => { const body = textarea.value.trim(); if (!body) return; await saveNote(ticketId, { body, category: 'Note', pinned: false }); void render(); };
  const content = el('section', { className: 'panel-content' }, textarea, el('button', { className: 'primary-button full-width', type: 'button', onClick: () => void save() }, 'Save note'));
  if (notes.length) { const list = el('div', { className: 'item-list' }); notes.forEach(note => list.append(el('article', { className: 'item-card' }, el('small', { text: `${note.category} · ${new Date(note.updatedAt).toLocaleString()}` }), el('p', { text: note.body })))); content.append(list); } else content.append(el('p', { className: 'empty-copy', text: 'No private notes for this issue yet.' }));
  return content;
}

function activityTab(ticketId: string, logs: { id: string; activityType: string; description: string; occurredAt: string; minutes: number }[]) {
  const type = el('select'); ACTIVITY_TYPES.forEach(activity => type.append(el('option', { value: activity, text: activity })));
  const description = el('textarea', { placeholder: 'What happened?' });
  const minutes = el('input', { type: 'number', min: '0', value: '0' });
  const save = async () => { const text = description.value.trim(); if (!text) return; await addWorkLog({ ticketId, occurredAt: new Date().toISOString(), activityType: type.value, description: text, minutes: Math.max(0, Number(minutes.value) || 0) }); void render(); };
  const content = el('section', { className: 'panel-content' }, el('label', { className: 'field-label' }, 'Type', type), description, el('div', { className: 'activity-actions' }, el('label', { className: 'field-label' }, 'Minutes', minutes), el('button', { className: 'primary-button', type: 'button', onClick: () => void save() }, 'Add activity')));
  if (logs.length) { const list = el('div', { className: 'item-list' }); logs.forEach(log => list.append(el('article', { className: 'item-card' }, el('strong', { text: log.activityType }), el('small', { text: `${new Date(log.occurredAt).toLocaleString()} · ${log.minutes} min` }), el('p', { text: log.description })))); content.append(list); } else content.append(el('p', { className: 'empty-copy', text: 'No activity has been recorded for this issue.' }));
  return content;
}

function fact(label: string, value: string | number) { return el('div', {}, el('dt', { text: label }), el('dd', { text: value })); }
