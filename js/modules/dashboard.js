/* ==========================================================================
   Sparky Senshi — Today HQ Dashboard Module
   Includes Sensei Whisper Banner, Macro Command Ring, Weekly Boss Visual
   Arena, Pinned Character Inspiration, Hydration, Fasting, Training & Meds
   ========================================================================== */

(function (global) {
  'use strict';

  const S = global.SparkyStore;
  const C = global.SparkyCharts;
  const CAT = global.SPARKY_CATALOG;

  function render(container, app) {
    const state = S.getState();
    const dateISO = app.getSelectedDate();
    const targets = state.profile.targets;
    const { totals } = S.getDayNutrition(dateISO);

    const calPct = targets.calories > 0 ? totals.cal / targets.calories : 0;
    const calRem = Math.round(targets.calories - totals.cal);
    const proPct = Math.min(100, (totals.p / Math.max(1, targets.protein)) * 100);
    const carbPct = Math.min(100, (totals.c / Math.max(1, targets.carbs)) * 100);
    const fatPct = Math.min(100, (totals.f / Math.max(1, targets.fat)) * 100);
    const fibPct = Math.min(100, (totals.fi / Math.max(1, targets.fiber)) * 100);

    const waterMl = state.waterLogs[dateISO] || 0;
    const waterTarget = targets.waterMl || 2500;
    const waterCups = Math.round(waterMl / 250);
    const waterTargetCups = Math.max(1, Math.round(waterTarget / 250));

    const todayWorkouts = state.workoutLogs.filter((w) => w.date === dateISO);
    const latestMeas = [...state.measurements].sort((a, b) => b.date.localeCompare(a.date))[0];
    const sleep = state.sleepLogs[dateISO];
    const mood = state.moodLogs[dateISO];
    const moodMeta = mood ? CAT.MOOD_OPTIONS.find((m) => m.id === mood.moodId) : null;

    // Meds checklist
    const activeMeds = state.medications.filter((m) => m.active !== false);
    const dayMedLog = state.medLogs[dateISO] || {};
    const medsTaken = activeMeds.filter((m) => dayMedLog[m.id] && dayMedLog[m.id].status === 'taken').length;

    // Boss status & Pinned Inspo & Sensei Line
    const bossStatus = S.getWeeklyBossStatus(dateISO);
    const pinnedInspo = (state.inspirations || []).find((i) => i.pinned) || (state.inspirations || [])[0];
    const senseiLine = global.SparkyModules.coach
      ? global.SparkyModules.coach.getContextualSenseiLine(state, dateISO)
      : CAT.SENSHI_QUOTES[0];
    const hasAI = Boolean(state.aiConfig && (state.aiConfig.apiKey || state.aiConfig.provider === 'custom'));
    const toneName = (CAT.SENSEI_VOICES[(state.aiConfig && state.aiConfig.coachTone) || 'velvet'] || CAT.SENSEI_VOICES.velvet).badge;

    // Active Fast status
    let fastHtml = '';
    if (state.activeFast) {
      const elapsedHrs = (Date.now() - state.activeFast.startedAt) / 3600000;
      const pct = Math.min(1, elapsedHrs / Math.max(1, state.activeFast.targetHours));
      const stage = [...CAT.FASTING_STAGES].reverse().find((st) => elapsedHrs >= st.minHours) || CAT.FASTING_STAGES[0];
      fastHtml = `
        <div class="flex-between">
          <div>
            <span class="chip cyan"><span class="live-dot"></span>${S.escapeHtml(state.activeFast.label)}</span>
            <div class="mono" style="font-size:22px;font-weight:800;margin-top:6px;color:var(--cyan);">
              ${S.formatDuration(Math.floor(elapsedHrs * 3600))} <span class="small muted">/ ${state.activeFast.targetHours}h</span>
            </div>
            <div class="small muted" style="margin-top:2px;">Stage: <strong style="color:${stage.color};">${stage.name}</strong></div>
          </div>
          <button type="button" class="btn btn-sm btn-outline-cyan" data-go-health="fasting">Open Timer</button>
        </div>
        <div class="meter-track mt-8"><div class="meter-fill cyan" style="width:${(pct * 100).toFixed(1)}%"></div></div>
      `;
    } else {
      const lastFast = state.fastHistory[0];
      fastHtml = `
        <div class="flex-between">
          <div>
            <div class="small muted">No active fast running</div>
            <div class="small dim" style="margin-top:3px;">${lastFast ? `Last completed: ${S.round1(lastFast.elapsedHours)}h (${S.escapeHtml(lastFast.label)})` : 'Start a 16:8 or custom intermittent fast anytime.'}</div>
          </div>
          <button type="button" class="btn btn-sm btn-outline-violet" id="dash-start-fast-btn">Start 16:8</button>
        </div>
      `;
    }

    const isEmptyUser = state.diaryEntries.length === 0 && state.workoutLogs.length === 0 && state.measurements.length === 0;

    container.innerHTML = `
      ${isEmptyUser ? `
        <div class="card card-gold">
          <div class="flex-between" style="flex-wrap:wrap;gap:10px;">
            <div>
              <div class="card-eyebrow gold">✦ Welcome to Sparky Senshi</div>
              <h3 class="card-title">Your Private Starlight Health OS is Ready</h3>
              <p class="card-subtitle">Start logging fresh right away, or load 7 days of sample data to see the Boss Fight, Sensei coaching, charts, and logs in action.</p>
            </div>
            <button type="button" class="btn btn-gold btn-sm" id="dash-load-sample-btn">Load Sample Week</button>
          </div>
        </div>
      ` : ''}

      <!-- SENSEI COACH BANNER -->
      <div class="card card-hero" style="padding:14px 16px;">
        <div class="sensei-banner">
          <img src="assets/coach-sensei.jpg" alt="Sensei Coach" class="sensei-avatar" />
          <div style="flex:1;min-width:0;">
            <div class="flex-between" style="flex-wrap:wrap;gap:6px;">
              <span class="card-eyebrow" style="margin:0;">✦ Sensei · ${S.escapeHtml(toneName)}</span>
              <div class="flex-wrap">
                <button type="button" class="btn btn-xs btn-outline-gold" id="dash-speak-quip" title="Play voiceline">🔊</button>
                <button type="button" class="btn btn-xs btn-ghost" id="dash-save-quip" title="Save to One-Liners Vault">★ Save</button>
                <button type="button" class="btn btn-xs btn-ghost" id="dash-next-quip" title="Generate a fresh line">${hasAI ? '↻ AI Line' : '↻ New Line'}</button>
                <button type="button" class="btn btn-xs btn-outline-violet" id="dash-open-coach">Chat ✦</button>
              </div>
            </div>
            <p class="sensei-speech">${S.escapeHtml(senseiLine)}</p>
          </div>
        </div>
      </div>

      <!-- HERO: CALORIE & MACRO COMMAND CARD -->
      <div class="card">
        <div class="card-header">
          <div>
            <div class="card-eyebrow">✦ Daily Fuel Summary · ${S.prettyDate(dateISO)}</div>
            <h2 class="card-title">Hello, ${S.escapeHtml(state.profile.name)}</h2>
          </div>
          <div class="flex-wrap">
            <span class="yen-badge" id="dash-yen-pill" style="cursor:pointer;" title="Open Boss Domain & Reward Shop">¥ ${state.yen || 0}</span>
            <button type="button" class="btn btn-sm btn-primary" id="dash-log-food-btn">+ Log Food</button>
          </div>
        </div>

        <div class="hero-ring-layout">
          <div class="ring-wrap">
            ${C.renderRingSVG(calPct, { size: 132, stroke: 11, colorStart: calRem < 0 ? '#FF3B5C' : '#00D4FF', colorEnd: calRem < 0 ? '#FFD166' : '#8B5CF6' })}
            <div class="ring-center">
              <span class="ring-big">${Math.round(totals.cal)}</span>
              <span class="ring-sub">/ ${targets.calories} kcal</span>
              <span class="small mono" style="color:${calRem < 0 ? '#FF8AA0' : 'var(--mint)'};font-size:10.5px;margin-top:2px;">
                ${calRem >= 0 ? `${calRem} left` : `${Math.abs(calRem)} over`}
              </span>
            </div>
          </div>

          <div class="macro-bars-stack">
            <div>
              <div class="macro-meter-head">
                <span style="color:var(--cyan);">Protein</span>
                <span class="mono">${S.round1(totals.p)}g <span class="dim">/ ${targets.protein}g</span></span>
              </div>
              <div class="meter-track"><div class="meter-fill cyan" style="width:${proPct.toFixed(1)}%"></div></div>
            </div>
            <div>
              <div class="macro-meter-head">
                <span style="color:#C4B5FD;">Carbs</span>
                <span class="mono">${S.round1(totals.c)}g <span class="dim">/ ${targets.carbs}g</span></span>
              </div>
              <div class="meter-track"><div class="meter-fill violet" style="width:${carbPct.toFixed(1)}%"></div></div>
            </div>
            <div>
              <div class="macro-meter-head">
                <span style="color:var(--gold);">Fat</span>
                <span class="mono">${S.round1(totals.f)}g <span class="dim">/ ${targets.fat}g</span></span>
              </div>
              <div class="meter-track"><div class="meter-fill gold" style="width:${fatPct.toFixed(1)}%"></div></div>
            </div>
            <div>
              <div class="macro-meter-head">
                <span style="color:var(--mint);">Fiber</span>
                <span class="mono">${S.round1(totals.fi)}g <span class="dim">/ ${targets.fiber}g</span></span>
              </div>
              <div class="meter-track"><div class="meter-fill mint" style="width:${fibPct.toFixed(1)}%"></div></div>
            </div>
          </div>
        </div>
      </div>

      <!-- WEEKLY BOSS FIGHT VISUAL & PINNED CHARACTER INSPIRATION -->
      <div class="grid-2">
        <div class="card card-violet">
          <div class="card-header">
            <div>
              <div class="card-eyebrow crimson">⚔ Weekly Boss Fight</div>
              <h3 class="card-title">${S.escapeHtml(bossStatus.boss.name)}</h3>
            </div>
            <button type="button" class="btn btn-xs btn-outline-violet" id="dash-open-boss">Arena ›</button>
          </div>
          <div class="boss-visual-wrap compact ${bossStatus.defeated ? 'defeated' : ''} mb-8" style="cursor:pointer;" id="dash-boss-banner">
            <img src="${bossStatus.boss.image}" alt="${S.escapeHtml(bossStatus.boss.name)}" class="boss-visual-img" />
            <div class="boss-visual-overlay">
              <div class="flex-between">
                <span class="chip ${bossStatus.defeated ? 'mint' : 'crimson'}">${bossStatus.defeated ? '✦ EXORCISED' : `${bossStatus.currentHp} HP left`}</span>
                <span class="chip gold mono">¥${bossStatus.boss.rewardYen}</span>
              </div>
              <div class="boss-hp-bar-track">
                <div class="boss-hp-bar-fill ${bossStatus.defeated ? 'defeated' : ''}" style="width:${bossStatus.defeated ? 100 : bossStatus.hpPct.toFixed(1)}%"></div>
              </div>
            </div>
          </div>
          ${bossStatus.defeated && !bossStatus.claimed
            ? `<button type="button" class="btn btn-sm btn-gold btn-block" id="dash-claim-boss">✦ Unleash Finisher &amp; Claim ¥${bossStatus.boss.rewardYen}</button>`
            : `<div class="small muted">${bossStatus.hits.length} habit hits this week (${bossStatus.totalDmg} DMG dealt).</div>`}
        </div>

        <div class="card card-gold">
          <div class="card-header">
            <div>
              <div class="card-eyebrow gold">★ Character Inspiration</div>
              <h3 class="card-title">${pinnedInspo ? S.escapeHtml(pinnedInspo.name) : 'Pin Your Muse'}</h3>
            </div>
            <button type="button" class="btn btn-xs btn-outline-gold" id="dash-open-inspo">Board ›</button>
          </div>
          ${pinnedInspo ? `
            <div style="display:flex;gap:12px;align-items:center;">
              <img src="${S.escapeHtml(pinnedInspo.image || 'assets/inspo-senshi.jpg')}" alt="${S.escapeHtml(pinnedInspo.name)}" class="inspo-thumb" />
              <div style="min-width:0;flex:1;">
                ${pinnedInspo.cue ? `<span class="chip cyan" style="margin-bottom:5px;">${S.escapeHtml(pinnedInspo.cue)}</span>` : ''}
                <p class="sensei-speech" style="margin-top:2px;">“${S.escapeHtml(pinnedInspo.reminder)}”</p>
              </div>
            </div>
          ` : `<div class="empty-state">Add your favorite anime character reminder to pin here!</div>`}
        </div>
      </div>

      <!-- QUICK CHECK-IN METRICS STRIP -->
      <div class="stat-grid-4">
        <button type="button" class="stat-tile cyan" style="cursor:pointer;" data-go-health="vitals">
          <span class="stat-key">Weight</span>
          <span class="stat-val">${latestMeas && latestMeas.weight ? latestMeas.weight : '—'}</span>
          <span class="stat-sub">${state.profile.weightUnit}</span>
        </button>
        <button type="button" class="stat-tile violet" style="cursor:pointer;" data-go-health="vitals">
          <span class="stat-key">Sleep</span>
          <span class="stat-val">${sleep ? sleep.hours + 'h' : '—'}</span>
          <span class="stat-sub">Goal ${targets.sleepHours}h</span>
        </button>
        <button type="button" class="stat-tile mint" style="cursor:pointer;" data-go-health="vitals">
          <span class="stat-key">Steps</span>
          <span class="stat-val">${mood && mood.steps ? (mood.steps >= 1000 ? (mood.steps / 1000).toFixed(1) + 'k' : mood.steps) : '—'}</span>
          <span class="stat-sub">Goal ${(targets.steps / 1000).toFixed(1)}k</span>
        </button>
        <button type="button" class="stat-tile gold" style="cursor:pointer;" data-go-health="vitals">
          <span class="stat-key">Mood</span>
          <span class="stat-val" style="font-size:16px;">${moodMeta ? moodMeta.emoji : '—'}</span>
          <span class="stat-sub">${moodMeta ? moodMeta.label : 'Check in'}</span>
        </button>
      </div>

      <div class="grid-2">
        <!-- HYDRATION CARD -->
        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-eyebrow">💧 Hydration</div>
              <h3 class="card-title mono">${waterMl} <span class="small muted">/ ${waterTarget} ml</span></h3>
            </div>
            <div class="flex-wrap">
              <button type="button" class="btn btn-xs btn-outline-cyan" data-add-water="250">+250ml</button>
              <button type="button" class="btn btn-xs btn-outline-cyan" data-add-water="500">+500ml</button>
            </div>
          </div>
          <div class="water-drops">
            ${Array.from({ length: Math.min(14, Math.max(8, waterTargetCups)) }, (_, i) => `
              <span class="water-pip ${i < waterCups ? 'filled' : ''}" title="${(i + 1) * 250} ml">💧</span>
            `).join('')}
          </div>
        </div>

        <!-- FASTING WIDGET -->
        <div class="card card-violet">
          <div class="card-header">
            <div>
              <div class="card-eyebrow violet">🌙 Intermittent Fasting</div>
              <h3 class="card-title">Metabolic Window</h3>
            </div>
          </div>
          ${fastHtml}
        </div>
      </div>

      <div class="grid-2">
        <!-- TRAINING CARD -->
        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-eyebrow">⚡ Training &amp; Workouts</div>
              <h3 class="card-title">${state.activeWorkout ? 'Session In Progress' : todayWorkouts.length ? `${todayWorkouts.length} Completed Today` : 'Ready to Train'}</h3>
            </div>
            <button type="button" class="btn btn-sm btn-outline-cyan" id="dash-go-train-btn">
              ${state.activeWorkout ? 'Resume' : 'Open Train'}
            </button>
          </div>
          ${state.activeWorkout ? `
            <div class="list-item">
              <div class="list-item-main">
                <p class="list-item-title"><span class="live-dot"></span>${S.escapeHtml(state.activeWorkout.name)}</p>
                <p class="list-item-sub">${state.activeWorkout.exercises.length} exercises active</p>
              </div>
              <button type="button" class="btn btn-xs btn-primary" id="dash-resume-wk-btn">Continue</button>
            </div>
          ` : todayWorkouts.length ? `
            <div class="list-stack">
              ${todayWorkouts.map((w) => `
                <div class="list-item">
                  <div class="list-item-main">
                    <p class="list-item-title">${S.escapeHtml(w.name)}</p>
                    <p class="list-item-sub">${Math.round((w.durationSec || 0) / 60)}m · ${w.exercises.length} exercises · ${Math.round(w.totalVolume || 0)} ${state.profile.weightUnit} vol</p>
                  </div>
                  <span class="chip mint">Done ✓</span>
                </div>
              `).join('')}
            </div>
          ` : `
            <div class="list-stack">
              ${state.routines.slice(0, 2).map((rt) => `
                <div class="list-item">
                  <div class="list-item-main">
                    <p class="list-item-title">${S.escapeHtml(rt.name)}</p>
                    <p class="list-item-sub">${S.escapeHtml(rt.tag || '')} · ${rt.exercises.length} exercises</p>
                  </div>
                  <button type="button" class="btn btn-xs btn-outline-cyan" data-start-routine="${rt.id}">Start</button>
                </div>
              `).join('')}
            </div>
          `}
        </div>

        <!-- MEDICATIONS & SUPPLEMENTS ADHERENCE -->
        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-eyebrow mint">💊 Meds &amp; Supplements</div>
              <h3 class="card-title">${medsTaken} / ${activeMeds.length} Taken</h3>
            </div>
            <button type="button" class="btn btn-sm btn-ghost" data-go-health="medical">Manage</button>
          </div>
          ${activeMeds.length ? `
            <div class="list-stack">
              ${activeMeds.map((med) => {
                const taken = dayMedLog[med.id] && dayMedLog[med.id].status === 'taken';
                const low = med.stock <= (med.lowStockAt || 5);
                return `
                  <div class="list-item">
                    <div class="list-item-main">
                      <p class="list-item-title">${S.escapeHtml(med.name)} <span class="small muted">(${S.escapeHtml(med.dosage)})</span></p>
                      <p class="list-item-sub">${S.escapeHtml(med.schedule)} · Stock: <span style="color:${low ? '#FF8AA0' : 'var(--text-muted)'}">${med.stock}</span></p>
                    </div>
                    <button type="button" class="btn btn-xs ${taken ? 'btn-mint' : 'btn-ghost'}" data-toggle-med="${med.id}">
                      ${taken ? 'Taken ✓' : 'Take'}
                    </button>
                  </div>
                `;
              }).join('')}
            </div>
          ` : `<div class="empty-state">No scheduled medications or supplements yet.</div>`}
        </div>
      </div>
    `;

    // Event bindings
    const sampleBtn = container.querySelector('#dash-load-sample-btn');
    if (sampleBtn) {
      sampleBtn.addEventListener('click', () => {
        S.loadSampleData();
        app.toast('✦ Loaded 7 days of sample Starlight data!');
        app.renderAll();
      });
    }

    container.querySelector('#dash-speak-quip').addEventListener('click', (e) => {
      if (global.SparkyModules.coach && global.SparkyModules.coach.speakText) {
        global.SparkyModules.coach.speakText(senseiLine, e.currentTarget, app);
      }
    });
    container.querySelector('#dash-save-quip').addEventListener('click', () => {
      if (global.SparkyModules.coach && global.SparkyModules.coach.openSaveOneLinerModal) {
        global.SparkyModules.coach.openSaveOneLinerModal(senseiLine, app);
      }
    });
    container.querySelector('#dash-next-quip').addEventListener('click', (e) => {
      if (global.SparkyModules.coach && global.SparkyModules.coach.generateFreshLine) {
        global.SparkyModules.coach.generateFreshLine(dateISO, app, e.currentTarget);
      }
    });
    container.querySelector('#dash-open-coach').addEventListener('click', () => {
      global.SparkyModules.coach.setSubTab('sensei');
      app.navigate('coach');
    });
    const openBossFn = () => {
      global.SparkyModules.coach.setSubTab('boss');
      app.navigate('coach');
    };
    container.querySelector('#dash-open-boss').addEventListener('click', openBossFn);
    container.querySelector('#dash-boss-banner').addEventListener('click', openBossFn);
    container.querySelector('#dash-yen-pill').addEventListener('click', openBossFn);
    const claimBossBtn = container.querySelector('#dash-claim-boss');
    if (claimBossBtn) {
      claimBossBtn.addEventListener('click', () => global.SparkyModules.coach.claimBossReward(dateISO, app));
    }

    container.querySelector('#dash-open-inspo').addEventListener('click', () => {
      global.SparkyModules.coach.setSubTab('inspo');
      app.navigate('coach');
    });

    container.querySelector('#dash-log-food-btn').addEventListener('click', () => {
      app.navigate('nutrition');
      global.SparkyModules.nutrition.openLogFoodModal(app, 'Breakfast');
    });

    container.querySelector('#dash-go-train-btn').addEventListener('click', () => app.navigate('workouts'));
    const resumeBtn = container.querySelector('#dash-resume-wk-btn');
    if (resumeBtn) resumeBtn.addEventListener('click', () => app.navigate('workouts'));

    const startFastBtn = container.querySelector('#dash-start-fast-btn');
    if (startFastBtn) {
      startFastBtn.addEventListener('click', () => {
        const st = S.getState();
        st.activeFast = { id: S.uid('fast'), startedAt: Date.now(), targetHours: 16, label: '16:8 Classic' };
        S.saveState();
        app.toast('🌙 16:8 Fast started!');
        app.renderAll();
      });
    }

    container.querySelectorAll('[data-add-water]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const delta = Number(btn.dataset.addWater) || 250;
        const st = S.getState();
        st.waterLogs[dateISO] = (st.waterLogs[dateISO] || 0) + delta;
        S.saveState();
        app.toast(`💧 +${delta} ml logged (${st.waterLogs[dateISO]} ml total)`);
        app.renderAll();
        app.checkDailyMilestones(dateISO);
      });
    });

    container.querySelectorAll('[data-start-routine]').forEach((btn) => {
      btn.addEventListener('click', () => {
        global.SparkyModules.workouts.startRoutine(btn.dataset.startRoutine, app);
        app.navigate('workouts');
      });
    });

    container.querySelectorAll('[data-toggle-med]').forEach((btn) => {
      btn.addEventListener('click', () => {
        global.SparkyModules.health.toggleMedTaken(btn.dataset.toggleMed, dateISO, app);
      });
    });

    container.querySelectorAll('[data-go-health]').forEach((btn) => {
      btn.addEventListener('click', () => {
        global.SparkyModules.health.setSubTab(btn.dataset.goHealth);
        app.navigate('health');
      });
    });
  }

  global.SparkyModules = global.SparkyModules || {};
  global.SparkyModules.dashboard = { render };
})(window);
