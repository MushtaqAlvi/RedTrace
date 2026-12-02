import { useLiveQuery } from 'dexie-react-hooks';
import { ArchiveRestore, BarChart3, Code2, Download, FileUp, LayoutDashboard, ListTodo, Search, Settings2, StickyNote } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { db } from '../../utils/db';
import { exportBackup, exportExcel, importBackup } from '../../utils/services';
import type { Note, Ticket, WorkLog } from '../../utils/types';

const REPOSITORY_URL = 'https://github.com/MushtaqAlvi/RedTrace';
type View = 'overview' | 'tickets' | 'activity' | 'notes' | 'backup';
const navigation: { id: View; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'tickets', label: 'Issues', icon: ListTodo },
  { id: 'activity', label: 'Activity', icon: BarChart3 },
  { id: 'notes', label: 'Notes', icon: StickyNote },
  { id: 'backup', label: 'Backup & restore', icon: ArchiveRestore },
];

export function Dashboard() {
  const [view, setView] = useState<View>('overview');
  const [query, setQuery] = useState('');
  const [toast, setToast] = useState('');
  const tickets = useLiveQuery<Ticket[]>(() => db.tickets.orderBy('modifiedLocalAt').reverse().toArray(), []) ?? [];
  const logs = useLiveQuery<WorkLog[]>(() => db.workLogs.orderBy('occurredAt').reverse().toArray(), []) ?? [];
  const notes = useLiveQuery<Note[]>(() => db.notes.orderBy('updatedAt').reverse().toArray(), []) ?? [];
  const filteredTickets = useMemo(() => tickets.filter(ticket => `${ticket.issueId} ${ticket.subject} ${ticket.project ?? ''} ${ticket.personalStatus}`.toLowerCase().includes(query.toLowerCase())), [tickets, query]);
  const notify = (message: string) => { setToast(message); window.setTimeout(() => setToast(''), 2500); };

  return <div className="app-shell">
    <aside>
      <div className="brand"><img src={browser.runtime.getURL('/icons/redtrace-48.png')} alt="RedTrace"/><div>RedTrace<small>LOCAL REDMINE WORKSPACE</small></div></div>
      <nav>{navigation.map(({ id, label, icon: Icon }) => <button className={id === view ? 'selected' : ''} onClick={() => setView(id)} key={id}><Icon size={18}/>{label}</button>)}</nav>
      <div className="privacy"><Settings2 size={15}/><span>Local only<br/><small>Nothing is sent to Redmine</small></span></div>
      <a className="project-link" href={REPOSITORY_URL} target="_blank" rel="noreferrer"><Code2 size={15}/>Open source on GitHub</a>
    </aside>
    <main className="dash"><header className="dash-head"><div><h1>{navigation.find(item => item.id === view)?.label}</h1><p>Your private Redmine workspace.</p></div><label className="search"><Search size={17}/><input placeholder="Search issues..." value={query} onChange={event => setQuery(event.target.value)}/></label></header>
      {view === 'overview' && <Overview tickets={tickets} logs={logs} notes={notes}/>} {view === 'tickets' && <Tickets tickets={filteredTickets}/>} {view === 'activity' && <Activity logs={logs} tickets={tickets}/>} {view === 'notes' && <Notes notes={notes} tickets={tickets}/>} {view === 'backup' && <Backup notify={notify}/>}</main>
    {toast && <div className="toast">{toast}</div>}
  </div>;
}

function Overview({ tickets, logs, notes }: { tickets: Ticket[]; logs: WorkLog[]; notes: Note[] }) {
  const inProgress = tickets.filter(ticket => ticket.personalStatus === 'In progress').length;
  const done = tickets.filter(ticket => ticket.personalStatus === 'Done').length;
  return <><section className="stat-grid"><Stat label="Tracked issues" value={tickets.length}/><Stat label="In progress" value={inProgress}/><Stat label="Done" value={done}/><Stat label="Activity entries" value={logs.length}/></section><section className="dashboard-grid"><section className="panel"><h2>Recently updated</h2>{tickets.length ? tickets.slice(0, 6).map(ticket => <TicketRow key={ticket.id} ticket={ticket}/>) : <p className="muted">No issues tracked yet. Open a Redmine issue, then use the RedTrace browser sidebar.</p>}</section><section className="panel"><h2>Workspace activity</h2><Metric value={notes.length} label="Private notes"/><Metric value={`${logs.reduce((total, log) => total + log.minutes, 0)} min`} label="Recorded time"/><Metric value={tickets.filter(ticket => ticket.personalStatus === 'Blocked').length} label="Blocked issues"/></section></section></>;
}

function Stat({ label, value }: { label: string; value: number }) { return <div className="stat"><span>{label}</span><strong>{value}</strong></div>; }
function Metric({ value, label }: { value: string | number; label: string }) { return <div className="metric"><strong>{value}</strong><span>{label}</span></div>; }
function TicketRow({ ticket }: { ticket: Ticket }) { return <div className="ticket-row"><div><strong>#{ticket.issueId} · {ticket.subject}</strong><span>{ticket.project || 'Unassigned project'} · updated {new Date(ticket.modifiedLocalAt).toLocaleDateString()}</span></div><em>{ticket.personalStatus}</em></div>; }
function Tickets({ tickets }: { tickets: Ticket[] }) { return <section className="panel table-panel"><table><thead><tr><th>Issue</th><th>Project</th><th>Redmine</th><th>My status</th><th>Updated</th></tr></thead><tbody>{tickets.map(ticket => <tr key={ticket.id}><td><a href={ticket.url} target="_blank" rel="noreferrer">#{ticket.issueId}</a><br/><small>{ticket.subject}</small></td><td>{ticket.project || '—'}</td><td>{ticket.redmineStatus || '—'}</td><td><span className="pill">{ticket.personalStatus}</span></td><td>{new Date(ticket.modifiedLocalAt).toLocaleDateString()}</td></tr>)}</tbody></table>{!tickets.length && <p className="muted">No matching issues.</p>}</section>; }
function Activity({ logs, tickets }: { logs: WorkLog[]; tickets: Ticket[] }) { const ticketNames = new Map(tickets.map(ticket => [ticket.id, `#${ticket.issueId} ${ticket.subject}`])); return <section className="panel">{logs.map(log => <div className="ticket-row" key={log.id}><div><strong>{log.activityType}</strong><span>{ticketNames.get(log.ticketId) || 'Removed issue'} · {new Date(log.occurredAt).toLocaleString()} · {log.minutes} min</span><p>{log.description}</p></div></div>)}{!logs.length && <p className="muted">No activity yet.</p>}</section>; }
function Notes({ notes, tickets }: { notes: Note[]; tickets: Ticket[] }) { const ticketNames = new Map(tickets.map(ticket => [ticket.id, `#${ticket.issueId} ${ticket.subject}`])); return <section className="panel">{notes.map(note => <article className="note" key={note.id}><small>{ticketNames.get(note.ticketId) || 'Removed issue'} · {note.category} · {new Date(note.updatedAt).toLocaleString()}</small><p>{note.body}</p></article>)}{!notes.length && <p className="muted">No private notes yet.</p>}</section>; }
function Backup({ notify }: { notify: (message: string) => void }) { const input = useRef<HTMLInputElement>(null); const download = (blob: Blob, name: string) => { const url = URL.createObjectURL(blob); const anchor = document.createElement('a'); anchor.href = url; anchor.download = name; anchor.click(); URL.revokeObjectURL(url); }; const exportJson = async () => { download(new Blob([JSON.stringify(await exportBackup(), null, 2)], { type: 'application/json' }), `redtrace-backup-${new Date().toISOString().slice(0, 10)}.json`); notify('JSON backup downloaded'); }; const exportSpreadsheet = async () => { download(new Blob([await exportExcel()], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), 'redtrace-export.xlsx'); notify('Excel export downloaded'); }; const restore = async (file?: File) => { if (!file) return; try { await importBackup(JSON.parse(await file.text())); notify('Backup merged successfully'); } catch (error) { notify(error instanceof Error ? error.message : 'Restore failed'); } finally { if (input.current) input.current.value = ''; } }; return <section className="backup-grid"><div className="panel"><Download/><h2>Export your workspace</h2><p>Download a JSON backup or an Excel workbook. Exports are plaintext; use secure storage before sharing them.</p><div className="actions"><button onClick={exportJson}>Export JSON</button><button className="secondary" onClick={exportSpreadsheet}>Export Excel</button></div></div><div className="panel"><FileUp/><h2>Restore backup</h2><p>Import a RedTrace backup to merge locally stored issues, notes, and activity into this browser profile.</p><input ref={input} type="file" accept="application/json" onChange={event => void restore(event.target.files?.[0])}/></div></section>; }
