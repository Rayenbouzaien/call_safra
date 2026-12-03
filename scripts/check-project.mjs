import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import { CHALLENGES } from '../src/challenges/registry.js';
import { TIMELINE_THEMES } from '../src/design-system/themes/timeline-themes.js';

assert.ok(CHALLENGES.length > 0, 'At least one challenge must be registered.');
assert.equal(new Set(CHALLENGES.map((item) => item.id)).size, CHALLENGES.length, 'Challenge IDs must be unique.');
assert.equal(new Set(CHALLENGES.map((item) => item.number)).size, CHALLENGES.length, 'Challenge numbers must be unique.');

const themeIds = new Set(TIMELINE_THEMES.map((theme) => theme.id));

for (const challenge of CHALLENGES) {
  const folder = `../src/challenges/${challenge.id}`;
  await access(new URL(`${folder}/entry.js`, import.meta.url));
  await access(new URL(`${folder}/styles/challenge.css`, import.meta.url));
  await access(new URL(`${folder}/README.md`, import.meta.url));
  assert.ok(themeIds.has(challenge.timelineStage), `${challenge.id} references an unknown timeline theme.`);
  assert.equal(challenge.route, `/defi/${challenge.number}`);
  assert.equal(challenge.chapterRoute, `/chapter/${challenge.number}`);

  const challengeModule = await challenge.load();
  assert.equal(typeof challengeModule.render, 'function', `${challenge.id} must export render().`);
  const markup = challengeModule.render({ challenge });
  assert.ok(markup.includes(`challenge--${challenge.id}`), `${challenge.id} must use its own root CSS namespace.`);
  assert.ok(markup.includes(challenge.title), `${challenge.id} must render its registry title.`);

  const stylesheet = await readFile(new URL(`${folder}/styles/challenge.css`, import.meta.url), 'utf8');
  assert.ok(stylesheet.includes(`.challenge--${challenge.id}`), `${challenge.id} stylesheet is not scoped to its root class.`);
}

const packageJson = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
assert.equal(packageJson.dependencies, undefined, 'This scaffold must remain dependency-free.');
assert.equal(packageJson.devDependencies, undefined, 'This scaffold must remain dependency-free.');

console.log(`Architecture check passed: ${CHALLENGES.length} independent challenge entries, scoped styles, themes and routes verified.`);
