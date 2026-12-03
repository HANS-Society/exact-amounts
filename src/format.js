const MAX = (1n << 256n) - 1n;

/**
 * An amount in base units as text: formatAmount(1500000000000000000n, 18) is "1.5".
 *
 * The text is cut after `places` digits and never rounded, so it never shows more than `units`. An amount above 0
 * that is too small to show is written as "<" and the smallest amount `places` can show, such as "<0.01".
 * The rules are sections 1 and 3 of SPEC.md, and they are checked in that order.
 *
 * @param {bigint} units The amount in base units, from 0 to 2^256 - 1.
 * @param {number} decimals How many of the amount's digits come after the point: an integer from 0 to 36.
 * @param {{ places?: number, group?: boolean }} [options] `places` is the most digits to show after the point,
 *   an integer from 0 to `decimals`; the default is `decimals`. `group` puts commas between groups of three
 *   digits; the default is `true`.
 * @returns {string} The amount as text.
 * @throws {TypeError} When an argument or an option is of the wrong kind, or an option is not known.
 * @throws {RangeError} When `units`, `decimals` or `places` is outside its range.
 */
export function formatAmount(units, decimals, options) {
  if (typeof units !== 'bigint') throw new TypeError('units must be a bigint');
  if (!Number.isInteger(decimals)) throw new TypeError('decimals must be an integer');
  if (decimals < 0 || decimals > 36) throw new RangeError('decimals must be between 0 and 36');
  if (units < 0n || units > MAX) throw new RangeError('units must be between 0 and 2^256 - 1');

  // Only the keys options itself lists are read, so nothing it inherits can set an option.
  let given = [];
  if (options !== undefined) {
    if (options === null || typeof options !== 'object') throw new TypeError('options must be a plain object');
    const prototype = Object.getPrototypeOf(options);
    if (prototype !== null && prototype !== Object.getPrototypeOf({})) {
      throw new TypeError('options must be a plain object');
    }
    given = Object.keys(options);
    if (given.some((key) => key !== 'places' && key !== 'group')) {
      throw new TypeError('the only options are places and group');
    }
  }

  let places = given.includes('places') ? options.places : undefined;
  if (places === undefined) places = decimals;
  else if (!Number.isInteger(places)) throw new TypeError('places must be an integer');
  else if (places < 0 || places > decimals) throw new RangeError('places must be between 0 and decimals');

  let group = given.includes('group') ? options.group : undefined;
  if (group === undefined) group = true;
  else if (group !== true && group !== false) throw new TypeError('group must be true or false');

  // Every digit is taken from the bigint's own decimal text: the amount is never made into a number.
  const digits = units.toString().padStart(decimals + 1, '0');
  const point = digits.length - decimals;
  const whole = digits.slice(0, point);
  const fraction = digits.slice(point, point + places).replace(/0+$/, '');

  // Dust: an amount above 0 is never written as 0.
  if (units > 0n && whole === '0' && fraction === '') {
    return places === 0 ? '<1' : `<0.${'0'.repeat(places - 1)}1`;
  }

  const shown = group ? whole.replace(/\B(?=(?:[0-9]{3})+$)/g, ',') : whole;
  return fraction === '' ? shown : `${shown}.${fraction}`;
}
