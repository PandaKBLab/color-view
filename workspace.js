"use strict";

// Store only the quantized pixels currently referenced by local image modules.
// Built-in themes remain small references. One atomic write keeps the previous
// usable draft intact if browser storage is full or unavailable.
const StudioDraft = (() => {
    const encoded = new WeakMap();
    let lost = false;

    function read() {
        let raw;
        try {
            const text = localStorage.getItem(STORAGE);
            if (!text) return;
            raw = JSON.parse(text);
        } catch { return; }
        let draft;
        try { draft = validate(raw); }
        catch { return; }
        for (const hand of SIDES) {
            draft.screens[hand].modules.forEach((module,index)=>{
                if (module.type!=="asset") return;
                const item = raw.localArtwork?.[hand+"-"+index];
                if (!item) return;
                try {
                    const frames = ZmkProject.decode(item,COLORS);
                    assets.set(module,frames);
                    encoded.set(frames,item);
                } catch { lost = true; }
            });
        }
        return draft;
    }

    function write() {
        const localArtwork = {};
        try {
            for (const hand of SIDES) {
                config.screens[hand].modules.forEach((module,index)=>{
                    if (module.type!=="asset" || !assets.has(module)) return;
                    const frames = assets.get(module);
                    if (!encoded.has(frames)) encoded.set(frames,ZmkProject.encode(frames,COLORS));
                    localArtwork[hand+"-"+index] = encoded.get(frames);
                });
            }
            const next = Object.keys(localArtwork).length ? {...config,localArtwork} : config;
            localStorage.setItem(STORAGE,JSON.stringify(next));
            by("storage-warning").hidden=true;
        } catch {
            by("storage-warning").hidden=false;
        }
    }

    function warn() {
        if(lost) note("未能恢复部分图片，请重新选择素材。");
    }

    return {read,write,warn};
})();

// Studio's workspace controls are separate from layout data and LCD rendering.
// No search, zoom, history, hover or scrub state belongs in the ZMK layout.
const StudioWorkspace = (() => {
    const narrow = matchMedia("(max-width: 1119px)");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const favoritesKey = "color-view-favorites-v1";
    let favorites = new Set(), group = "all", native = false;
    let motion, currentScene, tickIndex = -1, ticking = null;
    const undo = [], redo = [];
    let current;

    // Snapshot configuration, keeping references to immutable, decoded local GIFs.
    // Never serialize the browser's canvases or make a copy of a full atlas.
    function snapshot() {
        const files = [];
        for (const hand of SIDES) config.screens[hand].modules.forEach((m,i)=>{
            if (assets.has(m)) files.push([hand,i,assets.get(m)]);
        });
        return {json:JSON.stringify(config),files,side,selectedIndex};
    }
    function historyButtons() {
        by("history-undo").disabled = !undo.length;
        by("history-redo").disabled = !redo.length;
    }
    function record() {
        if (!current) return;
        const next = snapshot();
        if (current.json===next.json && current.files.length===next.files.length &&
            current.files.every((entry,i)=>entry[2]===next.files[i][2])) return;
        undo.push(current);
        if (undo.length>30) undo.shift();
        current = next;
        redo.length = 0;
        historyButtons();
    }
    function travel(from,to) {
        if (!from.length || document.querySelector("dialog[open]")) return;
        to.push(current);
        current = from.pop();
        const before = config.keymap;
        config = JSON.parse(current.json);
        for (const [hand,i,frames] of current.files) assets.set(config.screens[hand].modules[i],frames);
        side = current.side;
        selectedIndex = current.selectedIndex;
        previousPair = null;
        if (JSON.stringify(before)!==JSON.stringify(config.keymap)) {
            fnReturn = null;
            state.layer = 0;
            state.held.clear();
            state.flashed.clear();
            createKeyboard();
        }
        PairedThemes.reset(performance.now());
        save();
        syncKeymapControls();
        refreshControls();
        historyButtons();
    }
    function tab(name,reset=true) {
        document.querySelector(".workspace").dataset.tab = name;
        for (const button of each("#workspace-tabs button")) {
            button.setAttribute("aria-pressed",String(button.dataset.tab===name));
            if (reset && button.dataset.tab===name && narrow.matches) by(button.getAttribute("aria-controls")).scrollTop=0;
        }
        if (narrow.matches) resize();
    }
    function reveal() {
        if (narrow.matches) tab("settings");
        else document.querySelector(".workspace-sidebar").scrollTo(0,0);
    }
    function resize() {
        const stage = document.querySelector(".preview-stage");
        const width = stage.clientWidth, small = narrow.matches;
        const room = small ? window.innerHeight - 445 : window.innerHeight - 434;
        const style = getComputedStyle(stage);
        const borders = 4*parseFloat(style.getPropertyValue("--rim")) + parseFloat(style.columnGap);
        const byWidth = Math.max(1,Math.floor((width-borders-10)/256));
        const byHeight = Math.max(small || window.innerHeight<710 ? 1:2,Math.floor(room/128));
        const scale = native ? 1 : Math.min(4,byWidth,byHeight);
        stage.style.setProperty("--lcd",scale*128+"px");
        stage.dataset.unit=String(scale);
        by("native-size").setAttribute("aria-pressed",String(native));
        by("fit-size").setAttribute("aria-pressed",String(!native));
    }

    function filter(next=group) {
        group=next;
        let count=0;
        for (const button of each("[data-group]")) button.setAttribute("aria-pressed",String(button.dataset.group===group));
        for (const tile of each(".theme-tile")) {
            const {art,collection} = tile.dataset;
            const visible = group==="all" || collection===group || group==="favorites" && favorites.has(art);
            if (visible) count++;
            tile.hidden=!visible;
            const fav=tile.querySelector(".favorite");
            fav.setAttribute("aria-pressed",String(favorites.has(art)));
            const title=t(favorites.has(art)?"取消收藏":"收藏")+" · "+t(PairedThemes.names[art]);
            fav.title=title;
            fav.setAttribute("aria-label",title);
        }
        by("theme-count").textContent=String(count);
        by("favorites-empty").hidden=count!==0;
    }
    function stopMotion() {
        if (!motion) return;
        clearTimeout(motion.id);
        PairedThemes.poster(motion.art);
        motion=null;
    }
    function animate(art) {
        stopMotion();
        if (reduced.matches) return;
        let frame=PairedThemes.handheld[art]?.[4] || 0;
        function paintNext() {
            PairedThemes.poster(art,frame++%60);
            motion={art,id:setTimeout(paintNext,100)};
        }
        motion={art,id:setTimeout(paintNext,220)};
    }
    function mount() {
        const lang=document.documentElement.lang;
        by("language-tag").textContent=({"zh-CN":"简中","zh-TW":"繁中"})[lang] || lang.slice(0,2).toUpperCase();
        const list=by("pair-list");
        for (const art of PairedThemes.order) {
            const label=t(PairedThemes.names[art]);
            let button=list.querySelector('[data-pair="'+art+'"]');
            if (!button) {
                const tile=document.createElement("article");
                tile.className="theme-tile";
                tile.dataset.art=art;
                tile.dataset.collection=Object.hasOwn(PairedThemes.handheld,art)?"handheld":"classic";
                const canvas=Object.assign(document.createElement("canvas"),{width:260,height:96});
                canvas.setAttribute("aria-hidden","true");
                button=document.createElement("button");
                button.type="button";
                button.dataset.pair=art;
                const title=document.createElement("span");
                button.append(canvas,title);
                button.onclick=event=>{
                    applyPair(art);
                    if (event.detail && button===document.activeElement) button.blur();
                };
                button.onpointerenter=e=>{if(e.pointerType==="mouse") animate(art);};
                button.onpointerleave=stopMotion;
                button.onfocus=()=>{if(button.matches(":focus-visible")) animate(art);};
                button.onblur=stopMotion;
                const fav=document.createElement("button");
                fav.type="button";
                fav.className="favorite";
                fav.append(document.querySelector('[data-group="favorites"] svg').cloneNode(true));
                fav.onclick=()=>{
                    if (favorites.has(art)) favorites.delete(art);
                    else favorites.add(art);
                    try { localStorage.setItem(favoritesKey,JSON.stringify([...favorites])); } catch {}
                    filter();
                    if (tile.hidden) document.querySelector('[data-group="favorites"]').focus();
                };
                tile.append(button,fav);
                list.append(tile);
            }
            button.title=t("应用到双屏")+" · "+label;
            button.querySelector("span").textContent=label;
        }
        for (const hand of SIDES) {
            by("side-title-"+hand).textContent=t(SIDE_LABEL[hand])+" · "+t("布局");
            by("png-"+hand).setAttribute("aria-label",t(SIDE_LABEL[hand])+" · "+t("保存 PNG"));
            document.querySelector('[data-screen-power="'+hand+'"]').setAttribute("aria-label",t(SIDE_LABEL[hand])+" · "+t("启用"));
            const field=by("preset-"+hand);
            field.querySelectorAll("optgroup").forEach(item=>item.remove());
            for (const handheld of [true,false]) {
                const section=document.createElement("optgroup");
                section.label=t(handheld?"掌机":"经典");
                for (const art of PairedThemes.order) {
                    if (Object.hasOwn(PairedThemes.handheld,art)===handheld) section.append(new Option(t(PairedThemes.names[art]),art));
                }
                field.append(section);
            }
        }
        filter();
    }
    function sync() {
        if (current) Object.assign(current,{side,selectedIndex});
        const active=SIDES.map(hand=>config.screens[hand].enabled &&
            config.screens[hand].modules.find(m=>m.type==="scene"));
        const both=active.every(Boolean);
        const same=both && active[0].art===active[1].art;
        currentScene=active.find(Boolean);
        document.querySelector(".preview-stage").dataset.linked=String(both);
        by("art-only").disabled=!both;
        if (!both) by("art-only").checked=false;
        by("restore-pair").hidden=!previousPair;
        by("theme-title").textContent = both && !same ? t("自定义") :
            currentScene ? t(PairedThemes.names[currentScene.art]) : "";
        by("theme-title").title=by("theme-title").textContent;
        for(const button of each("[data-pair]")){
            button.setAttribute("aria-pressed",String(same && currentScene.art===button.dataset.pair));
        }
        by("transport").hidden=!currentScene;
        if (currentScene) {
            by("timeline-speed").value=currentScene.speed;
            for(const el of each("#transport button, #transport input, #transport select")) el.disabled=currentScene.animation==="still";
        }
        tickIndex=-1;
        ticking=null;
        timeline(performance.now());
    }
    function timeline(now) {
        if (!currentScene) return;
        const i=PairedThemes.frame(currentScene,now), running=PairedThemes.playing(currentScene,now);
        if (ticking!==running) {
            const button=by("toggle-play");
            button.dataset.playing=String(running);
            button.title=t(running?"暂停预览":"播放预览");
            button.setAttribute("aria-label",button.title);
            ticking=running;
        }
        if (tickIndex!==i) {
            by("scrub").value=String(i);
            by("scrub").style.setProperty("--played",(100*i/59)+"%");
            by("frame-counter").value=String(i+1).padStart(2,"0")+" / 60";
            tickIndex=i;
        }
        return i;
    }
    function seek(i) {
        if (!currentScene) return;
        PairedThemes.seek(i);
        const now=performance.now();
        drawScreens(now);
        timeline(now);
    }
    function start() {
        current=snapshot();
        historyButtons();
        try {
            const saved=JSON.parse(localStorage.getItem(favoritesKey));
            if (Array.isArray(saved)) favorites=new Set(saved.filter(k=>PairedThemes.order.includes(k)));
        } catch {}
        by("history-undo").onclick=()=>travel(undo,redo);
        by("history-redo").onclick=()=>travel(redo,undo);
        window.addEventListener("keydown",event=>{
            if (!(event.ctrlKey || event.metaKey) || event.altKey || event.target.closest?.("input,select,textarea,[contenteditable],dialog")) return;
            const key=event.key.toLowerCase();
            if (key!=="z" && key!=="y") return;
            event.preventDefault();
            if(key==="y" || event.shiftKey) travel(redo,undo);
            else travel(undo,redo);
        });
        by("native-size").onclick=()=>{ native=true; resize(); };
        by("fit-size").onclick=()=>{ native=false; resize(); };
        by("scrub").oninput=e=>seek(e.target.valueAsNumber);
        by("prev-frame").onclick=()=>seek(tickIndex-1);
        by("next-frame").onclick=()=>seek(tickIndex+1);
        by("toggle-play").onclick=()=>{
            if(!currentScene)return;
            if(ticking) seek(tickIndex);
            else { const now=performance.now(); PairedThemes.play(currentScene,now); timeline(now); }
        };
        by("timeline-speed").onchange=e=>{
            if(!currentScene)return;
            setSceneSpeed(currentScene,e.target.value);
            save(); refreshControls();
        };
        for(const button of each("#workspace-tabs button"))button.onclick=()=>tab(button.dataset.tab);
        for(const button of each("[data-group]"))button.onclick=()=>{
            stopMotion(); filter(button.dataset.group); by("pair-list").scrollTop=0;
        };
        document.addEventListener("visibilitychange",()=>{if (document.hidden)stopMotion();});
        window.addEventListener("resize",resize);
        new ResizeObserver(resize).observe(document.querySelector(".preview-stage"));
        tab("themes"); resize();
    }
    return {start,record,mount,sync,reveal,timeline};
})();
