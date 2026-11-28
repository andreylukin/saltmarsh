import assert from "node:assert/strict";
import { createServer } from "vite";
import { chromium } from "playwright";
import { normalizeCharacter } from "../prototype/character.js";

assert.deepEqual(normalizeCharacter(null), { name: "", appearance: "hooded", background: "unspecified" });
assert.equal(normalizeCharacter({ appearance: "bad", background: "bad" }).background, "unspecified");
assert.deepEqual(normalizeCharacter({ name: `  ${'x'.repeat(30)}  `, appearance: "bareheaded", background: "newcomer" }), { name: 'x'.repeat(28), appearance: "bareheaded", background: "newcomer" });
assert.deepEqual(normalizeCharacter({ name: 42, appearance: null, background: [] }), { name: "", appearance: "hooded", background: "unspecified" });
const server = await createServer({ server: { host: "127.0.0.1", port: 0 }, logLevel: "error" });
await server.listen();
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.fulfill({ status: 200, body: "" }));
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?lookdev`);
  await page.locator('#companyName').fill('Tide Co');
  await page.getByRole('button', { name: 'Customize character' }).click();
  await page.getByLabel('Name', { exact: true }).fill('Robin');
  await page.locator('select').nth(0).selectOption('bareheaded');
  await page.locator('select').nth(1).selectOption('local');
  await page.getByRole('button', { name: 'Save character' }).click();
  assert.equal(await page.locator('#companyName').inputValue(), 'Tide Co');
  await page.reload();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('lowtide-holdings-2')));
  assert.deepEqual(saved.character, { name: 'Robin', appearance: 'bareheaded', background: 'local' });
  await page.getByRole('button', { name: 'Customize character' }).click();
  await page.locator('select').nth(1).selectOption('newcomer');
  await page.getByRole('button', { name: 'Cancel' }).click();
  assert.equal((await page.evaluate(() => JSON.parse(localStorage.getItem('lowtide-holdings-2')))).character.background, 'local');
  await page.evaluate(() => {
    document.getElementById('modal').hidden = true;
    const meta = JSON.parse(localStorage.getItem('lowtide-holdings-2'));
    meta.market = window.MARKET.init(Math.random); window.MARKET.newDay(meta.market, Math.random);
    const host = document.createElement('div'); host.id = 'test-talk'; document.body.append(host);
    window.VILLAGE.talk(host, window.WORLD.PEOPLE.find((p) => p.id === 'tom'), { meta, sample: async () => { throw Error('must not call model'); }, faceFn: () => {}, onClose: () => {} });
  });
  await page.getByRole('button', { name: 'What do the old stories miss?' }).click();
  await page.getByText("You've grown up with the stories", { exact: false }).waitFor();
  assert.equal(await page.getByRole('button', { name: 'What should a newcomer know?' }).count(), 0);
  await page.evaluate(() => {
    const meta = JSON.parse(localStorage.getItem('lowtide-holdings-2'));
    meta.character.background = 'newcomer';
    meta.market = window.MARKET.init(Math.random); window.MARKET.newDay(meta.market, Math.random);
    document.getElementById('test-talk').replaceChildren();
    window.VILLAGE.talk(document.getElementById('test-talk'), window.WORLD.PEOPLE.find((p) => p.id === 'tom'), { meta, sample: async () => { throw Error('must not call model'); }, faceFn: () => {}, onClose: () => {} });
  });
  assert.equal(await page.getByRole('button', { name: 'What do the old stories miss?' }).count(), 0);
  await page.getByRole('button', { name: 'What should a newcomer know?' }).click();
  await page.getByText("First lesson: the Fair isn't the town's old playground anymore", { exact: false }).waitFor();
  await page.evaluate((character) => window.DIVE.start({ character, night: 1, hearts: 3, dmg: 1, cols: 4, rows: 3, onHud() {}, onEnd() {}, onBag() {}, onLifeboat() {} }), saved.character);
  await page.waitForFunction(() => document.querySelector('.dive3d')?.dataset.characterAppearance === 'bareheaded');
  // Existing v2 saves predate character profiles. Opening and cancelling must
  // preserve the save, while saving a profile must retain unrelated progress.
  const legacy = { v: 2, company: 'Old Crew', day: 7, money: 123, stock: [{ key: 'coin', salted: true }] };
  await page.evaluate((data) => localStorage.setItem('lowtide-holdings-2', JSON.stringify(data)), legacy);
  await page.reload();
  await page.getByText('Old Crew · day 7 · £123').waitFor();
  await page.getByRole('button', { name: 'Customize character' }).click();
  assert.equal(await page.getByLabel('Background').inputValue(), 'unspecified');
  await page.getByRole('button', { name: 'Cancel' }).click();
  assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('lowtide-holdings-2'))), legacy);
  await page.getByRole('button', { name: 'Customize character' }).click();
  await page.getByLabel('Name', { exact: true }).fill('Ash');
  await page.getByLabel('Background').selectOption('newcomer');
  await page.getByRole('button', { name: 'Save character' }).click();
  const updated = await page.evaluate(() => JSON.parse(localStorage.getItem('lowtide-holdings-2')));
  assert.deepEqual(updated.character, { name: 'Ash', appearance: 'hooded', background: 'newcomer' });
  for (const key of ['company', 'day', 'money', 'stock']) assert.deepEqual(updated[key], legacy[key]);
  await page.reload();
  await page.getByText('Gleaner: Ash').waitFor();
  console.log('character save, cancellation, both background dialogues, 3D appearance and existing-save compatibility passed');
} finally {
  await browser.close();
  await server.close();
}
