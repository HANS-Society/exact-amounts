const MAX = (1n << 256n) - 1n;
const AMOUNT = /^(0|[1-9][0-9]{0,2}(?:,[0-9]{3})+|[1-9][0-9]*)(?:\.([0-9]+))?$/;

/** Parse an exact decimal amount into whole base units. */
export function parseAmount(text, decimals) {
  if (typeof text !== 'string') throw new TypeError('amount must be a string');
  if (!Number.isInteger(decimals)) throw new TypeError('decimals must be an integer');
  if (decimals < 0 || decimals > 36) throw new RangeError('decimals must be between 0 and 36');
  if (text.length > 120) throw new RangeError('amount exceeds 120 characters');

  const match = AMOUNT.exec(text);
  if (!match || match[0] !== text) throw new RangeError('invalid amount format');

  const [, whole, fraction = ''] = match;
  if (/[1-9]/.test(fraction.slice(decimals))) throw new RangeError('amount has a fractional base unit');

  const digits = whole.replaceAll(',', '') + fraction.slice(0, decimals).padEnd(decimals, '0');
  const amount = BigInt(digits);
  if (amount > MAX) throw new RangeError('amount exceeds uint256');
  return amount;
}
