import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyRandomizedReviewStats,
  getRandomizedReviewStats,
  MAX_RANDOM_RATING,
  MAX_RANDOM_REVIEWS,
  MIN_RANDOM_RATING,
  MIN_RANDOM_REVIEWS,
} from './productReviews';

test('ratings stay strictly between 3.8 and 5.0 and reviews between 47 and 120', () => {
  const sampleIds = Array.from({ length: 200 }, (_, i) => `product-${i}-clay-jar`);
  const ratings = new Set<number>();
  const counts = new Set<number>();

  for (const id of sampleIds) {
    const stats = getRandomizedReviewStats(id);
    assert.ok(
      stats.rating >= MIN_RANDOM_RATING && stats.rating <= MAX_RANDOM_RATING,
      `Expected rating ${stats.rating} to be within [${MIN_RANDOM_RATING}, ${MAX_RANDOM_RATING}]`
    );
    assert.ok(
      Number.isInteger(stats.reviewCount) &&
        stats.reviewCount >= MIN_RANDOM_REVIEWS &&
        stats.reviewCount <= MAX_RANDOM_REVIEWS,
      `Expected reviewCount ${stats.reviewCount} to be an integer within [${MIN_RANDOM_REVIEWS}, ${MAX_RANDOM_REVIEWS}]`
    );
    ratings.add(stats.rating);
    counts.add(stats.reviewCount);
  }

  assert.ok(ratings.size > 5, 'Expected varied ratings across products');
  assert.ok(counts.size > 20, 'Expected varied review counts across products');
});

test('results are deterministic for the same product id', () => {
  const first = getRandomizedReviewStats('terracotta-handi-jar');
  const second = getRandomizedReviewStats('terracotta-handi-jar');
  assert.deepEqual(first, second);
});

test('applyRandomizedReviewStats overrides out-of-range existing values', () => {
  const updated = applyRandomizedReviewStats({
    id: 'new-item-123',
    title: 'New Vase',
    rating: 4.9,
    reviewCount: 1,
  });

  assert.ok(updated.rating >= MIN_RANDOM_RATING && updated.rating <= MAX_RANDOM_RATING);
  assert.ok(
    updated.reviewCount >= MIN_RANDOM_REVIEWS && updated.reviewCount <= MAX_RANDOM_REVIEWS
  );
  assert.equal(updated.title, 'New Vase');
});
