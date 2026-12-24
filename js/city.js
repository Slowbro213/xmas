const City = (() => {
  const { YARN, clamp, chance } = Bratislava, B = Bratislava;

  const GLOW = { y: '255,186,84', r: '255,72,72', p: '255,140,172', w: '206,222,255', o: '255,132,44' };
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

    const stand = (drawing, stitch, x, y, light) => {
      const knitted = Wool.patch(drawing, YARN, Math.max(2, Math.round(stitch * dpr)), light);
      const left = Math.round(x * dpr - knitted.width / 2), top = Math.round(y * dpr - knitted.foot);
      const place = [knitted, left / dpr, top / dpr, knitted.width / dpr, knitted.height / dpr];
      g.drawImage(...place);
      return {
        place,
        stitch: knitted.cw / dpr, wide: knitted.width / dpr, top: (top + knitted.above) / dpr,
        at: (r, c) => [(left + (c + 0.5) * knitted.cw) / dpr, (top + knitted.above + (r + 0.5) * knitted.ch) / dpr],
      };
    };
    const shine = (x, y, radius, char, strength) => {
      g.globalCompositeOperation = 'lighter';
      glow(g, x, y, radius, char, strength);
      g.globalCompositeOperation = 'source-over';
    };

    const raise = ({ grid, windows }, x, low = 0.2, high = 0.6) => {
      const rows = grid.length;
      const built = stand(grid, brick, x, street,
        (r, c, char) => ('yo'.includes(char) ? 0.9 : low + (high - low) * r / rows));
      for (const { r, c, tall: up, wide: across, dim } of windows) {
        const [wx, wy] = built.at(r + up / 2 - 0.5, c + across / 2 - 0.5);
        shine(wx, wy, (up + across) * brick * 0.8, 'o', dim ? 0.12 : 0.22);
      }
      return built;
    };

    const hall = W * (wide ? 0.55 : 0.195), side = brick * 7.5;
    const far = whole(brick * (wide ? 0.86 : 0.74)), hill = W * (wide ? 0.644 : 0.42);
    const castle = stand(B.castle(), far, hill, street - row * (wide ? 26 : 24), (r, c, char) => (char === 'y' ? 0.95 : r < 20 ? 0.6 : 0.24));
    shine(...castle.at(14, 34), far * 36, 'y', 0.16);

    const terrace = (houses, from, way, end) => {
      for (let x = from, i = 0; way > 0 ? x < end : x > end; i++) {
        const { cols, rows, ...look } = houses[i % houses.length], across = cols * brick;
        raise(B.house(cols, rows, { ...look, seed: i * 7 + (way > 0 ? 40 : 3) }), x + way * across / 2);
        x += way * across;
      }
    };
    const offices = B.hall(), wing = offices.grid[0].length * brick;
    terrace(LEFT, hall - side, -1, 0);
    terrace(RIGHT, hall + side + wing, 1, W);
    raise(offices, hall + side + wing / 2, 0.24, 0.66);
    const tower = B.tower(wide ? 72 : TOWER), clocks = [[raise(tower, hall, 0.42, 0.72), tower.clock]];
    const gate = B.gate(wide ? 70 : 56);
    clocks.push([raise(gate, W * (wide ? 0.943 : 0.925), 0.4, 0.74), gate.clock]);
    const faces = clocks.map(([built, { r, c, size }]) => {
      const [x, y] = built.at(r - 0.5, c);
      shine(x, y, size * brick * 2.6, 'y', 0.4);
      return () => paintClock(g, x, y, size * brick);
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

    const bulbs = [], front = [];
    const hang = ([x0, y0], [x1, y1], sag, step, chars = 'yyyryyp') => {
      const points = Array.from({ length: 41 }, (_, i) => {
        const t = i / 40;
        return [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + sag * 4 * t * (1 - t)];
      });
      Wool.strand(g, points, Math.max(1.3, needle * 0.21), YARN.k, 0, 0);
      let walked = step;
      for (let i = 1; i < points.length; i++) {
        walked -= Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
        if (walked > 0) continue;
        walked += step;
        const char = chars[bulbs.length % chars.length];
        bulbs.push([points[i][0], points[i][1] + 2, char, needle * 0.5]);
        bulb(g, points[i][0], points[i][1] + 2, needle * (wide ? 0.36 : 0.42), char);
      }
    };
    const step = Math.max(15, needle * 3), peak = [middle, foot - treeTall * 0.965];
    hang(peak, clocks[0][0].at(wide ? 13 : 1, wide ? 17 : 9), size * (wide ? 0.07 : 0.012), step);
    hang(peak, clocks[1][0].at(wide ? 22 : 9, wide ? 2 : 8), size * (wide ? 0.07 : 0.03), step);

    const us = wide ? W * 0.63 : Math.max(W * 0.55, 176), here = street + snow * (wide ? 0.66 : 0.56);
    const small = whole(brick * (wide ? 0.95 : 0.84));
    const stall = (drawing, x, y, stitch) => {
      const across = drawing[0].length * stitch;
      pool(x, y, across * 0.85, snow * 0.3, '255,196,110,.7');
      const hut = stand(drawing, stitch, x, y, (r, c, char) => (char === 'y' ? 0.92 : 0.4 + r / drawing.length * 0.25));
      shine(...hut.at(drawing.length * 0.6, drawing[0].length / 2), across * 0.6, 'o', 0.3);
      return hut;
    };
    const lamp = (x, y, stitch) => {
      pool(x, y, stitch * 26, snow * 0.3, '255,206,128,.6');
      const post = stand(B.LAMP, stitch, x, y, (r, c, char) => (char === 'y' ? 0.95 : 0.35));
      shine(...post.at(4, 3), stitch * 18, 'y', 0.6);
      return post.at(7.5, 3);
    };
    if (wide) {
      const from = W * 0.09 + size * 0.17, room = hall - side - from, roomy = room > small * 84;
      const spot = part => from + room * part, stitch = small * 0.8;
      stall(B.HUT, W * 0.04, street + snow * 0.1, stitch);
      stall(B.HUT, W * 0.99, street + snow * 0.18, small);
      stall(B.punch(), spot(roomy ? 0.13 : 0.22), street + snow * 0.12, stitch);
      if (roomy) stall(B.lokse(), spot(0.8), street + snow * 0.12, stitch);
      const posts = (roomy ? [-0.04, 0.3, 0.63, 0.955] : [-0.04, 0.5, 0.94]).map(part => lamp(spot(part), street + snow * 0.2, small * 0.9));
      posts.unshift([-W * 0.02, posts[0][1]]);
      for (let i = 1; i < posts.length; i++) hang(posts[i - 1], posts[i], size * 0.014, step * 0.8, 'yyw');
      const x = spot(roomy ? 0.465 : 0.73), y = street + snow * 0.34;
      shadow(x, y + 1, small * 15);
      const knight = stand(B.FOUNTAIN, small * 0.9, x, y, (r, c, char) => (char === 'w' || char === 'P' ? 0.85 : r < 17 ? 0.3 : 0.5));
      shine(...knight.at(26, 12), small * 16, 'y', 0.2);
      front.push(knight);
    } else {
      stall(B.punch(), us - small * 23.3, street + snow * 0.09, small);
      stall(B.HUT, W * 0.03, street + snow * 0.1, small);
      stall(B.HUT, W * 1.0, street + snow * 0.16, small);
    }

    const { grid, lights } = B.tree(Math.round((treeTall / Wool.SQUASH / needle) - 9));
    pool(middle, foot + 2, needle * grid[0].length * 0.52, snow * 0.13, '22,28,74,.55');
    const tree = stand(grid, needle, middle, foot, (r, c) => 0.52 + 0.3 * Math.cos((c / grid[0].length - 0.4) * 3.4));
    for (const { r, c, char } of lights) {
      const [x, y] = tree.at(r, c);
      bulbs.push([x, y, char, tree.stitch * 0.62]);
      bulb(g, x, y, tree.stitch * 0.5, char);
    }
    const above = tree.top + needle * 2.2;
    shine(middle, above - needle * 4, needle * 19, 'y', 0.75);
    const heart = stand(B.HEART, needle * (wide ? 1.15 : 1.05), middle, above, () => 0.95);
    const [hx, hy] = heart.at(3.4, 5);
    shine(hx, hy, needle * 9, 'o', 0.35);
    bulbs.push([hx, hy, 'y', needle * 2.4, true]);

    const under = foot + snow * 0.1;
    stand(B.fence(Math.round(grid[0].length * 0.3) * 3 + 1), needle * 0.8, middle, foot + snow * 0.05, () => 0.6);
    pool(middle + needle * 10, under + 1, needle * 14, snow * 0.06, '22,28,74,.5');
    front.push(stand(B.GIFTS, needle * 0.95, middle + needle * (wide ? 13 : 12), under, () => 0.62));

    const fine = whole(brick * (wide ? 0.82 : 0.76));
    shadow(us - fine * 9, here + 1, fine * 10);
    shadow(us + fine * 9, here + 1, fine * 11);
    front.push(stand(B.COUPLE, fine, us, here, () => 0.78));
    const hole = W * (wide ? 0.475 : 0.86), low = street + snow * (wide ? 0.84 : 0.86);
    if (wide) stand(B.WARNING, fine * 0.9, hole + fine * 17, low - snow * 0.1, () => 0.6);
    front.push(stand(B.CUMIL, fine * 0.95, hole, low, () => 0.62));

    hangLights(bulbs, front.map(({ place }) => place), W, tall, dpr);
    trainSanta(W, H, size, roofs, dpr, wide);
  }

  let setClock = () => {};

  function paintClock(g, x, y, size) {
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
    for (const [turn, reach, thick] of [[hours, 0.5, 0.17], [minutes, 0.78, 0.12]]) {
      g.lineWidth = size * thick;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.sin(turn * 6.283) * size * reach, y - Math.cos(turn * 6.283) * size * reach);
      g.stroke();
    }
  }

  function hangLights(bulbs, front, W, tall, dpr) {
    const sharp = Math.min(dpr, 1.5);
    document.querySelectorAll('.lights').forEach((sheet, i) => {
      sheet.width = Math.ceil(W * sharp);
      sheet.height = Math.ceil(tall * sharp);
      Object.assign(sheet.style, { width: W + 'px', height: tall + 'px' });
      const g = sheet.getContext('2d');
      g.scale(sharp, sharp);
      bulbs.forEach(([x, y, char, size, soft], n) => {
        if (Math.floor(chance(n, 77) * 3) !== i) return;
        glow(g, x, y, size * 7, char, soft ? 0.5 : 0.95);
        if (!soft) glow(g, x, y, size * 2, 'w', 0.9);
      });
      g.globalCompositeOperation = 'destination-out';
      for (const place of front) g.drawImage(...place);
    });
  }

  const REST = 24;
  const flight = { team: null, clock: 0, way: 1, sparks: [] };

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
      g, W, tall, dpr, stitch, length, sleigh: knit(B.SLEIGH), deer: B.FLYING.map(knit),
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
    const pull = [0, 1, 2].map(i => place(stitch * (14 + i * 25), Math.sin(gallop + i * 1.9) * stitch * 1.6));
    const seat = place(stitch * 108, Math.sin(gallop * 0.5) * stitch * 0.7);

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

  return { paint, roofs: (size, sharp) => plan(size, sharp).roofs, bulb, whistle, fly };
})();
