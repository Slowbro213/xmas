const Surprises = (() => {
  const { YARN, clamp } = Bratislava, B = Bratislava, { glow } = City;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = document.getElementById('stage'), g = canvas.getContext('2d');
  const spots = document.getElementById('spots');

  const any = (low, high) => low + Math.random() * (high - low);
  const one = list => list[Math.floor(Math.random() * list.length)];
  const times = (many, work) => { for (let i = 0; i < many; i++) work(i); };
  const part = (t, from, to) => clamp((t - from) / (to - from), 0, 1);
  const ease = u => u * u * (3 - 2 * u);
  const hump = u => Math.sin(u * Math.PI);
  const spring = u => (u >= 1 ? 1 : 1 - Math.exp(-5.5 * u) * Math.cos(u * 11));

  let scene = null, players = [], stale = false;
  let bits = [], balls = [], parcels = [], shells = [];
  const acts = new Map();

  function play(who, seconds, step, still = 0.5) {
    acts.set(who, { seconds, step, still, t: 0 });
  }

  const only = (drawing, keep) => drawing.map((line, r) => (keep(r) ? line : '.'.repeat(line.length)));
  const HAT = only(B.CUMIL, r => r < 6);
  const HATLESS = only(B.CUMIL, r => r > 5 && r < 15).map((line, r) => (r === 5 ? '......mmmmmmmmm......' : line));
  const STATUE = only(B.FOUNTAIN, r => r < 17), BASIN = only(B.FOUNTAIN, r => r > 16);
  const PINK = B.LOVE.map(line => line.replaceAll('r', 'p'));
  const PARCELS = ['ry', 'gw', 'pr'].map(([paper, bow]) => B.PARCEL.map(line => line.replace(/[ry]/g, char => (char === 'r' ? paper : bow))));

  const knitted = new Map();

  function knit(drawing, stitch) {
    const cw = Math.max(2, Math.round(stitch * scene.dpr));
    if (!knitted.has(drawing)) knitted.set(drawing, new Map());
    const sizes = knitted.get(drawing);
    if (!sizes.has(cw)) sizes.set(cw, Wool.patch(drawing, YARN, cw, () => 0.8));
    return sizes.get(cw);
  }

  function stamp(sprite, x, y, { turn = 0, size = 1, flip = 1, squash = 1, alpha = 1 } = {}) {
    const { dpr } = scene;
    g.save();
    g.translate(x, y);
    g.rotate(turn);
    g.scale(size * flip / dpr, size * squash / dpr);
    g.globalAlpha = alpha;
    g.drawImage(sprite, -sprite.width / 2, -(sprite.above + sprite.foot) / 2);
    g.restore();
  }

  function put(made, { rows = [0, 99], cols = [0, 99], hinge, turn = 0, wide = 1, tall = 1, dx = 0, dy = 0 } = {}) {
    const [sprite, x, y] = made.place, { cw, ch, above, foot, width, height } = sprite, { dpr } = scene;
    const left = cols[0] * cw, across = Math.min(width, cols[1] * cw) - left;
    const top = rows[0] && above + rows[0] * ch, down = Math.min(height, above + rows[1] * ch) - top;
    const hx = hinge ? hinge[1] * cw : width / 2, hy = hinge ? above + hinge[0] * ch : foot;
    g.save();
    g.translate(x + hx / dpr + dx, y + hy / dpr + dy);
    g.rotate(turn);
    g.scale(wide / dpr || 0.001, tall / dpr);
    g.drawImage(sprite, left, top, across, down, left - hx, top - hy, across, down);
    g.restore();
  }

  function above(y, draw) {
    g.save();
    g.beginPath();
    g.rect(0, 0, scene.W, y);
    g.clip();
    draw();
    g.restore();
  }

  function toss(look, x, y, more) {
    const bit = { look, x, y, vx: 0, vy: 0, fall: 0, drag: 0, sway: 0, turn: 0, spin: 0, size: 1, age: 0, life: 1.4, seed: any(0, 6.28), ...more };
    if (calm) {
      times(12, () => move(bit, bit.life / 30));
      bit.age = Math.min(0, more.age ?? 0);
    }
    bits.push(bit);
  }

  function move(bit, dt) {
    const slow = Math.exp(-bit.drag * dt);
    bit.vx *= slow;
    bit.vy = bit.vy * slow + bit.fall * dt;
    bit.x += (bit.vx + Math.sin(bit.age * 3.4 + bit.seed) * bit.sway) * dt;
    bit.y += bit.vy * dt;
    bit.turn += bit.spin * dt;
    if (bit.y > bit.floor && bit.vy > 0) {
      bit.y = bit.floor;
      bit.vy *= -0.36;
      bit.vx *= 0.5;
      bit.spin *= 0.4;
    }
  }

  const LOOKS = {
    wool(bit, u) {
      const size = bit.size * (calm ? 1 : Math.min(1, spring(u * 6)));
      stamp(bit.wool, bit.x, bit.y, { turn: bit.turn, size, alpha: calm ? hump(u) : 1 - part(u, 0.6, 1) });
    },
    spark(bit, u) {
      glow(g, bit.x, bit.y, bit.size * (1.2 - u * 0.6), bit.char, (1 - u) * (calm ? 1 : 0.65 + 0.35 * Math.sin(bit.age * 26 + bit.seed)));
    },
    fluff(bit, u) {
      g.globalAlpha = 1 - part(u, 0.5, 1);
      g.fillStyle = '#fbfcff';
      g.beginPath();
      g.arc(bit.x, bit.y, bit.size * (1 - u * 0.4), 0, 6.29);
      g.fill();
      g.globalAlpha = 1;
    },
    drop(bit, u) {
      g.globalAlpha = 1 - part(u, 0.7, 1);
      g.fillStyle = bit.char;
      g.beginPath();
      g.arc(bit.x, bit.y, bit.size, 0, 6.29);
      g.fill();
      g.globalAlpha = 1;
    },
    steam(bit, u) {
      glow(g, bit.x, bit.y, bit.size * (0.5 + u), 's', 0.85 * hump(u));
    },
    glint(bit, u) {
      const size = bit.size * hump(u), slim = size * 0.13;
      if (size < 0.2) return;
      glow(g, bit.x, bit.y, size * 1.5, 'y', 0.75 * hump(u));
      g.fillStyle = '#fffaf0';
      g.beginPath();
      times(8, i => {
        const reach = i % 2 ? slim : size, a = i * Math.PI / 4;
        g.lineTo(bit.x + Math.cos(a) * reach, bit.y + Math.sin(a) * reach);
      });
      g.fill();
    },
    bird(bit, u) {
      const wings = Math.floor((calm ? 0 : bit.age * 9) + bit.seed) % 2;
      stamp(knit(B.BIRD[wings], scene.unit * 0.62), bit.x, bit.y, { flip: Math.sign(bit.vx), size: bit.size, alpha: 1 - part(u, 0.75, 1) });
    },
  };

  function hearts(x, y, many, { spread = 1, lift = 1 } = {}) {
    const { unit } = scene;
    times(many, () => toss('wool', x + any(-3, 3) * unit * spread, y + any(-2, 2) * unit * spread, {
      wool: knit(Math.random() < 0.6 ? B.LOVE : PINK, unit * 0.72), size: any(0.45, scene.wide ? 0.85 : 1),
      vx: any(-9, 9) * unit * spread, vy: -any(9, 17) * unit * lift, drag: 0.7, sway: 5 * unit, turn: any(-0.3, 0.3), spin: any(-0.5, 0.5),
      life: any(1.5, 2.6),
    }));
  }

  function sparks(x, y, many, char, { reach = 1, fall = 14 } = {}) {
    const { unit } = scene;
    times(many, () => {
      const a = any(0, 6.283), speed = any(8, 26) * unit * reach;
      toss('spark', x, y, { char: one(char), vx: Math.cos(a) * speed, vy: Math.sin(a) * speed - 6 * unit, drag: 1.8, fall: fall * unit, size: any(1.2, 2.4) * unit, life: any(0.6, 1.4) });
    });
  }

  function fluff(x, y, many, power = 1) {
    const { unit } = scene;
    times(many, () => toss('fluff', x + any(-1, 1) * unit, y, {
      vx: any(-17, 17) * unit * power, vy: -any(5, 26) * unit * power, fall: 74 * unit, size: any(0.25, 0.75) * unit, life: any(0.45, 0.9),
    }));
  }

  function shell(x, y, more = {}) {
    const { W, wide } = scene, many = wide ? 74 : 50;
    const rays = Array.from({ length: many }, (_, i) => {
      if (more.heart) {
        const a = i / many * 6.283;
        return [Math.sin(a) ** 3, (5 * Math.cos(2 * a) + 2 * Math.cos(3 * a) + Math.cos(4 * a) - 13 * Math.cos(a)) / 16];
      }
      const a = any(0, 6.283), flat = Math.sqrt(1 - any(-1, 1) ** 2);
      return [Math.cos(a) * flat, Math.sin(a) * flat];
    });
    if (shells.length > 14) shells.shift();
    shells.push({ x, y, rays, chars: one(['yo', 'rw', 'pw', 'gy', 'bw', 'vp', 'ry']), reach: clamp(W * any(0.2, 0.26), 60, 230), age: 0, life: 1.8, ...more });
  }

  function boom(later, soft = 1) {
    Music.puff({ pitch: 760, to: 130, seconds: 0.55, volume: 0.5 * soft, later });
    times(6, () => Music.puff({ pitch: any(3000, 6500), seconds: 0.05, volume: 0.09 * soft, later: later + any(0.25, 0.95) }));
    Music.ring([one([12, 14, 16, 19, 21])], { volume: 0.12 * soft, later });
  }

  function sky(pen) {
    pen.globalCompositeOperation = 'lighter';
    for (const { x, y, rays, chars, reach, age, life, from, rise, wish } of shells) {
      if (wish) {
        const u = age / life;
        if (u < 0) continue;
        times(16, i => {
          const at = calm ? 0.55 - i * 0.02 : ease(u) - i * 0.013;
          if (at > 0) glow(pen, x + from[0] * at, y + from[1] * at, (i ? 7 - i * 0.36 : 13) * wish, i > 5 ? 'y' : 'w', hump(u) * (1 - i / 17));
        });
        continue;
      }
      if (age < 0) {
        if (!from || age < -rise || calm) continue;
        const at = 1 + age / rise, up = v => 1 - (1 - v) ** 2;
        times(7, i => {
          const v = up(Math.max(0, at - i * 0.035));
          glow(pen, from[0] + (x - from[0]) * v, from[1] + (y - from[1]) * v, 6.5 - i * 0.6, 'y', 0.9 - i * 0.12);
        });
        continue;
      }
      const u = age / life, t = calm ? 0.55 : age, fade = calm ? hump(u) : Math.min(1, (1 - u) * 2);
      const place = ([rx, ry], when) => {
        const open = 1 - Math.exp(-3.4 * when);
        return [x + rx * reach * open, y + ry * reach * open + reach * 0.13 * when * when];
      };
      glow(pen, x, y, reach * 1.5, chars[0], 0.42 * (1 - u) ** 3);
      [...chars].forEach((char, k) => {
        const mine = rays.filter((_, i) => i % 2 === k), tails = new Path2D();
        for (const ray of mine) {
          tails.moveTo(...place(ray, Math.max(0, t - 0.17)));
          tails.lineTo(...place(ray, t));
        }
        pen.globalAlpha = 0.75 * fade;
        pen.strokeStyle = `rgb(${City.GLOW[char]})`;
        pen.lineWidth = 1.8;
        pen.lineCap = 'round';
        pen.stroke(tails);
        mine.forEach((ray, i) => {
          const twinkle = u > 0.45 && !calm ? 0.55 + 0.45 * Math.sin(age * 34 + i * 2.4) : 1;
          glow(pen, ...place(ray, t), clamp(reach * 0.07, 5, 10), char, fade * twinkle);
        });
      });
    }
    pen.globalAlpha = 1;
    pen.globalCompositeOperation = 'source-over';
  }

  const LIVES = {
    couple(us) {
      const HOLD = 0.3, BACK = 2.3, ALL = 2.95;
      let lean = 0, kissing = false, pop = 0, shove = 0, giggle = 0, snowed = false, next = 0;
      const love = many => hearts(...us.at(1, 17.5), many);
      Object.assign(us, {
        label: 'The two of us',
        draw() {
          if (kissing) {
            put(us.kiss ??= us.wear(B.KISS), { wide: 1 - pop * 0.5, tall: 1 + pop });
            return;
          }
          const him = snowed ? us.snowed ??= us.wear(B.SNOWED) : us;
          put(him, { cols: [0, 17], hinge: [snowed ? 37 : 35, 8], turn: lean + shove });
          put(us, { cols: [17, 99], hinge: [35, 28], turn: -lean, dy: -giggle });
        },
        tap() {
          const now = acts.get(us);
          if (now) {
            if (kissing) {
              now.t = Math.min(now.t, 0.8);
              love(5);
              Music.ring([one([12, 16, 19]), 24], { gap: 0.07, volume: 0.2 });
            }
            return;
          }
          next = 0;
          Music.ring([0, 4], { gap: 0.14, volume: 0.22 });
          play(us, ALL, u => {
            const t = u * ALL, held = kissing;
            kissing = t > HOLD && t < BACK;
            lean = t <= HOLD ? 0.2 * ease(part(t, 0, HOLD)) : t < BACK ? 0.2 : 0.2 * (1 - spring(part(t, BACK, ALL)));
            pop = Math.exp(-6 * (t - HOLD)) * Math.sin((t - HOLD) * 19) * 0.09;
            if (kissing && !held) {
              snowed = false;
              love(calm ? 6 : 9);
              Music.ring([12, 16, 19, 24, 28], { gap: 0.06, volume: 0.24 });
            }
            if (kissing && !calm && t > next + HOLD + 0.3) {
              love(1);
              next = t - HOLD;
            }
          });
        },
        hit(way) {
          if (kissing) return;
          snowed = true;
          play(us.hit, 3.4, u => {
            const t = u * 3.4, shaking = part(t, 2.75, 3.25);
            shove = way * 0.24 * Math.exp(-4.5 * t) * Math.cos(t * 13) + (shaking % 1 ? Math.sin(t * 46) * 0.07 : 0);
            giggle = t < 1.3 ? Math.abs(Math.sin(t * 9.7)) * us.stitch * 1.5 : 0;
            if (shaking > 0.5 && snowed) {
              snowed = false;
              if (!calm) fluff(...us.at(1, 8), 12, 0.8);
            }
            if (u === 1 || calm) shove = giggle = 0;
          });
          Music.ring([7, 4, 12], { gap: 0.09, volume: 0.17, later: 0.12 });
        },
        tease() {
          love(1);
          if (!acts.has(us.hit)) play(us.tease, 0.7, u => { giggle = Math.abs(Math.sin(u * 6.283)) * us.stitch * 1.2; });
        },
      });
    },

    gifts(pile) {
      const BOXES = [
        { cols: [0, 8], lid: 4, hinge: 1, way: -1, inside: B.TEDDY },
        { cols: [8, 14], lid: 5, hinge: 9, way: -1, inside: PINK },
        { cols: [14, 99], lid: 4, hinge: 22, way: 1, inside: B.CAT },
      ].map(box => ({ ...box, mid: (box.cols[0] + Math.min(box.cols[1], 23)) / 2, open: 0, rise: 0, rattle: 0, look: 0 }));
      let turn = 0;
      const rattle = (box, seconds) => play(box, seconds, u => { box.rattle = Math.sin(u * 38) * hump(u) * 0.09; });
      Object.assign(pile, {
        label: 'The presents',
        draw() {
          for (const { cols, lid, hinge, way, mid, inside, open, rise, rattle, look } of BOXES) {
            const [x, brim] = pile.at(lid - 0.5, mid - 0.5);
            if (rise > 0) {
              const toy = knit(inside, pile.stitch * 0.82), high = (toy.foot - toy.above) / scene.dpr;
              above(brim, () => stamp(toy, x, brim + high * (0.62 - rise * 1.02), { turn: Math.sin(look * 7) * 0.12, flip: Math.sin(look * 3.2) < -0.2 ? -1 : 1 }));
            }
            put(pile, { rows: [lid, 99], cols, hinge: [8, mid], turn: rattle });
            put(pile, { rows: [0, lid], cols, hinge: open ? [lid, hinge] : [8, mid], turn: open ? way * open * 1.95 : rattle });
          }
        },
        tap(x) {
          const box = x === undefined ? BOXES[turn++ % 3]
            : BOXES.reduce((best, box) => (Math.abs(pile.at(0, box.mid - 0.5)[0] - x) < Math.abs(pile.at(0, best.mid - 0.5)[0] - x) ? box : best));
          if (box.open) return;
          const spot = pile.at(box.lid - 1, box.mid - 0.5);
          let opened = false;
          Music.ring([-12, -10, -12], { gap: 0.09, volume: 0.2 });
          play(box, 3.3, u => {
            const t = u * 3.3;
            box.rattle = t < 0.36 ? Math.sin(t * 52) * 0.1 : 0;
            box.open = t < 0.36 ? 0 : t < 2.75 ? spring(part(t, 0.36, 1)) : 1 - ease(part(t, 2.75, 3));
            box.rise = t < 2.4 ? spring(part(t, 0.42, 1.2)) * (t > 0.42) : 1 - ease(part(t, 2.4, 2.75));
            box.look = Math.max(0, Math.min(t, 2.4) - 1);
            if (t > 0.36 && !opened) {
              opened = true;
              sparks(...spot, 14, 'yrpw');
              if (box.inside === PINK) hearts(...spot, 12, { lift: 1.2 });
              Music.ring([0, 4, 7, 12], { gap: 0.055, volume: 0.24 });
            }
          });
        },
        tease() {
          const box = one(BOXES);
          if (!box.open) rattle(box, 0.9);
        },
      });
    },

    cumil(man) {
      let down = 0, eyes = 0, hat = 0;
      const [, brim] = man.at(14.5, 0);
      Object.assign(man, {
        label: 'Čumil in his manhole',
        draw() {
          if (!down && !hat) {
            put(man);
            return;
          }
          const hole = man.hole ??= man.wear(B.HOLE);
          if (down) put(hole);
          if (eyes) {
            g.fillStyle = '#fff8e6';
            for (const c of [7.6, 12.4]) {
              const [x, y] = hole.at(2, c + Math.sin(eyes * 4.2) * 1.1);
              const shut = Math.abs(eyes - 0.52) < 0.045 ? 0.12 : 1;
              g.beginPath();
              g.ellipse(x, y, man.stitch * 0.5, man.stitch * 0.62 * shut * Math.min(1, eyes * 9), 0, 0, 6.29);
              g.fill();
            }
          }
          above(brim, () => {
            const dy = down * man.stitch * 14.5;
            put(man.hatless ??= man.wear(HATLESS), { dy });
            put(man.hat ??= man.wear(HAT), { dy: dy - hat * man.stitch * 3, turn: hat * 0.16, hinge: [6, 10.5] });
          });
          put(man, { rows: [15, 99] });
        },
        tap() {
          if (acts.has(man)) return;
          let up = false, wished = false;
          Music.ring([12, 7, 4, 0, -5], { gap: 0.055, volume: 0.2 });
          play(man, 3, u => {
            const t = u * 3;
            down = t < 1.35 ? ease(part(t, 0, 0.3)) : Math.max(-0.05, 1 - spring(part(t, 1.35, 1.95)));
            eyes = t < 1.35 ? part(t, 0.42, 1.35) : 0;
            hat = hump(part(t, 1.95, 2.75));
            if (t > 1.35 && !up) {
              up = true;
              fluff(...man.at(14, 10), 8, 0.7);
              Music.ring([0, 7, 12], { gap: 0.05, volume: 0.2 });
            }
            if (t > 2.05 && !wished) {
              wished = true;
              const { W, H, wide } = scene;
              sparks(...man.at(1, 10), 16, 'yyw', { fall: -7, reach: 0.8 });
              shells.push({ x: W * any(0.02, 0.2), y: H * any(0.05, 0.12), from: [W * any(0.6, 0.75), H * any(0.12, 0.2)], age: -0.15, life: 1.15, wish: wide ? 1.5 : 1 });
              Music.ring([12, 16, 19, 24, 28, 31], { gap: 0.075, volume: 0.17 });
            }
            if (u === 1) down = eyes = hat = 0;
          }, 0.78);
        },
        tease() {
          if (!acts.has(man)) play(man, 0.8, u => { hat = u === 1 ? 0 : hump(u) * 0.8; });
        },
      });
    },

    knight(him) {
      let round = 0, bow = 0;
      Object.assign(him, {
        label: 'The knight on the fountain',
        draw() {
          if (round || bow) {
            put(him.basin ??= him.wear(BASIN));
            put(him.statue ??= him.wear(STATUE), { hinge: [17, 12.5], wide: Math.cos(round * 6.283), turn: bow * 0.42 });
          } else put(him);
          g.globalCompositeOperation = 'lighter';
          glow(g, ...him.at(26, 12), him.stitch * 17, 'y', 0.2);
          g.globalCompositeOperation = 'source-over';
        },
        tap() {
          if (acts.has(him)) return;
          let last = 0;
          Music.ring([-5, 2, 7], { gap: 0.16, volume: 0.12, bell: true });
          Music.ring([7, 7, 12], { gap: 0.15, volume: 0.2, later: 1.5 });
          play(him, 3.3, u => {
            const t = u * 3.3, { unit } = scene;
            round = ease(part(t, 0.05, 1.35)) % 1;
            bow = t < 2.3 ? ease(part(t, 1.5, 1.85)) : 1 - spring(part(t, 2.3, 3.1));
            if (t < 2.4 && t > last && !calm) {
              last = t + 0.035;
              for (const [r, c, way] of [[26, 4, -1], [26, 21, 1], [26, 8, -0.4], [26, 17, 0.4]]) {
                toss('drop', ...him.at(r, c), { char: one(['#cfe0ff', '#ffffff', '#a9c4f5']), vx: way * any(5, 13) * unit, vy: -any(13, 21) * unit, fall: 62 * unit, size: any(0.16, 0.4) * unit, life: any(0.5, 0.75) });
              }
            }
          }, 0.6);
        },
      });
    },

    sign(post) {
      let sway = 0;
      Object.assign(post, {
        label: 'The sign next to Čumil',
        draw() { put(post, { turn: sway }); },
        tap() {
          Music.ring([4, 0, 4, 0], { gap: 0.09, volume: 0.17 });
          play(post, 1.6, u => { sway = u === 1 || calm ? 0 : 0.34 * Math.exp(-u * 4.5) * Math.sin(u * 21); });
          fluff(post.x, post.y, 6, 0.6);
          scene.things.find(({ name }) => name === 'cumil')?.tap();
        },
      });
    },

    clock(tower) {
      let spin = 0;
      const ring = () => {
        if (acts.has(tower)) return;
        const { unit } = scene;
        times(3, i => Music.ring([tower.high ? -12 : -17], { bell: true, volume: 0.42, later: i * 0.85 }));
        times(scene.wide ? 7 : 5, () => {
          const way = one([-1, 1]);
          toss('bird', ...tower.at(any(9, 16), any(3, 15)), { vx: way * any(13, 30) * unit, vy: -any(14, 27) * unit, fall: 8 * unit, drag: 0.35, sway: 4 * unit, size: any(0.8, 1.1), life: any(2, 3), age: -any(0, 0.3) });
        });
        play(tower, 2.7, u => { spin = u === 1 || calm ? 0 : ease(u); });
      };
      Object.assign(tower, {
        label: tower.high ? 'The clock on Michael’s Gate' : 'The clock on the Old Town Hall',
        draw() { if (spin) City.paintClock(g, ...tower.face, spin); },
        tap(x, y) {
          const near = tower.panes.find(pane => pane.y > tower.face[1] + tower.face[2] && pane.far(x, y) < 3);
          if (near) light(near); else ring();
        },
      });
    },

    tree(tree) {
      Object.assign(tree, {
        label: 'The tree',
        tap(x = tree.x, y = tree.top + tree.box[3] * 0.6) {
          const wave = City.ripple(x, y);
          Music.ring([0, 4, 7, 9, 12, 16, 19, 21, 24], { gap: 0.075, volume: 0.2 });
          if (calm) wave.spread(wave.seconds);
          else play(tree, wave.seconds, u => wave.spread(u * wave.seconds));
        },
      });
    },

    heart(top) {
      const thump = (t, at) => Math.exp(-(((t - at) / 0.085) ** 2));
      Object.assign(top, {
        label: 'The heart on top of the tree',
        tap() {
          const [x, y] = top.at(3.5, 5);
          hearts(x, y, calm ? 5 : 8, { spread: 1.7, lift: 0.75 });
          sparks(x, y, 20, 'yyop', { reach: 1.5, fall: 24 });
          Music.ring([0, 7], { volume: 0.3 });
          Music.ring([4, 12], { volume: 0.26, later: 0.27 });
          Music.ring([16, 19, 24], { gap: 0.08, volume: 0.16, later: 0.42 });
          if (!calm) play(top, 1.1, u => City.beat(u === 1 ? 1 : 1 + 0.3 * thump(u * 1.1, 0.13) + 0.24 * thump(u * 1.1, 0.42)));
        },
      });
    },

    castle(castle) {
      const [left, , wide] = castle.box;
      Object.assign(castle, {
        label: 'The castle',
        tap() {
          if (shells.length > 8) return;
          const { W, H, tall } = scene, roof = H - tall + castle.top + castle.box[3] * 0.3, sky = scene.wide ? W * 0.3 : W * 0.4;
          const middle = clamp(left + wide / 2, sky + 20, W - sky - 20);
          times(6, i => {
            const last = i === 5, rise = 0.62, later = i * 0.4 + rise + (last ? 0.25 : 0);
            const x = last ? middle : middle + ((i * 0.618 % 1) * 2 - 1) * sky, y = roof * (last ? 0.36 : any(0.16, 0.62));
            shell(x, y, { from: [left + wide * any(0.25, 0.75), roof], rise, age: -later, heart: last, ...(last && { chars: 'rp', reach: clamp(W * 0.3, 90, 230), life: 2.4 }) });
            boom(later, last ? 1 : 0.7);
          });
        },
      });
    },

    punch(stall) {
      let up = 0, gap = 1, t = 0;
      const [, counter] = stall.at(22.5, 0);
      Object.assign(stall, {
        label: 'The stall with the punch',
        draw() {
          if (!up) return;
          const mug = knit(B.MUG, stall.stitch * 1.1), size = stall.stitch * 1.1;
          above(counter, () => {
            for (const side of [-1, 1]) {
              const [x, y] = stall.at(15.5 + (1 - up) * 13 - gap * 1.5, 16);
              stamp(mug, x + side * size * (4.4 + gap * 3.4), y, { flip: side, turn: side * (0.28 * gap - 0.2) });
            }
          });
        },
        tap() {
          if (acts.has(stall)) return;
          let clinks = 0, steam = 0;
          play(stall, 2.9, u => {
            t = u * 2.9;
            up = u === 1 ? 0 : t < 2.4 ? spring(part(t, 0, 0.75)) : 1 - ease(part(t, 2.4, 2.8));
            gap = t < 1.55 ? Math.abs(Math.cos(part(t, 0.45, 1.55) * 6.283)) ** 0.7 : 1;
            const due = t > 0.72 ? (t > 1.27 ? 2 : 1) : 0;
            const { unit } = scene, [x, y] = stall.at(12, 16);
            if (due > clinks) {
              clinks = due;
              Music.ring([31, 36], { volume: 0.2, gap: 0.015 });
              times(7, () => toss('drop', x, y, { char: one(['#d94a3a', '#f08a4a', '#fff3e0']), vx: any(-10, 10) * unit, vy: -any(9, 20) * unit, fall: 60 * unit, size: any(0.2, 0.42) * unit, life: 0.6 }));
            }
            if (t > steam && t < 2.3) {
              steam = t + (calm ? 9 : 0.09);
              toss('steam', x + any(-6, 6) * stall.stitch, y - unit * 2, { vy: -any(9, 15) * unit, sway: 5 * unit, size: any(4, 7) * unit, life: any(1, 1.7) });
            }
          }, 0.252);
        },
      });
    },

    lokse(stall) {
      let high = 0, flips = 0;
      const [middle, counter] = stall.at(22.5, 16);
      Object.assign(stall, {
        label: 'The stall with the lokše',
        draw() {
          if (!high) return;
          const cake = knit(B.LOKSA, stall.stitch * 1.15), turn = Math.cos(flips);
          above(counter, () => stamp(cake, middle, counter + stall.stitch * (5 - high * 35), { squash: Math.sign(turn) * Math.max(0.16, Math.abs(turn)), turn: Math.sin(flips * 0.5) * 0.16 }));
        },
        tap() {
          if (acts.has(stall)) return;
          const { unit } = scene;
          Music.ring([0, 2, 4, 7, 9, 12], { gap: 0.09, volume: 0.18 });
          Music.ring([9, 7, 4, 0], { gap: 0.1, volume: 0.18, later: 0.85 });
          times(5, () => toss('steam', middle + any(-7, 7) * stall.stitch, counter - unit * 2, { vy: -any(6, 12) * unit, sway: 4 * unit, size: any(3, 5) * unit, life: any(0.9, 1.5) }));
          play(stall, 1.75, u => {
            high = u === 1 ? 0 : hump(u) || 0.001;
            flips = u * 6.283 * 3;
          });
        },
      });
    },

    hut(hut) {
      Object.assign(hut, {
        label: 'A stall with gingerbread',
        tap() {
          const { unit, snow, W } = scene;
          Music.ring([0, 4, 7, 9, 12], { gap: 0.06, volume: 0.2 });
          const inwards = hut.x < W * 0.12 ? 1 : hut.x > W * 0.88 ? -1 : 0;
          times(7, i => toss('wool', ...hut.at(12, 9), {
            wool: knit(B.COOKIE, unit * 0.62), size: any(0.75, 1.1), vx: (any(-11, 11) + inwards * any(6, 16)) * unit, vy: -any(26, 40) * unit, fall: 72 * unit,
            turn: any(-0.4, 0.4), spin: any(-1.3, 1.3), floor: hut.y + snow * any(0.08, 0.34), life: any(1.7, 2.3), age: -i * 0.07,
          }));
        },
      });
    },

    lamp(lamp) {
      let dark = 0, flash = 0;
      Object.assign(lamp, {
        label: 'The street lamps',
        draw() {
          const [x, y] = lamp.at(4, 3);
          if (dark) {
            glow(g, x, y, lamp.stitch * 13, 'n', dark);
            glow(g, x, y, lamp.stitch * 6, 'n', dark);
          }
          if (flash) glow(g, x, y, lamp.stitch * 22, 'y', flash);
        },
        blink(wait, note) {
          if (acts.has(lamp)) return;
          Music.ring([note], { volume: 0.16, later: wait });
          Music.ring([note + 12], { volume: 0.16, later: wait + 1.1 });
          play(lamp, wait + 1.9, u => {
            const t = u * (wait + 1.9) - wait;
            dark = t < 0 || u === 1 ? 0 : t < 0.18 ? Number(Math.sin(t * 70) > 0) : t < 1.1 ? 1 : 0;
            flash = u === 1 ? 0 : (1 - part(t, 1.1, 1.9)) * (t > 1.1) * 0.9;
          });
        },
        tap() {
          const row = scene.things.filter(({ name }) => name === 'lamp');
          row.forEach(other => other.blink(Math.abs(other.x - lamp.x) / scene.W * 1.7, [7, 4, 0, -5][row.indexOf(other)] ?? 0));
        },
      });
    },

    house(house) {
      house.tap = (x, y) => {
        const seen = house.panes.filter(({ x, y, w, h }) => [[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]]
          .every(([i, j]) => scene.things.find(thing => thing.has(x + i * w * 0.4, y + j * h * 0.4)) === house));
        if (seen.length) light(seen.reduce((best, pane) => (pane.far(x, y) < best.far(x, y) ? pane : best)));
        else toss('glint', x, y, { size: scene.unit * 3, life: 0.7 });
      };
    },

    snow(ground) {
      ground.tap = (x, y) => {
        const us = scene.things.find(({ name }) => name === 'couple'), [tx, ty] = us.at(6, 8.5);
        const far = Math.hypot(tx - x, ty - y);
        fluff(x, y, 7, 0.55);
        Music.puff({ pitch: 1500, to: 500, seconds: 0.16, volume: 0.3 });
        balls.push({ x, y, tx, ty, us, arc: Math.max(scene.unit * 13, far * 0.3), t: 0, seconds: calm ? 0.01 : clamp(far / (scene.unit * 150), 0.42, 0.8) });
      };
    },
  };

  const SCALE = [-12, -10, -8, -5, -3, 0, 2, 4, 7, 9, 12];

  function light(pane) {
    const on = pane.flip();
    Music.ring([SCALE[Math.floor(clamp(pane.x / scene.W, 0, 0.99) * SCALE.length)] + (on ? 12 : 0)], { volume: 0.26 });
    if (on) toss('spark', pane.x, pane.y, { char: 'y', size: scene.unit * 5, life: 0.4 });
  }

  function snowball() {
    if (snowball.unit === scene.unit) return snowball.wool;
    const r = scene.unit * 1.9 * scene.dpr, size = Math.ceil(r * 2.4);
    snowball.unit = scene.unit;
    snowball.wool = Object.assign(document.createElement('canvas'), { width: size, height: size });
    Wool.pompom(snowball.wool.getContext('2d'), size / 2, size / 2, r, Patterns.WHITE, 5);
    return Object.assign(snowball.wool, { above: 0, foot: size });
  }

  function fly(ball, dt) {
    ball.t += dt;
    if (ball.t < ball.seconds) return true;
    fluff(ball.tx, ball.ty, 18, 1);
    Music.puff({ pitch: 1100, to: 260, seconds: 0.22, volume: 0.45 });
    ball.us.hit(Math.sign(ball.tx - ball.x) || 1);
    return false;
  }

  function landing(x) {
    const { unit, W, things } = scene, { left, width } = document.getElementById('ball').getBoundingClientRect();
    const [middle, radius] = [left + width / 2, document.querySelector('.ball-yarn').offsetWidth / 2];
    const taken = [[middle - radius, middle + radius]];
    for (const { name, box } of things) if (name === 'couple' || name === 'cumil') taken.push([box[0], box[0] + box[2]]);
    const edges = taken.flatMap(([from, to]) => [from - unit * 4.5, to + unit * 4.5]);
    const free = at => at > unit * 6 && at < W - unit * 6 && taken.every(([from, to]) => at < from - unit * 4 || at > to + unit * 4);
    return [x, ...edges].filter(free).sort((a, b) => Math.abs(a - x) - Math.abs(b - x))[0] ?? x;
  }

  function parcel({ x, y, way }) {
    const { unit, W, street, snow } = scene, top = canvas.getBoundingClientRect().top;
    const ground = street + snow * any(0.46, 0.54), goal = landing(clamp(x + way * unit * 9, unit * 7, W - unit * 7));
    const wool = one(PARCELS);
    if (parcels.length > 3) parcels.shift();
    parcels.push({
      x: calm ? goal : clamp(x, unit * 6, W - unit * 6), y: ground, goal, high: calm ? 0 : Math.max(0, ground - (y - top)), age: 0, landed: calm ? 0.01 : 0,
      draw() {
        const { x, y, high, age, landed } = this, box = knit(wool, unit * 0.86), chute = knit(B.CHUTE, unit * 0.86);
        const swing = landed ? 0 : Math.sin(age * 2.7) * 0.2, folded = part(landed, 0, 0.45), half = (box.foot - box.above) / scene.dpr / 2;
        if (landed > 8) g.globalAlpha = 1 - part(landed, 8, 9);
        if (folded < 1) {
          const open = calm ? 1 : spring(part(age, 0.3, 1)), rope = unit * (3 + 7.5 * open);
          g.save();
          g.translate(x, y - high - half - rope);
          g.rotate(swing);
          g.strokeStyle = '#f3e6cf';
          g.lineWidth = Math.max(0.7, unit * 0.16);
          g.globalAlpha = (1 - folded) * Math.min(1, open);
          g.beginPath();
          for (const end of [-5, 0, 5]) {
            g.moveTo(end * unit * open, unit * 2);
            g.lineTo(0, rope - half);
          }
          g.stroke();
          if (open) stamp(chute, 0, folded * unit * 7, { size: 0.2 + 0.8 * open, squash: 1 - folded * 0.7, alpha: 1 - folded });
          if (!landed) stamp(box, 0, rope, { size: calm ? 1 : Math.min(1, 0.4 + age * 3) });
          g.restore();
        }
        if (landed) {
          const squash = 1 - 0.3 * Math.exp(-landed * 7) * Math.cos(landed * 20);
          stamp(box, x, y - half * squash, { squash, alpha: 1 - part(landed, 8, 9) });
        }
        g.globalAlpha = 1;
      },
      has(px, py) {
        const middle = this.y - this.high - unit * 3;
        return Math.abs(px - this.x) < unit * 7 && py < middle + unit * 5 && py > middle - unit * (this.landed ? 6 : 15);
      },
      tap() {
        const y = this.y - this.high - unit * 3;
        parcels = parcels.filter(other => other !== this);
        hearts(this.x, y, 9);
        sparks(this.x, y, 16, 'yrpgw');
        Music.ring([7, 12, 16, 19, 24], { gap: 0.05, volume: 0.22 });
      },
    });
    City.cheer();
    times(5, i => {
      Music.puff({ pitch: 8200, to: 7600, seconds: 0.09, volume: 0.13, later: i * 0.13 });
      Music.ring([one([29, 31, 34, 36])], { volume: 0.05, later: i * 0.13 });
    });
  }

  function sink(box, dt) {
    box.age += dt;
    if (box.landed) {
      box.landed += dt;
      return box.landed < 9;
    }
    box.high -= scene.unit * (14 + 12 * Math.min(1, box.age)) * dt;
    box.x += (box.goal - box.x) * (1 - Math.exp(-1.7 * dt)) + Math.cos(box.age * 2.7) * scene.unit * 2 * dt;
    if (box.high <= 0) {
      box.high = 0;
      box.landed = 0.001;
      fluff(box.x, box.y, 10, 0.7);
      Music.ring([-12, 0], { gap: 0.05, volume: 0.2 });
    }
    return true;
  }

  const PADDING = { cumil: 10, sign: 6, couple: 8, gifts: 8, heart: 10, knight: 4, lamp: 8, hut: 6 };

  function find(x, y) {
    const box = parcels.find(box => box.has(x, y));
    if (box) return box;
    const hit = scene.things.find(thing => thing.has(x, y));
    if (hit && hit.name in PADDING) return hit;
    return scene.things.find(({ name, box: [left, top, wide, high] }) =>
      Math.hypot(Math.max(left - x, 0, x - left - wide), Math.max(top - y, 0, y - top - high)) < PADDING[name]) ?? hit;
  }

  function look(x, y) {
    const thing = find(x, y - canvas.getBoundingClientRect().top), santa = City.santaAt(x, y);
    return santa && (!thing || !scene.wide) ? { tap: () => parcel(santa) } : thing;
  }

  const tried = new Set();
  let idle = 0, patience = 2.6;

  function tap(x, y) {
    if (!scene) return;
    const thing = look(x, y), high = y - canvas.getBoundingClientRect().top;
    idle = 0;
    patience = 9;
    tried.add(thing?.name);
    if (thing) thing.tap(x, high);
    else {
      shell(x, y);
      boom(0, 0.8);
    }
    if (thing && thing.name !== 'house') times(3, () => toss('spark', x, high, { char: 'y', vx: any(-14, 14) * scene.unit, vy: any(-14, 14) * scene.unit, drag: 3, size: scene.unit * any(1, 2), life: 0.4 }));
    navigator.vibrate?.(8);
    stale = true;
  }

  const over = (x, y) => !!scene && !!look(x, y);

  const TOUR = ['couple', 'gifts', 'tree', 'cumil', 'clock', 'castle', 'punch', 'heart', 'knight', 'lokse', 'hut', 'lamp'];

  function hint(dt) {
    idle += dt;
    if (idle < patience) return;
    idle = 0;
    patience = Math.min(14, patience + 1.4);
    const name = TOUR.find(name => !tried.has(name) && scene.things.some(thing => thing.name === name));
    if (!name) return;
    const thing = scene.things.find(thing => thing.name === name), [left, top, wide, high] = thing.box;
    TOUR.push(TOUR.splice(TOUR.indexOf(name), 1)[0]);
    thing.tease?.();
    for (let i = 0, made = 0; i < 60 && made < 3; i++) {
      const x = left + any(0.1, 0.9) * wide, y = top + any(0.05, 0.8) * high;
      if (x < 12 || x > scene.W - 12 || find(x, y) !== thing) continue;
      toss('glint', x, y, { size: clamp(scene.unit * any(2.6, 4), 10, 24), life: any(0.8, 1.1), age: -made++ * 0.24 });
    }
  }

  function paint() {
    g.clearRect(0, 0, scene.W, scene.tall);
    for (const { x, chars, age, life } of shells) {
      if (!chars || age < 0) continue;
      g.save();
      g.translate(x, scene.street + scene.snow * 0.45);
      g.scale(1, 0.2);
      glow(g, 0, 0, scene.W * (scene.wide ? 0.3 : 0.6), chars[0], 0.45 * (calm ? hump(age / life) : Math.max(0, 1 - age / life * 1.5) ** 2));
      g.restore();
    }
    for (const player of [...players, ...parcels].sort((a, b) => a.y - b.y)) player.draw();
    for (const bit of bits) if (bit.age >= 0) LOOKS[bit.look](bit, Math.min(1, bit.age / bit.life));
    for (const { x, y, tx, ty, arc, t, seconds } of balls) {
      const u = t / seconds;
      stamp(snowball(), x + (tx - x) * u, y + (ty - y) * u - arc * 4 * u * (1 - u), { turn: t * 13 });
    }
  }

  function run(dt, awake) {
    if (!scene) return false;
    if (awake && !calm) hint(dt);
    const lively = acts.size + bits.length + balls.length + parcels.length + shells.length > 0;
    for (const [who, act] of acts) {
      act.t += dt;
      const u = Math.min(1, act.t / act.seconds);
      act.step(calm && u < 1 ? act.still : u);
      if (u === 1 && acts.get(who) === act) acts.delete(who);
    }
    for (const bit of bits) {
      if (bit.age >= 0 && !calm) move(bit, dt);
      bit.age += dt;
    }
    bits = bits.filter(bit => bit.age < bit.life);
    balls = balls.filter(ball => fly(ball, dt));
    parcels = parcels.filter(box => sink(box, dt));
    if (lively || stale) paint();
    stale = lively;

    const lit = shells.length > 0;
    for (const shell of shells) shell.age += dt;
    shells = shells.filter(shell => shell.age < shell.life);
    return lit;
  }

  function set(next) {
    scene = next;
    canvas.width = Math.ceil(scene.W * scene.dpr);
    canvas.height = Math.ceil(scene.tall * scene.dpr);
    Object.assign(canvas.style, { width: scene.W + 'px', height: scene.tall + 'px' });
    g.scale(scene.dpr, scene.dpr);
    acts.clear();
    bits = [];
    balls = [];
    parcels = [];
    for (const thing of scene.things) LIVES[thing.name](thing);
    players = scene.things.filter(thing => thing.draw);
    paint();

    Object.assign(spots.style, { height: scene.tall + 'px' });
    const named = scene.things.filter(({ label }, i, all) => label && all.findIndex(other => other.label === label) === i);
    spots.replaceChildren(...named.reverse().map(thing => {
      const button = document.createElement('button'), [left, top, wide, high] = thing.box;
      button.type = 'button';
      button.setAttribute('aria-label', thing.label);
      Object.assign(button.style, { left: left + 'px', top: top + 'px', width: wide + 'px', height: high + 'px' });
      button.addEventListener('click', () => {
        tried.add(thing.name);
        thing.tap();
        stale = true;
      });
      return button;
    }));
  }

  return { set, tap, over, run, sky };
})();
