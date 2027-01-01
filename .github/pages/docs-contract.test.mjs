import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {test} from 'node:test';

const repo = new URL('../../', import.meta.url);
const exists = (path) => existsSync(new URL(path, repo));
const read = (path) => readFileSync(new URL(path, repo), 'utf8');
const redirects = JSON.parse(read('.github/pages/redirects.json'));

const docs = 'user-docs/docs';
const enDocs = 'user-docs/i18n/en/docusaurus-plugin-content-docs/current';
const guides = [
  'getting-started', 'download-install', 'system-packages', 'project-scripts',
  'python', 'javascript', 'dart', 'upgrade', 'configuration', 'troubleshooting',
];

test('preserves both locales for each CLI guide', () => {
  for (const id of guides) {
    assert.ok(exists(`${docs}/${id}.md`), `fa:${id}`);
    assert.ok(exists(`${enDocs}/${id}.md`), `en:${id}`);
    for (const [prefix, locale] of [['', 'fa'], ['/en', 'en']]) {
      const path = `${prefix}/guide/${id}`;
      assert.deepEqual(redirects.routes.find(([from]) => from === path), [
        path, `${prefix}/cli/guide/${id}`, locale,
      ]);
    }
  }
});

test('keeps documented download links aligned with the release and upgrader', () => {
  const release = read('.github/workflows/release.yml');
  const upgrader = read('src/os/upgrade.rs');
  const downloads = [read(`${docs}/download-install.md`), read(`${enDocs}/download-install.md`)];
  assert.ok(release.includes('qbit-${{ matrix.artifact }}-setup.zip'));
  assert.ok(release.includes('qbit-${{ matrix.artifact }}-setup.tar.gz'));
  for (const asset of ['qbit-windows-setup.zip', 'qbit-macos-setup.tar.gz', 'qbit-linux-setup.tar.gz']) {
    assert.ok(upgrader.includes(asset));
    for (const download of downloads) {
      assert.ok(download.includes(`https://github.com/qbit-hub/qbit-cli/releases/latest/download/${asset}`));
    }
  }
});

test('documents every stable top-level CLI command', () => {
  const cli = read('src/cli.rs');
  const gettingStarted = read(`${docs}/getting-started.md`) + read(`${enDocs}/getting-started.md`);
  for (const variant of ['Install', 'Run', 'Py', 'Js', 'Dart', 'Upgrade']) {
    assert.match(cli, new RegExp(`\\b${variant}\\b`));
    assert.ok(gettingStarted.includes(`qbit ${variant.toLowerCase()}`));
  }
});
