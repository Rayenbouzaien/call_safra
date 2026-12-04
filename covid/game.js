const canvas = document.getElementById("game");
let ctx = canvas.getContext("2d");
const mainCtx = ctx;

const W = canvas.width;
const H = canvas.height;
const GROUND = 440;

// --------------------------------------------------
// PIXEL-ART RENDERING
// The whole world is drawn onto a small canvas (1 pixel = PX screen pixels),
// squeezed into a limited palette with ordered dithering, then scaled up
// with no smoothing. ASCII text is drawn afterwards at full size so it
// stays readable.
// --------------------------------------------------
const PX = 3;
const LW = Math.ceil(W / PX);
const LH = Math.ceil(H / PX);
const lowCanvas = document.createElement("canvas");
lowCanvas.width = LW;
lowCanvas.height = LH;
const lowCtx = lowCanvas.getContext("2d", { willReadFrequently: true });

const PALETTE = [
    "#0b1220", "#16263a", "#1d3f45", "#12403b", "#1f6b5e", "#2f8f7a", "#4fb596", "#7fd6b0", "#b3ecd0", "#e4fff3", "#ffffff",
    "#233f4a", "#3d4757", "#566176", "#7b8aa0", "#a9bacb", "#d3dfe8",
    "#1a5fb4", "#2d7fa3", "#5baacb", "#79cde8", "#b8e8f7",
    "#7ac943", "#b8ff4d", "#3fa34d", "#c8f7cf", "#e6ffc2",
    "#c01c28", "#e5484d", "#ff5a5a", "#ffb3a7",
    "#d9822b", "#ff9a3c", "#ffd29a", "#f2c200", "#ffe66d",
    "#40236f", "#6541a5", "#8e5bd9", "#b28aff", "#dccaff",
    "#3a3a4a", "#8a5a2b", "#f1d9a8",
    "#1b2352", "#e8362d", "#f6efdc", "#ffd23f"
].map(function(h) {
    return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
});

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const paletteCache = new Int16Array(1 << 18).fill(-1);

function nearestPalette(r, g, b) {
    let best = 0, bestD = Infinity;
    for (let i = 0; i < PALETTE.length; i++) {
        const p = PALETTE[i];
        const dr = r - p[0], dg = g - p[1], db = b - p[2];
        const d = dr * dr * 2 + dg * dg * 4 + db * db * 3;
        if (d < bestD) { bestD = d; best = i; }
    }
    return best;
}

function quantizeLowRes() {
    const img = lowCtx.getImageData(0, 0, LW, LH);
    const d = img.data;
    for (let i = 0, p = 0; i < d.length; i += 4, p++) {
        const x = p % LW, y = (p / LW) | 0;
        const bias = (BAYER[(y & 3) * 4 + (x & 3)] - 7.5) * 0.8;
        let r = d[i] + bias, g = d[i + 1] + bias, b = d[i + 2] + bias;
        r = r < 0 ? 0 : r > 255 ? 255 : r | 0;
        g = g < 0 ? 0 : g > 255 ? 255 : g | 0;
        b = b < 0 ? 0 : b > 255 ? 255 : b | 0;
        const key = ((r >> 2) << 12) | ((g >> 2) << 6) | (b >> 2);
        let k = paletteCache[key];
        if (k < 0) { k = nearestPalette(r, g, b); paletteCache[key] = k; }
        const c = PALETTE[k];
        d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
    }
    lowCtx.putImageData(img, 0, 0);
}

// ASCII text is queued while drawing the low-res frame, then written on top.
const textQueue = [];
const lowFillText = lowCtx.fillText.bind(lowCtx);
lowCtx.fillText = function(t, x, y) {
    if (/^[\x20-\x7e]*$/.test(t)) {
        textQueue.push({
            t: t, x: x, y: y,
            font: lowCtx.font, fill: lowCtx.fillStyle,
            align: lowCtx.textAlign, alpha: lowCtx.globalAlpha
        });
    } else {
        lowFillText(t, x, y); // emoji etc. get pixelated with the world
    }
};

function presentPixelFrame() {
    ctx = mainCtx;
    quantizeLowRes();
    mainCtx.imageSmoothingEnabled = false;
    mainCtx.drawImage(lowCanvas, 0, 0, W, H);

    // CRT scanlines
    mainCtx.fillStyle = "rgba(0,0,0,0.07)";
    for (let y = 2; y < H; y += PX) mainCtx.fillRect(0, y, W, 1);

    mainCtx.textBaseline = "alphabetic";
    for (const q of textQueue) {
        mainCtx.save();
        mainCtx.globalAlpha = q.alpha;
        mainCtx.font = q.font.replace(/(\d+(?:\.\d+)?px)\s.*$/, '$1 "Courier New", Courier, monospace');
        mainCtx.textAlign = q.align;
        mainCtx.fillStyle = q.fill;
        mainCtx.fillText(q.t, q.x, q.y);
        mainCtx.restore();
    }
    textQueue.length = 0;
}

// Trampoline + HTML ladder settings
const TRAMP_H = 22;          // trampoline button height
const TRAMP_JUMP = -950;     // jump speed on the trampoline (normal jump is -620)
const LADDER_W = 52;         // ladder width
const CLIMB_SPEED = 150;     // climbing speed

const trampolineEl = document.getElementById("trampoline");
const ladderEl = document.getElementById("ladder");
const overlayEl = document.getElementById("overlay");
const messageEl = document.getElementById("message");

const player = {
    x: 35,
    y: GROUND - 38,
    w: 36,
    h: 38,
    vx: 0,
    vy: 0,
    speed: 260,
    jump: -620,
    grounded: true,
    direction: 1
};

let keys = {};
let currentLevel = 0;
let platforms = [];
let iceZones = [];
let door = { x: 825, y: 350, w: 48, h: 90 };

let trampoline = null;   // {x, w}: an HTML <button> that launches Pingu
let ladder = null;       // {x, top, w}: an HTML <ul> Pingu can climb
let climbing = false;
let checkPlatforms = []; // platforms switched on/off by <input type="checkbox">
let bridge = null;       // bridge whose length is set by <input type="range">
let stairs = null;       // staircase whose step heights come from an <ol> list order

let gravMul = 1, gravTimer = 0;      // syringe gravity effect
let sliderPlats = [];                // platforms moved by <input type="range">
let ambulance = null;                // moving vehicle carrying the trampoline
const AMB_H = 44;
let chkGroups = [];                  // checkboxes that switch several platforms at once
let walls = [];                      // solid wall rectangles (the box in level 10)
let pickups = [];     // syringe items + the missing ladder <li>
let turrets = [], viruses = [], sneezeClouds = [], droplets = [], signs = [];
let pwBubble = null, pwInput = null; // password text bubble above Pingu

// Real COVID-19 facts shown under the title, one per level.
const COVID_FACTS = [
    "\u201Ccorona\u201D means \u201Ccrown\u201D in Latin. The virus is named after the crown-like spikes on its surface.",
    "The virus is called SARS-CoV-2. The disease it causes is COVID-19: CO = corona, VI = virus, D = disease, 19 = year 2019.",
    "The WHO declared COVID-19 a pandemic on March 11, 2020.",
    "Masks help block the tiny droplets and aerosols we release when we breathe, talk, cough or sneeze.",
    "Washing your hands for 20 seconds with soap breaks apart the virus's fatty outer shell.",
    "Social distancing: staying about 1.5-2 metres apart cut down how much virus could pass between people.",
    "Many people lost their sense of smell or taste with COVID-19, and for most it came back.",
    "The first COVID-19 vaccines were authorized in December 2020, less than a year after the virus was identified.",
    "In 2020 millions of people learned to say \u201CYou're on mute!\u201D in video calls.",
    "Flattening the curve meant slowing infections so hospitals would not be overwhelmed all at once.",
    "During lockdowns, baking sourdough bread became a worldwide hobby and flour was hard to find."
];

const STEP_NAMES = ["covid", "will", "kill", "you"];

let deadTimer = 0;
let transitionPhase = "";
let transitionTimer = 0;
let animationFrame = 0;
let lastTime = 0;
let gameFinished = false;
let deaths = 0;

// The story shell embeds this page in an <iframe>. These messages are the
// only bridge: level changes, infections, and the final win.
function postStory(event, detail) {
    if (window.parent === window) return;
    try {
        window.parent.postMessage(
            Object.assign({ type: "hoot:covid", event: event }, detail || {}),
            window.location.origin
        );
    } catch (e) {
        // Standalone play still works when there is no parent to tell.
    }
}

// --------------------------------------------------
// LEVEL DATA
// Every level showcases one HTML tag. The last level combines them all.
// --------------------------------------------------

const oldLevels = [
    // ---------- LEVEL 1: <button> ----------
    {
        name: "The Button",
        title: "LEVEL 1 - THE <BUTTON>",
        hint: "The ice is too wide! Stand on the trampoline button and jump to bounce high.",
        trampoline: { x: 70, w: 80 },
        platforms: [
            { x: 300, y: 230, w: 160, h: 18 },
            { x: 520, y: 300, w: 100, h: 18 },
            { x: 670, y: 360, w: 100, h: 18 }
        ],
        ice: [
            { x: 190, w: 550 }
        ]
    },

    // ---------- LEVEL 2: <ul> / <li> ----------
    {
        name: "The List Ladder",
        title: "LEVEL 2 - THE <UL> LADDER",
        hint: "The <ul> ladder is broken! Find the missing <li> rung, then climb with \u2191.",
        ladder: { x: 115, top: 190, broken: true },
        pickup: { x: 180, y: GROUND - 30 },
        platforms: [
            { x: 100, y: 190, w: 200, h: 18 },
            { x: 350, y: 250, w: 100, h: 18 },
            { x: 500, y: 310, w: 100, h: 18 },
            { x: 650, y: 370, w: 120, h: 18 }
        ],
        ice: [
            { x: 210, w: 560 }
        ]
    },

    // ---------- LEVEL 3: <input type="checkbox"> ----------
    {
        name: "The Checkbox",
        title: "LEVEL 3 - THE CHECKBOX",
        hint: "There is a gap in the path. Tick the checkbox to make a platform appear!",
        platforms: [
            { x: 150, y: 350, w: 110, h: 18 },
            { x: 540, y: 350, w: 100, h: 18 },
            { x: 680, y: 350, w: 100, h: 18 }
        ],
        ice: [
            { x: 130, w: 610 }
        ],
        checks: [
            { x: 340, y: 350, w: 100 }
        ]
    },

    // ---------- LEVEL 4: <input type="range"> ----------
    {
        name: "The Slider Bridge",
        title: "LEVEL 4 - THE SLIDER BRIDGE",
        hint: "Drag the slider to build a bridge across the gap!",
        platforms: [
            { x: 150, y: 350, w: 110, h: 18 },
            { x: 580, y: 300, w: 110, h: 18 },
            { x: 730, y: 350, w: 110, h: 18 }
        ],
        ice: [
            { x: 130, w: 660 }
        ],
        bridge: { x: 260, y: 350, max: 300, step: 10 }
    },

    // ---------- LEVEL 5: <ol> ----------
    {
        name: "The Numbered List",
        title: "LEVEL 5 - THE NUMBERED LIST",
        hint: "The stairs are out of order! Sort the <ol> from Tiny to Tall (drag items or use \u25B2 \u25BC).",
        platforms: [],
        ice: [
            { x: 200, w: 500 }
        ],
        stairs: { x: 250, step: 90, w: 70, tops: [390, 330, 270, 210], order: [2, 0, 3, 1] }
    },

    // ---------- LEVEL 6: syringes ----------
    {
        name: "The Syringes",
        hint: "Stand on a syringe button and press E (or click it) to pop out a syringe, then catch it. LOW gravity reaches the exit ledge, HIGH gravity keeps you under the icicles.",
        syringeBtns: [{ kind: "low", x: 70, w: 44 }, { kind: "high", x: 122, w: 44 }],
        door: { x: 835, y: 90 },
        platforms: [
            { x: 190, y: 400, w: 60, h: 18 },
            { x: 310, y: 400, w: 60, h: 18 },
            { x: 430, y: 400, w: 60, h: 18 },
            { x: 540, y: 400, w: 80, h: 18 },
            { x: 650, y: 320, w: 80, h: 18 },
            { x: 790, y: 180, w: 110, h: 18 }
        ],
        ice: [{ x: 170, w: 600 }],
        sneezeClouds: [{ x: 180, y: 200, w: 310, h: 65 }]
    },

    // ---------- LEVEL 7: password door ----------
    {
        name: "The Password",
        hint: "The door is locked! Walk next to it, press ENTER and type the password. Read the sign on the way.",
        door: { x: 825, y: 350, locked: true, password: "noot" },
        platforms: [
            { x: 150, y: 360, w: 100, h: 18 },
            { x: 310, y: 320, w: 100, h: 18 },
            { x: 470, y: 360, w: 100, h: 18 },
            { x: 630, y: 380, w: 80, h: 18 }
        ],
        ice: [{ x: 130, w: 620 }],
        signs: [{ x: 330, y: 320, lines: ["Pingu says:", "N _ _ T"] }]
    },

    // ---------- LEVEL 8: turret ----------
    {
        name: "The Turret",
        hint: "A turret shoots viruses along the floor! Jump over them or hide on the platform.",
        door: { x: 760, y: 350 },
        platforms: [{ x: 350, y: 370, w: 100, h: 18 }],
        ice: [{ x: 300, w: 200 }],
        turrets: [{ x: 852, y: GROUND - 46, dir: -1, rate: 1.8 }]
    },

    // ---------- LEVEL 9: everything together ----------
    {
        name: "The HTML Factory",
        title: "LEVEL 6 - THE HTML FACTORY",
        hint: "Use the trampoline, checkbox, slider bridge and ladder to reach the exit at the top!",
        door: { x: 825, y: 40 },
        trampoline: { x: 60, w: 80 },
        ladder: { x: 830, top: 130 },
        platforms: [
            { x: 260, y: 230, w: 130, h: 18 },
            { x: 660, y: 270, w: 100, h: 18 },
            { x: 790, y: 130, w: 110, h: 18 }
        ],
        ice: [
            { x: 170, w: 650 }
        ],
        checks: [
            { x: 480, y: 260, w: 70 }
        ],
        bridge: { x: 760, y: 270, max: 80, step: 10 }
    }
];

// --------------------------------------------------
// NEW LEVELS (being remade one by one)
// --------------------------------------------------

const levels = [
    // ---------- LEVEL 1: the jump button ----------
    {
        name: "The Jump Button",
        hint: "The ice is too wide! Stand on the trampoline button and jump (or click it) to bounce high.",
        trampoline: { x: 70, w: 80 },
        platforms: [
            { x: 380, y: 300, w: 120, h: 18 },
            { x: 560, y: 360, w: 110, h: 18 }
        ],
        ice: [{ x: 190, w: 510 }]
    },

    // ---------- LEVEL 2: linked checkboxes ----------
    {
        name: "The Checkboxes",
        hint: "Platform 1 and 3 swap places with one checkbox, 2 and 4 with the other. You can click while you are jumping!",
        platforms: [],
        ice: [{ x: 130, w: 630 }],
        chkGroups: [
            { label: "1 / 3", x: 240, y: 190, on: true },
            { label: "2 / 4", x: 480, y: 190, on: false }
        ],
        checks: [
            { x: 150, y: 350, w: 90, g: 0, label: "1" },
            { x: 290, y: 350, w: 90, g: 1, label: "2" },
            { x: 430, y: 350, w: 90, g: 0, inv: true, label: "3" },
            { x: 570, y: 350, w: 90, g: 1, inv: true, label: "4" }
        ]
    },

    // ---------- LEVEL 3: broken ladder + trampoline + checkbox platform ----------
    {
        name: "The Broken Ladder",
        hint: "The <ul> ladder to the exit is broken! The missing <li> is on a high platform. A ticked platform blocks you from below: bounce while it is unticked, then tick it in mid-air to land on it.",
        door: { x: 825, y: 40 },
        trampoline: { x: 60, w: 80 },
        ladder: { x: 830, top: 130, broken: true },
        pickup: { x: 225, y: 76 },
        platforms: [
            { x: 190, y: 100, w: 100, h: 18 },
            { x: 400, y: 380, w: 90, h: 18 },
            { x: 560, y: 380, w: 90, h: 18 },
            { x: 790, y: 130, w: 110, h: 18 }
        ],
        ice: [{ x: 330, w: 400 }],
        checks: [
            { x: 40, y: 200, w: 120 }
        ]
    },

    // ---------- LEVEL 4: sliders move platforms ----------
    {
        name: "The Sliders",
        hint: "Drag the sliders to move the two purple platforms and build a path to the door. Slider B lifts its platform up.",
        door: { x: 825, y: 150 },
        platforms: [
            { x: 540, y: 380, w: 80, h: 18 },
            { x: 760, y: 240, w: 140, h: 18 }
        ],
        ice: [{ x: 130, w: 650 }],
        sliders: [
            { label: "A", axis: "x", x: 150, y: 380, w: 110, min: 150, max: 380, step: 10, ui: { x: 170, y: 270 } },
            { label: "B", axis: "y", x: 640, y: 380, w: 100, min: 250, max: 380, step: 10, ui: { x: 560, y: 150 } }
        ]
    },

    // ---------- LEVEL 5: ambulance trampoline + slider platform ----------
    {
        name: "The Ambulance",
        hint: "The trampoline rides on an ambulance! Platforms are solid from below, so bounce up BESIDE the slider platform and steer onto it, then jump up to the high exit.",
        door: { x: 825, y: 30 },
        ambulance: { x0: 0, x1: W - 110, start: (W - 110) / 2, dir: -1, speed: 110 },
        platforms: [
            { x: 790, y: 120, w: 110, h: 18 }
        ],
        ice: [{ x: 130, w: 650 }],
        sliders: [
            { label: "platform", axis: "x", x: 450, y: 220, w: 100, min: 0, max: W - 100, step: 10, ui: { x: 470, y: 300 } }
        ]
    },

    // ---------- LEVEL 6: the ordered list ----------
    // Heights go 380 > 300 > 220 > 140 and the steps are too far apart to skip one,
    // so the ONLY way up is to sort the <ol> (first, 2nd, trois, 4).
    {
        name: "The Ordered List",
        hint: "The stairs are out of order! Sort the <ol> from first to 4 (drag items or use \u25B2 \u25BC). The steps are too far apart to skip any.",
        door: { x: 835, y: 50 },
        platforms: [{ x: 790, y: 140, w: 110, h: 18 }],
        ice: [{ x: 130, w: 650 }],
        stairs: { x: 200, step: 150, w: 60, tops: [380, 300, 220, 140], order: [2, 0, 3, 1] }
    },

    // ---------- LEVEL 7: roof shooters + blocking slider platform ----------
    {
        name: "The Roof Shooters",
        hint: "Shooters on the roof fire viruses downwards! Drag the slider to keep the platform above Pingu as you walk to the door.",
        ice: [],
        platforms: [],
        turrets: [
            { x: 250, y: 0, down: true, rate: 1.0, delay: 0.5 },
            { x: 450, y: 0, down: true, rate: 1.0, delay: 1.2 },
            { x: 650, y: 0, down: true, rate: 1.0, delay: 0.2 }
        ],
        sliders: [
            { label: "platform", axis: "x", x: 100, y: 240, w: 160, min: 0, max: W - 160, step: 10, ui: { x: 20, y: 70 } }
        ]
    },

    // ---------- LEVEL 8: gravity changer ----------
    // LOW gravity (jump ~320px) reaches the high platform. The stepping stones sit under
    // sneeze clouds: a normal or low jump hits them, a HIGH gravity jump (~58px) slips under.
    {
        name: "The Gravity Changer",
        hint: "Use the gravity buttons! LOW gravity lets you reach the high platform. Then switch to HIGH gravity for short jumps under the sneeze cloud.",
        gravityButtons: true,
        platforms: [
            { x: 100, y: 220, w: 140, h: 18 },
            { x: 280, y: 220, w: 60, h: 18 },
            { x: 400, y: 220, w: 60, h: 18 },
            { x: 520, y: 220, w: 60, h: 18 },
            { x: 640, y: 220, w: 60, h: 18 }
        ],
        ice: [{ x: 250, w: 530 }],
        sneezeClouds: [{ x: 270, y: 40, w: 440, h: 75 }]
    },

    // ---------- LEVEL 9: ordered list + locked door ----------
    // Same unskippable stairs as level 6, but the exit ledge is lower (same height as the
    // 2nd-lowest step, y = 300) and the door is locked with a password.
    {
        name: "The Locked Door",
        hint: "Sort the <ol> to climb the stairs, then walk to the locked door, press ENTER and type the password.",
        door: { x: 835, y: 210, locked: true, password: "will" },
        platforms: [{ x: 790, y: 300, w: 110, h: 18 }],
        ice: [{ x: 130, w: 650 }],
        stairs: { x: 200, step: 150, w: 60, tops: [380, 300, 220, 140], order: [1, 3, 0, 2] }
    },

    // ---------- LEVEL 10: escape the box ----------
    // The level is a box (walls inside the canvas) whose top-right corner is missing.
    // The gap is too high for the trampoline alone (apex ~73px) and for a low-gravity
    // jump alone (apex ~320px): LOW gravity + the ambulance trampoline reaches it.
    {
        name: "Outside the Box",
        hint: "The corner of the box is missing, but the gap is too high! Turn on LOW gravity and bounce off the ambulance trampoline, then steer out through the gap to the exit outside.",
        gravityButtons: true,
        ambulance: { x0: 0, x1: 660, start: 300, dir: 1, speed: 110 },
        platforms: [],
        ice: [],
        walls: [
            { x: 0, y: 0, w: 640, h: 14 },
            { x: 770, y: 40, w: 14, h: 400 }
        ]
    },

    // ---------- LEVEL 6: sneeze clouds + virus turret ----------
    {
        name: "The Sneeze Corridor",
        hint: "Sneeze clouds drop droplets when you walk under them, so keep moving! The turret fires viruses along the floor: jump over them or wait on the platform.",
        door: { x: 760, y: 350 },
        platforms: [{ x: 385, y: 370, w: 80, h: 18 }],
        ice: [],
        sneezeClouds: [
            { x: 160, y: 140, w: 200, h: 55 },
            { x: 490, y: 140, w: 180, h: 55 }
        ],
        turrets: [{ x: 852, y: GROUND - 46, dir: -1, rate: 2 }]
    }
];

// --------------------------------------------------
// LEVEL MANAGEMENT
// --------------------------------------------------

function loadLevel() {
    const level = levels[currentLevel];

    platforms = level.platforms;
    iceZones = level.ice;

    const d = level.door || { x: 825, y: 350 };
    door = { x: d.x, y: d.y, w: 48, h: 90, locked: !!d.locked, password: d.password || "" };

    ambulance = level.ambulance
        ? { x: level.ambulance.start !== undefined ? level.ambulance.start : level.ambulance.x0, x0: level.ambulance.x0, x1: level.ambulance.x1, speed: level.ambulance.speed, dir: level.ambulance.dir || 1, w: 110 }
        : null;
    trampoline = ambulance
        ? { x: ambulance.x, w: ambulance.w, y: GROUND - AMB_H - TRAMP_H, moving: true }
        : (level.trampoline || null);
    sliderPlats = (level.sliders || []).map(function(p) {
        return { label: p.label, axis: p.axis, x: p.x, y: p.y, w: p.w, h: 18, min: p.min, max: p.max, step: p.step, ui: p.ui };
    });
    ladder = level.ladder
        ? { x: level.ladder.x, top: level.ladder.top, w: LADDER_W, fixed: !level.ladder.broken }
        : null;
    climbing = false;

    chkGroups = (level.chkGroups || []).map(function(g) {
        return { label: g.label, x: g.x, y: g.y, on: !!g.on };
    });
    checkPlatforms = (level.checks || []).map(function(c) {
        const linked = c.g !== undefined;
        return {
            x: c.x, y: c.y, w: c.w, h: 18,
            g: c.g, inv: !!c.inv, label: c.label,
            on: linked ? (c.inv ? !chkGroups[c.g].on : chkGroups[c.g].on) : false
        };
    });
    bridge = level.bridge
        ? {
            x: level.bridge.x,
            y: level.bridge.y,
            max: level.bridge.max,
            step: level.bridge.step || 5,
            value: 0
        }
        : null;

    stairs = level.stairs
        ? {
            x: level.stairs.x,
            step: level.stairs.step,
            w: level.stairs.w,
            tops: level.stairs.tops.slice(),
            order: level.stairs.order.slice()
        }
        : null;

    gravMul = 1;
    gravTimer = 0;
    viruses = [];
    pickups = level.pickup ? [{ x: level.pickup.x, y: level.pickup.y, w: 30, h: 24, got: false }] : [];
    sneezeClouds = (level.sneezeClouds || []).map(function(c) {
        return { x: c.x, y: c.y, w: c.w, h: c.h, warn: 0, cool: 0 };
    });
    droplets = [];
    walls = level.walls || [];
    signs = level.signs || [];
    turrets = (level.turrets || []).map(function(t) {
        return { x: t.x, y: t.y, dir: t.dir || -1, down: !!t.down, rate: t.rate || 1.8, timer: t.delay || 1 };
    });

    setupExtras();

    player.x = 35;
    player.y = GROUND - player.h;
    player.vx = 0;
    player.vy = 0;
    player.grounded = true;

    deadTimer = 0;
    transitionPhase = "";
    transitionTimer = 0;

    document.getElementById("levelText").textContent =
        "Level " + (currentLevel + 1) + " / " + levels.length;

    messageEl.textContent = level.name + " - " + level.hint;

    postStory("level", {
        level: currentLevel + 1,
        total: levels.length,
        deaths: deaths
    });

    const factEl = document.getElementById("fact");
    if (factEl) factEl.textContent = "\uD83E\uDDA0 Did you know? " + COVID_FACTS[currentLevel % COVID_FACTS.length];
}

function restartLevel() {
    if (gameFinished) return;
    loadLevel();
}

function nextLevel() {
    currentLevel++;

    if (currentLevel >= levels.length) {
        gameFinished = true;
        postStory("win", { deaths: deaths, total: levels.length });
        return;
    }

    loadLevel();
}

// --------------------------------------------------
// TRAMPOLINE (HTML button) + LADDER (HTML list)
// --------------------------------------------------

function pct(value, total) {
    return (value / total * 100) + "%";
}

// Positions the real HTML elements on top of the canvas.
function setupExtras() {
    overlayEl.querySelectorAll(".dyn").forEach(function(el) { el.remove(); });

    if (trampoline) {
        trampolineEl.hidden = false;
        trampolineEl.classList.remove("pressed");
        trampolineEl.style.left = pct(trampoline.x, W);
        trampolineEl.style.top = pct(trampoline.moving ? trampoline.y : GROUND - TRAMP_H, H);
        trampolineEl.style.width = pct(trampoline.w, W);
        trampolineEl.style.height = pct(TRAMP_H, H);
    } else {
        trampolineEl.hidden = true;
    }

    if (ladder) {
        const height = GROUND - ladder.top;
        const rungs = Math.max(3, Math.round(height / 32));

        ladderEl.hidden = false;
        ladderEl.classList.toggle("broken", !ladder.fixed);
        ladderEl.style.left = pct(ladder.x, W);
        ladderEl.style.top = pct(ladder.top, H);
        ladderEl.style.width = pct(ladder.w, W);
        ladderEl.style.height = pct(height, H);

        // The ladder is a real <ul> and every rung is an <li>.
        ladderEl.innerHTML = "";
        for (let i = 0; i < rungs; i++) {
            const li = document.createElement("li");
            li.textContent = "<li>";
            li.style.height = (50 / rungs) + "%";
            ladderEl.appendChild(li);
        }
    } else {
        ladderEl.hidden = true;
    }

    buildSwitchesAndBridge();
    buildStairList();
    buildGravityButtons();
    buildPasswordBubble();
    buildSliderPlats();
}

// Sliders that MOVE platforms (and carry Pingu if he stands on one).
function buildSliderPlats() {
    sliderPlats.forEach(function(p) {
        const flip = p.axis === "y";                       // y sliders: right = up
        const toPos = function(v) { return flip ? p.min + p.max - v : v; };

        const box = document.createElement("div");
        box.className = "dyn bridgeBox";
        box.style.left = pct(p.ui.x, W);
        box.style.top = pct(p.ui.y, H);

        const text = document.createElement("span");
        text.textContent = p.label + (flip ? " height" : " position");

        const input = document.createElement("input");
        input.type = "range";
        input.min = p.min;
        input.max = p.max;
        input.step = p.step;
        input.value = toPos(p[p.axis]);
        input.tabIndex = -1;

        input.addEventListener("input", function() {
            const pos = toPos(Number(input.value));
            const d = pos - p[p.axis];

            const standing = player.grounded && !climbing &&
                Math.abs(player.y + player.h - p.y) < 2 &&
                player.x + player.w > p.x && player.x < p.x + p.w;

            if (standing) {
                if (p.axis === "x") player.x += d;
                else player.y += d;
            }
            p[p.axis] = pos;
        });
        input.addEventListener("change", function() { input.blur(); });

        box.appendChild(text);
        box.appendChild(input);
        overlayEl.appendChild(box);
    });
}

// --------------------------------------------------
// NEW MECHANICS: syringes, password bubble, turret, icicles, ladder item
// --------------------------------------------------

// Two on-screen buttons (only in levels with gravityButtons: true) change gravity.
function buildGravityButtons() {
    if (!levels[currentLevel].gravityButtons) return;

    const box = document.createElement("div");
    box.className = "dyn gravBox";

    const modes = [["Low gravity", 0.4, "\u2B06"], ["High gravity", 2.2, "\u2B07"]];
    const buttons = [];

    function refresh() {
        buttons.forEach(function(b, i) {
            b.classList.toggle("active", gravMul === modes[i][1]);
        });
    }

    modes.forEach(function(m) {
        const b = document.createElement("button");
        b.textContent = m[2] + " " + m[0];
        b.className = m[1] < 1 ? "low" : "high";
        b.tabIndex = -1;
        b.addEventListener("mousedown", function(e) { e.preventDefault(); });
        b.addEventListener("click", function() {
            if (gameFinished || deadTimer > 0 || transitionPhase) return;
            gravMul = gravMul === m[1] ? 1 : m[1];   // click again to go back to normal
            messageEl.textContent = gravMul === 1 ? "Gravity is back to normal." : m[0] + " on! Click again to turn it off.";
            refresh();
        });
        buttons.push(b);
        box.appendChild(b);
    });

    overlayEl.appendChild(box);
}

// The password lives in a text bubble above Pingu (a real <input type="text">).
function buildPasswordBubble() {
    pwBubble = null;
    pwInput = null;
    if (!door.locked) return;

    pwBubble = document.createElement("div");
    pwBubble.className = "dyn pwBubble";
    pwBubble.hidden = true;

    const label = document.createElement("span");
    label.textContent = "\uD83D\uDD12 Password? (press ENTER)";

    pwInput = document.createElement("input");
    pwInput.type = "text";
    pwInput.maxLength = 16;
    pwInput.placeholder = "type here...";
    pwInput.autocomplete = "off";
    pwInput.tabIndex = -1;

    pwInput.addEventListener("keydown", function(e) {
        if (e.key === "Enter") submitPassword();
        else if (e.key === "Escape") pwInput.blur();
    });
    pwInput.addEventListener("blur", function() { keys = {}; });

    pwBubble.appendChild(label);
    pwBubble.appendChild(pwInput);
    overlayEl.appendChild(pwBubble);
}

function submitPassword() {
    if (pwInput.value.trim().toLowerCase() === door.password) {
        door.locked = false;
        pwInput.blur();
        messageEl.textContent = "Correct! The door is unlocked.";
    } else {
        pwInput.value = "";
        messageEl.textContent = "Wrong password! Look for a hint.";
        pwBubble.classList.remove("shake");
        void pwBubble.offsetWidth;
        pwBubble.classList.add("shake");
    }
}

function updateBubble() {
    if (!pwBubble) return;

    const near = door.locked && !transitionPhase && deadTimer <= 0 &&
        Math.abs((player.x + player.w / 2) - (door.x + door.w / 2)) < 140 &&
        Math.abs((player.y + player.h) - (door.y + door.h)) < 80;

    if (near && pwBubble.hidden) {
        messageEl.textContent = "The door is locked! Press ENTER to type the password.";
    }
    pwBubble.hidden = !near;

    if (near) {
        const cx = Math.min(W - 95, Math.max(95, player.x + player.w / 2));
        pwBubble.style.left = pct(cx, W);
        pwBubble.style.top = pct(player.y - 64, H);
    } else if (document.activeElement === pwInput) {
        pwInput.blur();
    }
}

function updateEntities(dt) {
    if (ambulance) {
        let nx = ambulance.x + ambulance.dir * ambulance.speed * dt;
        if (nx >= ambulance.x1) { nx = ambulance.x1; ambulance.dir = -1; }
        if (nx <= ambulance.x0) { nx = ambulance.x0; ambulance.dir = 1; }

        const cx = player.x + player.w / 2;
        const riding = player.grounded && !climbing &&
            Math.abs(player.y + player.h - trampoline.y) < 2 &&
            cx >= trampoline.x && cx <= trampoline.x + trampoline.w;

        if (riding) player.x += nx - ambulance.x;

        ambulance.x = nx;
        trampoline.x = nx;
        trampolineEl.style.left = pct(nx, W);
    }

    // Missing <li> rung for the broken ladder.
    for (const p of pickups) {
        if (!p.got && overlap(player, p)) {
            p.got = true;
            if (ladder) {
                ladder.fixed = true;
                ladderEl.classList.remove("broken");
            }
            messageEl.textContent = "You found the missing <li>! The ladder works now.";
        }
    }

    const box = { x: player.x + 4, y: player.y + 4, w: player.w - 8, h: player.h - 8 };

    // Sneeze clouds: the cloud itself is deadly, and walking under one on the
    // floor makes it release a curtain of droplets.
    for (const c of sneezeClouds) {
        if (overlap(box, c)) { die("A sneeze cloud got you! Restarting..."); return; }

        if (c.cool > 0) c.cool -= dt;
        if (c.warn > 0) {
            c.warn -= dt;
            if (c.warn <= 0) {
                const n = Math.max(4, Math.floor(c.w / 28));
                for (let k = 0; k < n; k++) {
                    droplets.push({
                        x: c.x + 12 + (k + Math.random() * 0.7) * (c.w - 24) / n,
                        y: c.y + c.h - 4,
                        vy: 0,
                        r: 6
                    });
                }
                c.cool = 1.5;
            }
        } else if (c.cool <= 0 && player.x + player.w > c.x && player.x < c.x + c.w &&
                   player.y + player.h >= GROUND - 2) {
            c.warn = 0.4;
        }
    }

    for (const d of droplets) {
        d.vy += 700 * dt;
        d.y += d.vy * dt;
        const db = { x: d.x - d.r, y: d.y - d.r, w: d.r * 2, h: d.r * 2 };
        if (getPlatforms().some(function(p) { return overlap(db, p); })) { d.dead = true; continue; }
        if (overlap(box, db)) {
            die("A sneeze droplet got you! Restarting...");
            return;
        }
    }
    droplets = droplets.filter(function(d) { return !d.dead && d.y < GROUND + 4; });

    // Turrets: they never move and shoot straight ahead.
    for (const t of turrets) {
        t.timer -= dt;
        if (t.timer <= 0) {
            t.timer = t.rate;
            if (t.down) {
                viruses.push({ x: t.x + 24, y: t.y + 64, r: 12, vx: 0, vy: 300 });
            } else {
                viruses.push({
                    x: t.dir < 0 ? t.x - 16 : t.x + 64,
                    y: t.y + 20,
                    r: 12,
                    vx: t.dir * 240
                });
            }
            // Spinning, glowing look: alternate red and green viruses.
            t.n = (t.n || 0) + 1;
            const red = t.n % 2 === 1;
            Object.assign(viruses[viruses.length - 1], {
                spin: Math.random() * 6,
                color: red ? "#ff5a5a" : "#b8ff4d",
                glow: red ? "rgba(255,60,60," : "rgba(160,255,60,"
            });
        }
    }

    for (const v of viruses) {
        v.x += v.vx * dt;

        if (v.vy) {
            // Falling viruses are stopped by any platform (the sliding shield).
            v.y += v.vy * dt;
            const vb = { x: v.x - v.r, y: v.y - v.r, w: v.r * 2, h: v.r * 2 };
            if (getPlatforms().some(function(p) { return overlap(vb, p); })) {
                v.dead = true;
                continue;
            }
        }

        if (overlap(box, { x: v.x - v.r, y: v.y - v.r, w: v.r * 2, h: v.r * 2 })) {
            die("A virus got you! Restarting...");
            return;
        }
    }
    viruses = viruses.filter(function(v) { return !v.dead && v.x > -30 && v.x < W + 30 && v.y < GROUND + 5; });
}

function drawSigns() {
    for (const g of signs) {
        ctx.fillStyle = "#8a5a2b";
        ctx.fillRect(g.x + 36, g.y - 20, 6, 20);
        ctx.fillStyle = "#f1d9a8";
        ctx.strokeStyle = "#8a5a2b";
        ctx.lineWidth = 2;
        ctx.fillRect(g.x, g.y - 56, 78, 38);
        ctx.strokeRect(g.x, g.y - 56, 78, 38);
        ctx.fillStyle = "#3b2a10";
        ctx.font = "bold 11px monospace";
        ctx.textAlign = "center";
        g.lines.forEach(function(line, i) {
            ctx.fillText(line, g.x + 39, g.y - 39 + i * 15);
        });
    }
}

function drawHazards() {
    // Sneeze clouds with hanging droplets.
    for (const c of sneezeClouds) {
        const shake = c.warn > 0 ? Math.sin(animationFrame * 70) * 2.5 : 0;
        const ox = c.x + shake;

        ctx.fillStyle = "#b3ecd0";
        for (let x = 18; x < c.w - 8; x += 26) {
            const rr = 20 + ((x * 7) % 9);
            ctx.beginPath();
            ctx.arc(ox + x, c.y + 20 + Math.sin(animationFrame * 1.5 + x) * 2, rr, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.fillStyle = "#e4fff3";
        for (let x = 30; x < c.w - 20; x += 40) {
            ctx.beginPath();
            ctx.arc(ox + x, c.y + 14, 13, 0, Math.PI * 2);
            ctx.fill();
        }
        drawVirus(ox + c.w * 0.3, c.y + 26, 7, animationFrame, "#4fb596", 0.9);
        drawVirus(ox + c.w * 0.7, c.y + 22, 6, -animationFrame, "#4fb596", 0.9);

        // Droplets hanging below the cloud
        const hang = c.warn > 0 ? 14 : 8;
        ctx.fillStyle = c.warn > 0 ? "#ffb3a7" : "#79cde8";
        for (let x = 20; x < c.w - 10; x += 28) {
            const y = c.y + c.h - 4 + hang * 0.5 + ((x * 3) % 5);
            ctx.beginPath();
            ctx.arc(ox + x, y, 4, 0, Math.PI * 2);
            ctx.fill();
        }

        if (c.warn > 0) {
            ctx.font = "bold 16px Arial";
            ctx.textAlign = "center";
            ctx.fillStyle = "#ff5a5a";
            ctx.fillText("ACHOO!", c.x + c.w / 2, c.y - 8);
        }
    }

    // Falling droplets (teardrop shapes)
    for (const d of droplets) {
        ctx.fillStyle = "#79cde8";
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.moveTo(d.x, d.y - d.r * 2.4);
        ctx.lineTo(d.x - d.r * 0.9, d.y - d.r * 0.3);
        ctx.lineTo(d.x + d.r * 0.9, d.y - d.r * 0.3);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(d.x - d.r * 0.5, d.y - d.r * 0.4, 3, 3);
    }

    if (turrets.some(function(t) { return t.down; })) {
        ctx.fillStyle = "#5a6a80";
        ctx.fillRect(0, 0, W, 6);
    }

    for (const t of turrets) {
        if (t.down) {
            ctx.fillStyle = "#3d4757";
            ctx.fillRect(t.x, 0, 48, 34);
            ctx.fillStyle = "#566176";
            ctx.beginPath();
            ctx.arc(t.x + 24, 30, 22, 0, Math.PI);
            ctx.fill();
            ctx.fillStyle = "#222a36";
            ctx.fillRect(t.x + 18, 44, 12, 18);
            ctx.fillStyle = "#ff4d4d";
            ctx.beginPath();
            ctx.arc(t.x + 24, 28, 5, 0, Math.PI * 2);
            ctx.fill();
            continue;
        }

        ctx.fillStyle = "#3d4757";
        ctx.fillRect(t.x, t.y + 16, 48, 30);
        ctx.fillStyle = "#566176";
        ctx.beginPath();
        ctx.arc(t.x + 24, t.y + 18, 22, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = "#222a36";
        const bx = t.dir < 0 ? t.x - 18 : t.x + 48;
        ctx.fillRect(bx, t.y + 14, 18, 12);
        ctx.fillStyle = "#ff4d4d";
        ctx.beginPath();
        ctx.arc(t.x + 24, t.y + 22, 5, 0, Math.PI * 2);
        ctx.fill();
    }

    // Virus projectiles: glowing halo + slowly spinning spiky body.
    for (const v of viruses) {
        const g = ctx.createRadialGradient(v.x, v.y, 2, v.x, v.y, v.r * 2.8);
        g.addColorStop(0, v.glow + "0.7)");
        g.addColorStop(1, v.glow + "0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(v.x, v.y, v.r * 2.8, 0, Math.PI * 2);
        ctx.fill();

        drawVirus(v.x, v.y, v.r * 0.75, animationFrame * 1.4 + v.spin, v.color, 1);
    }
}

function drawEntities() {
    // The missing <li> rung.
    for (const p of pickups) {
        if (p.got) continue;
        const bob = Math.sin(animationFrame * 4) * 3;
        ctx.fillStyle = "rgba(255,255,160,0.5)";
        ctx.beginPath();
        ctx.arc(p.x + 15, p.y + 12 + bob, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#b9e6fa";
        ctx.strokeStyle = "#398bb5";
        ctx.lineWidth = 2;
        ctx.fillRect(p.x, p.y + bob, p.w, p.h);
        ctx.strokeRect(p.x, p.y + bob, p.w, p.h);
        ctx.fillStyle = "#1f5f80";
        ctx.font = "bold 11px monospace";
        ctx.textAlign = "center";
        ctx.fillText("<li>", p.x + 15, p.y + 16 + bob);
    }

    // Aura around Pingu while a syringe is active.
    if (gravMul !== 1) {
        ctx.fillStyle = gravMul < 1 ? "rgba(80,160,255,0.35)" : "rgba(255,80,80,0.35)";
        ctx.beginPath();
        ctx.arc(player.x + player.w / 2, player.y + player.h / 2, 30, 0, Math.PI * 2);
        ctx.fill();
    }
}

function drawGravityHud() {
    if (gravMul === 1) return;

    const text = (gravMul < 1 ? "\u2B06 LOW GRAVITY ON" : "\u2B07 HIGH GRAVITY ON");

    ctx.save();
    ctx.font = "bold 20px Arial";
    ctx.textAlign = "left";
    const w = ctx.measureText(text).width + 24;

    ctx.fillStyle = gravMul < 1 ? "#1e6fdc" : "#d62828";
    ctx.beginPath();
    ctx.roundRect(12, 12, w, 34, 17);
    ctx.fill();

    ctx.fillStyle = "white";
    ctx.fillText(text, 24, 36);
    ctx.restore();
}

// Creates the real <input type="checkbox"> and <input type="range"> controls.
function buildSwitchesAndBridge() {
    for (const c of checkPlatforms) {
        if (c.g !== undefined) continue;

        const label = document.createElement("label");
        label.className = "dyn switch";
        label.style.left = pct(c.x + c.w / 2, W);
        label.style.top = pct(c.y - 30, H);

        const input = document.createElement("input");
        input.type = "checkbox";
        input.tabIndex = -1;

        const text = document.createElement("span");
        text.textContent = "mask on";

        input.addEventListener("change", function() {
            c.on = input.checked;
            text.textContent = c.on ? "mask on" : "mask off";
            input.blur(); // so SPACE still jumps instead of toggling the checkbox
            messageEl.textContent = c.on
                ? "Mask on! A platform appeared."
                : "Mask off! The platform vanished.";
        });

        label.appendChild(input);
        label.appendChild(text);
        overlayEl.appendChild(label);
    }

    // Linked checkboxes: they alternate, so ticking one unticks the other.
    chkGroups.forEach(function(g, gi) {
        const label = document.createElement("label");
        label.className = "dyn switch";
        label.style.left = pct(g.x, W);
        label.style.top = pct(g.y, H);

        const input = document.createElement("input");
        input.type = "checkbox";
        input.checked = g.on;
        input.tabIndex = -1;
        g.input = input;

        const text = document.createElement("span");
        text.textContent = "platforms " + g.label;

        input.addEventListener("change", function() {
            g.on = input.checked;
            checkPlatforms.forEach(function(p) {
                if (p.g === gi) p.on = p.inv ? !g.on : g.on;
            });
            input.blur();
            const pair = g.label.split(" / ");
            messageEl.textContent = "Platform " + (g.on ? pair[0] : pair[1]) + " is on, platform " + (g.on ? pair[1] : pair[0]) + " is off.";
        });

        label.appendChild(input);
        label.appendChild(text);
        overlayEl.appendChild(label);
    });

    if (bridge) {
        const box = document.createElement("div");
        box.className = "dyn bridgeBox";
        box.style.left = pct(bridge.x, W);
        box.style.top = pct(bridge.y - 48, H);

        const text = document.createElement("span");
        text.textContent = "bridge: 0px";

        const input = document.createElement("input");
        input.type = "range";
        input.min = 0;
        input.max = bridge.max;
        input.step = bridge.step;
        input.value = 0;
        input.tabIndex = -1;

        input.addEventListener("input", function() {
            bridge.value = Number(input.value);
            text.textContent = "bridge: " + bridge.value + "px";
        });

        input.addEventListener("change", function() {
            input.blur(); // so the arrow keys keep moving Pingu
        });

        box.appendChild(text);
        box.appendChild(input);
        overlayEl.appendChild(box);
    }
}

// <ol>: the order of the list items decides the height of each step.
function buildStairList() {
    if (!stairs) return;

    const box = document.createElement("div");
    box.className = "dyn listBox";
    box.style.left = pct(30, W);
    box.style.top = pct(30, H);

    const title = document.createElement("span");
    title.textContent = "<ol>";

    const ol = document.createElement("ol");

    box.appendChild(title);
    box.appendChild(ol);
    overlayEl.appendChild(box);

    renderStairList(ol);
}

function renderStairList(ol) {
    ol.innerHTML = "";

    stairs.order.forEach(function(item, pos) {
        const li = document.createElement("li");
        li.draggable = true;

        const text = document.createElement("span");
        text.textContent = STEP_NAMES[item];

        const up = document.createElement("button");
        up.textContent = "\u25B2";
        up.title = "Move up";
        up.tabIndex = -1;

        const down = document.createElement("button");
        down.textContent = "\u25BC";
        down.title = "Move down";
        down.tabIndex = -1;

        [up, down].forEach(function(b) {
            b.addEventListener("mousedown", function(e) {
                e.preventDefault(); // keep keyboard focus off the buttons
            });
        });

        up.addEventListener("click", function() { moveStair(pos, pos - 1, ol); });
        down.addEventListener("click", function() { moveStair(pos, pos + 1, ol); });

        // Drag and drop
        li.addEventListener("dragstart", function(e) {
            e.dataTransfer.setData("text/plain", String(pos));
            e.dataTransfer.effectAllowed = "move";
            li.classList.add("dragging");
        });
        li.addEventListener("dragend", function() {
            li.classList.remove("dragging");
        });
        li.addEventListener("dragover", function(e) {
            e.preventDefault();
        });
        li.addEventListener("drop", function(e) {
            e.preventDefault();
            moveStair(Number(e.dataTransfer.getData("text/plain")), pos, ol);
        });

        li.appendChild(text);
        li.appendChild(up);
        li.appendChild(down);
        ol.appendChild(li);
    });
}

function moveStair(from, to, ol) {
    if (isNaN(from) || from === to || to < 0 || to >= stairs.order.length) return;

    const item = stairs.order.splice(from, 1)[0];
    stairs.order.splice(to, 0, item);

    renderStairList(ol);

    const sorted = stairs.order.every(function(v, i) { return v === i; });

    messageEl.textContent = sorted
        ? "Perfect! The stairs are in order."
        : "The steps changed height!";
}

function getStairPlatforms() {
    if (!stairs) return [];

    return stairs.order.map(function(item, k) {
        return {
            x: stairs.x + k * stairs.step,
            y: stairs.tops[item],
            w: stairs.w,
            h: 18,
            label: STEP_NAMES[item]
        };
    });
}

// Every platform Pingu can currently stand on.
function getPlatforms() {
    const list = platforms.slice();

    for (const c of checkPlatforms) {
        if (c.on) list.push(c);
    }

    if (bridge && bridge.value > 0) {
        list.push({ x: bridge.x, y: bridge.y, w: bridge.value, h: 18 });
    }

    if (trampoline && trampoline.moving) {
        list.push({ x: trampoline.x, y: trampoline.y, w: trampoline.w, h: TRAMP_H });
    }

    for (const p of sliderPlats) list.push(p);

    return list.concat(getStairPlatforms());
}

// Height of the floor at a given x (trampoline and syringe buttons are raised floor).
function floorAt(cx) {
    if (trampoline && !trampoline.moving && cx >= trampoline.x && cx <= trampoline.x + trampoline.w) {
        return GROUND - TRAMP_H;
    }
    return GROUND;
}

// Height of the surface Pingu walks on at his current x.
function getFloor() {
    return floorAt(player.x + player.w / 2);
}

function onTrampoline() {
    if (!trampoline || !player.grounded || climbing) return false;

    const cx = player.x + player.w / 2;
    if (cx < trampoline.x || cx > trampoline.x + trampoline.w) return false;

    const top = trampoline.moving ? trampoline.y : GROUND - TRAMP_H;

    return Math.abs(player.y + player.h - top) < 1;
}

function launchFromTrampoline() {
    player.vy = TRAMP_JUMP;
    player.grounded = false;

    trampolineEl.classList.add("pressed");
    setTimeout(function() {
        trampolineEl.classList.remove("pressed");
    }, 150);

    messageEl.textContent = "BOING! \uD83D\uDC27";
}

function ladderCenterHit() {
    if (!ladder) return false;

    const cx = player.x + player.w / 2;

    return cx > ladder.x && cx < ladder.x + ladder.w;
}

// Clicking the trampoline button bounces Pingu if he is standing on it.
trampolineEl.addEventListener("mousedown", function(e) {
    e.preventDefault(); // keep the button from taking keyboard focus
});

trampolineEl.addEventListener("click", function() {
    if (
        gameFinished ||
        deadTimer > 0 ||
        transitionPhase
    ) return;

    if (onTrampoline()) {
        launchFromTrampoline();
    } else {
        messageEl.textContent = "Stand on the trampoline first!";
    }
});

// --------------------------------------------------
// COLLISIONS
// --------------------------------------------------

function overlap(a, b) {
    return (
        a.x < b.x + b.w &&
        a.x + a.w > b.x &&
        a.y < b.y + b.h &&
        a.y + a.h > b.y
    );
}

function die(msg) {
    if (deadTimer > 0 || transitionPhase) return;

    deadTimer = 0.65;
    player.vx = 0;
    player.vy = 0;
    deaths++;

    postStory("death", {
        deaths: deaths,
        level: currentLevel + 1,
        total: levels.length
    });

    messageEl.textContent = msg || "You got infected! Quarantine, then try again...";
}

// --------------------------------------------------
// NOOT NOOT! (sound + speech bubble when Pingu enters the door)
// --------------------------------------------------

let audioCtx = null;

function playNoot(startTime, freq) {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(freq, startTime);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.8, startTime + 0.18);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(0.25, startTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.2);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(startTime);
    osc.stop(startTime + 0.22);
}

function nootNoot() {
    try {
        if (!audioCtx) {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
        if (audioCtx.state === "suspended") audioCtx.resume();

        const t = audioCtx.currentTime;
        playNoot(t, 620);
        playNoot(t + 0.28, 560);
    } catch (e) {
        // Sound is optional; the speech bubble still shows.
    }
}

function drawNootBubble() {
    if (!transitionPhase) return;

    const text = "NOOT NOOT!";
    const bx = Math.min(W - 130, Math.max(10, player.x - 40));
    const by = player.y - 50;

    ctx.save();
    ctx.font = "bold 18px Arial";
    ctx.textAlign = "center";

    const tw = ctx.measureText(text).width + 20;

    ctx.fillStyle = "white";
    ctx.strokeStyle = "#333";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(bx, by, tw, 30, 10);
    ctx.fill();
    ctx.stroke();

    // Little tail pointing at Pingu
    ctx.beginPath();
    ctx.moveTo(bx + 30, by + 30);
    ctx.lineTo(bx + 40, by + 42);
    ctx.lineTo(bx + 46, by + 30);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(bx + 31, by + 28, 14, 4);

    ctx.fillStyle = "#d62828";
    ctx.fillText(text, bx + tw / 2, by + 21);
    ctx.restore();
}

function startDoorTransition() {
    if (transitionPhase || deadTimer > 0) return;

    transitionPhase = "pause";
    transitionTimer = 0.35;

    player.vx = 0;
    player.vy = 0;

    nootNoot();

    messageEl.textContent = "NOOT NOOT! Pingu is entering the door...";
}

// --------------------------------------------------
// GAME UPDATE
// --------------------------------------------------

function update(dt) {
    animationFrame += dt;

    if (gameFinished) return;

    if (deadTimer > 0) {
        deadTimer -= dt;

        if (deadTimer <= 0) {
            loadLevel();
        }
        return;
    }

    // Door animation.
    if (transitionPhase) {
        transitionTimer -= dt;

        if (transitionPhase === "pause") {
            if (transitionTimer <= 0) {
                transitionPhase = "enter";
                transitionTimer = 0.65;
            }
        } else {
            player.x += 180 * dt;

            if (transitionTimer <= 0) {
                nextLevel();
            }
        }
        return;
    }

    updateEntities(dt);
    if (deadTimer > 0) return;

    // Horizontal movement.
    let move = 0;

    if (keys["ArrowRight"] || keys["d"] || keys["D"]) move++;
    if (keys["ArrowLeft"] || keys["a"] || keys["A"]) move--;

    const upKey = keys["ArrowUp"] || keys["w"] || keys["W"];
    const downKey = keys["ArrowDown"] || keys["s"] || keys["S"];

    // Grab the ladder.
    if (ladder && ladder.fixed && !climbing && ladderCenterHit()) {
        const bottom = player.y + player.h;
        const belowTop = bottom > ladder.top + 2;
        const standingAtTop = Math.abs(bottom - ladder.top) <= 2 && player.grounded;

        if ((upKey && belowTop) || (downKey && standingAtTop)) {
            climbing = true;
            messageEl.textContent = "Climbing the HTML list...";
        }
    }

    // Let go of the ladder: SPACE jumps off, left / right steps off.
    if (climbing) {
        if (keys[" "]) {
            climbing = false;
            player.vy = player.jump;
            player.grounded = false;
        } else if (move !== 0) {
            climbing = false;
            player.vy = 0;
        }
    }

    // Climbing movement.
    if (climbing) {
        player.x = ladder.x + (ladder.w - player.w) / 2;
        player.vx = 0;
        player.vy = 0;

        const dir = (downKey ? 1 : 0) - (upKey ? 1 : 0);
        player.y += dir * CLIMB_SPEED * dt;

        const minY = ladder.top - player.h;
        const maxY = GROUND - player.h;

        if (player.y < minY) player.y = minY;

        if (player.y >= maxY) {
            player.y = maxY;
            climbing = false;
            player.grounded = true;
        } else {
            player.grounded = false;
        }

        return;
    }

    player.vx = move * player.speed;

    if (move !== 0) {
        player.direction = move;
    }

    player.x += player.vx * dt;

    player.x = Math.max(0, Math.min(W - player.w, player.x));

    // Jump (much higher when standing on the trampoline).
    if (
        (keys[" "] || keys["ArrowUp"] || keys["w"] || keys["W"]) &&
        player.grounded
    ) {
        if (onTrampoline()) {
            launchFromTrampoline();
        } else {
            player.vy = player.jump;
            player.grounded = false;
        }
    }

    // Gravity.
    const oldBottom = player.y + player.h;

    player.vy += 1500 * gravMul * dt;
    player.y += player.vy * dt;

    player.grounded = false;

    // Ground collision (the trampoline counts as the floor when Pingu is over it).
    const floor = getFloor();

    if (player.y + player.h >= floor) {
        player.y = floor - player.h;
        player.vy = 0;
        player.grounded = true;
    }

    // Every platform is solid from below: Pingu bumps his head on it.
    const oldTop = oldBottom - player.h;
    for (const c of getPlatforms()) {
        const under = player.x + player.w > c.x && player.x < c.x + c.w;
        if (under && player.vy < 0 && oldTop >= c.y + c.h && player.y < c.y + c.h) {
            player.y = c.y + c.h;
            player.vy = 0;
        }
    }

    // Platform collision.
    for (const p of getPlatforms()) {
        const horizontal =
            player.x + player.w > p.x &&
            player.x < p.x + p.w;

        const newBottom = player.y + player.h;

        if (
            horizontal &&
            player.vy >= 0 &&
            oldBottom <= p.y &&
            newBottom >= p.y
        ) {
            player.y = p.y - player.h;
            player.vy = 0;
            player.grounded = true;
        }
    }

    // Solid walls.
    for (const w of walls) {
        if (!overlap(player, w)) continue;

        const fromLeft = player.x + player.w - w.x;
        const fromRight = w.x + w.w - player.x;
        const fromTop = player.y + player.h - w.y;
        const fromBottom = w.y + w.h - player.y;
        const m = Math.min(fromLeft, fromRight, fromTop, fromBottom);

        if (m === fromTop) {
            player.y = w.y - player.h;
            if (player.vy > 0) player.vy = 0;
            player.grounded = true;
        } else if (m === fromBottom) {
            player.y = w.y + w.h;
            if (player.vy < 0) player.vy = 0;
        } else if (m === fromLeft) {
            player.x = w.x - player.w;
        } else {
            player.x = w.x + w.w;
        }
    }

    // Ice collision.
    const playerBox = {
        x: player.x + 4,
        y: player.y + 4,
        w: player.w - 8,
        h: player.h - 4
    };

    for (const ice of iceZones) {
        const iceBox = {
            x: ice.x,
            y: 420,
            w: ice.w,
            h: 20
        };

        if (overlap(playerBox, iceBox)) {
            die();
            return;
        }
    }

    // Door collision.
    if (player.grounded && !door.locked && overlap(player, door)) {
        startDoorTransition();
    }
}

// --------------------------------------------------
// DRAWING
// --------------------------------------------------

// --------------------------------------------------
// COVID-19 THEME: sickly lab-green sky, drifting virus particles,
// quiet empty city skyline, hospital-tile floor.
// --------------------------------------------------

function drawVirus(x, y, r, rot, color, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = Math.max(3, r * 0.16);

    const spikes = 18;
    for (let i = 0; i < spikes; i++) {
        const a = (i / spikes) * Math.PI * 2;
        const cx = Math.cos(a), cy = Math.sin(a);
        ctx.beginPath();
        ctx.moveTo(cx * r * 0.9, cy * r * 0.9);
        ctx.lineTo(cx * r * 1.3, cy * r * 1.3);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx * r * 1.36, cy * r * 1.36, Math.max(2.5, r * 0.17), 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // highlight + surface bumps
    ctx.globalAlpha = alpha * 0.6;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(-r * 0.3, -r * 0.3, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = alpha * 0.5;
    ctx.fillStyle = "#000000";
    for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.arc(Math.cos(i * 1.9) * r * 0.5, Math.sin(i * 2.3) * r * 0.5, r * 0.1, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();
}

function drawBackground() {
    const colors = [
        ["#7fd6b0", "#e4fff3"],
        ["#0f4a45", "#5fc9b0"],
        ["#8fd9c2", "#eafff6"],
        ["#3f7a73", "#b5e6d6"],
        ["#1d3f45", "#6fa8a6"],
        ["#24625b", "#b2eadb"],
        ["#233f4a", "#8fb8b4"],
        ["#3a3a4a", "#a9c4b8"],
        ["#122f3a", "#4fa597"],
        ["#0f2438", "#5fb3a6"],
        ["#2a4a3a", "#9fe0b0"]
    ];

    const pair = colors[currentLevel % colors.length];
    const gradient = ctx.createLinearGradient(0, 0, 0, H);
    gradient.addColorStop(0, pair[0]);
    gradient.addColorStop(1, pair[1]);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, W, H);

    // Toxic haze
    const haze = ctx.createRadialGradient(W * 0.7, 120, 20, W * 0.7, 120, 420);
    haze.addColorStop(0, "rgba(190,255,120,0.28)");
    haze.addColorStop(1, "rgba(190,255,120,0)");
    ctx.fillStyle = haze;
    ctx.fillRect(0, 0, W, H);

    // Empty city skyline (lockdown): dark buildings, almost no lit windows.
    for (let i = 0; i < 14; i++) {
        const bw = 50 + (i * 37) % 40;
        const bh = 90 + (i * 53) % 130;
        const bx = i * 68 - 20;
        ctx.fillStyle = "rgba(10,50,50,0.28)";
        ctx.fillRect(bx, GROUND - bh, bw, bh);

        for (let wy = GROUND - bh + 10; wy < GROUND - 14; wy += 18) {
            for (let wx = bx + 8; wx < bx + bw - 10; wx += 14) {
                const lit = ((wx * 7 + wy * 13 + i) % 11) === 0;
                ctx.fillStyle = lit ? "rgba(255,240,150,0.55)" : "rgba(255,255,255,0.07)";
                ctx.fillRect(wx, wy, 6, 8);
            }
        }
    }

    // Big blurry virus particles drifting in the distance
    const t = animationFrame;
    for (let i = 0; i < 9; i++) {
        const r = 18 + (i * 11) % 26;
        const x = ((i * 191 + t * (6 + i * 1.3)) % (W + 120)) - 60;
        const y = 60 + ((i * 97) % 260) + Math.sin(t * 0.8 + i) * 14;
        const col = i % 3 === 0 ? "#ff5a5a" : (i % 3 === 1 ? "#ff9a3c" : "#b8ff4d");
        drawVirus(x, y, r, t * 0.25 + i, col, 0.3);
    }

    // Small floating droplets / aerosol
    for (let i = 0; i < 40; i++) {
        const x = (i * 137 + t * 10) % W;
        const y = (i * 71 + t * 16) % 420;
        ctx.fillStyle = "rgba(255,255,255,0.55)";
        ctx.beginPath();
        ctx.arc(x, y, 1.5 + (i % 3), 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.35)";
        ctx.lineWidth = 1;
        ctx.stroke();
    }

    // Faint medical crosses
    ctx.fillStyle = "rgba(255,255,255,0.14)";
    for (let i = 0; i < 6; i++) {
        const cx = 90 + i * 150 + Math.sin(t * 0.5 + i) * 6;
        const cy = 50 + (i % 2) * 60;
        ctx.fillRect(cx - 12, cy - 4, 24, 8);
        ctx.fillRect(cx - 4, cy - 12, 8, 24);
    }

    // Social-distancing floor markers are drawn in drawGround().
}

function drawGround() {
    // Hospital floor
    ctx.fillStyle = "#e8f7f2";
    ctx.fillRect(0, GROUND, W, H - GROUND);

    ctx.fillStyle = "#9fded0";
    ctx.fillRect(0, GROUND, W, 7);

    // Tile grid
    ctx.strokeStyle = "rgba(60,150,135,0.35)";
    ctx.lineWidth = 1;
    for (let x = 0; x <= W; x += 60) {
        ctx.beginPath();
        ctx.moveTo(x, GROUND + 7);
        ctx.lineTo(x, H);
        ctx.stroke();
    }
    for (let y = GROUND + 33; y < H; y += 26) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
    }

    // Social distancing markers: "1.5 m" every few tiles
    ctx.font = "bold 11px Arial";
    ctx.textAlign = "center";
    for (let x = 60; x < W; x += 180) {
        ctx.fillStyle = "#f2c200";
        ctx.fillRect(x - 22, GROUND + 22, 44, 6);
        ctx.fillStyle = "rgba(0,0,0,0.55)";
        ctx.fillText("1.5 m", x, GROUND + 44);
    }

    // Red cross stripe along the bottom
    ctx.fillStyle = "#e5484d";
    ctx.fillRect(0, H - 8, W, 8);
    ctx.fillStyle = "white";
    for (let x = 30; x < W; x += 120) {
        ctx.fillRect(x - 10, H - 5, 20, 2);
        ctx.fillRect(x - 1, H - 8, 2, 8);
    }
}

function drawPlatforms() {
    for (const p of platforms) {
        ctx.fillStyle = "#5baacb";
        ctx.fillRect(p.x, p.y, p.w, p.h);

        ctx.fillStyle = "#e9fbff";
        ctx.fillRect(p.x, p.y, p.w, 6);

        ctx.fillStyle = "rgba(255,255,255,0.5)";
        ctx.fillRect(p.x + 8, p.y + 9, p.w - 16, 3);
    }
}

// A surgical mask used as a platform: ear loops, a white nose-wire edge and pleats.
// Group 1 masks are green, all others blue.
function drawMaskPlatform(c) {
    const green = c.g === 1;
    const main  = green ? "#7ac943" : "#79cde8";
    const light = green ? "#c8f7cf" : "#b8e8f7";
    const dark  = green ? "#3fa34d" : "#2d7fa3";

    ctx.save();
    ctx.lineCap = "butt";

    if (c.on) {
        // ear loops
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(c.x - 2, c.y + 9, 8, Math.PI / 2, Math.PI * 1.5);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(c.x + c.w + 2, c.y + 9, 8, -Math.PI / 2, Math.PI / 2);
        ctx.stroke();

        // body: bands that are one low-res pixel tall, so the pleats stay visible
        ctx.fillStyle = "#e4fff3";                       // nose-wire edge
        ctx.fillRect(c.x + 3, c.y, c.w - 6, 3);
        ctx.fillStyle = main;
        ctx.fillRect(c.x, c.y + 3, c.w, 12);
        ctx.fillStyle = light;                           // pleats
        ctx.fillRect(c.x, c.y + 6, c.w, 3);
        ctx.fillRect(c.x, c.y + 12, c.w, 3);
        ctx.fillStyle = dark;                            // bottom edge
        ctx.fillRect(c.x + 3, c.y + 15, c.w - 6, 3);
    } else {
        // mask taken off: dashed ghost of the mask
        ctx.setLineDash([6, 4]);
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 3;
        ctx.strokeRect(c.x + 1.5, c.y + 1.5, c.w - 3, c.h - 3);
        ctx.beginPath();
        ctx.arc(c.x - 2, c.y + 9, 8, Math.PI / 2, Math.PI * 1.5);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(c.x + c.w + 2, c.y + 9, 8, -Math.PI / 2, Math.PI / 2);
        ctx.stroke();
    }
    ctx.restore();
}

function drawExtras() {
    // Staircase from the <ol> list.
    for (const s of getStairPlatforms()) {
        ctx.fillStyle = "#7a5bd0";
        ctx.fillRect(s.x, s.y, s.w, s.h);

        ctx.fillStyle = "#d8ccff";
        ctx.fillRect(s.x, s.y, s.w, 4);

        ctx.fillStyle = "white";
        ctx.font = "bold 10px Arial";
        ctx.textAlign = "center";
        ctx.fillText(s.label, s.x + s.w / 2, s.y + 14);
    }

    // Checkbox platforms are surgical masks: mask ON = solid platform, mask OFF = ghost outline.
    for (const c of checkPlatforms) {
        drawMaskPlatform(c);
    }

    for (const c of checkPlatforms) {
        if (!c.label) continue;
        ctx.fillStyle = c.on ? "#16263a" : "rgba(255,255,255,0.9)";
        ctx.font = "bold 12px Arial";
        ctx.textAlign = "center";
        ctx.fillText(c.label, c.x + c.w / 2, c.y + 14);
    }

    // Platforms moved by sliders.
    for (const p of sliderPlats) {
        ctx.fillStyle = "#8e5bd9";
        ctx.fillRect(p.x, p.y, p.w, p.h);
        ctx.fillStyle = "#dccaff";
        ctx.fillRect(p.x, p.y, p.w, 6);
        ctx.fillStyle = "white";
        ctx.font = "bold 11px Arial";
        ctx.textAlign = "center";
        ctx.fillText(p.label.length === 1 ? p.label : "slider", p.x + p.w / 2, p.y + 15);
    }

    // Ambulance carrying the trampoline.
    if (ambulance) {
        const ax = ambulance.x, ay = GROUND - AMB_H;
        ctx.fillStyle = "#f7f7f7";
        ctx.fillRect(ax, ay, ambulance.w, AMB_H - 6);
        ctx.fillStyle = "#d62828";
        ctx.fillRect(ax, ay + 18, ambulance.w, 6);
        ctx.fillRect(ax + 30, ay + 6, 18, 6);
        ctx.fillRect(ax + 36, ay, 6, 18);
        ctx.fillStyle = "#9ad7ff";
        ctx.fillRect(ax + ambulance.w - 26, ay + 6, 20, 12);
        ctx.fillStyle = Math.floor(animationFrame * 4) % 2 ? "#ff3b3b" : "#3b6bff";
        ctx.fillRect(ax + ambulance.w - 8, ay + 14, 8, 6);
        ctx.fillStyle = "#222";
        for (const wx of [ax + 22, ax + ambulance.w - 24]) {
            ctx.beginPath();
            ctx.arc(wx, GROUND - 4, 9, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    // Slider bridge: dashed guide for the unused length, solid plank for the built part.
    if (bridge) {
        if (bridge.value < bridge.max) {
            ctx.save();
            ctx.setLineDash([6, 4]);
            ctx.strokeStyle = "rgba(200,110,20,0.9)";
            ctx.lineWidth = 2;
            ctx.strokeRect(
                bridge.x + bridge.value + 1,
                bridge.y + 1,
                bridge.max - bridge.value - 2,
                16
            );
            ctx.restore();
        }

        if (bridge.value > 0) {
            ctx.fillStyle = "#d9822b";
            ctx.fillRect(bridge.x, bridge.y, bridge.value, 18);

            ctx.fillStyle = "#ffd29a";
            ctx.fillRect(bridge.x, bridge.y, bridge.value, 6);
        }
    }
}

function drawWalls() {
    if (!walls.length) return;

    // Everything right of the right wall is "outside the box".
    ctx.fillStyle = "rgba(0,0,0,0.22)";
    ctx.fillRect(784, 0, W - 784, H);

    for (const w of walls) {
        ctx.fillStyle = "#3c4a5c";
        ctx.fillRect(w.x, w.y, w.w, w.h);
        ctx.fillStyle = "#6f86a3";
        ctx.fillRect(w.x, w.y, w.w, 4);
    }
}

function drawIce() {
    for (const ice of iceZones) {
        ctx.fillStyle = "#36c9f5";
        ctx.fillRect(ice.x, 420, ice.w, 20);

        ctx.fillStyle = "#d9faff";
        ctx.fillRect(ice.x + 5, 423, ice.w - 10, 4);

        ctx.fillStyle = "rgba(255,255,255,0.7)";

        for (let x = ice.x + 15; x < ice.x + ice.w - 25; x += 80) {
            ctx.fillRect(x, 432, 20, 2);
        }
    }
}

function drawDoor() {
    const x = door.x;
    const y = door.y;

    ctx.fillStyle = "#6541a5";
    ctx.fillRect(x, y, 48, 90);

    ctx.fillStyle = "#b28aff";
    ctx.fillRect(x + 7, y + 8, 34, 82);

    ctx.fillStyle = "#40236f";
    ctx.beginPath();
    ctx.arc(x + 24, y + 15, 15, Math.PI, 0);
    ctx.fill();

    ctx.fillStyle = "#ffe66d";
    ctx.beginPath();
    ctx.arc(x + 36, y + 48, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "white";
    ctx.font = "bold 13px Arial";
    ctx.textAlign = "center";
    ctx.fillText("EXIT", x + 24, y - 10);

    if (door.locked) {
        ctx.fillStyle = "#ffd166";
        ctx.fillRect(x + 14, y + 40, 20, 16);
        ctx.strokeStyle = "#ffd166";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(x + 24, y + 40, 6, Math.PI, 0);
        ctx.stroke();
    }
}

const PINGU_SPRITE = [
    "...nnnnnn...",
    "..nnnnnnnn..",
    ".nnennnnenn.",
    ".nnpbbbbpnn.",
    ".nnnbbbbnnn.",
    "..nmmmmmmn..",
    ".nnyccccccn.",
    "nnyccccccccn",
    "nnyccccccccn",
    "nnyccccccccn",
    ".nyccccccccn",
    "..nycccccnn.",
    ".oooo..oooo."
];
// n navy, e eye, p pupil, b red beak, m mask (worn under the beak), y yellow edge, c cream belly, o orange feet
const PINGU_COLORS = {
    n: "#1b2352", e: "#ffffff", p: "#0b1220", b: "#e8362d",
    m: "#79cde8", y: "#ffd23f", c: "#f6efdc", o: "#ff9a3c"
};

// Pixel-art Pingu, with a face mask pulled down under his beak (each sprite pixel is 3x3 world units).
function drawPinguSprite(x, y, dir) {
    const u = 3;
    x = Math.round(x / u) * u;   // snap to the pixel grid so the sprite stays crisp
    y = Math.round(y / u) * u;
    const cols = PINGU_SPRITE[0].length;
    for (let r = 0; r < PINGU_SPRITE.length; r++) {
        for (let c = 0; c < cols; c++) {
            const ch = PINGU_SPRITE[r][dir < 0 ? cols - 1 - c : c];
            if (ch === ".") continue;
            ctx.fillStyle = PINGU_COLORS[ch];
            ctx.fillRect(x + c * u, y + r * u, u, u);
        }
    }
}

function drawPingu() {
    ctx.save();

    if (transitionPhase === "enter") {
        ctx.globalAlpha = Math.max(0.1, transitionTimer / 0.65);
    }

    const bounce =
        player.grounded && Math.abs(player.vx) > 0
        ? Math.sin(animationFrame * 18) * 2
        : 0;

    drawPinguSprite(player.x, player.y - 1 + bounce, player.direction);

    ctx.restore();
}

function drawOverlay(title, subtitle) {
    ctx.fillStyle = "rgba(0,0,0,0.7)";
    ctx.fillRect(0, 0, W, H);

    ctx.textAlign = "center";
    ctx.fillStyle = "white";
    ctx.font = "bold 42px Arial";
    ctx.fillText(title, W / 2, 220);

    ctx.font = "22px Arial";
    ctx.fillText(subtitle, W / 2, 270);
}

function draw() {
    ctx = lowCtx;
    lowCtx.setTransform(1 / PX, 0, 0, 1 / PX, 0, 0);
    lowCtx.imageSmoothingEnabled = false;
    textQueue.length = 0;

    drawBackground();
    drawGround();
    drawPlatforms();
    drawWalls();
    drawExtras();
    drawIce();
    drawDoor();
    drawSigns();
    drawHazards();
    drawEntities();
    drawPingu();

    // Pingu flew above the top of the canvas: show where he is.
    if (player.y + player.h < 0) {
        ctx.fillStyle = "white";
        ctx.font = "bold 18px Arial";
        ctx.textAlign = "center";
        ctx.fillText("\u25B2 Pingu", player.x + player.w / 2, 22);
    }

    drawNootBubble();
    drawGravityHud();
    updateBubble();

    if (deadTimer > 0) {
        drawOverlay("\uD83E\uDDA0 INFECTED!", "Quarantine for a moment... restarting this level.");
    }

    if (gameFinished) {
        drawOverlay("\uD83C\uDFC6 YOU WON!", "You flattened the curve in all " + levels.length + " levels!");
        ctx.font = "18px Arial";
        ctx.fillText("Refresh the page to play again.", W / 2, 315);
    }

    presentPixelFrame();
}

// --------------------------------------------------
// KEYBOARD
// --------------------------------------------------

document.addEventListener("keydown", function(e) {
    if (pwInput && e.target === pwInput) return; // typing the password


    if (e.key === "Enter" && pwBubble && !pwBubble.hidden) {
        e.preventDefault();
        keys = {};
        pwInput.focus();
        return;
    }

    if (e.key === " " || e.key.startsWith("Arrow")) {
        e.preventDefault();
    }

    keys[e.key] = true;
});

document.addEventListener("keyup", function(e) {
    keys[e.key] = false;
});

// --------------------------------------------------
// MAIN LOOP
// --------------------------------------------------

function gameLoop(timestamp) {
    const dt = Math.min((timestamp - lastTime) / 1000 || 0, 0.03);
    lastTime = timestamp;

    update(dt);
    draw();

    requestAnimationFrame(gameLoop);
}

loadLevel();
requestAnimationFrame(gameLoop);

// Used by the story's ?debug controls. The game itself never needs this.
if (new URLSearchParams(location.search).has("debug")) {
    window.__covid2020 = {
        snapshot: function() {
            return {
                level: currentLevel + 1,
                total: levels.length,
                deaths: deaths,
                finished: gameFinished
            };
        },
        forceWin: function() {
            if (gameFinished) return;
            currentLevel = levels.length;
            gameFinished = true;
            postStory("win", { deaths: deaths, total: levels.length });
        },
        restart: function() {
            restartLevel();
        }
    };
}
