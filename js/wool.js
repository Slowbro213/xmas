const Wool = (() => {
  const SQUASH = 0.84;

  const YARNS = [
    [[96, 10, 26],    [150, 18, 40],   [198, 32, 54],   [236, 92, 104]],
    [[186, 168, 150], [218, 206, 190], [248, 243, 233], [255, 254, 250]],
    [[10, 42, 34],    [18, 68, 54],    [30, 98, 78],    [88, 152, 128]],
    [[164, 82, 98],   [216, 130, 146], [245, 173, 185], [255, 216, 222]],
  ];
  const SHADE = [[74, 0, 24], [196, 168, 150], [2, 26, 28], [178, 84, 104]];

  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const rgb = (c, alpha = 1) => `rgba(${c.map(Math.round).join(',')},${alpha})`;

  function dye(colour) {
    const night = [16, 20, 54];
    YARNS.push([mix(colour, night, 0.58), mix(colour, night, 0.28), colour, mix(colour, [255, 244, 224], 0.36)]);
    SHADE.push(mix(colour, night, 0.8));
    return YARNS.length - 1;
  }

  const LEVELS = 15;
  function lit(colour, level) {
    const f = level / (LEVELS - 1) * 2 - 1;
    return YARNS[colour].map(c =>
      (f < 0 ? mix(c, SHADE[colour], -f * 0.5) : mix(c, [255, 246, 236], f * 0.14)));
  }

  function scatter(a, b) {
    const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return n - Math.floor(n);
  }

  const curve = (p, t) => {
    const u = 1 - t;
    return [0, 1].map(i =>
      u * u * u * p[0][i] + 3 * u * u * t * p[1][i] + 3 * u * t * t * p[2][i] + t * t * t * p[3][i]);
  };

  function tube(g, points, widths, yarn, detail) {
    const outline = (scale, dx, dy) => {
      const left = [], right = [];
      points.forEach((p, i) => {
        const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)];
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        const nx = -(b[1] - a[1]) / len, ny = (b[0] - a[0]) / len;
        const w = widths[i] * scale / 2;
        left.push([p[0] + nx * w + dx, p[1] + ny * w + dy]);
        right.unshift([p[0] - nx * w + dx, p[1] - ny * w + dy]);
      });
      const path = new Path2D();
      const ring = left.concat(right);
      ring.forEach((p, i) => {
        const q = ring[(i + 1) % ring.length];
        const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
        if (i === 0) path.moveTo(mx, my);
        else path.quadraticCurveTo(p[0], p[1], mx, my);
      });
      path.closePath();
      return path;
    };

    const thick = Math.max(...widths);
    const steps = 7;
    for (let k = 0; k <= steps; k++) {
      const u = k / steps;
      const c = u < 0.5 ? mix(yarn[1], yarn[2], u * 2) : mix(yarn[2], yarn[3], (u - 0.5) * 1.7);
      g.fillStyle = rgb(c);
      g.fill(outline(1 - u * 0.82, -u * thick * 0.13, -u * thick * 0.1));
    }
    if (!detail) return;

    g.save();
    g.clip(outline(0.98, 0, 0));
    g.lineWidth = Math.max(0.7, thick * 0.075);
    const twists = 6;
    for (let i = 0; i < twists; i++) {
      const at = (i + detail.phase) / twists * (points.length - 1);
      const p = points[Math.min(points.length - 1, Math.floor(at))];
      const q = points[Math.min(points.length - 1, Math.floor(at) + 2)];
      const len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      const tx = (q[0] - p[0]) / len, ty = (q[1] - p[1]) / len;
      const s = thick * 0.6, k = thick * 0.42;
      for (const [colour, off] of [[rgb(yarn[0], 0.34), 0], [rgb(yarn[3], 0.4), thick * 0.13]]) {
        g.strokeStyle = colour;
        g.beginPath();
        g.moveTo(p[0] - ty * s - tx * k + tx * off, p[1] + tx * s - ty * k + ty * off);
        g.lineTo(p[0] + ty * s + tx * k + tx * off, p[1] - tx * s + ty * k + ty * off);
        g.stroke();
      }
    }
    g.restore();
  }

  const between = (from, to, t) => from + (to - from) * t;
  const LEG = [[0.49, 1.34], [0.36, 1.04], [0.07, 0.46], [0.235, -0.24]];
  const LEG_WIDTH = [0.16, 0.36, 0.47, 0.5, 0.47, 0.38];
  const HEAD = [[0.2, -0.12], [0.2, -0.86], [0.8, -0.86], [0.8, -0.12]];
  const BUMP = [[0.02, 0.98], [0.12, 0.12], [0.88, 0.12], [0.98, 0.98]];

  function along(line, widths, cw, ch, flip) {
    const n = 14;
    const points = [], sizes = [];
    for (let i = 0; i <= n; i++) {
      const [x, y] = curve(line, i / n);
      points.push([(flip ? 1 - x : x) * cw, y * ch]);
      const at = i / n * (widths.length - 1), k = Math.min(widths.length - 2, Math.floor(at));
      sizes.push(between(widths[k], widths[k + 1], at - k) * cw);
    }
    return [points, sizes];
  }

  function kit(cw) {
    const ch = Math.round(cw * SQUASH);
    const above = Math.ceil(ch * 1.05);
    const height = above + Math.ceil(ch * 1.6);
    const VARIANTS = 4;
    const cache = new Map();

    function sprite(kind, colour, level, variant) {
      if (cw < 13) variant = 0;
      const key = `${kind} ${colour} ${level} ${variant}`;
      let canvas = cache.get(key);
      if (canvas) return canvas;

      canvas = document.createElement('canvas');
      canvas.width = cw;
      canvas.height = height;
      const g = canvas.getContext('2d');
      const yarn = lit(colour, level);
      const detail = cw >= 13 ? { phase: variant / VARIANTS } : null;
      g.translate(0, above);
      g.lineCap = 'round';

      if (kind === 'chain') {
        g.save();
        g.translate(cw / 2, -ch * 0.36);
        g.rotate(-Math.PI / 2);
        g.translate(-ch * 0.5, -cw * 0.52);
        for (const flip of [false, true]) {
          const [points, sizes] = along(LEG, LEG_WIDTH, ch, cw * 0.86, flip);
          tube(g, points, sizes, yarn, detail);
        }
        g.restore();
      } else if (kind === 'purl') {
        const [points, sizes] = along(BUMP, [0.34, 0.46, 0.5, 0.46, 0.34], cw, ch, false);
        tube(g, points, sizes, yarn, detail);
      } else {
        if (kind === 'loop') {
          const [points, sizes] = along(HEAD, [0.3, 0.3, 0.3], cw, ch, false);
          tube(g, points, sizes, yarn, null);
        }
        for (const flip of [false, true]) {
          const [points, sizes] = along(LEG, LEG_WIDTH, cw, ch, flip);
          tube(g, points, sizes, yarn, detail);
        }
      }

      if (detail) {
        g.lineWidth = Math.max(0.5, cw * 0.022);
        g.strokeStyle = rgb(yarn[3], 0.4);
        for (let i = 0; i < 3; i++) {
          const x = scatter(variant + i * 7, colour + 3) * cw;
          const y = scatter(variant + 11, i * 5 + colour) * ch;
          g.beginPath();
          g.moveTo(x, y);
          g.quadraticCurveTo(x + cw * 0.2, y - ch * 0.25, x + cw * (scatter(i, variant) - 0.3) * 0.7, y - ch * 0.42);
          g.stroke();
        }
      }
      cache.set(key, canvas);
      return canvas;
    }

    const gaps = new Map();
    function gap(colour, level) {
      const key = colour * LEVELS + level;
      if (!gaps.has(key)) gaps.set(key, rgb(lit(colour, level)[0]));
      return gaps.get(key);
    }

    return { cw, ch, above, height, VARIANTS, sprite, gap };
  }

  const kits = new Map();

  function patch(drawing, yarns, cw, light = () => 0.5) {
    if (!kits.has(cw)) kits.set(cw, kit(cw));
    const tools = kits.get(cw), { ch, above } = tools;
    const cols = drawing[0].length, rows = drawing.length;
    const canvas = document.createElement('canvas');
    canvas.width = cols * cw;
    canvas.height = above + rows * ch + Math.ceil(ch * 0.6);
    const g = canvas.getContext('2d');
    const each = work => {
      for (let r = rows - 1; r >= 0; r--) {
        for (let c = 0; c < cols; c++) {
          const char = drawing[r][c], yarn = yarns[char];
          if (yarn !== undefined) work(yarn, Math.round(clamp(light(r, c, char)) * (LEVELS - 1) / 2) * 2, r, c);
        }
      }
    };
    each((yarn, level, r, c) => {
      g.fillStyle = tools.gap(yarn, level);
      g.fillRect(c * cw, above + r * ch, cw, ch);
    });
    each((yarn, level, r, c) => {
      g.drawImage(tools.sprite('stitch', yarn, level, (r * 3 + c) % tools.VARIANTS), c * cw, r * ch);
    });
    return Object.assign(canvas, { cw, ch, above, foot: above + rows * ch });
  }

  function strand(g, points, width, colour, flow = 0, shadow = 0.2) {
    if (points.length < 2) return;
    const yarn = YARNS[colour];
    const path = new Path2D();
    path.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length - 1; i++) {
      const mx = (points[i][0] + points[i + 1][0]) / 2, my = (points[i][1] + points[i + 1][1]) / 2;
      path.quadraticCurveTo(points[i][0], points[i][1], mx, my);
    }
    const last = points[points.length - 1];
    path.lineTo(last[0], last[1]);

    g.lineCap = g.lineJoin = 'round';
    if (shadow) {
      g.save();
      g.translate(width * 0.35, width * 0.8);
      g.strokeStyle = `rgba(50,8,18,${shadow})`;
      g.lineWidth = width * 1.15;
      g.stroke(path);
      g.restore();
    }
    g.strokeStyle = rgb(mix(yarn[0], yarn[1], 0.5));
    g.lineWidth = width;
    g.stroke(path);
    g.strokeStyle = rgb(yarn[2]);
    g.lineWidth = width * 0.76;
    g.stroke(path);

    const step = width * 0.72;
    const dark = new Path2D(), light = new Path2D();
    let carry = ((flow % step) + step) % step;
    for (let i = 1; i < points.length; i++) {
      const [ax, ay] = points[i - 1], [bx, by] = points[i];
      const len = Math.hypot(bx - ax, by - ay);
      if (!len) continue;
      const tx = (bx - ax) / len, ty = (by - ay) / len;
      for (; carry < len; carry += step) {
        const x = ax + tx * carry, y = ay + ty * carry;
        const s = width * 0.36, k = width * 0.3;
        dark.moveTo(x - ty * s - tx * k, y + tx * s - ty * k);
        dark.lineTo(x + ty * s + tx * k, y - tx * s + ty * k);
        const lx = x + tx * step * 0.42, ly = y + ty * step * 0.42;
        light.moveTo(lx - ty * s * 0.5 - tx * k * 0.5, ly + tx * s * 0.5 - ty * k * 0.5);
        light.lineTo(lx + ty * s * 0.7 + tx * k * 0.7, ly - tx * s * 0.7 + ty * k * 0.7);
      }
      carry -= len;
    }
    g.lineCap = 'butt';
    g.lineWidth = Math.max(0.5, width * 0.13);
    g.strokeStyle = rgb(yarn[0], 0.55);
    g.stroke(dark);
    g.lineWidth = Math.max(0.5, width * 0.2);
    g.strokeStyle = rgb(yarn[3], 0.75);
    g.stroke(light);
  }

  function ball(canvas, radius, dpr) {
    const size = Math.ceil(radius * 2 * dpr);
    canvas.width = canvas.height = size;
    const g = canvas.getContext('2d');
    const R = size / 2;
    const thick = R * 0.13;
    let u, v, n, offset = 1, seed = 1;

    const random = () => scatter(seed++, 17);

    function turn() {
      const a = random() * Math.PI * 2, z = random() * 1.5 - 0.75;
      const s = Math.sqrt(1 - z * z);
      n = [Math.cos(a) * s, Math.sin(a) * s, z];
      const h = Math.abs(n[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
      u = cross(n, h);
      const len = Math.hypot(...u);
      u = u.map(x => x / len);
      v = cross(n, u);
      offset = -0.42 + random() * 0.2;
    }

    const cross = (a, b) =>
      [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

    function wind(colour, turns = 1) {
      const yarn = YARNS[colour];
      g.save();
      g.beginPath();
      g.arc(R, R, R - 0.5, 0, Math.PI * 2);
      g.clip();
      g.lineCap = 'butt';
      for (let i = 0; i < turns; i++) {
        if (offset > 0.46) turn();
        const around = Math.sqrt(1 - offset * offset);
        const path = new Path2D(), ticks = new Path2D();
        let drawing = false, k = 0;
        for (let t = 0; t <= Math.PI * 2 + 0.01; t += Math.PI / 40, k++) {
          const p = [0, 1, 2].map(j => n[j] * offset + around * (u[j] * Math.cos(t) + v[j] * Math.sin(t)));
          if (p[2] < -0.05) { drawing = false; continue; }
          const x = R + p[0] * R * 0.97, y = R + p[1] * R * 0.97;
          if (drawing) path.lineTo(x, y); else path.moveTo(x, y);
          drawing = true;
          if (k % 2) {
            const tx = -Math.sin(t), ty = Math.cos(t);
            const dx = (u[0] * tx + v[0] * ty) * thick * 0.4 + n[0] * thick * 0.36;
            const dy = (u[1] * tx + v[1] * ty) * thick * 0.4 + n[1] * thick * 0.36;
            ticks.moveTo(x - dx, y - dy);
            ticks.lineTo(x + dx, y + dy);
          }
        }
        g.strokeStyle = rgb(mix(yarn[0], yarn[1], 0.35));
        g.lineWidth = thick * 1.22;
        g.stroke(path);
        g.strokeStyle = rgb(yarn[2]);
        g.lineWidth = thick * 0.88;
        g.stroke(path);
        g.strokeStyle = rgb(yarn[0], 0.4);
        g.lineWidth = Math.max(0.6, thick * 0.12);
        g.stroke(ticks);
        offset += thick / R * 0.98;
      }
      g.restore();
    }

    return { wind, turn };
  }

  function pompom(g, x, y, r, colour, seed) {
    const yarn = YARNS[colour];
    g.fillStyle = rgb(mix(yarn[1], yarn[2], 0.5));
    g.beginPath();
    g.arc(x, y, r * 0.8, 0, Math.PI * 2);
    g.fill();
    g.lineCap = 'round';
    g.lineWidth = Math.max(0.7, r * 0.075);
    const ends = 420;
    for (let i = 0; i < ends; i++) {
      const layer = i / ends;
      const a = scatter(seed, i) * Math.PI * 2;
      const reach = r * (0.93 + scatter(i, seed) * 0.11) * Math.sqrt(1 - layer * 0.97);
      const tx = Math.cos(a) * reach, ty = Math.sin(a) * reach;
      const lit = -(tx * 0.5 + ty * 0.85) / r;
      const tone = 0.5 + lit * 0.42 + (scatter(i, seed + 5) - 0.5) * 0.5;
      const c = tone < 0.5
        ? mix(yarn[1], yarn[2], clamp(tone * 2))
        : mix(yarn[2], yarn[3], clamp((tone - 0.5) * 2));
      g.strokeStyle = rgb(c);
      g.beginPath();
      g.moveTo(x + tx * 0.72, y + ty * 0.72);
      g.lineTo(x + tx, y + ty);
      g.stroke();
    }
  }

  const clamp = v => Math.max(0, Math.min(1, v));

  return { SQUASH, LEVELS, scatter, dye, kit, patch, strand, ball, pompom };
})();
