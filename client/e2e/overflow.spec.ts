import { expect, test, type Page } from '@playwright/test';

const PORTALS = [
  { name: 'citizen', account: null, heading: 'Report a water problem' },
  { name: 'field inspector', account: ['inspector@jalsentry.gov.in', 'inspector123'], heading: 'Sunita Meena' },
  { name: 'command center', account: ['admin@jalsentry.gov.in', 'admin123'], heading: 'District Command Center' },
] as const;

const WIDTHS = [390, 1440];

async function signIn(page: Page, account: readonly [string, string] | null) {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  if (!account) return;
  const res = await page.request.post('/api/auth/login', { data: { username: account[0], password: account[1] } });
  const { token, user } = await res.json();
  await page.evaluate(([t, u]) => {
    localStorage.setItem('jalsentry_auth_token', t);
    localStorage.setItem('jalsentry_auth_user', JSON.stringify(u));
  }, [token, user] as const);
}

for (const portal of PORTALS) {
  for (const width of WIDTHS) {
    test(`${portal.name} has no horizontal overflow at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await signIn(page, portal.account);
      await page.goto('/');
      await expect(page.getByRole('heading', { level: 1, name: portal.heading })).toBeVisible();
      const { scrollWidth, innerWidth } = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      expect(scrollWidth).toBe(innerWidth);
    });
  }
}

test('dark mode applies before first paint and survives reload', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto('/');
  await page.evaluate(() => localStorage.setItem('jalsentry_theme', 'dark'));
  await page.goto('/');
  await expect(page.locator('html')).toHaveClass(/dark/);
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(14, 16, 21)');
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(scrollWidth).toBe(innerWidth);
});
