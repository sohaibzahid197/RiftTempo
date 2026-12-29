import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'

// Runs against the locally built GRID dataset (npm run data). Asserts structure, not specific match facts.
test('analyst workflow: team → finding evidence → timeline → window → playbook → export', async ({ page }) => {
  // 1. Open RiftTempo
  await page.goto('/')
  await expect(page.getByRole('heading', { name: /How does your next opponent play the map/ })).toBeVisible()

  // 2. Select a team (the one with most games)
  const first = page.getByTestId('team-card').first()
  const teamName = (await first.locator('.team-name').textContent())!.trim()
  await first.click()
  await expect(page.getByRole('heading', { level: 1, name: teamName })).toBeVisible()

  // 3. Every finding has a label and a sample size
  const findings = page.getByTestId('finding')
  await expect(findings.first()).toBeVisible()
  for (const card of await findings.all()) {
    await expect(card.locator('.badge')).toHaveText(/Observed|Calculated|Association/)
    await expect(card.locator('.ratebar-meta')).toHaveText(/\d+\/\d+ · 95% CI/)
  }

  // 4. View the evidence behind a finding
  await findings.first().getByRole('button', { name: /View evidence/ }).click()
  const drawer = page.getByRole('dialog', { name: 'Evidence' })
  await expect(drawer.locator('tbody tr').first()).toBeVisible({ timeout: 30_000 })
  const stat = (await findings.first().locator('.ratebar-meta').textContent())!.match(/(\d+)\/(\d+)/)!
  await expect(drawer.locator('.dot-hl')).toHaveCount(Number(stat[1]))

  // 5. Save the finding with a coaching note later
  await page.keyboard.press('Escape')
  await findings.first().getByRole('button', { name: 'Save to playbook' }).click()
  await expect(findings.first().getByRole('button', { name: 'Saved ✓' })).toBeDisabled()

  // 6. Select a match and open the Macro Decision Timeline
  await page.getByRole('tab', { name: 'Matches' }).click()
  await page.getByRole('link', { name: 'Timeline →' }).first().click()
  await expect(page.getByRole('group', { name: 'Macro decision timeline' })).toBeVisible()

  // 7. Inspect an objective window
  await page.locator('.wbtn').first().click()
  const inspector = page.getByTestId('window-inspector')
  await expect(inspector).toBeVisible()
  await inspector.getByRole('button', { name: 'Take', exact: true }).click()
  await expect(inspector.getByRole('img', { name: /Player positions/ })).toBeVisible()
  await inspector.getByText('GRID source references').click()
  await expect(inspector.getByText(/seq #\d+ · event/).first()).toBeVisible()

  // 8. Save the window with a coaching note
  await inspector.getByLabel('Coaching note').fill('Watch their rotation off bot before this objective.')
  await inspector.getByRole('button', { name: /Save to .* playbook/ }).click()
  await expect(inspector.getByRole('button', { name: 'Saved to playbook ✓' })).toBeVisible()

  // 9. Build the preparation playbook
  await page.getByRole('link', { name: /^Playbook/ }).click()
  await expect(page.getByTestId('playbook-entry')).toHaveCount(2)
  await page.getByLabel('Checklist item').fill('Review their last three Baron setups')
  await page.getByRole('button', { name: 'Add', exact: true }).click()
  await expect(page.getByTestId('md-preview')).toContainText('- [ ] Review their last three Baron setups')
  await expect(page.getByTestId('md-preview')).toContainText('Watch their rotation off bot')

  // 10. Export the report
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByTestId('export').click()])
  const text = readFileSync((await download.path())!, 'utf8')
  expect(download.suggestedFilename()).toMatch(/^rifttempo-.*-prep\.md$/)
  expect(text).toContain(`# Preparation report: ${teamName}`)
  expect(text).toContain('## Pre-match checklist')

  // Playbook persists across reloads
  await page.reload()
  await expect(page.getByTestId('playbook-entry')).toHaveCount(2)
})

test('unknown team shows an error state, not a crash', async ({ page }) => {
  await page.goto('/#/team/does-not-exist/findings')
  await expect(page.getByRole('alert')).toBeVisible()
})

test('a malformed link does not blank the page', async ({ page }) => {
  await page.goto('/#/team/%')
  await expect(page.getByRole('link', { name: 'Overview' })).toBeVisible()
})

test('method page states what the data cannot show', async ({ page }) => {
  await page.goto('/#/method')
  await expect(page.getByText(/wards are not in the feed/)).toBeVisible()
})
