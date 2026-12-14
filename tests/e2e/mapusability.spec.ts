import { test, expect, type Page } from '@playwright/test';

/* The map's own usability: names that never cover each other, the menu of each body, opening a planet directly, and the
   Highlight box's count and steps. */

const galaxy = (page: Page, name: string) => page.getByRole('button', { name: new RegExp(`^${name} galaxy`) });
const opened = (page: Page) => page.evaluate(() => ((window as unknown as { __opened?: unknown[] }).__opened ?? []).length);
/** What the host is asked to open, counted. */
const watchOpen = (page: Page) =>
  page.evaluate(() => {
    const w = window as unknown as { orbitHost: { open: (t: unknown) => void }; __opened: unknown[] };
    w.__opened = [];
    w.orbitHost.open = (t) => void w.__opened.push(t);
  });

test.beforeEach(({}, info) => test.skip(info.project.name === 'phone', 'desktop canvas'));

test('no galaxy name covers another, at any window size', async ({ page }) => {
  for (const [width, height] of [[900, 620], [1100, 700], [1600, 950]]) {
    await page.setViewportSize({ width, height });
    await page.goto('/?orbit-host=demo#universe');
    await expect(galaxy(page, 'Garden')).toBeVisible();
    await page.keyboard.press('0');
    await page.waitForTimeout(900);
    const boxes = await page.locator('button[data-galaxy]:not([data-unplaced])').evaluateAll((els) =>
      els.map((e) => {
        const r = Array.from(e.querySelectorAll('span')).map((s) => s.getBoundingClientRect()).filter((x) => x.width);
        return { x: Math.min(...r.map((q) => q.left)), y: Math.min(...r.map((q) => q.top)), x2: Math.max(...r.map((q) => q.right)), y2: Math.max(...r.map((q) => q.bottom)) };
      }),
    );
    for (let i = 0; i < boxes.length; i++)
      for (let j = i + 1; j < boxes.length; j++) {
        const [a, b] = [boxes[i], boxes[j]];
        expect(a.x < b.x2 - 1 && b.x < a.x2 - 1 && a.y < b.y2 - 1 && b.y < a.y2 - 1).toBe(false);
      }
  }
});

test('the menu of a galaxy and of a planet, by mouse and by keyboard', async ({ page }) => {
  await page.goto('/?orbit-host=demo#universe');
  await galaxy(page, 'Garden').click({ button: 'right' });
  const menu = page.locator('[data-body-menu]');
  await expect(menu).toHaveAccessibleName('Garden');
  await expect(menu.getByRole('menuitem', { name: 'Fly in' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(menu).toHaveCount(0);
  // the keyboard's own way in, and back to where it was
  await galaxy(page, 'Garden').focus();
  await page.keyboard.press('Shift+F10');
  await expect(menu).toBeVisible();
  await expect(menu.getByRole('menuitem').first()).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(menu.getByRole('menuitem').nth(1)).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(galaxy(page, 'Garden')).toBeFocused();
});

test('a planet opens with a double click, from its menu, and with Enter once it is selected', async ({ page }) => {
  await page.goto('/?orbit-host=demo&at=verse:things#universe');
  await page.locator('[data-verse="things"]').click();
  await page.getByLabel('Highlight matching systems and tasks').fill('saw');
  await expect(page.locator('[data-found]')).not.toHaveText('None');
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-found]')).toHaveText(/^1\//);
  const planet = page.locator('[data-item="i-saw"] button').first();
  await expect(planet).toBeVisible();
  await page.waitForTimeout(900);
  await watchOpen(page);
  await planet.dblclick();
  await expect.poll(() => opened(page)).toBe(1);
  await planet.click({ button: 'right' });
  await page.locator('[data-body-menu]').getByRole('menuitem').first().click();
  await expect.poll(() => opened(page)).toBe(2);
  await planet.focus();
  await page.keyboard.press('Enter');
  await expect.poll(() => opened(page)).toBe(3);
});

test('the Highlight box says when nothing matches', async ({ page }) => {
  await page.goto('/?orbit-host=demo#universe');
  await page.getByLabel('Highlight matching systems and tasks').fill('zzzz');
  await expect(page.locator('[data-found]')).toHaveText('None');
});
