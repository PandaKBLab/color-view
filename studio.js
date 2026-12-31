"use strict";

const SIZE = 128;
const STATUS_ICON_HEIGHT = 12;
const SINGLE_HALF_KEY_WIDTH_SCALE = 1.16;
const COLORS = ["#000000", "#ffffff", "#ff0000", "#00ff00", "#0000ff", "#00ffff", "#ff00ff", "#ffff00"];
const [BLACK, WHITE, RED, GREEN, BLUE, CYAN, , YELLOW] = COLORS;
const COLOR_LABELS = Object.fromEntries(COLORS.map((color,index) => [color,["黑","白","红","绿","蓝","青","品红","黄"][index]]));
const THEME_COLORS = {auto:"跟随屏幕",...COLOR_LABELS};
const SIDES = ["left","right"];
const SIDE_LABEL = {left:"左屏",right:"右屏"};
const PIXELS = {
    A:"25755", B:"65656", C:"74447", D:"65556", E:"74647", F:"74644", G:"74557",
    H:"55755", I:"72227", J:"11156", K:"55655", L:"44447", M:"77555", N:"67553",
    O:"75557", P:"75644", Q:"75571", R:"65655", S:"74617", T:"72222", U:"55557",
    V:"55552", W:"55577", X:"55255", Y:"55222", Z:"71247",
    0:"75557", 1:"26227", 2:"71747", 3:"71717", 4:"55711", 5:"74717",
    6:"74757", 7:"71122", 8:"75757", 9:"75717",
    " ":"00000", "-":"00700", "+":"02720", ".":"00002", "%":"51245", "/":"11244",
    "\\":"44211", "[":"64446", "]":"31113", "'":"22000", ";":"02024", ",":"00024",
    "=":"07070", "\x60":"42000", "↑":"27222", "↓":"22272", "←":"24742", "→":"21712",
};
const READABLE_PIXELS = {
    A:[14,17,17,31,17,17,17], B:[30,17,17,30,17,17,30], C:[14,17,16,16,16,17,14],
    D:[30,17,17,17,17,17,30], E:[31,16,16,30,16,16,31], F:[31,16,16,30,16,16,16],
    G:[14,17,16,23,17,17,15], H:[17,17,17,31,17,17,17], I:[14,4,4,4,4,4,14],
    J:[7,2,2,2,18,18,12], K:[17,18,20,24,20,18,17], L:[16,16,16,16,16,16,31],
    M:[17,27,21,21,17,17,17], N:[17,25,25,21,19,19,17], O:[14,17,17,17,17,17,14],
    P:[30,17,17,30,16,16,16], Q:[14,17,17,17,21,18,13], R:[30,17,17,30,20,18,17],
    S:[15,16,16,14,1,1,30], T:[31,4,4,4,4,4,4], U:[17,17,17,17,17,17,14],
    V:[17,17,17,17,10,10,4], W:[17,17,17,21,21,27,17], X:[17,17,10,4,10,17,17],
    Y:[17,17,10,4,4,4,4], Z:[31,1,2,4,8,16,31],
    0:[14,17,19,21,25,17,14], 1:[4,12,4,4,4,4,14], 2:[14,17,1,6,8,16,31],
    3:[30,1,1,14,1,1,30], 4:[6,10,10,18,31,2,2], 5:[31,16,30,1,1,17,14],
    6:[6,8,16,30,17,17,14], 7:[31,1,2,4,8,8,8], 8:[14,17,17,14,17,17,14],
    9:[14,17,17,15,1,2,12], "%":[25,26,2,4,8,11,19], " ":[0,0,0,0,0,0,0],
};
const COMPACT_FONT = {width:3,height:5,glyphs:PIXELS};
const READABLE_FONT = {width:5,height:7,glyphs:READABLE_PIXELS};
const VALUE_STYLES = [[READABLE_FONT,2],[COMPACT_FONT,2],[READABLE_FONT,1],[COMPACT_FONT,1]];
const CATEGORIES = {status:"状态栏", keys:"按键图", animation:"动图", interaction:"交互"};
const TYPES = {
    status:{category:"status", name:"连接与电量", height:16, min:STATUS_ICON_HEIGHT},
    keys:{category:"keys", name:"键位与外设", height:64, min:32},
    sofleModKeys:{category:"keys", name:"Sofle Mod 按键", height:64, min:32},
    silakkaKeys:{category:"keys", name:"Silakka Mod 按键", height:64, min:32},
    sprite:{category:"animation", name:"方块鸡", height:48, min:16},
    asset:{category:"animation", name:"本地图片／GIF", height:48, min:16},
    layer:{category:"interaction", name:"当前层", height:24, min:16},
    last:{category:"interaction", name:"最近键值", height:24, min:16},
    wpm:{category:"interaction", name:"WPM", height:24, min:16},
    wave:{category:"interaction", name:"WPM 波形", height:32, min:20},
    mods:{category:"interaction", name:"修饰键与锁定", height:16, min:12},
    scene:{category:"animation", name:"联动图案", height:96, min:96, max:96},
    readout:{category:"interaction", name:"主题数据栏", height:16, min:14},
    spacer:{name:"空行", height:4, min:1},
};
const keyOptions = {keys:["键位范围",{local:"本侧",all:"两半键盘"}],keyLayer:["键位层",{active:"跟随当前层",base:"固定基础层"}]};
const statusSources = {local:"本侧",left:"左手",right:"右手"};
const OPTIONS = {
    status:{connectionSource:["连接来源",statusSources],
        batterySource:["电量来源",statusSources],
        icon:["连接图标",{icons:"像素图标与档位",badge:"字母徽标与档位",text:"仅文字",none:"隐藏"}],
        linkColor:["连接颜色",{[CYAN]:"青",...COLOR_LABELS,auto:"跟随模块文字"}],
        battery:["电量图标",{both:"电池格＋百分比",gauge:"电池格",percent:"百分比",none:"隐藏"}],
        batteryColor:["电量颜色",{level:"按电量配色",auto:"跟随模块文字",...COLOR_LABELS}],
        power:["供电与充电",{icons:"插头 / 闪电",text:"PWR / CHG",none:"隐藏"}]},
    scene:{art:["图案主题",PairedThemes.names],
        metric:["主数据",PairedThemes.metrics],
        animation:["播放方式",{loop:"循环",key:"按键触发",still:"静态"}],
        speed:["播放速度",{"1":"1×","2":"2×","0.5":"0.5×","1.5":"1.5×"}]},
    readout:{style:["主题样式",PairedThemes.names],content:["数据内容",PairedThemes.content]},
    keys:keyOptions,
    sofleModKeys:{...keyOptions,keys:["键位范围",{all:"两半键盘",local:"本侧"}]},
    silakkaKeys:{...keyOptions,keys:["键位范围",{all:"两半键盘",local:"本侧"}]},
    sprite:{animation:["播放方式",{loop:"循环",key:"按键触发",still:"静态"}]},
    asset:{animation:["播放方式",{loop:"循环",key:"按键触发",still:"静态"}]},
};
for (const [type,styles] of Object.entries(ModuleStyles.names)) {
    OPTIONS[type]={
        appearance:["显示样式",{classic:"经典",...styles}],
        accent:["强调色",{auto:"自动配色",...COLOR_LABELS}],
    };
    if (type==="wpm") OPTIONS[type].range=["满刻度",{"60":"60 WPM","120":"120 WPM","180":"180 WPM","240":"240 WPM"}];
}
const MODIFIERS = ["Ctrl", "Shift", "Alt", "GUI", "Caps", "Num"];
const LAYERS = ["QWERTY", "FUNCTION", "LAYER 2", "LAYER 3", "LAYER 4", "LAYER 5", "LAYER 6", "LAYER 7"];
const by = id => document.getElementById(id);
const each = selector => [...document.querySelectorAll(selector)];
const STORAGE = "color-view-studio-prototype-v1";

function createModule(type, values = {}) {
    if (!Object.hasOwn(TYPES,type)) throw Error("模块类型无效");
    const template = TYPES[type];
    const height = values.height ?? template.height;
    if (!Number.isInteger(height) || height < template.min || height > (template.max ?? SIZE)) {
        throw Error(t("可设高度为 {min}–{max} px",{min:template.min,max:template.max ?? SIZE}));
    }
    let name = type === "spacer" ? template.name : String(values.name ?? template.name).trim().slice(0,24);
    if (type === "silakkaKeys" && name === "Silakka 按键") name = template.name;
    const module = {type, name:name || template.name, height};
    if (type !== "spacer") {
        module.foreground = COLORS.includes(values.foreground) ? values.foreground : "auto";
        module.background = COLORS.includes(values.background) ? values.background : "auto";
    }
    for (const [field,[, choices]] of Object.entries(OPTIONS[type] || {})) {
        // Legacy and classic modules retain their original JSON representation.
        if (field==="appearance" && !Object.hasOwn(ModuleStyles.names[type],values[field])) continue;
        if (field==="accent" && !module.appearance) continue;
        if (field==="range" && module.appearance!=="arcade") continue;
        const fallback=field==="range" ? "120" : Object.keys(choices)[0];
        module[field] = Object.hasOwn(choices, values[field]) ? String(values[field]) : fallback;
    }
    return module;
}

const totalHeight = modules => modules.reduce((total,module) => total + module.height, 0);

function preset(name) {
    if (Object.hasOwn(ModuleStyles.presets,name)) {
        const modules=ModuleStyles.presets[name].map(([type,height,appearance,accent])=>
            createModule(type,{height,appearance,accent}));
        modules.unshift(createModule("status"));
        return {preset:name,theme:"dark",rotation:0,enabled:true,modules};
    }
    const content = {status:"layer",pixel:"sprite",keys:"keys"};
    const modules = [createModule("status"), createModule(content[name],{height:88}), createModule("mods")];
    return {preset:name, theme:"dark", rotation:0, enabled:true, modules};
}

function defaultConfig() {
    return {version:3,trackball:false,keymap:null,library:[],screens:{left:preset("status"),right:preset("status")}};
}

function migrateModules(screen) {
    if (!Array.isArray(screen.order) || !Array.isArray(screen.enabled)) throw Error("模块数据不完整");
    const order = [...new Set(screen.order)].filter(type =>
        ["status","feature","keys","mods"].includes(type) && screen.enabled.includes(type));
    const flexible = order.filter(type => type === "feature" || type === "keys");
    const room = SIZE - 16 * (order.length - flexible.length);
    const regular = flexible.length ? Math.floor(room / flexible.length) : 0;
    return order.map(type => {
        const height = flexible.includes(type)
            ? (type === flexible.at(-1) ? room - regular * (flexible.length - 1) : regular) : 16;
        const variant = ["layer","sprite","last","wpm","asset"].includes(screen.feature) ? screen.feature : "layer";
        return createModule(type === "feature" ? variant : type, {...screen,height});
    });
}

function validate(raw) {
    const result = defaultConfig();
    if (!raw || ![1,2,3].includes(raw.version) || !raw.screens) throw Error("配置格式不匹配");
    const readModule = value => {
        if (!value || !Number.isInteger(value.height) || typeof value.name !== "string") throw Error("模块数据不完整");
        return createModule(value.type,value);
    };
    if (raw.version >= 2) {
        if (!Array.isArray(raw.library) || raw.library.length > 40) throw Error("自定义模块库无效");
        result.library = raw.library.map(readModule);
        if (result.library.some(module => module.type === "spacer")) throw Error("空行应放在布局中");
    }
    result.trackball = raw.trackball === true || raw.hardware === "DB";
    result.keymap = ZmkLayout.validate(raw.keymap);
    for (const side of SIDES) {
        const value = raw.screens[side];
        if (!value || (raw.version >= 2 && !Array.isArray(value.modules))) throw Error("模块数据不完整");
        const modules = raw.version === 1 ? migrateModules(value) : value.modules.map(readModule);
        if (totalHeight(modules) > SIZE) throw Error("模块总高度超过 128 px");
        result.screens[side] = {
            preset:["status","pixel","keys",...Object.keys(ModuleStyles.presets),...Object.keys(PairedThemes.names)].includes(value.preset) ? value.preset : "custom",
            theme:value.theme === "light" ? "light" : "dark", rotation:value.rotation === 180 ? 180 : 0,
            enabled:raw.version === 3 ? value.enabled !== false : !(raw.hardware === "DB" && side === "right"), modules,
        };
    }
    syncPlayback(result);
    return result;
}

function syncPlayback(project,source) {
    const scenes = SIDES.flatMap(hand=>project.screens[hand].modules).filter(m=>m.type==="scene");
    const timing = source || scenes[0];
    for (const m of scenes) {
        m.animation = timing.animation;
        m.speed = timing.speed;
    }
}

// Updating speed must not turn a waiting key trigger into a paused frame.
// Both the inspector and the transport use this same clock transition.
function setSceneSpeed(module,speed) {
    const now=performance.now();
    const index=PairedThemes.frame(module,now);
    const playing=PairedThemes.playing(module,now);
    module.speed=speed;
    syncPlayback(config,module);
    if (playing) {
        PairedThemes.seek(index);
        PairedThemes.play(module,now);
    }
}

// Only a first visit starts with Block Isles. Existing and imported screens
// retain their modules, colours, names, rotation and power settings.
const assets = new WeakMap();
let config = StudioDraft.read();
if (!config) {
    config = defaultConfig();
    config.screens = Object.fromEntries(SIDES.map(hand=>[hand,pairedScreen(hand,"isles")]));
}
let side = SIDES.find(hand => config.screens[hand].enabled) ?? "left";
const settings = () => config.screens[side];
let selectedIndex = settings().modules.findIndex(m=>m.type==="scene");
let geometry;
const DEFAULT_STATUS = {endpoint:"BLE",profile:1,battery:78,usb:false,charge:false};
const STATUS_SCENES = {
    bt1:DEFAULT_STATUS,
    bt2:{...DEFAULT_STATUS,profile:2},
    usb:{...DEFAULT_STATUS,endpoint:"USB",usb:true},
    offline:{...DEFAULT_STATUS,endpoint:"OFF"},
    low:{...DEFAULT_STATUS,battery:15},
    charging:{...DEFAULT_STATUS,profile:2,usb:true,charge:true},
};
const state = {
    statusBySide:Object.fromEntries(SIDES.map(hand=>[hand,{...DEFAULT_STATUS}])),
    layer:0, held:new Set(),
    manual:new Set(), caps:false, num:false, last:"", device:"", deviceUntil:0, kicked:0,
    scroll:false, recent:[], flashed:new Map(), simulated:0,
};
let toastTimeout;
const canvases = Object.fromEntries(SIDES.map(hand => [hand,by("lcd-"+hand)]));
const displays = Object.fromEntries(SIDES.map(hand => [hand,canvases[hand].getContext("2d")]));
const back = Object.assign(document.createElement("canvas"), {width:SIZE,height:SIZE});
const pen = back.getContext("2d");
for (const ctx of Object.values(displays)) ctx.imageSmoothingEnabled = false;
pen.imageSmoothingEnabled = false;

function note(text) {
    const el = by("toast");
    clearTimeout(toastTimeout);
    el.textContent = t(text);
    el.hidden = false;
    toastTimeout = setTimeout(() => { el.hidden = true; }, 3000);
}

function save() {
    StudioWorkspace.record();
    StudioDraft.write();
}

function update(hand,key,value) {
    const s = config.screens[hand];
    if (s[key] === value) return;
    s[key] = value;
    save(); refreshControls();
}

function layoutChanged(focus) {
    settings().preset = "custom";
    save();
    refreshControls(focus);
}

function paint(x, y, w, h, color) {
    pen.fillStyle = color;
    pen.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function strokeBox(x,y,w,h,color) {
    paint(x,y,w,1,color); paint(x,y+h-1,w,1,color);
    paint(x,y,1,h,color); paint(x+w-1,y,1,h,color);
}

function textWidth(value,scale,font=COMPACT_FONT) {
    return Math.max(0,value.length*(font.width+1)-1)*scale;
}

function bitmap(text,x,y,scale,color,font=COMPACT_FONT) {
    for (const character of String(text).toUpperCase()) {
        const glyph = font.glyphs[character];
        const cellHeight = glyph ? font.height : COMPACT_FONT.height;
        const cellWidth = glyph ? font.width : COMPACT_FONT.width;
        const rows = glyph || PIXELS[character] || PIXELS["-"];
        const offsetX = Math.floor((font.width-cellWidth)/2)*scale;
        const offsetY = Math.floor((font.height-cellHeight)/2)*scale;
        for (let row = 0; row < cellHeight; row++) for (let col = 0; col < cellWidth; col++) {
            if (Number(rows[row]) & (1 << (cellWidth-1-col))) {
                paint(x+offsetX+col*scale,y+offsetY+row*scale,scale,scale,color);
            }
        }
        x += scale*(font.width+1);
    }
}

function center(text,x,y,w,h,scale,color,font=COMPACT_FONT) {
    bitmap(text,x+Math.floor((w-textWidth(text,scale,font))/2),y+Math.floor((h-font.height*scale)/2),scale,color,font);
}

function paletteOptions() {
    const names = ["黑","白","红","绿","蓝","青","品红","黄"];
    COLORS.forEach((color,i) => {
        const dot = document.createElement("i");
        dot.style.backgroundColor = color;
        dot.title = t(names[i]);
        by("palette").append(dot);
    });
}

function makeChickenFrame(frame) {
    const sprite = Object.assign(document.createElement("canvas"),{width:SIZE,height:SIZE});
    const p = sprite.getContext("2d");
    const rectangle = (color,x,y,w,h) => { p.fillStyle = color; p.fillRect(x,y,w,h); };
    const hop = [0,7,16,8][frame];
    const x = 32 + [0,7,14,7][frame];
    rectangle(CYAN,0,0,SIZE,SIZE);
    rectangle(WHITE,8,27,27,7); rectangle(WHITE,18,20,12,7);
    rectangle(WHITE,88,15,30,7); rectangle(WHITE,98,8,14,7);
    rectangle(BLACK,0,102,SIZE,26); rectangle(GREEN,0,96,SIZE,10);
    for (const col of [7,21,98,110,119]) rectangle(GREEN,col,92,4,4);
    rectangle(WHITE,x,60-hop,38,23); rectangle(WHITE,x+26,39-hop,23,28);
    rectangle(WHITE,x-8,54-hop,11,13); rectangle(RED,x+29,35-hop,14,5);
    rectangle(YELLOW,x+49,50-hop,10,7); rectangle(RED,x+42,57-hop,7,8);
    rectangle(BLACK,x+40,46-hop,5,5); rectangle(YELLOW,x+7,65-hop,16,8);
    rectangle(YELLOW,x+8,83-hop,6,13-frame); rectangle(YELLOW,x+24,83-hop,6,10+(frame%2)*3);
    return sprite;
}

const chickenFrames = [0,1,2,3].map(makeChickenFrame);
const chicken = [0,1,2,3,2,1].map((frame,i) => ({
    canvas:chickenFrames[frame], ms:[280,100,100,150,100,100][i],
}));

function animationFrame(frames, mode, now) {
    if (mode === "still" || (mode === "key" && !state.kicked)) return frames[0].canvas;
    const duration = frames.reduce((total,f) => total + f.ms, 0);
    let time = mode === "loop" ? now % duration : now - state.kicked;
    if (time >= duration) return frames[0].canvas;
    for (const frame of frames) {
        if (time < frame.ms) return frame.canvas;
        time -= frame.ms;
    }
    return frames[0].canvas;
}

const BLUETOOTH_ICON = [
    "....##...", "....###..", "....#.##.",
    "##..#..##", ".##.#.##.", "..####...",
    "..####...", ".##.#.##.", "##..#..##",
    "....#.##.", "....###..", "....##...",
];
const DISCONNECTED_MARK = [
    "##..##", ".####.", "..##..",
    ".####.", "##..##",
];
const BLUETOOTH_PROFILE_FONT = {width:5,height:7,glyphs:{
    1:[12,28,12,12,12,12,30], 2:[14,27,3,6,12,24,31], 3:[30,3,3,14,3,3,30],
    4:[11,27,27,27,31,3,3], 5:[31,24,24,30,3,3,30],
}};
const USB_CONNECTED_ICON = [
    "..........###.......", ".........#####......", ".......#######......",
    "......###.###....#..", ".###.###.........##.", "####################",
    "####################", ".###....##.......##.", ".........##.####.#..",
    "..........######....", "............####....", "............####....",
];
const USB_POWER_ICON = [
    ".#.#.", ".#.#.", "#####",
    "#...#", ".###.", "..#..",
    "..#..",
];
const CHARGING_ICON = [
    ".....#####", "....#####.", "...#####..",
    "...####...", "..####....", ".########.",
    "########..", "....####..", "...####...",
    "...###....", "..##......", "..#.......",
];
const BATTERY_LEVEL_COLORS = [RED, RED, YELLOW, GREEN, GREEN];
const STATUS_COLUMNS = {connectionIcon:5,connectionText:27,power:49,charging:63,battery:79,rightEdge:124};

function drawStatusPixels(rows,x,y,color) {
    for (const [row, pixels] of rows.entries()) {
        for (let column = 0; column < pixels.length; column++) {
            if (pixels[column] === "#") paint(x+column,y+row,1,1,color);
        }
    }
}

function drawBatteryGauge(x,y,bars,outline,fill) {
    paint(x+1,y,13,1,outline);
    paint(x+1,y+11,13,1,outline);
    paint(x,y+1,1,10,outline);
    paint(x+14,y+1,1,10,outline);
    paint(x+15,y+4,2,4,outline);
    paint(x+17,y+5,1,2,outline);
    for (let bar = 0; bar < bars; bar++) paint(x+2+3*bar,y+2,2,8,fill);
}

function drawStatus(module,y,h,fg,screen,statusBySide) {
    const connectionSide = module.connectionSource === "local" ? screen : module.connectionSource;
    const batterySide = module.batterySource === "local" ? screen : module.batterySource;
    const {endpoint,profile} = statusBySide[connectionSide];
    const {battery,usb,charge} = statusBySide[batterySide];
    const columns = STATUS_COLUMNS;
    const iconY = y + Math.floor((h-STATUS_ICON_HEIGHT)/2);
    const shortTextY = y + Math.floor((h-COMPACT_FONT.height)/2);
    const readableTextY = y + Math.floor((h-READABLE_FONT.height)/2);
    const link = endpoint === "BLE" ? "BT" + profile : endpoint;
    const linkColor = module.linkColor === "auto" ? fg : module.linkColor;
    const levelColor = module.batteryColor === "level";
    const automaticColor = levelColor || module.batteryColor === "auto";
    const batteryColor = automaticColor ? fg : module.batteryColor;
    const lowBattery = automaticColor && battery < 20;

    if (module.icon === "icons") {
        if (endpoint === "USB") {
            drawStatusPixels(USB_CONNECTED_ICON,columns.connectionIcon,iconY,GREEN);
        } else if (endpoint === "BLE") {
            drawStatusPixels(BLUETOOTH_ICON,columns.connectionIcon,iconY,BLUE);
            bitmap(profile,columns.connectionIcon+11,iconY+5,1,BLUE,BLUETOOTH_PROFILE_FONT);
        } else {
            drawStatusPixels(DISCONNECTED_MARK,columns.connectionIcon+2,iconY+3,RED);
        }
    } else if (module.icon === "badge") {
        const badgeY = y + Math.floor((h-9)/2);
        paint(columns.connectionIcon,badgeY,10,9,linkColor);
        const ink = linkColor === BLACK || linkColor === "#0000ff" ? WHITE : BLACK;
        center(link[0],columns.connectionIcon,badgeY,10,9,1,ink);
    }
    if (module.icon !== "none") {
        const ink = module.icon === "text" ? linkColor : fg;
        bitmap(link,columns.connectionText,readableTextY,1,ink,READABLE_FONT);
    }

    if (module.power === "text") {
        if (usb) bitmap("PWR",columns.power,shortTextY,1,fg);
        if (charge) bitmap("CHG",columns.charging,shortTextY,1,fg);
    } else if (module.power === "icons") {
        if (usb) drawStatusPixels(USB_POWER_ICON,columns.power,readableTextY,fg);
        if (charge) drawStatusPixels(CHARGING_ICON,columns.charging,iconY,YELLOW);
    }

    if (module.battery === "gauge" || module.battery === "both") {
        const bars = Math.ceil(battery/25);
        const outline = levelColor && bars === 0 ? RED : batteryColor;
        const fill = levelColor ? BATTERY_LEVEL_COLORS[bars] : lowBattery ? RED : batteryColor;
        drawBatteryGauge(columns.battery,iconY,bars,outline,fill);
    }
    if (module.battery === "percent" || module.battery === "both") {
        const number = battery + "%";
        const x = columns.rightEdge - textWidth(number,1,READABLE_FONT);
        bitmap(number,x,readableTextY,1,lowBattery ? RED : batteryColor,READABLE_FONT);
    }
    if (module.icon !== "none" && endpoint === "OFF" && h > STATUS_ICON_HEIGHT) paint(4,y+h-1,120,1,fg);
}

function modifiers() {
    const on = new Set(state.manual);
    for (const position of state.held) {
        const key = binding(position);
        if (MODIFIERS.slice(0,4).includes(key)) on.add(key);
    }
    if (state.caps) on.add("Caps");
    if (state.num) on.add("Num");
    return on;
}

function drawMods(y,h,fg) {
    const on = modifiers();
    const labels = ["CTL","SFT","ALT","GUI","CAP","NUM"];
    const top = y + Math.floor((h-10)/2);
    for (let i = 0; i < labels.length; i++) {
        const x = 5 + i * 20;
        const active = on.has(MODIFIERS[i]);
        if (active) paint(x,top,18,10,YELLOW);
        else strokeBox(x,top,18,10,fg);
        center(labels[i],x,top,18,10,1,active ? BLACK : fg);
    }
}

function drawAnimation(module,y,h,fg,now) {
    const frames = module.type === "sprite" ? chicken : assets.get(module);
    if (!frames) { center("ADD IMAGE",0,y,SIZE,h,2,fg); return; }
    const frameSize = Math.min(h-4,SIZE-8);
    const offsetX = Math.floor((SIZE-frameSize)/2);
    const offsetY = y + Math.floor((h-frameSize)/2);
    pen.drawImage(animationFrame(frames,module.animation,now),offsetX,offsetY,frameSize,frameSize);
}

function drawValue(y,h,fg,label,value) {
    center(label,0,y,SIZE,8,1,fg);
    const [font,scale] = VALUE_STYLES.find(([font,size])=>font.height*size <= h-8 && textWidth(value,size,font) <= 120);
    center(value,0,y+8,SIZE,h-8,scale,fg,font);
}

function drawWave(y,h,fg,now) {
    const samples = Array(12).fill(0);
    for (const time of state.recent) {
        const sample = 11 - Math.floor((now - time)/5000);
        if (sample >= 0 && sample < samples.length) samples[sample]++;
    }
    const max = Math.max(1,...samples);
    const bottom = y + h - 3;
    bitmap("WPM "+wpm(),5,y+2,1,fg);
    paint(5,bottom,118,1,fg);
    const levels = samples.map(count => bottom - Math.round(count * (h-12) / max));
    for (let index = 1; index < levels.length; index++) {
        const from = levels[index-1], to = levels[index];
        const x = 8 + (index-1)*10;
        const steps = Math.max(10,Math.abs(to-from));
        for (let step = 0; step <= steps; step++) {
            paint(x + 10*step/steps,from + (to-from)*step/steps,1,1,fg);
        }
    }
}

const binding = (position,layer=state.layer,keymap=config.keymap,example=geometry?.kind === "silakka-demo" ? SILAKKA : SOFLE) =>
    ZmkLayout.binding(keymap,layer,position,example)?.label || "-";
const layerNames = () => config.keymap?.layers.map(layer => layer.name) ?? LAYERS;
const pixelText = (text,fallback) => /^[\x20-\x7e↑↓←→]+$/.test(text) ? text.slice(0,24) : fallback;

function screenKey(position,view) {
    const long = binding(position,view.layer,view.keymap,view.example);
    if (view.sofle && (position === 51 || position === 54) && /^L\d+$/.test(long)) return "FN";
    const tiny = view.sofle || view.example === SILAKKA
        ? {Esc:"ES",Tab:"TB",Caps:"CP",Shift:"SH",Ctrl:"CT",GUI:"GU",Alt:"AL",Fn:"FN",Space:"SP",Enter:"EN",Bksp:"BS",Mute:"MU"}
        : {Space:"SP",Enter:"ENT",Shift:"SFT",Ctrl:"CTL",Bksp:"BK",Mute:"MT",Caps:"CAP"};
    const label = tiny[long] || long;
    return pixelText(label,"-").slice(0,3);
}

function layoutBounds(keys) {
    if (!keys.length) return {x:0,y:0,w:100,h:100};
    const x = Math.min(...keys.map(key => key[2]));
    const y = Math.min(...keys.map(key => key[3]));
    return {x,y,w:Math.max(...keys.map(key=>key[2]+key[4]))-x,h:Math.max(...keys.map(key=>key[3]+key[5]))-y};
}

function touchingKeys(keys) {
    return keys.map(([id,hand,x,y,w,h]) => {
        const right = x+w, bottom = y+h;
        let edgeX = Infinity, edgeY = Infinity;
        for (const [other,,xx,yy,ww,hh] of keys) {
            if (other === id) continue;
            const overlapY = Math.min(bottom,yy+hh) - Math.max(y,yy);
            const overlapX = Math.min(right,xx+ww) - Math.max(x,xx);
            if (xx >= right && xx-right <= Math.min(w,ww)*0.24 && overlapY >= Math.min(h,hh)/2) edgeX = Math.min(edgeX,xx);
            if (yy >= bottom && yy-bottom <= Math.min(h,hh)*0.24 && overlapX >= Math.min(w,ww)/2) edgeY = Math.min(edgeY,yy);
        }
        return [id,hand,x,y,Number.isFinite(edgeX) ? edgeX-x : w,Number.isFinite(edgeY) ? edgeY-y : h];
    });
}

function displayGeometry(groups) {
    const displayKeys = groups.map(touchingKeys);
    return {displayKeys,displayBounds:displayKeys.map(layoutBounds)};
}

function faceGeometry({cells,fiveWay,encoderPress}) {
    return {...displayGeometry([0,1].map(hand=>cells.filter(key=>key[1]===hand))),fiveWay,encoderPress};
}

const sofleModGeometry = faceGeometry(SOFLE_MOD_FACE);
const silakkaGeometry = faceGeometry(SILAKKA);
const useSilakkaExample = () => SIDES.some(hand => {
    const screen = config.screens[hand];
    return screen.enabled && screen.modules.some(module=>module.type === "silakkaKeys");
});

function prepareGeometry() {
    geometry = ZmkLayout.geometry(config.keymap,useSilakkaExample() ? SILAKKA : SOFLE);
    geometry.groups = [0,1].map(hand => geometry.keys.filter(key => key[1] === hand));
    geometry.bounds = geometry.groups.map(layoutBounds);
    const sampleControls = geometry.keys.length === 64 && (geometry.kind === "sofle-demo" || /sofle/i.test(config.keymap?.file || ""));
    const controls = matchesSilakka() ? SILAKKA : sampleControls ? SOFLE_MOD_FACE : null;
    geometry.fiveWay = controls?.fiveWay ?? [];
    geometry.encoderPress = controls?.encoderPress ?? null;
    const peripheralPositions = new Set([...geometry.fiveWay,geometry.encoderPress]);
    Object.assign(geometry,displayGeometry(geometry.groups.map(keys=>keys.filter(key=>!peripheralPositions.has(key[0])))));
    geometry.layerNames = layerNames();
}

const keyIsActive = (id,now) => state.held.has(id) || (state.flashed.get(id) ?? 0) > now;
const isKeyModule = module => TYPES[module.type]?.category === "keys";
const matchesSofleMod = () => !config.keymap || geometry.keys.length === 64 &&
    (geometry.kind === "sofle-demo" || /sofle[ _-]*mod/i.test(config.keymap.file));
const matchesSilakka = () => geometry.kind === "silakka-demo" ||
    geometry.kind === "physical-dtsi" && ZmkLayout.isSilakka(config.keymap);

function drawKeyGrid(view,group,x,y,w,h,fg,now,widthScale=1) {
    const dims = view.board.displayBounds[group];
    const keys = view.board.displayKeys[group];
    if (!keys.length) { center("NO KEYS",x,y,w,h,1,fg); return; }
    const scale = Math.min((w-1)/dims.w,(h-1)/dims.h);
    const horizontal = Math.min((w-1)/dims.w,scale*widthScale);
    const left = x+(w-1-dims.w*horizontal)/2;
    const top = y+(h-1-dims.h*scale)/2;
    const cells = keys.map(([id,,x,y,w,h]) => {
        const startX = Math.round(left+(x-dims.x)*horizontal), startY = Math.round(top+(y-dims.y)*scale);
        return {id,x:startX,y:startY,w:Math.max(2,Math.round(left+(x+w-dims.x)*horizontal)-startX+1),
            h:Math.max(2,Math.round(top+(y+h-dims.y)*scale)-startY+1),down:view.live && keyIsActive(id,now)};
    });
    for (const cell of cells) {
        if (cell.down && cell.w > 2 && cell.h > 2) paint(cell.x+1,cell.y+1,cell.w-2,cell.h-2,GREEN);
    }
    for (const cell of cells) strokeBox(cell.x,cell.y,cell.w,cell.h,fg);
    for (const cell of cells) {
        const {id,x,y,w,h,down} = cell;
        if (h < 7 || w < 5) continue;
        const room = w - (w >= 7 ? 4 : 2);
        const key = screenKey(id,view);
        const label = textWidth(key,1) <= w-2 ? key : key.slice(0,Math.floor((room+1)/4));
        const font = h >= 11 && textWidth(label,1,READABLE_FONT) <= room ? READABLE_FONT : COMPACT_FONT;
        center(label,x,y,w,h,1,down ? BLACK : fg,font);
    }
}

function encoderValues(layer,keymap=config.keymap) {
    if (!keymap) return {clockwise:"Vol+",counterclockwise:"Vol-"};
    const current = keymap.layers[layer]?.encoders?.[0];
    const base = keymap.layers[0]?.encoders?.[0];
    return !current || current.transparent ? base : current;
}

function peripheralLabel(label) {
    const short = {Enter:"EN",Mute:"MU","Vol-":"V-","Vol+":"V+",Space:"SP",Bksp:"BK",PgUp:"PU",PgDn:"PD",PG_UP:"PU",PG_DN:"PD"};
    return short[label] || pixelText(label || "--","--").slice(0,2);
}

function drawDpad(x,y,color) {
    paint(x+3,y,3,9,color);
    paint(x,y+3,9,3,color);
}

function drawKnob(x,y,color) {
    const rows = [28,34,65,73,65,34,28];
    for (let row=0; row<rows.length; row++) for (let col=0; col<7; col++) {
        if (rows[row] & (64>>col)) paint(x+col+1,y+row+1,1,1,color);
    }
}

function drawFooterValue(hand,values,x,y,w,h,fg,boxed=false) {
    const tokens = [{label:hand},...values.map(value=>({...value, inset:boxed ? 2 : 0}))];
    const gap = boxed ? 1 : 3;
    const width = tokens.reduce((total,{label,inset=0})=>total+textWidth(label,1)+2*inset,0)+gap*(tokens.length-1);
    const top = y+Math.floor((h-5)/2);
    let left = x+Math.floor((w-width)/2);
    for (const {label,active,inset=0} of tokens) {
        const size = textWidth(label,1);
        if (active) paint(left+inset-1,top-1,size+2,7,YELLOW);
        if (inset) strokeBox(left,top-2,size+2*inset,9,active ? YELLOW : fg);
        bitmap(label,left+inset,top,1,active ? BLACK : fg);
        left += size+2*inset+gap;
    }
}

function drawKeys(module,y,h,fg,now,screen) {
    const all = module.keys === "all", left = screen === "left";
    const sofle = module.type === "sofleModKeys", silakka = module.type === "silakkaKeys";
    const live = silakka ? matchesSilakka()
        : sofle ? matchesSofleMod() && geometry.kind !== "silakka-demo" : true;
    const board = silakka ? silakkaGeometry : sofle ? sofleModGeometry : geometry;
    const layer = module.keyLayer === "base" || !live ? 0 : state.layer;
    const keymap = live ? config.keymap : null;
    const example = silakka || !sofle && geometry.kind === "silakka-demo" ? SILAKKA : SOFLE;
    const view = {board,layer,keymap,live,sofle,example};
    const rotations = encoderValues(layer,keymap);
    const showFive = (all || left) && board.fiveWay.length > 0;
    const showEncoder = (all || !left) && (board.encoderPress !== null || Boolean(rotations));
    const device = live && now < state.deviceUntil ? state.device : "";
    const footer = showFive || showEncoder ? 10 : 0;
    const body = h-footer-2;
    if (all) {
        const gridWidth = sofle ? 57 : silakka ? 58 : 50;
        drawKeyGrid(view,0,sofle ? 1 : 2,y+1,gridWidth,body,fg,now);
        drawKeyGrid(view,1,sofle ? 70 : silakka ? 68 : 76,y+1,gridWidth,body,fg,now);
    } else {
        const gridWidth = silakka ? 102 : 100;
        drawKeyGrid(view,Number(!left),left ? 2 : 126-gridWidth,y+1,gridWidth,body,fg,now,SINGLE_HALF_KEY_WIDTH_SCALE);
    }

    const middle = all ? 64 : left ? 112 : 16;
    const iconY = y + Math.max(0,Math.min(Math.floor(body*0.24),body-20));
    const five = showFive ? board.fiveWay.map(id=>({label:peripheralLabel(binding(id,layer,keymap,example)),active:live && keyIsActive(id,now)})) : [];
    const encoder = showEncoder ? [
        {label:peripheralLabel(rotations?.counterclockwise),active:device === "VOL-"},
        {label:peripheralLabel(board.encoderPress !== null ? binding(board.encoderPress,layer,keymap,example) : ""),
            active:device === "MUTE" || live && keyIsActive(board.encoderPress,now)},
        {label:peripheralLabel(rotations?.clockwise),active:device === "VOL+"},
    ] : [];
    if (showFive) drawDpad(middle-(all ? 11 : 4),iconY,five.some(item=>item.active) ? YELLOW : fg);
    if (showEncoder) drawKnob(middle+(all ? 2 : -4),iconY,encoder.some(item=>item.active) ? YELLOW : fg);
    if ((sofle || silakka) && all && iconY >= y+7) {
        bitmap("L",middle-8,iconY-7,1,fg);
        bitmap("R",middle+5,iconY-7,1,fg);
    }

    const badgeY = iconY + (showFive || showEncoder ? 12 : 2);
    const badge = "L" + layer;
    const badgeWidth = Math.max(15,textWidth(badge,1)+4);
    paint(middle-Math.floor(badgeWidth/2),badgeY,badgeWidth,8,GREEN);
    center(badge,middle-Math.floor(badgeWidth/2),badgeY,badgeWidth,8,1,BLACK);
    if (device && /^(SC |CLICK|MOVE|SCROLL)/.test(device) && badgeY+16 < y+body) {
        center(device.slice(0,5),middle-11,badgeY+9,22,7,1,fg);
    }
    if (footer) {
        const footerY = y+h-footer;
        if (!silakka) paint(2,footerY,124,1,fg);
        if (showFive) drawFooterValue("L",five,0,footerY+1,all ? 64 : 128,footer-1,fg,silakka);
        if (showEncoder) drawFooterValue("R",encoder,all ? 64 : 0,footerY+1,all ? 64 : 128,footer-1,fg,silakka);
    }
}

function drawModule(module,y,screenColor,now,screen,statusBySide=state.statusBySide) {
    const {height:h,type} = module;
    if (type === "spacer") return;
    pen.save();
    pen.beginPath();
    pen.rect(0,y,SIZE,h);
    pen.clip();
    const {background:bg,foreground:fg} = moduleColors(module,screenColor);
    if (bg !== screenColor) paint(0,y,SIZE,h,bg);
    if (module.appearance) {
        ModuleStyles.draw(module,y,fg,bg,now);
        pen.restore();
        return;
    }
    if (type === "status") drawStatus(module,y,h,fg,screen,statusBySide);
    if (type === "mods") drawMods(y,h,fg);
    if (isKeyModule(module)) drawKeys(module,y,h,fg,now,screen);
    if (type === "sprite" || type === "asset") drawAnimation(module,y,h,fg,now);
    if (type === "scene") PairedThemes.scene(module,y,fg,now,screen);
    if (type === "readout") PairedThemes.readout(module,y,fg,now,screen,bg);
    if (type === "layer") drawValue(y,h,fg,"LAYER "+state.layer,pixelText(geometry.layerNames[state.layer] || "","LAYER "+state.layer));
    if (type === "last") drawValue(y,h,fg,"LAST KEY",pixelText(state.last || "-","-"));
    if (type === "wpm") drawValue(y,h,fg,"WPM",String(wpm()));
    if (type === "wave") drawWave(y,h,fg,now);
    pen.restore();
}

function drawScreen(now,screen) {
    const s = config.screens[screen];
    if (!s.enabled) return;
    const ctx = displays[screen];
    const screenColor = s.theme === "dark" ? BLACK : WHITE;
    paint(0,0,SIZE,SIZE,screenColor);
    let y = 0;
    for (const module of s.modules) {
        drawModule(module,y,screenColor,now,screen);
        y += module.height;
    }
    ctx.setTransform(s.rotation === 180 ? -1 : 1,0,0,s.rotation === 180 ? -1 : 1,
        s.rotation === 180 ? 128 : 0,s.rotation === 180 ? 128 : 0);
    ctx.drawImage(back,0,0);
    ctx.resetTransform();
}

function drawScreens(now) {
    while (state.recent.length && now - state.recent[0] >= 60000) state.recent.shift();
    for (const hand of SIDES) drawScreen(now,hand);
    drawLibraryPreview(now);
}

const wpm = () => Math.round(state.recent.length/5);

function optionSelect(label, key, choices, value, onChange) {
    const field = document.createElement("label");
    field.className = "option-row";
    field.textContent = t(label);
    const select = document.createElement("select");
    select.id = "option-" + key;
    for (const [item, name] of Object.entries(choices)) select.add(new Option(t(name),item));
    select.value = value;
    select.onchange = () => onChange(select.value,select.id);
    field.append(select);
    return field;
}

function toolButton(label, action, title = label) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = t(label);
    button.setAttribute("aria-label",t(title));
    button.onclick = action;
    return button;
}

function moduleName(module) {
    return module.name===TYPES[module.type].name ? t(module.name) : module.name;
}

function insertModule(template,target=null) {
    const modules = settings().modules;
    const replacing = target && modules.includes(target);
    const available = SIZE - totalHeight(modules) + (replacing ? target.height : 0);
    if (template.height > available) {
        const message = t("剩余 {available} px，{module} 需要 {height} px。",{available,module:moduleName(template),height:template.height});
        note(message);
        by("library-message").textContent = message;
        return false;
    }
    const insertAt = replacing ? modules.indexOf(target) : selectedIndex < 0 ? modules.length : selectedIndex + 1;
    const module = createModule(template.type,template);
    if (assets.has(template)) assets.set(module,assets.get(template));
    modules.splice(insertAt,replacing ? 1 : 0,module);
    if (module.type==="scene") {
        syncPlayback(config,module);
        PairedThemes.reset(performance.now());
    }
    selectedIndex = insertAt;
    layoutChanged();
    StudioWorkspace.reveal();
    return true;
}

function sectionRows(modules,hand) {
    return modules.map((module,index) => {
        const row = document.createElement("div");
        row.className = "module";
        const selected = hand === side && index === selectedIndex;
        row.dataset.selected = String(selected);
        const id = "module-"+hand+"-"+index;
        const field = toolButton(module.name,() => selectModule(hand,index,id),t("编辑 {module}",{module:moduleName(module)}));
        field.id = id;
        field.textContent = moduleName(module);
        field.className = "module-select";
        field.setAttribute("aria-pressed",String(selected));
        const meta = document.createElement("small");
        const category = CATEGORIES[TYPES[module.type].category];
        meta.textContent = category ? t(category) + " · " + module.height + " px" : module.height + " px";
        field.append(meta);
        const actions = document.createElement("div");
        actions.className = "move";
        for (const [delta,symbol] of [[-1,"↑"],[1,"↓"]]) {
            const next = index + delta;
            const move = toolButton(symbol,() => moveModule(hand,index,delta),t(delta < 0 ? "上移 {module}" : "下移 {module}",{module:moduleName(module)}));
            move.disabled = next < 0 || next >= modules.length;
            actions.append(move);
        }
        actions.append(toolButton("×",() => removeModule(hand,index),t("删除 {module}",{module:moduleName(module)})));
        row.append(field,actions);
        return row;
    });
}

function selectModule(hand,index,focus) {
    side = hand;
    selectedIndex = index;
    if (index>=0 && focus) StudioWorkspace.reveal();
    refreshControls(focus);
}

function moveModule(hand,index,delta,fromPreview=false) {
    const modules = config.screens[hand].modules, next = index + delta;
    if (!modules[next]) return;
    [modules[index],modules[next]] = [modules[next],modules[index]];
    side = hand;
    selectedIndex = next;
    layoutChanged((fromPreview ? "hit-" : "module-")+hand+"-"+next);
}

function removeModule(hand,index,fromPreview=false) {
    const modules = config.screens[hand].modules;
    if (side !== hand) selectedIndex = index;
    side = hand;
    modules.splice(index,1);
    if (selectedIndex > index) selectedIndex--;
    if (selectedIndex >= modules.length) selectedIndex = modules.length-1;
    layoutChanged(selectedIndex < 0 ? "open-library-"+hand : (fromPreview && settings().enabled ? "hit-" : "module-")+hand+"-"+selectedIndex);
}

function screenHotspots(hand) {
    const screen = config.screens[hand];
    let y = 0;
    return screen.enabled ? screen.modules.map((module,index) => {
        const name = t(SIDE_LABEL[hand])+" · "+moduleName(module);
        const button = toolButton("",() => selectModule(hand,index,button.id),t("编辑 {module}",{module:name}));
        button.id = "hit-"+hand+"-"+index;
        button.title = name + " · " + module.height + " px";
        button.setAttribute("aria-pressed",String(hand === side && index === selectedIndex));
        button.style.top = ((screen.rotation ? SIZE-y-module.height : y)/SIZE*100)+"%";
        button.style.height = (module.height/SIZE*100)+"%";
        y += module.height;
        return button;
    }) : [];
}

function moduleOptionEntries(module) {
    const entries = Object.entries(OPTIONS[module.type] || {});
    if (Object.hasOwn(ModuleStyles.names,module.type)) {
        return entries.filter(([key]) => key==="appearance" || (key==="accent" && module.appearance) ||
            (key==="range" && module.appearance==="arcade"));
    }
    if (module.type==="scene" && !["eyes","meter"].includes(module.art)) return entries.filter(([key])=>key!=="metric");
    if (module.type === "status" && (module.icon === "icons" || module.icon === "none")) {
        return entries.filter(([key]) => key !== "linkColor");
    }
    return entries;
}

function setModuleOption(module,key,value) {
    if (key!=="appearance") {
        module[key]=value;
        return;
    }
    if (value==="classic") {
        delete module.appearance;
        delete module.accent;
    } else {
        module.appearance=value;
        module.accent ??= "auto";
    }
    if (module.type==="wpm" && value==="arcade") module.range ??= "120";
    else delete module.range;
}

function moduleOptions(module,maxHeight,onChange,scope="") {
    if (!module) return [];
    const heightRow = document.createElement("label");
    heightRow.className = "option-row";
    heightRow.textContent = t("高度（px）");
    const height = document.createElement("input");
    Object.assign(height, {id:scope+"selected-height",type:"number",step:1,required:true,
        min:TYPES[module.type].min,max:maxHeight,value:module.height});
    height.onchange = () => {
        if (!height.validity.valid) {
            const message = t("可设高度为 {min}–{max} px",{min:height.min,max:height.max});
            if (scope) by("library-message").textContent = message;
            else note(message);
            height.value = module.height;
            return;
        }
        module.height = height.valueAsNumber;
        onChange(height.id);
    };
    heightRow.append(height);
    const options = module.type==="scene" ? [] : [heightRow];
    const fields = Object.fromEntries(moduleOptionEntries(module));
    if (module.type !== "spacer") {
        if (module.type!=="scene" || fields.metric) fields.foreground = ["文字颜色",THEME_COLORS];
        if (module.type!=="scene") fields.background = ["背景颜色",THEME_COLORS];
    }
    for (const [key,[label,choices]] of Object.entries(fields)) {
        options.push(optionSelect(label,scope+key,choices,module[key] ?? Object.keys(choices)[0],(value,id) => {
            const scene = !scope && module.type==="scene";
            if (scene && key==="speed") setSceneSpeed(module,value);
            else setModuleOption(module,key,value);
            if (scene && key==="animation") {
                syncPlayback(config,module);
                PairedThemes.reset(performance.now());
            }
            onChange(id);
        }));
    }
    if (module.type === "asset") {
        const row = document.createElement("div");
        row.className = "option-row";
        row.textContent = t(assets.has(module) ? "素材已加载" : "待选择素材");
        const button = toolButton("选择素材",() => {
            assetTarget = module;
            by("asset-file").click();
        });
        button.className = "button";
        row.append(button);
        options.push(row);
    }
    if (module.type==="scene") {
        const hint=document.createElement("p");
        hint.className="module-hint";
        hint.textContent=t("左右屏共用播放方式和速度。");
        options.push(hint);
    }
    if (TYPES[module.type].category === "animation" && module.animation === "key") {
        const play = toolButton("预览播放",() => {
            const now = performance.now();
            state.kicked = now;
            if (!scope && module.type==="scene") PairedThemes.play(module,now);
        });
        play.className = "button";
        options.push(play);
    }
    return options;
}

// Never save a loading placeholder as the user's LCD image.
function updateDownloads() {
    let available = true;
    for (const hand of SIDES) {
        const screen = config.screens[hand];
        const loaded = screen.modules.every(m=>m.type!=="scene" || PairedThemes.ready(m.art));
        by("png-"+hand).disabled = !screen.enabled || !loaded;
        if (!loaded) available = false;
    }
    by("export-config").disabled = !available;
}

function refreshControls(focus) {
    if (!config.keymap && (geometry.kind === "silakka-demo") !== useSilakkaExample()) {
        state.held.clear();
        state.flashed.clear();
        state.layer = 0;
        fnReturn = null;
        createKeyboard();
    }
    const s = settings();
    by("track-toggle").checked = config.trackball;
    by("trackball").hidden = !config.trackball;
    StudioWorkspace.sync();
    const enabledCount = SIDES.filter(hand => config.screens[hand].enabled).length;
    by("preview-title").textContent = t(["屏幕预览","单屏预览","双屏预览"][enabledCount]);
    each("[data-side]").forEach(b => {
        b.setAttribute("aria-pressed",String(side === b.dataset.side));
    });
    for (const hand of SIDES) {
        const screen = config.screens[hand];
        const enabled = screen.enabled;
        by("preview-"+hand).dataset.editing = String(hand === side);
        by("active-"+hand).hidden = !enabled;
        by("off-"+hand).hidden = enabled;
        document.querySelector('[data-screen-power="'+hand+'"]').checked = enabled;
        by("hotspots-"+hand).replaceChildren(...screenHotspots(hand));
        by("editor-"+hand).dataset.editing = String(hand === side);
        for (const field of ["preset","theme","rotation"]) by(field+"-"+hand).value = String(screen[field]);
        const height = totalHeight(screen.modules);
        by("height-text-"+hand).textContent = t("已用 {used} / 128 px",{used:height});
        by("height-meter-"+hand).value = height;
        by("modules-"+hand).replaceChildren(...sectionRows(screen.modules,hand));
        by("empty-layout-"+hand).hidden = screen.modules.length > 0;
    }
    const remaining = SIZE - totalHeight(s.modules);
    const module = s.modules[selectedIndex];
    by("inspector-hint").hidden = Boolean(module);
    by("inspector-selection").hidden = !module;
    if (module) {
        by("selected-title").textContent = `${t(SIDE_LABEL[side])} · ${moduleName(module)}`;
        const up = toolButton("上移",() => moveModule(side,selectedIndex,-1,true));
        const down = toolButton("下移",() => moveModule(side,selectedIndex,1,true));
        const remove = toolButton("删除",() => removeModule(side,selectedIndex,true));
        up.disabled = selectedIndex === 0;
        down.disabled = selectedIndex === s.modules.length-1;
        [up,down,remove].forEach(button => { button.className = "button"; });
        remove.classList.add("danger");
        by("selected-actions").replaceChildren(up,down,remove);
    }
    by("module-options").replaceChildren(...moduleOptions(module,remaining + (module?.height ?? 0),layoutChanged));
    if (focus) by(focus)?.focus({preventScroll:true});
    updateDownloads();
    drawScreens(performance.now());
}

const libraryTabs = {all:"全部分类",...CATEGORIES,custom:"自建模块"};
let libraryCategory = "all";
let libraryChoice;
let libraryDraft;
let libraryTarget = null;

function chooseLibraryModule(module,choice) {
    libraryChoice = choice;
    libraryDraft = module ? createModule(module.type,module) : undefined;
    if (libraryTarget && module && choice===module.type) {
        const spec=TYPES[module.type], h=libraryTarget.height;
        if (h>=spec.min && h<=(spec.max ?? SIZE)) libraryDraft.height=h;
    }
}

function renderLibraryTabs(focus) {
    const keys = Object.keys(libraryTabs);
    const select = category => {
        libraryCategory = category;
        chooseLibraryModule();
        renderLibrary("library-tab-"+category);
    };
    const tabs = keys.map((category,index) => {
        const button = toolButton(libraryTabs[category],()=>select(category));
        button.id = "library-tab-"+category;
        button.setAttribute("role","tab");
        button.setAttribute("aria-controls","library-list-panel");
        button.setAttribute("aria-selected",String(category === libraryCategory));
        button.tabIndex = category === libraryCategory ? 0 : -1;
        button.onkeydown = event => {
            const next = {ArrowLeft:(index+keys.length-1)%keys.length,ArrowRight:(index+1)%keys.length,Home:0,End:keys.length-1}[event.key];
            if (next === undefined) return;
            event.preventDefault();
            select(keys[next]);
        };
        return button;
    });
    by("library-tabs").replaceChildren(...tabs);
    by("library-list-panel").setAttribute("aria-labelledby","library-tab-"+libraryCategory);
    if (focus) by(focus)?.focus();
}

function drawLibraryFrame(canvas,now,statusBySide) {
    const height = libraryDraft.height;
    if (canvas.height !== height) canvas.height = height;
    const screenColor = settings().theme === "dark" ? BLACK : WHITE;
    paint(0,0,SIZE,height,screenColor);
    drawModule(libraryDraft,0,screenColor,now,side,statusBySide);
    canvas.getContext("2d").drawImage(back,0,0,SIZE,height,0,0,SIZE,height);
}

function drawLibraryPreview(now) {
    if (libraryDraft && by("module-library").open) drawLibraryFrame(by("library-lcd"),now);
}

function renderLibraryStatusPreviews(now) {
    const group = by("library-status-previews");
    if (!group) return;
    const show = libraryDraft?.type === "status";
    group.hidden = !show;
    by("library-live-label").hidden = !show;
    if (!show) {
        group.replaceChildren();
        return;
    }

    const examples = [
        ["BT1",STATUS_SCENES.bt1],
        ["BT2",STATUS_SCENES.bt2],
        ["USB",STATUS_SCENES.usb],
        [t("离线"),STATUS_SCENES.offline],
        [t("离线")+" · "+t("低电量"),{...STATUS_SCENES.offline,battery:STATUS_SCENES.low.battery}],
        [t("蓝牙＋充电"),STATUS_SCENES.charging],
    ];
    group.replaceChildren(...examples.map(([label,status]) => {
        const figure = document.createElement("figure");
        const caption = document.createElement("figcaption");
        caption.textContent = label;
        const canvas = document.createElement("canvas");
        canvas.width = SIZE;
        canvas.setAttribute("aria-hidden","true");
        drawLibraryFrame(canvas,now,{left:status,right:status});
        figure.append(caption,canvas);
        return figure;
    }));
}

function renderLibraryDetail(focus) {
    by("library-selection").hidden = !libraryDraft;
    by("library-detail-hint").hidden = Boolean(libraryDraft);
    by("library-message").textContent = "";
    const now = performance.now();
    renderLibraryStatusPreviews(now);
    if (!libraryDraft) return;
    by("library-module-name").textContent = moduleName(libraryDraft)+" · 128 × "+libraryDraft.height+" px";
    const room = SIZE-totalHeight(settings().modules)+(libraryTarget?.height ?? 0);
    if (libraryDraft.height>room) {
        by("library-message").textContent=t("剩余 {available} px，{module} 需要 {height} px。",
            {available:room,module:moduleName(libraryDraft),height:libraryDraft.height});
    }
    by("library-options").replaceChildren(...moduleOptions(libraryDraft,SIZE,renderLibraryDetail,"library-"));
    drawLibraryPreview(now);
    if (focus) by(focus)?.focus();
}

function renderLibrary(focus) {
    by("library-title").textContent = libraryTarget ?
        [t("替换模块"),t(SIDE_LABEL[side]),moduleName(libraryTarget)].join(" · ") : t("模块库")+" · "+t(SIDE_LABEL[side]);
    by("library-add").textContent = t(libraryTarget?"替换模块":"添加到布局");
    renderLibraryTabs();
    const builtIn = Object.keys(TYPES).filter(type => type !== "spacer").map(type => createModule(type));
    const entries = [...builtIn.map(module => ({module,saved:false})), ...config.library.map(module => ({module,saved:true}))];
    const rows = [];
    for (const {module,saved} of entries) {
        const group = TYPES[module.type].category;
        if (libraryCategory === "custom" ? !saved : libraryCategory !== "all" && libraryCategory !== group) continue;
        const choice = saved ? module : module.type;
        const row = document.createElement("div");
        row.className = "library-row";
        row.dataset.selected = String(choice === libraryChoice);
        const entry = toolButton("",() => {
            chooseLibraryModule(module,choice);
            renderLibrary(entry.id);
        },moduleName(module));
        entry.className = "library-entry";
        entry.id = "library-entry-"+rows.length;
        entry.setAttribute("aria-pressed",row.dataset.selected);
        const name = document.createElement("strong");
        name.textContent = moduleName(module);
        const meta = document.createElement("small");
        meta.textContent = t(CATEGORIES[group]) + " · 128 × " + module.height + " px" + (saved ? " · " + t("自定义") : "");
        entry.append(name,meta);
        row.append(entry);
        if (saved) {
            const remove = toolButton("×",() => {
                config.library = config.library.filter(item => item !== module);
                save();
                if (choice === libraryChoice) chooseLibraryModule();
                renderLibrary("library-tab-"+libraryCategory);
            },t("删除 {module}",{module:moduleName(module)}));
            remove.className = "button";
            row.append(remove);
        }
        rows.push(row);
    }
    by("library-entries").replaceChildren(...rows);
    by("library-empty").hidden = rows.length > 0;
    renderLibraryDetail();
    if (focus) by(focus)?.focus();
}

const builderType = by("builder-type");
function populateLibraryMenus() {
    builderType.replaceChildren();
    for (const [category,label] of Object.entries(CATEGORIES)) {
        const group = document.createElement("optgroup");
        group.label = t(label);
        for (const [type,template] of Object.entries(TYPES)) {
            if (template.category === category) group.append(new Option(t(template.name),type));
        }
        builderType.append(group);
    }
}

by("library-add").onclick = () => {
    if (libraryDraft && insertModule(libraryDraft,libraryTarget)) {
        by("module-library").close();
        by("module-"+side+"-"+selectedIndex)?.focus();
    }
};

let builderDraft;
let assetTarget;
function initBuilder() {
    builderDraft = createModule(builderType.value);
    const height = by("builder-height");
    height.min = TYPES[builderDraft.type].min;
    height.max = TYPES[builderDraft.type].max ?? SIZE;
    height.value = builderDraft.height;
    by("builder-error").textContent = "";
    renderBuilderOptions();
}

function renderBuilderOptions(focus) {
    const options = moduleOptionEntries(builderDraft).map(([key,[label,choices]]) =>
        optionSelect(label,"builder-"+key,choices,builderDraft[key] ?? Object.keys(choices)[0],(value,id) => {
            setModuleOption(builderDraft,key,value);
            if (key === "icon" || key==="art" || key==="appearance") renderBuilderOptions(id);
        }));
    by("builder-options").replaceChildren(...options);
    if (focus) by(focus)?.focus();
}

builderType.onchange = initBuilder;
by("replace-module").onclick = () => openLibrary(side,settings().modules[selectedIndex]);
function openLibrary(hand,target=null) {
    if (side !== hand) selectModule(hand,-1);
    libraryTarget = target;
    libraryCategory = "all";
    chooseLibraryModule();
    renderLibrary();
    by("module-library").showModal();
    by("library-tab-all").focus();
}

function insertSpacer(hand) {
    if (side !== hand) selectModule(hand,-1);
    if (insertModule(createModule("spacer"))) by("selected-height")?.focus();
}
by("new-module").onclick = () => {
    by("module-library").close();
    by("builder-form").reset();
    initBuilder();
    by("module-builder").showModal();
};
by("builder-back").onclick = () => {
    by("module-builder").close();
    renderLibrary();
    by("module-library").showModal();
};
by("builder-form").onsubmit = e => {
    e.preventDefault();
    try {
        const name = by("builder-name").value.trim();
        if (!name) throw Error("请输入模块名称");
        if (config.library.length >= 40) throw Error("自建模块库已满，请先移除一个旧模块");
        const module = createModule(builderType.value,{...builderDraft,name,height:by("builder-height").valueAsNumber});
        config.library.push(module);
        save();
        by("module-builder").close();
        libraryCategory = "custom";
        chooseLibraryModule(module,module);
        renderLibrary();
        by("module-library").showModal();
    } catch (error) { by("builder-error").textContent = t(error.message); }
};

const keyNodes = new Map();
function createKeyboard() {
    prepareGeometry();
    keyNodes.clear();
    codeToPosition.clear();
    for (const hand of SIDES) by("keyboard-"+hand).replaceChildren();
    for (const [id,hand,x,y,w,h,angle,originX,originY] of geometry.keys) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "key";
        button.dataset.position = id;
        button.dataset.deviceKey = String(geometry.fiveWay.includes(id) || geometry.encoderPress === id);
        const box = geometry.bounds[hand];
        Object.assign(button.style,{left:(x-box.x+25)/(box.w+50)*100+"%",top:(y-box.y+25)/(box.h+50)*100+"%",
            width:w/(box.w+50)*100+"%",height:h/(box.h+50)*100+"%",transform:"rotate("+angle+"deg)"});
        if (Number.isFinite(originX) && Number.isFinite(originY)) button.style.transformOrigin = `${(originX-x)/w*100}% ${(originY-y)/h*100}%`;
        button.addEventListener("pointerdown",e=>{
            if (e.button !== 0) return;
            button.setPointerCapture(e.pointerId);
            press(id);
        });
        for (const e of ["pointerup","pointercancel","lostpointercapture"]) button.addEventListener(e,()=>release(id));
        button.addEventListener("click",e=>{
            if (e.detail !== 0) return;
            press(id); release(id);
        });
        by(hand === 0 ? "keyboard-left" : "keyboard-right").append(button);
        keyNodes.set(id,button);
        const code = keyCode(binding(id,0),hand);
        if (code && !codeToPosition.has(code)) codeToPosition.set(code,id);
    }
    for (const [index,hand] of SIDES.entries()) {
        const box = geometry.bounds[index];
        by("keyboard-"+hand).style.aspectRatio = `${box.w+50} / ${box.h+50}`;
    }
    by("layer").replaceChildren(...geometry.layerNames.map((name,index)=>new Option(index + " · " + name,String(index))));
    by("layer").value = String(state.layer);
    syncKeymapControls();
    renderKeyLabels();
}

function renderKeyLabels() {
    for (const [id,button] of keyNodes) {
        const label = binding(id);
        button.textContent = !config.keymap && id === geometry.fiveWay.at(-1) ? "◆"
            : !config.keymap && id === geometry.encoderPress ? "●" : label;
        button.title = t("位置 {id} · {label}",{id,label});
        button.setAttribute("aria-label",button.title);
    }
}

let fnReturn = null;
function setLayer(layer) {
    if (layer < 0 || layer >= geometry.layerNames.length) return;
    state.layer = layer;
    by("layer").value = String(layer);
    renderKeyLabels();
}

function press(id) {
    if (state.held.has(id)) return;
    const label = binding(id);
    state.held.add(id);
    state.last = label;
    state.kicked = performance.now();
    if (/^[A-Z0-9]$/i.test(label)) state.recent.push(state.kicked);
    if (label === "Caps") state.caps = !state.caps;
    const row = ZmkLayout.binding(config.keymap,state.layer,id);
    const target = row?.parameters?.match(/^\d+$/) ? Number(row.parameters) : -1;
    if (fnReturn === null && (label === "Fn" && !config.keymap || row?.behavior === "mo" && target >= 0)) {
        fnReturn = {layer:state.layer,id};
        setLayer(config.keymap ? target : 1);
    }
    const dpad = geometry.fiveWay.indexOf(id);
    if (dpad >= 0) peripheral(["↑","↓","←","→","ENTER"][dpad]);
    else if (geometry.encoderPress === id) peripheral("MUTE");
    else showInput("按键 {label}",label);
}

function release(id) {
    if (!state.held.delete(id)) return;
    state.flashed.set(id,performance.now()+260);
    if (fnReturn?.id === id) {
        setLayer(fnReturn.layer);
        fnReturn = null;
    }
}

function peripheral(event) {
    state.device = event;
    state.deviceUntil = performance.now()+1000;
    state.kicked = performance.now();
    state.last = event;
    showInput("外设 {label}",event);
}

function showInput(key,label) {
    state.input = {key,label};
    by("last-event").textContent = t(key,{label});
}

function keyCode(name,hand) {
    if (/^[A-Z]$/.test(name)) return "Key"+name;
    if (/^[0-9]$/.test(name)) return "Digit"+name;
    const codes = {Esc:"Escape",Bksp:"Backspace",Caps:"CapsLock","\\":"Backslash", "'":"Quote",
        ";":"Semicolon",",":"Comma",".":"Period","/":"Slash","↑":"ArrowUp","↓":"ArrowDown","←":"ArrowLeft","→":"ArrowRight"};
    if (["Ctrl","Shift","Alt","GUI"].includes(name))
        return {Ctrl:"Control",Shift:"Shift",Alt:"Alt",GUI:"Meta"}[name]+(hand === 0 ? "Left" : "Right");
    return codes[name] || (name === "Space" || name === "Tab" || name === "Enter" ? name : "");
}
const codeToPosition = new Map();

function syncKeymapControls() {
    const keymap = config.keymap;
    const layout = by("keymap-layout");
    const modes = {"physical-dtsi":"物理配列","sofle-demo":"Sofle 示例配列","silakka-demo":"Silakka 示例配列","position-grid":"顺序网格"};
    by("load-physical").disabled = !keymap;
    by("reset-keymap").hidden = !keymap;
    layout.disabled = !keymap;
    layout.value = keymap?.layout ?? "auto";
    layout.querySelector('option[value="physical"]').disabled = !keymap?.physical;
    layout.querySelector('option[value="sofle"]').disabled = ![58,64].includes(geometry.keys.length);
    layout.querySelector('option[value="silakka"]').disabled = geometry.keys.length !== SILAKKA.layout.length;
    const shortLayers = keymap?.layers.filter(layer => layer.sourceBindingCount < geometry.keys.length).length || 0;
    const parts = [keymap?.file,t(modes[geometry.kind]),t("{count} 键",{count:geometry.keys.length})];
    if (keymap) parts.push(t("{count} 层",{count:keymap.layers.length}));
    if (shortLayers) parts.push(t("{count} 层末尾有空位",{count:shortLayers}));
    by("keymap-info").textContent = parts.filter(Boolean).join(" · ");
    by("left-hw").textContent = geometry.fiveWay.length ? t("五向开关") : "";
    by("right-hw").textContent = config.trackball ? t("轨迹球模拟") : geometry.encoderPress !== null || encoderValues(0) ? t("旋钮") : "";
}

function setKeymap(keymap) {
    config.keymap = keymap;
    state.held.clear(); state.flashed.clear(); state.layer = 0;
    fnReturn = null;
    createKeyboard();
    save(); refreshControls();
}

function download(blob,name) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url),1000);
}

function moduleColors(module,screenBackground) {
    const background = module.type==="scene" ? BLACK : module.background === "auto" ? screenBackground : module.background;
    const foreground = module.foreground === "auto" ? (background === BLACK || background === "#0000ff" ? WHITE : BLACK) : module.foreground;
    return {background,foreground};
}

function exportFace(face,example) {
    return {
        units:"centi-keyunit",
        cells:face.cells.map(([index,hand,x,y,width,height])=>({index,side:SIDES[hand],x,y,width,height})),
        peripherals:{fiveWayPositions:face.fiveWay,encoderPressPosition:face.encoderPress},
        exampleLabels:example.names,exampleEncoder:encoderValues(0,null),
    };
}

function exportProject() {
    const exportedAssets = {};
    const screens = Object.fromEntries(SIDES.map(hand => {
        const screen = config.screens[hand];
        const background = screen.theme === "dark" ? BLACK : WHITE;
        let y = 0;
        const modules = screen.modules.map((module,index) => {
            const assetId = module.type === "sprite" ? "pixel-chicken" : assets.has(module) ? hand+"-"+index : undefined;
            if (assetId && !exportedAssets[assetId]) {
                exportedAssets[assetId] = ZmkProject.encode(module.type === "sprite" ? chicken : assets.get(module),COLORS);
            }
            const colors = module.type === "spacer" ? undefined : moduleColors(module,background);
            const entry = {...module,x:0,y,width:SIZE,colors,inputs:ZmkProject.events[isKeyModule(module) ? "keys" : module.type]};
            if (module.appearance) {
                Object.assign(colors,ModuleStyles.colors(module,colors.background));
                if (module.type==="wave") entry.history={windowMs:60000,bins:module.appearance==="arcade"?12:30};
                if (module.type==="wpm" && module.range) entry.fullScaleWpm=Number(module.range);
            }
            if (module.type==="scene" || module.type==="readout") {
                entry.inputs = ZmkProject.pairedInputs(module);
                if (module.type==="scene") {
                    entry.timeline = {group:"pair",frameCount:60,frameMs:100};
                    if (module.art!=="meter") {
                        entry.assetId = "scene-"+module.art+"-"+hand;
                        entry.sourceRect = {x:0,y:16,width:128,height:96};
                        exportedAssets[entry.assetId] ??= PairedThemes.encode(module,hand);
                    }
                }
            }
            if (module.type === "sofleModKeys") {
                entry.keyboardLayout = "sofle-mod";
                entry.keymapSource = config.keymap && matchesSofleMod() ? "imported" : "sofle-mod-example";
            } else if (module.type === "silakkaKeys") {
                entry.keyboardLayout = "silakka";
                entry.peripheralValueStyle = "boxed";
                entry.keymapSource = config.keymap && matchesSilakka() ? "imported" : "silakka-example";
            }
            if (assetId) entry.assetId = assetId;
            y += module.height;
            return entry;
        });
        return [hand,{...screen,background,modules}];
    }));
    const types = new Set([...Object.values(screens).flatMap(screen=>screen.modules),...config.library].map(module=>module.type));
    const displayLayouts = {};
    if (types.has("sofleModKeys")) displayLayouts["sofle-mod"] = exportFace(SOFLE_MOD_FACE,SOFLE);
    if (types.has("silakkaKeys")) displayLayouts.silakka = exportFace(SILAKKA,SILAKKA);
    return {
        format:ZmkProject.format,version:1,
        display:{width:SIZE,height:SIZE,colorMode:"RGB111",palette:COLORS,origin:"top-left before rotation",
            typography:{compactGlyphPx:[3,5],readableGlyphPx:[5,7],emphasisStrokePx:2},
            keyGrid:{adjacentCells:"shared edge",borderPx:1,layerBadge:"L plus the zero-based layer index",
                peripheralValues:"module footer",singleHalfWidthScale:SINGLE_HALF_KEY_WIDTH_SCALE}},
        screens,assets:exportedAssets,
        keyboard:{geometrySource:geometry.kind,geometryUnits:"centi-keyunit",file:config.keymap?.file ?? null,
            peripherals:{fiveWayPositions:geometry.fiveWay,encoderPressPosition:geometry.encoderPress},
            displayLayouts:Object.keys(displayLayouts).length ? displayLayouts : undefined,
            positions:geometry.keys.map(([index,hand,x,y,width,height,rotation,originX,originY]) => ({
                index,side:SIDES[hand],x,y,width,height,rotation,originX,originY,
            })),
            layers:config.keymap?.layers ?? [0,1].map(layer => ({name:geometry.layerNames[layer],encoders:[encoderValues(layer)],
                bindings:geometry.keys.map(([id]) => ({label:binding(id,layer)}))})),
        },
        keymap:config.keymap ? {file:config.keymap.file,layout:config.keymap.layout,physical:config.keymap.physical} : null,
        trackball:config.trackball,library:config.library,
        integration:types.has("scene") || types.has("readout") ? ZmkProject.pairedIntegration : ZmkProject.integration,
    };
}

function importProject(raw) {
    if (raw?.format !== ZmkProject.format) return validate(raw);
    if (raw.version !== 1) throw Error("此 ZMK 布局格式版本不受支持");
    const keymap = raw.keymap ? {...raw.keymap,layers:raw.keyboard?.layers} : null;
    const next = validate({...raw,keymap,version:3});
    const loaded = new Map();
    for (const hand of SIDES) {
        for (const [index,module] of next.screens[hand].modules.entries()) {
            const id = raw.screens[hand].modules[index]?.assetId;
            if (!id || module.type !== "asset") continue;
            if (typeof id !== "string" || !Object.hasOwn(raw.assets ?? {},id)) throw Error("找不到导出的动图素材");
            if (!loaded.has(id)) loaded.set(id,ZmkProject.decode(raw.assets[id],COLORS));
            assets.set(module,loaded.get(id));
        }
    }
    return next;
}

function quantize(image,w,h) {
    const c = Object.assign(document.createElement("canvas"),{width:128,height:128});
    const p = c.getContext("2d");
    p.imageSmoothingEnabled = false;
    p.fillStyle = "#000";
    p.fillRect(0,0,128,128);
    const s = 128 / Math.max(w,h);
    const dw = Math.max(1, Math.round(w*s)), dh = Math.max(1, Math.round(h*s));
    p.drawImage(image,Math.round((128-dw)/2),Math.round((128-dh)/2),dw,dh);
    const data = p.getImageData(0,0,128,128);
    for (let i = 0; i < data.data.length; i += 4)
        for (let channel = 0; channel < 3; channel++) data.data[i+channel] = data.data[i+channel] >= 128 ? 255 : 0;
    p.putImageData(data,0,0);
    return c;
}

async function readAsset(file) {
    if (file.size > 8_000_000) throw Error("素材请控制在 8 MB 以内");
    if (file.type === "image/gif") {
        if (!window.ImageDecoder) throw Error("当前浏览器无法逐帧读取 GIF，请用 Chrome／Edge 或导入静态图");
        const decoder = new ImageDecoder({type:"image/gif",data:await file.arrayBuffer()});
        const frames = [];
        try {
            await decoder.tracks.ready;
            const length = decoder.tracks.selectedTrack.frameCount;
            if (!length || length > 60) throw Error("GIF 请使用 1–60 帧");
            for (let frameIndex = 0; frameIndex < length; frameIndex++) {
                const {image} = await decoder.decode({frameIndex});
                try {
                    frames.push({canvas:quantize(image,image.displayWidth,image.displayHeight),
                        ms:Math.min(10000,Math.max(20,(image.duration || 100000)/1000))});
                } finally { image.close(); }
            }
        } finally { decoder.close(); }
        return frames;
    }
    const image = await createImageBitmap(file);
    try { return [{canvas:quantize(image,image.width,image.height),ms:1000}]; }
    finally { image.close(); }
}

by("track-toggle").onchange = e => {
    config.trackball = e.target.checked;
    syncKeymapControls(); save(); refreshControls();
};
each("[data-screen-power]").forEach(input => input.onchange = () => {
    const hand = input.dataset.screenPower;
    config.screens[hand].enabled = input.checked;
    const other = SIDES.find(item => item !== hand);
    if (!input.checked && side === hand && config.screens[other].enabled) {
        side = other; selectedIndex = -1;
    }
    save(); refreshControls();
});
// A theme is a starting layout. Its three modules stay editable separately.
let previousPair;
function pairedScreen(hand,art) {
    const screen = config.screens[hand];
    const status = screen.modules.find(m=>m.type==="status");
    const metric = hand==="left" ? "layer" : "wpm";
    const content = art==="eyes" ? "mods" : art==="meter" ? (hand==="left" ? "layers" : "wave") : metric;
    return {preset:art,theme:"dark",rotation:screen.rotation,enabled:true,modules:[
        createModule("status",{...status,height:16}),
        createModule("scene",{art,metric}),
        createModule("readout",{style:art,content})
    ]};
}

function applyPair(art) {
    previousPair = {screens:config.screens,side,selectedIndex};
    if (by("art-only").checked && !by("art-only").disabled) {
        config.screens = Object.fromEntries(SIDES.map(hand=>{
            const screen=config.screens[hand];
            const modules=screen.modules.map(m=>{
                const copy=m.type==="scene" ? {...m,art} : {...m};
                if (assets.has(m)) assets.set(copy,assets.get(m));
                return copy;
            });
            return [hand,{...screen,preset:"custom",modules}];
        }));
    } else {
        config.screens = Object.fromEntries(SIDES.map(hand=>[hand,pairedScreen(hand,art)]));
    }
    PairedThemes.reset(performance.now());
    save();
    selectModule("left",config.screens.left.modules.findIndex(m=>m.type==="scene"));
    PairedThemes.retry(art);
}

by("restore-pair").onclick = () => {
    if (!previousPair) return;
    config.screens = previousPair.screens;
    side = previousPair.side;
    selectedIndex = previousPair.selectedIndex;
    previousPair = null;
    PairedThemes.reset(performance.now());
    save(); refreshControls();
};

function applyPreset(hand,name,scope,enable) {
    if (Object.hasOwn(PairedThemes.names,name)) {
        const timing=config.screens[hand==="left"?"right":"left"].modules.find(m=>m.type==="scene");
        config.screens[hand]=pairedScreen(hand,name);
        syncPlayback(config,timing);
        return;
    }
    const {rotation,enabled} = config.screens[hand];
    const next = {...preset(name),rotation,enabled:enable ?? enabled};
    if (Object.hasOwn(ModuleStyles.presets,name)) {
        const status=config.screens[hand].modules.find(m=>m.type==="status");
        if (status) next.modules[0]=createModule("status",{...status,height:16});
    }
    if (scope) next.modules.find(isKeyModule).keys = scope;
    config.screens[hand] = next;
}

function mountScreenEditors() {
    for (const hand of SIDES) {
        const area = by("side-editor-template").content.firstElementChild.cloneNode(true);
        area.id = "editor-"+hand;
        area.querySelectorAll("[data-part]").forEach(element => { element.id = element.dataset.part+"-"+hand; });
        area.setAttribute("aria-labelledby","side-title-"+hand);
        by("editor-grid").append(area);
        by("theme-"+hand).onchange = e => update(hand,"theme",e.target.value);
        by("rotation-"+hand).onchange = e => update(hand,"rotation",Number(e.target.value));
        by("preset-"+hand).onchange = e => {
            applyPreset(hand,e.target.value);
            const modules=config.screens[hand].modules;
            save(); selectModule(hand,modules.findIndex(m=>m.type==="scene" || m.appearance));
        };
        by("open-library-"+hand).onclick = () => openLibrary(hand);
        by("insert-spacer-"+hand).onclick = () => insertSpacer(hand);
        by("png-"+hand).onclick = () => canvases[hand].toBlob(blob => {
            if (blob) download(blob,"color-view-"+hand+"-128.png");
        });
    }
}

by("key-display").onchange = () => { by("key-target-wrap").hidden = by("key-display").value !== "single"; };
by("apply-key-display").onclick = () => {
    const single = by("key-display").value === "single";
    const hand = by("key-target").value;
    if (single) {
        const other = config.screens[SIDES.find(item => item !== hand)];
        if (other.modules.some(isKeyModule)) {
            other.modules = other.modules.filter(module => !isKeyModule(module));
            other.preset = "custom";
        }
        applyPreset(hand,"keys","all",true);
    } else {
        for (const screen of SIDES) applyPreset(screen,"keys","local",true);
    }
    save(); selectModule(single ? hand : side,1);
    note("已应用键位预设");
};
each("[data-side]").forEach(b=>b.onclick=()=>{ side=b.dataset.side; selectedIndex = -1; refreshControls(); });
by("load-keymap").onclick = () => by("keymap-file").click();
by("load-physical").onclick = () => by("physical-file").click();
by("reset-keymap").onclick = () => setKeymap(null);
by("keymap-layout").onchange = e => setKeymap({...config.keymap,layout:e.target.value});
function onTextUpload(id, callback) {
    by(id).onchange = async e => {
        const file = e.target.files[0];
        if (!file) return;
        try {
            if (file.size > 1024*1024) throw Error("键位文件须小于 1 MB");
            callback(await file.text(),file.name);
        } catch (error) { note(t("导入失败")+" · "+t(error.message)); }
        finally { e.target.value = ""; }
    };
}
onTextUpload("keymap-file",(text,name) => {
    const keymap = ZmkLayout.parseKeymap(text,name);
    setKeymap(keymap);
    note(t("已读取 {keys} · {layers}",{keys:t("{count} 键",{count:geometry.keys.length}),layers:t("{count} 层",{count:keymap.layers.length})}));
});
onTextUpload("physical-file",text => {
    const matches = ZmkLayout.parsePhysical(text).filter(layout => layout.keys.length === geometry.keys.length);
    if (!matches.length) throw Error("没有与当前 keymap 键数相同的物理配列");
    setKeymap({...config.keymap,layout:"physical",physical:matches[0]});
    note(t("已应用物理配列 · {name}",{name:matches[0].name}) + (matches.length > 1 ? " · "+t("第一个匹配项") : ""));
});
let simulatedSide = side;

function syncStatusSimulator() {
    const current = state.statusBySide[simulatedSide];
    by("status-side").value = simulatedSide;
    by("endpoint").value = current.endpoint;
    by("profile").value = current.profile;
    by("battery").value = current.battery;
    by("battery-value").value = current.battery+"%";
    by("usb-power").checked = current.usb;
    by("charging").checked = current.charge;
    by("status-scene").value = Object.keys(STATUS_SCENES).find(scene =>
        Object.keys(DEFAULT_STATUS).every(key=>STATUS_SCENES[scene][key] === current[key])) ?? "";
}

function updateSimulatedStatus(changes) {
    Object.assign(state.statusBySide[simulatedSide],changes);
    syncStatusSimulator();
}

by("status-side").onchange = e => {
    simulatedSide = e.target.value;
    syncStatusSimulator();
};
by("status-scene").onchange = e => {
    if (Object.hasOwn(STATUS_SCENES,e.target.value)) updateSimulatedStatus(STATUS_SCENES[e.target.value]);
    else syncStatusSimulator();
};
by("endpoint").onchange = e => updateSimulatedStatus({endpoint:e.target.value});
by("profile").onchange = e => updateSimulatedStatus({profile:+e.target.value});
by("battery").oninput = e => updateSimulatedStatus({battery:+e.target.value});
by("usb-power").onchange = e => updateSimulatedStatus({usb:e.target.checked});
by("charging").onchange = e => updateSimulatedStatus({charge:e.target.checked});
by("simulate-key").onclick = () => {
    const candidates = [...keyNodes.keys()].filter(id => /^[A-Z0-9]$/i.test(binding(id)) && !state.held.has(id));
    if (candidates.length) {
        const id = candidates[state.simulated++ % candidates.length];
        press(id); release(id);
    } else {
        state.last = "A";
        state.kicked = performance.now();
        state.recent.push(state.kicked);
        showInput("按键 {label}","A");
    }
    by("wpm-value").value = wpm()+" WPM";
};
by("layer").onchange = e => { fnReturn = null; setLayer(+e.target.value); };
each("[data-mod]").forEach(b=>b.onclick=()=>{
    const key = b.dataset.mod;
    if (!state.manual.delete(key)) state.manual.add(key);
});
each("[data-lock]").forEach(b=>b.onclick=()=>{
    const flag = b.dataset.lock.toLowerCase();
    state[flag] = !state[flag];
});
each("[data-device]").forEach(b=>b.onclick=()=>{
    if (b.dataset.device === "MUTE" && geometry.encoderPress !== null) { press(geometry.encoderPress); release(geometry.encoderPress); }
    else peripheral(b.dataset.device);
});
by("scroll-mode").onclick = e => {
    state.scroll = !state.scroll;
    e.currentTarget.setAttribute("aria-pressed",String(state.scroll));
    peripheral(state.scroll ? "SCROLL" : "MOVE");
};
const track = by("track-surface");
function moveTrack(x,y) {
    const direction = Math.abs(x) > Math.abs(y) ? (x > 0 ? "→" : "←") : (y > 0 ? "↓" : "↑");
    peripheral((state.scroll ? "SC " : "")+direction);
    const dot = by("track-dot");
    dot.style.left = 50 + Math.max(-40,Math.min(40,x))+"%";
    dot.style.top = 50 + Math.max(-38,Math.min(38,y))+"%";
}
track.addEventListener("pointerdown",e=>track.setPointerCapture(e.pointerId));
track.addEventListener("pointermove",e=>{
    if (!(e.buttons & 1)) return;
    const bounds = track.getBoundingClientRect();
    moveTrack((e.clientX-bounds.left)/bounds.width*100-50,(e.clientY-bounds.top)/bounds.height*100-50);
});
track.addEventListener("wheel",e=>{ e.preventDefault(); peripheral(e.deltaY > 0 ? "SC ↓" : "SC ↑"); },{passive:false});
track.addEventListener("keydown",e=>{
    const directions = {ArrowUp:[0,-30],ArrowDown:[0,30],ArrowLeft:[-30,0],ArrowRight:[30,0]};
    if (!directions[e.key]) return;
    e.preventDefault();
    e.stopPropagation();
    moveTrack(...directions[e.key]);
});
window.addEventListener("keydown",e=>{
    if (!by("keyboard-capture").checked || e.repeat || e.target.closest?.("dialog,input,select,button,[contenteditable],#track-surface")) return;
    if ((e.ctrlKey || e.metaKey || e.altKey) && !/^(Control|Meta|Alt)/.test(e.code)) return;
    const id = codeToPosition.get(e.code);
    if (id === undefined) return;
    if (e.code !== "Tab") e.preventDefault();
    press(id);
});
window.addEventListener("keyup",e=>{
    const id = codeToPosition.get(e.code);
    if (id !== undefined) release(id);
});
window.addEventListener("blur",()=>[...state.held].forEach(release));
by("export-config").onclick = () => {
    try {
        const project = exportProject();
        download(new Blob([JSON.stringify(project,null,2)+"\n"],{type:"application/json"}),"color-view.zmk.json");
        note("已导出 ZMK 显示布局");
    } catch (error) { note(t("导出失败")+" · "+t(error.message)); }
};
by("import-config").onclick = () => by("config-file").click();
by("config-file").onchange = async e => {
    const file = e.target.files[0];
    if (!file) return;
    try {
        if (file.size > 12_000_000) throw Error("配置文件过大");
        config = importProject(JSON.parse(await file.text()));
        previousPair = null;
        PairedThemes.reset(performance.now());
        side = SIDES.find(hand => config.screens[hand].enabled) ?? "left";
        selectedIndex = settings().modules.findIndex(m=>m.type==="scene");
        setKeymap(config.keymap); note("已导入布局");
    } catch (error) { note(t("导入失败")+" · "+t(error.message)); }
    finally { e.target.value = ""; }
};
by("asset-file").onchange = async e => {
    const file = e.target.files[0];
    const module = assetTarget;
    assetTarget = null;
    if (!file || !module) return;
    try {
        const frames = await readAsset(file);
        assets.set(module,frames);
        if (SIDES.some(hand=>config.screens[hand].modules.includes(module))) save();
        state.kicked = performance.now();
        if (settings().modules[selectedIndex] === module) refreshControls();
        if (libraryDraft === module) renderLibraryDetail();
        note(t("已转换为 128×128 八色素材 · {count} 帧",{count:frames.length}));
    } catch (error) {
        const message = t("素材读取失败")+" · "+t(error.message);
        if (libraryDraft === module && by("module-library").open) by("library-message").textContent = message;
        else note(message);
    }
    finally { e.target.value = ""; }
};

// Keep the UI responsive to input without repainting identical LCD frames
// and rewriting every key's accessibility state at the monitor refresh rate.
let dirty = true, lastFrame, lastInput, lastSample = -1, deviceLit = false;
for (const type of ["input","change","click","pointerdown","pointerup","keydown","keyup","blur"]) {
    window.addEventListener(type,()=>{dirty=true;},true);
}
function tick(now) {
    const frame = StudioWorkspace.timeline(now);
    for (const [id,until] of state.flashed) {
        if (until<=now) { state.flashed.delete(id); dirty=true; }
    }
    if (state.kicked!==lastInput || deviceLit!==(now<state.deviceUntil)) dirty=true;
    const sample = Math.floor(now/200);
    const localAnimation = SIDES.some(hand=>config.screens[hand].enabled &&
        config.screens[hand].modules.some(m=>m.type==="sprite" || m.type==="asset"));
    if (dirty || localAnimation || frame!==lastFrame || (state.recent.length && sample!==lastSample)) {
        drawScreens(now);
        const value = wpm()+" WPM";
        if (by("wpm-value").value !== value) by("wpm-value").value = value;
        lastFrame=frame;
        lastSample=sample;
    } else if (by("module-library").open) drawLibraryPreview(now);
    if (dirty) {
        for (const [id,button] of keyNodes) button.classList.toggle("active",state.held.has(id)||state.flashed.has(id));
        const on = modifiers();
        each("[data-mod],[data-lock]").forEach(b=>{
            const value=String(on.has(b.dataset.mod || b.dataset.lock));
            if (b.getAttribute("aria-pressed")!==value) b.setAttribute("aria-pressed",value);
        });
        lastInput=state.kicked;
        deviceLit=now<state.deviceUntil;
        dirty=false;
    }
    requestAnimationFrame(tick);
}

mountScreenEditors();
const pageLanguage = by("language");
function applyLanguage() {
    ColorViewLanguage.translateDocument();
    pageLanguage.replaceChildren(...ColorViewLanguage.options().map(([value,label])=>new Option(label,value)));
    pageLanguage.value = ColorViewLanguage.preference();
    for (const option of by("profile").options) option.textContent = t("档位 {count}",{count:option.value});
    populateLibraryMenus();
    StudioWorkspace.mount();
    by("palette").replaceChildren();
    paletteOptions();
    if (state.input) showInput(state.input.key,state.input.label);
    if (geometry) { syncKeymapControls(); renderKeyLabels(); }
    refreshControls();
}
pageLanguage.onchange = () => { ColorViewLanguage.select(pageLanguage.value); applyLanguage(); };
createKeyboard();
StudioWorkspace.start();
PairedThemes.reset(performance.now());
applyLanguage();
PairedThemes.load();
StudioDraft.warn();
syncStatusSimulator();
requestAnimationFrame(tick);
