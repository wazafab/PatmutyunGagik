import test from 'node:test';
import assert from 'node:assert/strict';

import {
  clampSlideIndex,
  decideSwipeDirection,
  filterPresentations,
} from '../js/viewer.js';

test('clampSlideIndex bounds negative, overflow, and empty totals', () => {
  assert.equal(clampSlideIndex(-5, 10), 0);
  assert.equal(clampSlideIndex(0, 10), 0);
  assert.equal(clampSlideIndex(4, 10), 4);
  assert.equal(clampSlideIndex(10, 10), 9);
  assert.equal(clampSlideIndex(99, 10), 9);
  assert.equal(clampSlideIndex(2, 0), 0);
});

test('decideSwipeDirection distinguishes horizontal swipes from vertical scroll and zoomed pan', () => {
  // Clear horizontal swipes
  assert.equal(decideSwipeDirection(-70, 10, false), 1);
  assert.equal(decideSwipeDirection(70, -8, false), -1);

  // Too short
  assert.equal(decideSwipeDirection(-25, 0, false), 0);
  assert.equal(decideSwipeDirection(25, 0, false), 0);

  // Vertical or diagonal scrolling must not flip slides
  assert.equal(decideSwipeDirection(-50, 55, false), 0);
  assert.equal(decideSwipeDirection(55, -50, false), 0);

  // Zoomed-in panning (e.g. reading portrait A4 Genocide referat) must not flip slides
  assert.equal(decideSwipeDirection(-120, 5, true), 0);
  assert.equal(decideSwipeDirection(120, 5, true), 0);
});

test('filterPresentations keeps solemn work separated and hidden for non-matching eras', () => {
  const sample = [
    { id: '01-tigran-mets', era: 'ancient', solemn: false },
    { id: '06-azatagrakan-sharjumner', era: 'early-modern', solemn: false },
    { id: '07-hayoc-ceghaspanutyun', era: 'modern', solemn: true },
    { id: '08-hayastan-1920-1991', era: 'modern', solemn: false },
  ];

  const all = filterPresentations(sample, 'all');
  assert.deepEqual(all.regular.map((x) => x.id), [
    '01-tigran-mets',
    '06-azatagrakan-sharjumner',
    '08-hayastan-1920-1991',
  ]);
  assert.deepEqual(all.solemn.map((x) => x.id), ['07-hayoc-ceghaspanutyun']);

  const modern = filterPresentations(sample, 'modern');
  assert.deepEqual(modern.regular.map((x) => x.id), ['08-hayastan-1920-1991']);
  assert.deepEqual(modern.solemn.map((x) => x.id), ['07-hayoc-ceghaspanutyun']);

  const ancient = filterPresentations(sample, 'ancient');
  assert.deepEqual(ancient.regular.map((x) => x.id), ['01-tigran-mets']);
  assert.deepEqual(ancient.solemn, []);

  const earlyModern = filterPresentations(sample, 'early-modern');
  assert.deepEqual(earlyModern.regular.map((x) => x.id), ['06-azatagrakan-sharjumner']);
  assert.deepEqual(earlyModern.solemn, []);
});
