# RedTrace product plan

## Purpose

RedTrace is an open-source, local-first browser extension for people who use Redmine. It complements Redmine; it is not a replacement for a Redmine server, plugin, or API client.

## Product principles

- Work for any field, team, or kind of Redmine issue.
- Keep personal information local to the browser unless the user explicitly exports it.
- Never send private notes, activity, or personal status back to Redmine automatically.
- Read only information already visible to the signed-in user.
- Do not alter Redmine pages or inject an in-page interface.
- Support Chromium browsers and Firefox from the same WXT codebase.

## Current scope

### Browser-native sidebar

- Chrome and Edge: use the browser Side Panel.
- Firefox: use the browser Sidebar.
- The extension toolbar button opens the relevant native panel.
- On a Redmine issue page, show the issue ID, subject, project, Redmine status, a personal status, notes, and activity.
- Offer a direct button to open the separate dashboard.

### Local workspace

- Track issues by Redmine instance URL and issue ID.
- Keep generic personal statuses: To do, In progress, Blocked, and Done.
- Store private notes and activity entries locally in IndexedDB.
- Export JSON and Excel; import JSON backups.
- Provide a dashboard with issue search, notes, activity, aggregate counts, and backup/restore.

### Security and privacy

- No Redmine API access is required.
- No credentials, cookies, API keys, or telemetry are collected.
- No automatic Redmine updates are made.
- Display the local-data boundary clearly in the sidebar and dashboard.

## Out of scope

- Server, environment, deployment, delivery, or saved-list management.
- Company-specific terminology, workflows, integrations, or branding.
- Injected toolbars, banners, or panels inside the Redmine page.
- Cloud synchronization or an external backend.

## Quality gates

- `npx wxt prepare`
- `npx tsc --noEmit`
- `npm run test`
- Chrome/Edge packaging with `npm run zip`
- Firefox packaging with `npm run zip:firefox`
