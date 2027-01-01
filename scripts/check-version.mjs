import { readFile } from 'node:fs/promises';

/**
 * 版本校验：package.json 的 version 必须等于 releases 最新一条，
 * 并检查版本号格式、版本倒序、日期合法且不倒退。
 */
const pkg = JSON.parse(await readFile('package.json', 'utf8'));
const about = await readFile('src/data/about.ts', 'utf8');
const pkgVersion = String(pkg.version ?? '');
const listMatch = about.match(/export const releases: Release\[\] = \[([\s\S]*?)\n\];/);
if (!listMatch) {
  console.error('Version check failed: no `releases` list found in src/data/about.ts');
  process.exit(1);
}

const entries = [...listMatch[1].matchAll(/\{\s*version:\s*'v([^']+)'\s*,\s*date:\s*'([^']+)'\s*\}/g)].map(
  ([, version, date]) => ({ version, date }),
);
if (entries.length === 0) {
  console.error('Version check failed: `releases` has no entries');
  process.exit(1);
}

const errors = [];
const versionPattern = /^\d+\.\d+\.\d+$/;
/** @param {string} date */
const isValidDate = (date) =>
  /^\d{4}-\d{2}-\d{2}$/.test(date) && new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10) === date;
/** @param {string} version @returns {number[]} */
const parseVersion = (version) => version.split('.').map(Number);
/** @param {string} a @param {string} b */
const compareVersions = (a, b) => {
  const [a1, a2, a3] = parseVersion(a);
  const [b1, b2, b3] = parseVersion(b);
  return a1 - b1 || a2 - b2 || a3 - b3;
};

if (!versionPattern.test(pkgVersion)) errors.push(`package.json version "${pkgVersion}" is not MAJOR.MINOR.PATCH`);
const seen = new Set();
entries.forEach((entry, index) => {
  if (!versionPattern.test(entry.version)) errors.push(`release "${entry.version}" is not MAJOR.MINOR.PATCH`);
  if (!isValidDate(entry.date)) errors.push(`release v${entry.version} has invalid date "${entry.date}"`);
  if (seen.has(entry.version)) errors.push(`duplicate release version v${entry.version}`);
  seen.add(entry.version);
  if (index === 0) return;
  const prev = entries[index - 1];
  if (compareVersions(prev.version, entry.version) <= 0) {
    errors.push(`releases must be newest first: v${prev.version} appears before v${entry.version}`);
  }
  if (isValidDate(prev.date) && isValidDate(entry.date) && prev.date < entry.date) {
    errors.push(`release dates must not go backwards: v${prev.version} (${prev.date}) before v${entry.version} (${entry.date})`);
  }
});
if (entries[0].version !== pkgVersion) {
  errors.push(`package.json is ${pkgVersion} but the latest release is v${entries[0].version}`);
}

if (errors.length > 0) {
  console.error('Version check failed:');
  errors.forEach((error) => console.error(`- ${error}`));
  console.error('Run `npm run release -- patch|minor|major` to keep package.json and src/data/about.ts in sync.');
  process.exit(1);
}

console.log(`Version check passed: ${pkgVersion} (${entries.length} releases)`);
