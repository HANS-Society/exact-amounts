const MAX = (1n << 256n) - 1n;

// Match ASCII digits directly so parsing leaves the caller's last RegExp match intact.
function hasOnlyDigits(text) {
  if (text.length === 0) return false;
  for (const digit of text) {
    if (digit < '0' || digit > '9') return false;
  }
  return true;
}

/** Parse an exact decimal amount into whole base units. */
export function parseAmount(text, decimals) {
  if (typeof text !== 'string') throw new TypeError('amount must be a string');
  if (!Number.isInteger(decimals)) throw new TypeError('decimals must be an integer');
  if (decimals < 0 || decimals > 36) throw new RangeError('decimals must be between 0 and 36');
  if (text.length > 120) throw new RangeError('amount exceeds 120 characters');

  const point = text.indexOf('.');
  const whole = point === -1 ? text : text.slice(0, point);
  const fraction = point === -1 ? '' : text.slice(point + 1);
  const groups = whole.split(',');
  if (!groups.every(hasOnlyDigits) || (whole.length > 1 && whole[0] === '0')) {
    throw new RangeError('invalid amount format');
  }
  if (groups.length > 1 && (groups[0].length > 3 || groups.slice(1).some(group => group.length !== 3))) {
    throw new RangeError('invalid amount format');
  }
  if (point !== -1 && !hasOnlyDigits(fraction)) throw new RangeError('invalid amount format');
  for (const digit of fraction.slice(decimals)) {
    if (digit !== '0') throw new RangeError('amount has a fractional base unit');
  }

  const digits = groups.join('') + fraction.slice(0, decimals).padEnd(decimals, '0');
  const amount = BigInt(digits);
  if (amount > MAX) throw new RangeError('amount exceeds uint256');
  return amount;
}
