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
  MAX_LABELS: 26,                 // name tag labels per screen
  LABELS: false,                  // name tag labels for new players (each player: Settings > Text)
  LABEL_K: 0.005,                 // blocks per font px (guess: fit it with /phone_text)
  LABEL_UP: 0.455,                // blocks from the mesh up to its name tag (measured in game screenshots)
  LABEL_RISE: 0.42,               // and this part of its letter height more: big words stood too high (measured: clock 0.061, small words 0.02)
  LABEL_BRIGHT: 1,                // name tags are as bright as in the sun, also in the shade and at night (minLighting; null = like the world)
  SHORT_PROMPT: "OK",             // a button with a word on it says only this next to the crosshair: the long text covered the buttons beside it (null = the long text)
  LABEL_FRONT: 0.05,              // the text stands this far in front of its button, on the line to the eyes
  HUD_TEXT: false,                // text at the side of the screen (app, coins, list of the buttons). false = off, the phone shows what one needs (each player: /phone_hud on | off)
  DB_HUD_TEXT: "phone_hud_text",
  HUD_COLORS: true,               // colored right HUD
  VIS_REFRESH_PER_TICK: 4,        // meshes per tick that get 'visible for the owner' sent again, until all of them had it twice
  VIS_REFRESH_IDLE: 5,            // afterwards one mesh every ... ticks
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
  CAM_REAL_MOBS: 3,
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
  SLICE_MS: 6,                    // the same for saving photos and videos
  CAM_GRAIN: 0.05,                // blocks differ in brightness by this much (0 = flat areas)
  CAM_PHONE_SIZE: 1.2,            // the phone looks this much bigger while the camera is open (at DISTANCE 1.15): bigger finder, wider photo
  CAM_PALETTE: 64,                // colors per saved photo (at most 64)
  CAM_MAX_PHOTOS: 8,              // photos kept per player
  // REAL VIDEO (03_movie.js): the game plays the video in full screen
  CAM_TRACK_MS: 100,              // where the camera and everybody is: one note every ... ms
  CAM_MOVIE_LEAD_MS: 100,         // people are sent this much ahead, because they reach the player later than the camera
  CAM_MOVIE_FLOW: "smooth",       // a real video is: "frames" = real photos one after another, "smooth" = one flight without steps (each player: button O, /video_play)
  CAM_MOVIE_FPS: 10,              // real photos per second in "frames" (the track has 10)
  DB_MOVIE_FLOW: "phone_movie_flow",
  CAM_MOVIE_HAND: 1,              // a real video looks filmed by hand: how much the picture moves (0 = not at all, 2 = twice as much)
  CAM_MOVIE_SOUND: 0.35,          // steps in a real video, how loud (0 = none). Also off with SOUND: OFF in Settings
  CAM_MOVIE_WALK: true,           // arms and legs move (api.animateEntity)
  // VIDEO (03_video.js): the picture on the phone, a row of small photos
  CAM_VIDEO_SECONDS: 8,           // longest video (2 - 12)
  CAM_VIDEO_INTERVAL_MS: 250,     // time between two frames: 4 per second
  CAM_VIDEO_COLS: 36,             // pixels per frame: 36 x 24 = 864 rays, a quarter of a photo
  CAM_VIDEO_ROWS: 24,
  CAM_VIDEO_RANGE: 48,            // farthest block a video can show
  CAM_VIDEO_PIXELS_PER_TICK: 110, // a frame takes about 8 ticks; the rest is calculated while the player watches the video in full screen
  CAM_VIDEO_READS_PER_TICK: 1800, // brakes for one tick, like CAM_READS_PER_TICK and CAM_MS_PER_TICK
  CAM_VIDEO_MS_PER_TICK: 8,
  CAM_MAX_VIDEOS: 4,              // videos kept per player
  CAM_SLIDE_MS: 1000,             // SLIDESHOW: time for each photo
  CAM_SLIDE_MAX: 6,               // and most photos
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
  CAM_SOUND_COUNT: "wood1",       // timer, start and end of a video: a soft knock, no beep
  CAM_SOUND_FOCUS: "uiClick",

  // ---- Data -----------------------------------------------------------------
  DB_PHOTO: "phone_photo_",       // + 0 ... 7: one photo each (03_camera_engine.js)
  DB_VIDEO: "phone_video_",       // + 0 ... 3: one video each (03_video.js)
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
  START_COINS: 1000,              // only without COIN_ITEM
  COIN_ITEM: "Gold Coin",         // the wallet of the phone = this item in the inventory (the Gold Coins of the SMP marketplace). "" = money of the phone only
  COIN_KEEP_OLD: false,           // true: phone money from before COIN_ITEM is paid into the bank of the phone (as real Gold Coins!)
  DB_COIN_OLD: "phone_coins_old", // that old money, kept as a backup
  DB_COIN_OWED: "phone_coins_owed",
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
  MAP_MEMORY: true,               // the map remembers where players have been, for everybody in this world (one color per 16 x 16 blocks)
  MAP_MEMORY_NEAR: 4,             // so many fields around a walking player
  MAP_MEMORY_READS: 150,          // api.getBlock calls per tick for it, all players together
  MAP_MEMORY_TILES: 60,           // saved pieces of 512 x 512 blocks, the oldest goes first
  MAP_SAVE_MS: 5000,              // one changed piece is saved this often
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
  SNS_MAX_VIDEOS: 15,             // posts with a video: the oldest one goes when there are more
  SNS_REAL_MS: 180000,            // longest look at real pictures of posts without a button (the phone opens again)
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
  SNS_REAL_AFTER_POST: true,      // a photo / video that was just posted is shown for real at once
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
  PANEL: "#2b2d34", GREEN: "#25a04a", ORANGE: "#e07a10", BLUE: "#0a6cf0", RED: "#d8302a",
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
function pEnt(pid, id, key, v) { psafe(function () { api.setOtherEntitySetting(pid, id, key, v); }, null); }
function pOpt(pid, key, v) { psafe(function () { api.setClientOption(pid, key, v); }, null); }
function psafe(fn, fallback) {
  try { return fn(); } catch (e) {
    PHONE_ERRORS.push(String(e && e.message || e));
    if (PHONE_ERRORS.length > 10) PHONE_ERRORS.shift();
    if (typeof PHONE_DEBUG === "function") PHONE_DEBUG(e);
    return fallback;
  }
}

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
function pmsg(pid, text, color) { psafe(function () { api.sendMessage(pid, text, { color: color || "#9fd8ff" }); }, null); }
function pname(pid) { return psafe(function () { return api.getEntityName(pid); }, "Player") || "Player"; }
function onlineIds() { return psafe(function () { return api.getPlayerIds(); }, []) || []; }
// notification sound (Settings: sound ON / OFF)
function pSound(pid, kind) {
  if (!PD(pid).sound) return;
  psafe(function () { api.playSound(pid, PHONE_CONFIG.SOUND_NOTIFY, kind === "big" ? 0.8 : 0.5, kind === "big" ? 1.3 : 1); }, null);
}

// ---- Player data -----------------------------------------------------------
var PPD = {};

// ---- Saving. The game breaks off the whole tick when a value is too large ("InternalError: Argument too large"; try / catch does not see it).
// Long texts are cut into parts of DB_PART bytes, written at the end of the ticks. When a tick was broken off all the same, the parts get smaller.
// First part: "~~<number of parts>|<stamp>|text", the others under key~1, key~2 ...: "<stamp>|text". pid null = saved for the world
var DB_LIM = 0, DB_NOW = null, DB_QUEUE = [], DB_PARTS = {}, DB_STAMP = 0;
var BIG_NOW = null, BIG_BAD = {};                             // other long things (text at the side, camera path, text field): name -> size that broke a tick
function dbRaw(pid, k) { return psafe(function () { return pid === null ? api.getLobbyDbValue(k) : api.getPlayerDbValue(pid, k); }, null); }
function dbBytes(s) { var n = s.length, i; for (i = 0; i < s.length; i++) if (s.charCodeAt(i) > 127) n += 2; return n; }
function dbLim() { if (!DB_LIM) { var v = dbRaw(null, "phone_db_part"); DB_LIM = v >= 120 && v < PHONE_CONFIG.DB_PART ? v : PHONE_CONFIG.DB_PART; } return DB_LIM; }
function dbCall(pid, k, v, J) {                               // DB_NOW is still there in the next tick when this one was broken off
  DB_NOW = { pid: pid, k: k, v: v, J: J, n: typeof v === "string" ? dbBytes(v) : 0 };
  try { if (pid === null) api.setLobbyDbValue(k, v); else api.setPlayerDbValue(pid, k, v); }
  catch (e) { DB_NOW = null; throw e; }
  DB_NOW = null;
}
function dbFind(pid, k) { for (var i = 0; i < DB_QUEUE.length; i++) if (DB_QUEUE[i].k === k && DB_QUEUE[i].pid === pid) return i; return -1; }
function dbPut(pid, k, v) {                                   // throws like the game when a short value is refused
  var i = dbFind(pid, k), long = typeof v === "string" && dbBytes(v) > dbLim(), n = DB_PARTS[pid + "|" + k];
  if (i >= 0) DB_QUEUE.splice(i, 1);
  if (long) { DB_QUEUE.push({ pid: pid, k: k, v: v }); return; }
  dbCall(pid, k, v);
  if (n) { delete DB_PARTS[pid + "|" + k]; for (i = 1; i < n; i++) dbCall(pid, k + "~" + i, ""); }
}
function dbGet(pid, k) {
  var i = dbFind(pid, k), v = i >= 0 ? DB_QUEUE[i].v : dbRaw(pid, k), m, out, q;
  if (i >= 0 || typeof v !== "string" || v.slice(0, 2) !== "~~") return v;
  m = v.split("|", 2); out = v.slice(m[0].length + m[1].length + 2);
  for (i = 1; i < +m[0].slice(2); i++) {
    q = dbRaw(pid, k + "~" + i);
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
    L.push(J.v.slice(a)); J.parts = L; J.i = L.length; J.stamp = (Date.now() % 1e8 * 100 + DB_STAMP++ % 100).toString(36);
  }
  i = --J.i;
  try { dbCall(J.pid, i ? J.k + "~" + i : J.k, (i ? "" : "~~" + J.parts.length + "|") + J.stamp + "|" + J.parts[i], J); }
  catch (e) {                                                // refused, but the code goes on: smaller parts for this one
    J.lim = Math.min(J.lim || 1e9, dbLim()) * 0.6; J.parts = null;
    if (J.lim < 120) { DB_QUEUE.shift(); PHONE_ERRORS.push("save " + J.k + ": " + String(e && e.message || e)); }
    return true;
  }
  if (i) return true;
  DB_QUEUE.shift(); L = J.parts.length; n = DB_PARTS[key] || 0; DB_PARTS[key] = L;
  for (i = L; i < n; i++) dbSetP(J.pid, J.k + "~" + i, "");
  return true;
}
function dbFlush() { for (var n = 0; n < PHONE_CONFIG.DB_PARTS_PER_TICK && !(n && camNearLimit()) && dbStep(); n++); }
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

var APPS_VER = 1;                // 1 = Camera and Gallery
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
  apps = apps.filter(function (id) { return id !== "board"; });      // the board app is gone, older phones still have it in their list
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
// COIN_ITEM: the Coins of the phone ARE the item in the inventory. The SMP marketplace pays and takes the same item,
// so both always show the same number. Without the item functions (or with COIN_ITEM "") the phone has its own money.
var COIN_REFUSED = false, COIN_ENDLESS = 1000000;         // endless: creative mode, the game answers with a negative number
function coinCount(pid) {                                  // items in the inventory, null = no link
  if (!PHONE_CONFIG.COIN_ITEM || COIN_REFUSED) return null;
  try {
    var n = api.getInventoryItemAmount(pid, PHONE_CONFIG.COIN_ITEM);
    if (typeof n === "number" && isFinite(n)) return n < 0 ? COIN_ENDLESS : Math.floor(n);
    throw new Error("no number: " + n);
  } catch (e) {
    if (onlineIds().map(String).indexOf(String(pid)) < 0) return 0;      // just left: that is no reason to stop
    COIN_REFUSED = true;
    PHONE_ERRORS.push("coins " + PHONE_CONFIG.COIN_ITEM + ": " + String(e && e.message || e));
    return null;
  }
}
function coinLinked(pid) { return coinCount(pid) !== null; }
function walletGet(pid) {
  var d = PPD[pid], n = d ? coinCount(pid) : 0;
  return n === null ? d._coins : Math.max(0, n - (d && d.coinOwed || 0));
}
function walletSet(pid, v) {
  var d = PPD[pid], had = d ? coinCount(pid) : 0;
  if (!d) return;
  if (had === null) { d._coins = v; markDirty(pid); return; }
  v = Math.max(0, Math.floor(v)) || 0;
  var endless = psafe(function () { return api.getInventoryItemAmount(pid, PHONE_CONFIG.COIN_ITEM) < 0; }, false);
  if (!endless && v !== had) {
    if (v > had) psafe(function () { api.giveItem(pid, PHONE_CONFIG.COIN_ITEM, v - had); }, null);
    else psafe(function () { api.removeItemName(pid, PHONE_CONFIG.COIN_ITEM, had - v); }, null);
    var now = coinCount(pid);
    if (now === null) now = v;
    if (now < v) {                                         // no room in the inventory: nothing gets lost
      d.bank += v - now;
      pmsg(pid, tl(pid, "[BANK] Your inventory is full: " + pfmt(v - now) + " Coins went to the bank.", "[銀行] 持ち物がいっぱいなので、" + pfmt(v - now) + "コインは銀行に入れました。"), "#ffd040");
    }
    var owed = Math.max(0, now - v);                       // the game did not take them: they stay marked as spent
    if (owed !== (d.coinOwed || 0)) { d.coinOwed = owed; dbSetP(pid, PHONE_CONFIG.DB_COIN_OWED, owed); }
  }
  d.coinSeen = walletGet(pid);
  markDirty(pid);
}
// First join with COIN_ITEM: money that only existed in the phone does not turn into real Gold Coins. It is kept in DB_COIN_OLD
function walletStart(pid) {
  var d = PPD[pid];
  if (!coinLinked(pid)) return;
  d.coinOwed = Math.max(0, dbGetP(pid, PHONE_CONFIG.DB_COIN_OWED) || 0);
  var old = dbGetJSON(pid, PHONE_CONFIG.DB_COIN_OLD, null), chips = PHONE_HOOKS.getChips(pid);
  if (!old) {
    var fresh = typeof dbGetP(pid, PHONE_CONFIG.DB_COINS) !== "number";
    old = { coins: fresh ? 0 : Math.floor(d._coins), bank: d.bank, chips: chips, stocks: d.stocks, back: false };
    dbSetP(pid, PHONE_CONFIG.DB_COIN_OLD, JSON.stringify(old));
    if (dbGetJSON(pid, PHONE_CONFIG.DB_COIN_OLD, null)) {  // only when the backup is really there
      d.bank = 0; d.stocks = {}; PHONE_HOOKS.setChips(pid, 0);
      d.dirty = true;
      if (old.coins + old.bank + old.chips > 0 && !PHONE_CONFIG.COIN_KEEP_OLD) d.coinNews = true;
    }
  }
  if (PHONE_CONFIG.COIN_KEEP_OLD && !old.back) {
    old.back = true;
    dbSetP(pid, PHONE_CONFIG.DB_COIN_OLD, JSON.stringify(old));
    d.bank += old.coins + old.bank;
    PHONE_HOOKS.setChips(pid, PHONE_HOOKS.getChips(pid) + old.chips);
    for (var s in old.stocks) if (!d.stocks[s] || !d.stocks[s].q) d.stocks[s] = old.stocks[s];
    d.dirty = true;
  }
  d.coinSeen = walletGet(pid);
}
function walletNews(pid) {
  if (!PD(pid).coinNews) return;
  PD(pid).coinNews = false;
  pmsg(pid, tl(pid, "[PHONE] Your wallet is now the " + PHONE_CONFIG.COIN_ITEM + " item in your inventory, like in the marketplace. The old phone money was put away: bank, chips and stocks start at 0.",
    "[スマホ] 財布が、持ち物の " + PHONE_CONFIG.COIN_ITEM + " (ゴールドコイン) と同じになりました。前のスマホ専用のお金は保管され、銀行・チップ・株は 0 から始まります。"), "#ffd040");
}
// Coins changed outside of the phone (marketplace, dropped, picked up): show the new number
var COIN_SCREENS = { bank: true, blozon: true, store: true };
function walletTick() {
  for (var k in PPD) {
    var d = PPD[k], n = walletGet(d.pid);
    if (d.coinSeen === undefined) d.coinSeen = n;
    if (n === d.coinSeen) continue;
    d.coinSeen = n; d.hudDirty = true;
    var ph = PHONES[d.pid];
    if (ph && COIN_SCREENS[ph.app] && !ph.timers.length) phoneRenderApp(ph);
  }
}

// ---- Statistics (STATS app) -------------------------------------------------------
// earned: Coins won / gained   plays / wins: casino games   maxWin   spent: purchases
function statAdd(pid, key, v) { var s = PD(pid).stats; s[key] = (s[key] || 0) + v; markDirty(pid); }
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
  getCoins: function (pid) { return walletGet(pid); },
  setCoins: function (pid, v) { walletSet(pid, v); },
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
