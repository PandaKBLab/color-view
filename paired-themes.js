"use strict";

// The sheets hold artwork only. A pair occupies one 256 × 96 tile.
// Draw the LCD overlays with the same integer-pixel primitives as the other modules.
const PairedThemes = (() => {
    // The order here is also the row order of themes/gallery.png.
    // Each entry contains the name, accent colours, a 9 px motif and cover frame.
    const handheld = {
        isles:["方块浮岛","#00ff00","#ffff00",["...###...",".#######.","#########","##.###.##","#..#....#","#...#...#","#...#...#",".###.###.","...###..."],21],
        rally:["霓虹拉力","#ff00ff","#00ffff",["##..##...","##..##...","..##..##.","..##..##.","##..##...","##..##...","#........","#........","#........"],8],
        duel:["灵兽对决","#ffff00","#00ffff",["..#...#..",".##...##.","###...###","##..#..##","...###...","..#####..",".#######.",".#######.","..##.##.."],14],
        farm:["风铃牧场","#00ff00","#ffff00",[".......##","......###","##...####","###..###.","####.##..",".#####...","....#....","....#....","..#####.."],1],
        fleet:["星舰突围","#00ffff","#ffff00",["....#....","...###...","...###...","#..###..#","#.#####.#","#########","##.###.##","#...#...#","....#...."],7],
        keep:["月下古堡","#00ffff","#ffff00",["....####.","..###....",".###.....","###......","###......","####....#",".########","..######.","....##..."],16],
        reef:["珊瑚潜航","#ffff00","#ff00ff",["...####..","..#....#.",".#.##...#",".##.....#",".#......#","..#....#.","...####..","##.......","##......."],13],
        hoops:["街机投篮","#ffff00","#ff0000",["...###...",".##.#.##.",".#..#..#.","#.#.#.#.#","#########","#.#.#.#.#",".#..#..#.",".##.#.##.","...###..."],20],
    };
    const classic = {panda:"双熊打字",orbit:"星际漫游",analog:"黑胶磁带",eyes:"机械之眼",quest:"像素冒险",meter:"极简仪表"};
    const names = {...classic,...Object.fromEntries(Object.entries(handheld).map(([k,[name]])=>[k,name]))};
    const order = [...Object.keys(handheld), ...Object.keys(classic)];
    const metrics = {layer:"当前层",wpm:"WPM",last:"最近键值",none:"隐藏数据"};
    const content = {...metrics,mods:"修饰键与锁定",wave:"WPM 波形",layers:"层级刻度",
        layerWpm:"层号＋WPM",layerLast:"层号＋最近键",lastWpm:"最近键＋WPM"};
    const sheets = new Map();
    const frames = 60, frameMs = 100, height = 96;
    let start = 0, keyStart = null, keyUntil = 0, lastKick = 0, held = null;
    const covers = new Image();
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");

    function load() {
        // A single small contact sheet is sufficient until a theme is selected.
        covers.onload = () => order.forEach(art => poster(art));
        covers.onerror = () => order.forEach(art => { if (ready(art)) poster(art); });
        covers.src = source("gallery");
        poster("meter");
    }

    function source(name) {
        return "themes/"+name+".png?v=1";
    }

    function request(art) {
        if (art === "meter" || !Object.hasOwn(names,art)) return;
        const image = new Image();
        sheets.set(art,image);
        image.onload = () => {
            if (sheets.get(art)!==image) return;
            if (!ready(art)) {
                note("主题图案加载失败，请刷新重试。");
                return;
            }
            if (!covers.naturalWidth) poster(art);
            drawScreens(performance.now());
            updateDownloads();
        };
        image.onerror = () => {
            if (sheets.get(art)===image) note("主题图案加载失败，请刷新重试。");
        };
        image.src = source(art);
        // A decoded sheet is almost 6 MiB. Retain the two LCDs and a preview.
        if (sheets.size>4) {
            const keep = new Set([art,...SIDES.flatMap(hand=>config.screens[hand].modules.map(m=>m.art))]);
            for (const name of sheets.keys()) {
                if (sheets.size<=4) break;
                if (!keep.has(name)) sheets.delete(name);
            }
        }
    }

    function ready(art) {
        if (art === "meter") return true;
        if (!sheets.has(art)) request(art);
        const image = sheets.get(art);
        // Dimensions are available after the PNG header, even if most frames have not arrived.
        return !!image?.complete && image.naturalWidth === 1280 && image.naturalHeight === 1152;
    }

    function retry(art) {
        const image=sheets.get(art);
        if (image?.complete && !ready(art)) sheets.delete(art);
        ready(art);
    }

    function artwork(ctx,art,hand,index,y) {
        const x = index % 5 * 256 + (hand === "right" ? 128 : 0);
        ctx.drawImage(sheets.get(art),x,Math.floor(index/5)*height,128,height,0,y,128,height);
    }

    function reset(now) {
        start = now;
        keyStart = null;
        keyUntil = 0;
        lastKick = state.kicked;
        held = reduce.matches ? 0 : null;
    }

    // Scrubbing affects the preview only. The layout keeps its configured mode.
    function seek(index) {
        held = (index + frames) % frames;
    }

    function play(module,now) {
        start = now - (held ?? 0)*frameMs/Number(module.speed);
        if (module.animation==="key") {
            keyStart = start;
            keyUntil = start + frames*frameMs/Number(module.speed);
            lastKick = state.kicked;
        }
        held = null;
    }

    function playing(module,now) {
        return held===null && module.animation!=="still" && (module.animation!=="key" || now<keyUntil);
    }

    // Repeated keystrokes extend the active sequence without rewinding both hands.
    function frame(module,now) {
        if (module.animation === "still") return 0;
        if (held !== null) return held;
        const speed = Number(module.speed);
        let elapsed = now - start;
        if (module.animation === "key") {
            if (lastKick !== state.kicked) {
                if (keyStart === null || state.kicked >= keyUntil) keyStart = state.kicked;
                lastKick = state.kicked;
                keyUntil = lastKick + frames*frameMs/speed;
            }
            if (keyStart === null || now>=keyUntil) return 0;
            elapsed = now - keyStart;
        }
        return Math.floor(Math.max(0,elapsed)*speed/frameMs) % frames;
    }

    function layerText() {
        return pixelText(geometry.layerNames[state.layer] || "","L" + state.layer).toUpperCase();
    }

    function value(metric) {
        if (metric === "layer") return "L" + state.layer;
        if (metric === "last") return pixelText(state.last || "-","-").toUpperCase();
        return String(wpm());
    }

    function fitted(str,x,y,w,h,fg,maxScale=1) {
        const font = textWidth(str,1,READABLE_FONT) > w ? COMPACT_FONT : READABLE_FONT;
        const s = Math.min(maxScale,Math.floor(h/font.height),Math.floor(w/textWidth(str,1,font)));
        const label = s > 0 ? str : str.slice(0,Math.floor((w+1)/(font.width+1)));
        center(label,x,y,w,h,Math.max(1,s),fg,font);
    }

    function tag(label,x,y,w,c) {
        paint(x+1,y,w-2,11,c);
        paint(x,y+1,w,9,c);
        fitted(label,x,y,w,11,BLACK);
    }

    // Sample the same moving 60-second input window as Studio's WPM counter.
    function graph(now,x,bottom,count,color) {
        const bins = Array(count).fill(0);
        for (const time of state.recent) {
            const i = count-1-Math.floor((now-time)*count/60000);
            if (i >= 0 && i < count) bins[i]++;
        }
        const peak = Math.max(...bins,1);
        bins.forEach((v,i) => {
            const h = 1 + Math.round(8*v/peak);
            paint(x+4*i,bottom-h,3,h,color);
        });
    }

    function ticks(x,y,count,color) {
        for (let i=0;i<4;i++) paint(x+4*i,y-2*i,3,2+i*2,i<count ? color : WHITE);
    }

    function meterArc() {
        const groups = Array.from({length:41},()=>[]);
        for (let y=20;y<107;y++) for (let x=10;x<118;x++) {
            const dx=x-63.5, dy=y-72, r=Math.hypot(dx,dy);
            const pos=((Math.atan2(dy,dx)*180/Math.PI+260)%360-40)/6.5;
            const index=Math.round(pos), major=index%8 === 0;
            if (index<0 || index>40 || r>49.8 || r<(major ? 40 : 43)) continue;
            const distance=Math.abs(pos-index);
            if (distance<(major ? .32 : .30)) groups[index].push({x,y,
                minor:major || (distance<.15 && (r>=45 || index%4===0))});
        }
        return groups;
    }
    const arc = meterArc();

    function gauge(metric,y,fg,index) {
        const isLayer=metric==="layer";
        const max=isLayer ? Math.max(1,geometry.layerNames.length-1) : 120;
        const amount=isLayer ? state.layer : metric==="wpm" ? wpm() : 0;
        const stop=Math.min(40,Math.round(40*amount/max));
        for (let i=0;i<arc.length;i++) for (const point of arc[i]) {
            if (i<=stop || point.minor) paint(point.x,y+point.y-16,1,1,i<=stop ? CYAN : fg);
        }
        const angle=(140+6.5*stop)*Math.PI/180;
        for(let n=0;n<4;n++) for(let j=-n;j<=n;j++) {
            const r=stop<3 || stop>37 ? 38-n : 52+n;
            paint(63.5+Math.cos(angle)*r-Math.sin(angle)*j,
                y+56+Math.sin(angle)*r+Math.cos(angle)*j,1,1,fg);
        }
        if (isLayer) {
            for(let i=0;i<3;i++) for(let dx=-7;dx<=7;dx++) {
                paint(64+dx,y+24+3*i+Math.floor((7-Math.abs(dx))/2),1,2,CYAN);
            }
        } else {
            for(let i=0;i<3;i++) for(let n=-4;n<=4;n++) {
                paint(58+7*i-Math.abs(n),y+28+n,3,1,Math.floor(index/2)%3===i ? fg : CYAN);
            }
        }
        if (metric!=="none") {
            fitted(value(metric),17,y+37,94,31,fg,4);
            fitted(isLayer ? layerText() : metric==="last" ? "KEY" : "WPM",19,y+70,90,13,CYAN);
        }
        bitmap("0",21,y+90,1,fg);
        const label=String(max);
        bitmap(label,108-textWidth(label,1),y+90,1,fg);
    }

    function eyeData(metric,y,fg) {
        if (metric==="none") return;
        if (metric==="layer") {
            tag(value(metric),5,y+76,24,YELLOW);
            fitted(layerText(),32,y+70,92,22,fg,2);
            return;
        }
        const label = metric==="wpm" ? value(metric)+" WPM" : value(metric);
        const wide = textWidth(label,2,READABLE_FONT)>84;
        if (!wide) for(let side of [5,107]) for(let i=0;i<3;i++) for(let j=0;j<10;j++) {
            paint(side+5*i+Math.floor((9-j)/2),y+77+j,3,1,YELLOW);
        }
        fitted(label,wide?4:22,y+70,wide?120:84,22,fg,2);
    }

    function scene(module,y,fg,now,hand) {
        const index=frame(module,now);
        paint(0,y,128,height,BLACK);
        if (module.art==="meter") {
            gauge(module.metric,y,fg,index);
        } else if (ready(module.art)) {
            artwork(pen,module.art,hand,index,y);
            if (module.art==="eyes") eyeData(module.metric,y,fg);
        } else if (covers.complete && covers.naturalWidth===256 && !sheets.get(module.art)?.complete) {
            pen.drawImage(covers,hand==="left"?0:128,order.indexOf(module.art)*height,128,height,0,y,128,height);
            if (module.art==="eyes") eyeData(module.metric,y,fg);
        } else {
            center(sheets.get(module.art)?.complete ? "!" : "...",0,y,128,height,2,fg);
        }
    }

    function readout(module,y,fg,now,hand,bg) {
        const {style,content:kind,height:h}=module;
        const top=y+Math.floor((h-16)/2);
        const left=hand==="left", magenta="#ff00ff";
        const color=module.foreground!=="auto" ? fg :
            style==="eyes" || style==="quest" || (style==="panda" && !left) ? YELLOW :
            style==="analog" ? (left?magenta:CYAN) : CYAN;
        if (kind==="none") return;
        if (Object.hasOwn(ModuleStyles.combined,kind)) {
            const tones=handheld[style];
            const accent=module.foreground!=="auto" ? fg : bg!==BLACK ? fg : tones ? tones[left?1:2] : color;
            return ModuleStyles.readout(module,y,fg,bg,accent);
        }
        if (kind==="mods") {
            if (style!=="eyes") return drawMods(y,h,fg);
            const on=modifiers();
            let x=5;
            for (const [key,label] of [["Ctrl","CTRL"],["Alt","ALT"],["Shift","SFT"],["GUI","GUI"]]) {
                const w=label.length===4?31:25;
                if (on.has(key)) paint(x,top+1,w,12,color);
                else strokeBox(x,top+1,w,12,fg);
                fitted(label,x,top+1,w,12,on.has(key)?BLACK:fg);
                x+=w+4;
            }
            return;
        }
        if (kind==="wave") return graph(now,26,top+12,19,color);
        if (kind==="layers") {
            const count=Math.min(7,geometry.layerNames.length);
            const start=Math.max(0,Math.min(geometry.layerNames.length-count,state.layer-3));
            for (let i=0;i<count;i++) {
                const x=64-Math.floor(17*count/2)+i*17;
                if (start+i===state.layer) tag(String(start+i),x,top+2,15,color);
                else fitted(String(start+i),x,top+2,15,11,fg);
            }
            return;
        }
        if (kind==="last") return fitted(value(kind),4,y,120,h,fg);
        const isLayer=kind==="layer", label=isLayer ? layerText() : "WPM";
        const data=value(kind);
        if (Object.hasOwn(handheld,style)) {
            const [,a,b,icon] = handheld[style];
            const ink = module.foreground!=="auto" ? fg : fg===BLACK ? BLUE : left ? a : b;
            drawStatusPixels(icon,5,top+4,ink);
            if (isLayer) {
                if(ink===BLUE || ink===BLACK) fitted(data,20,y,25,h,ink);
                else tag(data,20,top+2,25,ink);
                fitted(label,48,y,77,h,fg);
            } else {
                fitted(data,17,y,27,h,fg);
                fitted(label,45,y,24,h,ink);
                graph(now,76,top+12,12,ink);
            }
        } else if (style==="orbit") {
            for (const x of [6,117]) {
                paint(x,top+4,5,1,color); paint(x,top+10,5,1,color);
                paint(x===6?6:121,top+4,1,7,color);
            }
            if (isLayer) {
                fitted(data,13,y,22,h,color);
                fitted(label,35,y,54,h,fg);
                const n=Math.min(6,geometry.layerNames.length);
                for (let i=0;i<n;i++) paint(91+4*i,top+6,3,3,i===state.layer%n?color:fg);
            } else {
                graph(now,15,top+12,11,color);
                fitted(data,61,y,28,h,fg); fitted(label,89,y,24,h,color);
            }
        } else if (style==="analog") {
            tag(left?"A":"B",9,top+2,13,color);
            fitted(data,24,y,25,h,left?CYAN:fg);
            fitted(label,50,y,48,h,left?fg:magenta);
            if (left) ticks(102,top+9,3,magenta);
            else for (let x of [100,111]) for(let i=-3;i<=3;i++) paint(x,top+7+i,6-Math.abs(i)*1.5,1,color);
        } else if (style==="quest") {
            if (left) {
                for (let x of [7,17,27]) drawStatusPixels([".##.##.","#######","#######",".#####.","..###..","...#..."],x,top+5,RED);
            } else {
                const art=config.screens[hand].modules.find(m=>m.type==="scene" && m.art==="quest");
                const f=art ? frame(art,now) : 0;
                const coins=f<56 ? [10,12,15,18,21,23].filter(k=>f>=k).length : 0;
                drawStatusPixels([".#####.","##..#.#","##..#.#","##..#.#","##..#.#","##..#.#",".#####."],8,top+4,YELLOW);
                bitmap("X",19,top+5,1,fg); bitmap("0"+coins,27,top+4,1,color,READABLE_FONT);
            }
            fitted(data,41,y,25,h,color); fitted(label,67,y,49,h,fg);
            paint(120,top+6,2,3,GREEN);
        } else {
            const span=Math.min(74,textWidth(label,1,READABLE_FONT)+6);
            const x=Math.floor((128-32-span)/2);
            if (isLayer) tag(data,x,top+2,22,color);
            else {
                ticks(12,top+9,Math.min(4,Math.ceil(wpm()/30)),color);
                fitted(data,x-3,y,28,h,fg);
            }
            fitted(label,x+31,y,span,h,fg);
            if (style==="panda" && span<54) {
                const mark=left ? ["..#..#.","..###..","#..#..#","##.#.##",".#####.","...#...","...#..."] :
                    ["....#..","...##..","..##...",".#####.","...##..","..##...","..#...."];
                drawStatusPixels(mark,109,top+4,left?GREEN:YELLOW);
            }
        }
    }

    function poster(art,index) {
        const canvas = document.querySelector('[data-pair="'+art+'"] canvas');
        if (!canvas) return;
        const cover = index===undefined && covers.complete && covers.naturalWidth===256 && covers.naturalHeight===height*(order.length-1);
        if (!cover && !ready(art)) return;
        const ctx=canvas.getContext("2d");
        for (const [n,hand] of SIDES.entries()) {
            paint(0,0,128,96,BLACK);
            if (art==="meter") gauge(n?"wpm":"layer",0,WHITE,index||0);
            else {
                if (cover) pen.drawImage(covers,128*n,order.indexOf(art)*height,128,height,0,0,128,height);
                else artwork(pen,art,hand,index ?? handheld[art]?.[4] ?? 0,0);
                if (art==="eyes") eyeData(n?"wpm":"layer",0,WHITE);
            }
            ctx.drawImage(back,0,0,128,96,n*132,0,128,96);
        }
    }

    // Keep the layout self-contained. The asset has blank margins for the independent modules.
    function encode(module,hand) {
        if (!ready(module.art)) throw Error("主题图案加载中，请稍后再试。");
        const canvas=Object.assign(document.createElement("canvas"),{width:128,height:128});
        const ctx=canvas.getContext("2d",{willReadFrequently:true});
        ctx.fillStyle=BLACK; ctx.fillRect(0,0,128,128);
        const encoded=ZmkProject.encode([],COLORS), write=ZmkProject.frameWriter(COLORS);
        for(let i=0;i<frames;i++) {
            artwork(ctx,module.art,hand,i,16);
            encoded.frames.push(write({canvas,ms:frameMs}));
        }
        return encoded;
    }

    return {names,handheld,order,metrics,content,load,reset,ready,retry,frame,scene,readout,encode,poster,seek,play,playing};
})();
