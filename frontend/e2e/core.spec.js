import { test, expect } from '@playwright/test'

// These drive the real app against the running dev servers.

test('homepage shows the donate section', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText(/Cheaper Than Family Therapy/i)).toBeVisible()
})

test('register as host → create event via wizard → see Start Event', async ({ page }) => {
  const email = `e2e_${Date.now()}@example.com`

  // Register
  await page.goto('/register')
  await page.locator('input[type="text"]').first().fill('E2E Host')
  await page.locator('input[type="email"]').fill(email)
  await page.locator('input[type="password"]').fill('Passw0rd!')
  await page.locator('button[type="submit"]').click()

  // Welcome screen → choose host → lands on My Events
  await page.getByRole('button', { name: /Get Started as Host/i }).click()
  await expect(page).toHaveURL(/\/my-events/)

  // Create an event through the 4-step wizard
  await page.goto('/events')
  await page.getByPlaceholder(/Gingerbread/i).fill('E2E Test Event')
  await page.locator('input[type="datetime-local"]').fill('2026-12-25T18:00')
  await page.getByRole('button', { name: /^Next/ }).click() // Basics → Guests
  await page.getByRole('button', { name: /^Next/ }).click() // Guests → Ratings
  await page.getByRole('button', { name: /^Next/ }).click() // Ratings → Review
  await page.getByRole('button', { name: /Create event/i }).click()

  // Lands on the event page as host, with the Start Event control
  await expect(page).toHaveURL(/\/events\/\d+/)
  await expect(page.getByRole('button', { name: /Start Event/i })).toBeVisible()
})

test('login with bad credentials shows an error (no crash)', async ({ page }) => {
  await page.goto('/login')
  await page.locator('input[type="email"]').fill('nobody@example.com')
  await page.locator('input[type="password"]').fill('wrongpass1')
  await page.locator('button[type="submit"]').click()
  await expect(page.getByText(/Incorrect email or password|Login failed/i)).toBeVisible()
})
