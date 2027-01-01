import {copyFileSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';

const origin = 'https://docs.qbit.click';
const {defaultLocale, routes, assets} = JSON.parse(readFileSync(new URL('./redirects.json', import.meta.url), 'utf8'));
const output = resolve(process.argv[2] ?? '.pages-output');
const validPath = /^\/(?:[a-z0-9][a-z0-9._-]*(?:\/[a-z0-9][a-z0-9._-]*)*\/?)?$/i;
const internalPath = /^\/(?:fa\/)?ai-tooling(?:[/.]|$)/i;
const labels = {
  en: {title: 'Documentation moved', heading: 'These docs have moved', link: 'Open the documentation', missing: 'Page not found'},
  fa: {title: 'مستندات منتقل شده‌اند', heading: 'این مستندات منتقل شده‌اند', link: 'باز کردن مستندات', missing: 'صفحه پیدا نشد'},
};

function checkPath(path) {
  if (!validPath.test(path) || internalPath.test(path)) throw new Error(`Unexpected Pages path: ${path}`);
}

function write(file, content) {
  const destination = join(output, file);
  mkdirSync(dirname(destination), {recursive: true});
  writeFileSync(destination, content, {flag: 'wx'});
}

function page(locale, title, head, body) {
  const direction = locale === 'fa' ? 'rtl' : 'ltr';
  return `<!doctype html>
<html lang="${locale}" dir="${direction}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex, follow">
  <title>${title}</title>${head}
</head>
<body>
  <main>${body}</main>
</body>
</html>
`;
}

mkdirSync(output);
write('.nojekyll', '');
for (const [from, to, locale] of routes) {
  checkPath(from);
  checkPath(to);
  const destination = origin + to;
  const {title, heading, link} = labels[locale];
  const redirect = page(locale, title,
    `\n  <link rel="canonical" href="${destination}">\n  <script>location.replace(${JSON.stringify(destination)} + location.search + location.hash);</script>`,
    `<h1>${heading}</h1><a href="${destination}">${link}</a>`);
  const path = from.slice(1);
  write(join(path, 'index.html'), redirect);
  if (path) write(`${path}.html`, redirect);
}

for (const [from, source] of assets) {
  checkPath(from);
  checkPath(`/${source}`);
  const destination = join(output, from.slice(1));
  mkdirSync(dirname(destination), {recursive: true});
  copyFileSync(source, destination);
}

const {missing, link} = labels[defaultLocale];
write('404.html', page(defaultLocale, missing, '', `<h1>${missing}</h1><a href="${origin}/">${link}</a>`));
console.log(`Built ${routes.length} redirect routes and ${assets.length} static asset aliases`);
