// Two additional maps. Both use PurpleSky unchanged; only their scenery and terrain differ.
(() => {
  const H = (x, y, s = 0) => {
    let n = Math.imul(x + 311, 374761393) ^ Math.imul(y + 809 + s * 37, 668265263);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return (n ^ (n >>> 16)) >>> 0;
  };
  function painter(width, height) {
    const pixels = new Uint32Array(width * height), alpha = new Uint8Array(width * height);
    function pixel(x, y, c, a = 255) {
      x = Math.round(x); y = Math.round(y);
      if (x < 0 || x >= width || y < 0 || y >= height) return;
      const i = y * width + x; pixels[i] = c; alpha[i] = a;
    }
    function rect(x, y, w, h, c, a = 255) {
      for (let yy = Math.max(0, Math.round(y)); yy < Math.min(height, Math.round(y + h)); yy++)
        for (let xx = Math.max(0, Math.round(x)); xx < Math.min(width, Math.round(x + w)); xx++) pixel(xx, yy, c, a);
    }
    function line(x, y, X, Y, c, a = 255, thick = 1) {
      const steps = Math.max(1, Math.ceil(Math.max(Math.abs(X - x), Math.abs(Y - y))));
      for (let i = 0; i <= steps; i++) rect(x + (X - x) * i / steps, y + (Y - y) * i / steps, thick, thick, c, a);
    }
    function poly(points, c, a = 255) {
      const ys = points.filter((_, i) => i & 1);
      for (let y = Math.max(0, Math.floor(Math.min(...ys))); y < Math.min(height, Math.ceil(Math.max(...ys))); y++) {
        const xs = [];
        for (let i = 0, j = points.length - 2; i < points.length; j = i, i += 2)
          if ((points[i + 1] > y + .5) !== (points[j + 1] > y + .5))
            xs.push(points[i] + (points[j] - points[i]) * (y + .5 - points[i + 1]) / (points[j + 1] - points[i + 1]));
        xs.sort((a, b) => a - b);
        for (let i = 0; i < xs.length; i += 2) rect(xs[i], y, xs[i + 1] - xs[i], 1, c, a);
      }
    }
    return { width, height, pixels, alpha, pixel, rect, line, poly };
  }
  function bellArchitecture() {
    const p = painter(960, 480), { rect, line, poly, pixel } = p;
    // Two rows of distant ramparts keep the tower separate from the shared sky.
    poly([0, 480, 0, 360, 68, 344, 124, 353, 192, 322, 263, 344, 342, 319,
      409, 343, 491, 313, 566, 341, 646, 320, 728, 347, 812, 313, 904, 344, 960, 328, 960, 480], 0x211e32, 160);
    for (let x = 0; x < 960; x += 82) {
      const top = 331 + H(x, 4, 3) % 42;
      rect(x, top, 27, 480 - top, 0x282337, 142);
      poly([x - 5, top + 3, x + 13, top - 24, x + 32, top + 3], 0x383249, 158);
      rect(x + 11, top - 33, 3, 18, 0x51465e, 145);
    }
    // Fallen watch wall and its surviving crenellations.
    poly([0, 480, 0, 389, 57, 373, 143, 387, 201, 365, 280, 380, 339, 357, 428, 383,
      500, 369, 580, 387, 665, 359, 747, 381, 825, 353, 960, 375, 960, 480], 0x2a2437, 214);
    for (let x = 10; x < 960; x += 49) {
      const y = 377 + H(x, 0, 11) % 12;
      rect(x, y - 12, 15, 13, 0x373044, 190);
      rect(x - 2, y - 13, 19, 2, 0x6b5c73, 150);
      for (let yy = y + 10; yy < 470; yy += 16) rect(x - 4, yy, 34, 1, 0x51465d, 115);
    }
    // The bell tower leans right; stepped edges and an open belfry give it a silhouette.
    poly([302, 455, 290, 316, 306, 316, 315, 238, 337, 216, 425, 222,
      440, 248, 426, 455], 0x181622, 230);
    poly([314, 450, 306, 311, 323, 311, 331, 236, 349, 222, 413, 228,
      429, 247, 416, 450], 0x3a3145, 244);
    for (const [x, y, w] of [[300, 310, 137], [310, 270, 121], [325, 237, 96], [311, 373, 118]]) {
      rect(x, y, w, 5, 0x100f1b, 220); rect(x + 2, y - 2, w - 4, 2, 0x8c7890, 205);
      for (let xx = x + 10; xx < x + w - 5; xx += 19) rect(xx, y + 6, 1, 8, 0x211b2e, 150);
    }
    poly([321, 237, 332, 203, 343, 208, 356, 179, 372, 200, 384, 173,
      402, 204, 421, 216, 420, 237], 0x252031, 235);
    line(357, 179, 357, 165, 0x8c7890, 190, 3);
    line(385, 174, 385, 158, 0x8c7890, 190, 3);
    // Three open bell bays, with a visible hanging bell in the centre.
    for (const [x, w] of [[327, 25], [358, 34], [399, 22]]) {
      poly([x, 306, x, 260, x + w / 2, 249, x + w, 260, x + w, 306], 0x100f1a, 245);
      line(x, 263, x + w / 2, 250, 0x96839b, 210, 2);
      line(x + w / 2, 250, x + w, 263, 0x96839b, 210, 2);
      rect(x + 2, 303, w - 4, 2, 0x76677d, 175);
    }
    rect(374, 253, 2, 19, 0xa28da3, 190);
    poly([365, 284, 367, 273, 382, 273, 385, 284, 380, 289, 369, 289], 0x77637e, 230);
    rect(370, 289, 11, 2, 0xb5a0af, 160);
    for (const [x, y] of [[337, 326], [376, 334], [339, 392], [388, 389]]) {
      poly([x, y + 24, x, y + 8, x + 9, y, x + 18, y + 8, x + 18, y + 24], 0x17131f, 220);
      line(x, y + 8, x + 9, y, 0x72627b, 190, 2);
      line(x + 9, y, x + 18, y + 8, 0x72627b, 190, 2);
      rect(x + 8, y + 5, 2, 18, 0x5e4e6b, 120);
    }
    // Broken suspended bridge and chains, behind the playable ledges.
    line(438, 320, 572, 353, 0x1a1624, 220, 7);
    line(438, 315, 565, 347, 0x786781, 180, 2);
    for (let x = 449; x < 568; x += 16) {
      const y = 316 + (x - 438) * .25;
      line(x, y, x, y - 35, 0x8b7891, 130);
      rect(x - 3, y - 35, 7, 2, 0x62516d, 160);
    }
    for (let y = 236; y < 394; y += 8) {
      pixel(424 + Math.round((y - 236) * .09), y, 0x89768f, 155);
      pixel(429 + Math.round((y - 236) * .09), y + 3, 0x403448, 170);
    }
    return { width: p.width, height: p.height, color: p.pixels, alpha: p.alpha };
  }
  function thornArchitecture() {
    const p = painter(960, 480), { rect, line, poly, pixel } = p;
    poly([0, 480, 0, 361, 89, 335, 171, 355, 266, 324, 350, 357, 459, 319,
      553, 346, 671, 312, 762, 340, 851, 311, 960, 336, 960, 480], 0x242033, 147);
    // Distant bare forest: varied height and spacing instead of a repeating wall.
    for (let x = -15; x < 980; x += 22 + H(x, 0, 19) % 24) {
      const base = 438, top = 276 + H(x, 5, 20) % 91, bend = (H(x, 7, 21) % 15) - 7;
      line(x, base, x + bend, top, 0x282337, 125, 3);
      line(x + bend / 2, top + 55, x - 19, top + 19, 0x3b324b, 105, 2);
      line(x + bend / 2, top + 62, x + 20, top + 14, 0x3b324b, 105, 2);
    }
    // Stone cemetery wall, iron fence, and small uneven graves.
    rect(0, 419, 960, 61, 0x262131, 205);
    rect(0, 414, 960, 5, 0x574a60, 174);
    for (let x = 0; x < 960; x += 33) {
      rect(x, 421, 30, 1, 0x65566c, 110);
      rect(x + 14, 430, 1, 14, 0x100e19, 110);
    }
    for (let x = 20; x < 960; x += 47 + H(x, 3, 24) % 17) {
      const top = 379 + H(x, 8, 25) % 24, w = 10 + H(x, 9, 26) % 7;
      poly([x, 418, x, top + 5, x + w / 2, top, x + w, top + 5, x + w, 418], 0x4c4057, 196);
      rect(x + 2, top + 10, w - 4, 1, 0x83718a, 118);
      if (H(x, 12, 27) % 3 === 0) {
        rect(x + w / 2 - 1, top - 8, 3, 20, 0x61516c, 153);
        rect(x + w / 2 - 6, top - 2, 13, 3, 0x61516c, 153);
      }
    }
    for (let x = 6; x < 960; x += 14) {
      const top = 338 + H(x, 4, 28) % 8;
      rect(x, top, 2, 77, 0x5c4e67, 145);
      poly([x - 2, top + 3, x + 1, top - 7, x + 4, top + 3], 0x87748d, 155);
    }
    rect(0, 368, 960, 2, 0x605169, 160);
    rect(0, 402, 960, 2, 0x4a3d54, 160);
    // Foreground tree silhouettes frame the path, with crooked tapering limbs.
    for (const [x, top, lean, size] of [[91, 193, -28, 1], [251, 226, 20, .8], [610, 183, -22, 1.15], [871, 214, 25, .9]]) {
      const tx = x + lean;
      poly([x - 14 * size, 446, x + 13 * size, 446, x + 6, 355, tx + 4, top,
        tx - 4, top + 12, x - 6, 342], 0x191722, 229);
      line(x - 3, 345, tx - 2, top + 10, 0x6d5b72, 116, 2);
      for (const [dy, reach, up] of [[63, -76, 44], [79, 67, 52], [105, -56, 34], [133, 83, 40]]) {
        const by = top + dy;
        line(tx + (x - tx) * .35, by, tx + reach, by - up, 0x201b2a, 224, 5);
        line(tx + reach, by - up, tx + reach + (reach < 0 ? -20 : 20), by - up - 26, 0x332a3c, 190, 2);
        line(tx + reach * .7, by - up * .65, tx + reach * .9, by - up * 1.45, 0x332a3c, 150, 2);
      }
      for (let i = 0; i < 6; i++) {
        const yy = 305 + i * 16;
        line(x - 4, yy, x - 13 - i % 3 * 3, yy + 11, 0x55475e, 125);
      }
    }
    // A crooked mausoleum provides a focal point without blocking the cloud layer.
    poly([423, 420, 423, 345, 435, 327, 439, 309, 486, 288, 532, 309, 539, 330,
      551, 345, 551, 420], 0x30293c, 226);
    poly([414, 341, 486, 280, 561, 340, 551, 348, 486, 294, 425, 348], 0x574a63, 221);
    line(421, 339, 486, 286, 0x9d87a0, 166, 2);
    line(486, 286, 554, 341, 0x9d87a0, 166, 2);
    poly([460, 418, 460, 358, 486, 335, 511, 358, 511, 418], 0x14111d, 232);
    line(462, 359, 486, 337, 0x82708a, 176, 2);
    line(486, 337, 509, 359, 0x82708a, 176, 2);
    rect(485, 345, 2, 71, 0x54465f, 150);
    for (let x = 438; x < 544; x += 21) {
      rect(x, 365, 13, 2, 0x65566d, 135);
      rect(x + 3, 386, 10, 1, 0x191521, 150);
    }
    return { width: p.width, height: p.height, color: p.pixels, alpha: p.alpha };
  }
  const layouts = {
    bell: {
      ground: [{x:0,y:282,w:310},{x:435,y:286,w:220},{x:700,y:278,w:120},
        {x:920,y:280,w:310},{x:1335,y:282,w:265}],
      shelves: [{x:292,y:247,w:95},{x:385,y:207,w:100},{x:515,y:182,w:130},
        {x:640,y:205,w:120},{x:785,y:233,w:105},{x:880,y:205,w:105},
        {x:1100,y:195,w:75},{x:1190,y:245,w:100},{x:1302,y:215,w:115}],
      route: [[40,282,'walk'],[270,282,'jump',32],[335,247,'walk'],[355,247,'jump',38],
        [435,207,'walk'],[465,207,'jump',35],[550,182,'walk'],[600,182,'jump',35],
        [675,205,'walk'],[720,205,'jump',34],[815,233,'walk'],[860,233,'jump',33],
        [945,280,'walk'],[1120,280,'jump',32],[1215,245,'walk'],[1250,245,'jump',38],
        [1335,215,'walk'],[1380,215,'jump',30],[1480,282,'walk'],[1550,282,'end']],
    },
    thorn: {
      ground: [{x:0,y:282,w:400},{x:560,y:289,w:145},
        {x:875,y:281,w:365},{x:1450,y:282,w:150}],
      shelves: [{x:352,y:251,w:105},{x:455,y:215,w:100},{x:570,y:243,w:105},
        {x:690,y:205,w:130},{x:807,y:248,w:90},{x:980,y:227,w:115},
        {x:1210,y:247,w:110},{x:1325,y:210,w:110},{x:1400,y:247,w:80}],
      route: [[40,282,'walk'],[340,282,'jump',31],[400,251,'walk'],[430,251,'jump',37],
        [500,215,'walk'],[535,215,'jump',34],[610,243,'walk'],[650,243,'jump',40],
        [735,205,'walk'],[790,205,'jump',35],[855,248,'walk'],[880,248,'jump',31],
        [975,281,'walk'],[1180,281,'jump',32],[1245,247,'walk'],[1290,247,'jump',39],
        [1365,210,'walk'],[1400,210,'jump',33],[1480,282,'walk'],[1550,282,'end']],
    },
  };
  function terrain(kind, layout) {
    const p = painter(1600, 320), { rect, line, poly, pixel } = p;
    const forest = kind === 'thorn';
    function cap(x, y, w, seed) {
      rect(x, y + 2, w, 4, forest ? 0x4e4557 : 0x60536b);
      for (let xx = x; xx < x + w;) {
        const cw = Math.min(x + w - xx, 12 + H(xx, y, seed) % 12);
        const tone = forest ? [0x6b6070,0x766a7c,0x62586c] : [0x837589,0x8e8093,0x796d82];
        rect(xx + 1, y, Math.max(1,cw - 2), 3, tone[H(xx,y,seed+1)%3]);
        rect(xx + 2, y - 1, Math.max(1,cw - 5), 1, forest ? 0x9b8b9f : 0xb5a3b4, 190);
        if (H(xx,y,seed+2)%4===0) rect(xx+3,y-1,3,1,0x4e4359);
        rect(xx+cw-1,y+1,1,4,0x30283a);
        xx += cw;
      }
      rect(x,y+6,w,2,0x251e30);
    }
    for (const {x,y,w} of layout.ground) {
      rect(x,y+5,w,320-y,forest ? 0x25202e : 0x2c2435);
      if (forest) {
        // Root-laced earth and old grave stones, with an uneven lower silhouette.
        for (let xx=x+6;xx<x+w-4;xx+=18+H(xx,y,3)%15) {
          const dep=12+H(xx,y,4)%19;
          poly([xx,y+7,xx+7,y+7,xx+4,y+dep,xx+10,y+dep+6,xx+8,y+dep+8,
            xx+1,y+dep+2],0x4b3d50,202);
          line(xx+2,y+12,xx+5,y+dep,0x7a677e,120);
          if(H(xx,y,5)%3===0) line(xx+8,y+dep,xx+15,y+dep+5,0x65556a,160);
        }
        for (let xx=x+17;xx<x+w-9;xx+=33) {
          rect(xx,y+9,1,7,0x78677a,115);
          rect(xx-2,y+14,7,1,0x16121e,160);
        }
      } else {
        // Tower approach: weathered ashlar, narrow joints and a darker foundation.
        for (let yy=y+8,row=0;yy<320;yy+=9,row++)
          for(let xx=x-8+(row%2)*14;xx<x+w;xx+=28) {
            const left=Math.max(x+2,xx),right=Math.min(x+w-2,xx+26);
            if(right<=left)continue;
            rect(left,yy,right-left,7,[0x3c3247,0x473a4e,0x342c40][H(xx,yy,8)%3]);
            rect(left+2,yy,Math.max(0,right-left-5),1,0x6d5c72,135);
            rect(right,yy+1,1,6,0x1d1829);
            rect(left,yy+7,right-left,1,0x1d1829);
            if(H(xx,yy,9)%4===0)line(left+7,yy+2,left+4,yy+5,0x1b1726,170);
          }
      }
      cap(x,y,w,17);
      rect(x,y+7,2,320-y,forest?0x65566e:0x8e7892,140);
      rect(x+w-3,y+7,3,320-y,0x17131f);
      for(let xx=x+7;xx<x+w-5;xx+=11)if(H(xx,y,27)%5===0) {
        rect(xx,y-3,4,2,forest?0x4c4055:0x5b4e62);
        pixel(xx+2,y-4,forest?0x8c7a8f:0xa08ba3,155);
      }
    }
    for (const {x,y,w} of layout.shelves) {
      if (forest) {
        // Old timber walkways are held by exposed root forks.
        poly([x,y+4,x+4,y+4,x+w-4,y+4,x+w,y+7,x+w-5,y+15,x+5,y+15],0x211a29);
        rect(x+2,y+5,w-4,8,0x493949);
        for(let xx=x+3;xx<x+w-3;xx+=12+H(xx,y,7)%5) {
          const cw=Math.min(13,x+w-3-xx);
          rect(xx,y+4,cw-1,6,0x655265);
          rect(xx+2,y+4,Math.max(0,cw-5),1,0x9a8496,170);
          rect(xx+cw-1,y+4,2,7,0x241b2d);
          if(H(xx,y,8)%3===0)pixel(xx+5,y+8,0xb59bae,135);
        }
        line(x+12,y+14,x+25,y+29,0x403448,215,3);
        line(x+w-13,y+14,x+w-28,y+27,0x403448,215,3);
        line(x+25,y+29,x+35,y+35,0x665369,160,2);
        line(x+w-28,y+27,x+w-40,y+34,0x665369,160,2);
        for(const cx of [x+8,x+w-10])for(let yy=y+14;yy<y+30;yy+=5)rect(cx,yy,1,3,0x77677d,150);
      } else {
        // Broken masonry bridge with stepped stone corbels.
        poly([x,y+4,x+4,y+2,x+w-4,y+2,x+w,y+5,x+w-3,y+17,x+3,y+17],0x211a2b);
        rect(x+3,y+5,w-6,9,0x504357);
        for(let xx=x+4;xx<x+w-4;xx+=18+H(xx,y,12)%8) {
          const cw=Math.min(18,x+w-4-xx);
          rect(xx+1,y+6,cw-2,6,H(xx,y,13)%2?0x5d4e63:0x53465a);
          rect(xx+cw-2,y+6,1,7,0x2a2233);
          rect(xx+3,y+7,Math.max(0,cw-6),1,0x8c7891,155);
        }
        cap(x,y,w,33);
        rect(x+5,y+14,w-10,3,0x17131f);
        for(const bx of [x+17,x+w-24]) {
          rect(bx,y+17,8,3,0x4a3c52);rect(bx+1,y+20,6,3,0x3c3046);
          rect(bx+2,y+23,4,3,0x30263a);
        }
        for(const cx of [x+9,x+w-11])for(let yy=y+17;yy<y+29;yy+=4)rect(cx,yy,1,2,0x8c7790,145);
      }
    }
    return { width:p.width,height:p.height,pixels:p.pixels,alpha:p.alpha };
  }
  function create(kind) {
    if (!layouts[kind]) throw new Error(`Unknown map: ${kind}`);
    const layout = layouts[kind];
    const ground = layout.ground.map(x=>({...x})), shelves=layout.shelves.map(x=>({...x}));
    const route=layout.route.map(([x,y,kind,arc])=>({x,y,kind,arc}));
    const solids=[...ground,...shelves], speed=145, lengths=[];
    let duration=0;
    for(let i=0;i<route.length-1;i++) {const d=Math.max(.25,(route[i+1].x-route[i].x)/speed);lengths.push(d);duration+=d;}
    function autoPose(time) {
      let t=((time%duration)+duration)%duration;
      for(let i=0;i<lengths.length;i++) {
        if(t<=lengths[i]||i===lengths.length-1) {
          const a=route[i],b=route[i+1],u=Math.min(1,t/lengths[i]);
          return {x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u-(a.kind==='jump'?Math.sin(Math.PI*u)*a.arc:0),jumping:a.kind==='jump'};
        }
        t-=lengths[i];
      }
      return {x:40,y:282,jumping:false};
    }
    const architecture={render:kind==='bell'?bellArchitecture:thornArchitecture};
    const platforms={WIDTH:1600,HEIGHT:320,VIEW_W:480,VIEW_H:320,ground,shelves,solids,route,render:()=>terrain(kind,layout),autoPose,duration};
    return {architecture,platforms};
  }
  globalThis.AlternateScenes={create};
})();
