import { test, expect, type Page } from '@playwright/test'

const API = process.env.E2E_API_URL || 'http://localhost:8001'

async function signup(page: Page, tag: string) {
  await page.goto('/signup')
  await page.getByLabel('Full Name').fill(`E2E ${tag}`)
  await page.getByLabel('Email').fill(`e2e-${tag}@example.com`)
  await page.getByLabel('Password').fill('Password123!')
  await page.getByRole('button', { name: 'Create Account' }).click()
  await expect(page.getByRole('heading', { name: 'Create your workspace' })).toBeVisible()
}

test('signup → workspace → knowledge → AI preview → inbound message → approval (mock AI, outbound disabled)', async ({ page }) => {
  const tag = Date.now().toString(36)
  await signup(page, tag)

  await page.getByLabel('Business name').fill(`Sunrise Solar ${tag}`)
  await page.getByRole('button', { name: 'Create workspace' }).click()
  await expect(page.getByRole('heading', { name: `Sunrise Solar ${tag}` })).toBeVisible()

  // Mode is visible and honest.
  const mode = page.getByTestId('ai-mode')
  await expect(mode).toContainText('AI: MOCK')
  await expect(mode).toContainText('mock — no live model')
  await expect(mode).toContainText('Outbound: disabled')

  // Knowledge
  await page.getByRole('link', { name: 'Business Knowledge' }).click()
  await page.getByLabel('Title').fill('Installation hours')
  await page.getByLabel('Content').fill('We install residential solar Monday to Saturday, 8am to 5pm.')
  await page.getByRole('button', { name: 'Add document' }).click()
  await expect(page.getByText('Monday to Saturday, 8am to 5pm.')).toBeVisible()

  // AI preview is labelled with the provider that produced it.
  await page.getByRole('link', { name: 'AI Employee' }).click()
  await page.getByLabel('Customer question').fill('When do you install?')
  await page.getByRole('button', { name: 'Test response' }).click()
  const result = page.getByTestId('ai-result')
  await expect(result).toContainText('Provider: mock')
  await expect(result).toContainText('Monday to Saturday')

  // Simulated inbound WhatsApp message → AI draft queued for approval, not sent.
  await page.getByRole('link', { name: 'Inbox' }).click()
  await page.getByLabel('Customer phone / email').fill('+2348000000123')
  await page.getByLabel('Customer name').fill('Ada')
  await page.getByLabel('Inbound message').fill('How much does a 5kW system cost?')
  await page.getByRole('button', { name: 'Simulate inbound message' }).click()
  const pending = page.getByTestId('pending-approval')
  await expect(pending).toHaveCount(1)
  await expect(pending).toContainText('PRICING_INQUIRY')
  await expect(page.getByTestId('delivery-status').first()).toHaveText('Awaiting approval')

  // Approve with an edit → goes through the gateway, which blocks real delivery.
  await pending.getByLabel('Reply text').fill('A 5kW system starts at our standard quote; a team member will confirm.')
  await pending.getByRole('button', { name: 'Approve' }).click()
  await expect(page.getByTestId('pending-approval')).toHaveCount(0)
  await expect(page.getByTestId('delivery-status').last()).toHaveText('Approved — NOT sent (outbound disabled)')

  // Overview reflects real data.
  await page.getByRole('link', { name: 'Overview' }).click()
  await expect(page.getByText('AI replies drafted')).toBeVisible()
})

test('a second user cannot see or act on the first user’s workspace', async ({ page, request }) => {
  const tagA = 'a' + Date.now().toString(36)
  const regA = await request.post(`${API}/api/auth/register`, { data: { email: `e2e-${tagA}@example.com`, password: 'Password123!' } })
  const tokenA = (await regA.json()).access_token
  const orgA = await (await request.post(`${API}/api/workspaces`, {
    headers: { Authorization: `Bearer ${tokenA}` }, data: { name: 'Tenant A', slug: `tenant-${tagA}` },
  })).json()

  const tagB = 'b' + Date.now().toString(36)
  await signup(page, tagB)
  const tokenB = await page.evaluate(() => localStorage.getItem('token'))
  // Try to force tenant A's id into the UI and the API.
  await page.evaluate(id => localStorage.setItem('workspaceId', id), orgA.id)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Create your workspace' })).toBeVisible()
  const res = await request.get(`${API}/api/inbox/${orgA.id}/conversations`, { headers: { Authorization: `Bearer ${tokenB}` } })
  expect(res.status()).toBe(404)
})
