// ============================================================================
// 01_config_data.js  -  Settings, colors, map spots, language, player / server data
// ----------------------------------------------------------------------------
// Bloxd.io World Code : Private 3D Smartphone (only the owner can see it)
// No emoji anywhere (UI / chat / comments). Plain symbols only.
// Text: big box digits / letters, optional name tag labels, right HUD, prompts (02_phone_text.js).
// The game shows each player only the nearest 100 Box meshes, so one phone stays below that.
// ============================================================================

var CASINO_PRESENT = false;      // the phone is built on its own (not with the casino)
var PHONE_CONFIG = {
  // ---- Open / close -------------------------------------------------------
  ITEM_NAMES: ["Smartphone"],     // held item whose name or custom name matches opens the phone
  // Item types tried in order by /phone_item (first one the server accepts is used).
  GIVE_ITEM_TYPES: ["Stick", "Paper", "Book"],   // Book opens its own book screen, so it is last
  GIVE_ON_FIRST_JOIN: true,       // give a Smartphone on join, only if none is in the inventory
  INVENTORY_SLOTS: 46,            // slots looked at for the Smartphone
  REGIVE_CHECK_MS: 30000,         // every 30 s: a player without a Smartphone gets one (0 = off)
  DB_ITEM_GIVEN: "phone_item_given",
  SCALE: 1.0,                     // phone size (1 = 0.72 x 1.36 blocks)
  DISTANCE: 0.98,                 // blocks in front of the eyes (each player: Settings > DISTANCE, /phone_dist)
  DISTANCES: [[0.98, "NEAR", "近い"], [0.84, "VERY NEAR", "とても近い"], [1.4, "FAR", "遠い"], [1.15, "MIDDLE", "ふつう"]],      // Settings: one after the other
  SHARP: [1.9, 1.35],             // the phone is really held this much farther away and is this much bigger, when there is room (it looks the same).
                                  // The game paints name tags with as many dots as their font size, so the words get that much sharper ([] = off, each player: /phone_sharp)
  SHARP_FAR: 2.5,                 // but never farther away than this
  SHARP_UP_MS: 2500,              // back to the sharper size when there was room for so long
  DB_SHARP: "phone_sharp",
  TEXT_TOP: 2.8,                  // the game draws the phone in front of everything (entity setting zIndex): the whole phone is held this far away and is that much
                                  // bigger, never near because of a wall, so the words are sharp also while the player moves (asked once: openSharpCheck)
  // When zIndex does nothing: only the words are farther away
  TEXT_FAR: 3.4,                  // name tags are drawn through everything, so the words can stand this far behind the screen and be that much bigger:
                                  // they look the same, but have as many dots as the screen of the player (asked once: openSharpCheck; 0 = off)
  TEXT_FAR_PX: 300,               // biggest font size used for it
  TEXT_FLAT_MS: 250,              // while the player walks the words are back on the phone (they would slide on it), until so long after the last step
  DB_FAR: "phone_far",
  NEAR: 0.5,                      // a wall or the floor is in the way: size and distance x this (looks the same)
  EYE_HEIGHT: 1.6,                // used when facing info has no camPos
  Y_OFFSET: -0.04,                // phone center relative to eye height
  AUTO_CLOSE_DIST: 4,             // closes when the player moves this far from where it opened (only when FOLLOW is off)
  // Follow the eyes: the phone stays at the same place relative to the eyes (moves with the body)
  // and comes along when the view leaves it by more than FOLLOW_DEAD_DEG degrees.
  // Inside the dead zone it stays, so every button can still be looked at and clicked.
  FOLLOW: true,                   // /phone_follow on|off
  FOLLOW_DEAD_DEG: 24,            // gaze angle from the phone center that does not move it (/phone_follow 10-60),
                                  // for a phone 1.7 blocks away; a nearer (= bigger) phone gets more, so its edges can be reached
  FOLLOW_CENTER: true,            // it then glides to the middle of the view (false: it is only dragged along at its edge)
  FOLLOW_SMOOTH: 0.45,            // 0-1, share of the gap closed per update (1 = no delay)
  ATTACH: "auto",                 // the game itself carries the phone with the body (addFollowingEntityToPlayer): nothing to send while walking, no delay.
                                  // "auto": tried out by itself with one hidden mesh, only used when it works; "on" | "off" (each player: /phone_attach)
  DB_ATTACH: "phone_attach",
  FOLLOW_LEAD: 0.12,              // not carried by the game: the phone is put where the walking player will be in so many seconds (0 = off)
  FOLLOW_MS: 50,                  // update interval (ms)
  TURN: "360",                    // "360": the phone always faces the eyes, every angle; "360b": the same with the angle the other way
                                  // round; "90": 4 directions, like before (each player: Settings > TURN, /phone_turn)
  TURN_STEP_DEG: 2.5,             // 360: smallest turn that is sent to the game
  FOLLOW_TURN_MS: 500,            // 90: shortest time between two turns of the phone body

  // ---- Meshes -------------------------------------------------------------
  PRIVATE: true,                  // only the owner sees the phone (/phone_private off to test)
  TOTAL_MESH_LIMIT: 398,          // room limit 400
  MAX_MESHES: 90,                 // per phone, frame + screen together (/phone_max)
  MIN_MESHES: 35,                 // enough for every button; decoration and signs are left out first
  HARD_MESHES: 98,                // with labels: a player sees only the nearest 100 Box meshes
  MAX_LABELS: 27,                 // name tag labels per screen
  LABELS: true,                   // real words (also Japanese) as name tags. false: words made of blocks for new players (each player: Settings > Text)
  LABEL_K: 0.005,                 // blocks per font px (guess: fit it with /phone_text)
  LABEL_UP: 0.455,                // blocks from the mesh up to its name tag (measured in game screenshots)
  LABEL_RISE: 0.42,               // and this part of its letter height more: big words stood too high (measured: clock 0.061, small words 0.02)
  LABEL_BRIGHT: 1,                // name tags are as bright as in the sun, also in the shade and at night (minLighting; null = like the world)
  SHORT_PROMPT: "OK",             // a button with a word on it says only this next to the crosshair: the long text covered the buttons beside it (null = the long text)
  LABEL_FRONT: 0.05,              // the text stands this far in front of its button, on the line to the eyes
  HUD_TEXT: false,                // text at the side of the screen (app, coins, list of the buttons). false = off, the phone shows what one needs (each player: /phone_hud on | off)
  DB_HUD_TEXT: "phone_hud_text",
  HUD_COLORS: true,               // colored right HUD
  VIS_REFRESH_PER_TICK: 4,        // meshes per tick that get 'visible for the owner' sent again, until all of them had it once more
  VIS_REFRESH_IDLE: 20,           // afterwards one mesh every ... ticks
  BODY_DEPTH: 1,                  // body thickness x this (/phone_depth)
  MESH_HIDE_DIST: 32,
  MESH_ANCHOR: "bottom",          // confirmed in game: setPosition = bottom center
  COLOR_FORMAT: "rgb255",         // confirmed in game: hex = invisible, rgb01 = black
  SELF_LIGHT: 0.55,               // body: emissive = color * this (sides are dark otherwise)
  // The screen gives its own light: nearly the same colors at noon, in the shade and at night
  SCREEN_SUN: 0.3,                // part of a screen color that depends on the light of the world (1 = like any other block)
  SCREEN_GLOW: 0.85,              // part that always glows
  APP_BACK: 0.17,                 // apps: wallpaper this dark behind the buttons (1 = as bright as on the home screen)
  SCREEN_LIGHT: 0.9,              // wallpaper glows
  HUD_SCREEN_LINES: 22,           // most lines of button text in the HUD
  // Block letters: words on the screen made of BloxdBlock meshes. The game counts "nearest 100" for every
  // block name on its own, so they do not take room from the boxes. Used after the check screen was answered.
  LETTER_MESHES: 240,             // block pieces per phone (about 5 per letter); all of them move with the phone
  LETTER_MESHES_MOST: 330,        // most of them, while the world has room for boxes + pieces (every block name: 96 at most)
  LETTERS_PER_TICK: 70,           // pieces made per tick: a full screen of words comes in 3-4 ticks
  LETTER_MIN: 0.03,               // smaller letters than this (screen units) are only used when there is no shorter word
  LETTER_BIG: 0.095,              // biggest letters on buttons
  LETTER_FILL: 0.7,               // part of the height of a button that its letters fill
  LETTER_BOLD: 0.1,               // strokes are this much thicker on every side (1 = one dot of the letter)
  PHOTO_TILES: 300,               // GALLERY: pieces of real blocks the photo on the phone gets on top of its boxes (0 = boxes only; each player: /photo_tiles)
  DB_TILES: "phone_photo_tiles",
  DB_LETTERS: "phone_letters",    // player data and world data: "off" or place + material, e.g. "b1"
  DB_DIST: "phone_dist2",         // phone_dist: distances of the older version (moved closer once)
  DB_DIST_OLD: "phone_dist",
  DB_ZONE: "phone_zone",          // time zone of the player
  TIME_ZONE: "jp",                // id of TIME_ZONES for players who did not choose one
  DB_LANG_OK: "phone_lang_ok",    // the language was chosen (first start)
  DB_TURN: "phone_turn",

  // ---- Interaction --------------------------------------------------------
  CLICK_COOLDOWN_MS: 280,
  CLICK_FAST_MS: 170,             // in the Games app (a held key repeats every 50 - 150 ms)
  RAY_MAX_DIST: 5,
  LIGHT_MS: 80,                   // the button under the eyes gets a bright edge, looked at this often (0 = off)
  LIGHT_EDGE: 0.012,              // width of the edge (screen units)

  // ---- Camera / Gallery -----------------------------------------------------
  // Real photo (03_camera_real.js): the game's own picture from the place of the photo, full screen
  CAM_REAL_DIST: 90,              // works this near to the place (the game only draws what is near the player)
  CAM_REAL_LOAD: 40,              // farther away than this: more of the world is loaded meanwhile (client option minChunkAddDist)
  CAM_REAL_LOAD_MS: 1600,         // and the screen stays dark so long
  CAM_REAL_MS: 60000,             // longest look from GALLERY
  CAM_REAL_REVIEW_MS: 2600,       // after the shutter
  CAM_REAL_WIDER: 1.12,           // a little more than the finder showed (black bars cover some of it)
  CAM_REAL_LIGHT: true,           // light and shadows are on while it is open (client option lightingOverride)
  CAM_REAL_PEOPLE: 6,             // people / mobs that are remembered with their place and look
  CAM_REAL_MOBS: 5,
  // SAVE in GALLERY (03_photo_file.js)
  CAM_SHOT_MS: 180000,            // SCREENSHOT: longest time without HUD
  SAVE_SIZES: [[480, 320, 48000, 86], [240, 160, 16000, 84]],      // IMAGE FILE, SMALL FILE: width, height, most letters of the text, JPEG quality to start with
  SAVE_RANGE: 90,                 // farthest block
  SAVE_MS_PER_TICK: 12,           // work per tick (of 50 ms) while an image is made
  SAVE_PIXELS_PER_TICK: 1600,
  // Calculated photo: on the phone and wherever the real one can not be shown
  CAM_COLS: 72,                   // CAM_COLS x CAM_ROWS pixels (3456), one ray each
  CAM_ROWS: 48,
  CAM_SMOOTH: true,               // two rays more for pixels on an edge
  CAM_VIGNETTE: 0.16,             // the corners are darker by this much
  CAM_RANGE: 60,                  // farthest block a photo can show
  CAM_PIXELS_PER_TICK: 160,       // in the background: about 30 ticks (1.5 s)
  CAM_PIXELS_WAIT: 300,           // when the player looks at CAPTURING... meanwhile
  CAM_CLOUDS: true,               // clouds in the sky of a photo
  CAM_SHADOW: 22,                 // blocks a shadow can reach (0 = no shadows)
  CAM_READS_PER_TICK: 6000,       // brakes: a tick stops earlier after this many api.getBlock calls
  CAM_MS_PER_TICK: 10,            // or this many ms (the photo then takes a few ticks more). The game breaks off ticks that are too long
  SLICE_MS: 6,                    // the same for saving photos
  CAM_GRAIN: 0.05,                // blocks differ in brightness by this much (0 = flat areas)
  CAM_PHONE_SIZE: 1.2,            // the phone looks this much bigger while the camera is open (at DISTANCE 1.15): bigger finder, wider photo
  CAM_PALETTE: 64,                // colors per saved photo (at most 64)
  CAM_MAX_PHOTOS: 8,              // photos kept per player
  CAM_TEXT_MERGE: 20,             // neighbors in the text photo that differ less share one color (0 = exact)
  CAM_TEXT_FIT: 8,                // text photo in the HUD: number in PHOTO_FITS, 8 = none (each player: /photo_text). The lines of
                                  // the HUD are 1.6 letters high, so rows of small blocks have dark gaps between them
  CAM_SELFIE_NEAR: 5,             // players this near always count as subjects of a selfie
  // ZOOM magnifies the view: "fov" = client option gameCamera (field of view), "zoom" = api.setCameraZoom,
  // "off" = the view stays, the frame gets smaller. "auto" = "fov" when the game says its normal
  // zoom level (client option playerZoom) is 0, because setCameraZoom then moves the camera back.
  CAM_STYLE: "hand",              // "hand" = a phone held sideways around the picture (03_camera_hand.js), "view" = the whole screen is the camera, "phone" = finder in the phone; each player: /cam_style
  CAM_HAND_FILL: 0.73,            // hand: its screen is this part of the height of the view (at CAM_FOV)
  CAM_HAND_DIST: 0.9,             // blocks in front of the eyes
  CAM_HAND_NEAR: 0.42,            // x this when a wall is in the way
  CAM_HAND_LEAD_MS: 100,          // while walking the phone is sent this much ahead
  CAM_HAND_HELP_MS: 6000,         // the controls are shown this long
  DB_CAM_STYLE: "phone_cam_style",
  DB_CAM_LEAN: "phone_cam_lean2",
  DB_PART: 900,                   // longest text (bytes) in one saved value
  DB_PARTS_PER_TICK: 4,
  DB_CAM_HINT: "phone_cam_hint",
  CAM_LENS: "auto",               // each player: /cam_lens
  CAM_ZOOM_BASE: null,            // normal value for api.setCameraZoom; null = playerZoom of the game, or 1
  CAM_FOV: 75,                    // normal field of view (degrees), only for the size of the phone in the "fov" lens
  CAM_SOUND_SHUTTER: "cameraShutter",
  CAM_SOUND_COUNT: "wood1",       // timer: a soft knock, no beep
  CAM_SOUND_FOCUS: "uiClick",

  // ---- Data -----------------------------------------------------------------
  DB_PHOTO: "phone_photo_",       // + 0 ... 7: one photo each (03_camera_engine.js)
  DB_PHOTOS: "phone_photos_hd",   // JSON list of photos of older versions
  DB_PHOTO_FIT: "phone_photo_fit4",
  DB_PHOTO_REAL: "phone_photo_real",
  DB_CAM_SET: "phone_cam_set",    // filter, timer, flash, grid
  DB_CAM_VIEW: "phone_cam_view",  // "fov" / "zoom" / "real" while the view is changed (put back on the next join / code change)
  DB_CAM_LENS: "phone_cam_lens",
  DB_APPS_VER: "phone_apps_ver",
  DB_COINS: "casino_coins",
  DB_CHIPS: "casino_chips",
  DB_BANK: "phone_bank",
  DB_APPS: "phone_apps",
  DB_THEME: "phone_theme",        // wallpaper color
  DB_FRAME: "phone_frame",        // frame color id
  DB_SOUND: "phone_sound",
  DB_STATS: "phone_stats",
  DB_STOCKS: "phone_stocks",
  DB_MAIL: "phone_mail",
  DB_LANG: "casino_lang",
  DEFAULT_LANG: "jp",             // new players see Japanese (/lang en)
  START_COINS: 1000,              // the phone has its own money. The Gold Coins of the SMP marketplace are something else
  DB_COIN_OLD: "phone_coins_old", // phone money that was put away while the wallet was the Gold Coin item: it comes back once
  CASH_ITEMS: [                   // app CASH: [item, Coins for one, Japanese, color, step]. Keep them well below the prices of BLOZON
    ["Diamond", 200, "ダイヤモンド", "#40e0e8", 64], ["Moonstone", 400, "ムーンストーン", "#b080ff", 32],      // step: after so many sold the price drops by 10% (10_econ.js)
    ["Gold Bar", 50, "金インゴット", "#f0c830", 128], ["Iron Bar", 25, "鉄インゴット", "#c8ccd4", 192],
    ["Copper Bar", 15, "銅インゴット", "#d07a40", 256], ["Coal", 5, "石炭", "#5a5a64", 384],
    ["Raw Gold", 30, "金の原石", "#e0b040", 128], ["Raw Iron", 15, "鉄の原石", "#c0a090", 256],
    ["Wheat", 3, "小麦", "#e0c050", 512], ["Carrot", 4, "ニンジン", "#f08030", 384],
    ["Corn", 5, "トウモロコシ", "#f0d040", 384], ["Maple Log", 3, "メープルの原木", "#a0703c", 512]],
  MAX_PLAYERS: 20,                // so many players in one server (lobby), quick play fills it up to 90%. 0 = as the game has it
  MAP_PRICE: 500,                 // Coins for the app MAP in the store
  DB_FLUSH_MS: 1000,

  // ---- Apps ---------------------------------------------------------------
  ALLOW_WARP: true,
  // ---- Map (03_app_map.js) --------------------------------------------------
  MAP_BOXES: 46,                  // most boxes of the picture
  MAP_PIECES: 260,                // most pieces of real blocks on top of them (players who chose their block letters once, and /photo_tiles on)
  MAP_READS_PER_TICK: 1500,       // api.getBlock calls per tick while the picture is made
  MAP_KEEP_MS: 90000,             // a point is looked at again after this time
  MAP_NAMES: 6,                   // most names on the picture (the other marks are dots)
  MAP_MAX_MARKS: 30,              // per player
  MAP_SKY: [32, 64, 128, 200],    // SKY PHOTO: blocks from the top to the bottom of the screen, one per zoom step
  MAP_SKY_NAMES: 20,              // most marks with their names in it
  MAP_SKY_MS: 600000,             // longest look
  MAP_SKY_FAR: 90,                // a chosen place must be so near (the game only draws what is near the player)
  MAP_MEMORY: true,               // the map remembers where players have been, for everybody in this world, until the code starts again: saved it would need more room than the game has (one color per 16 x 16 blocks)
  MAP_MEMORY_NEAR: 4,             // so many fields around a walking player
  MAP_MEMORY_READS: 80,           // api.getBlock calls per tick for it, all players together
  DB_MAP: "phone_map",
  JACKPOT_START: 10000,
  JACKPOT_GROW_PER_MIN: 25,
  VIP_RANKS: [                    // total assets (coins + bank + chips) -> rank
    { min: 0, name: "MEMBER" }, { min: 5000, name: "BRONZE" }, { min: 20000, name: "SILVER" },
    { min: 50000, name: "GOLD" }, { min: 200000, name: "PLATINUM" }
  ],
  // ---- SNS (03_sns.js) -----------------------------------------------
  SNS_MAX_POSTS: 40,              // the oldest post goes when there are more
  SNS_MAX_REPLIES: 20,            // per post
  SNS_POST_COOLDOWN_MS: 15000,
  SNS_REPLY_COOLDOWN_MS: 5000,
  SNS_TEXT_MAX: 140,              // letters of a post
  SNS_REPLY_MAX: 75,              // letters of a reply (5 lines)
  SNS_BONUS: [[3, 50], [5, 100], [10, 300]],      // likes -> Coins for the author, paid into the bank once per post
  SNS_BONUS_DAY_MAX: 1000,        // most Coins per author and day (Coins of the bank become real Gold Coins)
  SNS_REAL_MS: 180000,            // longest look at real pictures of posts without a button (the phone opens again)
  PC_NAMES: ["Laptop"],           // held item that opens the laptop; its name
  PC_TYPES: ["Paper", "Stick", "Book"],
  DB_PC: "phone_pc_v1", DB_ART: "phone_art_v1", DB_NET: "pc_rank_v1",      // computers and upgrades of a player; pictures of BloxPaint; best lists for BloxNet
  NET_NEWS: [                     // bloxnet://news on the computer: write the news of your server here, [English, Japanese], up to 7 lines
    ["New: BloxPaint Pro, draw your own wallpaper", "新登場: BloxPaint Pro で壁紙を自作"], ["New: BloxNet Browser", "新登場: BloxNetブラウザ"],
    ["New: found a company and list it on the market", "新登場: 会社を作って株式市場に上場"], ["New: BloxSweeper, win Coins", "新登場: マインスイーパーでコイン獲得"],
    ["Others now see that you use a phone or PC", "スマホやPCの使用中が周りから見えます"], ["Computers: BLOZON > PC SHOP", "パソコンは BLOZON の「PCショップ」で"]],
  LOCK: true,                     // lock screen when the phone is taken out (each player: Settings, /phone_lock on | off)
  LOCK_MS: 1800,                  // it opens by itself after this long, 3 times as long with news on it (0 = never a lock screen)
  LOCK_NEWS: 3,                   // most notifications on it
  DB_LOCK: "phone_lock",
  ANIM_MS: 120,                   // an app grows out of its icon for so long (0 = it is there at once)
  CALM: true,                     // name tags mode: black apps with tinted buttons like a phone in dark mode (false = the colors of the apps)
  BANNER_MS: 4000,                // a new like, reply or DM: this long at the top of the open phone (0 = off)
  SNS_REAL_FEED: true,            // SNS opens with the real pictures inside a big phone (03_real_phone.js); each player: /sns_real on | off
  SNS_REAL_FILL: 0.44,            // there: height of the picture, part of the height of the view
  SNS_REAL_DARK: true,            // there: dark around the phone
  DB_SNS_REAL: "phone_sns_real",
  SNS_REAL_AFTER_POST: true,      // a photo that was just posted is shown for real at once
  SNS_VIEW_MS: 1000,              // a post that is on the screen this long counts as seen: IMP +1, once per player and post
  SNS_VIEW_KEEP: 300,             // players that are remembered per post
  SNS_IMP_BONUS: [[10, 30], [30, 100], [100, 300]],      // IMP -> Coins for the author, paid into the bank once per post
  SNS_IMP_DAY_MAX: 500,           // most Coins for IMP per author and day (likes have their own limit)
  SNS_PHOTO_TEXT: 0,              // photo of a post in the right HUD: number of PHOTO_FITS, null = only on the phone (each player: /photo_text)
  DB_SNS_POST: "phone_sns_post_", // + 0 ... 39, saved for the world (lobby): text, likes, replies
  DB_SNS_PHOTO: "phone_sns_photo_",
  DB_SNS_PAY: "phone_sns_pay",
  SOUND_CLICK: "uiClick",         // every button (Settings: sound ON / OFF)
  SOUND_NOTIFY: "pop",            // api.playSound name for notifications (wrong name: nothing plays)
  SHOW_HUD_WHEN_CLOSED: true
};

// Map spots: world positions that every player sees on the map (empty list: only the marks of the players)
var MAP_SPOTS = [
  { id: "lobby",  name: "Lobby",  jp: "ロビー", pos: [0, 6, 0],     color: "#f0f0f0" },
  { id: "casino", name: "Casino", jp: "カジノ", pos: [40, 6, 0],    color: "#e8b923" },
  { id: "bank",   name: "Bank",   jp: "銀行",   pos: [0, 6, 40],    color: "#30c060" },
  { id: "shop",   name: "Shop",   jp: "ショップ", pos: [-40, 6, 30], color: "#f07a20" },
  { id: "plaza",  name: "Plaza",  jp: "広場",   pos: [-40, 6, -30], color: "#3a8af0" }
];

var PCOL = {
  NOTCH: "#050506", HOME_BAR: "#e8e8ec", CLOSE: "#e03838",
  GREEN: "#25a04a", ORANGE: "#e07a10", BLUE: "#0a6cf0", RED: "#d8302a",
  GOLD: "#e8b923", GREY: "#5a5d66", WHITE: "#f0f0f0", PURPLE: "#8944c8", CYAN: "#1aa6c8", DARK: "#161a22"
};
// Wallpapers (Settings app)
var THEMES = [
  { name: "Ocean", jp: "オーシャン", color: "#1e5fb4" }, { name: "Night", jp: "ナイト", color: "#202850" },
  { name: "Forest", jp: "フォレスト", color: "#1f7a46" }, { name: "Sunset", jp: "サンセット", color: "#c8502a" },
  { name: "Berry", jp: "ベリー", color: "#7a2a8a" }, { name: "Gold", jp: "ゴールド", color: "#a8801a" }
];
// Frame colors (Settings app): metal = frame, edge = side buttons, glow = emissive strength
var FRAMES = [
  { id: "black", name: "Black", jp: "ブラック", metal: "#2a2b30", edge: "#5a5c66", glow: 0.35 },
  { id: "white", name: "White", jp: "ホワイト", metal: "#e6e6ea", edge: "#b8bac2", glow: 0.45 },
  { id: "gold", name: "Gold", jp: "ゴールド", metal: "#c9a046", edge: "#f0d890", glow: 0.55 },
  { id: "silver", name: "Silver", jp: "シルバー", metal: "#a8acb4", edge: "#e0e2e8", glow: 0.5 },
  { id: "neon", name: "Neon Blue", jp: "ネオンブルー", metal: "#1aa0ff", edge: "#90e0ff", glow: 1.0 },
  { id: "pink", name: "Neon Pink", jp: "ネオンピンク", metal: "#ff3ca8", edge: "#ffb0dc", glow: 1.0 }
];
// Time zones of Settings. utc: hours from UTC in winter. summer (clocks one hour ahead), in the time without that hour:
// [first month, which Sunday (-1 = last), hour,  last month, which Sunday, hour]. sign: short name made of boxes, word / wordJp: short
// name for block letters
var SUMMER_US = [3, 2, 2, 11, 1, 1], SUMMER_EU = [3, -1, 1, 10, -1, 1], SUMMER_AU = [10, 1, 2, 4, 1, 2], SUMMER_NZ = [9, -1, 2, 4, 1, 2];
var TIME_ZONES = [
  { id: "jp", name: "Japan", jp: "日本", city: "Tokyo", cityJp: "東京", utc: 9, sign: "JP", word: "JAPAN", wordJp: "ニホン" },
  { id: "uk", name: "UK", jp: "イギリス", city: "London", cityJp: "ロンドン", utc: 0, summer: SUMMER_EU, sign: "UK", word: "UK", wordJp: "イギリス" },
  { id: "us_e", name: "US East", jp: "アメリカ東部", city: "New York", cityJp: "ニューヨーク", utc: -5, summer: SUMMER_US, sign: "NY", word: "NEW YORK", wordJp: "ニューヨーク" },
  { id: "us_c", name: "US Central", jp: "アメリカ中部", city: "Chicago", cityJp: "シカゴ", utc: -6, summer: SUMMER_US, sign: "CH", word: "CHICAGO", wordJp: "シカゴ" },
  { id: "us_m", name: "US Mountain", jp: "アメリカ山岳部", city: "Denver", cityJp: "デンバー", utc: -7, summer: SUMMER_US, sign: "DE", word: "DENVER", wordJp: "デンバー" },
  { id: "us_p", name: "US Pacific", jp: "アメリカ西部", city: "Los Angeles", cityJp: "ロサンゼルス", utc: -8, summer: SUMMER_US, sign: "LA", word: "L.A.", wordJp: "ロス" },
  { id: "ca", name: "Canada", jp: "カナダ", city: "Toronto", cityJp: "トロント", utc: -5, summer: SUMMER_US, sign: "CA", word: "CANADA", wordJp: "カナダ" },
  { id: "ie", name: "Ireland", jp: "アイルランド", city: "Dublin", cityJp: "ダブリン", utc: 0, summer: SUMMER_EU, sign: "IE", word: "IRELAND", wordJp: "アイルランド" },
  { id: "au", name: "Australia", jp: "オーストラリア", city: "Sydney", cityJp: "シドニー", utc: 10, summer: SUMMER_AU, sign: "AU", word: "SYDNEY", wordJp: "シドニー" },
  { id: "nz", name: "New Zealand", jp: "ニュージーランド", city: "Auckland", cityJp: "オークランド", utc: 12, summer: SUMMER_NZ, sign: "NZ", word: "NZ", wordJp: "NZ" }
];
function zoneDef(id) { for (var i = 0; i < TIME_ZONES.length; i++) if (TIME_ZONES[i].id === id) return TIME_ZONES[i]; return null; }
function frameDef(id) { for (var i = 0; i < FRAMES.length; i++) if (FRAMES[i].id === id) return FRAMES[i]; return FRAMES[0]; }
function themeDef(color) { for (var i = 0; i < THEMES.length; i++) if (THEMES[i].color === color) return THEMES[i]; return THEMES[0]; }

// ---- Safe call (errors are kept for /phone_errors) ---------------------------
var PHONE_ERRORS = [];
// While a screen is drawn (entBatch) the settings of a mesh are collected and go to the game in one call instead of up to six
var ENT_Q = null;
function pEnt(pid, id, key, v) {
  if (ENT_Q) { var k = id + "|" + pid; (ENT_Q[k] || (ENT_Q[k] = [pid, id, {}]))[2][key] = v; return; }
  apiTry("setOtherEntitySetting", pid, id, key, v);
}
function entBatch(fn) {
  if (ENT_Q) return fn();
  ENT_Q = {};
  try { return fn(); } finally { var Q = ENT_Q, k; ENT_Q = null; for (k in Q) entSend(Q[k][0], Q[k][1], Q[k][2]); }
}
function entSend(pid, id, o) {
  var L = Object.keys(o);
  if (L.length > 1) try { api.setOtherEntitySettings(pid, id, o); return; } catch (e) {}      // refused: one by one, so only the bad one is missing
  L.forEach(function (k) { if (k === "nameTagInfo") tagApply(pid, id, o[k]); else pEnt(pid, id, k, o[k]); });
}
function pOpt(pid, key, v) { apiTry("setClientOption", pid, key, v); }
function phoneError(e) {
  PHONE_ERRORS.push(String(e && e.message || e));
  if (PHONE_ERRORS.length > 10) PHONE_ERRORS.shift();
  if (typeof PHONE_DEBUG === "function") PHONE_DEBUG(e);
}
function psafe(fn, fallback) { try { return fn(); } catch (e) { phoneError(e); return fallback; } }

function pfmt(n) {
  n = Math.floor(n);
  var s = String(Math.abs(n)), out = "";
  while (s.length > 3) { out = "," + s.slice(-3) + out; s = s.slice(0, -3); }
  return (n < 0 ? "-" : "") + s + out;
}

// ---- Language -----------------------------------------------------------------
// tl(pid, english, japanese): the text in the player's language.
function isJP(pid) { return PHONE_HOOKS.getLang(pid) === "jp"; }
// TL_LOG: while a screen is drawn, the pairs that were used (block letters show the English words)
var TL_LOG = null;
function tl(pid, en, jp) { if (!isJP(pid)) return en; tlPair(en, jp); return jp; }
function tlPair(en, jp) { if (TL_LOG && jp && jp !== en && TL_LOG.length < 400) TL_LOG.push([String(jp), String(en)]); }
function coinWord(pid) { return tl(pid, " Coins", "コイン"); }
function spotName(pid, s) { return s.jp ? tl(pid, s.name, s.jp) : s.name; }
function pmsg(pid, text, color) { apiTry("sendMessage", pid, text, { color: color || "#9fd8ff" }); }
function pname(pid) { return apiTry("getEntityName", pid) || "Player"; }
// One question or order to the game: null when it refuses. Shorter than psafe(function () { ... })
function apiTry(name, ...rest) { return psafe(function () { return api[name](...rest); }, null); }
function onlineIds() { return apiTry("getPlayerIds") || []; }
// notification sound (Settings: sound ON / OFF)
function pSound(pid, kind) {
  if (!PD(pid).sound) return;
  apiTry("playSound", pid, PHONE_CONFIG.SOUND_NOTIFY, kind === "big" ? 0.8 : 0.5, kind === "big" ? 1.3 : 1);
}

// ---- Player data -----------------------------------------------------------
var PPD = {};

// ---- Saving. The game breaks off the whole tick when a value is too large ("InternalError: Argument too large"; try / catch does not see it).
// Long texts are cut into parts of DB_PART bytes, written at the end of the ticks. When a tick was broken off all the same, the parts get smaller.
// First part: "~~<number of parts>|<stamp>|text", the others under key~1, key~2 ...: "<stamp>|text". pid null = saved for the world
// The next version goes under key~~1, key~~2 ... (stamp with _ in front), the one after that under key~1 again: the old one can be read until the new one is complete, also when the code is replaced in between
var DB_LIM = 0, DB_NOW = null, DB_QUEUE = [], DB_PARTS = {}, DB_STAMP = 0;
var BIG_NOW = null, BIG_BAD = {};                             // other long things (text at the side, camera path, text field): name -> size that broke a tick
function dbRaw(pid, k) { return psafe(function () { return pid === null ? api.getLobbyDbValue(k) : api.getPlayerDbValue(pid, k); }, null); }
function dbBytes(s) { var n = s.length, i; for (i = 0; i < s.length; i++) if (s.charCodeAt(i) > 127) n += 2; return n; }
function dbLim() { if (!DB_LIM) { var v = dbRaw(null, "phone_db_part"); DB_LIM = v >= 120 && v < PHONE_CONFIG.DB_PART ? v : PHONE_CONFIG.DB_PART; } return DB_LIM; }
function dbCall(pid, k, v, J) {                               // DB_NOW is still there in the next tick when this one was broken off
  DB_NOW = { pid: pid, k: k, v: v, J: J, n: typeof v === "string" ? dbBytes(v) : 0 };
  try { dbWrite(pid, k, v); }
  catch (e) {
    for (var n = 0; dbFull(e) && !dbLow(k) && n < 90 && psafe(function () { return dbRoom(pid); }, false); n++) try { dbWrite(pid, k, v); DB_NOW = null; return; } catch (e2) { e = e2; }
    DB_NOW = null; throw e;
  }
  DB_NOW = null;
}
// All values of a world together may have 10,000 characters ("Lobby DB values are too long"). What is needed (town, owners, companies) has to fit: then posts and photos make room
function dbWrite(pid, k, v) {
  if (v === "" && (k.indexOf("~") > 0 || dbLow(k)) && api.deleteLobbyDbValue && api.deletePlayerDbValue) { if (pid === null) api.deleteLobbyDbValue(k); else api.deletePlayerDbValue(pid, k); return; }      // an empty value takes room too
  if (pid === null) api.setLobbyDbValue(k, v); else api.setPlayerDbValue(pid, k, v);
}
function dbFull(e) { return /values are too long|maximum length/i.test(String(e && e.message || e)); }
function dbLow(k) { return /^phone_(sns_p(ost|hoto)_|map|photo_)/.test(k); }
function dbHas(pid, k) { var v = dbRaw(pid, k); return v !== null && v !== undefined && v !== ""; }
function dbWipe(pid, k) {                                     // the value with all its parts, also parts that were left behind
  var i = dbFind(pid, k), n = 0, j, q; if (i >= 0) DB_QUEUE.splice(i, 1);
  for (i = 0; i < 9; i++) for (j = 0; j < 2; j++) { q = i ? dbPart(k, j, i) : k; if ((i || !j) && dbHas(pid, q)) { dbSetP(pid, q, ""); n++; } }
  delete DB_PARTS[pid + "|" + k]; return n;
}
function dbRoom(pid) {                                        // makes room: true = something is gone
  var L, i, C = PHONE_CONFIG;
  if (pid !== null) { L = photosOf(pid); if (!L.length) return false; pmsg(pid, tl(pid, "No room to save: your oldest photo was deleted.", "保存できる量がいっぱいなので、いちばん古い写真を消しました。"), "#ffb060"); return photoDelete(pid, L[L.length - 1].id); }
  if (dbSweep(600)) return true;
  L = snsStore().posts;
  for (i = L.length; i--;) if (dbHas(null, C.DB_SNS_PHOTO + L[i].slot)) return dbWipe(null, C.DB_SNS_PHOTO + L[i].slot) > 0;
  for (i = L.length; i--;) if (dbHas(null, C.DB_SNS_POST + L[i].slot)) return dbWipe(null, C.DB_SNS_POST + L[i].slot) > 0;
  return false;
}
// Once in every world: the saved map of older versions (it alone could be 30 times too long) and parts that belong to nothing go away
var DB_SW = null;
function dbSweep(most) {
  var C = PHONE_CONFIG, J = DB_SW, k, h, i, n = 0, gone = 0, m = String(C.DB_MAP);
  if (!J) {
    J = DB_SW = { i: 0, L: [], r: 0, a: 0, b: 0, end: dbRaw(null, "phone_db_v") === 1 }; if (J.end) return 0;
    k = dbGetP(null, m); if (typeof k === "string" && k) k.split(";").forEach(function (t) { J.L.push([m + ":" + t]); });
    J.L.push([m]);
    for (i = 0; i < C.SNS_MAX_POSTS; i++) J.L.push([C.DB_SNS_PHOTO + i, 1], [C.DB_SNS_POST + i, 1]);
    ["town", "town_own", "co_l", "eco_mkt", "eco_auc", "eco_news", "eco_mesh", "vm_list", "vm_mesh", C.DB_SNS_PAY].forEach(function (q) { J.L.push([q, 1]); });
  }
  while (!J.end && n < most && !(gone && most > 400)) {
    n += 17;
    if (J.i < J.L.length) {
      k = J.L[J.i++];
      if (!k[1]) { gone += dbWipe(null, k[0]); continue; }
      if (dbFind(null, k[0]) >= 0) continue;
      h = dbHead(null, k[0]);
      for (i = 1; i < 9; i++) [0, 1].forEach(function (two) { if (!(h && i < h[0] && !!two === h[1]) && dbHas(null, dbPart(k[0], two, i))) { dbSetP(null, dbPart(k[0], two, i), ""); gone++; } });
      continue;
    }
    gone += dbWipe(null, m + ":" + J.a + "," + J.b);          // not in the list: ring by ring, as far as RTP goes
    if (J.a < J.r) J.a += Math.abs(J.b) === J.r ? 1 : 2 * J.r; else if (J.b < J.r) { J.b++; J.a = -J.r; } else if (J.r < 50) { J.r++; J.a = J.b = -J.r; } else { J.end = true; dbSetP(null, "phone_db_v", 1); }
  }
  return gone;
}
function dbPart(k, two, i) { return k + (two ? "~~" : "~") + i; }
function dbHead(pid, k) { var v = dbRaw(pid, k), m = typeof v === "string" && v.slice(0, 2) === "~~" ? v.split("|", 2) : null; return m ? [+m[0].slice(2), m[1].charAt(0) === "_"] : null; }      // [parts, second place?] of what is saved now
function dbFind(pid, k) { for (var i = 0; i < DB_QUEUE.length; i++) if (DB_QUEUE[i].k === k && DB_QUEUE[i].pid === pid) return i; return -1; }
function dbPut(pid, k, v) {                                   // throws like the game when a short value is refused
  var i = dbFind(pid, k), long = typeof v === "string" && dbBytes(v) > dbLim(), n = DB_PARTS[pid + "|" + k] && dbHead(pid, k);
  if (i >= 0) DB_QUEUE.splice(i, 1);
  if (long) { DB_QUEUE.push({ pid: pid, k: k, v: v }); return; }
  dbCall(pid, k, v);
  if (n) { delete DB_PARTS[pid + "|" + k]; for (i = 1; i < n[0]; i++) dbCall(pid, dbPart(k, n[1], i), ""); }
}
function dbGet(pid, k) {
  var i = dbFind(pid, k), v = i >= 0 ? DB_QUEUE[i].v : dbRaw(pid, k), m, out, q;
  if (i >= 0 || typeof v !== "string" || v.slice(0, 2) !== "~~") return v;
  m = v.split("|", 2); out = v.slice(m[0].length + m[1].length + 2);
  for (i = 1; i < +m[0].slice(2); i++) {
    q = dbRaw(pid, dbPart(k, m[1].charAt(0) === "_", i));
    if (typeof q !== "string" || q.indexOf(m[1] + "|") !== 0) return null;      // not written to the end
    out += q.slice(m[1].length + 1);
  }
  DB_PARTS[pid + "|" + k] = i;
  return out;
}
function dbStep() {                                          // writes one part; false = nothing to do
  var J = DB_QUEUE[0], i, a, n, L, key, lim;
  if (!J) return false;
  key = J.pid + "|" + J.k;
  if (!J.parts) {
    lim = Math.min(J.lim || 1e9, dbLim()) - 24; L = [];
    for (i = a = n = 0; i < J.v.length; i++) { n += J.v.charCodeAt(i) > 127 ? 3 : 1; if (n > lim) { L.push(J.v.slice(a, i)); a = i; n = 3; } }
    L.push(J.v.slice(a)); J.parts = L; J.i = L.length; J.old = dbHead(J.pid, J.k); J.two = !!J.old && !J.old[1]; J.stamp = (J.two ? "_" : "") + (Date.now() % 1e8 * 100 + DB_STAMP++ % 100).toString(36);
  }
  i = --J.i;
  try { dbCall(J.pid, i ? dbPart(J.k, J.two, i) : J.k, (i ? "" : "~~" + J.parts.length + "|") + J.stamp + "|" + J.parts[i], J); }
  catch (e) {                                                // refused, but the code goes on: smaller parts for this one
    if (dbFull(e)) { DB_QUEUE.shift(); if (dbLow(J.k)) dbWipe(J.pid, J.k); else for (n = i + 1; n < J.parts.length; n++) dbSetP(J.pid, dbPart(J.k, J.two, n), ""); PHONE_ERRORS.push("save " + J.k + ": full"); return true; }
    J.lim = Math.min(J.lim || 1e9, dbLim()) * 0.6; J.parts = null;
    if (J.lim < 120) { DB_QUEUE.shift(); PHONE_ERRORS.push("save " + J.k + ": " + String(e && e.message || e)); }
    return true;
  }
  if (i) return true;
  DB_QUEUE.shift(); DB_PARTS[key] = J.parts.length;
  if (J.old) for (i = 1; i < J.old[0]; i++) dbSetP(J.pid, dbPart(J.k, J.old[1], i), "");
  return true;
}
function dbFlush() { if (!DB_SW || !DB_SW.end) dbSweep(200); for (var n = 0; n < PHONE_CONFIG.DB_PARTS_PER_TICK && !(n && camNearLimit()) && dbStep(); n++); }
function dbEnd(pid) {                                         // the player leaves (or the code ends: no pid): everything at once
  for (var i = DB_QUEUE.length, k = 0; i-- > 0;) { if (pid === undefined || DB_QUEUE[0].pid === pid) { var J = DB_QUEUE[0]; while (DB_QUEUE[0] === J && k++ < 2000) dbStep(); } else DB_QUEUE.push(DB_QUEUE.shift()); }
}
function dbCheck() {                                         // first thing in a tick: was the last one broken off?
  var D = DB_NOW, B = BIG_NOW, k;
  if (D) {
    DB_NOW = null;
    if (D.n > 120) { DB_LIM = Math.max(120, Math.floor(Math.min(dbLim(), D.n) * 0.6)); dbCall(null, "phone_db_part", DB_LIM); }
    else { if (D.J) DB_QUEUE.shift(); PHONE_ERRORS.push("save " + D.k + ": broken off"); }
    if (D.J) D.J.parts = null; else if (D.n > 120 && dbFind(D.pid, D.k) < 0) DB_QUEUE.push({ pid: D.pid, k: D.k, v: D.v });
  }
  if (B) { BIG_NOW = null; BIG_BAD[B[0]] = B[1]; PHONE_ERRORS.push(B[0] + ": too large " + B[1]); for (k in PPD) { PPD[k].hudDirty = true; PPD[k].hudPhotoKey = null; } }
}
// A call with something long. What broke off a tick once is not tried again: it throws instead, and the next best way is taken
function bigCall(name, size, fn) {
  if (size >= BIG_BAD[name]) throw new Error("too large for the game: " + size);
  BIG_NOW = [name, size];
  try { fn(); } catch (e) { BIG_NOW = null; throw e; }
  BIG_NOW = null;
}
function bigOpt(pid, key, v) { bigCall(key, JSON.stringify(v).length, function () { api.setClientOption(pid, key, v); }); }

function dbGetP(pid, k) { return psafe(function () { return dbGet(pid, k); }, null); }
function dbSetP(pid, k, v) { psafe(function () { dbPut(pid, k, v); }, null); }
function dbGetJSON(pid, k, def) {
  var raw = dbGetP(pid, k);
  if (raw && typeof raw === "object") return raw;
  if (typeof raw !== "string") return def;
  var v = null;
  try { v = JSON.parse(raw); } catch (e) { v = null; }
  return v === null || v === undefined ? def : v;
}

var APPS_VER = 3;                // 1 = Camera and Gallery, 2 = DM and Cash; the map moved to the store, 3 = Town Life
function defaultApps() {
  var out = [];
  for (var i = 0; i < APP_ORDER.length; i++) if (APP_REGISTRY[APP_ORDER[i]].defaultInstalled) out.push(APP_ORDER[i]);
  return out;
}

function loadPhoneData(pid) {
  var coins = dbGetP(pid, PHONE_CONFIG.DB_COINS);
  var chips = dbGetP(pid, PHONE_CONFIG.DB_CHIPS);
  var bank = dbGetP(pid, PHONE_CONFIG.DB_BANK);
  var apps = dbGetJSON(pid, PHONE_CONFIG.DB_APPS, null);
  var theme = dbGetP(pid, PHONE_CONFIG.DB_THEME);
  var lang = dbGetP(pid, PHONE_CONFIG.DB_LANG);
  var sound = dbGetP(pid, PHONE_CONFIG.DB_SOUND);
  var fresh = !apps || apps.length === undefined, appsVer = dbGetP(pid, PHONE_CONFIG.DB_APPS_VER) || 0;
  if (fresh) apps = defaultApps();
  apps = apps.filter(function (id) { return id !== "board" && (appsVer > 1 || id !== "map"); });      // the board app is gone, the map is sold in the store (its marks stay saved)
  for (var i = 0; i < APP_ORDER.length; i++) {            // core apps can never be missing
    var a = APP_REGISTRY[APP_ORDER[i]];
    // since: default apps that came later are added once to phones that already have a list
    if ((a.core || (!fresh && a.defaultInstalled && a.since > appsVer)) && apps.indexOf(a.id) < 0) apps.push(a.id);
  }
  var isNew = typeof coins !== "number";
  PPD[pid] = {
    _coins: isNew ? PHONE_CONFIG.START_COINS : coins,
    chips: typeof chips === "number" ? chips : 0,
    bank: typeof bank === "number" ? bank : 0,
    apps: apps,
    theme: typeof theme === "string" ? theme : THEMES[0].color,
    frame: frameDef(dbGetP(pid, PHONE_CONFIG.DB_FRAME)).id,
    sound: sound !== false,
    lang: (lang === "en" || lang === "jp") ? lang : PHONE_CONFIG.DEFAULT_LANG,
    stats: dbGetJSON(pid, PHONE_CONFIG.DB_STATS, {}),
    stocks: dbGetJSON(pid, PHONE_CONFIG.DB_STOCKS, {}),
    mail: dbGetJSON(pid, PHONE_CONFIG.DB_MAIL, []),
    pid: pid, dirty: isNew, hudDirty: true, lastClick: 0
  };
  // d.coins always goes through PHONE_HOOKS (another script can own the wallet)
  Object.defineProperty(PPD[pid], "coins", {
    get: function () { return PHONE_HOOKS.getCoins(pid); },
    set: function (v) { PHONE_HOOKS.setCoins(pid, v); }
  });
  walletStart(pid);
  return PPD[pid];
}
function PD(pid) { return PPD[pid] || loadPhoneData(pid); }

function savePhoneData(pid) {
  var d = PPD[pid];
  if (!d) return;
  if (PHONE_HOOKS.ownsCoins) dbSetP(pid, PHONE_CONFIG.DB_COINS, Math.floor(d._coins));
  dbSetP(pid, PHONE_CONFIG.DB_BANK, Math.floor(d.bank));
  dbSetP(pid, PHONE_CONFIG.DB_APPS, JSON.stringify(d.apps));
  dbSetP(pid, PHONE_CONFIG.DB_APPS_VER, APPS_VER);
  dbSetP(pid, PHONE_CONFIG.DB_THEME, d.theme);
  dbSetP(pid, PHONE_CONFIG.DB_FRAME, d.frame);
  dbSetP(pid, PHONE_CONFIG.DB_SOUND, !!d.sound);
  dbSetP(pid, PHONE_CONFIG.DB_STATS, JSON.stringify(d.stats));
  dbSetP(pid, PHONE_CONFIG.DB_STOCKS, JSON.stringify(d.stocks));
  dbSetP(pid, PHONE_CONFIG.DB_MAIL, JSON.stringify(d.mail));
  if (PHONE_HOOKS.ownsCoins) dbSetP(pid, PHONE_CONFIG.DB_LANG, d.lang);
  d.dirty = false;
}
function markDirty(pid) { var d = PPD[pid]; if (d) { d.dirty = true; d.hudDirty = true; } }

var _phoneDbFlush = 0;
function flushPhoneData(now) {
  if (now - _phoneDbFlush < PHONE_CONFIG.DB_FLUSH_MS) return;
  _phoneDbFlush = now;
  for (var k in PPD) if (PPD[k].dirty) savePhoneData(PPD[k].pid);
}

// ---- Wallet ------------------------------------------------------------------------
// The Coins of the phone are its own money. In an older version the wallet was the Gold Coin item: the phone money from
// before that (bank, chips, stocks) was put away and comes back once
function walletStart(pid) {
  var d = PPD[pid], old = dbGetJSON(pid, PHONE_CONFIG.DB_COIN_OLD, null);
  if (!old || old.back) return;
  old.back = true;
  dbSetP(pid, PHONE_CONFIG.DB_COIN_OLD, JSON.stringify(old));
  d.bank += old.bank || 0;
  PHONE_HOOKS.setChips(pid, PHONE_HOOKS.getChips(pid) + (old.chips || 0));
  for (var s in old.stocks) if (!d.stocks[s] || !d.stocks[s].q) d.stocks[s] = old.stocks[s];
  savePhoneData(pid);
  d.coinNews = true;
}
function walletNews(pid) {
  if (!PD(pid).coinNews) return;
  PD(pid).coinNews = false;
  pmsg(pid, tl(pid, "[PHONE] The phone has its own money again: Gold Coins of the marketplace are separate. The app Cash turns diamonds and other resources into Coins.",
    "[スマホ] スマホのお金は、SMPマーケットのゴールドコインとは別になりました。ダイヤなどの資源は「換金」アプリでコインに換えられます。"), "#ffd040");
}

// ---- Statistics (STATS app) -------------------------------------------------------
// earned: Coins won / gained   plays / wins: casino games   maxWin   spent: purchases
function statAdd(pid, key, v) { var s = PD(pid).stats; s[key] = (s[key] || 0) + v; markDirty(pid); if (key === "earned") ecoHold(pid, v); }      // ecoHold: a loan is paid back from what is earned
function statMax(pid, key, v) { var s = PD(pid).stats; if (!(s[key] >= v)) { s[key] = v; markDirty(pid); } }
// one casino game ended: bet taken, payout given (0 = lost)
function statGame(pid, bet, payout) {
  statAdd(pid, "plays", 1);
  if (payout > bet) { statAdd(pid, "wins", 1); statMax(pid, "maxWin", payout - bet); }
  if (payout > 0) statAdd(pid, "earned", payout);
  statAdd(pid, "bet", bet);
}

// ---- Server-wide data (memory; resets when the world code restarts) ---------
var SERVER_DATA = {
  jackpot: PHONE_CONFIG.JACKPOT_START
};

// Hooks so other scripts can plug in their own values
var PHONE_HOOKS = {
  ownsCoins: true,
  getLang: function (pid) { return PPD[pid] ? PPD[pid].lang : PHONE_CONFIG.DEFAULT_LANG; },
  setLang: function (pid, l) { PD(pid).lang = l; markDirty(pid); },
  getCoins: function (pid) { return PD(pid)._coins; },
  setCoins: function (pid, v) { PD(pid)._coins = Math.max(0, Math.floor(v)) || 0; markDirty(pid); },
  getJackpot: function () { return SERVER_DATA.jackpot; },
  getChips: function (pid) { var c = dbGetP(pid, PHONE_CONFIG.DB_CHIPS); return typeof c === "number" ? c : PD(pid).chips; },
  setChips: function (pid, v) { PD(pid).chips = Math.floor(v); dbSetP(pid, PHONE_CONFIG.DB_CHIPS, Math.floor(v)); markDirty(pid); }
};

function vipRank(pid) {
  var d = PD(pid);
  var total = d.coins + d.bank + PHONE_HOOKS.getChips(pid);
  var r = PHONE_CONFIG.VIP_RANKS[0].name;
  for (var i = 0; i < PHONE_CONFIG.VIP_RANKS.length; i++) if (total >= PHONE_CONFIG.VIP_RANKS[i].min) r = PHONE_CONFIG.VIP_RANKS[i].name;
  return r;
}
