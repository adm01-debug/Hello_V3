import { test } from '@playwright/test';
import { seedAdminSession } from './helpers/adminSession';

test('probe calls logado', async ({ page, context }) => {
  const errs: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 220)); });
  page.on('pageerror', (e) => errs.push('PAGEERROR: ' + e.message.slice(0, 320)));
  page.on('requestfailed', (r) => errs.push('REQFAIL: ' + r.url().slice(0, 120) + ' ' + (r.failure()?.errorText ?? '')));
  const seeded = await seedAdminSession(context, page);
  console.log('SEEDED=' + seeded);
  await page.goto('/calls');
  await page.waitForTimeout(9000);
  console.log('FINAL_URL=' + page.url());
  const body = (await page.locator('body').innerText().catch(() => '')).replace(/\n+/g, ' | ').slice(0, 2000);
  console.log('BODY=' + body);
  console.log('HAS_SOFTPHONE=' + /Softphone/i.test(body));
  console.log('ERRORS=' + JSON.stringify(errs.slice(0, 8)));
  const ls = await page.evaluate(() => Object.keys(window.localStorage));
  console.log('LS_KEYS=' + JSON.stringify(ls));
  await page.screenshot({ path: 'probe-calls.png', fullPage: true });
});
