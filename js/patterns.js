const Patterns = (() => {
  const RED = 0, WHITE = 1, GREEN = 2, PINK = 3;
  const YARN = { r: RED, w: WHITE, g: GREEN, p: PINK };

  const LETTER_ROWS = 9;

  const LETTERS = Object.assign({},
    sheet(`
      A    B    C    D    E    F    G    H    I   J    K    L    M
      .##. ###. .##. ###. #### #### .##. #..# ### ..## #..# #... #...#
      #..# #..# #..# #..# #... #... #..# #..# .#. ...# #..# #... ##.##
      #..# #..# #... #..# #... #... #... #..# .#. ...# #.#. #... ##.##
      #..# #..# #... #..# #... #... #... #..# .#. ...# #.#. #... #.#.#
      #### ###. #... #..# ###. ###. #.## #### .#. ...# ##.. #... #.#.#
      #..# #..# #... #..# #... #... #..# #..# .#. ...# #.#. #... #...#
      #..# #..# #... #..# #... #... #..# #..# .#. ...# #.#. #... #...#
      #..# #..# #..# #..# #... #... #..# #..# .#. #..# #..# #... #...#
      #..# ###. .##. ###. #### #... .##. #..# ### .##. #..# #### #...#
    `),
    sheet(`
      N     O    P    Q     R    S    T     U    V     W     X     Y     Z
      #...# .##. ###. .##.. ###. .##. ##### #..# #...# #...# #...# #...# ####
      ##..# #..# #..# #..#. #..# #..# ..#.. #..# #...# #...# #...# #...# ...#
      ##..# #..# #..# #..#. #..# #... ..#.. #..# #...# #...# .#.#. .#.#. ...#
      #.#.# #..# #..# #..#. #..# #... ..#.. #..# #...# #...# .#.#. .#.#. ..#.
      #.#.# #..# ###. #..#. ###. .##. ..#.. #..# #...# #.#.# ..#.. ..#.. ..#.
      #.#.# #..# #... #..#. #.#. ...# ..#.. #..# .#.#. #.#.# .#.#. ..#.. .#..
      #..## #..# #... #.##. #.#. ...# ..#.. #..# .#.#. ##.## .#.#. ..#.. #...
      #..## #..# #... #..#. #..# #..# ..#.. #..# ..#.. ##.## #...# ..#.. #...
      #...# .##. #... .##.# #..# .##. ..#.. .##. ..#.. #...# #...# ..#.. ####
    `),
    sheet(`
      0    1   2    3    4    5    6    7    8    9    &     ?    !
      .##. .#. .##. .##. #..# #### .##. #### .##. .##. .##.. .##. #
      #..# ##. #..# #..# #..# #... #..# ...# #..# #..# #..#. #..# #
      #..# .#. ...# ...# #..# #... #... ...# #..# #..# #..#. ...# #
      #..# .#. ...# ...# #..# ###. #... ..#. #..# #..# .##.. ...# #
      #..# .#. ..#. .##. #### ...# ###. ..#. .##. .### .#... ..#. #
      #..# .#. .#.. ...# ...# ...# #..# ..#. #..# ...# #.#.# .#.. #
      #..# .#. #... ...# ...# ...# #..# .#.. #..# ...# #..#. .... .
      #..# .#. #... #..# ...# #..# #..# .#.. #..# #..# #..#. .... .
      .##. ### #### .##. ...# .##. .##. .#.. .##. .##. .##.# .#.. #
    `),
    sheet(`
      . , ' "   - + : ; ( ) / ♥
      . .. # #.# ... ... . .. .# #. ..# .......
      . .. # #.# ... ... . .. #. .# ..# .##.##.
      . .. # #.# ... ... . .. #. .# ..# #######
      . .. . ... ... .#. # .# #. .# .#. #######
      . .. . ... ### ### . .. #. .# .#. #######
      . .. . ... ... .#. . .. #. .# .#. .#####.
      . .. . ... ... ... # .# #. .# #.. ..###..
      . .# . ... ... ... . .# #. .# #.. ...#...
      # #. . ... ... ... . #. .# #. #.. .......
    `),
  );

  Object.assign(LETTERS, {
    '’': LETTERS["'"], '‘': LETTERS["'"], '“': LETTERS['"'], '”': LETTERS['"'],
    '–': LETTERS['-'], '—': LETTERS['-'],
  });

  const ABOVE = {
    '\u0300': ['#.', '.#'],     '\u0301': ['.#', '#.'],     '\u0302': ['.#.', '#.#'],
    '\u0303': ['.#.#', '#.#.'], '\u0304': ['...', '###'],   '\u0306': ['#.#', '.#.'],
    '\u0307': ['.', '#'],       '\u0308': ['...', '#.#'],   '\u030A': ['##', '##'],
    '\u030B': ['.#.#', '#.#.'], '\u030C': ['#.#', '.#.'],
  };
  const BELOW = {
    '\u0327': ['.#.', '##.'],   '\u0328': ['.#', '##'],     '\u0326': ['.#', '#.'],
  };

  const HEART = rows(`
    .pp.pp.
    ppppppp
    ppppppp
    ppppppp
    .ppppp.
    ..ppp..
    ...p...
  `);

  const TREE = rows(`
    .....r.r.....
    ....rrrrr....
    ....rrrrr....
    .....rrr.....
    ......r......
    ......g......
    .....ggg.....
    ....gpggg....
    ...ggggggg...
    .....ggg.....
    ....gggwg....
    ...ggggggg...
    ..gpggggggg..
    .ggggggggpgg.
    ....ggggg....
    ...gwggggg...
    ..ggggggpgg..
    .gggpggggggg.
    ggggggggggggg
    ......r......
    ......r......
    ......r......
  `);

  const REINDEER = rows(`
    ........r.r..r.r.
    ........r.r..r.r.
    .........rr..rr..
    ..........rr.r...
    ...........rr....
    ...........rrr...
    ..........rrrrr..
    ...........rrrrrr
    ...........rrrrr.
    ..........rrrr...
    r.........rrrr...
    rrrrrrrrrrrrrr...
    .rrrrrrrrrrrrr...
    .rrrrrrrrrrrrr...
    .rrrrrrrrrrrr....
    .rrrr...rrrr.....
    .rr.r....r.rr....
    .r..r....r..r....
    .r..r....r..r....
    .r..r....r..r....
    .r..r....r..r....
  `);

  const SNOWFLAKE = rows(`
    ....w.....w....
    ....ww...ww....
    ....www.www....
    ....www.www....
    wwww.ww.ww.wwww
    .wwww.w.w.wwww.
    ..wwww...wwww..
    .......w.......
    ..wwww...wwww..
    .wwww.w.w.wwww.
    wwww.ww.ww.wwww
    ....www.www....
    ....www.www....
    ....ww...ww....
    ....w.....w....
  `);

  const FLAKE = rows(`
    ...p...
    .p.p.p.
    ..ppp..
    ppp.ppp
    ..ppp..
    .p.p.p.
    ...p...
  `);

  const SPARK = rows(`
    .w.
    www
    .w.
  `);

  const ZIGZAG = rows(`
    w.....
    .w...w
    ..w.w.
    ...w..
  `);

  const DRIFT = rows(`
    w.....
    ww...w
    www.ww
    wwwwww
  `);

  function rows(drawing) {
    return drawing.trim().split('\n').map(line => line.trim());
  }

  function sheet(drawing) {
    const lines = rows(drawing).map(line => line.split(/\s+/));
    const names = lines.shift();
    const glyphs = {};
    names.forEach((name, i) => { glyphs[name] = lines.map(line => line[i]); });
    return glyphs;
  }

  const mirror = drawing => drawing.map(line => [...line].reverse().join(''));

  const known = new Map();

  function glyph(char) {
    if (!known.has(char)) known.set(char, LETTERS[char] || accented(char) || traced(char));
    return known.get(char);
  }

  function accented(char) {
    const [base, ...marks] = char.normalize('NFD');
    if (!marks.length || !LETTERS[base]) return null;
    if (!marks.every(mark => ABOVE[mark] || BELOW[mark])) return null;
    const drawing = LETTERS[base].slice();
    drawing.above = marks.map(mark => ABOVE[mark]).find(Boolean);
    drawing.below = marks.map(mark => BELOW[mark]).find(Boolean);
    return drawing;
  }

  function traced(char) {
    const px = 12, squash = 0.84;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = px * LETTER_ROWS * 2;
    const g = canvas.getContext('2d', { willReadFrequently: true });
    g.font = `600 ${px * LETTER_ROWS * 1.38}px "Arial Narrow", "Helvetica Neue", sans-serif`;
    g.textBaseline = 'alphabetic';
    const base = Math.round(px * LETTER_ROWS * 1.4);
    g.fillText(char, 4, base);
    const { data, width, height } = g.getImageData(0, 0, canvas.width, canvas.height);

    const stepX = px / squash;
    const top = base - px * LETTER_ROWS;
    const drawing = [];
    for (let r = 0; r < LETTER_ROWS; r++) {
      let line = '';
      for (let c = 0; c * stepX < width; c++) {
        let ink = 0, seen = 0;
        for (let y = top + r * px; y < top + (r + 1) * px; y += 2) {
          for (let x = c * stepX; x < Math.min(width, (c + 1) * stepX); x += 2) {
            if (y < 0 || y >= height) continue;
            ink += data[(Math.floor(y) * width + Math.floor(x)) * 4 + 3];
            seen += 255;
          }
        }
        line += ink > seen * 0.42 ? '#' : '.';
      }
      drawing.push(line);
    }
    const widest = Math.max(...drawing.map(line => line.lastIndexOf('#') + 1));
    return drawing.map(line => line.slice(0, Math.max(widest, 2)));
  }

  const SPACE = 3;

  function letters(word) {
    return [...word].map(glyph);
  }

  function measure(line) {
    let width = 0;
    for (const word of line.split(' ')) {
      if (width) width += SPACE + 1;
      width += letters(word).reduce((sum, drawing) => sum + drawing[0].length + 1, -1);
    }
    return width;
  }

  function wrap(text, limit) {
    const lines = [];
    for (const part of text.split('\n')) {
      let line = '';
      for (const word of part.trim().split(/\s+/)) {
        if (!word) continue;
        const longer = line ? line + ' ' + word : word;
        if (line && measure(longer) > limit) { lines.push(line); line = word; }
        else line = longer;
      }
      if (line) lines.push(line);
    }
    return lines;
  }

  function clean(text) {
    return String(text ?? '')
      .replace(/<3|❤️|❤|♡/g, '♥')
      .replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, char => (char === '♥' ? char : ''))
      .toUpperCase()
      .trim();
  }

  const LINE_GAP = 4;
  const RIB = 5;

  const PICTURE = 31;

  function fit(text, wanted, view) {
    const words = clean(text);
    const longest = Math.max(0, ...words.split(/\s+/).map(word => measure(word)));
    const least = Math.max(wanted, longest + 4);
    const spare = cols => {
      const row = view.width / cols * view.squash;
      return (view.height - view.tag) / row - wrap(words, cols - 4).length * (LETTER_ROWS + LINE_GAP);
    };
    for (const needed of [PICTURE, 0]) {
      for (let cols = least; cols <= least * 1.7; cols += 2) {
        if (spare(cols) >= needed) return cols;
      }
    }
    return least;
  }

  function chart(text, cols, total, visible, tag) {
    const cells = new Uint8Array(cols * total).fill(RED);

    const set = (r, c, colour) => {
      if (r >= 0 && r < total && c >= 0 && c < cols) cells[r * cols + c] = colour;
    };
    const fill = (r, height, colour) => {
      for (let y = r; y < r + height; y++) for (let c = 0; c < cols; c++) set(y, c, colour);
    };
    const stamp = (drawing, r, c, colour) => {
      drawing.forEach((line, y) => [...line].forEach((ch, x) => {
        if (ch !== '.') set(r + y, c + x, colour ?? YARN[ch]);
      }));
    };
    const repeat = (drawing, r, gap = 0, colour, shift = 0) => {
      const width = drawing[0].length;
      const step = width + gap;
      let c = Math.round((cols - width) / 2) + shift;
      while (c > 0) c -= step;
      for (; c < cols; c += step) stamp(drawing, r, c, colour);
    };

    const bands = {
      zigzag: { height: 4, knit: r => repeat(ZIGZAG, r) },
      gable:  { height: 4, knit: r => repeat(ZIGZAG.slice().reverse(), r) },
      hearts: { height: 7, knit: r => repeat(HEART, r, 3) },
      snow: {
        height: PICTURE,
        knit: r => {
          repeat(DRIFT, r);
          fill(r + 4, 23, WHITE);
          repeat(DRIFT.slice().reverse(), r + 27);
          const left = ['.'.repeat(17), ...REINDEER], right = mirror(left);
          repeat(TREE.map((line, i) => left[i] + '.' + line + '.' + right[i]), r + 4, 7);
          repeat(FLAKE, r + 7, 49, PINK, 28);
        },
      },
      snowflakes: {
        height: SNOWFLAKE.length + 6,
        knit: r => {
          fill(r, SNOWFLAKE.length + 6, GREEN);
          repeat(['w.', '.w'], r);
          repeat(SNOWFLAKE, r + 3, 5);
          repeat(SPARK, r + 9, 17, PINK, 10);
          repeat(['w.', '.w'], r + SNOWFLAKE.length + 4);
        },
      },
    };

    const flecks = (from, to) => {
      if (to - from < 5) return;
      for (let r = from + 2; r < to; r += 4) {
        const shift = ((r - from - 2) / 4) % 2 ? 3 : 0;
        for (let c = (Math.floor(cols / 2) + shift) % 6; c < cols; c += 6) set(r, c, WHITE);
      }
    };

    const lines = wrap(clean(text), cols - 4);
    const tallLines = lines.map(line => letters(line.replace(/ /g, '')).some(d => d.above));
    const heights = lines.map((_, i) => LETTER_ROWS + (i ? LINE_GAP : 0) + (tallLines[i] ? 2 : 0));
    const block = heights.reduce((a, b) => a + b, 0);
    const start = Math.max(RIB + 4, tag, Math.min(
      Math.round(visible * 0.42 - block / 2),
      visible - block - 3 - bands.snow.height,
    ));

    let y = start;
    lines.forEach((line, i) => {
      y += heights[i] - LETTER_ROWS;
      let c = Math.round((cols - measure(line)) / 2);
      for (const char of line) {
        if (char === ' ') { c += SPACE; continue; }
        const drawing = glyph(char);
        const width = drawing[0].length;
        stamp(drawing, y, c, char === '♥' ? PINK : WHITE);
        if (drawing.above) stamp(drawing.above, y - 3, c + Math.floor((width - drawing.above[0].length) / 2), WHITE);
        if (drawing.below) stamp(drawing.below, y + LETTER_ROWS, c + Math.floor((width - drawing.below[0].length) / 2), WHITE);
        c += width + 1;
      }
      y += LETTER_ROWS;
    });

    let up = start - 3;
    for (const name of ['zigzag', 'hearts', 'gable']) {
      const gap = 2;
      if (up - bands[name].height < RIB + 2) break;
      up -= bands[name].height;
      bands[name].knit(up);
      up -= gap;
    }
    flecks(RIB, up);

    let down = y + 3;
    const order = ['snow', 'snowflakes', 'zigzag', 'hearts', 'gable'];
    for (let i = 0; down < total; i++) {
      const name = order[i % order.length];
      bands[name].knit(down);
      down += bands[name].height + 2;
    }

    fill(0, RIB, WHITE);
    return { cells, rib: RIB };
  }

  return { RED, WHITE, GREEN, PINK, YARN, fit, chart };
})();
