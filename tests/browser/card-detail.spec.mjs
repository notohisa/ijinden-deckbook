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
