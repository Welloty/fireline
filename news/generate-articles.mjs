import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const newsDir = path.dirname(fileURLToPath(import.meta.url));
const outputDir = path.join(newsDir, 'articles');
const [template, news] = await Promise.all([
    readFile(path.join(newsDir, 'article.html'), 'utf8'),
    readFile(path.join(newsDir, 'data', 'list.json'), 'utf8').then(JSON.parse)
]);

function escapeAttribute(value) {
    return String(value ?? '')
        .replaceAll('&', '&amp;')
        .replaceAll('"', '&quot;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;');
}

function setMeta(html, selector, value) {
    const escaped = escapeAttribute(value);
    const selectorPattern = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const pattern = new RegExp(`(<meta\\s+${selectorPattern}\\s+content=")[^"]*(")`, 'i');
    return html.replace(pattern, (_, prefix, suffix) => `${prefix}${escaped}${suffix}`);
}

const publishedItems = news.filter(item => item.published !== false && /^[a-z0-9]+(?:[.-][a-z0-9]+)*$/.test(item.slug || ''));
const manifestPath = path.join(outputDir, 'manifest.json');
let previousSlugs = [];
try {
    previousSlugs = JSON.parse(await readFile(manifestPath, 'utf8'));
} catch {}

let generated = 0;
for (const item of publishedItems) {

    const title = item.title || 'Новость Fireline';
    const description = item.description || title;
    const url = `https://fireline.dev/news/articles/${encodeURIComponent(item.slug)}/`;
    const image = item.image && item.image !== '...'
        ? new URL(item.image, 'https://fireline.dev/news/').href
        : 'https://fireline.dev/fireline.avif';

    let html = template
        .replace(/<title>[\s\S]*?<\/title>/i, () => `<title>${escapeAttribute(title)} — Fireline</title>`)
        .replace(/(<meta\s+name="description"\s+content=")[^"]*(")/i,
            (_, prefix, suffix) => `${prefix}${escapeAttribute(description)}${suffix}`)
        .replace(/<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i, `<link rel="canonical" href="${escapeAttribute(url)}">`)
        .replace(/<body\s+class="theme-dark">/i, `<body class="theme-dark" data-article-slug="${escapeAttribute(item.slug)}">`)
        .replace(/<meta\s+name="viewport"[^>]*>/i, match => `${match}\n    <base href="/news/">`);

    for (const [selector, value] of [
        ['property="og:title"', `${title} — Fireline`],
        ['property="og:description"', description],
        ['property="og:image"', image],
        ['property="og:url"', url],
        ['name="twitter:title"', `${title} — Fireline`],
        ['name="twitter:description"', description],
        ['name="twitter:image"', image]
    ]) {
        html = setMeta(html, selector, value);
    }

    const pageDir = path.join(outputDir, item.slug);
    await mkdir(pageDir, { recursive: true });
    await writeFile(path.join(pageDir, 'index.html'), html);
    generated++;
}

const publishedSlugs = publishedItems.map(item => item.slug);
for (const staleSlug of previousSlugs) {
    if (publishedSlugs.includes(staleSlug) || !/^[a-z0-9]+(?:[.-][a-z0-9]+)*$/.test(staleSlug)) continue;
    const stalePath = path.join(outputDir, staleSlug, 'index.html');
    await writeFile(stalePath, '<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>Новость не найдена — Fireline</title></head><body><main><h1>Новость не найдена</h1><a href="/news/">Все новости</a></main></body></html>');
}
await mkdir(outputDir, { recursive: true });
await writeFile(manifestPath, `${JSON.stringify(publishedSlugs, null, 2)}\n`);

console.log(`Generated ${generated} published article page(s) in news/articles/.`);
