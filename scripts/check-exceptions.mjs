// eslint-suppressions.json lists the files that broke an import rule when the rules were added.
// ESLint fails on an entry that is no longer needed. This fails when a rule has more exceptions
// than on another commit, so the list can only get shorter. Moving an exception between files is
// fine. Usage: node scripts/check-exceptions.mjs <commit>
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const file = 'eslint-suppressions.json';
const commit = process.argv[2] ?? 'origin/main';

function countByRule(json) {
  const counts = new Map();
  for (const rules of Object.values(JSON.parse(json)))
    for (const [rule, { count }] of Object.entries(rules))
      counts.set(rule, (counts.get(rule) ?? 0) + count);
  return counts;
}

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' });
if (git('ls-tree', '--name-only', commit, file) === '') {
  console.log(`${commit} has no ${file} to compare with.`);
  process.exit(0);
}

const before = countByRule(git('show', `${commit}:${file}`));
const grown = [...countByRule(readFileSync(file, 'utf8'))].filter(
  ([rule, count]) => count > (before.get(rule) ?? 0),
);
if (grown.length > 0) {
  console.error(`${file} may only get shorter. Fix the import instead of adding an exception:`);
  for (const [rule, count] of grown)
    console.error(`- ${rule}: ${before.get(rule) ?? 0} exceptions before, ${count} now`);
  process.exit(1);
}
console.log('No exceptions were added.');
