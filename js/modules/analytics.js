/* ==========================================================================
   Sparky Senshi — Analytics & Trends Module
   ========================================================================== */

(function (global) {
  'use strict';

  const S = global.SparkyStore;
  const C = global.SparkyCharts;
  let rangeDays = 14;

  function render(container, app) {
    const state = S.getState();
    const endISO = app.getSelectedDate();
    const dates = S.getPastDates(rangeDays, endISO);
    const targets = state.profile.targets;
    const unit = state.profile.weightUnit;

    // Daily nutrition arrays
    const calPoints = [];
    const proPoints = [];
    const waterPoints = [];
    const sleepPoints = [];
    let loggedCalDays = 0, calSum = 0, proSum = 0, sleepSum = 0, sleepDays = 0;

    dates.forEach((d) => {
      const { totals } = S.getDayNutrition(d);
      const short = d.slice(5);
      calPoints.push({ label: d, short, value: totals.cal });
      proPoints.push({ label: d, short, value: totals.p });
      waterPoints.push({ label: d, short, value: state.waterLogs[d] || 0 });
      const sl = state.sleepLogs[d] ? Number(state.sleepLogs[d].hours) : 0;
      sleepPoints.push({ label: d, short, value: sl });
      if (totals.cal > 0) { loggedCalDays++; calSum += totals.cal; proSum += totals.p; }
      if (sl > 0) { sleepDays++; sleepSum += sl; }
    });

    const avgCal = loggedCalDays ? Math.round(calSum / loggedCalDays) : 0;
    const avgPro = loggedCalDays ? S.round1(proSum / loggedCalDays) : 0;
    const avgSleep = sleepDays ? S.round1(sleepSum / sleepDays) : 0;

    // Weight series
    const weightMap = {};
    state.measurements.forEach((m) => { if (m.weight) weightMap[m.date] = m.weight; });
    const weightPoints = dates
      .filter((d) => weightMap[d] != null)
      .map((d) => ({ label: d, short: d.slice(5), value: weightMap[d] }));
    const weightDelta = weightPoints.length >= 2
      ? S.round1(weightPoints[weightPoints.length - 1].value - weightPoints[0].value)
      : null;

    // Workout summary in range
    const dateSet = new Set(dates);
    const rangeWorkouts = state.workoutLogs.filter((w) => dateSet.has(w.date));
    const totalVol = rangeWorkouts.reduce((a, b) => a + (Number(b.totalVolume) || 0), 0);
    const volByDate = {};
    rangeWorkouts.forEach((w) => { volByDate[w.date] = (volByDate[w.date] || 0) + (Number(w.totalVolume) || 0); });
    const volPoints = dates.map((d) => ({ label: d, short: d.slice(5), value: volByDate[d] || 0 }));

    // Top PRs
    const prs = S.getExercisePRs();
    const prList = Object.keys(prs)
      .map((id) => ({ id, meta: S.findExercise(id), ...prs[id] }))
      .filter((p) => p.meta && p.best1RM > 0)
      .sort((a, b) => b.best1RM - a.best1RM)
      .slice(0, 6);

    container.innerHTML = `
      <div class="flex-between" style="flex-wrap:wrap;gap:8px;">
        <div>
          <div class="card-eyebrow">📈 Performance &amp; Health Analytics</div>
          <h2 class="card-title">Last ${rangeDays} Days Overview</h2>
        </div>
        <div class="segmented" style="max-width:260px;">
          ${[7, 14, 30, 90].map((d) => `
            <button type="button" class="seg-btn ${rangeDays === d ? 'active' : ''}" data-range="${d}">${d}D</button>
          `).join('')}
        </div>
      </div>

      <div class="stat-grid-4">
        <div class="stat-tile gold"><span class="stat-key">Avg Kcal</span><span class="stat-val">${avgCal || '—'}</span><span class="stat-sub">Goal ${targets.calories}</span></div>
        <div class="stat-tile cyan"><span class="stat-key">Avg Protein</span><span class="stat-val">${avgPro ? avgPro + 'g' : '—'}</span><span class="stat-sub">Goal ${targets.protein}g</span></div>
        <div class="stat-tile violet"><span class="stat-key">Workouts</span><span class="stat-val">${rangeWorkouts.length}</span><span class="stat-sub">${Math.round(totalVol)} ${unit}</span></div>
        <div class="stat-tile mint"><span class="stat-key">Avg Sleep</span><span class="stat-val">${avgSleep ? avgSleep + 'h' : '—'}</span><span class="stat-sub">Goal ${targets.sleepHours}h</span></div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-eyebrow gold">🔥 Calorie Intake vs Goal</div>
              <h3 class="card-title">${avgCal} kcal/day avg</h3>
            </div>
          </div>
          <div class="chart-box">
            ${C.renderBarChart(calPoints, { target: targets.calories, color: '#00D4FF', overColor: '#FFD166', unit: 'kcal' })}
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-eyebrow">⚖️ Body Weight Trend</div>
              <h3 class="card-title">${weightPoints.length ? `${weightPoints[weightPoints.length - 1].value} ${unit}` : 'No Weigh-ins'}
                ${weightDelta !== null ? `<span class="chip ${weightDelta <= 0 ? 'mint' : 'violet'}" style="margin-left:6px;">${weightDelta > 0 ? '+' : ''}${weightDelta} ${unit}</span>` : ''}
              </h3>
            </div>
          </div>
          <div class="chart-box">
            ${C.renderLineChart(weightPoints, { color: '#8B5CF6', unit, title: 'weight' })}
          </div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-eyebrow">💪 Protein Consistency</div>
              <h3 class="card-title">${avgPro}g/day avg</h3>
            </div>
          </div>
          <div class="chart-box">
            ${C.renderBarChart(proPoints, { target: targets.protein, color: '#34D399', overColor: '#00D4FF', unit: 'g' })}
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-eyebrow violet">⚡ Training Volume (${unit})</div>
              <h3 class="card-title">${rangeWorkouts.length} Sessions · ${Math.round(totalVol)} ${unit}</h3>
            </div>
          </div>
          <div class="chart-box">
            ${C.renderBarChart(volPoints, { color: '#8B5CF6', unit })}
          </div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-eyebrow">💧 Hydration &amp; 🌙 Sleep</div>
              <h3 class="card-title">Daily Sleep Hours</h3>
            </div>
          </div>
          <div class="chart-box">
            ${C.renderBarChart(sleepPoints, { target: targets.sleepHours, color: '#A78BFA', overColor: '#34D399', unit: 'h' })}
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-eyebrow gold">🏆 Strength PRs (Est. 1RM)</div>
              <h3 class="card-title">Personal Records Leaderboard</h3>
            </div>
          </div>
          ${prList.length ? `
            <div class="list-stack">
              ${prList.map((p) => `
                <div class="list-item">
                  <div class="list-item-main">
                    <p class="list-item-title">${S.escapeHtml(p.meta.name)}</p>
                    <p class="list-item-sub">Best lift: ${p.bestWeight} ${unit} · Logged ${p.date}</p>
                  </div>
                  <span class="chip gold mono">${p.best1RM} ${unit} 1RM</span>
                </div>
              `).join('')}
            </div>
          ` : `<div class="empty-state">Complete weighted sets in Workouts to unlock automatic 1RM PR tracking!</div>`}
        </div>
      </div>
    `;

    container.querySelectorAll('[data-range]').forEach((b) => {
      b.addEventListener('click', () => {
        rangeDays = Number(b.dataset.range);
        render(container, app);
      });
    });
  }

  global.SparkyModules = global.SparkyModules || {};
  global.SparkyModules.analytics = { render };
})(window);
