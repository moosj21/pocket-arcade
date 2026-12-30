(function () {
  'use strict';

  window.ARCADE_CATALOG = [
    // --- Existing 3 games (preserved!) ---
    {
      id: 'puddlePiggy',
      title: 'Oink & Splash!',
      category: 'little',
      badge: 'Ages 3–6 • Relaxing',
      badgeClass: 'badge-piggy',
      cardClass: 'card-piggy',
      desc: 'Jump in muddy puddles, pop rainbow bubbles & unlock silly hats!',
      formatStats(storage) {
        const s = storage.getSection('puddlePiggy') || {};
        return `💧 ${s.splashes || 0} splashes • 🦆 ${s.ducks || 0} ducks`;
      },
      svg: `<svg viewBox="0 0 320 180" class="card-svg">
        <defs><linearGradient id="skyPig" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#bae6fd"/></linearGradient></defs>
        <rect width="320" height="180" fill="url(#skyPig)"/>
        <circle cx="268" cy="40" r="22" fill="#fde047"/>
        <path d="M0 105 Q90 76 170 102 T320 96 L320 180 L0 180 Z" fill="#4ade80"/>
        <rect y="110" width="320" height="70" fill="#22c55e"/>
        <ellipse cx="160" cy="148" rx="76" ry="22" fill="#8b5a2b"/>
        <ellipse cx="140" cy="142" rx="26" ry="8" fill="#c08457" opacity="0.5"/>
        <rect x="145" y="122" width="12" height="12" rx="4" fill="#facc15"/>
        <rect x="163" y="122" width="12" height="12" rx="4" fill="#facc15"/>
        <polygon points="140,124 180,124 172,96 148,96" fill="#fb7185"/>
        <circle cx="148" cy="64" r="9" fill="#f9a8d4"/><circle cx="170" cy="64" r="9" fill="#f9a8d4"/>
        <circle cx="160" cy="84" r="23" fill="#fbcfe8" stroke="#ec4899" stroke-width="3"/>
        <ellipse cx="178" cy="86" rx="11" ry="8.5" fill="#f472b6" stroke="#ec4899" stroke-width="2.5"/>
        <circle cx="175" cy="85" r="2" fill="#9d174d"/><circle cx="182" cy="86" r="2" fill="#9d174d"/>
        <circle cx="154" cy="78" r="3" fill="#1f2937"/><circle cx="164" cy="78" r="3" fill="#1f2937"/>
        <path d="M154 91 Q160 97 167 91" stroke="#be185d" stroke-width="2.5" fill="none" stroke-linecap="round"/>
        <circle cx="96" cy="126" r="6" fill="#a16236"/><circle cx="222" cy="122" r="7" fill="#a16236"/>
        <ellipse cx="214" cy="144" rx="11" ry="7" fill="#fde047"/><circle cx="222" cy="136" r="6" fill="#fde047"/>
        <polygon points="227,135 234,138 227,140" fill="#f97316"/>
      </svg>`
    },
    {
      id: 'starlightUnicorn',
      title: 'Starlight Unicorn',
      category: 'little',
      badge: 'Ages 5–8 • Flying',
      badgeClass: 'badge-unicorn',
      cardClass: 'card-unicorn',
      desc: 'Soar past clouds, grab stars & dress up your magical unicorn!',
      formatStats(storage) {
        const s = storage.getSection('starlightUnicorn') || {};
        return `🏆 Best: ${s.bestScore || 0} • ⭐ ${s.stars || 0} stars`;
      },
      svg: `<svg viewBox="0 0 320 180" class="card-svg">
        <defs><linearGradient id="skyUni" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#4c1d95"/><stop offset="60%" stop-color="#c026d3"/><stop offset="100%" stop-color="#fde68a"/></linearGradient></defs>
        <rect width="320" height="180" fill="url(#skyUni)"/>
        <circle cx="48" cy="36" r="2.5" fill="#fff"/><circle cx="272" cy="30" r="3" fill="#fef08a"/>
        <path d="M0 95 Q68 82 145 96" stroke="#fb7185" stroke-width="8" fill="none" stroke-linecap="round"/>
        <path d="M0 103 Q68 90 145 104" stroke="#facc15" stroke-width="8" fill="none" stroke-linecap="round"/>
        <path d="M0 111 Q68 98 145 112" stroke="#38bdf8" stroke-width="8" fill="none" stroke-linecap="round"/>
        <circle cx="40" cy="172" r="36" fill="rgba(255,255,255,0.68)"/><circle cx="110" cy="176" r="42" fill="rgba(255,255,255,0.68)"/><circle cx="192" cy="172" r="38" fill="rgba(255,255,255,0.68)"/><circle cx="276" cy="176" r="46" fill="rgba(255,255,255,0.68)"/>
        <path d="M156 96 Q132 54 166 58 Q180 74 176 96 Z" fill="#fff" stroke="#c084fc" stroke-width="3"/>
        <polygon points="150,86 172,86 161,60" fill="#f472b6"/><circle cx="161" cy="52" r="10" fill="#fde047"/><circle cx="164" cy="53" r="7" fill="#ffedd5"/><polygon points="155,44 161,35 167,44" fill="#facc15"/>
        <ellipse cx="164" cy="98" rx="30" ry="18" fill="#fff" stroke="#e2e8f0" stroke-width="3"/>
        <ellipse cx="192" cy="84" rx="15" ry="11" fill="#fff" stroke="#e2e8f0" stroke-width="3"/>
        <circle cx="180" cy="77" r="7" fill="#f472b6"/><polygon points="196,74 218,54 205,79" fill="#fde047" stroke="#ca8a04" stroke-width="2"/>
        <circle cx="196" cy="81" r="2.6" fill="#1e1b4b"/>
        <polygon points="256,74 261,85 273,86 264,94 266,106 256,100 246,106 248,94 239,86 251,85" fill="#fde047" stroke="#ca8a04" stroke-width="2"/>
      </svg>`
    },
    {
      id: 'blockyDash',
      title: 'Blocky Dash',
      category: 'action',
      badge: 'Ages 6–9 • Runner',
      badgeClass: 'badge-blocky',
      cardClass: 'card-blocky',
      desc: 'Double-jump lava, stomp slimes & grab supply drops for new skins!',
      formatStats(storage) {
        const s = storage.getSection('blockyDash') || {};
        return `🏆 Best: ${s.bestScore || 0} • 💎 ${s.emeralds || 0} cubes`;
      },
      svg: `<svg viewBox="0 0 320 180" class="card-svg">
        <defs><linearGradient id="skyBlock" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#bae6fd"/></linearGradient></defs>
        <rect width="320" height="180" fill="url(#skyBlock)"/>
        <rect x="256" y="20" width="36" height="36" fill="#fde047"/>
        <rect x="34" y="28" width="60" height="16" fill="#fff" opacity="0.9"/><rect x="24" y="92" width="84" height="44" fill="#4ade80"/>
        <rect y="136" width="320" height="44" fill="#78350f"/><rect y="136" width="320" height="14" fill="#22c55e"/>
        <rect x="192" y="96" width="40" height="40" fill="#b45309" stroke="#78350f" stroke-width="3"/>
        <rect x="256" y="102" width="36" height="34" fill="#4ade80" stroke="#15803d" stroke-width="3"/>
        <rect x="264" y="112" width="6" height="6" fill="#14532d"/><rect x="278" y="112" width="6" height="6" fill="#14532d"/>
        <rect x="78" y="88" width="10" height="14" fill="#1e293b"/><rect x="92" y="88" width="10" height="14" fill="#1e293b"/>
        <rect x="76" y="70" width="28" height="20" fill="#38bdf8"/><rect x="76" y="76" width="28" height="6" fill="#f97316"/>
        <rect x="72" y="42" width="36" height="30" fill="#fde68a" stroke="#1e293b" stroke-width="3"/>
        <rect x="72" y="38" width="36" height="9" fill="#f97316"/>
        <rect x="81" y="54" width="6" height="6" fill="#1e293b"/><rect x="95" y="54" width="6" height="6" fill="#1e293b"/>
        <polygon points="154,50 166,64 154,78 142,64" fill="#34d399" stroke="#065f46" stroke-width="2.5"/>
      </svg>`
    },

    // --- Music, Slice & Creative (music-casual) ---
    {
      id: 'melodyHop',
      title: 'Melody Hop',
      category: 'little',
      badge: 'Ages 4–9 • Music',
      badgeClass: 'badge-unicorn',
      cardClass: 'card-unicorn',
      desc: 'Bounce a glowing ball & tap falling piano keys to 10 real melodies!',
      formatStats(storage) {
        const s = storage.getSection('melodyHop') || {};
        return `🏆 Best: ${s.bestScore || 0} • 🎵 ${s.songsPlayed || 0} songs`;
      },
      svg: `<svg viewBox="0 0 320 180" class="card-svg">
        <defs><linearGradient id="bgMel" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#0f172a"/><stop offset="60%" stop-color="#3b0764"/><stop offset="100%" stop-color="#ec4899"/></linearGradient></defs>
        <rect width="320" height="180" fill="url(#bgMel)"/>
        <polygon points="120,20 200,20 310,180 10,180" fill="rgba(255,255,255,0.06)"/>
        <rect x="58" y="132" width="66" height="16" rx="8" fill="#38bdf8" stroke="#e0f2fe" stroke-width="2"/>
        <rect x="196" y="124" width="66" height="16" rx="8" fill="#f472b6" stroke="#fce7f3" stroke-width="2"/>
        <rect x="128" y="96" width="64" height="14" rx="7" fill="#facc15" stroke="#fef9c3" stroke-width="2"/>
        <rect x="108" y="64" width="46" height="10" rx="5" fill="#4ade80" opacity="0.85"/>
        <rect x="172" y="42" width="42" height="9" rx="4" fill="#c084fc" opacity="0.75"/>
        <circle cx="160" cy="64" r="22" fill="#f472b6" opacity="0.35"/>
        <circle cx="160" cy="64" r="15" fill="#fde047" stroke="#ffffff" stroke-width="3"/>
        <circle cx="155" cy="59" r="5" fill="#fff" opacity="0.7"/>
        <text x="56" y="54" font-size="26" fill="#fde68a">♪</text>
        <text x="246" y="68" font-size="28" fill="#bae6fd">♫</text>
      </svg>`
    },
    {
      id: 'juicySlice',
      title: 'Juicy Slice',
      category: 'arcade',
      badge: 'Ages 4–9 • Slicer',
      badgeClass: 'badge-piggy',
      cardClass: 'card-piggy',
      desc: 'Swipe to splash fruits in half! Play Kids Zen or dodge bombs!',
      formatStats(storage) {
        const s = storage.getSection('juicySlice') || {};
        return `🏆 Best: ${s.bestScore || 0} • 🍉 ${s.totalSliced || 0} sliced`;
      },
      svg: `<svg viewBox="0 0 320 180" class="card-svg">
        <defs><linearGradient id="woodBg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#451a03"/><stop offset="50%" stop-color="#78350f"/><stop offset="100%" stop-color="#451a03"/></linearGradient></defs>
        <rect width="320" height="180" fill="url(#woodBg)"/>
        <line x1="0" y1="44" x2="320" y2="44" stroke="rgba(255,255,255,0.06)" stroke-width="3"/>
        <line x1="0" y1="102" x2="320" y2="102" stroke="rgba(255,255,255,0.06)" stroke-width="3"/>
        <line x1="0" y1="152" x2="320" y2="152" stroke="rgba(255,255,255,0.06)" stroke-width="3"/>
        <path d="M126 112 A38 38 0 0 1 190 66 Z" fill="#f43f5e" stroke="#22c55e" stroke-width="7"/>
        <path d="M142 128 A38 38 0 0 0 206 82 Z" fill="#fb7185" stroke="#16a34a" stroke-width="7"/>
        <circle cx="80" cy="80" r="24" fill="#fb923c" stroke="#fed7aa" stroke-width="3"/>
        <circle cx="248" cy="112" r="20" fill="#a3e635" stroke="#ecfccb" stroke-width="3"/>
        <path d="M72 142 Q160 88 262 34" stroke="#ffffff" stroke-width="8" stroke-linecap="round" fill="none" opacity="0.9"/>
        <path d="M72 142 Q160 88 262 34" stroke="#38bdf8" stroke-width="3" stroke-linecap="round" fill="none"/>
        <circle cx="116" cy="118" r="5" fill="#fb7185"/><circle cx="212" cy="70" r="6" fill="#fde047"/>
      </svg>`
    },
    {
      id: 'castleStudio',
      title: 'Sticker Studio',
      category: 'little',
      badge: 'Ages 4–7 • Creative',
      badgeClass: 'badge-piggy',
      cardClass: 'card-piggy',
      desc: 'Color 14 crisp pages with Tap-to-Fill bucket, rainbow brushes & 24 stickers!',
      formatStats(storage) {
        const s = storage.getSection('castleStudio') || {};
        return `🎨 ${s.artworks || 0} masterpieces saved`;
      },
      svg: `<svg viewBox="0 0 320 180" class="card-svg">
        <rect width="320" height="180" fill="#fdf2f8"/>
        <path d="M36 140 Q160 22 284 140" stroke="#fb7185" stroke-width="10" fill="none"/>
        <path d="M48 140 Q160 36 272 140" stroke="#facc15" stroke-width="10" fill="none"/>
        <path d="M60 140 Q160 50 260 140" stroke="#4ade80" stroke-width="10" fill="none"/>
        <path d="M72 140 Q160 64 248 140" stroke="#38bdf8" stroke-width="10" fill="none"/>
        <rect x="116" y="96" width="88" height="60" rx="6" fill="#fff" stroke="#a855f7" stroke-width="4"/>
        <polygon points="104,96 122,64 140,96" fill="#c084fc" stroke="#7e22ce" stroke-width="3"/>
        <polygon points="180,96 198,64 216,96" fill="#c084fc" stroke="#7e22ce" stroke-width="3"/>
        <rect x="148" y="122" width="24" height="34" rx="10" fill="#f472b6"/>
        <circle cx="62" cy="54" r="14" fill="#fb7185"/><circle cx="96" cy="40" r="14" fill="#facc15"/>
        <circle cx="256" cy="50" r="14" fill="#38bdf8"/><circle cx="272" cy="82" r="14" fill="#4ade80"/>
        <text x="146" y="54" font-size="24">✨</text>
      </svg>`
    },

    // --- Physics Puzzles & Momentum (physics-pro) ---
    {
      id: 'candyRope',
      title: 'Candy Rope',
      category: 'little',
      badge: 'Ages 5–8 • 30 Levels',
      badgeClass: 'badge-blocky',
      cardClass: 'card-blocky',
      desc: 'Slice ropes across 3 worlds, bounce on jelly pads & feed the critter!',
      formatStats(storage) {
        const s = storage.getSection('candyRope') || {};
        return `⭐ ${s.totalStars || 0} / 90 stars`;
      },
      svg: `<svg viewBox="0 0 320 180" class="card-svg">
        <defs><linearGradient id="bgRope" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fde68a"/><stop offset="100%" stop-color="#fbcfe8"/></linearGradient></defs>
        <rect width="320" height="180" fill="url(#bgRope)"/>
        <circle cx="160" cy="18" r="8" fill="#475569"/>
        <line x1="160" y1="18" x2="160" y2="74" stroke="#92400e" stroke-width="6"/>
        <circle cx="160" cy="82" r="22" fill="#f43f5e" stroke="#ffffff" stroke-width="4"/>
        <path d="M144 74 Q160 88 176 74" stroke="#fff" stroke-width="6" fill="none"/>
        <path d="M142 88 Q160 100 178 88" stroke="#fde047" stroke-width="5" fill="none"/>
        <polygon points="88,76 92,84 101,85 94,91 96,100 88,95 80,100 82,91 75,85 84,84" fill="#facc15" stroke="#ca8a04" stroke-width="2"/>
        <polygon points="232,76 236,84 245,85 238,91 240,100 232,95 224,100 226,91 219,85 228,84" fill="#facc15" stroke="#ca8a04" stroke-width="2"/>
        <rect x="130" y="128" width="60" height="44" rx="22" fill="#4ade80" stroke="#15803d" stroke-width="3"/>
        <circle cx="148" cy="140" r="6" fill="#fff"/><circle cx="172" cy="140" r="6" fill="#fff"/>
        <circle cx="149" cy="140" r="3" fill="#0f172a"/><circle cx="171" cy="140" r="3" fill="#0f172a"/>
        <path d="M146 154 Q160 166 174 154 Z" fill="#991b1b"/>
      </svg>`
    },
    {
      id: 'swoopHills',
      title: 'Swoop Hills',
      category: 'arcade',
      badge: 'Ages 5–9 • Glider',
      badgeClass: 'badge-blocky',
      cardClass: 'card-blocky',
      desc: 'Hold to dive down hills & let go to soar sky-high into Fever mode!',
      formatStats(storage) {
        const s = storage.getSection('swoopHills') || {};
        return `🏆 Best: ${s.bestScore || 0} • 🏝️ ${s.maxIslands || 0} islands`;
      },
      svg: `<svg viewBox="0 0 320 180" class="card-svg">
        <defs><linearGradient id="skyHill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#38bdf8"/><stop offset="65%" stop-color="#fde68a"/><stop offset="100%" stop-color="#fb923c"/></linearGradient></defs>
        <rect width="320" height="180" fill="url(#skyHill)"/>
        <circle cx="256" cy="50" r="24" fill="#fef08a"/>
        <path d="M0 130 Q75 82 145 142 Q225 184 320 100 L320 180 L0 180 Z" fill="#4ade80"/>
        <path d="M0 144 Q75 96 145 156 Q225 194 320 118 L320 180 L0 180 Z" fill="#22c55e"/>
        <path d="M0 158 Q75 112 145 170 Q225 200 320 138 L320 180 L0 180 Z" fill="#facc15" opacity="0.55"/>
        <path d="M60 112 Q120 42 180 62" stroke="#f472b6" stroke-width="6" fill="none" stroke-linecap="round"/>
        <path d="M60 118 Q120 48 180 68" stroke="#fde047" stroke-width="5" fill="none" stroke-linecap="round"/>
        <ellipse cx="186" cy="64" rx="22" ry="15" fill="#0ea5e9" stroke="#ffffff" stroke-width="2.5"/>
        <ellipse cx="184" cy="68" rx="12" ry="8" fill="#bae6fd"/>
        <polygon points="205,60 218,64 205,68" fill="#f97316"/>
        <circle cx="196" cy="59" r="3" fill="#0f172a"/>
        <circle cx="242" cy="84" r="9" fill="#fde047" stroke="#ca8a04" stroke-width="2"/>
      </svg>`
    },
    {
      id: 'wobbleWheels',
      title: 'Wobble Wheels',
      category: 'action',
      badge: 'Ages 5–9 • 24 Levels',
      badgeClass: 'badge-piggy',
      cardClass: 'card-piggy',
      desc: 'Drive 3 worlds of wild ramps & gaps in a squishy bouncy car!',
      formatStats(storage) {
        const s = storage.getSection('wobbleWheels') || {};
        const done = Array.isArray(s.completedLevels) ? s.completedLevels.length : 0;
        return `🏁 ${done} / 24 levels cleared`;
      },
      svg: `<svg viewBox="0 0 320 180" class="card-svg">
        <defs><linearGradient id="skyWob" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#0ea5e9"/><stop offset="100%" stop-color="#e0f2fe"/></linearGradient></defs>
        <rect width="320" height="180" fill="url(#skyWob)"/>
        <path d="M0 142 Q90 120 160 132 T320 116 L320 180 L0 180 Z" fill="#f59e0b"/>
        <path d="M0 142 Q90 120 160 132 T320 116" stroke="#78350f" stroke-width="5" fill="none"/>
        <!-- Squishy bouncy car -->
        <rect x="96" y="76" width="96" height="36" rx="18" fill="#fb7185" stroke="#be123c" stroke-width="4"/>
        <path d="M116 78 Q144 48 172 78 Z" fill="#fda4af" stroke="#be123c" stroke-width="3.5"/>
        <rect x="132" y="60" width="24" height="16" rx="6" fill="#bae6fd"/>
        <circle cx="118" cy="116" r="17" fill="#334155" stroke="#facc15" stroke-width="5"/>
        <circle cx="170" cy="112" r="17" fill="#334155" stroke="#facc15" stroke-width="5"/>
        <circle cx="118" cy="116" r="5" fill="#fff"/><circle cx="170" cy="112" r="5" fill="#fff"/>
        <line x1="274" y1="60" x2="274" y2="122" stroke="#1e293b" stroke-width="5"/>
        <rect x="274" y="62" width="26" height="18" fill="#22c55e" stroke="#fff" stroke-width="2"/>
      </svg>`
    },

    // --- Offline .io & Classic Arcade (arcade-io) ---
    {
      id: 'snakeArena',
      title: 'Snake Arena',
      category: 'arcade',
      badge: 'Ages 6–9 • Offline .io',
      badgeClass: 'badge-unicorn',
      cardClass: 'card-unicorn',
      desc: 'Grow big in a glowing neon arena against 10 silly AI bots!',
      formatStats(storage) {
        const s = storage.getSection('snakeArena') || {};
        return `🏆 Longest: ${s.bestLength || 0} • 🪙 ${s.coins || 0}`;
      },
      svg: `<svg viewBox="0 0 320 180" class="card-svg">
        <rect width="320" height="180" fill="#0f172a"/>
        <g stroke="rgba(148,163,184,0.16)" stroke-width="1">
          <line x1="40" y1="0" x2="40" y2="180"/><line x1="80" y1="0" x2="80" y2="180"/>
          <line x1="120" y1="0" x2="120" y2="180"/><line x1="160" y1="0" x2="160" y2="180"/>
          <line x1="200" y1="0" x2="200" y2="180"/><line x1="240" y1="0" x2="240" y2="180"/>
          <line x1="280" y1="0" x2="280" y2="180"/>
          <line x1="0" y1="45" x2="320" y2="45"/><line x1="0" y1="90" x2="320" y2="90"/><line x1="0" y1="135" x2="320" y2="135"/>
        </g>
        <path d="M52 132 C98 150 112 72 162 84 C202 94 196 130 226 108" stroke="#22d3ee" stroke-width="24" fill="none" stroke-linecap="round"/>
        <path d="M52 132 C98 150 112 72 162 84 C202 94 196 130 226 108" stroke="#a5f3fc" stroke-width="8" fill="none" stroke-linecap="round" opacity="0.65"/>
        <circle cx="226" cy="108" r="15" fill="#22d3ee"/>
        <circle cx="232" cy="102" r="4.5" fill="#fff"/><circle cx="234" cy="113" r="4.5" fill="#fff"/>
        <circle cx="233" cy="102" r="2" fill="#0f172a"/><circle cx="235" cy="113" r="2" fill="#0f172a"/>
        <circle cx="110" cy="40" r="8" fill="#facc15"/><circle cx="268" cy="54" r="10" fill="#f472b6"/>
        <circle cx="72" cy="76" r="7" fill="#4ade80"/><circle cx="280" cy="140" r="7" fill="#c084fc"/>
      </svg>`
    },
    {
      id: 'rocketHop',
      title: 'Rocket Hop',
      category: 'arcade',
      badge: 'Ages 5–9 • Jumper',
      badgeClass: 'badge-blocky',
      cardClass: 'card-blocky',
      desc: 'Bounce up clouds, blast off on jetpacks & stomp goofy UFOs!',
      formatStats(storage) {
        const s = storage.getSection('rocketHop') || {};
        return `🚀 Best: ${s.bestHeight || 0}m • ⭐ ${s.stars || 0}`;
      },
      svg: `<svg viewBox="0 0 320 180" class="card-svg">
        <defs><linearGradient id="skyRock" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#1e1b4b"/><stop offset="55%" stop-color="#2563eb"/><stop offset="100%" stop-color="#7dd3fc"/></linearGradient></defs>
        <rect width="320" height="180" fill="url(#skyRock)"/>
        <circle cx="52" cy="30" r="2" fill="#fff"/><circle cx="256" cy="24" r="3" fill="#fef08a"/><circle cx="210" cy="46" r="2" fill="#fff"/>
        <rect x="64" y="138" width="66" height="14" rx="7" fill="#4ade80" stroke="#fff" stroke-width="2"/>
        <rect x="196" y="114" width="68" height="14" rx="7" fill="#38bdf8" stroke="#fff" stroke-width="2"/>
        <rect x="122" y="88" width="64" height="14" rx="7" fill="#facc15" stroke="#fff" stroke-width="2"/>
        <polygon points="150,74 156,96 164,74" fill="#f97316"/>
        <rect x="138" y="44" width="38" height="32" rx="14" fill="#ffffff" stroke="#0284c7" stroke-width="3"/>
        <rect x="145" y="51" width="24" height="15" rx="6" fill="#0ea5e9"/>
        <circle cx="152" cy="58" r="2.5" fill="#fff"/><circle cx="162" cy="58" r="2.5" fill="#fff"/>
        <ellipse cx="264" cy="64" rx="22" ry="9" fill="#c084fc" stroke="#fff" stroke-width="2"/>
        <path d="M250 62 A14 14 0 0 1 278 62 Z" fill="#67e8f9"/>
      </svg>`
    },
    {
      id: 'flappyFizz',
      title: 'Flappy Fizz',
      category: 'arcade',
      badge: 'Ages 5–9 • Flapper',
      badgeClass: 'badge-piggy',
      cardClass: 'card-piggy',
      desc: 'Tap to flutter through shiny pipes! Easy & Classic modes + medals.',
      formatStats(storage) {
        const s = storage.getSection('flappyFizz') || {};
        return `🏆 Best: ${s.bestScore || 0} • 🏅 ${s.medals || 0} medals`;
      },
      svg: `<svg viewBox="0 0 320 180" class="card-svg">
        <defs><linearGradient id="skyFlap" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#bae6fd"/></linearGradient></defs>
        <rect width="320" height="180" fill="url(#skyFlap)"/>
        <rect x="202" y="0" width="44" height="58" fill="#22c55e" stroke="#14532d" stroke-width="3"/>
        <rect x="196" y="48" width="56" height="14" rx="4" fill="#4ade80" stroke="#14532d" stroke-width="3"/>
        <rect x="202" y="122" width="44" height="58" fill="#22c55e" stroke="#14532d" stroke-width="3"/>
        <rect x="196" y="118" width="56" height="14" rx="4" fill="#4ade80" stroke="#14532d" stroke-width="3"/>
        <rect y="156" width="320" height="24" fill="#16a34a"/>
        <ellipse cx="118" cy="90" rx="22" ry="17" fill="#facc15" stroke="#ca8a04" stroke-width="3"/>
        <ellipse cx="110" cy="93" rx="10" ry="7" fill="#fef08a"/>
        <circle cx="128" cy="84" r="6" fill="#fff"/><circle cx="130" cy="84" r="3" fill="#0f172a"/>
        <polygon points="136,88 150,92 136,97" fill="#f97316"/>
      </svg>`
    },

    // --- Action, Platformer-Builder & Learning (action-build) ---
    {
      id: 'starBlaster',
      title: 'Star Blaster',
      category: 'action',
      badge: 'Ages 6–9 • Laser Action',
      badgeClass: 'badge-unicorn',
      cardClass: 'card-unicorn',
      desc: 'Blast goofy saucers & boss ships with auto-lasers & a Mega Beam!',
      formatStats(storage) {
        const s = storage.getSection('starBlaster') || {};
        return `🏆 Best: ${s.bestScore || 0} • 🛸 Wave ${s.maxWave || 1}`;
      },
      svg: `<svg viewBox="0 0 320 180" class="card-svg">
        <defs><linearGradient id="skySpa" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#090d24"/><stop offset="100%" stop-color="#312e81"/></linearGradient></defs>
        <rect width="320" height="180" fill="url(#skySpa)"/>
        <circle cx="42" cy="30" r="2" fill="#fff"/><circle cx="268" cy="28" r="2.5" fill="#fde047"/><circle cx="110" cy="54" r="1.5" fill="#fff"/>
        <ellipse cx="96" cy="54" rx="24" ry="10" fill="#a855f7" stroke="#fff" stroke-width="2"/>
        <path d="M80 52 A16 14 0 0 1 112 52 Z" fill="#67e8f9"/>
        <ellipse cx="226" cy="48" rx="28" ry="12" fill="#fb7185" stroke="#fff" stroke-width="2"/>
        <path d="M208 46 A18 14 0 0 1 244 46 Z" fill="#fde047"/>
        <line x1="160" y1="120" x2="160" y2="18" stroke="#22d3ee" stroke-width="8" stroke-linecap="round"/>
        <line x1="160" y1="120" x2="160" y2="18" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/>
        <polygon points="160,114 186,158 160,148 134,158" fill="#38bdf8" stroke="#ffffff" stroke-width="3"/>
        <polygon points="154,152 160,174 166,152" fill="#facc15"/>
      </svg>`
    },
    {
      id: 'superHopper',
      title: 'Super Hopper',
      category: 'action',
      badge: 'Ages 6–9 • 18 Levels + Build',
      badgeClass: 'badge-blocky',
      cardClass: 'card-blocky',
      desc: 'Jump 3 big worlds OR build & save 5 custom levels in the editor!',
      formatStats(storage) {
        const s = storage.getSection('superHopper') || {};
        const done = Array.isArray(s.completedLevels) ? s.completedLevels.length : 0;
        const custom = Array.isArray(s.customLevels) ? s.customLevels.length : 0;
        return `🏁 ${done}/18 levels • 🛠️ ${custom} built`;
      },
      svg: `<svg viewBox="0 0 320 180" class="card-svg">
        <defs><linearGradient id="skySup" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#e0f2fe"/></linearGradient></defs>
        <rect width="320" height="180" fill="url(#skySup)"/>
        <rect y="140" width="320" height="40" fill="#78350f"/><rect y="140" width="320" height="12" fill="#22c55e"/>
        <rect x="84" y="80" width="32" height="32" fill="#d97706" stroke="#78350f" stroke-width="3"/>
        <rect x="116" y="80" width="32" height="32" fill="#facc15" stroke="#92400e" stroke-width="3"/>
        <text x="125" y="104" font-size="22" font-weight="900" fill="#78350f">?</text>
        <rect x="148" y="80" width="32" height="32" fill="#d97706" stroke="#78350f" stroke-width="3"/>
        <circle cx="132" cy="54" r="10" fill="#fde047" stroke="#ca8a04" stroke-width="2.5"/>
        <rect x="50" y="114" width="22" height="26" rx="6" fill="#ef4444"/>
        <circle cx="61" cy="106" r="11" fill="#ffedd5" stroke="#0f172a" stroke-width="2"/>
        <path d="M50 104 A12 10 0 0 1 72 104 Z" fill="#ef4444"/>
        <rect x="250" y="54" width="6" height="86" fill="#1e293b"/>
        <polygon points="256,56 292,68 256,82" fill="#22c55e" stroke="#fff" stroke-width="2"/>
      </svg>`
    },
    {
      id: 'brainBoost',
      title: 'Brain Boost',
      category: 'little',
      badge: 'Ages 5–8 • Learn & Play',
      badgeClass: 'badge-unicorn',
      cardClass: 'card-unicorn',
      desc: 'Math Rockets, Word Pop & Memory Match with fireworks & stars!',
      formatStats(storage) {
        const s = storage.getSection('brainBoost') || {};
        return `⭐ ${s.stars || 0} stars • 🔥 Best streak: ${s.streak || 0}`;
      },
      svg: `<svg viewBox="0 0 320 180" class="card-svg">
        <defs><linearGradient id="skyBrn" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#4f46e5"/><stop offset="100%" stop-color="#9333ea"/></linearGradient></defs>
        <rect width="320" height="180" fill="url(#skyBrn)"/>
        <rect x="34" y="34" width="76" height="106" rx="16" fill="#38bdf8" stroke="#fff" stroke-width="3"/>
        <text x="72" y="96" text-anchor="middle" font-size="30" font-weight="900" fill="#fff">2+3</text>
        <rect x="122" y="24" width="76" height="106" rx="16" fill="#facc15" stroke="#fff" stroke-width="3"/>
        <text x="160" y="88" text-anchor="middle" font-size="34" font-weight="900" fill="#1e1b4b">ABC</text>
        <rect x="210" y="34" width="76" height="106" rx="16" fill="#4ade80" stroke="#fff" stroke-width="3"/>
        <text x="248" y="94" text-anchor="middle" font-size="38">🚀</text>
      </svg>`
    },

    // --- Puzzle, Merge, Sort & Party Additions ---
    {
      id: 'fruitMerge',
      title: 'Fruit Drop Merge',
      category: 'little',
      badge: 'Ages 4–9 • Merge',
      badgeClass: 'badge-piggy',
      cardClass: 'card-piggy',
      desc: 'Drop smiling fruits & merge them all the way up to a giant Watermelon!',
      formatStats(storage) {
        const s = storage.getSection('fruitMerge') || {};
        return `🏆 Best: ${s.bestScore || 0} • ✨ ${s.merges || 0} merges`;
      },
      svg: `<svg viewBox="0 0 320 180" class="card-svg"><defs><linearGradient id="bgFruit" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#7dd3fc"/><stop offset="65%" stop-color="#fef3c7"/><stop offset="100%" stop-color="#fde68a"/></linearGradient></defs><rect width="320" height="180" fill="url(#bgFruit)"/><rect x="74" y="26" width="172" height="140" rx="14" fill="#fffbeb" stroke="#b45309" stroke-width="7"/><line x1="82" y1="54" x2="238" y2="54" stroke="#f97316" stroke-width="2.5" stroke-dasharray="6 6" opacity="0.55"/><line x1="160" y1="36" x2="160" y2="92" stroke="#92400e" stroke-width="2" stroke-dasharray="5 5" opacity="0.4"/><circle cx="160" cy="32" r="15" fill="#f43f5e" stroke="#9f1239" stroke-width="2.5"/><circle cx="156" cy="30" r="2.2" fill="#1e1b4b"/><circle cx="164" cy="30" r="2.2" fill="#1e1b4b"/><path d="M156 36 Q160 40 164 36" stroke="#1e1b4b" stroke-width="2" fill="none" stroke-linecap="round"/><circle cx="124" cy="126" r="34" fill="#16a34a" stroke="#14532d" stroke-width="3"/><path d="M106 98 Q116 126 106 154" stroke="#052e16" stroke-width="5" fill="none" opacity="0.45"/><path d="M124 92 Q132 126 124 160" stroke="#052e16" stroke-width="5" fill="none" opacity="0.45"/><path d="M142 98 Q150 126 142 154" stroke="#052e16" stroke-width="5" fill="none" opacity="0.45"/><circle cx="114" cy="122" r="4" fill="#1e1b4b"/><circle cx="134" cy="122" r="4" fill="#1e1b4b"/><path d="M114 134 Q124 144 134 134" stroke="#1e1b4b" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="196" cy="134" r="26" fill="#facc15" stroke="#a16207" stroke-width="3"/><polygon points="186,109 196,90 206,109" fill="#16a34a"/><circle cx="188" cy="132" r="3.2" fill="#1e1b4b"/><circle cx="204" cy="132" r="3.2" fill="#1e1b4b"/><path d="M189 140 Q196 147 203 140" stroke="#1e1b4b" stroke-width="2.5" fill="none" stroke-linecap="round"/><circle cx="176" cy="94" r="20" fill="#f97316" stroke="#c2410c" stroke-width="2.5"/><circle cx="170" cy="92" r="2.5" fill="#1e1b4b"/><circle cx="182" cy="92" r="2.5" fill="#1e1b4b"/><path d="M171 99 Q176 104 181 99" stroke="#1e1b4b" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`
    },
    {
      id: 'waterSort',
      title: 'Potion Sort',
      category: 'little',
      badge: 'Ages 5–9 • 30 Levels',
      badgeClass: 'badge-unicorn',
      cardClass: 'card-unicorn',
      desc: 'Pour shimmering magic potions across 30 guaranteed-solvable levels!',
      formatStats(storage) {
        const s = storage.getSection('waterSort') || {};
        const done = Array.isArray(s.completedLevels) ? s.completedLevels.length : 0;
        return `🧪 ${done} / 30 levels cleared`;
      },
      svg: `<svg viewBox="0 0 320 180" class="card-svg"><defs><linearGradient id="bgPot" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#1e1b4b"/><stop offset="60%" stop-color="#4c1d95"/><stop offset="100%" stop-color="#1e293b"/></linearGradient></defs><rect width="320" height="180" fill="url(#bgPot)"/><circle cx="46" cy="36" r="3" fill="#fde047"/><circle cx="274" cy="28" r="2.5" fill="#fde047"/><circle cx="242" cy="58" r="2" fill="#bae6fd"/><rect x="36" y="146" width="248" height="12" rx="6" fill="#92400e" stroke="#451a03" stroke-width="2"/><rect x="64" y="58" width="42" height="86" rx="20" fill="rgba(255,255,255,0.14)" stroke="#e2e8f0" stroke-width="3"/><rect x="68" y="114" width="34" height="26" rx="10" fill="#38bdf8"/><rect x="68" y="92" width="34" height="24" fill="#f43f5e"/><rect x="68" y="72" width="34" height="22" fill="#facc15"/><rect x="70" y="52" width="30" height="8" rx="4" fill="#f1f5f9"/><rect x="139" y="58" width="42" height="86" rx="20" fill="rgba(255,255,255,0.14)" stroke="#fde047" stroke-width="3.5"/><rect x="143" y="114" width="34" height="26" rx="10" fill="#a855f7"/><rect x="143" y="92" width="34" height="24" fill="#a855f7"/><rect x="143" y="72" width="34" height="22" fill="#a855f7"/><rect x="145" y="52" width="30" height="8" rx="4" fill="#f1f5f9"/><rect x="147" y="40" width="26" height="14" rx="4" fill="#d97706" stroke="#78350f" stroke-width="2"/><rect x="214" y="58" width="42" height="86" rx="20" fill="rgba(255,255,255,0.14)" stroke="#e2e8f0" stroke-width="3"/><rect x="218" y="114" width="34" height="26" rx="10" fill="#4ade80"/><rect x="218" y="92" width="34" height="24" fill="#38bdf8"/><rect x="220" y="52" width="30" height="8" rx="4" fill="#f1f5f9"/><text x="152" y="32" font-size="18">✨</text></svg>`
    },
    {
      id: 'blockStack',
      title: 'Block Stack',
      category: 'arcade',
      badge: 'Ages 6–9 • Classic',
      badgeClass: 'badge-blocky',
      cardClass: 'card-blocky',
      desc: 'Stack neon candy blocks, hold pieces & clear big combos in Chill or Classic!',
      formatStats(storage) {
        const s = storage.getSection('blockStack') || {};
        return `🏆 Best: ${s.bestScore || 0} • 📏 ${s.bestLines || 0} lines`;
      },
      svg: `<svg viewBox="0 0 320 180" class="card-svg"><defs><linearGradient id="bgBlk" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#090d24"/><stop offset="55%" stop-color="#1e1b4b"/><stop offset="100%" stop-color="#3b0764"/></linearGradient></defs><rect width="320" height="180" fill="url(#bgBlk)"/><rect x="94" y="12" width="132" height="156" rx="10" fill="rgba(15,23,42,0.88)" stroke="#38bdf8" stroke-width="3.5"/><g stroke="rgba(255,255,255,0.35)" stroke-width="1.5"><rect x="102" y="138" width="24" height="24" rx="5" fill="#22d3ee"/><rect x="128" y="138" width="24" height="24" rx="5" fill="#22d3ee"/><rect x="154" y="138" width="24" height="24" rx="5" fill="#fb7185"/><rect x="180" y="138" width="24" height="24" rx="5" fill="#fb7185"/><rect x="102" y="112" width="24" height="24" rx="5" fill="#facc15"/><rect x="128" y="112" width="24" height="24" rx="5" fill="#facc15"/><rect x="180" y="112" width="24" height="24" rx="5" fill="#4ade80"/><rect x="154" y="86" width="24" height="24" rx="5" fill="#fb923c"/><rect x="180" y="86" width="24" height="24" rx="5" fill="#4ade80"/><rect x="128" y="42" width="24" height="24" rx="5" fill="#c084fc"/><rect x="102" y="68" width="24" height="24" rx="5" fill="#c084fc"/><rect x="128" y="68" width="24" height="24" rx="5" fill="#c084fc"/><rect x="154" y="68" width="24" height="24" rx="5" fill="#c084fc"/></g><rect x="240" y="26" width="54" height="54" rx="10" fill="rgba(15,23,42,0.75)" stroke="#c084fc" stroke-width="2.5"/><text x="267" y="42" text-anchor="middle" font-size="10" font-weight="900" fill="#e9d5ff">NEXT</text><rect x="251" y="48" width="14" height="14" rx="3" fill="#facc15"/><rect x="267" y="48" width="14" height="14" rx="3" fill="#facc15"/><rect x="251" y="63" width="14" height="14" rx="3" fill="#facc15"/><rect x="267" y="63" width="14" height="14" rx="3" fill="#facc15"/></svg>`
    },
    {
      id: 'neonHockey',
      title: 'Neon Air Hockey',
      category: 'arcade',
      badge: 'Ages 5–9 • 1P & 2P',
      badgeClass: 'badge-unicorn',
      cardClass: 'card-unicorn',
      desc: 'Glowing cyber air hockey with Dash Hits! Battle 3 AI tiers or 2P same-screen.',
      formatStats(storage) {
        const s = storage.getSection('neonHockey') || {};
        return `🏆 ${s.wins || 0} wins • 🔥 ${s.bestStreak || 0} streak`;
      },
      svg: `<svg viewBox="0 0 320 180" class="card-svg"><defs><linearGradient id="nhBg" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#082f49"/><stop offset="50%" stop-color="#0b1120"/><stop offset="100%" stop-color="#4c0519"/></linearGradient></defs><rect width="320" height="180" fill="url(#nhBg)"/><rect x="18" y="18" width="284" height="144" rx="26" fill="none" stroke="#22d3ee" stroke-width="5"/><line x1="160" y1="18" x2="160" y2="162" stroke="rgba(255,255,255,0.35)" stroke-width="3" stroke-dasharray="8 6"/><circle cx="160" cy="90" r="30" fill="none" stroke="#facc15" stroke-width="3.5"/><path d="M18 62 A28 28 0 0 1 18 118" fill="rgba(34,211,238,0.28)" stroke="#67e8f9" stroke-width="3"/><path d="M302 62 A28 28 0 0 0 302 118" fill="rgba(251,113,133,0.28)" stroke="#fda4af" stroke-width="3"/><line x1="104" y1="108" x2="168" y2="78" stroke="rgba(250,204,21,0.45)" stroke-width="14" stroke-linecap="round"/><circle cx="174" cy="75" r="11" fill="#fef08a" stroke="#f59e0b" stroke-width="3"/><circle cx="86" cy="104" r="21" fill="#06b6d4" stroke="#cffafe" stroke-width="3.5"/><circle cx="86" cy="104" r="10" fill="#0e7490"/><circle cx="238" cy="84" r="21" fill="#f43f5e" stroke="#fecdd3" stroke-width="3.5"/><circle cx="238" cy="84" r="10" fill="#9f1239"/></svg>`
    },
    {
      id: 'miniRally',
      title: 'Mini Rally',
      category: 'action',
      badge: 'Ages 6–9 • 6 Tracks',
      badgeClass: 'badge-blocky',
      cardClass: 'card-blocky',
      desc: 'Drift 6 colorful spline tracks, hit boost pads & fire Nitro past 3 AI rivals!',
      formatStats(storage) {
        const s = storage.getSection('miniRally') || {};
        return `🏆 ${s.wins || 0} wins • 🏁 ${s.races || 0} races`;
      },
      svg: `<svg viewBox="0 0 320 180" class="card-svg"><rect width="320" height="180" fill="#4ade80"/><ellipse cx="160" cy="92" rx="126" ry="64" fill="none" stroke="#ef4444" stroke-width="38"/><ellipse cx="160" cy="92" rx="126" ry="64" fill="none" stroke="#ffffff" stroke-width="38" stroke-dasharray="18 18"/><ellipse cx="160" cy="92" rx="126" ry="64" fill="none" stroke="#334155" stroke-width="30"/><ellipse cx="160" cy="92" rx="126" ry="64" fill="none" stroke="#fef08a" stroke-width="2.5" stroke-dasharray="12 12"/><g transform="translate(128,154) rotate(-8)"><polygon points="-18,-6 -34,-2 -18,5" fill="#38bdf8"/><rect x="-16" y="-10" width="34" height="20" rx="7" fill="#22d3ee" stroke="#0f172a" stroke-width="2.5"/><rect x="-14" y="-3" width="30" height="6" fill="#cffafe"/><circle cx="-2" cy="0" r="5" fill="#fde047"/></g><g transform="translate(228,136) rotate(-26)"><rect x="-15" y="-9" width="32" height="18" rx="6" fill="#f43f5e" stroke="#0f172a" stroke-width="2.5"/><rect x="-13" y="-2.5" width="28" height="5" fill="#fecdd3"/><circle cx="-2" cy="0" r="4.5" fill="#fff"/></g><circle cx="160" cy="92" r="16" fill="#22c55e"/><circle cx="124" cy="82" r="12" fill="#15803d"/><circle cx="196" cy="98" r="14" fill="#16a34a"/></svg>`
    },
    {
      id: 'critterBop',
      title: 'Critter Bop',
      category: 'little',
      badge: 'Ages 3–7 • 3×3 Bop',
      badgeClass: 'badge-piggy',
      cardClass: 'card-piggy',
      desc: 'Bop silly gophers & golden bunnies in 45s rounds — dodge the sleepy bees!',
      formatStats(storage) {
        const s = storage.getSection('critterBop') || {};
        return `🏆 Best: ${s.bestScore || 0} • 🔨 ${s.totalBops || 0} bops`;
      },
      svg: `<svg viewBox="0 0 320 180" class="card-svg"><defs><linearGradient id="cbSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#bae6fd"/></linearGradient></defs><rect width="320" height="180" fill="url(#cbSky)"/><circle cx="274" cy="34" r="20" fill="#fde047"/><rect y="76" width="320" height="104" fill="#22c55e"/><path d="M0 80 Q90 54 180 78 T320 72 L320 112 L0 112 Z" fill="#4ade80"/><ellipse cx="96" cy="142" rx="44" ry="16" fill="#451a03"/><ellipse cx="224" cy="142" rx="44" ry="16" fill="#451a03"/><circle cx="78" cy="96" r="9" fill="#92400e"/><circle cx="114" cy="96" r="9" fill="#92400e"/><path d="M70 142 L72 104 A24 24 0 0 1 120 104 L122 142 Z" fill="#b45309" stroke="#451a03" stroke-width="3"/><ellipse cx="96" cy="118" rx="14" ry="10" fill="#fef3c7"/><circle cx="87" cy="104" r="4" fill="#1e1b4b"/><circle cx="105" cy="104" r="4" fill="#1e1b4b"/><ellipse cx="96" cy="113" rx="5" ry="3.5" fill="#ec4899"/><rect x="91" y="120" width="5" height="6" fill="#fff"/><rect x="96" y="120" width="5" height="6" fill="#fff"/><ellipse cx="212" cy="78" rx="8" ry="22" fill="#fde047" stroke="#a16207" stroke-width="2.5" transform="rotate(-12 212 78)"/><ellipse cx="236" cy="78" rx="8" ry="22" fill="#fde047" stroke="#a16207" stroke-width="2.5" transform="rotate(12 236 78)"/><path d="M199 142 L201 106 A23 23 0 0 1 247 106 L249 142 Z" fill="#facc15" stroke="#854d0e" stroke-width="3"/><circle cx="215" cy="106" r="4" fill="#1e1b4b"/><circle cx="233" cy="106" r="4" fill="#1e1b4b"/><ellipse cx="224" cy="115" rx="4.5" ry="3" fill="#fb7185"/><text x="148" y="62" font-size="22">✨</text></svg>`
    }
  ];
})();
