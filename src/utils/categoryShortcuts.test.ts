import test from 'node:test';
import assert from 'node:assert/strict';
import type { CategoryTile, Product } from '../data/catalog';
import {
  getCategoryShortcutOptions,
  getVisibleCategoryShortcutIds,
  MAX_CATEGORY_SHORTCUTS,
} from './categoryShortcuts';

const makeCategories = (count: number): CategoryTile[] =>
  Array.from({ length: count }, (_, index) => ({
    id: index === 0 ? 'Clay Jars' : `Category ${index}`,
    title: index === 0 ? 'Clay Jars' : `Category ${index}`,
    subtitle: '',
    pieceCountLabel: '',
    image: `/cat-${index}.jpg`,
  }));

const product: Product = {
  id: 'test-vessel',
  title: 'Test Vessel',
  price: 1200,
  rating: 5,
  reviewCount: 0,
  category: 'Clay Jars',
  dimensions: '',
  capacity: '',
  material: '',
  description: '',
  careNote: '',
  foodSafe: true,
  microwaveSafe: false,
  dishwasherSafe: false,
  primaryImage: '/test-vessel.jpg',
  secondaryImage: '',
};

test('category shortcuts max limit is 20', () => {
  assert.equal(MAX_CATEGORY_SHORTCUTS, 20);
});

test('defaults to showing one shortcut per category (no more, no less)', () => {
  const categories = makeCategories(5);
  const options = getCategoryShortcutOptions(categories, [product]);
  const visibleIds = getVisibleCategoryShortcutIds([], options);

  assert.equal(options.length, categories.length);
  assert.equal(visibleIds.length, categories.length);
  assert.deepEqual(
    visibleIds,
    categories.map((cat) => `category:${cat.id}`)
  );
  assert.equal(options.some((option) => option.id === 'product:test-vessel'), false);
  assert.equal(options.some((option) => option.id === 'build-your-box'), false);
  assert.equal(options.some((option) => option.id === 'bestsellers'), false);
});

test('respects manually selected categories and ignores stale or duplicate ids', () => {
  const categories = makeCategories(5);
  const options = getCategoryShortcutOptions(categories);
  const visibleIds = getVisibleCategoryShortcutIds(
    [
      `category:${categories[1].id}`,
      `category:${categories[3].id}`,
      `category:${categories[1].id}`,
      'stale-id',
      'product:test-vessel',
    ],
    options
  );

  assert.deepEqual(visibleIds, [
    `category:${categories[1].id}`,
    `category:${categories[3].id}`,
  ]);
});

test('caps category shortcuts at 20 even when more categories exist', () => {
  const categories = makeCategories(24);
  const options = getCategoryShortcutOptions(categories);
  const visibleIds = getVisibleCategoryShortcutIds(['stale-id'], options);

  assert.equal(options.length, MAX_CATEGORY_SHORTCUTS);
  assert.equal(visibleIds.length, MAX_CATEGORY_SHORTCUTS);
  assert.deepEqual(
    visibleIds,
    categories.slice(0, MAX_CATEGORY_SHORTCUTS).map((cat) => `category:${cat.id}`)
  );
});
