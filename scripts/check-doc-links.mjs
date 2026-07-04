import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, relative, resolve, sep } from 'node:path';

const root = process.cwd();
const inputs = ['README.md', 'CONTRIBUTING.md', 'docs'];

function markdownFiles(path) {
  const absolute = resolve(root, path);
  if (!existsSync(absolute)) return [];
  if (statSync(absolute).isFile()) return path.endsWith('.md') ? [absolute] : [];
  return readdirSync(absolute, { withFileTypes: true }).flatMap((entry) =>
    markdownFiles(relative(root, resolve(absolute, entry.name))),
  );
}

function slug(value) {
  return value
    .trim()
    .toLowerCase()
    .replace(/<[^>]+>/g, '')
    .replace(/[`*_~]/g, '')
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .replace(/\s+/g, '-');
}

function headingAnchors(markdown) {
  const counts = new Map();
  const anchors = new Set();
  let fenced = false;
  for (const line of markdown.split(/\r?\n/)) {
    if (/^\s*```/.test(line)) {
      fenced = !fenced;
      continue;
    }
    if (fenced) continue;
    const match = line.match(/^#{1,6}\s+(.+?)\s*#*$/);
    if (!match) continue;
    const base = slug(match[1]);
    const count = counts.get(base) ?? 0;
    anchors.add(count === 0 ? base : `${base}-${count}`);
    counts.set(base, count + 1);
  }
  return anchors;
}

function localTarget(sourceFile, rawTarget) {
  const target = rawTarget.replace(/^<|>$/g, '');
  if (/^(?:https?:|mailto:|tel:|data:)/i.test(target)) return null;
  const [pathPart, fragment = ''] = target.split('#', 2);
  const file =
    pathPart === '' ? sourceFile : resolve(dirname(sourceFile), decodeURIComponent(pathPart));
  return { file, fragment: decodeURIComponent(fragment) };
}

const files = inputs.flatMap(markdownFiles);
const errors = [];
const markdownByFile = new Map(files.map((file) => [file, readFileSync(file, 'utf8')]));
const linkPattern = /!?\[[^\]]*\]\(([^)\s]+)(?:\s+["'][^"']*["'])?\)/g;

for (const [sourceFile, markdown] of markdownByFile) {
  for (const match of markdown.matchAll(linkPattern)) {
    const target = localTarget(sourceFile, match[1]);
    if (!target) continue;
    const displaySource = relative(root, sourceFile);
    if (!target.file.startsWith(`${root}${sep}`) && target.file !== root) {
      errors.push(`${displaySource}: link escapes the repository: ${match[1]}`);
      continue;
    }
    if (!existsSync(target.file) || !statSync(target.file).isFile()) {
      errors.push(`${displaySource}: missing local link target: ${match[1]}`);
      continue;
    }
    if (target.fragment !== '') {
      const targetMarkdown = readFileSync(target.file, 'utf8');
      if (!headingAnchors(targetMarkdown).has(target.fragment.toLowerCase())) {
        errors.push(`${displaySource}: missing heading fragment: ${match[1]}`);
      }
    }
  }
}

if (errors.length > 0) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log(`Checked local links in ${files.length} Markdown files.`);
}
