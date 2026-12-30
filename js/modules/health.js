/* ==========================================================================
   Sparky Senshi — Health Hub Module
   Sub-tabs: Vitals & Body | Fasting | Medical & Labs | Cycle Hub
   ========================================================================== */

(function (global) {
  'use strict';

  const S = global.SparkyStore;
  const C = global.SparkyCharts;
  const CAT = global.SPARKY_CATALOG;

  let subTab = 'vitals';
  let calYear = new Date().getFullYear();
  let calMonth = new Date().getMonth(); // 0..11

  function setSubTab(t) { subTab = t; }

  function toggleMedTaken(medId, dateISO, app) {
    const state = S.getState();
    const med = state.medications.find((m) => m.id === medId);
    if (!med) return;
    state.medLogs[dateISO] = state.medLogs[dateISO] || {};
    const cur = state.medLogs[dateISO][medId];
    if (cur && cur.status === 'taken') {
      delete state.medLogs[dateISO][medId];
      med.stock = (Number(med.stock) || 0) + 1;
      app.toast(`Unmarked ${med.name}`);
    } else {
      state.medLogs[dateISO][medId] = { status: 'taken', time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) };
      med.stock = Math.max(0, (Number(med.stock) || 0) - 1);
      app.toast(`💊 Logged ${med.name}${med.stock <= (med.lowStockAt || 5) ? ` (Low stock: ${med.stock} left!)` : ''}`);
    }
    S.saveState();
    app.renderAll();
    app.checkDailyMilestones(dateISO);
  }

  function render(container, app) {
    const state = S.getState();
    const showCycle = state.profile.enableCycleHub !== false;
    if (!showCycle && subTab === 'cycle') subTab = 'vitals';

    container.innerHTML = `
      <div class="segmented">
        <button type="button" class="seg-btn ${subTab === 'vitals' ? 'active' : ''}" data-sub="vitals">Vitals &amp; Body</button>
        <button type="button" class="seg-btn ${subTab === 'fasting' ? 'active' : ''}" data-sub="fasting">Fasting</button>
        <button type="button" class="seg-btn ${subTab === 'medical' ? 'active' : ''}" data-sub="medical">Medical &amp; Labs</button>
        ${showCycle ? `<button type="button" class="seg-btn ${subTab === 'cycle' ? 'active' : ''}" data-sub="cycle">Cycle Hub</button>` : ''}
      </div>
      <div id="health-subview" class="list-stack" style="gap:14px;"></div>
    `;

    container.querySelectorAll('[data-sub]').forEach((b) => {
      b.addEventListener('click', () => { subTab = b.dataset.sub; render(container, app); });
    });

    const mount = container.querySelector('#health-subview');
    if (subTab === 'vitals') renderVitals(mount, app);
    else if (subTab === 'fasting') renderFasting(mount, app);
    else if (subTab === 'medical') renderMedical(mount, app);
    else renderCycle(mount, app);
  }

  /* ==================== SUB-TAB 1: VITALS, SLEEP, MOOD & BODY ==================== */
  function renderVitals(mount, app) {
    const state = S.getState();
    const dateISO = app.getSelectedDate();
    const unit = state.profile.weightUnit;
    const sleep = state.sleepLogs[dateISO] || { hours: '', quality: 4, bedtime: '23:00', wake: '07:00', note: '' };
    const mood = state.moodLogs[dateISO] || { moodId: '', energy: 4, steps: '', note: '' };
    const todayMeas = state.measurements.find((m) => m.date === dateISO) || {};
    const sortedMeas = [...state.measurements].sort((a, b) => b.date.localeCompare(a.date));

    mount.innerHTML = `
      <div class="grid-2">
        <!-- SLEEP & RECOVERY -->
        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-eyebrow violet">🌙 Sleep Tracker · ${S.prettyDate(dateISO)}</div>
              <h3 class="card-title">Rest &amp; Recovery</h3>
            </div>
          </div>
          <form id="sleep-form">
            <div class="field-row-3">
              <div class="field"><label>Hours</label><input type="number" step="0.1" min="0" max="24" class="input" id="sl-hrs" value="${sleep.hours}" placeholder="7.5" /></div>
              <div class="field"><label>Quality (1–5)</label><input type="number" min="1" max="5" class="input" id="sl-qual" value="${sleep.quality || 4}" /></div>
              <div class="field"><label>Bedtime</label><input type="time" class="input" id="sl-bed" value="${sleep.bedtime || '23:00'}" /></div>
            </div>
            <button type="submit" class="btn btn-outline-violet btn-block btn-sm">Save Sleep Log</button>
          </form>
        </div>

        <!-- MOOD, ENERGY & STEPS -->
        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-eyebrow gold">✦ Daily Check-in · ${S.prettyDate(dateISO)}</div>
              <h3 class="card-title">Mood, Energy &amp; Steps</h3>
            </div>
          </div>
          <div class="flex-wrap mb-8" id="mood-pills">
            ${CAT.MOOD_OPTIONS.map((m) => `
              <button type="button" class="tag-toggle ${mood.moodId === m.id ? 'active' : ''}" data-mood="${m.id}">${m.emoji} ${m.label}</button>
            `).join('')}
          </div>
          <div class="field-row">
            <div class="field"><label>Daily Steps</label><input type="number" class="input" id="md-steps" value="${mood.steps || ''}" placeholder="8500" /></div>
            <div class="field"><label>Energy (1–5)</label><input type="number" min="1" max="5" class="input" id="md-energy" value="${mood.energy || 4}" /></div>
          </div>
          <div class="field"><label>Journal Note</label><input class="input" id="md-note" value="${S.escapeHtml(mood.note || '')}" placeholder="How did you feel today?" /></div>
          <button type="button" class="btn btn-outline-gold btn-block btn-sm" id="save-mood-btn">Save Check-in</button>
        </div>
      </div>

      <!-- BODY WEIGHT & MEASUREMENTS -->
      <div class="card card-hero">
        <div class="card-header">
          <div>
            <div class="card-eyebrow">📏 Body Metrics · ${S.prettyDate(dateISO)}</div>
            <h3 class="card-title">Weight &amp; Tape Measurements</h3>
          </div>
        </div>
        <form id="meas-form">
          <div class="field-row-4">
            <div class="field"><label>Weight (${unit})</label><input type="number" step="0.1" class="input" id="ms-weight" value="${todayMeas.weight || ''}" placeholder="0.0" /></div>
            <div class="field"><label>Body Fat %</label><input type="number" step="0.1" class="input" id="ms-bf" value="${todayMeas.bodyFat || ''}" placeholder="%" /></div>
            <div class="field"><label>Waist</label><input type="number" step="0.1" class="input" id="ms-waist" value="${todayMeas.waist || ''}" placeholder="in/cm" /></div>
            <div class="field"><label>Hips</label><input type="number" step="0.1" class="input" id="ms-hips" value="${todayMeas.hips || ''}" placeholder="in/cm" /></div>
          </div>
          <div class="field-row-4">
            <div class="field"><label>Chest</label><input type="number" step="0.1" class="input" id="ms-chest" value="${todayMeas.chest || ''}" /></div>
            <div class="field"><label>Arms</label><input type="number" step="0.1" class="input" id="ms-arms" value="${todayMeas.arms || ''}" /></div>
            <div class="field"><label>Thighs</label><input type="number" step="0.1" class="input" id="ms-thighs" value="${todayMeas.thighs || ''}" /></div>
            <div class="field"><label>Neck</label><input type="number" step="0.1" class="input" id="ms-neck" value="${todayMeas.neck || ''}" /></div>
          </div>
          <button type="submit" class="btn btn-primary btn-block">Save Body Measurement</button>
        </form>

        ${sortedMeas.length ? `
          <div class="divider"></div>
          <div class="small muted mb-8">Recent Weigh-ins</div>
          <div class="list-stack">
            ${sortedMeas.slice(0, 6).map((m) => `
              <div class="list-item">
                <div class="list-item-main">
                  <p class="list-item-title mono">${m.date} · ${m.weight ? `${m.weight} ${unit}` : 'Tape only'}</p>
                  <p class="list-item-sub">${[m.bodyFat ? `BF ${m.bodyFat}%` : '', m.waist ? `Waist ${m.waist}` : '', m.hips ? `Hips ${m.hips}` : ''].filter(Boolean).join(' · ') || 'Logged'}</p>
                </div>
                <button type="button" class="btn btn-xs btn-danger" data-del-meas="${m.id}">✕</button>
              </div>
            `).join('')}
          </div>
        ` : ''}
      </div>
    `;

    let selectedMood = mood.moodId || '';
    mount.querySelectorAll('[data-mood]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedMood = btn.dataset.mood;
        mount.querySelectorAll('[data-mood]').forEach((x) => x.classList.toggle('active', x.dataset.mood === selectedMood));
      });
    });

    mount.querySelector('#sleep-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const st = S.getState();
      st.sleepLogs[dateISO] = {
        hours: Number(document.getElementById('sl-hrs').value) || 0,
        quality: S.clamp(Number(document.getElementById('sl-qual').value) || 4, 1, 5),
        bedtime: document.getElementById('sl-bed').value,
        wake: ''
      };
      S.saveState();
      app.toast('🌙 Sleep logged!');
      app.renderAll();
    });

    mount.querySelector('#save-mood-btn').addEventListener('click', () => {
      const st = S.getState();
      st.moodLogs[dateISO] = {
        moodId: selectedMood || 'calm',
        energy: S.clamp(Number(document.getElementById('md-energy').value) || 4, 1, 5),
        steps: Number(document.getElementById('md-steps').value) || 0,
        note: document.getElementById('md-note').value.trim()
      };
      S.saveState();
      app.toast('✦ Daily check-in saved!');
      app.renderAll();
    });

    mount.querySelector('#meas-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const numOrNull = (id) => { const v = parseFloat(document.getElementById(id).value); return Number.isNaN(v) ? null : v; };
      const entry = {
        id: todayMeas.id || S.uid('m'),
        date: dateISO,
        weight: numOrNull('ms-weight'),
        bodyFat: numOrNull('ms-bf'),
        waist: numOrNull('ms-waist'),
        hips: numOrNull('ms-hips'),
        chest: numOrNull('ms-chest'),
        arms: numOrNull('ms-arms'),
        thighs: numOrNull('ms-thighs'),
        neck: numOrNull('ms-neck')
      };
      const st = S.getState();
      const idx = st.measurements.findIndex((m) => m.date === dateISO);
      if (idx >= 0) st.measurements[idx] = entry;
      else st.measurements.push(entry);
      S.saveState();
      app.toast('📏 Body measurements saved!');
      app.renderAll();
    });

    mount.querySelectorAll('[data-del-meas]').forEach((b) => {
      b.addEventListener('click', () => {
        const st = S.getState();
        st.measurements = st.measurements.filter((m) => m.id !== b.dataset.delMeas);
        S.saveState();
        renderVitals(mount, app);
      });
    });
  }

  /* ==================== SUB-TAB 2: INTERMITTENT FASTING ==================== */
  function renderFasting(mount, app) {
    const state = S.getState();
    const af = state.activeFast;
    const elapsedSec = af ? Math.max(0, Math.floor((Date.now() - af.startedAt) / 1000)) : 0;
    const elapsedHrs = elapsedSec / 3600;
    const pct = af ? Math.min(1, elapsedHrs / Math.max(1, af.targetHours)) : 0;
    const stage = [...CAT.FASTING_STAGES].reverse().find((st) => elapsedHrs >= st.minHours) || CAT.FASTING_STAGES[0];
    const targetEndStr = af ? new Date(af.startedAt + af.targetHours * 3600000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';

    mount.innerHTML = `
      <div class="card card-violet">
        <div class="card-header">
          <div>
            <div class="card-eyebrow violet">🌙 Fasting Timer &amp; Metabolic Stages</div>
            <h3 class="card-title">${af ? S.escapeHtml(af.label) : 'Ready to Start a Fast'}</h3>
          </div>
          ${af ? `<span class="chip cyan mono">${Math.round(pct * 100)}%</span>` : ''}
        </div>

        <div style="display:flex;flex-direction:column;align-items:center;gap:14px;padding:10px 0;">
          <div class="ring-wrap" style="width:184px;height:184px;">
            ${C.renderRingSVG(pct, { size: 184, stroke: 13, colorStart: '#00D4FF', colorEnd: '#FFD166' })}
            <div class="ring-center">
              <span class="ring-big" style="font-size:28px;" id="fast-live-clock">${af ? S.formatDuration(elapsedSec) : '00:00'}</span>
              <span class="ring-sub">${af ? `Target ${af.targetHours}h · Ends ~${targetEndStr}` : 'Choose a protocol below'}</span>
            </div>
          </div>

          ${af ? `
            <div class="list-item" style="width:100%;max-width:440px;">
              <div class="list-item-main">
                <p class="list-item-title" style="color:${stage.color};">Current Stage: ${stage.name}</p>
                <p class="list-item-sub">${stage.desc}</p>
              </div>
            </div>
            <div class="btn-row" style="width:100%;max-width:440px;">
              <button type="button" class="btn btn-gold" id="fast-end-btn">End &amp; Log Fast</button>
              <button type="button" class="btn btn-danger" id="fast-cancel-btn">Cancel</button>
            </div>
          ` : `
            <div class="flex-wrap" style="justify-content:center;">
              ${CAT.FASTING_PRESETS.map((p) => `
                <button type="button" class="btn btn-sm btn-outline-cyan" data-fast-start="${p.hours}:${p.label}">${p.label}</button>
              `).join('')}
            </div>
          `}
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <div class="card-eyebrow">📜 Fasting History</div>
            <h3 class="card-title">${state.fastHistory.length} Completed Fasts</h3>
          </div>
        </div>
        ${state.fastHistory.length ? `
          <div class="list-stack">
            ${state.fastHistory.slice(0, 10).map((f) => `
              <div class="list-item">
                <div class="list-item-main">
                  <p class="list-item-title">${S.escapeHtml(f.label)} · <span class="mono">${S.round1(f.elapsedHours)}h</span> / ${f.targetHours}h</p>
                  <p class="list-item-sub">${new Date(f.startedAt).toLocaleDateString()} → ${new Date(f.endedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                </div>
                <span class="chip ${f.completed ? 'mint' : 'gold'}">${f.completed ? 'Goal Hit ✓' : 'Partial'}</span>
              </div>
            `).join('')}
          </div>
        ` : `<div class="empty-state">No completed fasts yet.</div>`}
      </div>
    `;

    mount.querySelectorAll('[data-fast-start]').forEach((b) => {
      b.addEventListener('click', () => {
        const [hrs, label] = b.dataset.fastStart.split(':');
        const st = S.getState();
        st.activeFast = { id: S.uid('fast'), startedAt: Date.now(), targetHours: Number(hrs), label };
        S.saveState();
        app.toast(`🌙 Started ${label} fast!`);
        app.renderAll();
      });
    });

    const endBtn = mount.querySelector('#fast-end-btn');
    if (endBtn) {
      endBtn.addEventListener('click', () => {
        const st = S.getState();
        const cur = st.activeFast;
        if (!cur) return;
        const hrs = (Date.now() - cur.startedAt) / 3600000;
        st.fastHistory.unshift({
          id: cur.id, startedAt: cur.startedAt, endedAt: Date.now(),
          targetHours: cur.targetHours, elapsedHours: S.round1(hrs),
          completed: hrs >= cur.targetHours, label: cur.label
        });
        st.activeFast = null;
        S.saveState();
        app.toast(`✦ Logged ${S.round1(hrs)}h fast!`);
        app.renderAll();
        if (hrs >= cur.targetHours) {
          app.triggerMilestone('fast_complete', app.getSelectedDate(), { force: true });
        }
      });
    }

    const cancelBtn = mount.querySelector('#fast-cancel-btn');
    if (cancelBtn) {
      cancelBtn.addEventListener('click', () => {
        S.getState().activeFast = null;
        S.saveState();
        app.toast('Fast cancelled');
        app.renderAll();
      });
    }
  }

  /* ==================== SUB-TAB 3: MEDICAL, MEDS, LABS & VACCINES ==================== */
  function renderMedical(mount, app) {
    const state = S.getState();
    const dateISO = app.getSelectedDate();
    const dayLog = state.medLogs[dateISO] || {};

    mount.innerHTML = `
      <!-- MEDICATIONS & SUPPLEMENTS -->
      <div class="card">
        <div class="card-header">
          <div>
            <div class="card-eyebrow mint">💊 Medications &amp; Supplements</div>
            <h3 class="card-title">Daily Adherence &amp; Stock Alerts</h3>
          </div>
          <button type="button" class="btn btn-sm btn-primary" id="med-add-btn">+ Add Med</button>
        </div>
        ${state.medications.length ? `
          <div class="list-stack">
            ${state.medications.map((m) => {
              const taken = dayLog[m.id] && dayLog[m.id].status === 'taken';
              const low = m.stock <= (m.lowStockAt || 5);
              return `
                <div class="list-item">
                  <div class="list-item-main">
                    <p class="list-item-title">${S.escapeHtml(m.name)} <span class="small muted">${S.escapeHtml(m.dosage)}</span></p>
                    <p class="list-item-sub">${S.escapeHtml(m.schedule)} · Stock: <strong style="color:${low ? '#FF8AA0' : 'var(--mint)'};">${m.stock}</strong> ${low ? '⚠ Low Stock' : ''}</p>
                  </div>
                  <div class="flex-wrap">
                    <button type="button" class="btn btn-xs ${taken ? 'btn-mint' : 'btn-outline-cyan'}" data-med-take="${m.id}">${taken ? 'Taken ✓' : 'Take'}</button>
                    <button type="button" class="btn btn-xs btn-ghost" data-med-refill="${m.id}" title="Refill +30">+30</button>
                    <button type="button" class="btn btn-xs btn-danger" data-med-del="${m.id}">✕</button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        ` : `<div class="empty-state">No medications or supplements tracked yet.</div>`}
      </div>

      <!-- LAB / BLOOD WORK RESULTS -->
      <div class="card">
        <div class="card-header">
          <div>
            <div class="card-eyebrow">🧪 Lab &amp; Blood Work Tracker</div>
            <h3 class="card-title">Biomarkers vs Standard Ranges</h3>
          </div>
          <button type="button" class="btn btn-sm btn-outline-cyan" id="lab-add-btn">+ Log Lab Result</button>
        </div>
        ${state.labResults.length ? `
          <div class="list-stack">
            ${state.labResults.map((l) => {
              const span = Math.max(0.001, l.max - l.min);
              // Map min..max to 20%..80% of the visual bar
              const posPct = S.clamp(20 + ((l.value - l.min) / span) * 60, 4, 96);
              const status = l.value < l.min ? 'LOW' : l.value > l.max ? 'HIGH' : 'OPTIMAL';
              const isOut = status !== 'OPTIMAL';
              return `
                <div class="list-item" style="flex-direction:column;align-items:stretch;gap:4px;">
                  <div class="flex-between">
                    <div>
                      <span class="list-item-title">${S.escapeHtml(l.name)}</span>
                      <span class="small muted mono" style="margin-left:6px;">${l.date}</span>
                    </div>
                    <div class="flex-wrap">
                      <span class="mono" style="font-weight:800;color:${isOut ? '#FF8AA0' : 'var(--mint)'};">${l.value} ${S.escapeHtml(l.unit)}</span>
                      <span class="chip ${isOut ? 'crimson' : 'mint'}">${status}</span>
                      <button type="button" class="btn btn-xs btn-danger" data-lab-del="${l.id}">✕</button>
                    </div>
                  </div>
                  <div class="lab-range-bar"><span class="lab-marker ${isOut ? 'out' : ''}" style="left:${posPct.toFixed(1)}%"></span></div>
                  <div class="flex-between small dim mono">
                    <span>Ref Min: ${l.min}</span>
                    <span>Normal: ${l.min}–${l.max} ${S.escapeHtml(l.unit)}</span>
                    <span>Ref Max: ${l.max}</span>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        ` : `<div class="empty-state">Log blood work markers (Vitamin D, Ferritin, Glucose, Lipids, TSH, etc.) to track trends against normal ranges.</div>`}
      </div>

      <!-- VACCINES & IMMUNIZATIONS -->
      <div class="card">
        <div class="card-header">
          <div>
            <div class="card-eyebrow gold">🛡️ Vaccines &amp; Medical Records</div>
            <h3 class="card-title">Immunization History</h3>
          </div>
          <button type="button" class="btn btn-sm btn-outline-gold" id="vac-add-btn">+ Add Record</button>
        </div>
        ${state.vaccines.length ? `
          <div class="list-stack">
            ${state.vaccines.map((v) => `
              <div class="list-item">
                <div class="list-item-main">
                  <p class="list-item-title">${S.escapeHtml(v.name)}</p>
                  <p class="list-item-sub">Given: ${v.date}${v.nextDue ? ` · Next due: ${v.nextDue}` : ''}${v.provider ? ` · ${S.escapeHtml(v.provider)}` : ''}</p>
                </div>
                <button type="button" class="btn btn-xs btn-danger" data-vac-del="${v.id}">✕</button>
              </div>
            `).join('')}
          </div>
        ` : `<div class="empty-state">No vaccine or checkup records yet.</div>`}
      </div>
    `;

    mount.querySelectorAll('[data-med-take]').forEach((b) => b.addEventListener('click', () => toggleMedTaken(b.dataset.medTake, dateISO, app)));
    mount.querySelectorAll('[data-med-refill]').forEach((b) => {
      b.addEventListener('click', () => {
        const m = S.getState().medications.find((x) => x.id === b.dataset.medRefill);
        if (m) { m.stock = (Number(m.stock) || 0) + 30; S.saveState(); app.toast(`Refilled ${m.name} (+30)`); renderMedical(mount, app); }
      });
    });
    mount.querySelectorAll('[data-med-del]').forEach((b) => {
      b.addEventListener('click', () => {
        const st = S.getState();
        st.medications = st.medications.filter((x) => x.id !== b.dataset.medDel);
        S.saveState();
        renderMedical(mount, app);
      });
    });

    mount.querySelector('#med-add-btn').addEventListener('click', () => {
      app.openModal('Add Medication / Supplement', `
        <form id="med-form">
          <div class="field"><label>Name</label><input class="input" id="mf-name" placeholder="e.g. Creatine Monohydrate" required /></div>
          <div class="field-row">
            <div class="field"><label>Dosage</label><input class="input" id="mf-dose" placeholder="5 g" required /></div>
            <div class="field"><label>Schedule</label><select class="select" id="mf-sched"><option>Morning</option><option>Afternoon</option><option>Evening</option><option>Bedtime</option><option>As-Needed</option></select></div>
          </div>
          <div class="field-row">
            <div class="field"><label>Current Stock</label><input type="number" class="input" id="mf-stock" value="30" /></div>
            <div class="field"><label>Low Stock Alert At</label><input type="number" class="input" id="mf-low" value="7" /></div>
          </div>
          <button type="submit" class="btn btn-primary btn-block">Save Medication</button>
        </form>
      `);
      document.getElementById('med-form').addEventListener('submit', (e) => {
        e.preventDefault();
        S.getState().medications.push({
          id: S.uid('med'), name: document.getElementById('mf-name').value.trim(),
          dosage: document.getElementById('mf-dose').value.trim(), schedule: document.getElementById('mf-sched').value,
          stock: Number(document.getElementById('mf-stock').value) || 0,
          lowStockAt: Number(document.getElementById('mf-low').value) || 5, active: true
        });
        S.saveState();
        app.closeModal();
        app.toast('Medication added!');
        app.renderAll();
      });
    });

    mount.querySelector('#lab-add-btn').addEventListener('click', () => {
      app.openModal('Log Lab / Blood Work Marker', `
        <form id="lab-form">
          <div class="field">
            <label>Biomarker Preset</label>
            <select class="select" id="lf-preset">
              ${CAT.LAB_BIOMARKERS.map((b) => `<option value="${b.id}">${b.name} (${b.min}–${b.max} ${b.unit})</option>`).join('')}
              <option value="custom">Custom Biomarker...</option>
            </select>
          </div>
          <div class="field-row">
            <div class="field"><label>Marker Name</label><input class="input" id="lf-name" value="${CAT.LAB_BIOMARKERS[0].name}" required /></div>
            <div class="field"><label>Date</label><input type="date" class="input" id="lf-date" value="${dateISO}" required /></div>
          </div>
          <div class="field-row-4">
            <div class="field"><label>Value</label><input type="number" step="0.01" class="input" id="lf-val" required /></div>
            <div class="field"><label>Unit</label><input class="input" id="lf-unit" value="${CAT.LAB_BIOMARKERS[0].unit}" /></div>
            <div class="field"><label>Ref Min</label><input type="number" step="0.01" class="input" id="lf-min" value="${CAT.LAB_BIOMARKERS[0].min}" /></div>
            <div class="field"><label>Ref Max</label><input type="number" step="0.01" class="input" id="lf-max" value="${CAT.LAB_BIOMARKERS[0].max}" /></div>
          </div>
          <button type="submit" class="btn btn-primary btn-block">Save Lab Result</button>
        </form>
      `);
      document.getElementById('lf-preset').addEventListener('change', (e) => {
        const b = CAT.LAB_BIOMARKERS.find((x) => x.id === e.target.value);
        if (b) {
          document.getElementById('lf-name').value = b.name;
          document.getElementById('lf-unit').value = b.unit;
          document.getElementById('lf-min').value = b.min;
          document.getElementById('lf-max').value = b.max;
        }
      });
      document.getElementById('lab-form').addEventListener('submit', (e) => {
        e.preventDefault();
        S.getState().labResults.unshift({
          id: S.uid('lab'),
          date: document.getElementById('lf-date').value,
          biomarkerId: document.getElementById('lf-preset').value,
          name: document.getElementById('lf-name').value.trim(),
          value: Number(document.getElementById('lf-val').value),
          unit: document.getElementById('lf-unit').value.trim(),
          min: Number(document.getElementById('lf-min').value),
          max: Number(document.getElementById('lf-max').value)
        });
        S.saveState();
        app.closeModal();
        app.toast('🧪 Lab result logged!');
        renderMedical(mount, app);
      });
    });

    mount.querySelectorAll('[data-lab-del]').forEach((b) => {
      b.addEventListener('click', () => {
        S.getState().labResults = S.getState().labResults.filter((x) => x.id !== b.dataset.labDel);
        S.saveState();
        renderMedical(mount, app);
      });
    });

    mount.querySelector('#vac-add-btn').addEventListener('click', () => {
      app.openModal('Add Vaccine / Medical Record', `
        <form id="vac-form">
          <div class="field"><label>Vaccine / Checkup Name</label><input class="input" id="vf-name" placeholder="e.g. Seasonal Flu Shot / Tdap" required /></div>
          <div class="field-row">
            <div class="field"><label>Date Given</label><input type="date" class="input" id="vf-date" value="${dateISO}" required /></div>
            <div class="field"><label>Next Due (Optional)</label><input type="date" class="input" id="vf-due" /></div>
          </div>
          <div class="field"><label>Provider / Clinic</label><input class="input" id="vf-prov" placeholder="Optional" /></div>
          <button type="submit" class="btn btn-gold btn-block">Save Record</button>
        </form>
      `);
      document.getElementById('vac-form').addEventListener('submit', (e) => {
        e.preventDefault();
        S.getState().vaccines.unshift({
          id: S.uid('vac'), name: document.getElementById('vf-name').value.trim(),
          date: document.getElementById('vf-date').value, nextDue: document.getElementById('vf-due').value,
          provider: document.getElementById('vf-prov').value.trim()
        });
        S.saveState();
        app.closeModal();
        app.toast('🛡️ Record saved!');
        renderMedical(mount, app);
      });
    });

    mount.querySelectorAll('[data-vac-del]').forEach((b) => {
      b.addEventListener('click', () => {
        S.getState().vaccines = S.getState().vaccines.filter((x) => x.id !== b.dataset.vacDel);
        S.saveState();
        renderMedical(mount, app);
      });
    });
  }

  /* ==================== SUB-TAB 4: CYCLE HUB ==================== */
  function computeCycleSummary(state) {
    const flowDates = Object.keys(state.cycleLogs)
      .filter((d) => state.cycleLogs[d] && state.cycleLogs[d].flow && state.cycleLogs[d].flow !== 'none')
      .sort();
    if (!flowDates.length) return null;

    // Identify cycle starts (gaps > 3 days from prior flow day)
    const starts = [flowDates[0]];
    for (let i = 1; i < flowDates.length; i++) {
      if (S.daysBetween(flowDates[i - 1], flowDates[i]) > 3) starts.push(flowDates[i]);
    }
    const lastStart = starts[starts.length - 1];
    let avgLen = state.profile.cycleLengthAvg || 28;
    if (starts.length >= 2) {
      let sum = 0;
      for (let i = 1; i < starts.length; i++) sum += S.daysBetween(starts[i - 1], starts[i]);
      avgLen = Math.round(sum / (starts.length - 1));
    }
    const today = S.toISODate();
    const cycleDay = S.daysBetween(lastStart, today) + 1;
    const nextPeriod = S.shiftISODate(lastStart, avgLen);
    const daysUntil = S.daysBetween(today, nextPeriod);
    const ovulDay = Math.max(10, avgLen - 14);
    const fertileStart = S.shiftISODate(lastStart, ovulDay - 4);
    const fertileEnd = S.shiftISODate(lastStart, ovulDay + 1);

    let phase = 'Follicular Phase';
    if (cycleDay <= (state.profile.periodLengthAvg || 5)) phase = 'Menstrual Phase';
    else if (cycleDay >= ovulDay - 2 && cycleDay <= ovulDay + 1) phase = 'Ovulatory Window';
    else if (cycleDay > ovulDay + 1) phase = 'Luteal Phase';

    return { lastStart, avgLen, cycleDay, nextPeriod, daysUntil, fertileStart, fertileEnd, phase };
  }

  function renderCycle(mount, app) {
    const state = S.getState();
    const dateISO = app.getSelectedDate();
    const dayEntry = state.cycleLogs[dateISO] || { flow: 'none', symptoms: [], note: '' };
    const summary = computeCycleSummary(state);

    // Calendar grid for calYear / calMonth
    const firstDay = new Date(calYear, calMonth, 1).getDay();
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    const monthLabel = new Date(calYear, calMonth, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    const today = S.toISODate();

    const predictedSet = new Set();
    const fertileSet = new Set();
    if (summary) {
      for (let i = 0; i < (state.profile.periodLengthAvg || 5); i++) {
        predictedSet.add(S.shiftISODate(summary.nextPeriod, i));
      }
      for (let d = 0; d <= 5; d++) {
        fertileSet.add(S.shiftISODate(summary.fertileStart, d));
      }
    }

    let calCells = '';
    for (let i = 0; i < firstDay; i++) calCells += `<div class="cal-day empty"></div>`;
    for (let day = 1; day <= daysInMonth; day++) {
      const iso = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const log = state.cycleLogs[iso];
      const cls = ['cal-day'];
      if (iso === today) cls.push('today');
      if (log && log.flow && log.flow !== 'none') cls.push('flow-' + log.flow);
      else if (predictedSet.has(iso)) cls.push('predicted');
      else if (fertileSet.has(iso)) cls.push('fertile');
      const hasSym = log && log.symptoms && log.symptoms.length > 0;
      calCells += `<button type="button" class="${cls.join(' ')}" data-cal-day="${iso}"><span>${day}</span>${hasSym ? '<span class="cal-dot"></span>' : ''}</button>`;
    }

    mount.innerHTML = `
      <div class="card card-pink">
        <div class="card-header">
          <div>
            <div class="card-eyebrow pink">🌸 Cycle Hub · 100% Private Local Storage</div>
            <h3 class="card-title">${summary ? `Cycle Day ${summary.cycleDay} · ${summary.phase}` : 'Log Your First Period Day'}</h3>
            <p class="card-subtitle">
              ${summary
                ? `Avg cycle: ${summary.avgLen}d · Next predicted: ${summary.nextPeriod} (${summary.daysUntil >= 0 ? `in ${summary.daysUntil}d` : `${Math.abs(summary.daysUntil)}d ago`})`
                : 'Your cycle logs never leave your browser. Tap any day on the calendar or log below.'}
            </p>
          </div>
        </div>
      </div>

      <div class="grid-2">
        <!-- LOG FOR SELECTED DATE -->
        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-eyebrow pink">Log for ${S.prettyDate(dateISO)} (${dateISO})</div>
              <h3 class="card-title">Flow &amp; Symptoms</h3>
            </div>
          </div>

          <div class="field">
            <label>Flow Intensity</label>
            <div class="flex-wrap" id="cyc-flow-row">
              ${['none', 'spotting', 'light', 'medium', 'heavy'].map((fl) => `
                <button type="button" class="tag-toggle ${dayEntry.flow === fl ? 'active-pink' : ''}" data-flow="${fl}">${fl[0].toUpperCase() + fl.slice(1)}</button>
              `).join('')}
            </div>
          </div>

          <div class="field">
            <label>Symptoms</label>
            <div class="flex-wrap" id="cyc-sym-row">
              ${CAT.CYCLE_SYMPTOMS.map((sym) => `
                <button type="button" class="tag-toggle ${(dayEntry.symptoms || []).includes(sym) ? 'active' : ''}" data-sym="${sym}">${sym}</button>
              `).join('')}
            </div>
          </div>

          <div class="field"><label>Notes</label><input class="input" id="cyc-note" value="${S.escapeHtml(dayEntry.note || '')}" placeholder="Optional note..." /></div>
          <button type="button" class="btn btn-primary btn-block" id="cyc-save-btn">Save Cycle Entry</button>
        </div>

        <!-- MONTHLY CALENDAR -->
        <div class="card">
          <div class="flex-between mb-12">
            <button type="button" class="btn btn-xs btn-ghost" id="cal-prev-m">‹ Prev</button>
            <strong style="font-size:14.5px;">${monthLabel}</strong>
            <button type="button" class="btn btn-xs btn-ghost" id="cal-next-m">Next ›</button>
          </div>
          <div class="calendar-grid">
            ${['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => `<div class="cal-head">${d}</div>`).join('')}
            ${calCells}
          </div>
          <div class="flex-wrap mt-12 small muted">
            <span class="chip crimson">Logged Flow</span>
            <span class="chip pink">Predicted</span>
            <span class="chip violet">Fertile Est.</span>
          </div>
        </div>
      </div>
    `;

    let chosenFlow = dayEntry.flow || 'none';
    const chosenSyms = new Set(dayEntry.symptoms || []);

    mount.querySelectorAll('[data-flow]').forEach((b) => {
      b.addEventListener('click', () => {
        chosenFlow = b.dataset.flow;
        mount.querySelectorAll('[data-flow]').forEach((x) => x.classList.toggle('active-pink', x.dataset.flow === chosenFlow));
      });
    });

    mount.querySelectorAll('[data-sym]').forEach((b) => {
      b.addEventListener('click', () => {
        const s = b.dataset.sym;
        if (chosenSyms.has(s)) chosenSyms.delete(s); else chosenSyms.add(s);
        b.classList.toggle('active', chosenSyms.has(s));
      });
    });

    mount.querySelector('#cyc-save-btn').addEventListener('click', () => {
      const st = S.getState();
      st.cycleLogs[dateISO] = {
        flow: chosenFlow,
        symptoms: Array.from(chosenSyms),
        note: document.getElementById('cyc-note').value.trim()
      };
      S.saveState();
      app.toast(`🌸 Cycle log saved for ${dateISO}`);
      renderCycle(mount, app);
    });

    mount.querySelector('#cal-prev-m').addEventListener('click', () => {
      calMonth--; if (calMonth < 0) { calMonth = 11; calYear--; }
      renderCycle(mount, app);
    });
    mount.querySelector('#cal-next-m').addEventListener('click', () => {
      calMonth++; if (calMonth > 11) { calMonth = 0; calYear++; }
      renderCycle(mount, app);
    });
    mount.querySelectorAll('[data-cal-day]').forEach((b) => {
      b.addEventListener('click', () => {
        app.setSelectedDate(b.dataset.calDay);
      });
    });
  }

  global.SparkyModules = global.SparkyModules || {};
  global.SparkyModules.health = { render, setSubTab, toggleMedTaken };
})(window);
