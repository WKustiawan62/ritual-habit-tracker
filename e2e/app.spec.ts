import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';

async function addHabit(page: Page, name: string) {
  await page.goto('/#/habits');
  await page.getByRole('button', { name: 'Kebiasaan baru', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Kebiasaan baru' });
  await dialog.getByLabel('Nama kebiasaan').fill(name);
  await dialog.getByRole('button', { name: 'Tambah kebiasaan', exact: true }).click();
  await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
}

async function waitForServiceWorker(page: Page) {
  await page.goto('/#/today');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  if (!(await page.evaluate(() => Boolean(navigator.serviceWorker.controller)))) {
    await page.reload();
  }
  await expect
    .poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller)))
    .toBe(true);
}

test('mobile add, complete, reload, and offline reload preserve the habit', async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await waitForServiceWorker(page);
  await page.goto('/#/habits');
  await page.getByRole('button', { name: 'Tambah', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Kebiasaan baru' });
  await dialog.getByLabel('Nama kebiasaan').fill('Morning reading');
  await dialog.getByRole('button', { name: 'Tambah kebiasaan', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Morning reading', exact: true })).toBeVisible();

  await page.getByRole('link', { name: 'Hari Ini', exact: true }).click();
  const complete = page.getByRole('button', { name: /^Tandai Morning reading/ });
  await complete.click();
  await expect(page.getByRole('button', { name: /^Batalkan Morning reading/ })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.reload();
  await expect(page.getByRole('button', { name: /^Batalkan Morning reading/ })).toHaveAttribute(
    'aria-pressed',
    'true',
  );

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByText('Mode offline', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Batalkan Morning reading/ })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await context.setOffline(false);
});

test('habit validation, editing, archive confirmation, and undo work', async ({ page }) => {
  await addHabit(page, 'Evening walk');
  await page.getByRole('button', { name: 'Kebiasaan baru', exact: true }).click();
  const newDialog = page.getByRole('dialog', { name: 'Kebiasaan baru' });
  await newDialog.getByRole('button', { name: 'Tambah kebiasaan', exact: true }).click();
  await expect(newDialog.getByText('Nama kebiasaan wajib diisi.')).toBeVisible();
  await newDialog.getByRole('button', { name: 'Tutup dialog' }).click();

  const card = page
    .getByRole('article')
    .filter({ has: page.getByRole('heading', { name: 'Evening walk' }) });
  await card.getByRole('button', { name: 'Edit', exact: true }).click();
  const editDialog = page.getByRole('dialog', { name: 'Edit kebiasaan' });
  await editDialog.getByLabel('Nama kebiasaan').fill('Evening stretching');
  await editDialog.getByRole('button', { name: 'Simpan perubahan' }).click();
  await expect(
    page.getByRole('heading', { name: 'Evening stretching', exact: true }),
  ).toBeVisible();

  const updatedCard = page
    .getByRole('article')
    .filter({ has: page.getByRole('heading', { name: 'Evening stretching' }) });
  await updatedCard.getByRole('button', { name: 'Arsip', exact: true }).click();
  await page
    .getByRole('dialog', { name: 'Arsipkan kebiasaan?' })
    .getByRole('button', { name: 'Ya, arsipkan' })
    .click();
  await expect(page.getByRole('heading', { name: 'Evening stretching', exact: true })).toHaveCount(
    0,
  );
  await page.getByRole('button', { name: 'Urungkan', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Evening stretching', exact: true }),
  ).toBeVisible();
});

test('statistics and SVG heatmap use the checked completion', async ({ page }) => {
  await addHabit(page, 'Read ten pages');
  await page.getByRole('link', { name: 'Hari Ini', exact: true }).click();
  await page.getByRole('button', { name: /^Tandai Read ten pages/ }).click();
  await page.getByRole('link', { name: 'Statistik', exact: true }).click();
  await expect(page.getByText('1 hari', { exact: true }).first()).toBeVisible();
  await expect(page.getByRole('img', { name: /Heatmap Read ten pages/ })).toBeVisible();
  const today = await page.evaluate(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  });
  await expect(page.locator(`rect[data-date="${today}"]`)).toHaveAttribute(
    'data-completed',
    'true',
  );
});

test('JSON export and overwrite import restore data, while malformed JSON is rejected', async ({
  page,
}) => {
  await addHabit(page, 'Backup ritual');
  await page.getByRole('link', { name: 'Hari Ini', exact: true }).click();
  await page.getByRole('button', { name: /^Tandai Backup ritual/ }).click();
  await page.getByRole('link', { name: 'Pengaturan', exact: true }).click();

  const downloadEvent = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export JSON' }).click();
  const download = await downloadEvent;
  const path = await download.path();
  expect(path).toBeTruthy();
  const buffer = await readFile(path!);

  await page.getByRole('link', { name: 'Kebiasaan', exact: true }).click();
  const card = page
    .getByRole('article')
    .filter({ has: page.getByRole('heading', { name: 'Backup ritual' }) });
  await card.getByRole('button', { name: 'Arsip', exact: true }).click();
  await page.getByRole('button', { name: 'Ya, arsipkan' }).click();
  await expect(page.getByRole('heading', { name: 'Backup ritual', exact: true })).toHaveCount(0);

  await page.getByRole('link', { name: 'Pengaturan', exact: true }).click();
  await page.getByLabel('Pilih file cadangan JSON').setInputFiles({
    name: 'ritual-backup.json',
    mimeType: 'application/json',
    buffer,
  });
  const preview = page.getByRole('dialog', { name: 'Pratinjau import' });
  await expect(preview).toBeVisible();
  await preview.getByRole('radio', { name: /Timpa seluruh data/ }).check();
  await preview.getByRole('button', { name: 'Konfirmasi import' }).click();
  await expect(preview).toHaveCount(0);

  await page.getByRole('link', { name: 'Kebiasaan', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Backup ritual', exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Pengaturan', exact: true }).click();
  await page.getByLabel('Pilih file cadangan JSON').setInputFiles({
    name: 'broken.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{broken'),
  });
  await expect(
    page.getByText('File bukan JSON yang valid. Pilih file cadangan Ritual.'),
  ).toBeVisible();
});
