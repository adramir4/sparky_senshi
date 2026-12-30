/* ==========================================================================
   Sparky Senshi — Core App Controller, Router, Live Timers & Settings
   ========================================================================== */

(function (global) {
  'use strict';

  const S = global.SparkyStore;

  let activeTab = 'dashboard';
  let selectedDate = S.toISODate();
  let toastTimer = null;

  // Rest timer state
  let restRemaining = 0;
  let restLabel = '';
  let restInterval = null;
  let liveTickInterval = null;

  const TAB_TITLES = {
    dashboard: ['Sparky Senshi', 'Daily Health & Fitness HQ'],
    nutrition: ['Nutrition & Diary', 'Meals, Macros, Recipes & Hydration'],
    workouts: ['Workouts & HUD', 'Routines, Active Sets, PRs & Timers'],
    health: ['Health Hub', 'Vitals, Fasting, Medical, Labs & Cycle'],
    analytics: ['Analytics & Trends', 'Charts, Consistency & Strength PRs'],
    coach: ['Sensei & Domain', 'Six-Eyes Coach, Boss Fights & Inspo']
  };

  /* ==================== WEB AUDIO CHIME ==================== */
  let audioCtx = null;
  function playBeep(freq = 660, duration = 0.12) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + duration);
    } catch (_) {}
  }

  /* ==================== TOAST & MODAL ==================== */
  function toast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 2600);
  }

  function openModal(title, html) {
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-body').innerHTML = html;
    document.getElementById('modal-backdrop').classList.remove('hidden');
  }

  function closeModal() {
    document.getElementById('modal-backdrop').classList.add('hidden');
    document.getElementById('modal-body').innerHTML = '';
  }

  /* ==================== REST TIMER & LIVE PILL BAR ==================== */
  function startRestTimer(seconds, label = 'Rest') {
    clearInterval(restInterval);
    restRemaining = Math.max(1, Number(seconds) || 60);
    restLabel = label;
    updateLivePill();
    restInterval = setInterval(() => {
      restRemaining--;
      if (restRemaining <= 0) {
        clearInterval(restInterval);
        restInterval = null;
        playBeep(880, 0.22);
        toast('⏱ Rest complete — next set!');
      }
      updateLivePill();
    }, 1000);
  }

  function stopRestTimer() {
    clearInterval(restInterval);
    restInterval = null;
    restRemaining = 0;
    updateLivePill();
  }

  function updateLivePill() {
    const bar = document.getElementById('live-pill-bar');
    if (!bar) return;
    const state = S.getState();
    const parts = [];

    if (restRemaining > 0) {
      parts.push(`<span><span class="live-dot"></span>Rest (${S.escapeHtml(restLabel)}): <strong class="mono" style="color:var(--gold);">${S.formatDuration(restRemaining)}</strong></span>`);
    }
    if (state.activeWorkout) {
      const sec = Math.floor((Date.now() - state.activeWorkout.startedAt) / 1000);
      parts.push(`<span>⚡ Workout: <strong class="mono" style="color:var(--cyan);">${S.formatDuration(sec)}</strong></span>`);
    }
    if (state.activeFast) {
      const sec = Math.floor((Date.now() - state.activeFast.startedAt) / 1000);
      parts.push(`<span>🌙 Fast: <strong class="mono" style="color:#C4B5FD;">${S.formatDuration(sec)}</strong></span>`);
    }

    if (!parts.length) {
      bar.classList.add('hidden');
      bar.innerHTML = '';
      return;
    }

    bar.classList.remove('hidden');
    bar.innerHTML = `
      <div class="flex-wrap" style="gap:14px;">${parts.join('')}</div>
      <div class="flex-wrap">
        ${restRemaining > 0 ? `<button type="button" class="btn btn-xs btn-ghost" id="pill-skip-rest">Skip Rest</button>` : ''}
        ${state.activeWorkout && activeTab !== 'workouts' ? `<button type="button" class="btn btn-xs btn-outline-cyan" id="pill-open-wk">Open Workout</button>` : ''}
      </div>
    `;
    const skipBtn = document.getElementById('pill-skip-rest');
    if (skipBtn) skipBtn.addEventListener('click', stopRestTimer);
    const openWk = document.getElementById('pill-open-wk');
    if (openWk) openWk.addEventListener('click', () => navigate('workouts'));

    // Also keep fasting clock updated if visible
    const fastClk = document.getElementById('fast-live-clock');
    if (fastClk && state.activeFast) {
      fastClk.textContent = S.formatDuration(Math.floor((Date.now() - state.activeFast.startedAt) / 1000));
    }
  }

  /* ==================== BADGES & HEADER ==================== */
  function updateBadges() {
    const state = S.getState();
    const today = S.toISODate();
    const { totals } = S.getDayNutrition(today);
    const activeMeds = state.medications.filter((m) => m.active !== false);
    const dayMed = state.medLogs[today] || {};
    const pendingMeds = activeMeds.filter((m) => !(dayMed[m.id] && dayMed[m.id].status === 'taken')).length;

    const counts = {
      dashboard: 0,
      nutrition: totals.cal === 0 ? 1 : 0,
      workouts: state.activeWorkout ? 1 : 0,
      health: pendingMeds
    };

    Object.keys(counts).forEach((k) => {
      const n = counts[k];
      ['badge-' + k, 'side-badge-' + k].forEach((id) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.textContent = n;
        el.classList.toggle('hidden', n <= 0);
      });
    });
  }

  function updateHeader() {
    const [title, sub] = TAB_TITLES[activeTab] || ['Sparky Senshi', 'Personal Health OS'];
    document.getElementById('header-title').textContent = title;
    document.getElementById('header-subtitle').textContent = sub;
    document.getElementById('date-today-btn').textContent = S.prettyDate(selectedDate);
  }

  /* ==================== ROUTING & RENDERING ==================== */
  function navigate(tab) {
    if (!TAB_TITLES[tab]) return;
    activeTab = tab;

    document.querySelectorAll('.view').forEach((v) => v.classList.toggle('active', v.dataset.view === tab));
    document.querySelectorAll('.nav-item, .side-nav-item').forEach((b) => {
      const isAct = b.dataset.tab === tab;
      b.classList.toggle('active', isAct);
      if (isAct) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });

    updateHeader();
    renderActiveView();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function renderActiveView() {
    const mount = document.getElementById('view-' + activeTab);
    const mod = global.SparkyModules && global.SparkyModules[activeTab];
    if (mount && mod && mod.render) {
      mod.render(mount, app);
    }
    updateBadges();
    updateLivePill();
  }

  function renderAll() {
    updateHeader();
    renderActiveView();
  }

  function getSelectedDate() { return selectedDate; }
  function setSelectedDate(iso) {
    selectedDate = iso;
    renderAll();
  }

  /* ==================== QUICK LOG MODAL ==================== */
  function openQuickLogModal() {
    openModal('Quick Log Action', `
      <div class="grid-2" style="gap:10px;">
        <button type="button" class="btn btn-primary" id="ql-food">🥗 Log Food</button>
        <button type="button" class="btn btn-outline-cyan" id="ql-water">💧 +500 ml Water</button>
        <button type="button" class="btn btn-outline-violet" id="ql-workout">⚡ Start Workout</button>
        <button type="button" class="btn btn-outline-gold" id="ql-weight">📏 Log Weight / Sleep</button>
        <button type="button" class="btn btn-ghost" id="ql-fast">🌙 Fasting Timer</button>
        <button type="button" class="btn btn-ghost" id="ql-ai">🤖 Ask AI Coach</button>
      </div>
    `);
    document.getElementById('ql-food').addEventListener('click', () => {
      closeModal(); navigate('nutrition'); global.SparkyModules.nutrition.openLogFoodModal(app, 'Lunch');
    });
    document.getElementById('ql-water').addEventListener('click', () => {
      const st = S.getState();
      st.waterLogs[selectedDate] = (st.waterLogs[selectedDate] || 0) + 500;
      S.saveState();
      closeModal();
      toast(`💧 +500 ml logged (${st.waterLogs[selectedDate]} ml)`);
      renderAll();
    });
    document.getElementById('ql-workout').addEventListener('click', () => { closeModal(); navigate('workouts'); });
    document.getElementById('ql-weight').addEventListener('click', () => {
      closeModal(); global.SparkyModules.health.setSubTab('vitals'); navigate('health');
    });
    document.getElementById('ql-fast').addEventListener('click', () => {
      closeModal(); global.SparkyModules.health.setSubTab('fasting'); navigate('health');
    });
    document.getElementById('ql-ai').addEventListener('click', () => { closeModal(); navigate('coach'); });
  }

  /* ==================== SETTINGS & BACKUP MODAL ==================== */
  function openSettingsModal() {
    const state = S.getState();
    const p = state.profile;
    const t = p.targets;

    openModal('Settings, Targets & Data Vault', `
      <form id="settings-form">
        <div class="card-eyebrow mb-8">Profile &amp; Preferences</div>
        <div class="field-row">
          <div class="field"><label>Display Name</label><input class="input" id="st-name" value="${S.escapeHtml(p.name)}" /></div>
          <div class="field"><label>Weight Unit</label>
            <select class="select" id="st-wunit">
              <option value="lb" ${p.weightUnit === 'lb' ? 'selected' : ''}>Pounds (lb)</option>
              <option value="kg" ${p.weightUnit === 'kg' ? 'selected' : ''}>Kilograms (kg)</option>
            </select>
          </div>
        </div>

        <div class="card-eyebrow gold mt-8 mb-8">Daily Targets</div>
        <div class="field-row-4">
          <div class="field"><label>Calories</label><input type="number" class="input" id="st-cal" value="${t.calories}" /></div>
          <div class="field"><label>Protein (g)</label><input type="number" class="input" id="st-pro" value="${t.protein}" /></div>
          <div class="field"><label>Carbs (g)</label><input type="number" class="input" id="st-carb" value="${t.carbs}" /></div>
          <div class="field"><label>Fat (g)</label><input type="number" class="input" id="st-fat" value="${t.fat}" /></div>
        </div>
        <div class="field-row-3">
          <div class="field"><label>Fiber (g)</label><input type="number" class="input" id="st-fib" value="${t.fiber}" /></div>
          <div class="field"><label>Water (ml)</label><input type="number" class="input" id="st-wat" value="${t.waterMl}" /></div>
          <div class="field"><label>Sleep (hrs)</label><input type="number" step="0.5" class="input" id="st-slp" value="${t.sleepHours}" /></div>
        </div>
        <div class="field">
          <label style="display:flex;align-items:center;gap:8px;cursor:pointer;">
            <input type="checkbox" id="st-cycle" ${p.enableCycleHub !== false ? 'checked' : ''} />
            Show Cycle Hub tab inside Health Hub
          </label>
        </div>
        <button type="submit" class="btn btn-primary btn-block mb-12">Save Profile &amp; Targets</button>
      </form>

      <div class="divider"></div>
      <div class="card-eyebrow violet mb-8">Data Ownership &amp; Backup (Local-First)</div>
      <div class="btn-row mb-8">
        <button type="button" class="btn btn-sm btn-outline-cyan" id="st-exp-json">Export JSON Backup</button>
        <button type="button" class="btn btn-sm btn-outline-violet" id="st-exp-csv">Export Diary CSV</button>
      </div>
      <div class="btn-row mb-8">
        <label class="btn btn-sm btn-ghost" style="cursor:pointer;">
          Import JSON Backup
          <input type="file" id="st-imp-file" accept=".json" style="display:none;" />
        </label>
        <button type="button" class="btn btn-sm btn-outline-gold" id="st-sample-btn">Load Sample Week</button>
      </div>
      <button type="button" class="btn btn-sm btn-danger btn-block" id="st-reset-btn">Factory Reset All Local Data</button>
    `);

    document.getElementById('settings-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const st = S.getState();
      st.profile.name = document.getElementById('st-name').value.trim() || 'Senshi';
      st.profile.weightUnit = document.getElementById('st-wunit').value;
      st.profile.enableCycleHub = document.getElementById('st-cycle').checked;
      st.profile.targets.calories = Number(document.getElementById('st-cal').value) || 1950;
      st.profile.targets.protein = Number(document.getElementById('st-pro').value) || 140;
      st.profile.targets.carbs = Number(document.getElementById('st-carb').value) || 195;
      st.profile.targets.fat = Number(document.getElementById('st-fat').value) || 65;
      st.profile.targets.fiber = Number(document.getElementById('st-fib').value) || 30;
      st.profile.targets.waterMl = Number(document.getElementById('st-wat').value) || 2500;
      st.profile.targets.sleepHours = Number(document.getElementById('st-slp').value) || 8;
      S.saveState();
      closeModal();
      toast('✦ Settings updated!');
      renderAll();
    });

    document.getElementById('st-exp-json').addEventListener('click', () => { S.exportJSON(); toast('JSON backup downloaded!'); });
    document.getElementById('st-exp-csv').addEventListener('click', () => { S.exportNutritionCSV(); toast('Nutrition CSV downloaded!'); });
    document.getElementById('st-sample-btn').addEventListener('click', () => {
      S.loadSampleData();
      closeModal();
      toast('✦ Loaded 7-day Starlight sample data!');
      renderAll();
    });
    document.getElementById('st-imp-file').addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          S.replaceState(parsed);
          closeModal();
          toast('✦ Backup restored successfully!');
          renderAll();
        } catch (_) {
          toast('Invalid JSON backup file.');
        }
      };
      reader.readAsText(file);
    });
    document.getElementById('st-reset-btn').addEventListener('click', () => {
      if (!confirm('Erase all local Sparky Senshi data? Export a JSON backup first if needed.')) return;
      S.resetState();
      closeModal();
      toast('All local data reset.');
      renderAll();
    });
  }

  const app = {
    navigate,
    renderAll,
    renderActiveView,
    getSelectedDate,
    setSelectedDate,
    openModal,
    closeModal,
    toast,
    updateBadges,
    startRestTimer,
    stopRestTimer,
    playBeep
  };

  /* ==================== BOOTSTRAP ==================== */
  function init() {
    document.querySelectorAll('.nav-item, .side-nav-item').forEach((btn) => {
      btn.addEventListener('click', () => navigate(btn.dataset.tab));
    });

    document.getElementById('date-prev-btn').addEventListener('click', () => setSelectedDate(S.shiftISODate(selectedDate, -1)));
    document.getElementById('date-next-btn').addEventListener('click', () => setSelectedDate(S.shiftISODate(selectedDate, 1)));
    document.getElementById('date-today-btn').addEventListener('click', () => setSelectedDate(S.toISODate()));
    document.getElementById('header-quickadd-btn').addEventListener('click', openQuickLogModal);
    document.getElementById('header-settings-btn').addEventListener('click', openSettingsModal);
    document.getElementById('sidebar-settings-btn').addEventListener('click', openSettingsModal);

    document.getElementById('modal-close-btn').addEventListener('click', closeModal);
    document.getElementById('modal-backdrop').addEventListener('click', (e) => {
      if (e.target.id === 'modal-backdrop') closeModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeModal();
    });

    // Live 1-second ticker for active workout / active fast clocks
    liveTickInterval = setInterval(updateLivePill, 1000);

    // Register Service Worker for offline PWA install
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }

    renderAll();
  }

  global.SparkyApp = app;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(window);
