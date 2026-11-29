import { expect, type Page, test } from '@playwright/test';
import { messagesFor } from '../../src/i18n';
import { openEditor } from './editor';

const m = messagesFor('en');
const BUDGET_MS = 100;

// Mede dentro da página: do evento até o SVG da prévia mudar e o quadro seguinte ser pintado.
async function msUntilPreviewChanges(page: Page, act: string): Promise<number> {
  return page.evaluate(async (script) => {
    const preview = document.querySelector('.gz-stage .gz-sheet-main');
    if (!preview) throw new Error('no preview');
    const start = performance.now();
    const changed = new Promise<number>((resolve) => {
      new MutationObserver((_, observer) => {
        observer.disconnect();
        requestAnimationFrame(() => resolve(performance.now() - start));
      }).observe(preview, { childList: true, subtree: true, attributes: true });
    });
    new Function(script)();
    return changed;
  }, act);
}

test('grid kind, cell size and colour reach the preview in under 100 ms', async ({ page }) => {
  await openEditor(page);
  await page.getByRole('button', { name: m.panel.sections.lines }).click();

  const timings = {
    kind: await msUntilPreviewChanges(
      page,
      `document.querySelector('input[name="gz-grid-kind"][value="mi"]').click()`,
    ),
    chip: await msUntilPreviewChanges(
      page,
      `[...document.querySelectorAll('.gz-chip')].find((chip) => chip.textContent === '12 mm').click()`,
    ),
    field: await msUntilPreviewChanges(
      page,
      `const field = document.getElementById('gz-cell'); field.value = '14'; field.dispatchEvent(new Event('input', { bubbles: true }))`,
    ),
    colour: await msUntilPreviewChanges(
      page,
      `document.querySelector('input[name="gz-line-style"][value="blue"]').click()`,
    ),
  };
  console.log('preview update (ms):', timings);
  for (const ms of Object.values(timings)) expect(ms).toBeLessThan(BUDGET_MS);
  await expect(page).toHaveURL(/g=mi/);
  await expect(page).toHaveURL(/cell=14/);
  await expect(page).toHaveURL(/oc=2F5FA7/);
});
