import ReactDOM from 'react-dom/client';
import { TicketPanel } from '../components/TicketPanel';
import { extractRedmineTicket, isLikelyRedmineIssue } from '../utils/redmine';
import { upsertTicket } from '../utils/services';
import '../assets/redtrace.css';

export default defineContentScript({
  matches: ['*://*/*'],
  cssInjectionMode: 'ui',
  async main(ctx) {
    if (!isLikelyRedmineIssue()) return;
    const extracted = extractRedmineTicket();
    if (!extracted) return;
    const allowed = await browser.storage.local.get('redtraceOrigins');
    const origins = (allowed.redtraceOrigins as string[] | undefined) ?? [];
    if (origins.length && !origins.includes(location.origin)) return;
    const ticket = await upsertTicket(extracted);
    const ui = await createShadowRootUi(ctx, { name: 'redtrace-ticket-panel', position: 'inline', anchor: '#content, #main, body', append: 'first', onMount(container) { const host = document.createElement('div'); container.append(host); ReactDOM.createRoot(host).render(<TicketPanel ticket={ticket}/>); return host; }, onRemove(root) { root?.remove(); } });
    ui.mount();
  },
});
