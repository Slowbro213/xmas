(() => {
  const root = document.documentElement;
  const $ = id => document.getElementById(id);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const wool = $('wool'), knit = wool.getContext('2d');
  const shade = $('shade'), shader = shade.getContext('2d');
  const air = $('thread'), pen = air.getContext('2d');
  const tag = $('tag'), ballButton = $('ball'), ballYarn = $('ball-yarn'), ballCanvas = $('ball-canvas');

  const clamp = (v, low, high) => Math.max(low, Math.min(high, v));
  const smooth = t => t * t * (3 - 2 * t);

  let mode = 'knitting';
  let time = 0;

  let words, music;

  function readWords() {
    const get = read => { try { return read(); } catch { return undefined; } };
    music = get(() => MUSIC) !== false;
    words = get(() => TEXT) || {
      sweater: 'Merry Christmas', tag: "Don't pull this", tagBack: 'Okay, pull it',
      greeting: 'Merry Christmas', again: 'Knit it back up',
      letter: "There is a typo in text.js, so the letter can't be shown.\n\nThe browser console (F12) says which line it is on.",
    };
  }

  function writeWords(stitches) {
    const say = (id, text) => {
      const words = String(text ?? '').trim().replaceAll('{stitches}', stitches.toLocaleString());
      $(id).textContent = words;
      $(id).hidden = !words;
    };
    for (const id of ['greeting', 'signoff', 'signature', 'again']) say(id, words[id]);
    say('tag-front', words.tag);
    say('tag-back', words.tagBack || words.tag);
    document.title = words.title || words.greeting || 'Merry Christmas';

    $('body').replaceChildren(...String(words.letter ?? '').trim().split(/\n\s*\n/).map(part => {
      const p = document.createElement('p');
      p.textContent = part.trim().replaceAll('{stitches}', stitches.toLocaleString());
      return p;
    }));
  }

  const SKY = 24;
  let W, H, dpr;
  let sweater;

  function measure() {
    W = root.clientWidth;
    H = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 3);

    const tall = Math.max(H, Math.min(H + 200, window.screen.height || H));
    const size = Math.max(7, Math.min(5.4 + W * 0.0068, (H - SKY) / 62 / Wool.SQUASH));
    const wanted = Math.max(50, Math.floor(W * dpr / Math.round(size * dpr)));
    thread.rest = clamp(H * 0.13, 56, 118);
    const reach = thread.rest + tag.offsetHeight;
    const fitting = Patterns.fit(words.sweater, wanted,
      { width: W, height: H - SKY, tag: reach, squash: Wool.SQUASH });

    const kit = Wool.kit(Math.floor(W * dpr / fitting));
    const { cw, ch } = kit;
    const cols = Math.ceil(W * dpr / cw);
    const left = Math.floor((W * dpr - cols * cw) / 2), top = Math.round(SKY * dpr);
    const visible = Math.ceil((H * dpr - top) / ch);
    const total = Math.max(visible, Math.ceil((tall * dpr - top) / ch)) + 1;
    const { cells, rib } = Patterns.chart(words.sweater, cols, total, visible, Math.ceil(reach * dpr / ch));

    const levels = new Uint8Array(cells.length);
    const plain = (Wool.LEVELS - 1) / 2;
    for (let r = 0; r < total; r++) {
      for (let c = 0; c < cols; c++) {
        const fold = Math.sin(c * 0.11 + r * 0.05) * 0.5 + Math.sin(c * 0.043 - r * 0.09 + 1.7) * 0.5;
        let level = plain + fold * 4.6 + (Wool.scatter(r, c) - 0.5) * 1.6;
        if (r < rib) level = plain + fold * 1.5 + (c % 4 < 2 ? 2 : -2);
        levels[r * cols + c] = clamp(Math.round(level), 0, Wool.LEVELS - 1);
      }
    }

    const hues = Array.from({ length: total }, (_, r) => {
      const count = [0, 0, 0, 0];
      for (let c = 0; c < cols; c++) count[cells[r * cols + c]]++;
      return count.indexOf(Math.max(...count));
    });

    sweater = {
      cols, visible, total, kit, left, top, cells, levels, hues, rib,
      snag: Math.round(cols * (W < 700 ? 0.74 : 0.78)),
      depth: new Int16Array(cols),
    };

    wool.width = W * dpr;
    wool.height = Math.ceil(tall * dpr);
    wool.style.width = W + 'px';
    wool.style.height = wool.height / dpr + 'px';
    shade.width = cols;
    shade.height = visible + 3;
    Object.assign(shade.style, {
      left: left / dpr + 'px',
      top: (top - ch * 2.6) / dpr + 'px',
      width: cols * cw / dpr + 'px',
      height: shade.height * ch / dpr + 'px',
    });
    air.width = W * Math.min(dpr, 2);
    air.height = H * Math.min(dpr, 2);
    air.style.width = W + 'px';
    air.style.height = H + 'px';

    thread.width = clamp(cw / dpr * 0.46, 3, 8);
  }

  function castShadow(edge) {
    const { cols, visible } = sweater;
    shader.clearRect(0, 0, shade.width, shade.height);
    shader.fillStyle = 'rgba(38,30,62,.105)';
    for (let c = 0; c < cols; c++) {
      const r = edge(c);
      if (r >= visible) continue;
      for (const lift of [1, 2, 3]) shader.fillRect(c, r + lift, 1, shade.height);
    }
  }

  const spriteAt = (kind, r, c) => {
    const { kit, cells, levels, cols, rib } = sweater, i = r * cols + c;
    if (kind === 'stitch' && r < rib && c % 4 > 1) kind = 'purl';
    return kit.sprite(kind, cells[i], levels[i], Math.floor(Wool.scatter(c, r) * kit.VARIANTS));
  };

  function knitRow(r, from, to) {
    const { kit, cells, levels, cols, left, top } = sweater;
    const y = top + r * kit.ch;
    knit.globalCompositeOperation = 'destination-over';
    for (let c = from; c < to; c++) {
      knit.fillStyle = kit.gap(cells[r * cols + c], levels[r * cols + c]);
      knit.fillRect(left + c * kit.cw, y, kit.cw, kit.ch);
    }
    knit.globalCompositeOperation = 'source-over';
    for (let c = from; c < to; c++) {
      knit.drawImage(spriteAt('stitch', r, c), left + c * kit.cw, y - kit.above);
    }
  }

  function bindOff(from, to) {
    const { kit, left, top } = sweater;
    for (let c = from; c < to; c++) {
      knit.drawImage(spriteAt('chain', 0, c), left + c * kit.cw, top - kit.above);
    }
  }

  function openEdge(c, d) {
    const { kit, cells, levels, cols, left, top, total } = sweater;
    const { cw, ch, above } = kit;
    const x = left + c * cw, y = top + d * ch;
    knit.clearRect(x, 0, cw, y + ch);
    if (d >= total) return;
    if (d + 1 < total) {
      knit.drawImage(spriteAt('stitch', d + 1, c), 0, 0, cw, above, x, y + ch - above, cw, above);
    }
    knit.globalCompositeOperation = 'destination-over';
    knit.fillStyle = kit.gap(cells[d * cols + c], levels[d * cols + c]);
    knit.fillRect(x, y, cw, ch);
    knit.globalCompositeOperation = 'source-over';
    knit.drawImage(spriteAt('loop', d, c), 0, 0, cw, above + ch, x, y - above, cw, above + ch);
  }

  function paintAll() {
    knit.clearRect(0, 0, wool.width, wool.height);
    for (let r = sweater.total - 1; r >= 0; r--) knitRow(r, 0, sweater.cols);
    bindOff(0, sweater.cols);
    castShadow(() => 0);
  }

  const progress = { made: 0, clock: 0, seconds: 0 };

  function startKnitting(seconds) {
    mode = 'knitting';
    root.classList.remove('open');
    root.classList.add('covered');
    wool.hidden = shade.hidden = false;
    sweater.depth.fill(0);
    knit.clearRect(0, 0, wool.width, wool.height);
    for (let r = sweater.total - 1; r >= sweater.visible; r--) knitRow(r, 0, sweater.cols);
    Object.assign(progress, { made: 0, clock: 0, seconds });
  }

  function knitOn(dt) {
    const { cols, visible, kit, left, top } = sweater;
    progress.clock += dt;
    const done = smooth(clamp(progress.clock / progress.seconds, 0, 1));
    const goal = Math.floor(done * cols * visible);
    while (progress.made < goal) {
      const row = Math.floor(progress.made / cols);
      const from = progress.made % cols, to = Math.min(cols, from + goal - progress.made);
      const r = visible - 1 - row;
      if (row % 2) knitRow(r, cols - to, cols - from); else knitRow(r, from, to);
      progress.made += to - from;
    }
    const row = Math.min(visible - 1, Math.floor(progress.made / cols));
    const across = (progress.made % cols) / cols;
    castShadow(() => visible - row);
    thread.top = {
      x: (left + (row % 2 ? 1 - across : across) * cols * kit.cw) / dpr,
      y: (top + (visible - 1 - row) * kit.ch) / dpr,
    };
    if (ball.shown) ball.r = ball.R * Math.cbrt(Math.max(0.004, 1 - done));
    if (done === 1) {
      bindOff(0, cols);
      hang();
    }
  }

  const DOTS = 22;
  const GRAVITY = 2600;
  const TICK = 1 / 120;

  const thread = {
    dots: Array.from({ length: DOTS }, () => ({ x: 0, y: 0, px: 0, py: 0 })),
    hues: new Array(DOTS).fill(Patterns.WHITE),
    top: null, end: null,
    length: 0, rest: 0, width: 4, flow: 0, shift: 0, carry: 0, shown: false,
  };

  function moveThread(dt) {
    const { dots } = thread;
    const link = Math.max(0.01, thread.length / (DOTS - 1));
    thread.carry = Math.min(thread.carry + dt, 0.05);
    for (; thread.carry >= TICK; thread.carry -= TICK) {
      for (const d of dots) {
        const vx = (d.x - d.px) * 0.991, vy = (d.y - d.py) * 0.991;
        d.px = d.x;
        d.py = d.y;
        d.x += vx;
        d.y += vy + GRAVITY * TICK * TICK;
      }
      for (let pass = 0; pass < 26; pass++) {
        if (thread.top) Object.assign(dots[0], { x: thread.top.x, y: thread.top.y });
        if (thread.end) Object.assign(dots[DOTS - 1], { x: thread.end.x, y: thread.end.y });
        for (let i = 1; i < DOTS; i++) {
          const a = dots[i - 1], b = dots[i];
          const dx = b.x - a.x, dy = b.y - a.y, gap = Math.hypot(dx, dy);
          if (gap <= link) continue;
          const wa = i === 1 && thread.top ? 0 : 1;
          const wb = i < DOTS - 1 ? 1 : thread.end ? 0 : 0.15;
          const fix = (gap - link) / gap / (wa + wb);
          a.x += dx * fix * wa;
          a.y += dy * fix * wa;
          b.x -= dx * fix * wb;
          b.y -= dy * fix * wb;
        }
      }
      for (let i = 1; i < DOTS - 1; i++) {
        const a = dots[i - 1], b = dots[i], c = dots[i + 1];
        b.x += ((a.x + c.x) / 2 - b.x) * 0.12;
        b.y += ((a.y + c.y) / 2 - b.y) * 0.12;
      }
    }
  }

  function drawThread() {
    const scale = air.width / W;
    pen.setTransform(scale, 0, 0, scale, 0, 0);
    pen.clearRect(0, 0, W, H);
    if (!thread.shown || thread.length < 4) return;

    const { dots, hues, width, flow } = thread;
    const crinkle = mode === 'unravelling' || mode === 'pulling' || mode === 'open' ? 1 : 0;
    const path = [];
    for (let i = 0; i < DOTS - 1; i++) {
      const a = dots[i], b = dots[i + 1];
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const nx = -(b.y - a.y) / len, ny = (b.x - a.x) / len;
      const cuts = Math.max(2, Math.ceil(len / 3));
      for (let k = 0; k < cuts; k++) {
        const t = k / cuts, along = (i + t) / (DOTS - 1);
        const wave = crinkle * width * 0.62 * Math.pow(1 - along, 1.4) * Math.sin((i * len + t * len - flow) * 0.62);
        path.push([a.x + (b.x - a.x) * t + nx * wave, a.y + (b.y - a.y) * t + ny * wave, hues[i]]);
      }
    }
    const last = dots[DOTS - 1];
    path.push([last.x, last.y, hues[DOTS - 1]]);

    let from = 0;
    for (let i = 1; i <= path.length; i++) {
      if (i < path.length && path[i][2] === path[from][2]) continue;
      Wool.strand(pen, path.slice(from, Math.min(path.length, i + 1)), width, path[from][2], flow);
      from = i;
    }
  }

  function feed(hue, dt) {
    thread.flow += dt * 420;
    thread.shift += dt * 90;
    for (; thread.shift >= 1; thread.shift--) {
      thread.hues.pop();
      thread.hues.unshift(hue);
    }
  }

  let waited = 0, nextHop = 0, tilt = 0;
  let hand = null;

  function hang() {
    const { kit, left, top, snag } = sweater;
    mode = 'waiting';
    waited = 0;
    nextHop = 2.4;
    pulled = 0;
    ball.shown = false;
    ballYarn.style.opacity = 0;
    root.classList.add('sealed');
    window.scrollTo(0, 0);
    writeWords(sweater.cols * sweater.visible);
    $('sound').classList.add('out');

    const x = (left + (snag + 0.5) * kit.cw) / dpr, y = (top - kit.ch * 0.4) / dpr;
    thread.top = { x, y };
    thread.end = null;
    thread.length = thread.rest;
    thread.hues.fill(sweater.hues[0]);
    thread.shown = true;
    thread.dots.forEach((d, i) => {
      const fall = calm ? i / (DOTS - 1) * thread.length : i * 0.6;
      d.x = d.px = x + (calm ? 0 : Math.sin(i * 1.9) * 5);
      d.y = d.py = y + fall;
    });
    tilt = 0;
    tag.classList.remove('turned', 'held');
    tag.classList.add('out');
  }

  function hop(speed = 150) {
    const d = thread.dots[DOTS - 1];
    d.px = d.x + (Wool.scatter(time, 1) > 0.5 ? speed : -speed) * TICK;
    d.py = d.y + speed * 0.9 * TICK;
  }

  function wait(dt) {
    waited += dt;
    if (calm) {
      if (waited > 6) tag.classList.add('turned');
      return;
    }
    if (waited > nextHop) {
      hop();
      nextHop = waited + 3.6;
    }
    if (waited > 6.5) tag.classList.add('turned');
  }

  function placeTag() {
    const end = thread.dots[DOTS - 1], before = thread.dots[DOTS - 4];
    const lean = -Math.atan2(end.x - before.x, Math.max(1, end.y - before.y));
    tilt += (clamp(lean, -1.3, 1.3) - tilt) * 0.3;
    tag.style.transform = `translate(${end.x}px, ${end.y}px) rotate(${tilt}rad)`;
  }

  const SWEEPS = 46;
  const SECONDS = 9;
  const LIMIT = 0.12;

  let pulled = 0;
  let running = 0, haste = 0;
  const sweep = { index: 0, from: 0, to: 0, way: -1, before: null, after: null, at: 0 };

  function gone(sweeps, c) {
    const { visible, snag } = sweater;
    if (sweeps <= 0) return 0;
    const deep = 1 + (visible - 1) * Math.pow(Math.min(1, sweeps / SWEEPS), 1.35);
    const lean = 0.45 * Math.max(0, 1 - deep / (visible * 0.35)) ** 2;
    return clamp(Math.floor(deep - lean * Math.abs(c - snag)), 0, visible);
  }

  function beginSweep(index) {
    const { cols, depth, snag } = sweater;
    sweep.index = index;
    sweep.way = index % 2 ? 1 : -1;
    sweep.before = depth.slice();
    sweep.after = depth.map((_, c) => gone(index + 1, c));
    sweep.from = cols;
    sweep.to = -1;
    for (let c = 0; c < cols; c++) {
      if (sweep.after[c] <= sweep.before[c]) continue;
      sweep.from = Math.min(sweep.from, c);
      sweep.to = Math.max(sweep.to, c);
    }
    if (sweep.to < 0) sweep.from = sweep.to = snag;
  }

  function undoTo(part) {
    const { depth } = sweater;
    const lead = 6;
    const reach = part * (sweep.to - sweep.from + lead);
    for (let c = sweep.from; c <= sweep.to; c++) {
      const passed = clamp((reach - (sweep.way > 0 ? c - sweep.from : sweep.to - c)) / lead, 0, 1);
      const d = sweep.before[c] + Math.floor(passed * (sweep.after[c] - sweep.before[c]) + 1e-6);
      if (d > depth[c]) {
        depth[c] = d;
        openEdge(c, d);
      }
    }
    sweep.at = clamp(sweep.way > 0 ? sweep.from + reach - lead / 2 : sweep.to - reach + lead / 2, sweep.from, sweep.to);
  }

  function unravel(goal, dt) {
    pulled = goal;
    const at = goal * SWEEPS, index = Math.min(SWEEPS - 1, Math.floor(at));
    while (sweep.index < index) {
      undoTo(1);
      beginSweep(sweep.index + 1);
      windRow(gone(sweep.index, sweater.snag), 3);
      if (mode === 'pulling') navigator.vibrate?.(6);
    }
    undoTo(at - index);
    castShadow(c => sweater.depth[c]);

    const { kit, left, top, depth, hues, total } = sweater;
    const c = Math.round(sweep.at);
    const spot = { x: (left + (sweep.at + 0.5) * kit.cw) / dpr, y: (top + depth[c] * kit.ch) / dpr };
    const follow = 1 - Math.exp(-dt * 45);
    thread.top = {
      x: thread.top.x + (spot.x - thread.top.x) * follow,
      y: thread.top.y + (spot.y - thread.top.y) * follow,
    };
    feed(hues[Math.min(total - 1, depth[c])], dt);
    Music.play(pulled);
  }

  function loosen() {
    sweater.depth.fill(0);
    beginSweep(0);
    windAfresh();
    City.whistle(calm);
    root.classList.remove('sealed');
  }

  function grab(x, y, finger) {
    const end = thread.dots[DOTS - 1];
    mode = 'pulling';
    hand = { finger, x: end.x, y: end.y, dx: x - end.x, dy: y - end.y, sx: x, sy: y, vx: 0, vy: 0, t: performance.now() };
    tag.classList.add('held');
    loosen();
  }

  function drag(x, y) {
    const now = performance.now(), dt = Math.max(8, now - hand.t) / 1000;
    const nx = x - hand.dx, ny = y - hand.dy;
    hand.vx += ((nx - hand.x) / dt - hand.vx) * 0.4;
    hand.vy += ((ny - hand.y) / dt - hand.vy) * 0.4;
    haste = Math.min(2, haste + Math.hypot(nx - hand.x, ny - hand.y) / 260);
    Object.assign(hand, { x: nx, y: ny, t: now });
  }

  function pull(dt) {
    const reach = Math.hypot(hand.x + hand.dx - hand.sx, hand.y + hand.dy - hand.sy);
    const goal = clamp((reach - 14) / 1150, 0, LIMIT);
    if (goal > pulled) unravel(pulled + (goal - pulled) * (1 - Math.exp(-dt * 16)), dt);
    if (pulled > LIMIT * 0.96) runAway();
  }

  function letGo() {
    if (mode === 'pulling') runAway();
    if (hand) {
      ball.vx = clamp(hand.vx, -1400, 1400);
      ball.vy = clamp(hand.vy, -1400, 1400);
    }
    hand = null;
    tag.classList.remove('held');
  }

  function runAway() {
    if (mode === 'unravelling') return;
    if (mode === 'waiting') loosen();
    mode = 'unravelling';
    running = haste = 0;
    const end = thread.dots[DOTS - 1];
    Object.assign(ball, { x: end.x, y: end.y, vx: 0, vy: 0, r: 1, shown: true, settled: false });
    ballYarn.style.opacity = calm ? 0 : 1;
    tag.classList.remove('out', 'turned');
    if (calm) Music.playThrough(8);
  }

  function run(dt) {
    running += dt;
    haste *= Math.exp(-dt * 2.2);
    if (calm) { fadeAway(dt); return; }
    const pace = 0.4 + 0.6 * smooth(clamp(running / 1.4, 0, 1));
    unravel(Math.min(1, pulled + dt / SECONDS * pace * (1 + haste)), dt);
    ball.r = ball.R * Math.cbrt(0.03 + 0.97 * pulled);
    if (pulled === 1) finish();
  }

  function fadeAway(dt) {
    pulled = Math.min(1, pulled + dt / 3);
    const { cols, depth, visible } = sweater;
    const d = Math.floor(pulled * visible);
    if (d > depth[0]) {
      for (let c = 0; c < cols; c++) { depth[c] = d; openEdge(c, d); }
      castShadow(() => d);
      windRow(d, 2);
    }
    thread.shown = false;
    if (pulled === 1) finish();
  }

  function finish() {
    mode = 'open';
    wool.hidden = shade.hidden = true;
    thread.top = null;
    root.classList.remove('covered');
    root.classList.add('open');
    ball.r = ball.R;
    ballYarn.style.opacity = 1;
    moveBall(0);
    ballButton.disabled = false;
    $('sound').classList.remove('out');
    if (document.activeElement === tag || document.activeElement === document.body) {
      $('greeting').focus({ preventScroll: true });
    }
  }

  function rest(dt) {
    if (!thread.shown) return;
    thread.length -= dt * 900;
    if (thread.length < 8) thread.shown = false;
  }

  const ball = { x: 0, y: 0, vx: 0, vy: 0, r: 1, R: 40, turn: 0, shown: false, settled: true };
  let winder = null;

  function sizeBall() {
    ball.R = Math.round(clamp(Math.min(W * 0.105, H * 0.074), 24, 150));
    root.style.setProperty('--ball', ball.R * 2 + 'px');
    windAfresh();
    if (pulled) for (let i = 0; i <= sweep.index; i++) windRow(gone(i, sweater.snag), 3);
  }

  function windAfresh() {
    winder = Wool.ball(ballCanvas, ball.R, dpr);
    winder.wind(Patterns.WHITE, 60);
  }

  function windRow(r, turns) {
    const { cells, cols, total } = sweater;
    for (let i = 0; i < turns; i++) {
      winder.wind(cells[Math.min(total - 1, r) * cols + Math.floor(Math.random() * cols)]);
    }
  }

  function home() {
    const box = ballButton.getBoundingClientRect();
    return { x: box.left + box.width / 2, y: box.top + ball.R };
  }

  function moveBall(dt) {
    const bed = home();
    if (calm) {
      Object.assign(ball, { x: bed.x, y: bed.y, vx: 0, vy: 0, settled: true });
    } else if (hand) {
      const follow = 1 - Math.exp(-dt * 28);
      ball.x += (hand.x - ball.x) * follow;
      ball.y += (hand.y - ball.y) * follow;
      ball.turn += dt * 5;
    } else if (!ball.settled) {
      const ground = bed.y + ball.R - ball.r;
      const floor = mode === 'open' ? ground : Math.min(ground, H - 12 - ball.r);
      ball.vy += GRAVITY * dt;
      ball.vx += ((bed.x - ball.x) * 10 - ball.vx * 2.6) * dt;
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;
      if (ball.y > floor) {
        ball.y = floor;
        ball.vy = ball.vy > 130 ? ball.vy * -0.42 : 0;
      }
      if (ball.x < ball.r || ball.x > W - ball.r) {
        ball.x = clamp(ball.x, ball.r, W - ball.r);
        ball.vx *= -0.5;
      }
      ball.turn += (ball.vx / ball.r + (mode === 'unravelling' ? 6 : 0)) * dt;
      if (mode === 'open' && !ball.vy && Math.abs(ball.vx) < 4 && Math.abs(ball.x - bed.x) < 1) ball.settled = true;
    }

    const away = ball.settled ? '' : `translate(${ball.x - bed.x}px, ${ball.y - bed.y}px) `;
    ballYarn.style.transform = `${away}scale(${ball.r / ball.R})`;
    ballCanvas.style.transform = `rotate(${ball.turn}rad)`;

    if (mode === 'unravelling' || mode === 'open' || mode === 'knitting') {
      const last = thread.dots[DOTS - 4];
      const dx = last.x - ball.x, dy = last.y - ball.y, len = Math.hypot(dx, dy) || 1;
      thread.end = { x: ball.x + dx / len * ball.r * 0.72, y: ball.y + dy / len * ball.r * 0.72 };
      if (thread.top) {
        thread.length = Math.hypot(thread.top.x - thread.end.x, thread.top.y - thread.end.y) * 1.05 + 22;
      }
    }
  }

  function knitItBack() {
    if (mode !== 'open') return;
    root.classList.add('covered');
    if (root.clientWidth !== W) rebuild();
    const bed = home();
    Object.assign(ball, { x: bed.x, y: bed.y, vx: 0, vy: 0, settled: false });
    ballButton.disabled = true;
    startKnitting(calm ? 0.01 : 3.2);
    if (calm) return;
    const { kit, left, top, visible } = sweater;
    thread.top = { x: left / dpr, y: (top + visible * kit.ch) / dpr };
    thread.dots.forEach(d => { d.x = d.px = bed.x; d.y = d.py = bed.y - ball.R; });
    thread.hues.fill(Patterns.RED);
    thread.shown = true;
  }

  const snow = [$('flakes'), $('near')].map(canvas => ({ canvas, g: canvas.getContext('2d'), flakes: [] }));

  function gatherSnow() {
    const many = clamp(W * H / 6500, 45, 170);
    snow.forEach((layer, near) => {
      const scale = Math.min(dpr, near ? 1.5 : 2);
      layer.canvas.width = W * scale;
      layer.canvas.height = H * scale;
      layer.flakes = Array.from({ length: Math.round(many * (near ? 0.2 : 0.8)) }, (_, i) => {
        const size = Wool.scatter(i, near + 1);
        return {
          x: Wool.scatter(i, near + 3) * W, y: Wool.scatter(i, near + 5) * H,
          r: near ? 1.8 + size * 2 : 0.7 + size * 1.1,
          fall: near ? 34 + size * 26 : 13 + size * 17, sway: Wool.scatter(i, 7) * 6.28,
        };
      });
    });
  }

  function letItSnow(dt) {
    for (const { canvas, g, flakes } of snow) {
      const scale = canvas.width / W;
      g.setTransform(scale, 0, 0, scale, 0, 0);
      g.clearRect(0, 0, W, H);
      g.fillStyle = '#fff';
      for (const f of flakes) {
        f.y += f.fall * dt;
        f.x += Math.sin(time * 0.7 + f.sway) * 9 * dt;
        if (f.y > H + 5) { f.y = -5; f.x = Math.random() * W; }
        g.globalAlpha = Math.min(0.9, 0.3 + f.r * 0.16);
        g.beginPath();
        g.arc(f.x, f.y, f.r, 0, 6.29);
        g.fill();
      }
      if (canvas === snow[0].canvas) Surprises.sky(g);
    }
  }

  function makeRoom() {
    writeWords(sweater.cols * sweater.visible);
    const tall = getComputedStyle($('close')).display === 'flex';
    for (let fit = 1; fit > 0.84; fit -= 0.03) {
      root.style.setProperty('--fit', fit);
      const free = H - letterEnd() - 10, least = tall ? 1 - (1 - fit) * 1.6 : 1;
      for (let size = 1; size >= least; size -= 0.02) {
        if (City.roofs(H * size, dpr) > free) continue;
        root.classList.add('fits');
        return H * size;
      }
    }
    root.style.setProperty('--fit', 1);
    root.classList.remove('fits');
    return H;
  }

  const letterEnd = () => $('close').getBoundingClientRect().bottom + window.scrollY;
  let measured = 0;

  function lookOutside() {
    const size = makeRoom();
    measured = letterEnd();
    Surprises.set(City.paint(W, H, dpr, size));
    root.style.setProperty('--roofs', City.roofs(size, dpr) + 'px');
    if (calm) City.whistle(calm);
    gatherSnow();
    stringGarland();
  }

  function stringGarland() {
    const canvas = $('garland'), tall = 96;
    canvas.width = W * dpr;
    canvas.height = tall * dpr;
    canvas.style.height = tall + 'px';
    const g = canvas.getContext('2d');
    g.scale(dpr, dpr);
    const swags = Math.max(2, Math.round(W / 330));
    const at = t => {
      const swag = t * swags, k = Math.floor(swag), u = swag - k;
      return [t * W, 6 + 34 * 4 * u * (1 - u)];
    };
    Wool.strand(g, Array.from({ length: 121 }, (_, i) => at(i / 120)), 2.8, Patterns.RED, 0, 0);
    const poms = swags * 4;
    const hues = [Patterns.WHITE, Patterns.GREEN, Patterns.PINK, Patterns.RED];
    for (let i = 0; i < poms; i++) {
      const [x, y] = at((i + 0.5) / poms);
      Wool.pompom(g, x, y + 8, clamp(W * 0.034, 12, 17), hues[i % hues.length], i + 3);
      if (!i) continue;
      const [lx, ly] = at(i / poms);
      City.bulb(g, lx, ly + 5, 3, 'y');
    }
  }

  let last = 0;

  function frame(now) {
    const dt = clamp((now - last) / 1000, 0.001, 0.034);
    last = now;
    time += dt;
    orShowTheLetter(() => draw(dt));
    requestAnimationFrame(frame);
  }

  function draw(dt) {
    if (mode === 'knitting') knitOn(dt);
    else if (mode === 'waiting') wait(dt);
    else if (mode === 'pulling') pull(dt);
    else if (mode === 'unravelling') run(dt);
    else rest(dt);

    if (ball.shown && !(ball.settled && !thread.shown)) moveBall(dt);
    if (hand && mode === 'pulling') {
      thread.end = { x: hand.x, y: hand.y };
      const { top } = thread;
      thread.length = Math.max(thread.length, Math.hypot(hand.x - top.x, hand.y - top.y) * 1.01);
    }
    if (thread.shown && !(calm && mode === 'waiting')) moveThread(dt);
    if (mode === 'waiting' || mode === 'pulling') placeTag();
    drawThread();
    const fireworks = Surprises.run(dt, mode === 'open');
    if (calm ? fireworks : mode !== 'waiting') letItSnow(calm ? 0 : dt);
    if (pulled > 0.85 && !calm) City.fly(dt);
  }

  function orShowTheLetter(attempt) {
    try {
      attempt();
    } catch (problem) {
      root.classList.remove('covered', 'sealed');
      wool.hidden = shade.hidden = air.hidden = tag.hidden = true;
      throw problem;
    }
  }

  function listen() {
    for (const type of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) {
      addEventListener(type, Music.wake, true);
    }

    let touch = { x: 0, y: 0 };
    addEventListener('pointerdown', e => {
      touch = { x: e.clientX, y: e.clientY };
      const near = thread.dots.some(d => Math.hypot(d.x - touch.x, d.y - touch.y) < 24);
      if (mode === 'waiting' && !e.button && (near || tag.contains(e.target))) {
        tag.setPointerCapture(e.pointerId);
        grab(touch.x, touch.y, e.pointerId);
      } else if (!e.target.closest('button')) nudge(0.5);
    });
    addEventListener('pointermove', e => {
      if (e.buttons && !hand) hurry(Math.hypot(e.clientX - touch.x, e.clientY - touch.y) / 260);
      touch = { x: e.clientX, y: e.clientY };
    });
    tag.addEventListener('pointermove', e => {
      if (hand && hand.finger === e.pointerId) drag(e.clientX, e.clientY);
    });
    for (const type of ['pointerup', 'pointercancel']) {
      tag.addEventListener(type, e => {
        if (hand && hand.finger === e.pointerId) letGo();
      });
    }
    tag.addEventListener('click', () => {
      if (mode === 'waiting') runAway();
    });

    const hurry = amount => {
      if (mode === 'unravelling') haste = Math.min(2, haste + amount);
    };
    const nudge = amount => {
      hurry(amount);
      if (mode === 'waiting' && waited > 0.8) {
        waited = Math.max(waited, 6.5);
        nextHop = waited + 3.6;
        if (!calm) hop(210);
      }
    };
    let lastNudge = 0;
    addEventListener('wheel', e => {
      const now = performance.now();
      if (mode === 'waiting' && now - lastNudge < 700) return;
      lastNudge = now;
      nudge(Math.min(0.4, Math.abs(e.deltaY) / 300));
    }, { passive: true });

    ballButton.addEventListener('click', knitItBack);

    let press = null;
    const free = e => mode === 'open' && !e.target.closest?.('button');
    addEventListener('pointerdown', e => {
      press = e.isPrimary && !e.button && free(e) ? { x: e.clientX, y: e.clientY, at: performance.now() } : null;
    });
    addEventListener('pointerup', e => {
      if (!press || !e.isPrimary) return;
      const { x, y, at } = press;
      press = null;
      if (Math.hypot(e.clientX - x, e.clientY - y) < 12 && performance.now() - at < 700) Surprises.tap(e.clientX, e.clientY);
    });
    addEventListener('pointercancel', () => { press = null; });
    addEventListener('click', e => { if (free(e)) e.preventDefault(); });
    addEventListener('mousedown', e => {
      if (free(e) && (Surprises.over(e.clientX, e.clientY) || (e.detail > 1 && !e.target.closest('p, h1')))) e.preventDefault();
    });
    addEventListener('pointermove', e => {
      if (e.pointerType === 'mouse') root.classList.toggle('touchable', free(e) && Surprises.over(e.clientX, e.clientY));
    });

    const sound = $('sound');
    if (!music) {
      sound.hidden = true;
      Music.toggle();
    }
    sound.addEventListener('click', () => sound.setAttribute('aria-pressed', Music.toggle()));

    addEventListener('resize', () => {
      const sideways = root.clientWidth !== W;
      const slack = root.classList.contains('fits') ? 24 : 160;
      if (!sideways && Math.abs(window.innerHeight - H) < slack) return;
      clearTimeout(listen.later);
      listen.later = setTimeout(rebuild, 120);
    });
  }

  function rebuild() {
    measure();
    sizeBall();
    lookOutside();
    if (calm) letItSnow(0);
    if (mode === 'open') return;
    paintAll();
    if (mode === 'unravelling') {
      sweater.depth.forEach((_, c) => {
        sweater.depth[c] = gone(sweep.index, c);
        if (sweater.depth[c]) openEdge(c, sweater.depth[c]);
      });
      beginSweep(sweep.index);
    } else {
      hand = null;
      hang();
    }
  }

  function begin() {
    readWords();
    writeWords(0);
    measure();
    sizeBall();
    lookOutside();
    listen();
    startKnitting(calm ? 0.01 : 2.4);
    if (calm) letItSnow(0);
    requestAnimationFrame(now => { last = now; frame(now); });
  }

  const fonts = Promise.race([
    Promise.all(['Borel', 'Besley'].map(font => document.fonts.load(`1em ${font}`))),
    new Promise(resolve => { setTimeout(resolve, 1500); }),
  ]).catch(() => {});

  function start() {
    if (root.clientWidth && window.innerHeight) {
      orShowTheLetter(begin);
      document.fonts.ready.then(() => { if (Math.abs(letterEnd() - measured) > 1) lookOutside(); });
    } else addEventListener('resize', start, { once: true });
  }

  const script = document.createElement('script');
  script.src = 'text.js?' + Date.now();
  script.onload = script.onerror = () => fonts.then(start);
  document.head.append(script);
})();
