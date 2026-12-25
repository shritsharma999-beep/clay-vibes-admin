import test from 'node:test';
import assert from 'node:assert/strict';
import type { Product } from '../data/catalog';
import {
  DEFAULT_BUILD_BOX_PRODUCT_COUNT,
  getBuildBoxProductIds,
  MIN_BUILD_BOX_PRODUCTS,
} from './buildBoxProducts';

const products: Product[] = Array.from({ length: 8 }, (_, index) => ({
  id: `product-${index + 1}`,
  title: `Product ${index + 1}`,
  price: 1000,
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
  primaryImage: '',
  secondaryImage: '',
}));

test('Build Your Box defaults to the first six inventory products', () => {
  assert.deepEqual(
    getBuildBoxProductIds([], products),
    products.slice(0, DEFAULT_BUILD_BOX_PRODUCT_COUNT).map((product) => product.id)
  );
});

test('Build Your Box keeps valid selections, removes duplicates and stale products', () => {
  assert.deepEqual(
    getBuildBoxProductIds(
      ['product-7', 'product-2', 'product-7', 'missing-product', 'product-4'],
      products
    ),
    ['product-7', 'product-2', 'product-4']
  );
});

test('Build Your Box falls back when fewer than three eligible products remain', () => {
  const selectedIds = getBuildBoxProductIds(['product-7', 'missing-product'], products);

  assert.equal(selectedIds.length, DEFAULT_BUILD_BOX_PRODUCT_COUNT);
  assert.equal(selectedIds.length >= MIN_BUILD_BOX_PRODUCTS, true);
});
