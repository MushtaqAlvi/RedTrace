import { useLiveQuery } from 'dexie-react-hooks';
import { ArchiveRestore, BarChart3, Code2, Download, FileUp, LayoutDashboard, ListTodo, Search, Server, Settings2, StickyNote } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { db } from '../../utils/db';
import { exportBackup, exportExcel, importBackup } from '../../utils/services';
import type { Environment, Note, Ticket, WorkLog } from '../../utils/types';

const REPOSITORY_URL = 'https://github.com/MushtaqAlvi/RedTrace';
type View = 'overview' | 'tickets' | 'worklogs' | 'environments' | 'notes' | 'backup';
const navigation: { id: View; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'tickets', label: 'All tickets', icon: ListTodo },
  { id: 'worklogs', label: 'My work logs', icon: BarChart3 },
  { id: 'environments', label: 'Environments', icon: Server },
  { id: 'notes', label: 'Personal notes', icon: StickyNote },
  { id: 'backup', label: 'Backup & restore', icon: ArchiveRestore },
];

export function Dashboard() {
  const [view, setView] = useState<View>('overview');
  const [query, setQuery] = useState('');
  const [toast, setToast] = useState('');
  const tickets = useLiveQuery<Ticket[]>(() => db.tickets.orderBy('modifiedLocalAt').reverse().toArray(), []) ?? [];
  const logs = useLiveQuery<WorkLog[]>(() => db.workLogs.orderBy('occurredAt').reverse().toArray(), []) ?? [];
  const notes = useLiveQuery<Note[]>(() => db.notes.orderBy('updatedAt').reverse().toArray(), []) ?? [];
  const environments = useLiveQuery<Environment[]>(() => db.environments.toArray(), []) ?? [];
  const filteredTickets = useMemo(() => tickets.filter(ticket => `${ticket.issueId} ${ticket.subject} ${ticket.project ?? ''} ${ticket.personalStatus}`.toLowerCase().includes(query.toLowerCase())), [tickets, query]);
  const notify = (message: string) => { setToast(message); window.setTimeout(() => setToast(''), 2500); };
  return <div className="app-shell">
    <aside>
      <div className="brand"><img src={browser.runtime.getURL('/icons/redtrace-48.png')} alt="RedTrace"/><div>RedTrace<small>PERSONAL WORKSPACE</small></div></div>
      <nav>{navigation.map(({ id, label, icon: Icon }) => <button className={id === view ? 'selected' : ''} onClick={() => setView(id)} key={id}><Icon size={18}/>{label}</button>)}</nav>
      <div className="privacy"><Settings2 size={15}/><span>Local only<br/><small>Nothing is sent to Redmine</small></span></div>
      <a className="project-link" href={REPOSITORY_URL} target="_blank" rel="noreferrer"><Code2 size={15}/>Open source on GitHub</a>
    </aside>
    <main className="dash"><header className="dash-head"><div><h1>{navigation.find(item => item.id === view)?.label}</h1><p>Your private engineering and delivery record.</p></div><label className="search"><Search size={17}/><input placeholder="Search tickets…" value={query} onChange={event => setQuery(event.target.value)}/></label></header>
      {view === 'overview' && <Overview tickets={tickets} logs={logs} notes={notes} environments={environments}/>} {view === 'tickets' && <Tickets tickets={filteredTickets}/>} {view === 'worklogs' && <WorkLogs logs={logs} tickets={tickets}/>} {view === 'environments' && <Environments environments={environments}/>} {view === 'notes' && <Notes notes={notes} tickets={tickets}/>} {view === 'backup' && <Backup notify={notify}/>}</main>
    {toast && <div className="toast">{toast}</div>}
  </div>;
}

function Overview({ tickets, logs, notes, environments }: { tickets: Ticket[]; logs: WorkLog[]; notes: Note[]; environments: Environment[] }) {
  const fixedToday = tickets.filter(ticket => ticket.personalStatus === 'Fixed' && new Date(ticket.modifiedLocalAt).toDateString() === new Date().toDateString()).length;
  const ready = tickets.filter(ticket => ticket.personalStatus === 'Ready for Delivery').length;
  return <><section className="stat-grid"><Stat label="Tracked tickets" value={tickets.length}/><Stat label="Fixed today" value={fixedToday}/><Stat label="Ready for delivery" value={ready}/><Stat label="Work logs" value={logs.length}/></section><section className="dashboard-grid"><section className="panel"><h2>Recently updated</h2>{tickets.length ? tickets.slice(0, 6).map(ticket => <TicketRow key={ticket.id} ticket={ticket}/>) : <p className="muted">No tickets tracked yet. Open a configured Redmine ticket to begin.</p>}</section><section className="panel"><h2>Workspace activity</h2><Metric value={notes.length} label="Private notes"/><Metric value={environments.length} label="Configured environments"/><Metric value={`${logs.reduce((total, log) => total + log.minutes, 0)}m`} label="Recorded engineering time"/></section></section></>;
}
function Stat({ label, value }: { label: string; value: number }) { return <div className="stat"><span>{label}</span><strong>{value}</strong></div>; }
function Metric({ value, label }: { value: string | number; label: string }) { return <div className="metric"><strong>{value}</strong><span>{label}</span></div>; }
function TicketRow({ ticket }: { ticket: Ticket }) { return <div className="ticket-row"><div><strong>#{ticket.issueId} · {ticket.subject}</strong><span>{ticket.project || 'Unassigned project'} · updated {new Date(ticket.modifiedLocalAt).toLocaleDateString()}</span></div><em>{ticket.personalStatus}</em></div>; }
function Tickets({ tickets }: { tickets: Ticket[] }) { return <section className="panel table-panel"><table><thead><tr><th>Ticket</th><th>Project</th><th>Redmine</th><th>Personal status</th><th>Updated</th></tr></thead><tbody>{tickets.map(ticket => <tr key={ticket.id}><td><a href={ticket.url} target="_blank" rel="noreferrer">#{ticket.issueId}</a><br/><small>{ticket.subject}</small></td><td>{ticket.project || '—'}</td><td>{ticket.redmineStatus || '—'}</td><td><span className="pill">{ticket.personalStatus}</span></td><td>{new Date(ticket.modifiedLocalAt).toLocaleDateString()}</td></tr>)}</tbody></table>{!tickets.length && <p className="muted">No matching tickets.</p>}</section>; }
function WorkLogs({ logs, tickets }: { logs: WorkLog[]; tickets: Ticket[] }) { const ticketNames = new Map(tickets.map(ticket => [ticket.id, `#${ticket.issueId} ${ticket.subject}`])); return <section className="panel">{logs.map(log => <div className="ticket-row" key={log.id}><div><strong>{log.activityType}</strong><span>{ticketNames.get(log.ticketId) || 'Removed ticket'} · {new Date(log.occurredAt).toLocaleString()} · {log.minutes}m</span><p>{log.description}</p></div></div>)}{!logs.length && <p className="muted">No work logs yet.</p>}</section>; }
function Environments({ environments }: { environments: Environment[] }) { return <section className="panel"><h2>Configured environments</h2>{environments.map(environment => <div className="ticket-row" key={environment.id}><div><strong>{environment.name}</strong><span>{environment.serverReference || 'No server reference'} {environment.remarks ? `· ${environment.remarks}` : ''}</span></div></div>)}{!environments.length && <p className="muted">Add environments from a ticket sidebar.</p>}</section>; }
function Notes({ notes, tickets }: { notes: Note[]; tickets: Ticket[] }) { const ticketNames = new Map(tickets.map(ticket => [ticket.id, `#${ticket.issueId} ${ticket.subject}`])); return <section className="panel">{notes.map(note => <article className="note" key={note.id}><small>{ticketNames.get(note.ticketId)} · {note.category} · {new Date(note.updatedAt).toLocaleString()}</small><p>{note.body}</p></article>)}{!notes.length && <p className="muted">No personal notes yet.</p>}</section>; }
function Backup({ notify }: { notify: (message: string) => void }) { const input = useRef<HTMLInputElement>(null); const download = (blob: Blob, name: string) => { const url = URL.createObjectURL(blob); const anchor = document.createElement('a'); anchor.href = url; anchor.download = name; anchor.click(); URL.revokeObjectURL(url); }; const exportJson = async () => { download(new Blob([JSON.stringify(await exportBackup(), null, 2)], { type: 'application/json' }), `redtrace-backup-${new Date().toISOString().slice(0, 10)}.json`); notify('JSON backup downloaded'); }; const exportSpreadsheet = async () => { download(new Blob([await exportExcel()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), 'redtrace-export.xlsx'); notify('Excel export downloaded'); }; const restore = async (file?: File) => { if (!file) return; try { await importBackup(JSON.parse(await file.text())); notify('Backup merged successfully'); } catch (error) { notify(error instanceof Error ? error.message : 'Restore failed'); } finally { if (input.current) input.current.value = ''; } }; return <section className="backup-grid"><div className="panel"><Download/><h2>Export your workspace</h2><p>Download a versioned JSON backup or an Excel workbook. Backups remain unencrypted in this release; use approved encrypted storage before sharing.</p><div className="actions"><button onClick={exportJson}>Export JSON</button><button className="secondary" onClick={exportSpreadsheet}>Export Excel</button></div></div><div className="panel"><FileUp/><h2>Restore backup</h2><p>Only RedTrace v1 backups are accepted. Import merges records by ID, preserving existing data.</p><input ref={input} type="file" accept="application/json" onChange={event => restore(event.target.files?.[0])}/></div></section>; }
