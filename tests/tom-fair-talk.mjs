import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { chromium } from 'playwright';

const server = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch();
const url = `http://127.0.0.1:${server.httpServer.address().port}/?2d`;
const key = 'lowtide-holdings-2';
const options = { open: "I'll talk to you about it.", private: "I'd rather keep that private." };
const acknowledgements = { open: "All right. I'll be here when you're ready.", private: 'Fair enough. Your business is your own.' };
const payoffs = { open: "You said you'd talk about the Fair. I'm listening, if you want to.", private: 'I remember. What happens at the Fair is your business.' };
const readSave = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
const clickWorld = async (page, x, y) => {
  const box = await page.locator('#town').boundingBox();
  await page.mouse.click(box.x + x / 480 * box.width, box.y + y / 320 * box.height);
};
const visitTom = async (page) => {
  await clickWorld(page, 326, 186);
  await page.getByText('Old Tom Pike', { exact: false }).waitFor();
};
const closeTalk = (page) => page.getByRole('button', { name: 'Back to the square' }).click();
const openSquare = async (page) => {
  await page.getByRole('button', { name: 'Carry on' }).click();
  await page.getByRole('button', { name: 'Out into the square' }).click();
};
const assertNoOptions = async (page) => {
  for (const label of Object.values(options)) assert.equal(await page.getByRole('button', { name: label, exact: true }).count(), 0);
};
const assertNoPayoff = async (page) => {
  for (const line of Object.values(payoffs)) assert.equal(await page.getByText(line, { exact: true }).count(), 0);
};
const createPage = async () => {
  const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.fulfill({ status: 200, body: '' }));
  await page.addInitScript(() => {
    window.modelCalls = 0;
    window.claude = { use: async () => async () => { window.modelCalls++; throw Error('model unavailable'); } };
  });
  await page.goto(url);
  return page;
};

try {
  for (const [choice, background] of [['open', 'local'], ['private', 'newcomer']]) {
    const page = await createPage();
    const legacy = { v: 2, company: 'Old Crew', day: 1, money: 123, stock: [{ key: 'coin', salted: true }], character: { name: 'Robin', appearance: 'hooded', background } };
    await page.evaluate(({ k, data }) => localStorage.setItem(k, JSON.stringify(data)), { k: key, data: legacy });
    await page.reload();
    await openSquare(page);
    await visitTom(page);
    assert.equal(await page.getByRole('button', { name: background === 'local' ? 'What do the old stories miss?' : 'What should a newcomer know?' }).count(), 1);
    for (const label of Object.values(options)) assert.equal(await page.getByRole('button', { name: label, exact: true }).count(), 1);
    await assertNoPayoff(page);
    await page.evaluate(() => { window.modelCalls = 0; });
    if (choice === 'private') {
      await page.evaluate(() => {
        window.savedSetItem = Storage.prototype.setItem;
        Storage.prototype.setItem = function () { throw Error('storage unavailable'); };
      });
      const before = await readSave(page);
      await page.getByRole('button', { name: options[choice], exact: true }).click();
      assert.deepEqual(await readSave(page), before);
      await page.getByText('Your choice could not be saved. Please try again.', { exact: true }).waitFor();
      assert.equal(await page.getByRole('button', { name: options[choice], exact: true }).count(), 1);
      assert.equal(await page.getByText(acknowledgements[choice], { exact: true }).count(), 0);
      await page.evaluate(() => { Storage.prototype.setItem = window.savedSetItem; });
    }
    await page.getByRole('button', { name: options[choice], exact: true }).click();
    await page.getByText(acknowledgements[choice], { exact: true }).waitFor();
    const chosen = await readSave(page); // Before closing the conversation.
    assert.deepEqual(chosen.tomFairTalk, { choice, day: 1 });
    for (const field of ['company', 'money', 'stock', 'day']) assert.deepEqual(chosen[field], legacy[field]);
    assert.equal(await page.evaluate(() => window.modelCalls), 0);
    await assertNoOptions(page);
    await assertNoPayoff(page);
    await closeTalk(page);
    await visitTom(page);
    await assertNoOptions(page);
    await assertNoPayoff(page);
    await page.reload();
    await openSquare(page);
    await visitTom(page);
    await assertNoOptions(page);
    await assertNoPayoff(page);
    assert.deepEqual((await readSave(page)).tomFairTalk, { choice, day: 1 });
    await closeTalk(page);

    // Navigate the actual gate and day transition; end the dive early as the
    // existing smoke test does so this focuses on the conversation contract.
    await clickWorld(page, 240, 305);
    await page.getByRole('button', { name: 'Go in', exact: true }).click();
    await page.waitForFunction(() => window.DIVE?.S?.bag);
    await page.evaluate(() => window.DIVE.end('out'));
    await page.getByRole('button', { name: 'Sleep till morning' }).click();
    await page.getByRole('button', { name: 'Out into the square' }).click();
    assert.equal((await readSave(page)).day, 2);
    const conversationLog = (await readSave(page)).talk;
    for (let visit = 0; visit < 2; visit++) {
      await page.evaluate(() => { window.modelCalls = 0; });
      await visitTom(page);
      assert.equal(await page.getByText(payoffs[choice], { exact: true }).count(), 1);
      assert.equal(await page.getByText(payoffs[choice === 'open' ? 'private' : 'open'], { exact: true }).count(), 0);
      await assertNoOptions(page);
      assert.equal(await page.evaluate(() => window.modelCalls), 0);
      await closeTalk(page);
      assert.deepEqual((await readSave(page)).talk, conversationLog);
    }
    await page.reload();
    await page.getByRole('button', { name: 'Customize character' }).click();
    await page.getByLabel('Background').selectOption(background === 'local' ? 'newcomer' : 'local');
    await page.getByRole('button', { name: 'Save character' }).click();
    assert.deepEqual((await readSave(page)).tomFairTalk, { choice, day: 1 });
    await openSquare(page);
    await page.evaluate(() => { window.modelCalls = 0; });
    await visitTom(page);
    assert.equal(await page.getByText(payoffs[choice], { exact: true }).count(), 1);
    assert.equal(await page.evaluate(() => window.modelCalls), 0);
    assert.deepEqual((await readSave(page)).tomFairTalk, { choice, day: 1 });
    await page.reload();
    await page.getByRole('button', { name: 'Start a new company' }).click();
    assert.equal((await readSave(page)).tomFairTalk == null, true);
    await page.close();
  }

  // Invalid legacy state must remain untouched until an explicit choice.
  const page = await createPage();
  for (const invalid of [null, {}, { choice: 'open', day: 0 }, { choice: 'private', day: 1.5 }, { choice: 'invented', day: 1 }]) {
    const legacy = { v: 2, company: 'Old Crew', day: 1, money: 123, stock: [{ key: 'coin', salted: true }], tomFairTalk: invalid };
    await page.evaluate(({ k, data }) => localStorage.setItem(k, JSON.stringify(data)), { k: key, data: legacy });
    await page.reload();
    await openSquare(page);
    const before = await readSave(page);
    await visitTom(page);
    for (const label of Object.values(options)) assert.equal(await page.getByRole('button', { name: label, exact: true }).count(), 1);
    await assertNoPayoff(page);
    assert.deepEqual(await readSave(page), before);
  }
  await page.close();
  console.log('Tom choice persistence, branching, model fallback, failed storage and legacy saves passed');
} finally {
  await browser.close();
  await server.close();
}
