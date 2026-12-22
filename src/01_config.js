// ============================================================================
// 01_config.js  -  Global configuration, preset layouts, language strings
// ----------------------------------------------------------------------------
// Bloxd.io World Code : Real 3D Casino (5 games + Cashier)
// NOTE: No emoji anywhere (UI / chat / comments). Plain symbols only.
// ============================================================================

var CONFIG = {
  // ---- Currency -----------------------------------------------------------
  START_COINS: 1000,              // first join
  START_CHIPS: 0,
  DB_KEY_COINS: "casino_coins",
  DB_KEY_CHIPS: "casino_chips",
  DB_KEY_LANG: "casino_lang",
  DB_FLUSH_MS: 1000,              // dirty player data is written at most once per second

  // ---- Betting ------------------------------------------------------------
  BET_STEPS: [10, 50, 100, 500],  // every table has these 4 bet buttons
  DEFAULT_BET_INDEX: 0,
  ROULETTE_MAX_TOTAL_BET: 5000,   // per player per spin

  // ---- Interaction --------------------------------------------------------
  CLICK_COOLDOWN_MS: 280,         // 250-300ms anti double-fire / long-press
  RAY_MAX_DIST: 7,                // fallback ray-pick distance (blocks)
  EYE_HEIGHT: 1.6,                // used only when facing info has no camPos
  IDLE_TIMEOUT_MS: 90000,         // card tables auto-resolve after 90s idle

  // ---- Meshes -------------------------------------------------------------
  BODY_AS_BLOCKS: true,           // big static parts (cabinet, base, table) become real blocks
  BODY_MIN_SIZE: 0.5,
  BODY_CELL_FILL: 0.4,            // a block is placed where the part covers this much of the cell on each axis             // parts at least this thick in every direction
  BODY_BLOCKS: [                  // [block name, color]: nearest color is used
    ["Black Wool", "#202020"], ["Gray Wool", "#707070"], ["Light Gray Wool", "#b0b0b0"], ["White Wool", "#f0f0f0"],
    ["Red Wool", "#b02020"], ["Orange Wool", "#e07020"], ["Yellow Wool", "#e8c020"], ["Lime Wool", "#70c020"],
    ["Green Wool", "#307020"], ["Cyan Wool", "#20a0b0"], ["Blue Wool", "#2040b0"], ["Purple Wool", "#7030b0"],
    ["Brown Wool", "#6a4020"], ["Pink Wool", "#e080a0"]
  ],
  FURNITURE: true,                // real blocks around tables: stools, carpet, pillars (no meshes)
  FURN: { STOOL: "Red Concrete", CARPET: "Red Carpet", PILLAR: "Block of Gold", LAMP: "Dim Lamp On", BASE: "Black Concrete" },
  COLLISION: true,                // fill machine bodies with invisible solid blocks (meshes have no hitbox)
  COLLISION_BLOCKS: ["Barrier", "Invisible Solid", "Invisible Block"],   // first one that works is used
  COLLISION_EDGE: 0.08,           // a cell counts if the body covers more than this of it
  COLLISION_FRONT: 0.0,           // no blocks in front of this line (local z): buttons stay clickable
  COLLISION_ABOVE: 2,             // extra invisible blocks above the top: players can not stand on machines
  PROMPT_JP: true,                // text shown when looking at / pressing E on a button: Japanese (false = English)
  MESH_HARD_LIMIT: 395,           // room limit is 400 physics-less meshes
  MESH_HIDE_DIST: 128,             // hideDist for every mesh
  // Any number of tables can be placed: only what somebody looks at needs meshes. The room
  // limit (400, set by the game) is given out in this order: tables in use or right next to a
  // player, tables in somebody's view (nearest first), then tables behind the players.
  // What does not fit sleeps (meshes deleted, hitbox blocks stay) and is built again when
  // a player looks at it. Farther than CULL_DIST + CULL_HYST from everybody: always asleep.
  // Sound effects (api.playSound names: change them in game with /casino_sound set <kind> <name>)
  SFX: true,                      // /casino_sound on | off
  SFX_VOLUME: 1,                  // 0-2, /casino_sound vol <n>
  SFX_DIST: 18,                   // blocks: players this near a machine hear its sounds (quieter with distance)
  CULL: true,                     // /casino_cull on | off | <distance>
  CULL_DIST: 64,                  // blocks: wake up inside this
  CULL_HYST: 8,                   // extra blocks before it sleeps again (no flicker at the border)
  CULL_CHECK_MS: 250,             // how often views and distances are checked
  CULL_VIEW_DEG: 60,              // half angle of the view that counts as "looking at it"
  CULL_NEAR: 7,                   // blocks: a table this near always keeps its meshes
  CULL_WAKE_PER_CHECK: 3,         // machines built per check (spreads the load)
  // Bloxd lights meshes only from above: sides turn black. Every mesh without
  // its own emissive glows with (its color * MESH_SELF_LIGHT) so all faces keep their color.
  MESH_SELF_LIGHT: 0.55,
  // Multiplies width/height/depth sent to attemptCreateMeshEntity.
  // Use /casino_test: if the white test cube is bigger than one block, set 0.5.
  MESH_SIZE_SCALE: 1,
  // "center": api.setPosition puts the box center at (x,y,z)
  // "bottom": api.setPosition puts the box bottom-center at (x,y,z)
  MESH_ANCHOR: "bottom",          // confirmed in game: setPosition = bottom center
  // Color format passed to diffuseColor / emissiveColor
  // "hex" = "#rrggbb"  /  "rgb01" = [r,g,b] 0..1  /  "rgb255" = [r,g,b] 0..255
  COLOR_FORMAT: "rgb255",       // confirmed in-game: hex = invisible, rgb01 = black
  FOUR_COLOR_DECK: true,          // S black, H red, D blue, C green (easier to read)

  // ---- Placement ----------------------------------------------------------
  PLACE_DISTANCE: 3.2,            // blocks in front of the player
  // Empty list = everyone may use /place /remove. Otherwise only these names.
  ADMIN_NAMES: [],

  // ---- Announce -----------------------------------------------------------
  BIG_WIN_BROADCAST_MULT: 20      // wins >= bet * this are announced to everyone
};

// ----------------------------------------------------------------------------
// PRESET_MACHINES
//   Each entry registers a chat command. When a player types "/<command>",
//   every machine in "machines" is placed relative to that player's position
//   and facing direction.
//     right   : blocks to the player's right (negative = left)
//     forward : blocks in front of the player (added to PLACE_DISTANCE base 0)
//     turn    : extra rotation in 90 degree steps (0..3). 0 = faces the player.
// ----------------------------------------------------------------------------
var PRESET_MACHINES = [
  {
    command: "casino_floor",
    machines: [
      { type: "cashier",  right: 0,   forward: 3,  turn: 0 },
      { type: "slot",     right: -5,  forward: 3,  turn: 0 },
      { type: "bslot",    right: -9,  forward: 3,  turn: 0 },
      { type: "roulette", right: 5,   forward: 4,  turn: 0 },
      { type: "bj",       right: -9,  forward: 11, turn: 0 },
      { type: "highlow",  right: 0,   forward: 11, turn: 0 },
      { type: "poker",    right: 9,   forward: 11, turn: 0 }
    ]
  },
  {
    command: "slot_row",
    machines: [
      { type: "slot", right: -3, forward: 3, turn: 0 },
      { type: "slot", right: -1, forward: 3, turn: 0 },
      { type: "slot", right: 1,  forward: 3, turn: 0 },
      { type: "slot", right: 3,  forward: 3, turn: 0 }
    ]
  },
  {
    command: "slot_mix",            // mesh slots and block slots side by side
    machines: [
      { type: "bslot", right: -6, forward: 3, turn: 0 },
      { type: "slot",  right: -2, forward: 3, turn: 0 },
      { type: "slot",  right: 2,  forward: 3, turn: 0 },
      { type: "bslot", right: 6,  forward: 3, turn: 0 }
    ]
  }
];

// ----------------------------------------------------------------------------
// FIXED_MACHINES
//   Absolute world placement, built automatically on the first tick.
//   facing: "N" | "E" | "S" | "W"  = direction the machine FRONT looks toward.
//   Example: { type: "slot", pos: [10, 5, 20], facing: "S" }
// ----------------------------------------------------------------------------
var FIXED_MACHINES = [
];

// ----------------------------------------------------------------------------
// Colors (hex, converted by meshColor() according to COLOR_FORMAT)
// ----------------------------------------------------------------------------
var COL = {
  WOOD: "#5a3418", WOOD_DARK: "#3a2010", FELT: "#0f6b34", FELT_DARK: "#0a4a24",
  GOLD: "#e8b923", GOLD_DARK: "#a8801a", BLACK: "#141414", WHITE: "#f4f4f4",
  RED: "#d0201c", GREEN0: "#10a040", CHROME: "#c8ccd2", GREY: "#55585e",
  CABINET: "#7a1020", CABINET_DARK: "#40080f", GLASS_DARK: "#0c0c14",
  CARD_BACK: "#1d3fa0", CARD_BACK2: "#c02828", CARD_FACE: "#fbfbf6",
  HOLD: "#ffe020", LAMP_ON: "#ffd030", CREAM: "#e8dcb8",
  BTN_GREEN: "#20b050", BTN_RED: "#d03030", BTN_BLUE: "#2a62d8", BTN_GOLD: "#f0b020",
  BTN_PURPLE: "#8a3ad0", BTN_GREY: "#9a9a9a"
};
// Chip colors for bet buttons 10 / 50 / 100 / 500
var BET_COLORS = ["#f0f0f0", "#d02a2a", "#2a5ad0", "#8a2ad0"];

// ----------------------------------------------------------------------------
// Language strings.  {0} {1} ... are replaced by arguments.
// ----------------------------------------------------------------------------
var STR = {
  en: {
    title: "[ CASINO ]",
    coins: "Coins",
    chips: "Chips",
    game: "Game",
    bet: "Bet",
    none: "-",
    noChips: "Not enough Chips. Exchange Coins at the CASHIER.",
    noCoins: "Not enough Coins.",
    busy: "This table is in use by {0}.",
    wait: "Please wait...",
    betSet: "Bet set to {0} Chips.",
    win: "WIN +{0} Chips",
    lose: "LOSE -{0} Chips",
    push: "PUSH - bet returned ({0})",
    bigWin: "[ BIG WIN ] {0} won {1} Chips at {2}!",
    exchanged: "Exchanged {0} {1} -> {2} {3}",
    nothingToExchange: "Nothing to exchange.",
    langSet: "Language: English",
    noPerm: "You do not have permission for this command.",
    placed: "Placed {0}  (ID: {1})",
    placeFail: "Cannot place: mesh limit reached ({0}/{1}). Remove a machine first.",
    unknownType: "Unknown type. Use: slot, bslot, roulette, bj, highlow, poker, cashier",
    removed: "Removed {0}",
    removedAll: "Removed all machines ({0}).",
    notFound: "Machine not found: {0}",
    noneNear: "No machine nearby.",
    list: "Machines ({0}) meshes {1}/{2}: {3}",
    presetDone: "Preset '{0}' placed {1} machine(s).",
    help1: "[ CASINO ] /place <slot|bslot|roulette|bj|highlow|poker|cashier>",
    help2: "/remove <ID>  /remove_near  /remove_all  /casino_list  /lang  /balance",
    help4: "/place_dealer  /remove_dealer  /dealer_all  /dealer_mode mesh|mob <type>",
    balance: "Coins: {0}  Chips: {1}",
    // slot
    slotName: "Slot Machine",
    slotJackpot: "JACKPOT!",
    slotSpin: "Spinning...",
    // roulette
    rouName: "Roulette",
    rouBetPlaced: "Bet {0} on {1} (total {2}).",
    rouMax: "Max total bet per spin is {0}.",
    rouClosed: "No more bets - the wheel is spinning.",
    rouCountdown: "Roulette spins in {0}s",
    rouNoBets: "Place a bet first.",
    rouResult: "Roulette result: {0} {1}",
    rouRefund: "Your roulette bets were refunded.",
    // blackjack
    bjName: "Blackjack",
    bjYou: "You",
    bjDealer: "Dealer",
    bjBust: "BUST",
    bjBlackjack: "BLACKJACK!",
    bjDealerBj: "Dealer has Blackjack.",
    bjNoDouble: "Double only on your first two cards.",
    bjPressDeal: "Press DEAL to start.",
    // high low
    hlName: "High & Low",
    hlPot: "Pot",
    hlStreak: "Streak",
    hlHigh: "HIGH",
    hlLow: "LOW",
    hlCantHigh: "Nothing is higher than A. Choose LOW or CASH OUT.",
    hlCantLow: "Nothing is lower than 2. Choose HIGH or CASH OUT.",
    hlTie: "Same rank - PUSH. Keep going.",
    hlCorrect: "Correct! Pot {0} (x{1})",
    hlWrong: "Wrong. Pot lost.",
    hlMax: "Max streak reached - auto CASH OUT.",
    hlNeedGuess: "Make at least one correct guess before CASH OUT.",
    hlPressStart: "Press START to play.",
    // poker
    pkName: "Video Poker",
    pkHoldHint: "Click cards to HOLD, then press DRAW.",
    pkHand: "Hand",
    pkNoHand: "No win",
    // cashier
    caName: "Cashier",
    // hands
    hand_royal: "Royal Flush", hand_sf: "Straight Flush", hand_4k: "Four of a Kind",
    hand_fh: "Full House", hand_fl: "Flush", hand_st: "Straight", hand_3k: "Three of a Kind",
    hand_2p: "Two Pair", hand_jb: "Jacks or Better"
  },
  jp: {
    title: "[ カジノ ]",
    coins: "コイン",
    chips: "チップ",
    game: "ゲーム",
    bet: "ベット",
    none: "-",
    noChips: "チップが足りません。キャッシャーでコインを交換してください。",
    noCoins: "コインが足りません。",
    busy: "この台は {0} が使用中です。",
    wait: "少々お待ちください...",
    betSet: "ベット額: {0} チップ",
    win: "勝ち +{0} チップ",
    lose: "負け -{0} チップ",
    push: "引き分け - ベット返却 ({0})",
    bigWin: "[ 大当たり ] {0} が {2} で {1} チップ獲得!",
    exchanged: "{0} {1} -> {2} {3} に交換しました",
    nothingToExchange: "交換できる額がありません。",
    langSet: "言語: 日本語",
    noPerm: "このコマンドの権限がありません。",
    placed: "{0} を設置しました (ID: {1})",
    placeFail: "設置できません: メッシュ上限 ({0}/{1})。先に台を撤去してください。",
    unknownType: "種類が不明です: slot, bslot, roulette, bj, highlow, poker, cashier",
    removed: "{0} を撤去しました",
    removedAll: "全ての台を撤去しました ({0})",
    notFound: "台が見つかりません: {0}",
    noneNear: "近くに台がありません。",
    list: "台 ({0}) メッシュ {1}/{2}: {3}",
    presetDone: "プリセット '{0}' で {1} 台を設置しました。",
    help1: "[ カジノ ] /place <slot|bslot|roulette|bj|highlow|poker|cashier>",
    help2: "/remove <ID>  /remove_near  /remove_all  /casino_list  /lang  /balance",
    help4: "/place_dealer  /remove_dealer  /dealer_all  /dealer_mode mesh|mob <type>",
    balance: "コイン: {0}  チップ: {1}",
    slotName: "スロット",
    slotJackpot: "ジャックポット!",
    slotSpin: "回転中...",
    rouName: "ルーレット",
    rouBetPlaced: "{1} に {0} ベット (合計 {2})",
    rouMax: "1回の最大ベット合計は {0} です。",
    rouClosed: "ベット締切 - ホイール回転中です。",
    rouCountdown: "ルーレット開始まで {0} 秒",
    rouNoBets: "先にベットしてください。",
    rouResult: "ルーレット結果: {0} {1}",
    rouRefund: "ルーレットのベットを返却しました。",
    bjName: "ブラックジャック",
    bjYou: "あなた",
    bjDealer: "ディーラー",
    bjBust: "バースト",
    bjBlackjack: "ブラックジャック!",
    bjDealerBj: "ディーラーがブラックジャックです。",
    bjNoDouble: "ダブルは最初の2枚の時だけです。",
    bjPressDeal: "DEAL を押して開始。",
    hlName: "ハイ&ロー",
    hlPot: "獲得",
    hlStreak: "連続",
    hlHigh: "HIGH",
    hlLow: "LOW",
    hlCantHigh: "A より大きいカードはありません。LOW か CASH OUT を選んでください。",
    hlCantLow: "2 より小さいカードはありません。HIGH か CASH OUT を選んでください。",
    hlTie: "同じ数字 - 引き分け。続行します。",
    hlCorrect: "正解! 獲得 {0} (x{1})",
    hlWrong: "ハズレ。獲得チップを失いました。",
    hlMax: "最大連続に到達 - 自動 CASH OUT。",
    hlNeedGuess: "CASH OUT は1回以上正解してから押せます。",
    hlPressStart: "START を押して開始。",
    pkName: "ビデオポーカー",
    pkHoldHint: "カードをクリックで HOLD、DRAW で交換。",
    pkHand: "役",
    pkNoHand: "役なし",
    caName: "キャッシャー",
    hand_royal: "ロイヤルストレートフラッシュ", hand_sf: "ストレートフラッシュ", hand_4k: "フォーカード",
    hand_fh: "フルハウス", hand_fl: "フラッシュ", hand_st: "ストレート", hand_3k: "スリーカード",
    hand_2p: "ツーペア", hand_jb: "ジャックス・オア・ベター"
  }
};
