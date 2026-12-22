SS.modules['debrief-grade-ledger'] = (() => {
// Debrief grade: position, wake discipline and item timing fold into one
// letter grade and the points that fund the refit.
const MODULE = 'debrief-grade-ledger';
function gradeFor(position, slingReleases, itemsUsed) {
  const score = (13 - position) * 8 + slingReleases * 6 + itemsUsed * 3;
  if (score >= 105) return 'S';
  if (score >= 88) return 'A';
  if (score >= 70) return 'B';
  if (score >= 52) return 'C';
  return 'D';
}
function pointsFor(position) { return Math.max(2, 16 - position); }
function tick(ctx) {
  ctx.derived.grade = gradeFor(ctx.player.position, ctx.player.slingReleases || 0, ctx.player.itemsUsed || 0);
  ctx.derived.pointsEarned = pointsFor(ctx.player.position);
}
return { MODULE, gradeFor, pointsFor, tick };
})();
