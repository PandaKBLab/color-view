"use strict";

const ZmkProject = (() => {
    const format = "color-view/zmk-display-layout";
    const size = 128;
    const bytesPerFrame = size*size/2;
    const frameEncoding = "palette-index4-base64";
    const events = {
        status:["endpoint","bluetooth_profile","usb_presence","charging","battery_percent"],
        keys:["active_layer","key_position","encoder","pointing_device"],
        sprite:["key_position","animation_timer"], asset:["key_position","animation_timer"],
        layer:["active_layer"], last:["key_position","encoder","pointing_device"],
        wpm:["key_position","time"], wave:["key_position","time"],
        mods:["modifier_state","caps_lock","num_lock"], spacer:[],
    };
    const integration = {
        purpose:"Display layout specification for adapting an existing Color View renderer in a ZMK keyboard repository.",
        steps:[
            "Find the repository's existing Color View display driver and widget or screen entry point. Keep panel initialization, protocol, board pin assignments and VCOM maintenance in that implementation.",
            "Use screens.left and screens.right to select which half renders each layout. The preview side is not the ZMK central/peripheral role. For an inactive side, apply the board's existing display suspend or power policy if supported. Follow the driver's VCOM requirements while a panel stays powered.",
            "Implement the modules in array order with their supplied x, y, width and height in screen pixels. Draw before applying the screen's rotation. Apply the supplied palette, resolved colors, options and asset timing.",
            "Use each module's inputs as logical data requirements. Resolve event APIs against the repository's ZMK revision. Sync only the state required by an enabled peripheral display, using the repository's existing split transport where possible.",
            "For status modules, connectionSource selects the half that supplies the endpoint and Bluetooth profile. batterySource selects the half that supplies battery level, USB power and charging. Resolve local (the default when a field is omitted) to the half rendering this module. Use the connection and split state available in the target firmware.",
            "For single-half keymaps, apply display.keyGrid.singleHalfWidthScale to the horizontal scale, capped by the available key grid width. Preserve the uniform scale for dual-half keymaps.",
            "Map keyboard.positions by zero-based ZMK position index. Verify geometry and position mapping against the build target. Use the firmware's layer and behavior resolution at runtime.",
            "Build both split targets and verify the display orientation, state updates, and sleep/wake behavior on the real keyboard.",
        ],
    };

    // Keep existing layouts unchanged. Themes add runtime bindings, never simulated values.
    function pairedInputs(module) {
        const main = module.type==="scene";
        const metric = main ? (["eyes","meter"].includes(module.art) ? module.metric : "none") : module.content;
        const fields = ModuleStyles.combined[metric] || [metric==="layers" ? "layer" : metric];
        const inputs = fields.flatMap(field => events[field] || []);
        if (main || module.style==="quest") inputs.push("animation_timer");
        if (main && module.animation==="key") inputs.push("key_position","encoder","pointing_device");
        return [...new Set(inputs)];
    }

    const pairedIntegration = {...integration,steps:[...integration.steps,
        "For scene modules use one shared epoch and timeline across the paired screens. Use the supplied durationMs divided by speed. Loop continuously, play on input (key), or hold frame 0 (still). Do not restart on each key while a sequence is playing.",
        "The 128x128 asset contains only artwork. Blit its sourceRect into the module, then draw the selected live metric. The meter style is procedural and has no frame asset. Layer numbers are zero-based. Use the actual active layer name, runtime modifiers, last key and measured WPM. Never persist preview input as keyboard state.",
        "Render readout modules from their content and style bindings independently of artwork. For wave use a rolling 60-second input history. Sync animation phase and runtime inputs over the keyboard's existing split transport, not entire video frames."
    ]};

    function rgbValue(color) { return [1,3,5].map(offset => parseInt(color.slice(offset,offset+2),16)); }

    // All Studio canvases have already been quantized to RGB111. Translate
    // the three channel bits to the layout's palette order without allocating
    // a colour string for every pixel of every animation frame.
    function frameWriter(palette) {
        const lut = new Uint8Array(8);
        const channelBits = (r,g,b) => (r>>5 & 4) | (g>>6 & 2) | (b>>7);
        palette.forEach((color,i) => { lut[channelBits(...rgbValue(color))]=i; });
        const packed = new Uint8Array(bytesPerFrame);
        return ({canvas,ms}) => {
            const {data} = canvas.getContext("2d").getImageData(0,0,size,size);
            for (let i=0,j=0; i<data.length; i+=8) {
                const a = lut[channelBits(data[i],data[i+1],data[i+2])];
                const b = lut[channelBits(data[i+4],data[i+5],data[i+6])];
                packed[j++] = (a<<4) | b;
            }
            return {durationMs:ms,data:btoa(String.fromCharCode(...packed))};
        };
    }

    function encode(frames,palette) {
        return {width:size,height:size,encoding:frameEncoding,pixelOrder:"row-major; first pixel in high nibble",
            frames:frames.map(frameWriter(palette))};
    }

    function decode(asset,palette) {
        if (!asset || asset.width !== size || asset.height !== size || asset.encoding !== frameEncoding ||
            !Array.isArray(asset.frames) || !asset.frames.length || asset.frames.length > 60) throw Error("动图素材格式无效");
        const rgb = palette.map(rgbValue);
        return asset.frames.map(frame => {
            if (!frame || typeof frame.data !== "string" || frame.data.length !== Math.ceil(bytesPerFrame/3)*4 ||
                !Number.isFinite(frame.durationMs) || frame.durationMs < 20 || frame.durationMs > 10000) throw Error("动图帧格式无效");
            const raw = atob(frame.data);
            if (raw.length !== bytesPerFrame) throw Error("动图像素数不正确");
            const canvas = Object.assign(document.createElement("canvas"),{width:size,height:size});
            const context = canvas.getContext("2d");
            const image = context.createImageData(size,size);
            for (let index=0; index<raw.length; index++) {
                const byte = raw.charCodeAt(index);
                const a = rgb[byte>>4], b = rgb[byte&15];
                if (!a || !b) throw Error("动图使用了无效的颜色索引");
                image.data.set(a,index*8); image.data[index*8+3] = 255;
                image.data.set(b,index*8+4); image.data[index*8+7] = 255;
            }
            context.putImageData(image,0,0);
            return {canvas,ms:frame.durationMs};
        });
    }
    return {format,events,integration,pairedInputs,pairedIntegration,frameWriter,encode,decode};
})();
