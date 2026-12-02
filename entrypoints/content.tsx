import { extractRedmineTicket, isLikelyRedmineIssue } from '../utils/redmine';

export default defineContentScript({
  matches: ['*://*/*'],
  main() {
    if (!isLikelyRedmineIssue()) return;
    const ticket = extractRedmineTicket();
    if (ticket) void browser.runtime.sendMessage({ type: 'redtrace:ticket-detected', ticket });
  },
});
