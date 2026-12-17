/** Atomare Vorbedingung für skalare, sichere ganzzahlige Lagerbestände. */
export function sichererBestandsfilter(minimum = 0, maximum = Number.MAX_SAFE_INTEGER) {
  return {
    menge: { $gte: minimum, $lte: maximum },
    $expr: { $cond: [
      { $in: [{ $type: '$menge' }, ['int', 'long', 'double']] },
      { $eq: ['$menge', { $trunc: '$menge' }] }, false
    ] }
  };
}
