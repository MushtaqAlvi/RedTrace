import { defineConfig } from 'wxt';

export default defineConfig({
  manifest: {
    name: 'RedTrace — Redmine Companion',
    description: 'A local-first sidebar for notes and activity on Redmine issues.',
    homepage_url: 'https://github.com/MushtaqAlvi/RedTrace',
    icons: {
      '16': 'icons/redtrace-16.png',
      '32': 'icons/redtrace-32.png',
      '48': 'icons/redtrace-48.png',
      '64': 'icons/redtrace-64.png',
      '128': 'icons/redtrace-128.png',
    },
    permissions: ['storage', 'downloads'],
    optional_host_permissions: ['https://*/*', 'http://*/*'],
    action: {
      default_title: 'Open RedTrace sidebar',
      default_icon: { '16': 'icons/redtrace-16.png', '32': 'icons/redtrace-32.png', '48': 'icons/redtrace-48.png' },
    },
    browser_specific_settings: {
      gecko: {
        id: 'redtrace@saqlaindev.com',
        strict_min_version: '140.0',
        data_collection_permissions: {
          required: ['none'],
        },
      },
      gecko_android: {
        strict_min_version: '142.0',
      },
    },
  },
  vite: () => ({
    plugins: [{
      name: 'redtrace-ascii-extension-output',
      generateBundle(_, bundle) {
        // Chromium rejects U+FFFF emitted by Dexie's minified bundle and reports it
        // as a UTF-8 error. Escaping non-ASCII output avoids that loader defect.
        for (const output of Object.values(bundle)) {
          if (output.type === 'chunk') output.code = output.code.replace(/[^\x00-\x7F]/g, char => `\\u${char.codePointAt(0)!.toString(16).padStart(4, '0')}`);
        }
      },
    }],
  }),
});
