import { test, expect } from '@playwright/test';
import { seed, openRecipe } from './helpers.mjs';

async function tapImage(page, image, horizontalRatio) {
  const box = await image.boundingBox();
  if (!box) throw new Error('card image is not visible');
  await page.mouse.click(
    box.x + box.width * horizontalRatio,
    box.y + box.height / 2,
  );
}

test('recipe card detail shows the previous card from the left half of the image and the next card from the right half', async ({
  context,
  page,
}) => {
  await seed(context);
  await openRecipe(page);
  const mainPile = page.getByRole('list', {
    name: 'メインデッキのカード一覧',
    exact: true,
  });
  await mainPile
    .getByRole('listitem')
    .first()
    .getByRole('button', { name: /の操作を表示$/ })
    .click();
  await mainPile.getByRole('button', { name: /の詳細を開く$/ }).click();

  const dialog = page.getByRole('dialog');
  const position = dialog.getByText(/^\d+ \/ 10$/);
  const title = dialog.getByRole('heading');
  const image = dialog.getByRole('img', { name: /のカード画像$/ });
  await expect(position).toHaveText('1 / 10');
  const firstTitle = await title.textContent();

  // The first card has no previous card, so the left half does nothing.
  await tapImage(page, image, 0.25);
  await expect(position).toHaveText('1 / 10');

  await tapImage(page, image, 0.75);
  await expect(position).toHaveText('2 / 10');
  await expect(title).not.toHaveText(firstTitle ?? '');
  const secondTitle = await title.textContent();

  // Taps near the middle still follow the half they land in.
  await tapImage(page, image, 0.6);
  await expect(position).toHaveText('3 / 10');

  await tapImage(page, image, 0.4);
  await expect(position).toHaveText('2 / 10');
  await expect(title).toHaveText(secondTitle ?? '');

  await tapImage(page, image, 0.1);
  await expect(position).toHaveText('1 / 10');
  await expect(title).toHaveText(firstTitle ?? '');
});

test('card tab detail moves through the listed cards in their on-screen order', async ({
  context,
  page,
}) => {
  await seed(context);
  await page.goto('./');
  const catalog = page.getByRole('tabpanel', {
    name: 'カードを探す',
    exact: true,
  });
  const dialog = page.getByRole('dialog');
  const position = dialog.getByText(/^\d+ \/ \d+$/);
  const title = dialog.getByRole('heading');
  const image = dialog.getByRole('img', { name: /のカード画像$/ });

  await catalog
    .getByRole('button', {
      name: '織田信長（01-001）の詳細を開く',
      exact: true,
    })
    .click();
  await expect(title).toHaveText('織田信長');
  await expect(position).toHaveText(/^1 \/ \d+$/);
  await tapImage(page, image, 0.75);
  await expect(title).toHaveText('クレオパトラ');
  await expect(position).toHaveText(/^2 \/ \d+$/);
  await page.keyboard.press('ArrowLeft');
  await expect(title).toHaveText('織田信長');
  await dialog.getByRole('button', { name: 'Close', exact: true }).click();

  // After searching, the detail only moves through the matching cards.
  await page
    .getByRole('textbox', { name: 'カードを検索', exact: true })
    .fill('航海');
  await expect(
    catalog.getByRole('button', {
      name: '織田信長（01-001）の詳細を開く',
      exact: true,
    }),
  ).toHaveCount(0);
  const matchCount = Number(
    (await catalog.getByText(/^\d+件$/).textContent())?.replace('件', ''),
  );
  expect(matchCount).toBeGreaterThan(2);
  const detailButtons = catalog.getByRole('button', { name: /の詳細を開く$/ });
  await expect(detailButtons).toHaveCount(matchCount);
  await detailButtons.nth(1).click();
  await expect(position).toHaveText('2 / ' + matchCount);
  await tapImage(page, image, 0.75);
  await expect(position).toHaveText('3 / ' + matchCount);
  await tapImage(page, image, 0.25);
  await tapImage(page, image, 0.25);
  await expect(position).toHaveText('1 / ' + matchCount);
});
