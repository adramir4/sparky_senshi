/* ==========================================================================
   Sparky Senshi — Workouts, Routines, Exercise DB & Interval HUD Module
   Sub-tabs: Active | Routines | Exercises | HUD Timer | History
   ========================================================================== */

(function (global) {
  'use strict';

  const S = global.SparkyStore;
  let subTab = 'active';
  let exSearch = '';
  let exMuscle = 'All';

  // Interval HUD state
  const hud = {
    mode: 'Tabata',
    workSec: 20,
    restSec: 10,
    rounds: 8,
    running: false,
    phase: 'prep', // 'prep' | 'work' | 'rest' | 'done'
    round: 1,
    remaining: 5,
    timerId: null
  };

  function setSubTab(t) { subTab = t; }

  function startRoutine(routineId, app) {
    const state = S.getState();
    const rt = state.routines.find((r) => r.id === routineId);
    if (!rt) return;

    state.activeWorkout = {
      id: S.uid('aw'),
      name: rt.name,
      routineId: rt.id,
      startedAt: Date.now(),
      exercises: rt.exercises.map((item) => {
        const meta = S.findExercise(item.exerciseId) || { name: 'Exercise' };
        return {
          exerciseId: item.exerciseId,
          name: meta.name,
          restSec: item.restSec || 60,
          sets: Array.from({ length: item.targetSets || 3 }, () => ({
            weight: item.defaultWeight || 0,
            reps: item.targetReps || 10,
            rpe: 8,
            type: 'W',
            done: false
          }))
        };
      })
    };
    S.saveState();
    subTab = 'active';
    app.toast(`⚡ Started "${rt.name}"!`);
    app.renderAll();
  }

  function startEmptyWorkout(app) {
    const state = S.getState();
    state.activeWorkout = {
      id: S.uid('aw'),
      name: 'Freestyle Starlight Session',
      routineId: null,
      startedAt: Date.now(),
      exercises: []
    };
    S.saveState();
    subTab = 'active';
    app.renderAll();
  }

  function render(container, app) {
    const state = S.getState();
    container.innerHTML = `
      <div class="segmented">
        <button type="button" class="seg-btn ${subTab === 'active' ? 'active' : ''}" data-sub="active">${state.activeWorkout ? '⚡ Active' : 'Session'}</button>
        <button type="button" class="seg-btn ${subTab === 'routines' ? 'active' : ''}" data-sub="routines">Routines</button>
        <button type="button" class="seg-btn ${subTab === 'exercises' ? 'active' : ''}" data-sub="exercises">Exercises</button>
        <button type="button" class="seg-btn ${subTab === 'hud' ? 'active' : ''}" data-sub="hud">Interval HUD</button>
        <button type="button" class="seg-btn ${subTab === 'history' ? 'active' : ''}" data-sub="history">History</button>
      </div>
      <div id="workouts-subview" class="list-stack" style="gap:14px;"></div>
    `;

    container.querySelectorAll('[data-sub]').forEach((btn) => {
      btn.addEventListener('click', () => {
        subTab = btn.dataset.sub;
        render(container, app);
      });
    });

    const mount = container.querySelector('#workouts-subview');
    if (subTab === 'active') renderActive(mount, app);
    else if (subTab === 'routines') renderRoutines(mount, app);
    else if (subTab === 'exercises') renderExercises(mount, app);
    else if (subTab === 'hud') renderHUD(mount, app);
    else renderHistory(mount, app);
  }

  /* -------------------- SUB-TAB 1: ACTIVE WORKOUT -------------------- */
  function renderActive(mount, app) {
    const state = S.getState();
    const aw = state.activeWorkout;
    const unit = state.profile.weightUnit;

    if (!aw) {
      mount.innerHTML = `
        <div class="card card-hero">
          <div class="card-eyebrow">⚡ Workout Launchpad</div>
          <h3 class="card-title">Start a Training Session</h3>
          <p class="card-subtitle mb-12">Track sets, reps, weight, RPE, automatic rest timers, and personal records (PRs).</p>
          <button type="button" class="btn btn-primary btn-block mb-12" id="wk-start-empty-btn">+ Start Empty Workout</button>
          <div class="divider"></div>
          <div class="card-eyebrow violet mb-8">Quick-Start Routines</div>
          <div class="list-stack">
            ${state.routines.map((rt) => `
              <div class="list-item">
                <div class="list-item-main">
                  <p class="list-item-title">${S.escapeHtml(rt.name)}</p>
                  <p class="list-item-sub">${S.escapeHtml(rt.tag || '')} · ${rt.exercises.length} exercises</p>
                </div>
                <button type="button" class="btn btn-sm btn-outline-cyan" data-launch-rt="${rt.id}">Start</button>
              </div>
            `).join('')}
          </div>
        </div>
      `;
      mount.querySelector('#wk-start-empty-btn').addEventListener('click', () => startEmptyWorkout(app));
      mount.querySelectorAll('[data-launch-rt]').forEach((b) => {
        b.addEventListener('click', () => startRoutine(b.dataset.launchRt, app));
      });
      return;
    }

    const elapsedSec = Math.floor((Date.now() - aw.startedAt) / 1000);
    let totalVol = 0;
    let doneSets = 0;
    aw.exercises.forEach((ex) => ex.sets.forEach((s) => {
      if (s.done) {
        doneSets++;
        totalVol += (Number(s.weight) || 0) * (Number(s.reps) || 0);
      }
    }));

    mount.innerHTML = `
      <div class="card card-hero">
        <div class="flex-between" style="flex-wrap:wrap;gap:8px;">
          <div>
            <div class="card-eyebrow"><span class="live-dot"></span>Active Session</div>
            <input type="text" class="input input-sm" id="aw-title-in" value="${S.escapeHtml(aw.name)}" style="font-weight:800;max-width:290px;" />
          </div>
          <div class="flex-wrap">
            <span class="chip cyan mono">${S.formatDuration(elapsedSec)}</span>
            <span class="chip violet mono">${doneSets} sets · ${Math.round(totalVol)} ${unit}</span>
          </div>
        </div>
        <div class="btn-row mt-12">
          <button type="button" class="btn btn-sm btn-outline-cyan" id="aw-add-ex-btn">+ Add Exercise</button>
          <button type="button" class="btn btn-sm btn-mint" id="aw-finish-btn">Finish &amp; Save</button>
          <button type="button" class="btn btn-sm btn-danger" id="aw-discard-btn">Discard</button>
        </div>
      </div>

      ${aw.exercises.length === 0 ? `<div class="empty-state">Tap "+ Add Exercise" above to start logging sets.</div>` : ''}

      ${aw.exercises.map((ex, eIdx) => {
        const meta = S.findExercise(ex.exerciseId);
        return `
          <div class="card">
            <div class="flex-between mb-8">
              <div>
                <h4 class="card-title">${S.escapeHtml(ex.name)}</h4>
                <div class="small muted">${meta ? `${meta.muscle} · ${meta.cue}` : ''}</div>
              </div>
              <button type="button" class="btn btn-xs btn-danger" data-rem-ex="${eIdx}">Remove</button>
            </div>

            <table class="set-table">
              <thead>
                <tr><th>Set</th><th>${unit}</th><th>Reps</th><th>RPE</th><th>Done</th><th></th></tr>
              </thead>
              <tbody>
                ${ex.sets.map((s, sIdx) => `
                  <tr class="set-row ${s.done ? 'done' : ''}">
                    <td class="mono small muted">${sIdx + 1}</td>
                    <td><input type="number" step="2.5" class="input input-sm mono" style="text-align:center;" value="${s.weight}" data-set-field="weight" data-e="${eIdx}" data-s="${sIdx}" /></td>
                    <td><input type="number" class="input input-sm mono" style="text-align:center;" value="${s.reps}" data-set-field="reps" data-e="${eIdx}" data-s="${sIdx}" /></td>
                    <td><input type="number" step="0.5" min="5" max="10" class="input input-sm mono" style="text-align:center;" value="${s.rpe}" data-set-field="rpe" data-e="${eIdx}" data-s="${sIdx}" /></td>
                    <td><button type="button" class="set-check-btn ${s.done ? 'checked' : ''}" data-toggle-set="${eIdx}:${sIdx}">${s.done ? '✓' : '○'}</button></td>
                    <td><button type="button" class="btn btn-xs btn-ghost" data-del-set="${eIdx}:${sIdx}" title="Remove set">✕</button></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>

            <div class="flex-between mt-8">
              <button type="button" class="btn btn-xs btn-outline-violet" data-add-set="${eIdx}">+ Add Set</button>
              <button type="button" class="btn btn-xs btn-ghost" data-rest-sec="${ex.restSec || 60}">⏱ Rest ${ex.restSec || 60}s</button>
            </div>
          </div>
        `;
      }).join('')}
    `;

    mount.querySelector('#aw-title-in').addEventListener('change', (e) => {
      aw.name = e.target.value.trim() || 'Workout';
      S.saveState();
    });

    mount.querySelector('#aw-add-ex-btn').addEventListener('click', () => openExercisePickerModal(app, (ex) => {
      aw.exercises.push({
        exerciseId: ex.id,
        name: ex.name,
        restSec: 60,
        sets: [
          { weight: 0, reps: 10, rpe: 8, type: 'W', done: false },
          { weight: 0, reps: 10, rpe: 8, type: 'W', done: false },
          { weight: 0, reps: 10, rpe: 8, type: 'W', done: false }
        ]
      });
      S.saveState();
      renderActive(mount, app);
    }));

    mount.querySelectorAll('[data-set-field]').forEach((inp) => {
      inp.addEventListener('change', () => {
        const eIdx = Number(inp.dataset.e);
        const sIdx = Number(inp.dataset.s);
        aw.exercises[eIdx].sets[sIdx][inp.dataset.setField] = Number(inp.value) || 0;
        S.saveState();
      });
    });

    mount.querySelectorAll('[data-toggle-set]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [eIdx, sIdx] = btn.dataset.toggleSet.split(':').map(Number);
        const set = aw.exercises[eIdx].sets[sIdx];
        set.done = !set.done;
        S.saveState();
        if (set.done) {
          app.startRestTimer(aw.exercises[eIdx].restSec || 60, aw.exercises[eIdx].name);
        }
        renderActive(mount, app);
      });
    });

    mount.querySelectorAll('[data-add-set]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ex = aw.exercises[Number(btn.dataset.addSet)];
        const prev = ex.sets[ex.sets.length - 1] || { weight: 0, reps: 10, rpe: 8 };
        ex.sets.push({ weight: prev.weight, reps: prev.reps, rpe: prev.rpe, type: 'W', done: false });
        S.saveState();
        renderActive(mount, app);
      });
    });

    mount.querySelectorAll('[data-del-set]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [eIdx, sIdx] = btn.dataset.delSet.split(':').map(Number);
        aw.exercises[eIdx].sets.splice(sIdx, 1);
        S.saveState();
        renderActive(mount, app);
      });
    });

    mount.querySelectorAll('[data-rem-ex]').forEach((btn) => {
      btn.addEventListener('click', () => {
        aw.exercises.splice(Number(btn.dataset.remEx), 1);
        S.saveState();
        renderActive(mount, app);
      });
    });

    mount.querySelectorAll('[data-rest-sec]').forEach((btn) => {
      btn.addEventListener('click', () => app.startRestTimer(Number(btn.dataset.restSec) || 60, 'Rest Timer'));
    });

    mount.querySelector('#aw-discard-btn').addEventListener('click', () => {
      if (!confirm('Discard active workout session?')) return;
      state.activeWorkout = null;
      app.stopRestTimer();
      S.saveState();
      app.toast('Workout discarded');
      app.renderAll();
    });

    mount.querySelector('#aw-finish-btn').addEventListener('click', () => {
      const prsBefore = S.getExercisePRs();
      let newPRCount = 0;
      aw.exercises.forEach((ex) => {
        const prev = prsBefore[ex.exerciseId];
        ex.sets.forEach((s) => {
          if (!s.done) return;
          const rm = S.estimate1RM(s.weight, s.reps);
          if (rm > 0 && (!prev || rm > prev.best1RM)) newPRCount++;
        });
      });

      state.workoutLogs.unshift({
        id: S.uid('wk'),
        date: app.getSelectedDate(),
        name: aw.name,
        routineId: aw.routineId,
        durationSec: Math.max(60, Math.floor((Date.now() - aw.startedAt) / 1000)),
        totalVolume: Math.round(totalVol),
        exercises: aw.exercises
      });
      state.activeWorkout = null;
      app.stopRestTimer();
      S.saveState();
      app.playBeep(660, 0.14);
      app.toast(newPRCount > 0 ? `🏆 Workout saved with ${newPRCount} new PR(s)!` : '⚡ Workout saved to history!');
      subTab = 'history';
      app.renderAll();
      if (!app.triggerMilestone('workout_complete', app.getSelectedDate(), { force: true })) {
        app.checkDailyMilestones(app.getSelectedDate());
      } else {
        app.checkDailyMilestones(app.getSelectedDate());
      }
    });
  }

  function openExercisePickerModal(app, onPick) {
    const all = S.getAllExercises();
    app.openModal('Select Exercise', `
      <div class="field"><input class="input" id="ep-q" placeholder="Search by name or muscle..." autocomplete="off" /></div>
      <div id="ep-list" class="list-stack" style="max-height:360px;overflow-y:auto;"></div>
    `);
    const qEl = document.getElementById('ep-q');
    const listEl = document.getElementById('ep-list');

    function draw() {
      const q = qEl.value.trim().toLowerCase();
      const items = all.filter((e) => !q || e.name.toLowerCase().includes(q) || e.muscle.toLowerCase().includes(q));
      listEl.innerHTML = items.map((e) => `
        <div class="list-item">
          <div class="list-item-main">
            <p class="list-item-title">${S.escapeHtml(e.name)}</p>
            <p class="list-item-sub">${S.escapeHtml(e.muscle)} · ${S.escapeHtml(e.equipment)}</p>
          </div>
          <button type="button" class="btn btn-xs btn-outline-cyan" data-ep="${e.id}">Add</button>
        </div>
      `).join('');
      listEl.querySelectorAll('[data-ep]').forEach((b) => {
        b.addEventListener('click', () => {
          const ex = all.find((x) => x.id === b.dataset.ep);
          app.closeModal();
          if (ex) onPick(ex);
        });
      });
    }
    qEl.addEventListener('input', draw);
    draw();
    qEl.focus();
  }

  /* -------------------- SUB-TAB 2: ROUTINES -------------------- */
  function renderRoutines(mount, app) {
    const state = S.getState();
    mount.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <div class="card-eyebrow violet">📋 Workout Plans &amp; Templates</div>
            <h3 class="card-title">${state.routines.length} Saved Routines</h3>
          </div>
          <button type="button" class="btn btn-sm btn-primary" id="new-rt-btn">+ New Routine</button>
        </div>
        <div class="list-stack">
          ${state.routines.map((rt) => `
            <div class="list-item" style="flex-direction:column;align-items:stretch;gap:8px;">
              <div class="flex-between">
                <div>
                  <p class="list-item-title">${S.escapeHtml(rt.name)}</p>
                  <p class="list-item-sub">${S.escapeHtml(rt.tag || 'Custom')} · ${rt.exercises.length} exercises</p>
                </div>
                <div class="flex-wrap">
                  <button type="button" class="btn btn-xs btn-primary" data-run-rt="${rt.id}">Start</button>
                  <button type="button" class="btn btn-xs btn-danger" data-del-rt="${rt.id}">✕</button>
                </div>
              </div>
              <div class="small muted">
                ${rt.exercises.map((e) => {
                  const meta = S.findExercise(e.exerciseId);
                  return `${meta ? meta.name : e.exerciseId} (${e.targetSets}×${e.targetReps})`;
                }).join(' · ')}
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;

    mount.querySelector('#new-rt-btn').addEventListener('click', () => openNewRoutineModal(app));
    mount.querySelectorAll('[data-run-rt]').forEach((b) => {
      b.addEventListener('click', () => startRoutine(b.dataset.runRt, app));
    });
    mount.querySelectorAll('[data-del-rt]').forEach((b) => {
      b.addEventListener('click', () => {
        const st = S.getState();
        st.routines = st.routines.filter((r) => r.id !== b.dataset.delRt);
        S.saveState();
        app.toast('Routine deleted');
        renderRoutines(mount, app);
      });
    });
  }

  function openNewRoutineModal(app) {
    const allEx = S.getAllExercises();
    let chosen = [];
    app.openModal('Create Workout Routine', `
      <div class="field-row">
        <div class="field"><label>Routine Name</label><input class="input" id="nr-name" placeholder="e.g. Push Day A" /></div>
        <div class="field"><label>Tag / Est. Duration</label><input class="input" id="nr-tag" placeholder="Strength · 40m" /></div>
      </div>
      <div class="field">
        <label>Add Exercise to Plan</label>
        <div class="flex-between">
          <select class="select" id="nr-ex-sel">${allEx.map((e) => `<option value="${e.id}">${S.escapeHtml(e.name)} (${e.muscle})</option>`).join('')}</select>
          <button type="button" class="btn btn-sm btn-outline-cyan" id="nr-add-ex" style="flex-shrink:0;">+ Add</button>
        </div>
      </div>
      <div id="nr-list" class="list-stack mb-12"></div>
      <button type="button" class="btn btn-primary btn-block" id="nr-save">Save Routine</button>
    `);

    const listEl = document.getElementById('nr-list');
    function draw() {
      listEl.innerHTML = chosen.length
        ? chosen.map((c, idx) => `
          <div class="list-item">
            <div class="list-item-main">
              <p class="list-item-title">${S.escapeHtml(c.name)}</p>
              <p class="list-item-sub">${c.targetSets} sets × ${c.targetReps} reps · ${c.restSec}s rest</p>
            </div>
            <button type="button" class="btn btn-xs btn-danger" data-rm="${idx}">✕</button>
          </div>
        `).join('')
        : `<div class="small dim">Add at least one exercise above.</div>`;
      listEl.querySelectorAll('[data-rm]').forEach((b) => {
        b.addEventListener('click', () => { chosen.splice(Number(b.dataset.rm), 1); draw(); });
      });
    }
    document.getElementById('nr-add-ex').addEventListener('click', () => {
      const id = document.getElementById('nr-ex-sel').value;
      const meta = allEx.find((e) => e.id === id);
      if (meta) chosen.push({ exerciseId: meta.id, name: meta.name, targetSets: 3, targetReps: 10, defaultWeight: 0, restSec: 75 });
      draw();
    });
    document.getElementById('nr-save').addEventListener('click', () => {
      const name = document.getElementById('nr-name').value.trim();
      if (!name || !chosen.length) { app.toast('Name your routine and add at least 1 exercise.'); return; }
      const st = S.getState();
      st.routines.unshift({
        id: S.uid('rt'),
        name,
        tag: document.getElementById('nr-tag').value.trim() || 'Custom',
        exercises: chosen.map(({ name: _n, ...rest }) => rest)
      });
      S.saveState();
      app.closeModal();
      app.toast(`Saved routine "${name}"!`);
      app.renderAll();
    });
    draw();
  }

  /* -------------------- SUB-TAB 3: EXERCISE LIBRARY -------------------- */
  function renderExercises(mount, app) {
    const all = S.getAllExercises();
    const prs = S.getExercisePRs();
    const unit = S.getState().profile.weightUnit;
    const muscles = ['All', ...new Set(all.map((e) => e.muscle))];
    const filtered = all.filter((e) => {
      const mOk = exMuscle === 'All' || e.muscle === exMuscle;
      const qOk = !exSearch || e.name.toLowerCase().includes(exSearch.toLowerCase());
      return mOk && qOk;
    });

    mount.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <div class="card-eyebrow">🏋️ Exercise Library</div>
            <h3 class="card-title">${all.length} Exercises &amp; PRs</h3>
          </div>
          <button type="button" class="btn btn-sm btn-primary" id="new-ex-btn">+ Custom Exercise</button>
        </div>
        <div class="field-row">
          <input type="text" class="input" id="ex-q-in" placeholder="Search exercises..." value="${S.escapeHtml(exSearch)}" />
          <select class="select" id="ex-m-sel">${muscles.map((m) => `<option ${m === exMuscle ? 'selected' : ''}>${m}</option>`).join('')}</select>
        </div>
        <div class="list-stack mt-12">
          ${filtered.map((ex) => {
            const pr = prs[ex.id];
            return `
              <div class="list-item">
                <div class="list-item-main">
                  <p class="list-item-title">${S.escapeHtml(ex.name)}</p>
                  <p class="list-item-sub">${S.escapeHtml(ex.muscle)} · ${S.escapeHtml(ex.equipment)}</p>
                  <div class="small dim" style="margin-top:3px;">${S.escapeHtml(ex.cue || '')}</div>
                </div>
                ${pr && pr.best1RM > 0 ? `<span class="chip gold mono">PR ${pr.best1RM} ${unit}</span>` : ''}
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;

    mount.querySelector('#ex-q-in').addEventListener('input', (e) => { exSearch = e.target.value; renderExercises(mount, app); });
    mount.querySelector('#ex-m-sel').addEventListener('change', (e) => { exMuscle = e.target.value; renderExercises(mount, app); });
    mount.querySelector('#new-ex-btn').addEventListener('click', () => {
      app.openModal('New Custom Exercise', `
        <form id="ce-form">
          <div class="field"><label>Exercise Name</label><input class="input" id="ce-name" required /></div>
          <div class="field-row">
            <div class="field"><label>Muscle Group</label>
              <select class="select" id="ce-muscle"><option>Chest</option><option>Back</option><option>Legs</option><option>Glutes</option><option>Shoulders</option><option>Arms</option><option>Core</option><option>Cardio</option><option>Full Body</option></select>
            </div>
            <div class="field"><label>Equipment</label>
              <select class="select" id="ce-eq"><option>Bodyweight</option><option>Dumbbell</option><option>Barbell</option><option>Cable</option><option>Machine</option><option>Kettlebell</option><option>Band</option></select>
            </div>
          </div>
          <div class="field"><label>Form Cue</label><input class="input" id="ce-cue" placeholder="Key coaching tip..." /></div>
          <button type="submit" class="btn btn-primary btn-block">Save Exercise</button>
        </form>
      `);
      document.getElementById('ce-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const st = S.getState();
        st.customExercises.unshift({
          id: S.uid('cex'), name: document.getElementById('ce-name').value.trim(),
          muscle: document.getElementById('ce-muscle').value, equipment: document.getElementById('ce-eq').value,
          type: 'strength', cue: document.getElementById('ce-cue').value.trim()
        });
        S.saveState();
        app.closeModal();
        app.toast('Custom exercise saved!');
        renderExercises(mount, app);
      });
    });
  }

  /* -------------------- SUB-TAB 4: INTERVAL / TABATA / EMOM HUD -------------------- */
  function renderHUD(mount, app) {
    const phaseLabel = hud.phase === 'prep' ? 'GET READY' : hud.phase === 'work' ? 'WORK · MAX FOCUS' : hud.phase === 'rest' ? 'RECOVER & BREATHE' : 'SESSION COMPLETE ✦';

    mount.innerHTML = `
      <div class="card card-hero">
        <div class="card-header">
          <div>
            <div class="card-eyebrow">⏱ Active Workout HUD</div>
            <h3 class="card-title">Tabata / EMOM / HIIT Timer</h3>
          </div>
          <span class="chip cyan mono">Round ${Math.min(hud.round, hud.rounds)} / ${hud.rounds}</span>
        </div>

        <div class="hud-display mb-12">
          <div class="card-eyebrow ${hud.phase === 'rest' ? 'gold' : hud.phase === 'prep' ? 'violet' : ''}" id="hud-phase-lbl">${phaseLabel}</div>
          <div class="hud-clock ${hud.phase}" id="hud-clock-val">${S.formatDuration(hud.remaining)}</div>
        </div>

        <div class="btn-row mb-12">
          <button type="button" class="btn ${hud.running ? 'btn-gold' : 'btn-primary'}" id="hud-toggle-btn">${hud.running ? 'Pause' : 'Start HUD'}</button>
          <button type="button" class="btn btn-ghost" id="hud-reset-btn">Reset</button>
        </div>

        <div class="flex-wrap mb-12">
          <button type="button" class="btn btn-xs btn-outline-cyan" data-hud-preset="20:10:8">Tabata (20/10 × 8)</button>
          <button type="button" class="btn btn-xs btn-outline-violet" data-hud-preset="45:15:10">EMOM (45/15 × 10)</button>
          <button type="button" class="btn btn-xs btn-outline-gold" data-hud-preset="40:20:6">HIIT (40/20 × 6)</button>
        </div>

        <div class="field-row-3">
          <div class="field"><label>Work (sec)</label><input type="number" min="5" class="input" id="hud-work" value="${hud.workSec}" /></div>
          <div class="field"><label>Rest (sec)</label><input type="number" min="0" class="input" id="hud-rest" value="${hud.restSec}" /></div>
          <div class="field"><label>Rounds</label><input type="number" min="1" class="input" id="hud-rounds" value="${hud.rounds}" /></div>
        </div>
      </div>
    `;

    mount.querySelector('#hud-toggle-btn').addEventListener('click', () => {
      if (hud.running) {
        clearInterval(hud.timerId);
        hud.running = false;
        renderHUD(mount, app);
        return;
      }
      if (hud.phase === 'done') { hud.phase = 'prep'; hud.round = 1; hud.remaining = 5; }
      hud.running = true;
      app.playBeep(520, 0.1);
      hud.timerId = setInterval(() => {
        hud.remaining--;
        if (hud.remaining <= 3 && hud.remaining > 0) app.playBeep(440, 0.06);
        if (hud.remaining <= 0) {
          if (hud.phase === 'prep') {
            hud.phase = 'work';
            hud.remaining = hud.workSec;
            app.playBeep(880, 0.18);
          } else if (hud.phase === 'work') {
            if (hud.round >= hud.rounds) {
              hud.phase = 'done';
              hud.running = false;
              clearInterval(hud.timerId);
              app.playBeep(1046, 0.3);
              app.toast('✦ Interval HUD Complete!');
            } else if (hud.restSec > 0) {
              hud.phase = 'rest';
              hud.remaining = hud.restSec;
              app.playBeep(330, 0.16);
            } else {
              hud.round++;
              hud.remaining = hud.workSec;
              app.playBeep(880, 0.18);
            }
          } else if (hud.phase === 'rest') {
            hud.round++;
            hud.phase = 'work';
            hud.remaining = hud.workSec;
            app.playBeep(880, 0.18);
          }
        }
        const clk = document.getElementById('hud-clock-val');
        const lbl = document.getElementById('hud-phase-lbl');
        if (clk && lbl) {
          clk.textContent = S.formatDuration(hud.remaining);
          clk.className = `hud-clock ${hud.phase}`;
          lbl.textContent = hud.phase === 'prep' ? 'GET READY' : hud.phase === 'work' ? `WORK · ROUND ${hud.round}/${hud.rounds}` : hud.phase === 'rest' ? 'RECOVER & BREATHE' : 'SESSION COMPLETE ✦';
          if (!hud.running) renderHUD(mount, app);
        } else if (!hud.running) {
          clearInterval(hud.timerId);
        }
      }, 1000);
      renderHUD(mount, app);
    });

    mount.querySelector('#hud-reset-btn').addEventListener('click', () => {
      clearInterval(hud.timerId);
      hud.running = false;
      hud.phase = 'prep';
      hud.round = 1;
      hud.remaining = 5;
      renderHUD(mount, app);
    });

    mount.querySelectorAll('[data-hud-preset]').forEach((b) => {
      b.addEventListener('click', () => {
        const [w, r, rd] = b.dataset.hudPreset.split(':').map(Number);
        clearInterval(hud.timerId);
        hud.running = false; hud.workSec = w; hud.restSec = r; hud.rounds = rd;
        hud.phase = 'prep'; hud.round = 1; hud.remaining = 5;
        renderHUD(mount, app);
      });
    });

    ['hud-work', 'hud-rest', 'hud-rounds'].forEach((id) => {
      mount.querySelector('#' + id).addEventListener('change', () => {
        hud.workSec = Math.max(5, Number(document.getElementById('hud-work').value) || 20);
        hud.restSec = Math.max(0, Number(document.getElementById('hud-rest').value) || 10);
        hud.rounds = Math.max(1, Number(document.getElementById('hud-rounds').value) || 8);
      });
    });
  }

  /* -------------------- SUB-TAB 5: WORKOUT HISTORY -------------------- */
  function renderHistory(mount, app) {
    const state = S.getState();
    const unit = state.profile.weightUnit;

    mount.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <div class="card-eyebrow">📜 Training Log</div>
            <h3 class="card-title">${state.workoutLogs.length} Logged Sessions</h3>
          </div>
        </div>
        ${state.workoutLogs.length ? `
          <div class="list-stack">
            ${state.workoutLogs.map((wk) => `
              <div class="list-item" style="flex-direction:column;align-items:stretch;gap:8px;">
                <div class="flex-between">
                  <div>
                    <p class="list-item-title">${S.escapeHtml(wk.name)}</p>
                    <p class="list-item-sub">${wk.date} · ${Math.round((wk.durationSec || 0) / 60)}m · ${Math.round(wk.totalVolume || 0)} ${unit} total volume</p>
                  </div>
                  <button type="button" class="btn btn-xs btn-danger" data-del-wk="${wk.id}">✕</button>
                </div>
                <div class="small muted">
                  ${(wk.exercises || []).map((ex) => {
                    const done = (ex.sets || []).filter((s) => s.done);
                    const best = done.reduce((m, s) => Math.max(m, Number(s.weight) || 0), 0);
                    return `${ex.name}: ${done.length} sets${best > 0 ? ` (top ${best} ${unit})` : ''}`;
                  }).join(' · ')}
                </div>
              </div>
            `).join('')}
          </div>
        ` : `<div class="empty-state">No workouts logged yet. Launch a routine from the Session tab!</div>`}
      </div>
    `;

    mount.querySelectorAll('[data-del-wk]').forEach((b) => {
      b.addEventListener('click', () => {
        const st = S.getState();
        st.workoutLogs = st.workoutLogs.filter((w) => w.id !== b.dataset.delWk);
        S.saveState();
        app.toast('Workout log deleted');
        renderHistory(mount, app);
      });
    });
  }

  global.SparkyModules = global.SparkyModules || {};
  global.SparkyModules.workouts = { render, setSubTab, startRoutine, startEmptyWorkout };
})(window);
