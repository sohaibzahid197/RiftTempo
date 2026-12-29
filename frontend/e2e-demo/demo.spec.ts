import { expect, test } from '@playwright/test'

for (const [name, viewport] of [['desktop', { width: 1440, height: 900 }], ['phone', { width: 375, height: 812 }]] as const) {
  test(`hosted demo works end to end on ${name}`, async ({ page }) => {
    await page.setViewportSize(viewport)
    const problems: string[] = []
    page.on('console', (m) => m.type() === 'error' && problems.push(m.text()))
    page.on('pageerror', (e) => problems.push(e.message))
    page.on('response', (r) => r.status() >= 400 && problems.push(`${r.status()} ${r.url()}`))
    page.on('request', (r) => new URL(r.url()).hostname !== 'localhost' && problems.push(`outside request ${r.url()}`))
    const fits = async () => expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)

    await page.goto('/')
    await expect(page.getByText('Live demo.')).toBeVisible()
    const teams = await page.getByTestId('team-card').evaluateAll((cards) => cards.map((c) => c.getAttribute('href')!))
    await fits()

    // Every team and tab opens, and no tab promises data that is not here.
    for (const team of teams)
      for (const tab of ['findings', 'brief', 'objectives', 'tempo', 'draft']) {
        await page.goto(`/${team.replace('findings', tab)}`)
        await expect(page.getByRole('tab', { selected: true })).toHaveAttribute('href', new RegExp(tab))
        await fits()
      }
    await expect(page.getByRole('tab', { name: 'Matches' })).toHaveCount(0)

    // The brief, then the one finding whose moments are included.
    await page.goto('/')
    await page.getByRole('link', { name: 'Start with the Cloud9 Kia brief' }).click()
    await expect(page.getByRole('heading', { name: 'Match brief: Cloud9 Kia' })).toBeVisible()
    await page.getByRole('button', { name: /View evidence \(5 of \d+\)/ }).click() // the trade check
    await expect(page.getByRole('dialog').locator('tbody tr')).toHaveCount(5)
    await page.keyboard.press('Escape')
    await page.getByRole('tab', { name: 'Findings' }).click()
    await page.getByRole('button', { name: /View evidence \(5 of \d+\)/ }).click()
    const rows = page.getByRole('dialog').locator('tbody tr')
    await expect(rows).toHaveCount(5)
    for (let i = 0; i < 5; i++) {
      await rows.nth(i).getByRole('link').click()
      await expect(page.getByText('Demo excerpt:')).toBeVisible()
      const inspector = page.getByTestId('window-inspector')
      await expect(inspector.locator('h2').first()).toContainText('Baron')
      for (const moment of ['t-60s', 't-30s', 't-15s', 'Take']) {
        await inspector.getByRole('button', { name: moment, exact: true }).click()
        await expect(inspector.getByRole('img', { name: /Player positions/ })).toBeVisible()
      }
      await fits()
      await page.goBack()
      await page.getByRole('button', { name: /View evidence \(5 of \d+\)/ }).click()
    }
    await rows.first().getByRole('link').click()
    await page.getByRole('button', { name: /Save to .* playbook/ }).click()
    await page.getByRole('link', { name: /^Playbook/ }).click()
    await expect(page.getByTestId('playbook-entry')).toHaveCount(1)
    await page.getByRole('link', { name: 'Method & limits' }).click()
    await expect(page.getByRole('heading', { name: 'What this hosted demo holds' })).toBeVisible()
    expect(problems).toEqual([])
  })
}
