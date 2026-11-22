/** Fill an untempered item with hits on one affix, undoing every off-target success.
 * At n retained hits: temper success chance = 4/(4+n), target chance = 1/lineCount.
 * A failed temper changes nothing. An off-target success costs 3 more to undo.
 */
export function solve(lineCount, cap = Math.min(10, 2 * lineCount)) {
  if (!Number.isInteger(lineCount) || lineCount < 1 || lineCount > 64) throw new RangeError('Choose 1–64 eligible affixes.');
  if (!Number.isInteger(cap) || cap < 1 || cap > 10) throw new RangeError('Choose a temper cap from 1 to 10.');
  const stages = Array.from({length:cap}, (_,n) => ({
    held:n, attempts:lineCount * (1 + n / 4), undos:lineCount - 1
  }));
  const attempts = stages.reduce((sum,stage) => sum + stage.attempts, 0);
  const undos = stages.reduce((sum,stage) => sum + stage.undos, 0);
  const temperCost = attempts, undoCost = 3 * undos;
  return {lineCount, cap, attempts, undos, temperCost, undoCost, cost:temperCost + undoCost, stages};
}
