(function () {
  'use strict';

  const D = window.PVData;

  window.PVBuilder = {
    inYard(gx, gy) {
      const y = D.YARD_RECT;
      return gx >= y.x1 && gx <= y.x2 && gy >= y.y1 && gy <= y.y2;
    },

    canCraft(slot, itemDef) {
      const r = itemDef.recipe || {};
      if (r.coins && slot.coins < r.coins) return false;
      if (r.wood && (slot.inventory.wood || 0) < r.wood) return false;
      if (r.stone && (slot.inventory.stone || 0) < r.stone) return false;
      if (r.berry && (slot.inventory.berry || 0) < r.berry) return false;
      return true;
    },

    craft(slot, itemId) {
      const def = D.BUILD_MAP[itemId];
      if (!def || !this.canCraft(slot, def)) return false;
      const r = def.recipe || {};
      if (r.coins) slot.coins -= r.coins;
      if (r.wood) slot.inventory.wood -= r.wood;
      if (r.stone) slot.inventory.stone -= r.stone;
      if (r.berry) slot.inventory.berry -= r.berry;
      slot.crafted[itemId] = (slot.crafted[itemId] || 0) + 1;
      return true;
    },

    formatRecipe(itemDef) {
      const r = itemDef.recipe || {};
      const parts = [];
      if (r.wood) parts.push(`🪵${r.wood}`);
      if (r.stone) parts.push(`🪨${r.stone}`);
      if (r.berry) parts.push(`🫐${r.berry}`);
      if (r.coins) parts.push(`🪙${r.coins}`);
      return parts.join(' ');
    },

    placeOrRemove(slot, gx, gy, selectedType) {
      if (!this.inYard(gx, gy)) return { ok: false, reason: 'Build inside the glowing yard grid!' };
      const idx = slot.placedItems.findIndex((p) => p.gx === gx && p.gy === gy);

      if (selectedType === 'erase') {
        if (idx === -1) return { ok: false };
        const removed = slot.placedItems.splice(idx, 1)[0];
        slot.crafted[removed.type] = (slot.crafted[removed.type] || 0) + 1;
        return { ok: true, action: 'removed', type: removed.type };
      }

      const have = slot.crafted[selectedType] || 0;
      if (have <= 0) return { ok: false, reason: 'Craft more of that item first!' };

      if (idx !== -1) {
        const old = slot.placedItems[idx];
        slot.crafted[old.type] = (slot.crafted[old.type] || 0) + 1;
        slot.placedItems[idx] = { gx, gy, type: selectedType };
      } else {
        slot.placedItems.push({ gx, gy, type: selectedType });
      }
      slot.crafted[selectedType] = have - 1;
      return { ok: true, action: 'placed', type: selectedType };
    }
  };
})();
