const MAX = (1n << 256n) - 1n;

/** An amount in base units as text: formatAmount(1500000000000000000n, 18) is "1.5". */
export function formatAmount(units, decimals, options) {
  if (typeof units !== 'bigint') throw new TypeError('units must be a bigint');
  if (!Number.isInteger(decimals)) throw new TypeError('decimals must be an integer');
  if (decimals < 0 || decimals > 36) throw new RangeError('decimals must be between 0 and 36');
  if (units < 0n || units > MAX) throw new RangeError('units must be between 0 and 2^256 - 1');

  // Only own enumerable keys are read, so nothing inherited can set an option.
  let given = [];
  if (options !== undefined) {
    if (typeof options !== 'object' || options === null) throw new TypeError('options must be a plain object');
    const prototype = Object.getPrototypeOf(options);
    if (prototype !== Object.prototype && prototype !== null) throw new TypeError('options must be a plain object');
    given = Object.keys(options);
    for (const key of given) {
      if (key !== 'places' && key !== 'group') throw new TypeError(`unknown option: ${key}`);
    }
  }

  let places = given.includes('places') ? options.places : undefined;
  if (places === undefined) places = decimals;
  else if (!Number.isInteger(places)) throw new TypeError('places must be an integer');
  else if (places < 0 || places > decimals) throw new RangeError('places must be between 0 and decimals');

  let group = given.includes('group') ? options.group : undefined;
  if (group === undefined) group = true;
  else if (group !== true && group !== false) throw new TypeError('group must be true or false');

  // Every digit comes from the bigint's own decimal text: no number is ever made from the amount.
  const digits = units.toString().padStart(decimals + 1, '0');
  const point = digits.length - decimals;
  const whole = digits.slice(0, point);
  const fraction = digits.slice(point, point + places).replace(/0+$/, '');

  if (units > 0n && whole === '0' && fraction === '') {
    return places === 0 ? '<1' : `<0.${'0'.repeat(places - 1)}1`;
  }

  const shown = group ? whole.replace(/\B(?=(?:[0-9]{3})+$)/g, ',') : whole;
  return fraction === '' ? shown : `${shown}.${fraction}`;
}
