/**
 * `npm run audit:data`: validates every data file against its schema, then checks every
 * cross-file reference (asset ids, items, npcs, quests, dialogues, sounds, message kinds)
 * against the pipeline manifest. Prints every issue and exits with 1 when there is an error.
 * The unit test `data.test.ts` and the browser tests require the same zero.
 */
import { readFileSync } from 'node:fs';
import { loadGameData } from '../src/data/index';
import { checkReferences } from '../src/data/references';
import { Manifest } from '../src/data/schemas';

const manifest = Manifest.parse(JSON.parse(readFileSync(new URL('../public/assets/manifest.json', import.meta.url), 'utf8')));
const data = loadGameData();
const issues = checkReferences(data, manifest);
const errors = issues.filter((i) => i.severity === 'error');
const warnings = issues.filter((i) => i.severity === 'warning');

for (const i of issues) console.log(`${i.severity === 'error' ? 'ERROR  ' : 'warning'} ${i.file}: ${i.message}`);
console.log(`\n${manifest.assets.length} assets in the manifest, ${errors.length} errors, ${warnings.length} warnings.`);
process.exitCode = errors.length ? 1 : 0;
