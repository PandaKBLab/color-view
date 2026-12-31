"use strict";

// Optional treatments for the live modules. Keep configuration data separate
// from the preview state so that the same layout works on either half.
const ModuleStyles = (() => {
    const names = {
        layer:{arcade:"悬浮层板",focus:"层号刻度"},
        last:{arcade:"立体键帽",focus:"按键标签"},
        wpm:{arcade:"分段速度表",focus:"大字读数"},
        wave:{arcade:"节拍柱",focus:"点阵曲线"},
        mods:{arcade:"指示灯",focus:"分组徽标"},
    };
    const presets = {
        dashboard:[["layer",50,"arcade"],["wpm",44,"arcade"],["mods",18,"arcade"]],
        rhythm:[["last",38,"arcade"],["wpm",26,"focus"],["wave",32,"arcade"],["mods",16,"focus"]],
        monitor:[["keys",76],["last",20,"focus"],["mods",16,"arcade"]],
        writing:[["wpm",58,"focus","#00ffff"],["wave",30,"focus"],["layer",24,"focus"]],
    };

    function ink(bg) {
        return bg===BLACK || bg===BLUE ? WHITE : BLACK;
    }

    // Select the largest integer 5x7 or 3x5 font which fits the rectangle.
    function fit(value,x,y,w,h,color,limit=5) {
        const str = String(value).toUpperCase();
        if (!str) return;
        let selected, size=0, height=0;
        for (const font of [READABLE_FONT,COMPACT_FONT]) {
            const scale=Math.min(limit,Math.floor(h/font.height),Math.floor(w/textWidth(str,1,font)));
            if (scale>0 && font.height*scale>height+2) {
                selected=font;
                size=scale;
                height=font.height*scale;
            }
        }
        if (selected) return center(str,x,y,w,h,size,color,selected);
        center(str.slice(0,Math.floor((w+1)/4)-1)+"+",x,y,w,h,1,color);
    }

    function badge(x,y,w,h,c) {
        paint(x+2,y,w-4,h,c);
        paint(x,y+2,w,h-4,c);
        paint(x+1,y+1,w-2,h-2,c);
    }

    function plates(x,y,accent,shadow,fg,bg) {
        // A 34 x 30 isometric stack, exactly two horizontal pixels per step.
        for (let k=2;k>=0;k--) {
            const top=y+6*k;
            for (let i=0;i<17;i++) {
                const half=17-2*Math.abs(8-i);
                paint(x+17-half,top+i,half*2,2,bg);
                const c=k===2 ? shadow : accent;
                if (k===0) paint(x+17-half,top+i,half*2,1,c);
                else {
                    paint(x+17-half,top+i,Math.min(4,half*2),2,c);
                    paint(x+17+half-Math.min(4,half*2),top+i,Math.min(4,half*2),2,c);
                }
            }
        }
        for (let i=0;i<5;i++) {
            paint(x+15-i*2,y+2+i,3,1,ink(accent));
            paint(x+12+2*Math.abs(i-2),y+6+i,10-4*Math.abs(i-2),1,bg);
        }
        paint(x+16,y+8,2,1,fg);
    }

    function smallStack(x,y,color) {
        drawStatusPixels([
            "......##......","....######....","..##########..","##############",
            "..##########..","#...######...#",".##...##...##.",
            "#..##....##..#",".##..####..##.","...##....##...",".....####.....",
        ],x,y,color);
    }

    function layer(m,y,h,fg,bg,accent,shadow) {
        const level="L"+state.layer;
        const name=pixelText(geometry.layerNames[state.layer]||"","LAYER").toUpperCase();
        const count=Math.min(8,geometry.layerNames.length);
        const first=Math.max(0,Math.min(geometry.layerNames.length-count,state.layer-3));
        const pitch=Math.min(30,Math.floor(120/count));
        const start=64-Math.floor(count*pitch/2);
        if (m.appearance==="focus" && h>=46) {
            const nameHeight=h>=68 ? 16 : 9;
            fit(level,4,y+2,120,h-20-nameHeight,fg,8);
            fit(name,4,y+h-16-nameHeight,120,nameHeight,accent,2);
            for(let i=0;i<count;i++) {
                const x=start+i*pitch+1, on=i+first===state.layer;
                if (on) badge(x,y+h-13,pitch-2,11,accent);
                fit(first+i,x,y+h-13,pitch-2,11,on?ink(accent):fg,1);
            }
            return;
        }
        if (m.appearance==="arcade" && h>=44) {
            const area=h-6, full=h>=60 || textWidth(name,1)>81;
            const title=full ? (h>=60?16:8) : 0;
            plates(8,y+Math.max(0,Math.floor((area-title-30)/2)),accent,shadow,fg,bg);
            fit(level,46,y+2,78,area-(full?title+4:14),accent,6);
            if (full) fit(name,4,y+area-title,120,title,fg,2);
            else fit(name,44,y+area-11,81,9,fg,1);
        } else {
            const area=h-(h>=30?6:0);
            const icon=m.appearance==="arcade";
            const wide=textWidth(name,1)>116-(icon?45:Math.min(48,14+area));
            if (wide) {
                fit(level,4,y+1,120,area-8,accent,3);
                fit(name,4,y+area-7,120,6,fg,1);
            } else if (icon) {
                smallStack(5,y+Math.floor((area-11)/2),accent);
                fit(level,21,y+1,28,area-2,accent,2);
                fit(name,52,y+1,72,area-2,fg,2);
            } else {
                const tile=Math.min(48,Math.max(27,14+area));
                badge(4,y+2,tile,area-4,accent);
                fit(level,6,y+4,tile-4,area-8,ink(accent),4);
                fit(name,tile+7,y+1,117-tile,area-2,fg,2);
            }
        }
        if (h<30) return;
        for(let i=0;i<count;i++) {
            const on=i+first===state.layer;
            paint(start+i*pitch+1,y+h-(on?5:4),pitch-2,on?3:1,on?accent:fg);
        }
    }

    function chevrons(x,y,h,color) {
        for (let j=0;j<h;j++) {
            const step=Math.min(j,h-j-1);
            for (let i=0;i<3;i++) paint(x+i*8+Math.floor(step/2),y+j,4,1,color);
        }
    }

    function speed(m,y,h,fg,bg,accent,shadow) {
        const current=wpm(), limit=Number(m.range||120);
        const gauge=m.appearance==="arcade";
        const bar=!gauge ? 0 : h>=38 ? 10 : 5;
        const area=h-bar;
        if (!gauge && area>=44) {
            fit(current,4,y+3,120,area-19,fg,9);
            fit("WPM",44,y+area-13,40,9,accent,1);
            paint(40,y+area-9,9,1,accent);
            paint(79,y+area-9,9,1,accent);
            return;
        }
        if (area>=30) {
            const mid=y+Math.floor(area/2);
            chevrons(8,mid-14,10,accent);
            fit("WPM",4,mid-1,34,14,accent,2);
        } else {
            fit("WPM",4,y+1,39,area-2,accent,2);
        }
        fit(current,44,y+1,80,area-2,fg,8);
        if (!gauge) return;
        const filled=Math.min(20,Math.ceil(current*20/limit));
        const solid=ink(bg)===BLACK || (m.accent && m.accent!=="auto");
        for (let i=0;i<20;i++) {
            const x=5+i*6,active=i<filled;
            const led=solid ? accent : i>=18 ? RED : i>=14 ? YELLOW : accent;
            if (active) paint(x,y+area+1,4,bar-2,led);
            else if (bar>5) {
                paint(x,y+area+1,4,bar-2,shadow);
                paint(x+1,y+area+2,2,bar-4,bg);
            } else paint(x,y+area+2,4,1,fg);
        }
    }

    function indicators(m,y,h,fg,bg,accent) {
        const on=modifiers(), lamp=m.appearance==="arcade";
        const labels=["CTL","SFT","ALT","GUI","CAP","NUM"];
        const tall=h>=36;
        const rows=tall ? 2 : 1;
        const pitch=tall ? 40 : 20;
        const tileHeight=Math.min(tall?30:16,Math.floor(h/rows));
        const top=y+Math.floor((h-rows*tileHeight)/2);
        for (let i=0;i<6;i++) {
            const active=on.has(MODIFIERS[i]);
            const c=i<4 || ink(bg)===BLACK ? accent : YELLOW;
            const x=4+(i*pitch)%120+(tall?0:i<4?-1:1);
            const ty=top+(tall&&i>=3?tileHeight:0);
            if (lamp) {
                const labelHeight=tileHeight-5;
                if(active) badge(x+1,ty+1,pitch-2,labelHeight,c);
                fit(labels[i],x+2,ty+1,pitch-4,labelHeight,active?ink(c):fg,tall?2:1);
                const width=active ? pitch-6 : 4;
                paint(x+(pitch-width)/2,ty+tileHeight-3,width,active?2:1,active?c:fg);
            } else {
                if(active) badge(x+1,ty+1,pitch-2,tileHeight-2,c);
                else {
                    paint(x+1,ty+3,1,tileHeight-6,fg);
                    paint(x+pitch-2,ty+3,1,tileHeight-6,fg);
                }
                fit(labels[i],x+2,ty+1,pitch-4,tileHeight-2,active?ink(c):fg,tall?2:1);
            }
        }
    }

    function last(m,y,h,fg,bg,accent,shadow) {
        const key=pixelText(state.last||"-","-").toUpperCase();
        const cap=m.appearance==="arcade";
        if (h<=23 || (!cap && h<44)) {
            const caption=textWidth(key,1)>88 ? 18 : 32;
            badge(4,y+3,caption,h-6,accent);
            if (cap) paint(6,y+h-3,caption-4,2,shadow);
            fit(caption===18 ? "K" : "KEY",6,y+4,caption-4,h-8,ink(accent),1);
            fit(key,8+caption,y+2,116-caption,h-4,fg,3);
            return;
        }
        if (!cap) {
            fit("LAST KEY",4,y+3,120,10,accent,1);
            fit(key,4,y+16,120,h-21,fg,8);
            return;
        }
        const tall=h>=52;
        const w=tall || textWidth(key,1)>76 ? 116 : 83;
        const x=w===116 ? 6 : 40;
        const boxY=y+(tall ? 15 : 2);
        const boxH=h-(tall ? 20 : 5);
        if (tall) fit("LAST KEY",4,y+1,120,12,accent,1);
        else if (x===40) {
            const mid=y+Math.floor(h/2);
            if (h>=32) {
                // Key switch stem and housing.
                paint(16,mid-12,6,6,accent);
                paint(12,mid-10,14,2,accent);
                paint(8,mid-5,22,3,accent);
                paint(10,mid-2,18,2,accent);
            }
            fit("KEY",4,h>=32?mid+2:y,30,h>=32?12:h,accent,1);
        }
        badge(x,boxY+3,w,boxH-1,shadow);
        badge(x,boxY,w,boxH-2,accent);
        badge(x+2,boxY+2,w-4,boxH-6,bg);
        paint(x+6,boxY,w-12,1,fg);
        fit(key,x+4,boxY+4,w-8,boxH-10,fg,7);
    }

    function trend(m,y,h,fg,bg,accent,shadow,now) {
        const bars=m.appearance==="arcade";
        const bins=Array(bars?12:30).fill(0);
        for (const stamp of state.recent) {
            const age=Math.max(0,now-stamp);
            if (age<60000) bins[bins.length-1-Math.floor(age*bins.length/60000)]++;
        }
        const peak=Math.max(1,...bins), bottom=y+h-4;
        const heading=h>=42 ? 12 : 0;
        if (heading) {
            bitmap("WPM "+wpm(),5,y+2,1,fg,READABLE_FONT);
            bitmap("60S",106,y+2,1,accent,READABLE_FONT);
        }
        const room=h-heading-8;
        if (bars) {
            for (let i=0;i<bins.length;i++) {
                const x=5+i*10;
                const count=Math.ceil(bins[i]/peak*Math.floor(room/3));
                paint(x,bottom,8,1,bins[i]?accent:fg);
                if (!count) continue;
                for(let k=0;k<count;k++) paint(x,bottom-3*(k+1),8,2,k===count-1?fg:accent);
            }
        } else {
            const heights=bins.map(v=>bottom-Math.round(room*v/peak));
            for (let i=0;i<bins.length-1;i++) {
                const a=heights[i],b=heights[i+1],steps=Math.max(4,Math.abs(b-a));
                const x=6+i*4;
                if (i%5===0) paint(x,bottom+2,1,1,fg);
                if (!bins[i] && !bins[i+1]) { paint(x,bottom,2,1,accent); continue; }
                for (let j=0;j<=steps;j++) {
                    paint(x+Math.round(4*j/steps),a+Math.round((b-a)*j/steps),1,2,accent);
                }
            }
            paint(121,heights.at(-1)-1,3,3,fg);
        }
    }

    function colors(m,bg) {
        const dark=ink(bg)===WHITE;
        const automatic={layer:CYAN,last:COLORS[6],wpm:GREEN,wave:CYAN,mods:GREEN};
        const selected=m.accent && m.accent!=="auto" && m.accent!==bg;
        const accent=selected ? m.accent : dark ? automatic[m.type] : BLUE;
        const shadow=dark && bg!==BLUE && accent!==BLUE ? BLUE : ink(bg);
        return {accent,shadow};
    }

    const render={layer,wpm:speed,mods:indicators,last,wave:trend};
    function draw(m,y,fg,bg,now) {
        const {accent,shadow}=colors(m,bg);
        render[m.type](m,y,m.height,fg,bg,accent,shadow,now);
    }

    const combined={layerWpm:["layer","wpm"],layerLast:["layer","last"],lastWpm:["last","wpm"]};
    function readout(m,y,fg,bg,color) {
        const [first,second]=combined[m.content], h=m.height;
        const top=y+Math.floor((h-12)/2);
        const accent=color===bg ? ink(bg) : color;
        const key=pixelText(state.last||"-","-").toUpperCase();
        const split=first==="last"?66:second==="wpm"?55:45;
        if (first==="layer") {
            smallStack(5,top,accent);
            fit("L"+state.layer,20,top,split-21,12,fg,2);
        } else {
            badge(3,top+1,20,10,accent);
            fit("KEY",4,top+1,18,10,ink(accent),1);
            fit(key,24,top,41,12,fg,1);
        }
        paint(split,top+2,1,8,accent);
        if (second==="wpm") {
            const digits=String(wpm());
            const scale=textWidth(digits,2)<=94-split ? 2 : 1;
            const width=textWidth(digits,scale);
            if (width<=94-split) bitmap(digits,97-width,top+(scale===2?1:3),scale,fg);
            else fit(digits,split+2,top,94-split,12,fg,1);
            fit("WPM",102,top,22,12,accent,1);
        } else {
            badge(51,top+1,22,10,accent);
            fit("KEY",52,top+1,20,10,ink(accent),1);
            fit(key,75,top,50,12,fg,2);
        }
    }

    return {names,presets,draw,colors,combined,readout};
})();
