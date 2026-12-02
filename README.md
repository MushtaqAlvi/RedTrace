# RedTrace

<p align="center">
  <img src="public/icons/redtrace-128.png" width="128" alt="RedTrace icon" />
</p>

<p align="center">
  A local-first personal engineering companion for <a href="https://www.redmine.org/">Redmine</a>.<br/>
  Track private work, technical notes, environments, and deliveries without changing your Redmine server.
</p>

<p align="center">
  <a href="https://github.com/MushtaqAlvi/RedTrace">GitHub</a> ·
  <a href="https://github.com/MushtaqAlvi/RedTrace/issues">Report a bug</a> ·
  <a href="CONTRIBUTING.md">Contributing</a> ·
  <a href="SECURITY.md">Security</a>
</p>

## Why RedTrace?

RedTrace adds a private, browser-local work layer to the Redmine portal you already use. It is designed for teams managing investigations, environments, personal notes, and delivery history across multiple client portals.

- **Local by default** — personal records are stored in IndexedDB in your browser profile.
- **Respectful integration** — uses the Redmine page DOM and never bypasses Redmine permissions.
- **No accidental updates** — personal notes and work logs are not posted to Redmine.
- **Multi-portal safe** — ticket identity includes both the portal URL and Redmine issue ID.
- **Portable data** — export JSON backups and Excel workbooks from the dashboard.

## Features

- Automatic detection of Redmine `/issues/:id` pages.
- In-page personal ticket panel with independent status, private notes, work logs, environments, savelist summaries, and delivery summaries.
- Full dashboard with real local statistics, ticket search, notes, work logs, environment records, backup/restore, and Excel export.
- Versioned Dexie/IndexedDB data model for tickets, notes, work logs, savelists, revisions, deliveries, and rejections.
- Chrome/Edge Manifest V3 build and a Firefox-compatible build.

## Privacy and security

RedTrace does not collect passwords, cookies, Redmine API keys, or telemetry. It does not transmit ticket data to an external service. Browser-local data is protected only as well as the browser profile and device; use approved encrypted storage when sharing JSON or Excel exports.

See [SECURITY.md](SECURITY.md) for vulnerability reporting and the security boundary.

## Quick start

```powershell
npm install
npm run dev
```

Open a Redmine issue in the browser started by WXT. RedTrace reads only information visible to your authenticated Redmine user.

## Build and install

Run the test suite before distributing a build:

```powershell
npm run test
```

### Chrome and Microsoft Edge

```powershell
npm run build
npm run zip
```

- Unpacked build: `.output/chrome-mv3`
- Package: `.output/redtrace-0.1.0-chrome.zip`
- Install: open **Extensions**, enable **Developer mode**, choose **Load unpacked**, then select `.output/chrome-mv3`.

### Firefox

```powershell
npm run build:firefox
npm run zip:firefox
```

- Unpacked build: `.output/firefox-mv2`
- Package: `.output/redtrace-0.1.0-firefox.zip`
- Temporary install: open `about:debugging#/runtime/this-firefox`, choose **Load Temporary Add-on**, and select `.output/firefox-mv2/manifest.json`.

The Chrome/Edge and Firefox folders use different manifest formats; do not load one browser's output in the other.

## Continuous integration and releases

GitHub Actions verifies every pull request and every push to `main`. It type-checks, tests, packages both browser targets, and retains the Chrome and Firefox ZIPs as workflow artifacts for 14 days.

To publish a release, update the package version and [CHANGELOG.md](CHANGELOG.md), then create a matching version tag:

```powershell
git tag v0.1.0
git push origin v0.1.0
```

The release workflow validates the tag against `package.json`, builds both packages, and creates or updates the GitHub Release with the Chrome and Firefox ZIPs attached.

## Development

```powershell
npm run dev
npm run test:watch
```

The extension source lives in `entrypoints/`, shared UI components live in `components/`, and the local persistence and Redmine extraction layers live in `utils/`.

## Project structure

| Path | Purpose |
| --- | --- |
| `entrypoints/` | WXT background, content, and dashboard entrypoints |
| `components/` | Reusable React UI |
| `utils/db.ts` | Versioned Dexie schema and local data stores |
| `utils/redmine.ts` | Defensive DOM extraction for Redmine issues |
| `public/icons/` | Extension icons at browser-required sizes |
| `tests/` | Automated tests and DOM fixtures |

## Contributing

Contributions, ideas, and bug reports are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) and follow the [Code of Conduct](CODE_OF_CONDUCT.md). For security reports, do not open a public issue; follow [SECURITY.md](SECURITY.md).

## License

RedTrace is released under the [MIT License](LICENSE).

## Credits

Created and maintained by [Saqlaindev](https://github.com/MushtaqAlvi). RedTrace is an independent open-source project and is not affiliated with Redmine.
