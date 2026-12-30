(function () {
  'use strict';

  function angleDiff(a, b) {
    let d = a - b;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d;
  }

  function getModeConfig(slot) {
    const mode = (slot && slot.options && slot.options.rangerMode) || 'chill';
    if (mode === 'sneaky') {
      return { mode: 'sneaky', patrolSpeed: 76, chaseSpeed: 124, visionRange: 215, visionHalfAngle: 0.56 };
    }
    return { mode: 'chill', patrolSpeed: 54, chaseSpeed: 96, visionRange: 165, visionHalfAngle: 0.48 };
  }

  window.PVSneak = {
    getModeConfig,

    updateRanger(zone, player, slot, dt, callbacks) {
      const r = zone.ranger;
      if (!r) return;

      const cfg = getModeConfig(slot);
      r.visionRange = cfg.visionRange;
      r.visionHalfAngle = cfg.visionHalfAngle;

      const eq = slot && slot.equippedDisguise;
      const isDisguised = eq === 'ranger' || eq === 'chef' || eq === 'crown' || eq === 'ninja';
      const hidden = player.hidden;

      // Vision cone check
      const dx = player.x - r.x;
      const dy = player.y - r.y;
      const dist = Math.hypot(dx, dy);
      const angToPlayer = Math.atan2(dy, dx);
      const inCone = dist < r.visionRange && Math.abs(angleDiff(angToPlayer, r.angle)) < r.visionHalfAngle;

      if (r.alert === 'patrol') {
        const wp = r.waypoints[r.wpIdx];
        const wdx = wp.x - r.x;
        const wdy = wp.y - r.y;
        const wd = Math.hypot(wdx, wdy);
        if (wd < 8) {
          r.wpIdx = (r.wpIdx + 1) % r.waypoints.length;
        } else {
          const spd = cfg.patrolSpeed;
          r.x += (wdx / wd) * spd * dt;
          r.y += (wdy / wd) * spd * dt;
          r.angle = Math.atan2(wdy, wdx);
        }

        // Only spot player if NOT hidden in bush AND either not disguised or actively caught snatching
        if (inCone && !hidden && (!isDisguised || player.snatchAlertTimer > 0)) {
          r.alert = 'chase';
          r.alertTimer = 4.2;
          if (callbacks && callbacks.onSpot) callbacks.onSpot();
        }
      } else if (r.alert === 'chase') {
        r.alertTimer -= dt;
        if (hidden || r.alertTimer <= 0) {
          r.alert = 'patrol';
          if (hidden && callbacks && callbacks.onEscape) callbacks.onEscape();
          return;
        }
        const spd = cfg.chaseSpeed; // Player walks faster (182–272 px/s) so kids can escape!
        if (dist > 4) {
          r.x += (dx / dist) * spd * dt;
          r.y += (dy / dist) * spd * dt;
          r.angle = angToPlayer;
        }
        if (dist < 34) {
          r.alert = 'patrol';
          r.alertTimer = 0;
          if (callbacks && callbacks.onCatch) callbacks.onCatch();
        }
      }
    },

    alertRangerFromSnatch(zone, player, callbacks) {
      const r = zone.ranger;
      if (!r || player.hidden) return;
      const dist = Math.hypot(player.x - r.x, player.y - r.y);
      if (dist < 260) {
        r.alert = 'chase';
        r.alertTimer = 4.2;
        if (callbacks && callbacks.onSpot) callbacks.onSpot();
      }
    }
  };
})();
