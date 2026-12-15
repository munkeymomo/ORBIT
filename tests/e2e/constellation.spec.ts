import { test, expect } from '@playwright/test';

/* A constellation: lit from Filters, stepped through, kept from verse to verse, put out. */
test.beforeEach(({}, info) => test.skip(info.project.name === 'phone', 'desktop canvas'));

test('light a constellation, go to its things, change verse, put it out', async ({ page }) => {
  await page.goto('/?orbit-host=demo#universe');
  await page.getByRole('button', { name: 'Filters' }).click();
  await page.getByLabel('Light a constellation').selectOption('k-autumn');
  await page.keyboard.press('Escape');
  const chip = page.getByRole('group', { name: 'Constellation' });
  await expect(chip).toContainText('Ready for autumn');
  const n = Number(await chip.locator('[data-lit]').getAttribute('data-lit'));
  expect(n).toBeGreaterThan(1);
  await chip.getByRole('button', { name: 'Go to the next one' }).click();
  await expect(chip).toContainText(`1 of ${n} here`);
  await page.getByRole('group', { name: 'Views of the same records' }).getByRole('button').nth(1).click();
  await expect(chip).toContainText('nothing of it in this verse');
  await page.getByRole('group', { name: 'Views of the same records' }).getByRole('button').nth(2).click();
  await expect(chip).toContainText('2 here');
  await page.getByRole('button', { name: 'Filters, 1 on' }).waitFor();
  await chip.getByRole('button', { name: 'Put the constellation out' }).click();
  await expect(chip).toBeHidden();
});

test('a host can open the map with one lit', async ({ page }) => {
  await page.goto('/?orbit-host=demo&at=constellation:k-autumn#universe');
  await expect(page.getByRole('group', { name: 'Constellation' })).toContainText('here');
});
