SS.modules['item-box-respawn'] = (() => {
// Item boxes on the causeway: taken boxes respawn after a few seconds so
// the comeback economy never dries up mid-race.
const MODULE = 'item-box-respawn';
const RESPAWN_SECONDS = 6;
function boxReady(box, time) { return time >= (box.respawnAt || 0); }
function tick(ctx) {
  let ready = 0;
  for (const box of ctx.race.itemBoxes) if (boxReady(box, ctx.race.time)) ready++;
  ctx.derived.itemBoxesReady = ready;
}
return { MODULE, RESPAWN_SECONDS, boxReady, tick };
})();
