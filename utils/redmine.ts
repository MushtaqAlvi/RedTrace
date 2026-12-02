import type { ExtractedTicket } from './types';

const text = (doc: Document, selectors: string[]) => selectors.map(s => doc.querySelector(s)?.textContent?.trim()).find(Boolean);
const attr = (doc: Document, selectors: string[], name: string) => selectors.map(s => doc.querySelector(s)?.getAttribute(name) ?? undefined).find(Boolean);
export function extractRedmineTicket(doc: Document = document, location: Location = window.location): ExtractedTicket | null {
  const match = location.pathname.match(/\/issues\/(\d+)(?:\/|$)/);
  if (!match) return null;
  const issueId = Number(match[1]);
  const subject = text(doc, ['#content h2', '.issue .subject h3', '.issue h3'])?.replace(/^#\d+\s*/, '') || `Issue #${issueId}`;
  const project = text(doc, ['#header h1', '.project-jump .drdn-trigger', '.issue .project'])?.replace(/^Project:\s*/i, '');
  const redmineStatus = text(doc, ['.issue .status', '#content .status.attribute .value', '.status.attribute .value']);
  const createdAt = attr(doc, ['time[datetime]', '.created_on time'], 'datetime');
  const updatedAt = attr(doc, ['.updated_on time', '.journal time'], 'datetime');
  return { issueId, subject, url: location.href, instanceUrl: location.origin + location.pathname.replace(/\/issues\/\d+.*$/, ''), project, redmineStatus, createdAt, updatedAt };
}
export function isLikelyRedmineIssue(url = location.href) { return /\/issues\/\d+(?:\/|$|\?)/.test(url); }
