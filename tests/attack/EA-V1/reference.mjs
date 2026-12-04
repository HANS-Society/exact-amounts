// EA-V1: what the tests of this folder share. Amounts of every size, and what SPEC.md says about a text, worked out
// from the amount's own arithmetic and from the grammar of P4: no step is shared with src/parse.js or src/format.js.

export const MAX = (1n << 256n) - 1n;
export const DECIMALS = Array.from({ length: 37 }, (_, decimals) => decimals);

const inRange = (units) => units >= 0n && units <= MAX;
const unique = (list) => [...new Set(list.filter(inRange))];

/** Every power of two from 2^0 to 2^256 with the amount just below and just above it: 0, 1, 2, 3, ... MAX. */
export function byBits() {
  const list = [];
  for (let bits = 0n; bits <= 256n; bits += 1n) list.push((1n << bits) - 1n, 1n << bits, (1n << bits) + 1n);
  return unique(list);
}

/** For every count of digits from 1 to 78: the smallest and the largest amount of that length, and mixed ones. */
export function byDigits() {
  const list = [];
  const mixed = '1234567890'.repeat(8);
  const top = String(MAX);
  for (let count = 1; count <= 78; count += 1) {
    const smallest = 10n ** BigInt(count - 1);
    list.push(smallest - 1n, smallest, smallest + 1n, smallest * 10n - 1n);
    list.push(BigInt(mixed.slice(0, count)), BigInt(top.slice(0, count)), BigInt(top.slice(78 - count)));
  }
  return unique(list);
}

/** Zeros at the end, at every position: the largest amount with its last digits cleared, and short amounts moved up. */
export function byZeros() {
  const list = [];
  for (let zeros = 0n; zeros <= 77n; zeros += 1n) {
    const step = 10n ** zeros;
    list.push((MAX / step) * step, step * 5n, step * 101n, step * 1000001n);
  }
  return unique(list);
}

/** A fixed run of amounts of every length in bits: the same on every machine, with no clock and no random source. */
export function byRun(count) {
  const list = [];
  let state = 0x9e3779b97f4a7c15n;
  for (let index = 0; index < count; index += 1) {
    state = (state * 0x5851f42d4c957f2dn + 0x14057b7ef767814fn) & MAX;
    list.push(state >> BigInt((index * 29) % 256));
  }
  return unique(list);
}

/** All of the above: about 1,500 amounts from 0 to MAX. */
export const everySize = () => unique([...byBits(), ...byDigits(), ...byZeros(), ...byRun(200)]);

/**
 * F7 by division, never by cutting the amount's text: WHOLE in groups of three (or plain), then the digits of the
 * remainder without the zeros at its end, and no point when no digit is left.
 */
export function written(units, decimals, group) {
  const scale = 10n ** BigInt(decimals);
  const groups = [];
  let whole = units / scale;
  do {
    groups.unshift(whole % 1000n);
    whole /= 1000n;
  } while (whole > 0n);
  const wholeText = groups.map((part, index) => (index === 0 ? String(part) : String(part).padStart(3, '0')))
    .join(group ? ',' : '');
  let rest = units % scale;
  let fraction = '';
  for (let place = 0; place < decimals; place += 1) {
    if (fraction !== '' || rest % 10n !== 0n) fraction = `${rest % 10n}${fraction}`;
    rest /= 10n;
  }
  return fraction === '' ? wholeText : `${wholeText}.${fraction}`;
}

// P4 as SPEC.md words it: WHOLE is 0, or plain digits that do not start with 0, or full groups of three; then,
// when there is a point, one or more digits after it.
const AMOUNT = /^(0|[1-9][0-9]*|[1-9][0-9]{0,2}(?:,[0-9]{3})+)(?:\.([0-9]+))?$/;

/** P3 to P6 from the words of SPEC.md: the amount a text stands for, or 'RangeError' when it is refused. */
export function read(text, decimals) {
  if (text.length > 120) return 'RangeError';
  const match = AMOUNT.exec(text);
  if (match === null) return 'RangeError';
  let units = 0n;
  for (const digit of match[1]) {
    if (digit !== ',') units = units * 10n + BigInt(digit.charCodeAt(0) - 48);
  }
  const digits = match[2] ?? '';
  for (let place = 0; place < Math.max(decimals, digits.length); place += 1) {
    const digit = place < digits.length ? digits.charCodeAt(place) - 48 : 0;
    if (place < decimals) units = units * 10n + BigInt(digit);
    else if (digit !== 0) return 'RangeError';
  }
  return units > MAX ? 'RangeError' : units;
}
