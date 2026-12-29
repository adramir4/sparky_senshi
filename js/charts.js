/* ==========================================================================
   Sparky Senshi — Crisp Dark Starlight SVG Charts & Gauges
   ========================================================================== */

(function (global) {
  'use strict';

  /* Circular Progress Ring (Calories / Fasting / Timer) */
  function renderRingSVG(pct, opts = {}) {
    const size = opts.size || 132;
    const stroke = opts.stroke || 10;
    const radius = (size - stroke) / 2;
    const circ = 2 * Math.PI * radius;
    const clamped = Math.max(0, Math.min(1, Number(pct) || 0));
    const offset = circ * (1 - clamped);
    const id = 'rg_' + Math.random().toString(36).slice(2, 8);
    const c1 = opts.colorStart || '#00D4FF';
    const c2 = opts.colorEnd || '#8B5CF6';

    return `
      <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="transform:rotate(-90deg);">
        <defs>
          <linearGradient id="${id}" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="${c1}"/>
            <stop offset="100%" stop-color="${c2}"/>
          </linearGradient>
        </defs>
        <circle cx="${size / 2}" cy="${size / 2}" r="${radius}" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="${stroke}"/>
        <circle cx="${size / 2}" cy="${size / 2}" r="${radius}" fill="none" stroke="url(#${id})" stroke-width="${stroke}"
          stroke-linecap="round" stroke-dasharray="${circ.toFixed(1)}" stroke-dashoffset="${offset.toFixed(1)}"
          style="transition: stroke-dashoffset 0.4s ease;"/>
      </svg>
    `;
  }

  /* Bar Chart (Calories, Volume, Water, Sleep) */
  function renderBarChart(points, opts = {}) {
    const w = 520;
    const h = opts.height || 165;
    const padL = 36, padR = 12, padT = 18, padB = 26;
    const innerW = w - padL - padR;
    const innerH = h - padT - padB;

    const vals = points.map((p) => Number(p.value) || 0);
    const target = Number(opts.target) || 0;
    const maxVal = Math.max(10, target * 1.15, ...vals) * 1.05;
    const barGap = 4;
    const barW = Math.max(6, (innerW - barGap * Math.max(0, points.length - 1)) / Math.max(1, points.length));
    const color = opts.color || '#00D4FF';
    const overColor = opts.overColor || '#FFD166';

    let bars = '';
    let labels = '';
    const step = points.length > 16 ? Math.ceil(points.length / 7) : 1;

    points.forEach((p, idx) => {
      const val = Number(p.value) || 0;
      const bh = (val / maxVal) * innerH;
      const x = padL + idx * (barW + barGap);
      const y = padT + innerH - bh;
      const fill = target && val > target * 1.08 ? overColor : color;
      bars += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(2, bh).toFixed(1)}" rx="4" fill="${fill}" opacity="${val > 0 ? '0.9' : '0.18'}"><title>${p.label}: ${Math.round(val)} ${opts.unit || ''}</title></rect>`;

      if (idx % step === 0 || idx === points.length - 1) {
        labels += `<text x="${(x + barW / 2).toFixed(1)}" y="${h - 8}" text-anchor="middle" fill="#7380AA" font-size="10" font-family="ui-monospace, monospace">${p.short || p.label}</text>`;
      }
    });

    let targetLine = '';
    if (target > 0) {
      const ty = padT + innerH - (target / maxVal) * innerH;
      targetLine = `
        <line x1="${padL}" y1="${ty.toFixed(1)}" x2="${w - padR}" y2="${ty.toFixed(1)}" stroke="#FFD166" stroke-width="1.2" stroke-dasharray="4 4" opacity="0.8"/>
        <text x="${w - padR - 2}" y="${(ty - 4).toFixed(1)}" text-anchor="end" fill="#FFD166" font-size="9.5" font-family="ui-monospace, monospace">Goal ${Math.round(target)}</text>
      `;
    }

    const midVal = Math.round(maxVal / 2);
    return `
      <svg viewBox="0 0 ${w} ${h}" width="100%" style="display:block;">
        <line x1="${padL}" y1="${padT}" x2="${w - padR}" y2="${padT}" stroke="rgba(255,255,255,0.06)"/>
        <line x1="${padL}" y1="${(padT + innerH / 2).toFixed(1)}" x2="${w - padR}" y2="${(padT + innerH / 2).toFixed(1)}" stroke="rgba(255,255,255,0.06)"/>
        <line x1="${padL}" y1="${padT + innerH}" x2="${w - padR}" y2="${padT + innerH}" stroke="rgba(255,255,255,0.12)"/>
        <text x="${padL - 6}" y="${padT + 4}" text-anchor="end" fill="#7380AA" font-size="9.5" font-family="ui-monospace, monospace">${Math.round(maxVal)}</text>
        <text x="${padL - 6}" y="${(padT + innerH / 2 + 3).toFixed(1)}" text-anchor="end" fill="#7380AA" font-size="9.5" font-family="ui-monospace, monospace">${midVal}</text>
        <text x="${padL - 6}" y="${padT + innerH + 3}" text-anchor="end" fill="#7380AA" font-size="9.5" font-family="ui-monospace, monospace">0</text>
        ${bars}
        ${targetLine}
        ${labels}
      </svg>
    `;
  }

  /* Line Chart (Weight Trend, 1RM Progression) */
  function renderLineChart(points, opts = {}) {
    const valid = points.filter((p) => p.value != null && !Number.isNaN(Number(p.value)));
    if (!valid.length) {
      return `<div class="empty-state">Log at least 1 entry to unlock your ${opts.title || 'trend'} chart.</div>`;
    }
    const w = 520;
    const h = opts.height || 165;
    const padL = 42, padR = 14, padT = 18, padB = 26;
    const innerW = w - padL - padR;
    const innerH = h - padT - padB;

    const vals = valid.map((p) => Number(p.value));
    let minV = Math.min(...vals);
    let maxV = Math.max(...vals);
    if (minV === maxV) { minV -= 2; maxV += 2; }
    const range = maxV - minV;
    minV -= range * 0.12;
    maxV += range * 0.12;

    const color = opts.color || '#00D4FF';
    const areaId = 'la_' + Math.random().toString(36).slice(2, 8);

    const coords = valid.map((p, idx) => {
      const x = valid.length === 1 ? padL + innerW / 2 : padL + (idx / (valid.length - 1)) * innerW;
      const y = padT + innerH - ((Number(p.value) - minV) / (maxV - minV)) * innerH;
      return { x, y, ...p };
    });

    const poly = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
    const areaPath = coords.length > 1
      ? `M ${coords[0].x.toFixed(1)} ${padT + innerH} L ${coords.map((c) => `${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' L ')} L ${coords[coords.length - 1].x.toFixed(1)} ${padT + innerH} Z`
      : '';

    const step = coords.length > 8 ? Math.ceil(coords.length / 6) : 1;
    const dots = coords.map((c, idx) => `
      <circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="4" fill="#0B0D1F" stroke="${color}" stroke-width="2.2">
        <title>${c.label}: ${c.value} ${opts.unit || ''}</title>
      </circle>
      ${idx % step === 0 || idx === coords.length - 1
        ? `<text x="${c.x.toFixed(1)}" y="${h - 8}" text-anchor="middle" fill="#7380AA" font-size="10" font-family="ui-monospace, monospace">${c.short || c.label}</text>`
        : ''}
    `).join('');

    return `
      <svg viewBox="0 0 ${w} ${h}" width="100%" style="display:block;">
        <defs>
          <linearGradient id="${areaId}" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="${color}" stop-opacity="0.28"/>
            <stop offset="100%" stop-color="${color}" stop-opacity="0.0"/>
          </linearGradient>
        </defs>
        <line x1="${padL}" y1="${padT}" x2="${w - padR}" y2="${padT}" stroke="rgba(255,255,255,0.06)"/>
        <line x1="${padL}" y1="${padT + innerH / 2}" x2="${w - padR}" y2="${padT + innerH / 2}" stroke="rgba(255,255,255,0.06)"/>
        <line x1="${padL}" y1="${padT + innerH}" x2="${w - padR}" y2="${padT + innerH}" stroke="rgba(255,255,255,0.12)"/>
        <text x="${padL - 6}" y="${padT + 4}" text-anchor="end" fill="#7380AA" font-size="9.5" font-family="ui-monospace, monospace">${maxV.toFixed(1)}</text>
        <text x="${padL - 6}" y="${padT + innerH / 2 + 3}" text-anchor="end" fill="#7380AA" font-size="9.5" font-family="ui-monospace, monospace">${((minV + maxV) / 2).toFixed(1)}</text>
        <text x="${padL - 6}" y="${padT + innerH + 3}" text-anchor="end" fill="#7380AA" font-size="9.5" font-family="ui-monospace, monospace">${minV.toFixed(1)}</text>
        ${areaPath ? `<path d="${areaPath}" fill="url(#${areaId})"/>` : ''}
        ${coords.length > 1 ? `<polyline fill="none" stroke="${color}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" points="${poly}"/>` : ''}
        ${dots}
      </svg>
    `;
  }

  global.SparkyCharts = {
    renderRingSVG,
    renderBarChart,
    renderLineChart
  };
})(window);
