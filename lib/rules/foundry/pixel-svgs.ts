/** Generado por scripts/pixelize-foundry.mjs. No editar a mano. */
export const sharedFoundrySvg = new Set([
  "foundry/gi/arcane/magic-swirl.svg",
  "foundry/gi/divine/magic-swirl.svg",
  "foundry/gi/feature/scroll-unfurled.svg",
  "foundry/gi/magic/ring.svg",
  "foundry/gi/equipment/backpack.svg",
  "foundry/gi/weapon/broadsword.svg",
  "foundry/gi/consumable/round-bottom-flask.svg",
  "foundry/gi/magic/round-bottom-flask.svg",
  "foundry/gi/arcane/invisible.svg",
  "foundry/gi/armor/chest-armor.svg",
  "foundry/gi/magic/crystal-wand.svg",
  "foundry/gi/arcane/lightning-branches.svg",
  "foundry/gi/class/crossed-swords.svg",
  "foundry/gi/magic/rod-of-asclepius.svg",
  "foundry/gi/arcane/eclipse.svg",
  "foundry/gi/divine/healing.svg",
  "foundry/gi/arcane/magic-shield.svg",
  "foundry/gi/divine/eclipse.svg",
  "foundry/gi/divine/lightning-branches.svg",
  "foundry/gi/weapon/crossbow.svg",
  "foundry/gi/arcane/bolt-spell-cast.svg",
  "foundry/gi/arcane/fireball.svg",
  "foundry/gi/armor/helmet.svg",
  "foundry/gi/armor/shield.svg",
  "foundry/gi/weapon/hatchet.svg",
  "foundry/gi/weapon/plain-dagger.svg",
  "foundry/gi/weapon/warhammer.svg",
  "foundry/gi/armor/chain-mail.svg",
  "foundry/gi/armor/leather-armor.svg",
  "foundry/gi/divine/invisible.svg",
  "foundry/gi/divine/magnifying-glass.svg",
  "foundry/gi/equipment/holy-symbol.svg",
  "foundry/gi/equipment/knapsack.svg",
  "foundry/gi/weapon/spears.svg",
  "foundry/gi/weapon/wood-club.svg",
  "foundry/gi/arcane/healing.svg",
  "foundry/gi/arcane/padlock-open.svg",
  "foundry/gi/arcane/third-eye.svg",
  "foundry/gi/class/monk-face.svg",
  "foundry/gi/consumable/barbed-arrow.svg",
  "foundry/gi/divine/angel-wings.svg",
  "foundry/gi/divine/prayer.svg",
  "foundry/gi/equipment/rope-coil.svg",
  "foundry/gi/magic/knapsack.svg",
  "foundry/gi/weapon/bow-arrow.svg",
  "foundry/gi/weapon/halberd.svg",
  "foundry/gi/weapon/pocket-bow.svg",
  "foundry/gi/arcane/angel-wings.svg",
  "foundry/gi/arcane/padlock.svg",
  "foundry/gi/arcane/spell-book.svg",
  "foundry/gi/arcane/spider-web.svg",
  "foundry/gi/arcane/terror.svg",
  "foundry/gi/armor/leather-vest.svg",
  "foundry/gi/armor/round-shield.svg",
  "foundry/gi/armor/scale-mail.svg",
  "foundry/gi/class/archer.svg",
  "foundry/gi/class/barbarian.svg",
  "foundry/gi/class/harp.svg",
  "foundry/gi/class/holy-oak.svg",
  "foundry/gi/class/hooded-assassin.svg",
  "foundry/gi/class/rogue.svg",
  "foundry/gi/class/sun-priest.svg",
  "foundry/gi/class/templar-shield.svg",
  "foundry/gi/class/wizard-face.svg",
  "foundry/gi/consumable/holy-water.svg",
  "foundry/gi/consumable/quiver.svg",
  "foundry/gi/consumable/stake-hammer.svg",
  "foundry/gi/consumable/torch.svg",
  "foundry/gi/divine/medicine-pills.svg",
  "foundry/gi/divine/silence.svg",
  "foundry/gi/divine/terror.svg",
  "foundry/gi/divine/third-eye.svg",
  "foundry/gi/divine/water-drop.svg",
  "foundry/gi/equipment/lockpicks.svg",
  "foundry/gi/equipment/mirror-mirror.svg",
  "foundry/gi/equipment/waterskin.svg",
  "foundry/gi/magic/bubbling-flask.svg",
  "foundry/gi/magic/fizzing-flask.svg",
  "foundry/gi/magic/rope-coil.svg",
  "foundry/gi/weapon/battle-axe.svg",
  "foundry/gi/weapon/flanged-mace.svg",
  "foundry/gi/weapon/gladius.svg",
  "foundry/gi/weapon/sling.svg",
  "foundry/gi/weapon/thrown-spear.svg",
  "foundry/gi/weapon/two-handed-sword.svg"
]);

export const uniqueFoundryPng = new Set([
  "foundry/gi/arcane/all-seeing-eye.svg",
  "foundry/gi/arcane/silence.svg",
  "foundry/gi/armor/breastplate.svg",
  "foundry/gi/armor/checked-shield.svg",
  "foundry/gi/class/bad-gnome.svg",
  "foundry/gi/class/dwarf-helmet.svg",
  "foundry/gi/class/elf-ear.svg",
  "foundry/gi/class/elf-helmet.svg",
  "foundry/gi/class/hobbit-dwelling.svg",
  "foundry/gi/class/hooded-figure.svg",
  "foundry/gi/class/magic-hat.svg",
  "foundry/gi/class/mounted-knight.svg",
  "foundry/gi/class/orc-head.svg",
  "foundry/gi/consumable/spikes.svg",
  "foundry/gi/divine/all-seeing-eye.svg",
  "foundry/gi/divine/magic-shield.svg",
  "foundry/gi/divine/padlock-open.svg",
  "foundry/gi/magic/backpack.svg",
  "foundry/gi/magic/health-potion.svg",
  "foundry/gi/species/bad-gnome.svg",
  "foundry/gi/species/dwarf-face.svg",
  "foundry/gi/species/elf-ear.svg",
  "foundry/gi/species/elf-helmet.svg",
  "foundry/gi/species/hobbit-dwelling.svg",
  "foundry/gi/species/hooded-figure.svg",
  "foundry/gi/species/orc-head.svg",
  "foundry/gi/species/swordman.svg",
  "foundry/gi/weapon/gooey-daemon.svg"
]);

function assetPath(imageUrl: string): string | null {
  const mark = "/rule-assets/";
  const at = imageUrl.indexOf(mark);
  return at >= 0 ? imageUrl.slice(at + mark.length) : null;
}

/** PNG pixelado si el SVG es único; null si hay que usar la heurística o el SVG. */
export function foundryPixelSrc(imageUrl: string | undefined): string | null {
  if (!imageUrl) return null;
  const path = assetPath(imageUrl);
  if (!path || sharedFoundrySvg.has(path) || !uniqueFoundryPng.has(path)) return null;
  return "/rule-pixel/" + path.replace(/\.svg$/i, ".png");
}

export function foundrySvgIsShared(imageUrl: string | undefined): boolean {
  if (!imageUrl) return false;
  const path = assetPath(imageUrl);
  return !!path && sharedFoundrySvg.has(path);
}
