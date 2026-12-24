const City = (() => {
  const { YARN, clamp, chance } = Bratislava, B = Bratislava;

  const GLOW = {
    y: '255,186,84', r: '255,72,72', p: '255,140,172', w: '206,222,255', o: '255,132,44',
    g: '92,226,132', b: '96,156,255', v: '186,128,255', n: '15,21,54', s: '244,247,255',
  };
  const glows = {};

  function glow(g, x, y, radius, char, strength) {
    if (!glows[char]) {
      glows[char] = Object.assign(document.createElement('canvas'), { width: 64, height: 64 });
      const pen = glows[char].getContext('2d'), fade = pen.createRadialGradient(32, 32, 0, 32, 32, 32);
      for (const [at, alpha] of [[0, 1], [0.12, 0.62], [0.35, 0.2], [0.65, 0.05], [1, 0]]) {
        fade.addColorStop(at, `rgba(${GLOW[char]},${alpha})`);
      }
      pen.fillStyle = fade;
      pen.fillRect(0, 0, 64, 64);
    }
    g.globalAlpha = strength;
    g.drawImage(glows[char], x - radius, y - radius, radius * 2, radius * 2);
    g.globalAlpha = 1;
  }

  function bulb(g, x, y, size, char) {
    glow(g, x, y, size * 5.5, char, 0.9);
    g.fillStyle = `rgba(${GLOW[char]},1)`;
    g.beginPath();
    g.arc(x, y, size, 0, 6.29);
    g.fill();
    g.fillStyle = 'rgba(255,250,236,.92)';
    g.beginPath();
    g.arc(x - size * 0.15, y - size * 0.15, size * 0.6, 0, 6.29);
    g.fill();
  }

  const $ = id => document.getElementById(id);
  const WIDE = matchMedia('(min-width: 44rem) and (min-aspect-ratio: 5/4)');

  const LEFT = [
    { cols: 38, rows: 30, wall: 'A', roof: 'tiles', shutters: true },
    { cols: 21, rows: 32, wall: 'P', roof: 'tiles' },
    { cols: 33, rows: 31, wall: 'D', roof: 'twin' },
    { cols: 28, rows: 31, wall: 'E', roof: 'slates' },
    { cols: 41, rows: 30, wall: 'C', roof: 'tiles' },
    { cols: 26, rows: 32, wall: 'F', roof: 'slates' },
  ];
  const TOWER = 57;
  const RIGHT = [
    { cols: 27, rows: 37, wall: 'F', roof: 'tiles' },
    { cols: 30, rows: 43, wall: 'A', roof: 'tiles', shutters: true },
    { cols: 24, rows: 38, wall: 'D', roof: 'slates' },
  ];

  function plan(size, sharp) {
    const wide = WIDE.matches, dpr = Math.min(sharp, wide ? 2 : 3);
    const whole = stitch => Math.max(2, Math.round(stitch * dpr)) / dpr;
    const snow = size * (wide ? 0.13 : 0.14);
    const brick = whole(size * (wide ? 0.0066 : 0.0056)), row = brick * Wool.SQUASH;
    const top = wide ? Math.max(...LEFT.map(({ rows }) => rows)) : TOWER;
    return { wide, dpr, whole, snow, brick, row, roofs: Math.ceil(snow + top * row) };
  }

  function paint(W, H, sharp, size = H) {
    const { wide, dpr, whole, snow, brick, row, roofs } = plan(size, sharp);
    const canvas = $('city'), g = canvas.getContext('2d');
    const tall = Math.ceil(size * (wide ? 0.96 : 0.56));
    canvas.width = Math.ceil(W * dpr);
    canvas.height = Math.ceil(tall * dpr);
    Object.assign(canvas.style, { width: W + 'px', height: tall + 'px' });
    g.scale(dpr, dpr);

    const street = tall - snow, middle = W * (wide ? 0.785 : 0.665);
    const treeTall = wide ? Math.min(size * 0.74, size - snow - 80) : size * 0.35;
    const needle = Math.max(wide ? 3.6 : 3, treeTall / 74);

    const knit = (drawing, stitch, x, y, light) => {
      const knitted = Wool.patch(drawing, YARN, Math.max(2, Math.round(stitch * dpr)), light);
      const { cw, ch, above, foot } = knitted;
      const left = Math.round(x * dpr - knitted.width / 2), top = Math.round(y * dpr - foot);
      return {
        knitted, x, y, stitch: cw / dpr, wide: knitted.width / dpr, top: (top + above) / dpr,
        place: [knitted, left / dpr, top / dpr, knitted.width / dpr, knitted.height / dpr],
        box: [left / dpr, (top + above) / dpr, knitted.width / dpr, (foot - above) / dpr],
        at: (r, c) => [(left + (c + 0.5) * cw) / dpr, (top + above + (r + 0.5) * ch) / dpr],
        has: (px, py) => (drawing[Math.floor((py * dpr - top - above) / ch)]?.[Math.floor((px * dpr - left) / cw)] ?? '.') !== '.',
      };
    };
    const stand = (...what) => {
      const made = knit(...what);
      g.drawImage(...made.place);
      return made;
    };
    const things = [];
    const add = (name, made, more) => { things.unshift({ name, ...made, ...more }); };
    const act = (name, drawing, stitch, x, y, light) => {
      add(name, knit(drawing, stitch, x, y, light), { wear: other => knit(other, stitch, x, y, light) });
    };
    const shine = (x, y, radius, char, strength) => {
      g.globalCompositeOperation = 'lighter';
      glow(g, x, y, radius, char, strength);
      g.globalCompositeOperation = 'source-over';
    };

    const pane = (built, grid, light, { r, c, tall: up, wide: across, off }) => {
      const { cw, ch } = built.knitted, spare = Math.ceil(ch * 0.5);
      const [x, y] = built.at(r - 0.5, c - 0.5), left = Math.round(x * dpr), top = Math.round(y * dpr);
      const [w, h] = [across * cw, up * ch], [mx, my] = [x + w / dpr / 2, y + h / dpr / 2];
      let before, changed = false;
      return {
        x: mx, y: my, w: w / dpr, h: h / dpr,
        far: (px, py) => Math.hypot(Math.max(0, Math.abs(px - mx) - w / dpr / 2), Math.max(0, Math.abs(py - my) - h / dpr / 2)),
        flip() {
          const box = [left, top - spare, w, h + spare * 2];
          if (!before) {
            before = Object.assign(document.createElement('canvas'), { width: box[2], height: box[3] });
            before.getContext('2d').drawImage(canvas, ...box, 0, 0, box[2], box[3]);
          }
          changed = !changed;
          g.save();
          g.setTransform(1, 0, 0, 1, 0, 0);
          if (changed) {
            const swapped = grid.slice(r - 1, r + up + 1).map(line => line.slice(c, c + across)
              .map(char => (off ? (char === 'v' ? 'y' : char) : 'yo'.includes(char) ? 'v' : char)));
            const patch = Wool.patch(swapped, YARN, cw, (i, j, char) => light(i + r - 1, j + c, char));
            g.beginPath();
            g.rect(...box);
            g.clip();
            g.globalCompositeOperation = off ? 'lighten' : 'darken';
            g.drawImage(patch, left, top - ch - patch.above);
          } else g.drawImage(before, box[0], box[1]);
          g.restore();
          return changed === !!off;
        },
      };
    };

    const raise = ({ grid, windows }, x, low = 0.2, high = 0.6) => {
      const rows = grid.length;
      const light = (r, c, char) => ('yo'.includes(char) ? 0.9 : low + (high - low) * r / rows);
      const built = stand(grid, brick, x, street, light);
      for (const { r, c, tall: up, wide: across, dim, off } of windows) {
        if (off) continue;
        const [wx, wy] = built.at(r + up / 2 - 0.5, c + across / 2 - 0.5);
        shine(wx, wy, (up + across) * brick * 0.8, 'o', dim ? 0.12 : 0.22);
      }
      built.panes = windows.map(window => pane(built, grid, light, window));
      return built;
    };

    const hall = W * (wide ? 0.55 : 0.195), side = brick * 7.5;
    const far = whole(brick * (wide ? 0.86 : 0.74)), hill = W * (wide ? 0.644 : 0.42);
    const castle = stand(B.castle(), far, hill, street - row * (wide ? 26 : 24), (r, c, char) => (char === 'y' ? 0.95 : r < 20 ? 0.6 : 0.24));
    shine(...castle.at(14, 34), far * 36, 'y', 0.16);
    add('castle', castle);

    const terrace = (houses, from, way, end) => {
      for (let x = from, i = 0; way > 0 ? x < end : x > end; i++) {
        const { cols, rows, ...look } = houses[i % houses.length], across = cols * brick;
        add('house', raise(B.house(cols, rows, { ...look, seed: i * 7 + (way > 0 ? 40 : 3) }), x + way * across / 2));
        x += way * across;
      }
    };
    const offices = B.hall(), wing = offices.grid[0].length * brick;
    terrace(LEFT, hall - side, -1, 0);
    terrace(RIGHT, hall + side + wing, 1, W);
    add('house', raise(offices, hall + side + wing / 2, 0.24, 0.66));
    const tower = B.tower(wide ? 72 : TOWER), clocks = [[raise(tower, hall, 0.42, 0.72), tower.clock]];
    const gate = B.gate(wide ? 70 : 56);
    clocks.push([raise(gate, W * (wide ? 0.943 : 0.925), 0.4, 0.74), gate.clock]);
    const faces = clocks.map(([built, { r, c, size }], i) => {
      const [x, y] = built.at(r - 0.5, c), face = [x, y, size * brick];
      shine(x, y, size * brick * 2.6, 'y', 0.4);
      add('clock', built, { face, high: i });
      return () => paintClock(g, ...face);
    });
    setClock = () => faces.forEach(face => face());
    setClock();

    const ground = new Path2D();
    ground.moveTo(0, street + 1);
    ground.bezierCurveTo(W * 0.3, street - snow * 0.07, W * 0.6, street + snow * 0.09, W, street - snow * 0.02);
    ground.lineTo(W, tall);
    ground.lineTo(0, tall);
    const cold = g.createLinearGradient(0, street, 0, tall);
    cold.addColorStop(0, '#93a5d8');
    cold.addColorStop(0.45, '#c3d0ee');
    cold.addColorStop(1, '#e8eefb');
    g.fillStyle = cold;
    g.fill(ground);
    add('snow', { box: [0, street, W, snow], has: (x, y) => y > street + snow * 0.05 });

    const foot = street + snow * (wide ? 0.36 : 0.3);
    const pool = (x, y, across, deep, colour) => {
      g.save();
      g.clip(ground);
      g.translate(x, y);
      g.scale(1, deep / across);
      const fade = g.createRadialGradient(0, 0, 0, 0, 0, across);
      fade.addColorStop(0, `rgba(${colour})`);
      fade.addColorStop(1, `rgba(${colour.replace(/[\d.]+$/, '0')})`);
      g.fillStyle = fade;
      g.fillRect(-across, -across, across * 2, across * 2);
      g.restore();
    };
    const shadow = (x, y, across) => pool(x, y, across, snow * 0.08, '22,28,74,.5');
    pool(middle, foot, treeTall * 0.72, snow * 0.8, '255,206,128,.8');

    shine(middle, foot - treeTall * 0.45, treeTall * 0.95, 'y', 0.34);

    const bulbs = [], strings = [];
    const hang = ([x0, y0], [x1, y1], sag, step, chars = 'yyyryyp') => {
      const points = Array.from({ length: 41 }, (_, i) => {
        const t = i / 40;
        return [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + sag * 4 * t * (1 - t)];
      });
      strings.push(points);
      let walked = step;
      for (let i = 1; i < points.length; i++) {
        walked -= Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
        if (walked > 0) continue;
        walked += step;
        bulbs.push({
          x: points[i][0], y: points[i][1] + 2, own: chars[bulbs.length % chars.length],
          size: needle * 0.5, core: needle * (wide ? 0.36 : 0.42),
        });
      }
    };
    const step = Math.max(15, needle * 3), peak = [middle, foot - treeTall * 0.965];
    hang(peak, clocks[0][0].at(wide ? 13 : 1, wide ? 17 : 9), size * (wide ? 0.07 : 0.012), step);
    hang(peak, clocks[1][0].at(wide ? 22 : 9, wide ? 2 : 8), size * (wide ? 0.07 : 0.03), step);

    const us = wide ? W * 0.63 : Math.max(W * 0.55, 176), here = street + snow * (wide ? 0.66 : 0.56);
    const small = whole(brick * (wide ? 0.95 : 0.84));
    const stall = (name, drawing, x, y, stitch) => {
      const across = drawing[0].length * stitch;
      pool(x, y, across * 0.85, snow * 0.3, '255,196,110,.7');
      const hut = stand(drawing, stitch, x, y, (r, c, char) => (char === 'y' ? 0.92 : 0.4 + r / drawing.length * 0.25));
      shine(...hut.at(drawing.length * 0.6, drawing[0].length / 2), across * 0.6, 'o', 0.3);
      add(name, hut);
    };
    const lamp = (x, y, stitch) => {
      pool(x, y, stitch * 26, snow * 0.3, '255,206,128,.6');
      const post = stand(B.LAMP, stitch, x, y, (r, c, char) => (char === 'y' ? 0.95 : 0.35));
      shine(...post.at(4, 3), stitch * 18, 'y', 0.6);
      add('lamp', post);
      return post.at(7.5, 3);
    };
    if (wide) {
      const from = W * 0.09 + size * 0.17, room = hall - side - from, roomy = room > small * 84;
      const spot = part => from + room * part, stitch = small * 0.8;
      stall('hut', B.HUT, W * 0.04, street + snow * 0.1, stitch);
      stall('hut', B.HUT, W * 0.99, street + snow * 0.18, small);
      stall('punch', B.punch(), spot(roomy ? 0.13 : 0.22), street + snow * 0.12, stitch);
      if (roomy) stall('lokse', B.lokse(), spot(0.8), street + snow * 0.12, stitch);
      const posts = (roomy ? [-0.04, 0.3, 0.63, 0.955] : [-0.04, 0.5, 0.94]).map(part => lamp(spot(part), street + snow * 0.2, small * 0.9));
      posts.unshift([-W * 0.02, posts[0][1]]);
      for (let i = 1; i < posts.length; i++) hang(posts[i - 1], posts[i], size * 0.014, step * 0.8, 'yyw');
      const x = spot(roomy ? 0.465 : 0.73), y = street + snow * 0.34;
      shadow(x, y + 1, small * 15);
      act('knight', B.FOUNTAIN, small * 0.9, x, y, (r, c, char) => (char === 'w' || char === 'P' ? 0.85 : r < 17 ? 0.3 : 0.5));
    } else {
      stall('punch', B.punch(), us - small * 23.3, street + snow * 0.09, small);
      stall('hut', B.HUT, W * 0.03, street + snow * 0.1, small);
      stall('hut', B.HUT, W * 1.0, street + snow * 0.16, small);
    }

    const { grid, lights } = B.tree(Math.round((treeTall / Wool.SQUASH / needle) - 9));
    pool(middle, foot + 2, needle * grid[0].length * 0.52, snow * 0.13, '22,28,74,.55');
    const tree = knit(grid, needle, middle, foot, (r, c) => 0.52 + 0.3 * Math.cos((c / grid[0].length - 0.4) * 3.4));
    for (const { r, c, char } of lights) {
      const [x, y] = tree.at(r, c);
      bulbs.push({ x, y, own: char, size: tree.stitch * 0.62, core: tree.stitch * 0.5, tree: true });
    }
    const above = tree.top + needle * 2.2;
    const heart = knit(B.HEART, needle * (wide ? 1.15 : 1.05), middle, above, () => 0.95);
    const [hx, hy] = heart.at(3.4, 5);
    bulbs.push({ x: hx, y: hy, own: 'y', size: needle * 2.4 });
    const fence = knit(B.fence(Math.round(grid[0].length * 0.3) * 3 + 1), needle * 0.8, middle, foot + snow * 0.05, () => 0.6);
    add('tree', tree, { has: (x, y) => tree.has(x, y) || fence.has(x, y) });
    add('heart', heart);

    const under = foot + snow * 0.1;
    pool(middle + needle * 10, under + 1, needle * 14, snow * 0.06, '22,28,74,.5');
    act('gifts', B.GIFTS, needle * 0.95, middle + needle * (wide ? 13 : 12), under, () => 0.62);

    const fine = whole(brick * (wide ? 0.82 : 0.76));
    shadow(us - fine * 9, here + 1, fine * 10);
    shadow(us + fine * 9, here + 1, fine * 11);
    act('couple', B.COUPLE, fine, us, here, () => 0.78);
    const hole = W * (wide ? 0.475 : 0.86), low = street + snow * (wide ? 0.84 : 0.86);
    if (wide) act('sign', B.WARNING, fine * 0.9, hole + fine * 17, low - snow * 0.1, () => 0.6);
    act('cumil', B.CUMIL, fine * 0.95, hole, low, () => 0.62);

    wire({ W, tall, dpr, strings, bulbs, tree, heart, fence, needle, middle, above, hx, hy });
    trainSanta(W, H, size, roofs, dpr, wide);
    return { W, H, tall, dpr, wide, street, snow, unit: brick, things };
  }

  let setClock = () => {};

  function paintClock(g, x, y, size, spin = 0) {
    g.fillStyle = '#5a5170';
    g.beginPath();
    g.arc(x, y, size * 1.12, 0, 6.29);
    g.fill();
    g.fillStyle = '#fff0cf';
    g.beginPath();
    g.arc(x, y, size, 0, 6.29);
    g.fill();
    g.strokeStyle = '#3a2f55';
    g.lineCap = 'round';
    const now = new Date(), minutes = now.getMinutes() / 60, hours = (now.getHours() + minutes) / 12;
    for (const [turn, reach, thick] of [[hours + spin, 0.5, 0.17], [minutes + spin * 3, 0.78, 0.12]]) {
      g.lineWidth = size * thick;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.sin(turn * 6.283) * size * reach, y - Math.cos(turn * 6.283) * size * reach);
      g.stroke();
    }
  }

  const TINTS = [null, 'ryogbvp', 'wbwwbw', 'rwprwr', 'yoyyo'];
  const lights = { beat: 1 };
  let tint = 0;

  function wire({ W, tall, dpr, ...parts }) {
    const sheets = [$('bulbs'), ...document.querySelectorAll('.lights')].map((sheet, i) => {
      const sharp = i ? Math.min(dpr, 1.5) : dpr;
      sheet.width = Math.ceil(W * sharp);
      sheet.height = Math.ceil(tall * sharp);
      Object.assign(sheet.style, { width: W + 'px', height: tall + 'px' });
      const g = sheet.getContext('2d');
      g.scale(sharp, sharp);
      return g;
    });
    parts.bulbs.forEach((lamp, n) => Object.assign(lamp, { char: shade(lamp, n), flare: 0, sheet: Math.floor(chance(n, 77) * 3) }));
    Object.assign(lights, parts, { W, tall, sheets, beat: 1 });
    relight();
  }

  const shade = ({ core, own }, n) => (core && TINTS[tint] ? TINTS[tint][n % TINTS[tint].length] : own);

  function relight(turn) {
    const { W, tall, sheets, strings, bulbs, tree, heart, fence, needle, middle, above, hx, hy, beat } = lights;
    const [g, ...twinkles] = sheets;
    const burn = ({ x, y, char, core, flare }) => {
      if (flare) glow(g, x, y, core * (6 + flare * 14), char, flare);
      bulb(g, x, y, core * (1 + flare * 0.7), char);
    };
    g.clearRect(0, 0, W, tall);
    for (const points of strings) Wool.strand(g, points, Math.max(1.3, needle * 0.21), YARN.k, 0, 0);
    for (const lamp of bulbs) if (lamp.core && !lamp.tree) burn(lamp);
    g.drawImage(...tree.place);
    for (const lamp of bulbs) if (lamp.tree) burn(lamp);

    g.globalCompositeOperation = 'lighter';
    glow(g, middle, above - needle * 4, needle * 19 * (beat * 2 - 1), 'y', 0.75);
    g.globalCompositeOperation = 'source-over';
    const [topper, x, y, w, h] = heart.place;
    g.drawImage(topper, hx + (x - hx) * beat, hy + (y - hy) * beat, w * beat, h * beat);
    g.globalCompositeOperation = 'lighter';
    glow(g, hx, hy, needle * 9 * beat, 'o', 0.35);
    g.globalCompositeOperation = 'source-over';
    g.drawImage(...fence.place);

    twinkles.forEach((pen, i) => {
      if (turn !== undefined && turn !== i) return;
      pen.clearRect(0, 0, W, tall);
      for (const { x, y, char, size, core, sheet } of bulbs) {
        if (sheet !== i) continue;
        glow(pen, x, y, size * 7, char, core ? 0.95 : 0.5);
        if (core) glow(pen, x, y, size * 2, 'w', 0.9);
      }
    });
  }

  function ripple(x, y) {
    tint = (tint + 1) % TINTS.length;
    const { bulbs, tree } = lights, speed = tree.wide * 1.25, tail = speed * 0.42;
    const far = bulbs.map(lamp => Math.hypot(lamp.x - x, lamp.y - y));
    const next = bulbs.map(shade), whole = (Math.max(...far) + tail) / speed;
    let turn = 0;
    return {
      seconds: whole,
      spread(seconds) {
        bulbs.forEach((lamp, n) => {
          const passed = seconds * speed - far[n];
          if (passed < 0) return;
          lamp.char = next[n];
          lamp.flare = lamp.core ? clamp(1 - passed / tail, 0, 1) : 0;
        });
        relight(seconds < whole ? turn++ % 3 : undefined);
      },
    };
  }

  function beat(size) {
    lights.beat = size;
    relight(-1);
  }

  const REST = 24;
  const flight = { team: null, clock: 0, way: 1, sparks: [], spots: null, cheer: 0 };

  function trainSanta(W, H, size, roofs, dpr, wide) {
    const cw = Math.max(2, Math.round(size * (wide ? 0.0046 : 0.0034) * dpr)), stitch = cw / dpr;
    const knit = drawing => {
      const canvas = Wool.patch(drawing, YARN, cw, () => 0.62);
      return { canvas, wide: canvas.width / dpr, high: canvas.height / dpr };
    };
    const height = wide
      ? u => H * (0.655 - 0.525 * Math.pow(clamp((u - 0.2) / 0.8, 0, 1.2), 1.6))
      : u => H - roofs + stitch * (15 - 7 * u);

    const room = stitch * 30, top = Math.floor(Math.max(0, height(1) - room));
    const canvas = $('santa'), g = canvas.getContext('2d'), tall = Math.ceil(height(0) + room) - top;
    canvas.width = Math.ceil(W * dpr);
    canvas.height = Math.ceil(tall * dpr);
    Object.assign(canvas.style, { width: W + 'px', height: tall + 'px', bottom: H - top - tall + 'px' });

    const length = stitch * 126, still = wide ? (W * 0.655 + stitch * 108) / (W + length) : 0.53;
    flight.team = {
      g, W, tall, dpr, stitch, length, top, sleigh: knit(B.SLEIGH), deer: B.FLYING.map(knit),
      still, height: u => height(u) - top, seconds: (W + length) / (size * (wide ? 0.23 : 0.15)),
    };
  }

  function whistle(still) {
    setClock();
    Object.assign(flight, { clock: -0.4, way: 1, sparks: [] });
    $('santa').hidden = true;
    if (still) fly(0.4 + flight.team.seconds * flight.team.still);
  }

  function fly(dt) {
    const { team, sparks } = flight;
    if (!team) return;
    flight.clock += dt;
    if (flight.clock < 0) return;
    const { g, W, tall, dpr, stitch, sleigh, deer, length, seconds, height } = team;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, tall);
    g.canvas.hidden = flight.clock > seconds + 1.5;
    if (g.canvas.hidden) {
      flight.clock = -REST;
      flight.way *= -1;
      setClock();
      return;
    }

    const { way, clock } = flight, lead = clock / seconds * (W + length);
    const place = (behind, bob) => {
      const along = lead - behind, x = way > 0 ? along : W - along;
      const y = height(x / W) + bob, next = height((x + way) / W) + bob;
      const tilt = Math.atan2(next - y, 1) * 0.8, cos = Math.cos(tilt), sin = Math.sin(tilt);
      return { x, y, tilt, at: (c, r) => {
        const dx = c * stitch, dy = r * stitch * Wool.SQUASH;
        return [x + way * (dx * cos - dy * sin), y + dx * sin + dy * cos];
      } };
    };
    const draw = ({ canvas, wide, high }, { x, y, tilt }) => {
      g.save();
      g.translate(x, y);
      g.scale(way, 1);
      g.rotate(tilt);
      g.drawImage(canvas, -wide / 2, -high / 2, wide, high);
      g.restore();
    };

    const gallop = clock * 7.5;
    flight.cheer = Math.max(0, flight.cheer - dt / 1.3);
    const leap = i => Math.abs(Math.sin(clamp(1.35 - flight.cheer * 1.35 - i * 0.1, 0, 1) * 6.283)) * stitch * (flight.cheer ? -7 : 0);
    const pull = [0, 1, 2].map(i => place(stitch * (14 + i * 25), Math.sin(gallop + i * 1.9) * stitch * 1.6 + leap(i)));
    const seat = place(stitch * 108, Math.sin(gallop * 0.5) * stitch * 0.7 + leap(3) * 0.6);
    flight.spots = [[seat.x, seat.y, stitch * 19], ...pull.map(({ x, y }) => [x, y, stitch * 13])];

    if (clock < seconds) {
      const [x, y] = seat.at(-15, 12);
      sparks.push({ x: x + Math.random() * 6 * way, y: y - Math.random() * 6, dx: way * 14 * Math.random(), dy: 8 + Math.random() * 16, age: 0 });
    }
    for (const spark of sparks) {
      spark.age += dt / 1.8;
      spark.x += spark.dx * dt;
      spark.y += spark.dy * dt;
      if (spark.age < 1) glow(g, spark.x, spark.y, stitch * (2.6 - spark.age * 1.4), 'y', (1 - spark.age) * (0.55 + 0.45 * Math.sin(spark.age * 40 + spark.dx)));
    }
    flight.sparks = sparks.filter(spark => spark.age < 1);

    const reins = [seat.at(9.5, -0.5), ...pull.slice().reverse().map(deer => deer.at(4, -0.5))];
    g.beginPath();
    g.moveTo(...reins[0]);
    for (let i = 1; i < reins.length; i++) {
      const [ax, ay] = reins[i - 1], [bx, by] = reins[i];
      g.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 + stitch * 2.4, bx, by);
    }
    g.lineCap = 'round';
    g.strokeStyle = '#8a5a1c';
    g.lineWidth = stitch * 0.85;
    g.stroke();
    g.strokeStyle = '#ffd36e';
    g.lineWidth = stitch * 0.5;
    g.stroke();

    draw(sleigh, seat);
    pull.slice().reverse().forEach((spot, i) => draw(deer[Math.floor(gallop / 3.14 + i * 0.6) % 2], spot));
    const [nx, ny] = pull[0].at(11, -2.6);
    glow(g, nx, ny, stitch * 9, 'r', 0.9);
    glow(g, nx, ny, stitch * 2.4, 'r', 1);
  }

  function santaAt(x, y) {
    const { team, spots, way } = flight;
    if (!spots || team.g.canvas.hidden) return null;
    const near = spots.find(([sx, sy, reach]) => Math.hypot(x - sx, (y - team.top - sy) * 1.5) < reach);
    return near && { x: spots[0][0], y: spots[0][1] + team.top, way, stitch: team.stitch };
  }

  function cheer() { flight.cheer = 1; }

  return {
    GLOW, paint, roofs: (size, sharp) => plan(size, sharp).roofs, glow, bulb, paintClock,
    ripple, beat, whistle, fly, santaAt, cheer,
  };
})();
