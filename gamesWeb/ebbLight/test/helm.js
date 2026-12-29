'use strict';
// Closed-loop helmsman for route tests. Only key states are applied to the simulation.
function runLeg(Pilot, Nav, p, q, advance) {
  for (let k = 0; k < 1200; k++) {
    const d = Pilot.distance(p, q);
    if (d < (q === Pilot.missions[p.i].wreck ? 5.8 : 3) && Math.abs(p.speed) < 2) return;
    const delta = Nav.diff((Math.atan2(q.x - p.x, p.z - q.z) * 180) / Math.PI, p.yaw);
    const error = delta - p.turn * 7;
    const keys = {
      KeyW: d > 2 && Math.abs(delta) < 18,
      KeyA: error < -2,
      KeyD: error > 2,
      Space: (d < 6 && p.speed > 3) || Math.abs(delta) > 23,
    };
    advance(keys, 0.05);
  }
  throw Error('Route ' + p.i + ' blocked before ' + JSON.stringify(q));
}
function runSearch(Pilot, Nav, p, advance, action) {
  const m = Pilot.missions[p.i];
  for (const q of m.course.slice(p.checkpoint)) runLeg(Pilot, Nav, p, q, advance);
  runLeg(Pilot, Nav, p, m.wreck, advance);
  action('lift');
  for (const q of m.course.slice().reverse()) runLeg(Pilot, Nav, p, q, advance);
  runLeg(Pilot, Nav, p, m.dock, advance);
  action('dock');
}
module.exports = { runLeg, runSearch };
