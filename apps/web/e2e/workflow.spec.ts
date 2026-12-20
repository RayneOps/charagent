import { test, expect, type Page } from '@playwright/test'

const API = process.env.E2E_API_URL || 'http://localhost:8001'

async function signup(page: Page, tag: string) {
  await page.goto('/signup')
  await page.getByLabel('Full Name').fill(`E2E ${tag}`)
  await page.getByLabel('Email').fill(`e2e-${tag}@example.com`)
  await page.getByLabel('Password').fill('Password123!')
  await page.getByRole('button', { name: 'Create Account' }).click()
  await expect(page.getByRole('heading', { name: /get to know your business/i })).toBeVisible()
}

test('signup → workspace → knowledge → AI preview → inbound message → approval (mock AI, outbound disabled)', async ({ page }) => {
  const tag = Date.now().toString(36)
  await signup(page, tag)

  await page.getByLabel('Business name').fill(`Sunrise Solar ${tag}`)
  await page.getByRole('button', { name: 'Create workspace' }).click()
  await expect(page.getByRole('heading', { name: 'Business Knowledge', exact:true }).first()).toBeVisible()
  const health=await (await page.request.get('/health')).json()
  expect(health.ai.provider).toBe('mock')
  expect(health.ai.live).toBe(false)
  expect(health.outbound_mode).toBe('disabled')
  await page.getByLabel('Title').fill('Installation hours')
  await page.getByLabel('Content').fill('We install residential solar Monday to Saturday, 8am to 5pm.')
  await page.getByRole('button', { name: 'Add document' }).click()
  await expect(page.getByText(/Monday to Saturday, 8am to 5pm/)).toBeVisible()

  // AI preview is labelled with the provider that produced it.
  await page.getByRole('link', { name: 'AI Employee' }).click()
  await page.getByLabel('Customer question').fill('When do you install?')
  await page.getByRole('button', { name: 'Send',exact:true }).click()
  const result = page.locator('.bubble-ai').last()
  await expect(page.getByText(/Generated draft · mock/)).toBeVisible()
  await expect(result).toContainText('Monday to Saturday')

  // Simulated inbound WhatsApp message → AI draft queued for approval, not sent.
  await page.getByRole('link', { name: 'Inbox' }).click()
  await page.getByRole('button',{name:'Simulate inbound message'}).click()
  await page.getByLabel('Customer phone / email').fill('+2348000000123')
  await page.getByLabel('Customer name').fill('Ada')
  await page.getByLabel('Inbound message').fill('How much does a 5kW system cost?')
  await page.getByRole('button', { name: 'Simulate inbound message' }).last().click()
  const pending = page.getByTestId('pending-approval')
  await expect(pending).toHaveCount(1)
  await expect(pending).toContainText(/pric/i)
  await expect(page.getByText(/Generated draft · awaiting approval/).first()).toBeVisible()

  // Approve with an edit → goes through the gateway, which blocks real delivery.
  await pending.getByLabel('Reply text').fill('A 5kW system starts at our standard quote; a team member will confirm.')
  await pending.getByRole('button', { name: 'Approve' }).click()
  await expect(page.getByTestId('pending-approval')).toHaveCount(0)
  await expect(page.getByText(/Approved · NOT sent/).last()).toBeVisible()

  // Overview reflects real data.
  await page.getByRole('link', { name: 'Overview' }).click()
  await expect(page.getByText('AI drafts prepared')).toBeVisible()
})

test('a second user cannot see or act on the first user’s workspace', async ({ page, request }) => {
  const tagA = 'a' + Date.now().toString(36)
  const headers = {Origin:new URL(page.url().startsWith("http") ? page.url() : process.env.E2E_BASE_URL || "http://localhost:3001").origin,"X-CharAgent":"1"}
  await request.post(`${API}/api/auth/register`, { headers, data: { email: `e2e-${tagA}@example.com`, password: 'Password123!' } })
  const orgA = await (await request.post(`${API}/api/workspaces`, {
    headers, data: { name: 'Tenant A', slug: `tenant-${tagA}` },
  })).json()

  const tagB = 'b' + Date.now().toString(36)
  await signup(page, tagB)
  // Try to force tenant A's id into the UI and the API.
  await page.evaluate(id => localStorage.setItem('workspaceId', id), orgA.id)
  await page.reload()
  await expect(page.getByRole('heading', { name: /get to know your business/i })).toBeVisible()
  const res = await page.request.get(`/api/inbox/${orgA.id}/conversations`)
  expect(res.status()).toBe(404)
})

test('owner records a sale, cancels a reminder and reconciles the deposit', async ({page})=>{
  const tag='sale'+Date.now().toString(36)
  await signup(page,tag)
  await page.getByLabel('Business name').fill('Sample catering '+tag)
  await page.getByRole('button',{name:'Create workspace'}).click()
  await page.getByRole('link',{name:'Deals',exact:true}).click()
  const fill=async (name:string,value:string)=>page.locator('input[name="'+name+'"]:visible').first().fill(value)
  const click=async (name:string)=>page.getByRole('button',{name,exact:true}).click()
  await fill('contact','fixture')
  await fill('enquiry','How much for small chops for 150 people in Gwarinpa next Saturday?')
  await click('Record enquiry')
  await fill('service','Catering')
  await fill('day','2035-09-10')
  await fill('location','Gwarinpa')
  await fill('guests','150')
  await fill('package','Classic')
  await click('Confirm details')
  await page.getByText('Prepare quote',{exact:true}).click()
  await fill('description','Small chops')
  await fill('quantity','150')
  await fill('price','2000')
  await fill('day','2035-09-01')
  await click('Save revision')
  await click('Approve revision 1 · ₦300,000')
  await fill('reference','External quote fixture')
  await click('Record quoted externally')
  await page.getByText('Win reason',{exact:true}).waitFor()
  await page.getByText('Internal reminder',{exact:true}).click()
  await fill('due','2035-08-31T12:00')
  await click('Schedule or reschedule')
  await page.getByRole('button',{name:'Complete',exact:true}).waitFor()
  await page.getByText('Record customer reply',{exact:true}).click()
  await fill('text','We would like to go ahead')
  await click('Record reply')
  await expect(page.getByRole('button',{name:'Complete',exact:true})).toHaveCount(0)
  await page.getByText('Win reason',{exact:true}).click()
  await fill('text','Owner confirmed')
  await click('Confirm booking')
  await fill('amount','100000')
  await fill('reference','deposit-fixture')
  await fill('day','2026-01-01')
  await click('Confirm payment')
  await expect(page.getByText('Booked ₦300,000 · Collected ₦100,000')).toBeVisible()
  await page.getByRole('link',{name:'Overview'}).click()
  await page.getByText('External quotes · Manual records').click()
  await expect(page.getByRole('cell',{name:'₦100,000'})).toBeVisible()
})
