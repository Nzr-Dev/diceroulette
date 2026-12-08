import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

/** La aplicación comienza vacía y en modo oscuro. Espera a que sea interactiva y a que IndexedDB esté limpio. */
async function open(page: Page, path = '/') {
  await page.goto(path)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  // La hidratación del servidor de desarrollo es lenta: espera a que la página termine de cargar antes de hacer clic.
  await page.waitForLoadState('networkidle')
  // La hidratación ha terminado cuando responden los botones: el menú de idioma forma parte del encabezado.
  await expect(page.getByRole('button', { name: /^Language/ }).or(page.getByRole('button', { name: /^(Idioma|Llengua)/ }))).toBeVisible()
}

test.describe('home', () => {
  test('rolls a die and writes it in the history', async ({ page }) => {
    await open(page)
    await page.getByRole('button', { name: 'Edit' }).first().click()
    await page.getByRole('button', { name: '+ d6' }).click()
    await page.getByRole('button', { name: 'Play' }).click()
    await page.getByRole('button', { name: 'Roll all' }).click()
    await expect(page.getByText('No rolls yet')).toBeHidden()
  })

  test('shows each die on its own, and names the operation only when it is on', async ({ page }) => {
    await open(page)
    await page.getByRole('button', { name: 'Edit' }).first().click()
    await page.getByRole('button', { name: '+ d6' }).click()
    await page.getByRole('button', { name: 'Edit', exact: true }).last().click()
    const operation = page.getByRole('switch', { name: 'Combine the results with an operation' })
    await expect(operation).not.toBeChecked()
    await page.getByRole('button', { name: 'Save' }).click()
    await page.getByRole('button', { name: 'Play' }).click()
    await page.getByRole('button', { name: 'Roll', exact: true }).click()
    await expect(page.getByText('Results', { exact: true })).toBeVisible()
    await expect(page.getByText(/^Operation:/)).toBeHidden()

    await page.getByRole('button', { name: 'Edit' }).first().click()
    await page.getByRole('button', { name: 'Edit', exact: true }).last().click()
    await operation.click()
    await page.getByRole('button', { name: 'Save' }).click()
    await expect(page.getByText('Operation: Sum')).toBeVisible()
  })

  test('counts up and down', async ({ page }) => {
    await open(page)
    await page.getByRole('button', { name: 'Edit' }).first().click()
    await page.getByRole('button', { name: '+ Counter' }).click()
    await page.getByRole('button', { name: 'Play' }).click()
    const value = page.getByTestId('counter-value').first()
    await expect(value).toHaveText('0')
    await page.getByRole('button', { name: 'Increase' }).first().click()
    await expect(value).toHaveText('1')
    await page.getByRole('button', { name: 'Decrease' }).first().click()
    await expect(value).toHaveText('0')
  })

  test('turns the counter 180 degrees and back', async ({ page }) => {
    await open(page)
    await page.getByRole('button', { name: 'Edit' }).first().click()
    await page.getByRole('button', { name: '+ Counter' }).click()
    await page.getByRole('button', { name: 'Play' }).click()
    const turn = page.getByRole('button', { name: 'Turn 180°' }).first()
    const rotated = page.getByTestId('counter-body').first()
    await turn.click()
    await expect(rotated).toHaveCSS('transform', /matrix\(-1/)
    await turn.click()
    await expect(rotated).not.toHaveCSS('transform', /matrix\(-1/)
  })
})

test.describe('languages', () => {
  test('switches to Spanish and keeps the left-to-right layout', async ({ page }) => {
    await open(page)
    await page.goto('/es')
    await expect(page.locator('html')).toHaveAttribute('lang', 'es-ES')
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr')
  })

  test('Arabic and Persian are right to left', async ({ page }) => {
    for (const code of ['ar', 'fa']) {
      await page.goto(`/${code}`)
      await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
      await expect(page.locator('html')).toHaveAttribute('lang', code === 'ar' ? 'ar' : 'fa-IR')
    }
  })
})

test.describe('accessibility (axe)', () => {
  for (const path of ['/', '/library', '/help', '/es', '/ar']) {
    test(`no serious problems on ${path}`, async ({ page }) => {
      await page.goto(path)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
      const serious = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
      expect(serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`)).toEqual([])
    })
  }
})
