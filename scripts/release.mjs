import { readFile, writeFile } from 'node:fs/promises';

/**
 * 发版脚本：递增 package.json 的版本号，并在 src/data/about.ts 的 releases 顶部
 * 追加一条只含版本号与发布日期的记录。
 * 用法：npm run release -- patch|minor|major
 */
const bump = process.argv[2];
if (!['patch', 'minor', 'major'].includes(bump)) {
  console.error('Usage: npm run release -- <patch|minor|major>');
  process.exit(1);
}

const pkgPath = 'package.json';
const aboutPath = 'src/data/about.ts';
const pkg = JSON.parse(await readFile(pkgPath, 'utf8'));
const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(String(pkg.version ?? ''));
if (!match) {
  console.error(`Release failed: invalid version "${pkg.version}" in package.json`);
  process.exit(1);
}

let [major, minor, patch] = match.slice(1).map(Number);
if (bump === 'major') {
  major += 1;
  minor = 0;
  patch = 0;
} else if (bump === 'minor') {
  minor += 1;
  patch = 0;
} else {
  patch += 1;
}
const nextVersion = `${major}.${minor}.${patch}`;
const now = new Date();
const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

const about = await readFile(aboutPath, 'utf8');
const listPattern = /(export const releases: Release\[\] = \[\n)([\s\S]*?)(\n\];)/;
const listMatch = about.match(listPattern);
if (!listMatch) {
  console.error('Release failed: could not find `export const releases: Release[] = [...]` in src/data/about.ts');
  process.exit(1);
}
if (about.includes(`version: 'v${nextVersion}'`)) {
  console.error(`Release failed: v${nextVersion} is already listed in src/data/about.ts`);
  process.exit(1);
}

const entry = `  { version: 'v${nextVersion}', date: '${date}' },`;
const nextAbout = about.replace(listPattern, (_, head, body, tail) => `${head}${entry}\n${body}${tail}`);
pkg.version = nextVersion;
await writeFile(aboutPath, nextAbout, 'utf8');
await writeFile(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`, 'utf8');
console.log(`Released v${nextVersion} (${date})`);
console.log('Next: review the diff, run `npm run build`, then commit and push.');
