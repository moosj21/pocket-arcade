(function () {
  'use strict';

  const AVATAR_EARS = [
    { id: 'bear', name: 'Bear Ears', emoji: '🐻' },
    { id: 'bunny', name: 'Bunny Ears', emoji: '🐰' },
    { id: 'cat', name: 'Cat Ears', emoji: '🐱' },
    { id: 'fox', name: 'Fox Ears', emoji: '🦊' },
    { id: 'dino', name: 'Dino Horns', emoji: '🦖' },
    { id: 'unicorn', name: 'Unicorn Horn', emoji: '🦄' },
    { id: 'puppy', name: 'Puppy Ears', emoji: '🐶' },
    { id: 'frog', name: 'Frog Eyes', emoji: '🐸' },
    { id: 'antenna', name: 'Glow Boppers', emoji: '👽' },
    { id: 'none', name: 'No Ears', emoji: '🙂' }
  ];

  const AVATAR_BACKS = [
    { id: 'none', name: 'None', emoji: '✨' },
    { id: 'pack', name: 'Trail Pack', emoji: '🎒' },
    { id: 'wings', name: 'Fairy Wings', emoji: '🦋' },
    { id: 'jetpack', name: 'Mini Jetpack', emoji: '🚀' },
    { id: 'cape', name: 'Hero Cape', emoji: '🦸' },
    { id: 'guitar', name: 'Tiny Guitar', emoji: '🎸' }
  ];

  const SKIN_COLORS = ['#fde2cc', '#f6d0b1', '#e0ac69', '#c68642', '#8d5524', '#c4b5fd', '#fbcfe8', '#a7f3d0'];
  const SHIRT_COLORS = ['#38bdf8', '#f472b6', '#4ade80', '#facc15', '#fb923c', '#a855f7', '#ef4444', '#14b8a6'];
  const HAIR_COLORS = ['#78350f', '#1e293b', '#facc15', '#ea580c', '#ec4899', '#06b6d4', '#8b5cf6', '#f8fafc'];

  const DISGUISES = [
    { id: 'none', name: 'Camper Look', emoji: '🧢', cost: 0, desc: 'Your everyday cozy look.' },
    { id: 'ranger', name: 'Ranger Cap', emoji: '🪖', cost: 40, desc: 'Walk right past Ranger Rick!' },
    { id: 'chef', name: 'Chef Hat', emoji: '👨‍🍳', cost: 65, desc: 'Fools Ranger + bonus snack coins!' },
    { id: 'shades', name: 'Cool Shades', emoji: '😎', cost: 90, desc: 'Super speedy sneaky feet!' },
    { id: 'ninja', name: 'Forest Ninja', emoji: '🥷', cost: 110, desc: 'Silent dash + fools Ranger Rick!' },
    { id: 'tiara', name: 'Sparkle Tiara', emoji: '👸', cost: 120, desc: 'Twinkling pink sparkle trail!' },
    { id: 'helmet', name: 'Bouncer Helmet', emoji: '⛑️', cost: 135, desc: 'Mega bouncy trampoline hops!' },
    { id: 'crown', name: 'Valley Crown', emoji: '👑', cost: 150, desc: 'Golden sparkles + villager cheer!' }
  ];

  const ROD_LEVELS = [
    { level: 1, name: 'Twig Rod', emoji: '🎣', cost: 0, zoneWidth: 0.40, rareBonus: 0 },
    { level: 2, name: 'Birch Rod', emoji: '🪝', cost: 55, zoneWidth: 0.50, rareBonus: 0.14 },
    { level: 3, name: 'Golden Rod', emoji: '✨', cost: 120, zoneWidth: 0.62, rareBonus: 0.28 }
  ];

  // Rarity weights sum cleanly to 1.00
  const FISH_SPECIES = [
    { id: 'minnow', name: 'Minnow', emoji: '🐟', price: 8, rarity: 0.24, color: '#93c5fd', minCm: 6, maxCm: 14 },
    { id: 'sunfish', name: 'Sunfish', emoji: '🐠', price: 12, rarity: 0.20, color: '#facc15', minCm: 12, maxCm: 24 },
    { id: 'trout', name: 'Rainbow Trout', emoji: '🌈', price: 18, rarity: 0.16, color: '#f472b6', minCm: 22, maxCm: 48 },
    { id: 'catfish', name: 'Mud Catfish', emoji: '🐡', price: 22, rarity: 0.11, color: '#94a3b8', minCm: 30, maxCm: 62 },
    { id: 'starfish', name: 'Lake Star', emoji: '🌟', price: 26, rarity: 0.08, color: '#fb923c', minCm: 10, maxCm: 22 },
    { id: 'bass', name: 'Silver Bass', emoji: '🦈', price: 24, rarity: 0.07, color: '#cbd5e1', minCm: 28, maxCm: 54 },
    { id: 'pearl_clam', name: 'Pearl Clam', emoji: '🦪', price: 34, rarity: 0.06, color: '#f5d0fe', minCm: 9, maxCm: 18 },
    { id: 'moon_jelly', name: 'Moon Jelly', emoji: '🪼', price: 42, rarity: 0.04, color: '#67e8f9', minCm: 16, maxCm: 34 },
    { id: 'koi', name: 'Golden Koi', emoji: '🐉', price: 55, rarity: 0.03, color: '#fde047', minCm: 36, maxCm: 78 },
    { id: 'chest', name: 'Sunken Chest', emoji: '🧰', price: 75, rarity: 0.01, color: '#f59e0b', minCm: 40, maxCm: 50 }
  ];

  const SNACKS = {
    sandwich: { id: 'sandwich', name: 'Sandwich', emoji: '🥪', price: 12 },
    smore: { id: 'smore', name: 'S\'more', emoji: '🍫', price: 15 },
    apple: { id: 'apple', name: 'Crisp Apple', emoji: '🍎', price: 6 },
    cupcake: { id: 'cupcake', name: 'Cupcake', emoji: '🧁', price: 18 }
  };

  const BUILD_ITEMS = [
    { id: 'wood_floor', name: 'Wood Deck', emoji: '🟫', walkable: true, recipe: { wood: 1 } },
    { id: 'stone_path', name: 'Stone Path', emoji: '⬜', walkable: true, recipe: { stone: 1 } },
    { id: 'rainbow_rug', name: 'Rainbow Rug', emoji: '🌈', walkable: true, recipe: { berry: 2, wood: 1 } },
    { id: 'flower_bed', name: 'Flower Bed', emoji: '🌷', walkable: true, recipe: { berry: 1 } },
    { id: 'grass_carpet', name: 'Meadow Turf', emoji: '🟩', walkable: true, recipe: { berry: 1 } },
    { id: 'stepping_stones', name: 'Step Stones', emoji: '🪨', walkable: true, recipe: { stone: 1 } },
    { id: 'picket_fence', name: 'Fence', emoji: '🚧', walkable: false, recipe: { wood: 1 } },
    { id: 'cozy_bed', name: 'Cozy Bed', emoji: '🛏️', walkable: false, interactive: 'sleep', recipe: { wood: 3, berry: 1 } },
    { id: 'campfire', name: 'Campfire', emoji: '🔥', walkable: false, glow: 135, recipe: { wood: 2, stone: 2 } },
    { id: 'lantern', name: 'Lantern', emoji: '🏮', walkable: false, glow: 115, recipe: { wood: 1, stone: 1 } },
    { id: 'picnic_table', name: 'Picnic Table', emoji: '🪑', walkable: false, recipe: { wood: 3 } },
    { id: 'mailbox', name: 'Mailbox', emoji: '📬', walkable: false, recipe: { wood: 2, stone: 1 } },
    { id: 'bookshelf', name: 'Bookshelf', emoji: '📚', walkable: false, recipe: { wood: 3 } },
    { id: 'mushroom_stool', name: 'Toadstool', emoji: '🍄', walkable: false, recipe: { berry: 2 } },
    { id: 'sapling', name: 'Pine Tree', emoji: '🌲', walkable: false, recipe: { wood: 1, berry: 1 } },
    { id: 'cherry_tree', name: 'Blossom Tree', emoji: '🌸', walkable: false, recipe: { wood: 2, berry: 2 } },
    { id: 'cozy_tent', name: 'Mini Tent', emoji: '⛺', walkable: false, recipe: { wood: 3, berry: 2 } },
    { id: 'duck_pond', name: 'Duck Pond', emoji: '🦆', walkable: false, recipe: { stone: 3, berry: 1 } },
    { id: 'star_fountain', name: 'Star Fountain', emoji: '⛲', walkable: false, glow: 95, recipe: { stone: 4, coins: 18 } },
    { id: 'rainbow_slide', name: 'Rainbow Slide', emoji: '🛝', walkable: false, recipe: { wood: 3, coins: 16 } },
    { id: 'treehouse', name: 'Treehouse', emoji: '🏡', walkable: false, recipe: { wood: 5, stone: 2, coins: 22 } },
    { id: 'arcade_box', name: 'Arcade Box', emoji: '🕹️', walkable: false, glow: 85, recipe: { coins: 20, stone: 2 } },
    { id: 'toy_castle', name: 'Toy Castle', emoji: '🏰', walkable: false, recipe: { stone: 4, wood: 2, coins: 15 } },
    { id: 'trampoline', name: 'Trampoline', emoji: '🦘', walkable: true, interactive: 'bounce', recipe: { wood: 2, coins: 12 } }
  ];

  const BUILD_MAP = {};
  BUILD_ITEMS.forEach((it) => { BUILD_MAP[it.id] = it; });

  const DISGUISE_MAP = {};
  DISGUISES.forEach((d) => { DISGUISE_MAP[d.id] = d; });

  const FISH_MAP = {};
  FISH_SPECIES.forEach((f) => { FISH_MAP[f.id] = f; });

  const VILLAGERS = {
    maple: {
      id: 'maple',
      name: 'Maple Owl',
      role: 'Welcome Guide',
      zone: 'cabin',
      emoji: '🦉',
      bodyColor: '#92400e',
      shirtColor: '#f59e0b',
      greeting: 'Hoo-ray, welcome to Pinecone Valley! Gather wood, berries, or stones to cozy up your yard!'
    },
    pippa: {
      id: 'pippa',
      name: 'Pippa Fox',
      role: 'Camp Explorer',
      zone: 'campground',
      emoji: '🦊',
      bodyColor: '#ea580c',
      shirtColor: '#16a34a',
      greeting: 'Psst! Watch out for Ranger Rick—hide in bushes if he spots you!'
    },
    bramble: {
      id: 'bramble',
      name: 'Chef Bramble',
      role: 'Camp Cook',
      zone: 'campground',
      emoji: '🦔',
      bodyColor: '#7c2d12',
      shirtColor: '#f8fafc',
      greeting: 'Welcome to my campfire kitchen! Share a picnic snack and I\'ll trade Pinecoins + rare decor!'
    },
    barnaby: {
      id: 'barnaby',
      name: 'Barnaby Bear',
      role: 'Camp Shop',
      zone: 'lake',
      emoji: '🐻',
      bodyColor: '#92400e',
      shirtColor: '#f59e0b',
      greeting: 'Howdy, camper! Bring me fish or snacks for shiny Pinecoins, disguises, rods, and Starter Packs!'
    },
    waffles: {
      id: 'waffles',
      name: 'Waffles Duck',
      role: 'Lake Angler',
      zone: 'lake',
      emoji: '🦆',
      bodyColor: '#facc15',
      shirtColor: '#0ea5e9',
      greeting: 'Quack! Pearl Clams, Moon Jellies, and Golden Koi swim in Sparkle Lake. Cast from the pier!'
    },
    pebble: {
      id: 'pebble',
      name: 'Pebble Turtle',
      role: 'Master Builder',
      zone: 'lake',
      emoji: '🐢',
      bodyColor: '#15803d',
      shirtColor: '#facc15',
      greeting: 'Slow and steady makes a cozy yard! Bring wood or stone and I\'ll gift you a rare yard piece!'
    }
  };

  function getDailyQuest(villagerId, day) {
    const idx = Math.max(0, (day || 1) - 1);

    if (villagerId === 'maple') {
      const options = [
        { need: 'wood', count: 2, rewardCoins: 20, rewardItem: 'grass_carpet', text: 'Let\'s decorate your Cabin Clearing! Bring 2 wood for Pinecoins + Meadow Turf!' },
        { need: 'berry', count: 2, rewardCoins: 22, rewardItem: 'cherry_tree', text: 'I love spring colors! Bring 2 sweet berries for Pinecoins + a Blossom Tree!' },
        { need: 'stone', count: 2, rewardCoins: 24, rewardItem: 'stepping_stones', text: 'Bring 2 smooth stones and I\'ll gift you Pinecoins + Step Stones for your path!' }
      ];
      return options[idx % options.length];
    }
    if (villagerId === 'pippa') {
      const options = [
        { need: 'berry', count: 3, rewardCoins: 24, rewardItem: 'flower_bed', text: 'Could you bring me 3 sweet berries? I\'ll trade Pinecoins + a Flower Bed!' },
        { need: 'wood', count: 3, rewardCoins: 26, rewardItem: 'lantern', text: 'I need 3 pine wood for a fort! Trade you Pinecoins + a glowing Lantern!' },
        { need: 'stone', count: 3, rewardCoins: 28, rewardItem: 'stone_path', text: 'Got 3 smooth stones? I\'ll reward you with Pinecoins + a Stone Path!' }
      ];
      return options[idx % options.length];
    }
    if (villagerId === 'bramble') {
      const options = [
        { need: 'sandwich', count: 1, rewardCoins: 30, rewardItem: 'picnic_table', text: 'Ooh, I need 1 Sandwich for tasting! I\'ll give 30 Pinecoins + a Picnic Table!' },
        { need: 'smore', count: 1, rewardCoins: 34, rewardItem: 'campfire', text: 'Bring me 1 gooey S\'more! Trade you 34 Pinecoins + a glowing Campfire!' },
        { need: 'apple', count: 1, rewardCoins: 22, rewardItem: 'mushroom_stool', text: 'A Crisp Apple would make great pie! 22 Pinecoins + a Toadstool for you!' },
        { need: 'cupcake', count: 1, rewardCoins: 38, rewardItem: 'rainbow_slide', text: 'A Cupcake? Yum! I\'ll trade 38 Pinecoins + a Rainbow Slide!' }
      ];
      return options[idx % options.length];
    }
    if (villagerId === 'waffles') {
      const options = [
        { need: 'any_fish', count: 1, rewardCoins: 30, rewardItem: 'wood_floor', text: 'Catch any fish from the pier and show me for 30 Pinecoins + a Wood Deck!' },
        { need: 'any_fish', count: 2, rewardCoins: 42, rewardItem: 'trampoline', text: 'Catch 2 fish today and I\'ll gift you a bouncy Trampoline + 42 coins!' },
        { need: 'apple', count: 1, rewardCoins: 25, rewardItem: 'rainbow_rug', text: 'Bring me 1 crisp apple snack for a Rainbow Rug + 25 coins!' }
      ];
      return options[idx % options.length];
    }
    if (villagerId === 'pebble') {
      const options = [
        { need: 'wood', count: 4, rewardCoins: 26, rewardItem: 'cherry_tree', text: 'Building something pretty! Bring 4 wood for 26 Pinecoins + a Blossom Tree!' },
        { need: 'stone', count: 4, rewardCoins: 32, rewardItem: 'star_fountain', text: 'Bring 4 smooth stones and I\'ll carve you a glowing Star Fountain + 32 coins!' },
        { need: 'wood', count: 3, rewardCoins: 28, rewardItem: 'cozy_tent', text: 'Got 3 pine wood? I\'ll trade you a cozy Mini Tent + 28 Pinecoins!' }
      ];
      return options[idx % options.length];
    }
    return null;
  }

  const GUIDE_STEPS = [
    { id: 'talk', text: 'Say hi to Maple Owl', hint: 'Walk up to Maple Owl near the cabin and tap the Talk button!', emoji: '🦉' },
    { id: 'gather', text: 'Chop wood or pick berries', hint: 'Walk next to a pine tree, berry bush, or rock and tap Action!', emoji: '🪵' },
    { id: 'build', text: 'Place an item in your yard', hint: 'Tap 🔨 Build Mode, pick a crafted piece, and tap inside the glowing grid!', emoji: '🏡' },
    { id: 'snack', text: 'Sneak a picnic snack', hint: 'Head east to Whispering Campground and grab a snack—hide in bushes from Ranger Rick!', emoji: '🥪' },
    { id: 'fish', text: 'Catch a fish at Sparkle Lake', hint: 'Walk south from the campground to the lake pier and cast your bobber!', emoji: '🎣' },
    { id: 'disguise', text: 'Buy or wear a disguise', hint: 'Visit Barnaby Bear\'s Camp Shop at Sparkle Lake to unlock cool disguises!', emoji: '🎭' }
  ];

  const HOW_TO_PLAY = [
    {
      id: 'controls',
      title: 'Controls',
      emoji: '🕹️',
      cards: [
        { icon: '👆', title: 'Move Around', text: 'Tap anywhere to walk there, drag to steer, or use Arrow / WASD keys to stroll through the valley.' },
        { icon: '⚡', title: 'Big Action Button', text: 'A helpful button pops up on the right when you are near trees, rocks, berries, snacks, doors, or neighbors.' },
        { icon: '🏡', title: 'Warp Home Anytime', text: 'Tap the 🏠 button or open ⚙️ Options to zip straight back to your Cozy Cabin clearing!' },
        { icon: '🎮', title: 'Bluetooth Controller', text: 'Left Stick / D-pad walks or picks buttons • A = Action / Fish / Place • B = Back • X = Bag • Y = Build • LB / RB = Disguises / Journal • Start = Options.' }
      ]
    },
    {
      id: 'sneaking',
      title: 'Sneaking & Disguises',
      emoji: '🥷',
      cards: [
        { icon: '🌿', title: 'Hide in Bushes', text: 'Ranger Rick patrols Whispering Campground. Step into leafy bushes to hide out of sight!' },
        { icon: '🎭', title: 'Wear Clever Disguises', text: 'Ranger Cap, Chef Hat, Forest Ninja, and Valley Crown fool Ranger Rick so you can stroll right past!' },
        { icon: '⚡', title: 'Speedy Perks', text: 'Cool Shades and Forest Ninja make you zoom faster. Eat a snack in your 🎒 Backpack for a 10s Sugar Sprint!' }
      ]
    },
    {
      id: 'fishing',
      title: 'Fishing',
      emoji: '🎣',
      cards: [
        { icon: '🌊', title: 'Head to Sparkle Lake', text: 'Walk south from the campground to reach Sparkle Lake and step out onto the wooden pier.' },
        { icon: '❗', title: 'Watch for the Splash', text: 'Cast your bobber, wait for the exclamation mark, tap HOOK IT!, then tap REEL! inside the green bar.' },
        { icon: '📖', title: 'Collect All 10 Species', text: 'Look for rare Pearl Clams, Moon Jellies, Golden Koi, and Sunken Chests. Upgrade rods at Barnaby\'s shop!' }
      ]
    },
    {
      id: 'building',
      title: 'Building & Sleeping',
      emoji: '🔨',
      cards: [
        { icon: '🪵', title: 'Gather & Craft', text: 'Chop pine trees, pick berries, and tap rocks to collect wood, berries, and stone for 24 yard items.' },
        { icon: '✨', title: 'Decorate Your Yard', text: 'Tap 🔨 Build Mode in Cabin Clearing to place rugs, ponds, Blossom Trees, Star Fountains, slides, and Treehouses!' },
        { icon: '🛏️', title: 'Sleep to Regrow', text: 'Rest in a Cozy Bed at night to start a fresh day—trees, berries, rocks, snacks, and neighbor quests reset!' }
      ]
    },
    {
      id: 'neighbors',
      title: 'Meet the 6 Neighbors',
      emoji: '🦉',
      cards: [
        { icon: '🦉', title: 'Maple Owl (Cabin)', text: 'Friendly welcome guide offering daily cabin-decorating rewards.' },
        { icon: '🦊', title: 'Pippa Fox (Campground)', text: 'Knows every hiding bush and trades Pinecoins & decor for berries, wood, or stone.' },
        { icon: '🦔', title: 'Chef Bramble (Campground)', text: 'Camp cook who adores picnic snacks and pays handsomely with rare yard items.' },
        { icon: '🐻', title: 'Barnaby Bear (Lake Shop)', text: 'Buys fish & snacks, sells 8 disguises, fishing rods, and Yard Starter Packs!' },
        { icon: '🦆', title: 'Waffles Duck (Lake Pier)', text: 'Cheery angler who shares fishing secrets and daily pier challenges.' },
        { icon: '🐢', title: 'Pebble Turtle (East Shore)', text: 'Master builder trading wood or stone for Blossom Trees, Star Fountains, and Mini Tents!' }
      ]
    }
  ];

  window.PVData = {
    TILE: 48,
    ZONE_COLS: 36,
    ZONE_ROWS: 24,
    YARD_RECT: { x1: 10, y1: 8, x2: 23, y2: 17 },
    AVATAR_EARS,
    AVATAR_BACKS,
    SKIN_COLORS,
    SHIRT_COLORS,
    HAIR_COLORS,
    DISGUISES,
    DISGUISE_MAP,
    ROD_LEVELS,
    FISH_SPECIES,
    FISH_MAP,
    SNACKS,
    BUILD_ITEMS,
    BUILD_MAP,
    VILLAGERS,
    GUIDE_STEPS,
    HOW_TO_PLAY,
    getDailyQuest
  };
})();
