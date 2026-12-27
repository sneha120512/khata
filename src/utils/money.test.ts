import { toPaise } from './money';

test('converts valid amounts', () => {
  expect(toPaise('50')).toBe(5000);
  expect(toPaise('50.5')).toBe(5050);
  expect(toPaise(' 0.10 ')).toBe(10);
});

test('rejects invalid amounts', () => {
  for (const bad of ['', '0', '-5', '1.234', 'abc', '5.']) {
    expect(toPaise(bad)).toBeNull();
  }
});