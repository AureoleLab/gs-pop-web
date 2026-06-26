import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distDir = path.join(projectRoot, 'dist');
const inputHtmlPath = path.join(distDir, 'index.html');
const outputHtmlPath = path.join(distDir, 'gs-pop-web-standalone.html');

function resolveDistAsset(assetPath) {
  const normalized = assetPath.replace(/^\//, '');
  const resolved = path.resolve(distDir, normalized);

  if (!resolved.startsWith(distDir + path.sep)) {
    throw new Error(`Refusing to inline asset outside dist: ${assetPath}`);
  }

  return resolved;
}

async function inlineStyles(html) {
  const stylesheetPattern =
    /<link\s+rel="stylesheet"\s+crossorigin\s+href="([^"]+)"\s*>|<link\s+rel="stylesheet"\s+href="([^"]+)"\s*>/g;

  return html.replace(stylesheetPattern, (_match, crossoriginHref, href) => {
    const assetPath = crossoriginHref ?? href;
    return `<!-- inline-css:${assetPath} -->\n<style data-standalone-inline="css:${assetPath}"></style>`;
  });
}

async function fillInlineStyles(html) {
  const stylePattern =
    /<style data-standalone-inline="css:([^"]+)"><\/style>/g;
  const replacements = [];

  for (const match of html.matchAll(stylePattern)) {
    const assetPath = match[1];
    const css = (await readFile(resolveDistAsset(assetPath), 'utf8')).replace(
      /<\/style/gi,
      '<\\/style',
    );
    replacements.push([
      match[0],
      `<style data-standalone-inline="css:${assetPath}">\n${css}\n</style>`,
    ]);
  }

  return replacements.reduce((nextHtml, [from, to]) => nextHtml.replace(from, () => to), html);
}

async function inlineScripts(html) {
  const scriptPattern =
    /<script\s+type="module"\s+crossorigin\s+src="([^"]+)"><\/script>|<script\s+type="module"\s+src="([^"]+)"><\/script>/g;
  const replacements = [];

  for (const match of html.matchAll(scriptPattern)) {
    const assetPath = match[1] ?? match[2];
    const js = (await readFile(resolveDistAsset(assetPath), 'utf8')).replace(
      /<\/script/gi,
      '<\\/script',
    );
    replacements.push([
      match[0],
      `<!-- inline-js:${assetPath} -->\n<script type="module" data-standalone-inline="js:${assetPath}">\n${js}\n</script>`,
    ]);
  }

  return replacements.reduce((nextHtml, [from, to]) => nextHtml.replace(from, () => to), html);
}

async function main() {
  const sourceHtml = await readFile(inputHtmlPath, 'utf8');
  const withStylePlaceholders = await inlineStyles(sourceHtml);
  const withStyles = await fillInlineStyles(withStylePlaceholders);
  const standaloneHtml = await inlineScripts(withStyles);

  await writeFile(outputHtmlPath, standaloneHtml, 'utf8');
  console.log(`Wrote ${path.relative(projectRoot, outputHtmlPath)}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
