// ============ 时钟表盘绘制（SVG） ============
const Dial = (() => {
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const C = 220;          // 圆心
  const R_FACE = 210;     // 表盘半径
  const R_SEC = 150;      // 任务扇形半径
  const R_NUM = 176;      // 数字位置半径
  const ROMAN = ['Ⅻ', 'Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ', 'Ⅵ', 'Ⅶ', 'Ⅷ', 'Ⅸ', 'Ⅹ', 'Ⅺ'];

  // 三种款式的配色
  const THEMES = {
    minimal: {
      face: '#ffffff', ring: '#26262e', ringW: 6,
      tick: '#26262e', num: '#26262e', numFont: '"Segoe UI", "Microsoft YaHei UI", sans-serif', numWeight: '600',
      hourHand: '#26262e', minHand: '#44444e', secHand: '#e15b5b', cap: '#26262e',
      ampm: '#5c5c66', ampmPlate: 'rgba(255,255,255,0.78)', roman: false
    },
    wood: {
      face: 'url(#woodGrad)', ring: '#4a2f18', ringW: 10,
      tick: '#f3e2c7', num: '#f8ecd8', numFont: 'Georgia, "Times New Roman", serif', numWeight: '700',
      hourHand: '#2e1c0e', minHand: '#3a2414', secHand: '#c0392b', cap: '#d9a75f',
      ampm: '#f3e2c7', ampmPlate: 'rgba(50,30,12,0.55)', roman: false
    },
    fancy: {
      face: 'url(#fancyGrad)', ring: '#c9b8e8', ringW: 5,
      tick: '#a795cf', num: '#6b5b95', numFont: 'Georgia, "Times New Roman", serif', numWeight: '400',
      hourHand: '#b08d57', minHand: '#c4a36b', secHand: '#d46a92', cap: '#b08d57',
      ampm: '#6b5b95', ampmPlate: 'rgba(255,255,255,0.68)', roman: true
    }
  };

  function el(tag, attrs = {}) {
    const e = document.createElementNS(SVG_NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    return e;
  }

  // 角度(度, 0=12点方向顺时针) + 半径 → 坐标
  function pt(angleDeg, r) {
    const rad = (angleDeg - 90) * Math.PI / 180;
    return [C + r * Math.cos(rad), C + r * Math.sin(rad)];
  }

  // 判断颜色深浅，决定文字用黑还是白
  function textColorFor(hex) {
    const m = hex.replace('#', '');
    const r = parseInt(m.substr(0, 2), 16), g = parseInt(m.substr(2, 2), 16), b = parseInt(m.substr(4, 2), 16);
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    return lum > 150 ? '#26262e' : '#ffffff';
  }

  // 扇形路径：a1→a2（度）
  function sectorPath(a1, a2, r) {
    if (a2 - a1 >= 359.9) return null; // 整圈用 circle 画
    const [x1, y1] = pt(a1, r);
    const [x2, y2] = pt(a2, r);
    const large = (a2 - a1) > 180 ? 1 : 0;
    return `M ${C} ${C} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${large} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`;
  }

  // ---------- 渐变 / 纹理定义 ----------
  function buildDefs() {
    const defs = el('defs');

    // 木质渐变
    const wg = el('radialGradient', { id: 'woodGrad', cx: '42%', cy: '38%', r: '75%' });
    [['0%', '#c89b6a'], ['45%', '#a9764a'], ['80%', '#8b5e34'], ['100%', '#754c26']].forEach(([o, c]) => {
      wg.appendChild(el('stop', { offset: o, 'stop-color': c }));
    });
    defs.appendChild(wg);

    // 木纹纹理（噪声滤镜）
    const wf = el('filter', { id: 'woodTexture', x: '-10%', y: '-10%', width: '120%', height: '120%' });
    wf.appendChild(el('feTurbulence', { type: 'fractalNoise', baseFrequency: '0.012 0.09', numOctaves: '3', seed: '7', result: 'noise' }));
    const cm = el('feColorMatrix', { in: 'noise', type: 'matrix', values: '0 0 0 0 0.25  0 0 0 0 0.15  0 0 0 0 0.05  0 0 0 0.28 0', result: 'grain' });
    wf.appendChild(cm);
    const comp = el('feComposite', { in: 'grain', in2: 'SourceGraphic', operator: 'atop', result: 'wood' });
    wf.appendChild(comp);
    const merge = el('feMerge');
    merge.appendChild(el('feMergeNode', { in: 'SourceGraphic' }));
    merge.appendChild(el('feMergeNode', { in: 'wood' }));
    wf.appendChild(merge);
    defs.appendChild(wf);

    // 时尚渐变（晨空色）
    const fg = el('linearGradient', { id: 'fancyGrad', x1: '0%', y1: '0%', x2: '100%', y2: '100%' });
    [['0%', '#e3ecff'], ['45%', '#f0e8ff'], ['100%', '#ffeef5']].forEach(([o, c]) => {
      fg.appendChild(el('stop', { offset: o, 'stop-color': c }));
    });
    defs.appendChild(fg);

    // 云朵模糊
    const cf = el('filter', { id: 'cloudBlur' });
    cf.appendChild(el('feGaussianBlur', { stdDeviation: '3' }));
    defs.appendChild(cf);

    return defs;
  }

  // 云朵（时尚款点缀）
  function buildCloud(cx, cy, scale, opacity) {
    const g = el('g', { filter: 'url(#cloudBlur)', opacity });
    [[0, 0, 22, 13], [-18, 5, 15, 9], [18, 4, 16, 10], [4, -8, 14, 9]].forEach(([dx, dy, rx, ry]) => {
      g.appendChild(el('ellipse', { cx: cx + dx * scale, cy: cy + dy * scale, rx: rx * scale, ry: ry * scale, fill: '#ffffff' }));
    });
    return g;
  }

  // ---------- 主渲染 ----------
  let svg, handGroup, hourHandEl, minHandEl, secHandEl;

  function render(period /* 'AM'|'PM' */) {
    svg = document.getElementById('dialSvg');
    svg.replaceChildren();
    const theme = THEMES[Store.state.settings.theme] || THEMES.minimal;
    svg.appendChild(buildDefs());

    // 1. 表盘底
    const faceAttrs = { cx: C, cy: C, r: R_FACE, fill: theme.face, stroke: theme.ring, 'stroke-width': theme.ringW };
    if (Store.state.settings.theme === 'wood') faceAttrs.filter = 'url(#woodTexture)';
    svg.appendChild(el('circle', faceAttrs));

    // 时尚款：内圈细线 + 云朵点缀
    if (Store.state.settings.theme === 'fancy') {
      svg.appendChild(el('circle', { cx: C, cy: C, r: R_FACE - 14, fill: 'none', stroke: '#d8cbf0', 'stroke-width': 1.5 }));
      svg.appendChild(buildCloud(120, 300, 0.9, 0.75));
      svg.appendChild(buildCloud(315, 130, 0.7, 0.65));
      svg.appendChild(buildCloud(300, 310, 0.55, 0.5));
    }

    // 2. 任务扇形（在刻度之下）
    const sectorLayer = el('g', { class: 'sector-layer' });
    svg.appendChild(sectorLayer);
    drawSectors(sectorLayer, period);

    // 3. 刻度
    for (let i = 0; i < 60; i++) {
      const a = i * 6;
      const major = i % 5 === 0;
      const [x1, y1] = pt(a, R_FACE - (major ? 24 : 16));
      const [x2, y2] = pt(a, R_FACE - 8);
      svg.appendChild(el('line', {
        x1, y1, x2, y2, stroke: theme.tick,
        'stroke-width': major ? 3.5 : 1.4, 'stroke-linecap': 'round',
        opacity: major ? 1 : 0.55
      }));
    }

    // 4. 数字
    for (let h = 0; h < 12; h++) {
      const label = theme.roman ? ROMAN[h] : (h === 0 ? '12' : String(h));
      const [x, y] = pt(h * 30, R_NUM - 32);
      const t = el('text', {
        x, y, 'text-anchor': 'middle', 'dominant-baseline': 'central',
        'font-size': theme.roman ? 26 : 28, 'font-weight': theme.numWeight,
        fill: theme.num, 'font-family': theme.numFont
      });
      t.textContent = label;
      svg.appendChild(t);
    }

    // 5. AM/PM 标识（12点数字下方，品牌位置）——垫一块半透明小底牌，防止被任务扇形盖住看不清
    svg.appendChild(el('rect', {
      x: C - 36, y: 118, width: 72, height: 48, rx: 12,
      fill: theme.ampmPlate
    }));
    const ampmText = el('text', {
      x: C, y: 138, 'text-anchor': 'middle',
      'font-size': 22, 'font-weight': '700', fill: theme.ampm,
      'font-family': 'Georgia, serif', 'letter-spacing': '4'
    });
    ampmText.textContent = period;
    svg.appendChild(ampmText);
    const ampmSub = el('text', {
      x: C, y: 158, 'text-anchor': 'middle',
      'font-size': 12, fill: theme.ampm, opacity: 0.8,
      'font-family': '"Microsoft YaHei UI", sans-serif'
    });
    ampmSub.textContent = period === 'AM' ? '上午' : '下午';
    svg.appendChild(ampmSub);

    // 6. 指针
    handGroup = el('g', { class: 'hands' });
    const realMode = Store.state.settings.handMode === 'real';

    hourHandEl = el('line', {
      x1: C, y1: C + 26, x2: C, y2: C - 108,
      stroke: theme.hourHand, 'stroke-width': 9, 'stroke-linecap': 'round'
    });
    handGroup.appendChild(hourHandEl);

    minHandEl = el('line', {
      x1: C, y1: C + 30, x2: C, y2: C - 150,
      stroke: theme.minHand, 'stroke-width': 5.5, 'stroke-linecap': 'round'
    });
    secHandEl = el('line', {
      x1: C, y1: C + 40, x2: C, y2: C - 168,
      stroke: theme.secHand, 'stroke-width': 2, 'stroke-linecap': 'round'
    });
    if (realMode) {
      handGroup.appendChild(minHandEl);
      handGroup.appendChild(secHandEl);
    }

    handGroup.appendChild(el('circle', { cx: C, cy: C, r: 9, fill: theme.cap }));
    handGroup.appendChild(el('circle', { cx: C, cy: C, r: 3.5, fill: theme.face === '#ffffff' ? '#fff' : '#f8ecd8' }));
    svg.appendChild(handGroup);

    updateHands(period);
  }

  // ---------- 任务扇形 ----------
  function drawSectors(layer, period) {
    const dateStr = Store.todayStr();
    const tasks = Store.tasksOn(dateStr);
    const lo = period === 'AM' ? 0 : 720;
    const hi = lo + 720;

    // 裁出当前半天可见的片段
    const segs = [];
    tasks.forEach(t => {
      const s = Math.max(t.startMin, lo);
      const e = Math.min(t.endMin, hi);
      if (e > s) segs.push({ task: t, s, e });
    });

    // 重叠的任务往内层缩，避免互相完全遮住
    segs.forEach((seg, i) => {
      let layerIdx = 0;
      for (let j = 0; j < i; j++) {
        if (segs[j].s < seg.e && segs[j].e > seg.s) layerIdx++;
      }
      seg.layer = Math.min(layerIdx, 2);
    });

    segs.forEach(seg => {
      const cat = Store.getCategory(seg.task.categoryId);
      const a1 = ((seg.s - lo) / 720) * 360;
      const a2 = ((seg.e - lo) / 720) * 360;
      const r = R_SEC - seg.layer * 26;
      const g = el('g', { class: 'sector-group' });

      const d = sectorPath(a1, a2, r);
      let shape;
      if (d === null) {
        shape = el('circle', { cx: C, cy: C, r, fill: cat.color, opacity: 0.9 });
      } else {
        shape = el('path', { d, fill: cat.color, opacity: 0.9 });
      }
      shape.classList.add('task-sector');
      shape.dataset.taskId = seg.task.id;
      g.appendChild(shape);

      // 任务名（放在扇形中部，颜色自动配黑/白）
      const mid = (a1 + a2) / 2;
      const span = a2 - a1;
      const labelR = span >= 350 ? 0 : r * 0.62;
      const [tx, ty] = labelR === 0 ? [C, C - 40] : pt(mid, labelR);
      const fontSize = span < 22 ? 11 : span < 45 ? 13 : 16;
      const name = seg.task.name || '(未命名)';
      const label = el('text', {
        x: tx, y: ty, 'text-anchor': 'middle', 'dominant-baseline': 'central',
        'font-size': fontSize, 'font-weight': '700',
        fill: textColorFor(cat.color),
        'font-family': '"Microsoft YaHei UI", sans-serif'
      });
      // 名字太长时截断
      label.textContent = name.length > 6 && span < 60 ? name.slice(0, 5) + '…' : name;
      g.appendChild(label);

      layer.appendChild(g);
    });
  }

  // ---------- 指针角度更新 ----------
  function updateHands(period) {
    if (!handGroup) return;
    const now = new Date();
    const curPeriod = now.getHours() < 12 ? 'AM' : 'PM';

    // 查看的不是当前时段 → 指针淡出隐藏
    handGroup.style.transition = 'opacity 0.3s';
    handGroup.style.opacity = curPeriod === period ? '1' : '0';
    if (curPeriod !== period) return;

    const h = now.getHours() % 12;
    const m = now.getMinutes();
    const s = now.getSeconds() + now.getMilliseconds() / 1000;

    const hourA = ((h + m / 60) / 12) * 360;
    hourHandEl.setAttribute('transform', `rotate(${hourA} ${C} ${C})`);

    if (Store.state.settings.handMode === 'real') {
      const minA = ((m + s / 60) / 60) * 360;
      const secA = (s / 60) * 360;
      minHandEl.setAttribute('transform', `rotate(${minA} ${C} ${C})`);
      secHandEl.setAttribute('transform', `rotate(${secA} ${C} ${C})`);
    }
  }

  // ---------- 点击位置 → 时间（分钟，含吸附到整/半点） ----------
  function clickToMinutes(evt, period) {
    const rect = svg.getBoundingClientRect();
    const scale = 440 / rect.width;
    const x = (evt.clientX - rect.left) * scale - C;
    const y = (evt.clientY - rect.top) * scale - C;
    const dist = Math.sqrt(x * x + y * y);
    if (dist > R_FACE) return null; // 点在表盘外

    let angle = Math.atan2(x, -y) * 180 / Math.PI; // 0 = 12点方向
    if (angle < 0) angle += 360;

    const rawMin = (angle / 360) * 720;           // 半天内的分钟数
    let snapped = Math.round(rawMin / 30) * 30;   // 吸附到最近的整点/半点
    if (snapped >= 720) snapped = 690;            // 贴近12点收尾时留出空间
    return snapped + (period === 'PM' ? 720 : 0);
  }

  return { render, updateHands, clickToMinutes, textColorFor };
})();
