# Changelog

All notable changes to RedTrace are documented here.

## [0.2.0] - 2026-12-03

### Added

- Dedicated to-do list with local create, edit, completion, and delete actions.
- Saved-issue create, edit, and delete controls in the dashboard.
- Separate Notes filters for note text and ticket ID.

### Changed

- Redmine issue detection is now read-only; an issue is saved only after the user adds it or records private work against it.
- Preserved existing IndexedDB stores through a non-destructive schema upgrade, with an extension-storage recovery snapshot.
- Reworked the dashboard into focused view modules with responsive, fixed-header issue results.

## [0.1.1] - 2026-12-03

### Fixed

- Aligned Chrome and Edge toolbar behavior with Firefox: clicking the extension icon opens the native browser panel, and the panel can open the separate dashboard.

### Added

- GitHub Actions pipeline that validates, packages, retains, and releases Chrome and Firefox ZIPs.
- Browser-native RedTrace sidebar: Chrome/Edge Side Panel and Firefox Sidebar.
- Generic issue notes, activity entries, statuses, dashboard, JSON backup, and Excel export.

### Changed

- Removed the in-page Redmine panel and all environment, delivery, and saved-list features.
- Reworked the extension as a universal Redmine companion with no company-specific workflow terminology.
- Replaced the React UI runtime with safe DOM rendering and aligned Firefox compatibility metadata for AMO validation.

## [0.1.0] - 2026-12-03

### Added

- WXT-based Chrome/Edge and Firefox extension builds.
- Local Redmine issue tracking, notes, activity, dashboard, backup/restore, and Excel export.
- Professional extension icon set and open-source project documentation.

### Security

- Local-first data storage with no telemetry, credentials, cookie collection, or automatic Redmine submissions.
