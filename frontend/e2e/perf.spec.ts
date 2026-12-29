import { expect, test } from '@playwright/test'

// Records timings (ms) for docs/testing/PERFORMANCE_REPORT.md. Budgets are generous upper bounds.
test('performance budgets', async ({ page }) => {
  const t = async (fn: () => Promise<unknown>) => { const s = Date.now(); await fn(); return Date.now() - s }
  const home = await t(async () => { await page.goto('/'); await expect(page.getByTestId('team-card').first()).toBeVisible() })
  const team = await t(async () => { await page.getByTestId('team-card').first().click(); await expect(page.getByTestId('finding').first()).toBeVisible() })
  const evidence = await t(async () => {
    await page.getByTestId('finding').first().getByRole('button', { name: /View evidence/ }).click()
    await expect(page.getByRole('dialog').locator('tbody tr').first()).toBeVisible({ timeout: 30_000 })
  })
  const rows = await page.getByRole('dialog').locator('tbody tr').count()
  await page.keyboard.press('Escape')
  await page.getByRole('tab', { name: 'Matches' }).click()
  const timeline = await t(async () => { await page.getByRole('link', { name: 'Timeline →' }).first().click(); await expect(page.locator('.tl-obj').first()).toBeVisible() })
  const filter = await t(async () => { await page.getByLabel('Kills').uncheck(); await expect(page.locator('.tl-kill')).toHaveCount(0) })
  const select = await t(async () => { await page.locator('.wbtn').nth(2).click(); await expect(page.getByTestId('window-inspector')).toBeVisible() })
  console.log(JSON.stringify({ home, team, evidence, evidenceRows: rows, timeline, filter, select }))
  expect(home).toBeLessThan(3000)
  expect(team).toBeLessThan(3000)
  expect(timeline).toBeLessThan(3000)
  expect(evidence).toBeLessThan(15000)
  expect(rows).toBeGreaterThan(20)
  expect(filter).toBeLessThan(1000)
  expect(select).toBeLessThan(1000)
})
