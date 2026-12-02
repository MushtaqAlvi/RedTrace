import { describe, expect, it } from 'vitest';
import { extractRedmineTicket, isLikelyRedmineIssue } from '../utils/redmine';

describe('Redmine issue detection', () => {
  it('recognizes a standard Redmine issue URL', () => expect(isLikelyRedmineIssue('https://redmine.example.org/client/issues/124?tab=history')).toBe(true));
  it('rejects non-issue pages', () => expect(isLikelyRedmineIssue('https://redmine.example.org/projects/payments')).toBe(false));
  it('extracts available DOM data with graceful selectors', () => {
    const selectors: Record<string, { textContent?: string; getAttribute?: (name: string) => string | null }> = {
      '#header h1': { textContent: 'Payments' }, '#content h2': { textContent: '#124 Fix account locking' },
      '#content .status.attribute .value': { textContent: 'In Progress' }, 'time[datetime]': { getAttribute: () => '2026-12-01T10:20:00Z' },
    };
    const doc = { querySelector: (selector: string) => selectors[selector] ?? null } as unknown as Document;
    const loc = new URL('https://redmine.example.org/client/issues/124') as unknown as Location;
    expect(extractRedmineTicket(doc, loc)).toMatchObject({ issueId: 124, subject: 'Fix account locking', project: 'Payments', redmineStatus: 'In Progress', instanceUrl: 'https://redmine.example.org/client' });
  });
});
