import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPaginationRange,
  buildVehicleQueryParams,
  formatMileage,
  formatNumberFa,
  formatVehiclePrice,
  isSafeMediaUrl,
  toPersianDigits,
} from './format';

test('toPersianDigits converts ASCII digits cleanly', () => {
  assert.equal(toPersianDigits('2024'), '۲۰۲۴');
  assert.equal(toPersianDigits('C200 - 35,000'), 'C۲۰۰ - ۳۵,۰۰۰');
});

test('formatNumberFa formats thousands with Persian separator', () => {
  assert.equal(formatNumberFa(35000), '۳۵٬۰۰۰');
  assert.equal(formatNumberFa(0), '۰');
});

test('formatMileage handles zero and positive mileage', () => {
  assert.equal(formatMileage(0), 'صفر کیلومتر');
  assert.equal(formatMileage(18500), '۱۸٬۵۰۰ کیلومتر');
});

test('formatVehiclePrice formats negotiable, billions, and millions', () => {
  assert.equal(formatVehiclePrice(null, true), 'توافقی');
  assert.equal(formatVehiclePrice(18500000000, false), '۱۸.۵ میلیارد تومان');
  assert.equal(formatVehiclePrice(12000000000, false), '۱۲ میلیارد تومان');
  assert.equal(formatVehiclePrice(850000000, false), '۸۵۰ میلیون تومان');
});

test('isSafeMediaUrl allows relative local assets and http/https, blocks unsafe schemes', () => {
  assert.equal(isSafeMediaUrl('/src/assets/images/car.jpg'), true);
  assert.equal(isSafeMediaUrl('/uploads/abc.png'), true);
  assert.equal(isSafeMediaUrl('https://example.com/photo.jpg'), true);
  assert.equal(isSafeMediaUrl('javascript:alert(1)'), false);
  assert.equal(isSafeMediaUrl('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(isSafeMediaUrl('//evil.com/x.png'), false);
  assert.equal(isSafeMediaUrl('/uploads/../../etc/passwd'), false);
});

test('buildVehicleQueryParams skips empty keys and preserves active filters', () => {
  const qs = buildVehicleQueryParams({
    brand: 'BMW',
    city: 'تهران',
    model: '   ',
    minYear: '2022',
  });
  assert.equal(qs.includes('brand=BMW'), true);
  assert.equal(qs.includes('minYear=2022'), true);
  assert.equal(qs.includes('model='), false);
});

test('buildPaginationRange clamps cleanly to bounds', () => {
  assert.deepEqual(buildPaginationRange(1, 3), [1, 2, 3]);
  assert.deepEqual(buildPaginationRange(5, 10), [3, 4, 5, 6, 7]);
  assert.deepEqual(buildPaginationRange(10, 10), [6, 7, 8, 9, 10]);
});
