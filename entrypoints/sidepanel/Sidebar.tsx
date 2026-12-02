import { useLiveQuery } from 'dexie-react-hooks';
import { ExternalLink, FileText, ListTodo, MessageSquareText, Timer } from 'lucide-react';
import { useEffect, useState } from 'react';
import { db } from '../../utils/db';
import { addWorkLog, saveNote } from '../../utils/services';
import { ACTIVITY_TYPES, PERSONAL_STATUSES, type PersonalStatus, type Ticket } from '../../utils/types';

type PanelTab = 'overview' | 'notes' | 'activity';

export function Sidebar() {
  const [ticket, setTicket] = useState<Ticket>();
  const [tab, setTab] = useState<PanelTab>('overview');

  useEffect(() => {
    void browser.runtime.sendMessage({ type: 'redtrace:get-active-ticket' }).then((active: Ticket | undefined) => setTicket(active));
    const receiveTicket = (message: unknown) => {
      const candidate = message as { type?: string; ticket?: Ticket };
      if (candidate.type === 'redtrace:active-ticket' && candidate.ticket) setTicket(candidate.ticket);
    };
    browser.runtime.onMessage.addListener(receiveTicket);
    return () => browser.runtime.onMessage.removeListener(receiveTicket);
  }, []);

  const openDashboard = () => void browser.tabs.create({ url: browser.runtime.getURL('/dashboard.html') });

  return <main className="sidebar-shell">
    <header className="sidebar-header">
      <div className="sidebar-brand"><img src={browser.runtime.getURL('/icons/redtrace-48.png')} alt=""/><span>RedTrace</span></div>
      <button className="dashboard-button" onClick={openDashboard}><ExternalLink size={15}/>Dashboard</button>
    </header>
    {ticket ? <TicketWorkspace ticket={ticket} tab={tab} setTab={setTab} onTicketChange={setTicket}/> : <EmptyState openDashboard={openDashboard}/>} 
  </main>;
}

function EmptyState({ openDashboard }: { openDashboard: () => void }) {
  return <section className="empty-state"><ListTodo size={30}/><h1>No Redmine issue open</h1><p>Open a Redmine issue in this browser tab. RedTrace will read the visible issue details and keep your notes and activity in this browser only.</p><button className="primary-button" onClick={openDashboard}>Open dashboard</button></section>;
}

function TicketWorkspace({ ticket, tab, setTab, onTicketChange }: { ticket: Ticket; tab: PanelTab; setTab: (tab: PanelTab) => void; onTicketChange: (ticket: Ticket) => void }) {
  const notes = useLiveQuery(() => db.notes.where('ticketId').equals(ticket.id).reverse().sortBy('updatedAt'), [ticket.id]) ?? [];
  const logs = useLiveQuery(() => db.workLogs.where('ticketId').equals(ticket.id).reverse().sortBy('occurredAt'), [ticket.id]) ?? [];
  const updateStatus = async (personalStatus: PersonalStatus) => {
    const next = { ...ticket, personalStatus, modifiedLocalAt: new Date().toISOString() };
    await db.tickets.put(next);
    onTicketChange(next);
  };

  return <><section className="issue-heading"><span className="issue-number">#{ticket.issueId}</span><h1>{ticket.subject}</h1><p>{ticket.project || 'Redmine issue'}{ticket.redmineStatus ? ` · ${ticket.redmineStatus}` : ''}</p><a href={ticket.url} target="_blank" rel="noreferrer">Open issue <ExternalLink size={13}/></a></section>
    <nav className="panel-tabs" aria-label="Issue workspace">
      <button className={tab === 'overview' ? 'active' : ''} onClick={() => setTab('overview')}><ListTodo size={16}/>Overview</button>
      <button className={tab === 'notes' ? 'active' : ''} onClick={() => setTab('notes')}><MessageSquareText size={16}/>Notes</button>
      <button className={tab === 'activity' ? 'active' : ''} onClick={() => setTab('activity')}><Timer size={16}/>Activity</button>
    </nav>
    {tab === 'overview' && <section className="panel-content"><label className="field-label">My status<select value={ticket.personalStatus} onChange={event => void updateStatus(event.target.value as PersonalStatus)}>{PERSONAL_STATUSES.map(status => <option key={status}>{status}</option>)}</select></label><dl className="facts"><div><dt>Redmine status</dt><dd>{ticket.redmineStatus || 'Not available'}</dd></div><div><dt>Project</dt><dd>{ticket.project || 'Not available'}</dd></div><div><dt>Notes</dt><dd>{notes.length}</dd></div><div><dt>Activity entries</dt><dd>{logs.length}</dd></div></dl><p className="local-notice">Private data stays in this browser. RedTrace never posts it to Redmine.</p></section>}
    {tab === 'notes' && <Notes ticketId={ticket.id} notes={notes}/>} 
    {tab === 'activity' && <Activity ticketId={ticket.id} logs={logs}/>} 
  </>;
}

function Notes({ ticketId, notes }: { ticketId: string; notes: { id: string; body: string; category: string; updatedAt: string }[] }) {
  const [body, setBody] = useState('');
  const save = async () => { if (!body.trim()) return; await saveNote(ticketId, { body: body.trim(), category: 'Note', pinned: false }); setBody(''); };
  return <section className="panel-content"><textarea value={body} onChange={event => setBody(event.target.value)} placeholder="Write a private note"/><button className="primary-button full-width" onClick={() => void save()}><FileText size={15}/>Save note</button>{notes.length ? <div className="item-list">{notes.map(note => <article className="item-card" key={note.id}><small>{note.category} · {new Date(note.updatedAt).toLocaleString()}</small><p>{note.body}</p></article>)}</div> : <p className="empty-copy">No private notes for this issue yet.</p>}</section>;
}

function Activity({ ticketId, logs }: { ticketId: string; logs: { id: string; activityType: string; description: string; occurredAt: string; minutes: number }[] }) {
  const [activityType, setActivityType] = useState<string>(ACTIVITY_TYPES[0]);
  const [description, setDescription] = useState('');
  const [minutes, setMinutes] = useState(0);
  const save = async () => { if (!description.trim()) return; await addWorkLog({ ticketId, occurredAt: new Date().toISOString(), activityType, description: description.trim(), minutes: Math.max(0, minutes) }); setDescription(''); setMinutes(0); };
  return <section className="panel-content"><label className="field-label">Type<select value={activityType} onChange={event => setActivityType(event.target.value)}>{ACTIVITY_TYPES.map(type => <option key={type}>{type}</option>)}</select></label><textarea value={description} onChange={event => setDescription(event.target.value)} placeholder="What happened?"/><div className="activity-actions"><label className="field-label">Minutes<input type="number" min="0" value={minutes} onChange={event => setMinutes(Number(event.target.value))}/></label><button className="primary-button" onClick={() => void save()}><Timer size={15}/>Add activity</button></div>{logs.length ? <div className="item-list">{logs.map(log => <article className="item-card" key={log.id}><strong>{log.activityType}</strong><small>{new Date(log.occurredAt).toLocaleString()} · {log.minutes} min</small><p>{log.description}</p></article>)}</div> : <p className="empty-copy">No activity has been recorded for this issue.</p>}</section>;
}
