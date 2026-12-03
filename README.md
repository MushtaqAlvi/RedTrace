# RedTrace: Redmine Browser Extension

<p align="center">
  <img src="public/icons/redtrace-128.png" width="128" alt="RedTrace icon" />
</p>

<p align="center">
  A local-first <strong>Redmine browser extension</strong> for private issue notes, personal status, activity tracking, and to-do lists in Chrome, Edge, and Firefox.
</p>

<p align="center">
  <a href="https://mushtaqalvi.github.io/RedTrace/">Project website</a> · <a href="https://github.com/MushtaqAlvi/RedTrace/releases">Releases</a> · <a href="https://github.com/MushtaqAlvi/RedTrace/issues">Report an issue</a>
</p>

## Private Redmine issue tracking in your browser

RedTrace gives Redmine users a private, local-first workspace without modifying the Redmine portal. Open a Redmine issue, select the RedTrace extension button, and use the browser-native sidebar to keep personal notes, a simple status, and activity entries. The dashboard provides a searchable, cross-issue view, a private to-do list, saved-issue management, and portable exports.

- **Native browser sidebar** — Chrome/Edge use the Side Panel; Firefox uses its Sidebar. RedTrace does not add an in-page panel or change Redmine HTML.
- **Issue-aware, never automatic** — reads only the issue details already visible in the current Redmine tab. An issue is saved only when you add it, save a note, change its personal status, or record activity.
- **Universal workflow** — use simple statuses (`To do`, `In progress`, `Blocked`, and `Done`), notes, activities, and a private to-do list for any type of work.
- **Local by default** — personal data is stored in the browser's extension-local IndexedDB, protected by a local recovery snapshot, and is never posted to Redmine.
- **Dashboard and exports** — search notes by text or ticket ID, manage saved issues, and export JSON or Excel backups.

## Why use RedTrace?

- Keep personal working notes separate from shared Redmine comments and updates.
- Track your own progress across Redmine issues with clear, local-only statuses and activity history.
- Use one Redmine companion extension across Chrome, Microsoft Edge, and Firefox.
- Export your local data whenever you need a portable JSON or Excel backup.

## Is RedTrace a Redmine plugin?

No. RedTrace is a standalone browser extension for Redmine, not a Redmine server plugin. It works beside supported Redmine issue pages and does not require server access, an API key, or changes to your Redmine installation.

## Privacy and permissions

RedTrace does not collect passwords, cookies, Redmine API keys, or telemetry. It never submits notes, activities, or status changes to Redmine.

The extension uses a lightweight content script only to read the visible information on Redmine issue pages; it does not render, insert, or modify page HTML. Your local data is protected by your browser profile and device. JSON and Excel exports are plaintext, so store them securely.

## Use it

1. Open a Redmine issue (`/issues/:id`) in a browser tab.
2. Click the RedTrace extension button to open the browser sidebar.
3. Select **Add issue**, add a note, change your personal status, or record activity to save the issue locally.
4. Open the full dashboard from the sidebar to manage saved issues, search notes, and maintain your private to-do list.

If the current tab is not a Redmine issue, the sidebar shows a short explanation and a dashboard link.

## Screenshots

### Issue sidebar

The browser-native sidebar keeps issue notes, personal status, and activity alongside the Redmine ticket without changing the Redmine page.

![RedTrace sidebar beside a Redmine issue](Screenshots/SidePanel.png)

### Dashboard

The dashboard provides a searchable, cross-issue overview of locally tracked work and export options.

![RedTrace dashboard](Screenshots/Dashboard.png)

## Project website

The public project website is published at [mushtaqalvi.github.io/RedTrace](https://mushtaqalvi.github.io/RedTrace/). Its source is in [`site/`](site/), with SEO metadata, structured software data, a sitemap, and crawler rules included.

The **Deploy GitHub Pages** workflow automatically publishes changes to the website or screenshots after they reach `main`. Before the first deployment, select **GitHub Actions** as the publishing source in the repository’s **Settings → Pages** page.

## Build and install

Install dependencies and run checks:

```powershell
npm install
npx wxt prepare
npx tsc --noEmit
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
- Requires Firefox desktop 140 or later; Firefox for Android requires version 142 or later.

The Chrome/Edge and Firefox folders use different manifest formats; do not load one browser's output in the other.

## Continuous integration and releases

GitHub Actions validates every pull request and push to `main`. It prepares WXT's generated TypeScript configuration, type-checks, tests, packages Chrome and Firefox builds, and retains their ZIPs as workflow artifacts for 14 days.

To publish a GitHub Release, update the version and [CHANGELOG.md](CHANGELOG.md), then push a matching tag:

```powershell
git tag v0.1.0
git push origin v0.1.0
```

The release workflow builds both browser packages and attaches them to the GitHub Release.

## Project structure

| Path                        | Purpose                                                    |
| --------------------------- | ---------------------------------------------------------- |
| `entrypoints/sidepanel/`    | Cross-browser native sidebar UI                            |
| `entrypoints/content.tsx`   | Read-only Redmine issue detector; no UI injection          |
| `entrypoints/dashboard/`    | Separate full-page dashboard                               |
| `entrypoints/background.ts` | Browser sidebar activation and issue hand-off              |
| `utils/`                    | IndexedDB, backup/export, and defensive Redmine extraction |
| `tests/`                    | Automated tests and DOM fixtures                           |

## Contributing

Contributions and bug reports are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md), [SECURITY.md](SECURITY.md), and the [Code of Conduct](CODE_OF_CONDUCT.md).

## License

RedTrace is released under the [MIT License](LICENSE). It is an independent open-source project and is not affiliated with Redmine.
