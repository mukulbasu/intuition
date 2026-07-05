#!/usr/bin/env node
/**
 * Converts static HTML landing pages to Astro pages.
 * Usage: node scripts/html-to-astro.mjs <input.html> <output.astro>
 */
import fs from 'node:fs';
import path from 'node:path';

const [inputPath, outputPath] = process.argv.slice(2);
if (!inputPath || !outputPath) {
  console.error('Usage: node scripts/html-to-astro.mjs <input.html> <output.astro>');
  process.exit(1);
}

const html = fs.readFileSync(inputPath, 'utf8');

const title = html.match(/<title>([^<]*)<\/title>/i)?.[1]?.replace(/&amp;/g, '&') ?? 'Intuition Process';
const description = html.match(/<meta name="description" content="([^"]*)"/i)?.[1]?.replace(/&amp;/g, '&') ?? '';
const ogTitle = html.match(/<meta property="og:title" content="([^"]*)"/i)?.[1]?.replace(/&amp;/g, '&');
const ogImage = html.match(/<meta property="og:image" content="([^"]*)"/i)?.[1];

const fontLinks = [...html.matchAll(/<link[^>]+fonts\.googleapis\.com[^>]+>/gi)].map((m) => m[0]);

const styleMatch = html.match(/<style>([\s\S]*?)<\/style>/i);
const styles = styleMatch?.[1] ?? '';

const bodyMatch = html.match(/<body[^>]*>([\s\S]*?)<script/i) ?? html.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
let body = bodyMatch?.[1]?.trim() ?? '';

const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/i);
const script = scriptMatch?.[1]?.trim() ?? '';

body = body.replace(/src="assets\//g, 'src="/assets/');
body = body.replace(/content="assets\//g, 'content="/assets/');

const ogMeta = [
  ogTitle ? `const ogTitle = ${JSON.stringify(ogTitle)};` : '',
  ogImage ? `const ogImage = ${JSON.stringify(ogImage.replace(/^assets\//, '/assets/'))};` : '',
].filter(Boolean).join('\n');

const astro = `---
const title = ${JSON.stringify(title)};
const description = ${JSON.stringify(description)};
${ogMeta}
---
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>{title}</title>
  ${description ? `<meta name="description" content={description} />` : ''}
  ${ogTitle ? `<meta property="og:title" content={title} />` : ''}
  ${ogImage ? `<meta property="og:image" content={ogImage} />` : ''}
${fontLinks.map((l) => '  ' + l).join('\n')}
  <style is:global>${styles}</style>
</head>
<body>
${body}
${script ? `<script is:inline>\n${script}\n</script>` : ''}
</body>
</html>
`;

fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, astro);
console.log('Wrote', outputPath);
