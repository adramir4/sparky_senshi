/* ==========================================================================
   Sparky Senshi — Nutrition & Food Diary Module
   Sub-tabs: Diary | Foods | Recipes | Water & Micros
   ========================================================================== */

(function (global) {
  'use strict';

  const S = global.SparkyStore;
  const MEAL_SLOTS = ['Breakfast', 'Lunch', 'Dinner', 'Snacks'];
  let subTab = 'diary';
  let foodSearch = '';
  let foodCategory = 'All';

  function setSubTab(t) { subTab = t; }

  function render(container, app) {
    const state = S.getState();
    const dateISO = app.getSelectedDate();
    const { entries, totals } = S.getDayNutrition(dateISO);
    const targets = state.profile.targets;

    container.innerHTML = `
      <div class="segmented">
        <button type="button" class="seg-btn ${subTab === 'diary' ? 'active' : ''}" data-sub="diary">Diary</button>
        <button type="button" class="seg-btn ${subTab === 'foods' ? 'active' : ''}" data-sub="foods">Foods DB</button>
        <button type="button" class="seg-btn ${subTab === 'recipes' ? 'active' : ''}" data-sub="recipes">Recipes</button>
        <button type="button" class="seg-btn ${subTab === 'micros' ? 'active' : ''}" data-sub="micros">Water &amp; Micros</button>
      </div>
      <div id="nutrition-subview" class="list-stack" style="gap:14px;"></div>
    `;

    container.querySelectorAll('[data-sub]').forEach((btn) => {
      btn.addEventListener('click', () => {
        subTab = btn.dataset.sub;
        render(container, app);
      });
    });

    const mount = container.querySelector('#nutrition-subview');
    if (subTab === 'diary') renderDiary(mount, app, dateISO, entries, totals, targets);
    else if (subTab === 'foods') renderFoods(mount, app);
    else if (subTab === 'recipes') renderRecipes(mount, app, dateISO);
    else renderMicros(mount, app, dateISO, totals, targets);
  }

  /* -------------------- SUB-TAB 1: FOOD DIARY -------------------- */
  function renderDiary(mount, app, dateISO, entries, totals, targets) {
    const calRem = Math.round(targets.calories - totals.cal);

    mount.innerHTML = `
      <div class="card card-hero">
        <div class="flex-between" style="flex-wrap:wrap;gap:8px;margin-bottom:10px;">
          <div>
            <div class="card-eyebrow">✦ Macro Budget · ${S.prettyDate(dateISO)}</div>
            <div class="mono" style="font-size:21px;font-weight:800;">
              ${Math.round(totals.cal)} <span class="small muted">/ ${targets.calories} kcal</span>
              <span class="chip ${calRem >= 0 ? 'mint' : 'crimson'}" style="margin-left:6px;">
                ${calRem >= 0 ? `${calRem} left` : `${Math.abs(calRem)} over`}
              </span>
            </div>
          </div>
          <div class="flex-wrap">
            <button type="button" class="btn btn-xs btn-outline-cyan" id="nut-quick-add-btn">Quick Calories</button>
            <button type="button" class="btn btn-xs btn-ghost" id="nut-copy-prev-btn">Copy Yesterday</button>
          </div>
        </div>
        <div class="stat-grid-4">
          <div class="stat-tile cyan"><span class="stat-key">Protein</span><span class="stat-val">${S.round1(totals.p)}g</span><span class="stat-sub">/${targets.protein}g</span></div>
          <div class="stat-tile violet"><span class="stat-key">Carbs</span><span class="stat-val">${S.round1(totals.c)}g</span><span class="stat-sub">/${targets.carbs}g</span></div>
          <div class="stat-tile gold"><span class="stat-key">Fat</span><span class="stat-val">${S.round1(totals.f)}g</span><span class="stat-sub">/${targets.fat}g</span></div>
          <div class="stat-tile mint"><span class="stat-key">Fiber</span><span class="stat-val">${S.round1(totals.fi)}g</span><span class="stat-sub">/${targets.fiber}g</span></div>
        </div>
      </div>

      ${MEAL_SLOTS.map((slot) => {
        const slotItems = entries.filter((e) => e.mealSlot === slot);
        const slotCal = Math.round(slotItems.reduce((a, b) => a + (Number(b.cal) || 0), 0));
        const slotPro = S.round1(slotItems.reduce((a, b) => a + (Number(b.p) || 0), 0));
        return `
          <div class="card">
            <div class="meal-slot-header">
              <div>
                <h3 class="card-title">${slot}</h3>
                <div class="small muted mono">${slotCal} kcal · ${slotPro}g P</div>
              </div>
              <button type="button" class="btn btn-sm btn-outline-cyan" data-add-slot="${slot}">+ Add Food</button>
            </div>
            ${slotItems.length ? `
              <div class="list-stack">
                ${slotItems.map((it) => `
                  <div class="list-item">
                    <div class="list-item-main">
                      <p class="list-item-title">${S.escapeHtml(it.name)}</p>
                      <p class="list-item-sub">${it.amount} ${S.escapeHtml(it.unit)} (${it.grams}g) · ${Math.round(it.cal)} kcal · P ${S.round1(it.p)} · C ${S.round1(it.c)} · F ${S.round1(it.f)}</p>
                    </div>
                    <button type="button" class="btn btn-xs btn-danger" data-del-entry="${it.id}" aria-label="Delete entry">✕</button>
                  </div>
                `).join('')}
              </div>
            ` : `<div class="small dim">No ${slot.toLowerCase()} logged yet.</div>`}
          </div>
        `;
      }).join('')}
    `;

    mount.querySelectorAll('[data-add-slot]').forEach((btn) => {
      btn.addEventListener('click', () => openLogFoodModal(app, btn.dataset.addSlot));
    });

    mount.querySelectorAll('[data-del-entry]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const st = S.getState();
        st.diaryEntries = st.diaryEntries.filter((e) => e.id !== btn.dataset.delEntry);
        S.saveState();
        app.toast('Removed diary entry');
        app.renderAll();
      });
    });

    mount.querySelector('#nut-quick-add-btn').addEventListener('click', () => openQuickAddModal(app, dateISO));

    mount.querySelector('#nut-copy-prev-btn').addEventListener('click', () => {
      const prev = S.shiftISODate(dateISO, -1);
      const st = S.getState();
      const prevItems = st.diaryEntries.filter((e) => e.date === prev);
      if (!prevItems.length) {
        app.toast('No entries found on previous day to copy.');
        return;
      }
      prevItems.forEach((it) => {
        st.diaryEntries.push({ ...it, id: S.uid('d'), date: dateISO });
      });
      S.saveState();
      app.toast(`Copied ${prevItems.length} items from ${S.prettyDate(prev)}!`);
      app.renderAll();
    });
  }

  /* -------------------- MODAL: LOG FOOD / RECIPE / BARCODE -------------------- */
  function openLogFoodModal(app, mealSlot = 'Breakfast') {
    const state = S.getState();
    const dateISO = app.getSelectedDate();

    app.openModal(`Add to ${mealSlot}`, `
      <div class="field">
        <label>Search offline DB, saved recipes, or OpenFoodFacts (name or barcode)</label>
        <div class="flex-between">
          <input type="text" class="input" id="log-food-q" placeholder="e.g. chicken, oats, yogurt, or 8-13 digit barcode..." autocomplete="off" />
          <button type="button" class="btn btn-sm btn-outline-violet" id="log-food-off-btn" style="flex-shrink:0;">Online Lookup</button>
        </div>
      </div>

      <div id="log-food-picker" class="list-stack" style="max-height:240px;overflow-y:auto;margin-bottom:12px;"></div>

      <div id="log-food-detail" class="card hidden" style="padding:12px;"></div>
    `);

    const qInput = document.getElementById('log-food-q');
    const picker = document.getElementById('log-food-picker');
    const detail = document.getElementById('log-food-detail');
    let onlineResults = [];

    function renderList() {
      const q = (qInput.value || '').trim().toLowerCase();
      const recipes = state.recipes
        .filter((r) => !q || r.name.toLowerCase().includes(q))
        .map((r) => ({ _isRecipe: true, ...r }));
      const foods = S.getAllFoods()
        .filter((f) => !q || f.name.toLowerCase().includes(q) || (f.keys || []).some((k) => k.includes(q)))
        .slice(0, 25);

      const combined = [...onlineResults, ...recipes.slice(0, 5), ...foods];
      if (!combined.length) {
        picker.innerHTML = `<div class="empty-state">No offline match. Try "Online Lookup" or create a custom food.</div>`;
        return;
      }

      picker.innerHTML = combined.map((item, idx) => {
        if (item._isRecipe) {
          const sum = sumRecipe(item);
          const per = 1 / Math.max(1, item.servings || 1);
          return `
            <div class="list-item">
              <div class="list-item-main">
                <p class="list-item-title"><span class="chip violet" style="margin-right:5px;">Recipe</span>${S.escapeHtml(item.name)}</p>
                <p class="list-item-sub">${Math.round(sum.cal * per)} kcal · P ${S.round1(sum.p * per)}g · C ${S.round1(sum.c * per)}g · F ${S.round1(sum.f * per)}g / serving</p>
              </div>
              <button type="button" class="btn btn-xs btn-outline-cyan" data-pick="${idx}">Select</button>
            </div>
          `;
        }
        return `
          <div class="list-item">
            <div class="list-item-main">
              <p class="list-item-title">${S.escapeHtml(item.name)} ${item.category === 'OpenFoodFacts' ? '<span class="chip gold">Online</span>' : ''}</p>
              <p class="list-item-sub">Per 100g: ${Math.round(item.cal)} kcal · P ${item.p}g · C ${item.c}g · F ${item.f}g</p>
            </div>
            <button type="button" class="btn btn-xs btn-outline-cyan" data-pick="${idx}">Select</button>
          </div>
        `;
      }).join('');

      picker.querySelectorAll('[data-pick]').forEach((btn) => {
        btn.addEventListener('click', () => selectItem(combined[Number(btn.dataset.pick)]));
      });
    }

    function selectItem(item) {
      detail.classList.remove('hidden');
      if (item._isRecipe) {
        const sum = sumRecipe(item);
        const per = 1 / Math.max(1, item.servings || 1);
        detail.innerHTML = `
          <div class="card-eyebrow violet">Selected Recipe</div>
          <h4 class="card-title mb-8">${S.escapeHtml(item.name)}</h4>
          <div class="field-row">
            <div class="field"><label>Servings</label><input type="number" step="0.25" min="0.25" value="1" class="input" id="sel-qty" /></div>
            <div class="field"><label>Meal Slot</label>
              <select class="select" id="sel-slot">${MEAL_SLOTS.map((s) => `<option ${s === mealSlot ? 'selected' : ''}>${s}</option>`).join('')}</select>
            </div>
          </div>
          <div class="small mono muted mb-8" id="sel-preview"></div>
          <button type="button" class="btn btn-primary btn-block" id="sel-commit-btn">Log Recipe to Diary</button>
        `;
        const qtyEl = document.getElementById('sel-qty');
        const prevEl = document.getElementById('sel-preview');
        const upd = () => {
          const mult = (parseFloat(qtyEl.value) || 1) * per;
          prevEl.textContent = `${Math.round(sum.cal * mult)} kcal · P ${S.round1(sum.p * mult)}g · C ${S.round1(sum.c * mult)}g · F ${S.round1(sum.f * mult)}g`;
        };
        qtyEl.addEventListener('input', upd);
        upd();
        document.getElementById('sel-commit-btn').addEventListener('click', () => {
          const qty = parseFloat(qtyEl.value) || 1;
          const mult = qty * per;
          const st = S.getState();
          st.diaryEntries.push({
            id: S.uid('d'), date: dateISO, mealSlot: document.getElementById('sel-slot').value,
            name: item.name, amount: qty, unit: 'serving', grams: S.round0(sum.grams * mult),
            cal: S.round1(sum.cal * mult), p: S.round1(sum.p * mult), c: S.round1(sum.c * mult),
            f: S.round1(sum.f * mult), fi: S.round1(sum.fi * mult), sugar: S.round1(sum.sugar * mult),
            sodium: S.round0(sum.sodium * mult), potassium: S.round0(sum.potassium * mult),
            iron: S.round1(sum.iron * mult), calcium: S.round0(sum.calcium * mult), vitC: S.round1(sum.vitC * mult)
          });
          S.saveState();
          app.closeModal();
          app.toast(`Logged ${item.name}!`);
          app.renderAll();
          app.checkDailyMilestones(dateISO);
        });
        return;
      }

      const units = Object.keys(item.unitGrams || { g: 1 });
      const defUnit = item.defaultUnit && item.unitGrams[item.defaultUnit] ? item.defaultUnit : units[0];
      const defAmt = defUnit === 'g' || defUnit === 'ml' ? 100 : 1;

      detail.innerHTML = `
        <div class="card-eyebrow">Selected Food</div>
        <h4 class="card-title mb-8">${S.escapeHtml(item.name)}</h4>
        <div class="field-row-3">
          <div class="field"><label>Amount</label><input type="number" step="0.1" min="0.1" value="${defAmt}" class="input" id="sel-qty" /></div>
          <div class="field"><label>Unit</label><select class="select" id="sel-unit">${units.map((u) => `<option value="${u}" ${u === defUnit ? 'selected' : ''}>${u}</option>`).join('')}</select></div>
          <div class="field"><label>Meal</label><select class="select" id="sel-slot">${MEAL_SLOTS.map((s) => `<option ${s === mealSlot ? 'selected' : ''}>${s}</option>`).join('')}</select></div>
        </div>
        <div class="small mono muted mb-8" id="sel-preview"></div>
        <div class="btn-row">
          <button type="button" class="btn btn-primary" id="sel-commit-btn">Log Food</button>
          ${item.category === 'OpenFoodFacts' ? `<button type="button" class="btn btn-outline-gold" id="sel-save-custom-btn">Save to My Foods</button>` : ''}
        </div>
      `;

      const qtyEl = document.getElementById('sel-qty');
      const unitEl = document.getElementById('sel-unit');
      const prevEl = document.getElementById('sel-preview');

      const calc = () => {
        const qty = parseFloat(qtyEl.value) || 0;
        const unit = unitEl.value;
        const grams = qty * ((item.unitGrams && item.unitGrams[unit]) || 1);
        const f = grams / 100;
        return { qty, unit, grams: S.round0(grams), f };
      };

      const upd = () => {
        const { grams, f } = calc();
        prevEl.textContent = `${grams}g → ${Math.round(item.cal * f)} kcal · P ${S.round1(item.p * f)}g · C ${S.round1(item.c * f)}g · F ${S.round1(item.f * f)}g · Fi ${S.round1((item.fi || 0) * f)}g`;
      };
      qtyEl.addEventListener('input', upd);
      unitEl.addEventListener('change', upd);
      upd();

      const saveCustomBtn = document.getElementById('sel-save-custom-btn');
      if (saveCustomBtn) {
        saveCustomBtn.addEventListener('click', () => {
          const st = S.getState();
          st.customFoods.unshift({ ...item, id: S.uid('cf'), category: 'Custom' });
          S.saveState();
          app.toast('Saved to your custom Foods DB!');
        });
      }

      document.getElementById('sel-commit-btn').addEventListener('click', () => {
        const { qty, unit, grams, f } = calc();
        const st = S.getState();
        st.diaryEntries.push({
          id: S.uid('d'), date: dateISO, mealSlot: document.getElementById('sel-slot').value,
          name: item.name, amount: qty, unit, grams,
          cal: S.round1(item.cal * f), p: S.round1(item.p * f), c: S.round1(item.c * f),
          f: S.round1(item.f * f), fi: S.round1((item.fi || 0) * f),
          sugar: S.round1((item.sugar || 0) * f), sodium: S.round0((item.sodium || 0) * f),
          potassium: S.round0((item.potassium || 0) * f), iron: S.round1((item.iron || 0) * f),
          calcium: S.round0((item.calcium || 0) * f), vitC: S.round1((item.vitC || 0) * f)
        });
        S.saveState();
        app.closeModal();
        app.toast(`Logged ${item.name} (${Math.round(item.cal * f)} kcal)`);
        app.renderAll();
        app.checkDailyMilestones(dateISO);
      });
    }

    qInput.addEventListener('input', renderList);
    document.getElementById('log-food-off-btn').addEventListener('click', async () => {
      const q = qInput.value.trim();
      if (!q) { app.toast('Enter a food name or barcode first.'); return; }
      picker.innerHTML = `<div class="empty-state">Searching OpenFoodFacts...</div>`;
      try {
        onlineResults = await S.searchOpenFoodFacts(q);
        if (!onlineResults.length) app.toast('No online OpenFoodFacts results found.');
        renderList();
      } catch (_) {
        app.toast('Offline or OpenFoodFacts unavailable — using built-in DB.');
        renderList();
      }
    });

    renderList();
    qInput.focus();
  }

  function openQuickAddModal(app, dateISO) {
    app.openModal('Quick Add Macros', `
      <form id="qa-form">
        <div class="field-row">
          <div class="field"><label>Label</label><input class="input" id="qa-name" placeholder="e.g. Restaurant Sushi" required /></div>
          <div class="field"><label>Meal Slot</label><select class="select" id="qa-slot">${MEAL_SLOTS.map((s) => `<option>${s}</option>`).join('')}</select></div>
        </div>
        <div class="field-row-4">
          <div class="field"><label>Calories</label><input type="number" class="input" id="qa-cal" value="400" required /></div>
          <div class="field"><label>Protein (g)</label><input type="number" step="0.1" class="input" id="qa-p" value="30" /></div>
          <div class="field"><label>Carbs (g)</label><input type="number" step="0.1" class="input" id="qa-c" value="40" /></div>
          <div class="field"><label>Fat (g)</label><input type="number" step="0.1" class="input" id="qa-f" value="12" /></div>
        </div>
        <button type="submit" class="btn btn-primary btn-block mt-8">Add to Diary</button>
      </form>
    `);
    document.getElementById('qa-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const st = S.getState();
      st.diaryEntries.push({
        id: S.uid('d'), date: dateISO, mealSlot: document.getElementById('qa-slot').value,
        name: document.getElementById('qa-name').value.trim(), amount: 1, unit: 'serving', grams: 100,
        cal: Number(document.getElementById('qa-cal').value) || 0,
        p: Number(document.getElementById('qa-p').value) || 0,
        c: Number(document.getElementById('qa-c').value) || 0,
        f: Number(document.getElementById('qa-f').value) || 0,
        fi: 0, sugar: 0, sodium: 0, potassium: 0, iron: 0, calcium: 0, vitC: 0
      });
      S.saveState();
      app.closeModal();
      app.toast('Quick macros added!');
      app.renderAll();
      app.checkDailyMilestones(dateISO);
    });
  }

  /* -------------------- SUB-TAB 2: FOODS DATABASE -------------------- */
  function renderFoods(mount, app) {
    const all = S.getAllFoods();
    const cats = ['All', 'Custom', ...new Set(all.map((f) => f.category).filter((c) => c !== 'Custom'))];
    const filtered = all.filter((f) => {
      const catOk = foodCategory === 'All' || f.category === foodCategory;
      const qOk = !foodSearch || f.name.toLowerCase().includes(foodSearch.toLowerCase());
      return catOk && qOk;
    });

    mount.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <div class="card-eyebrow">🥗 Nutrition Library</div>
            <h3 class="card-title">${all.length} Foods Available Offline</h3>
          </div>
          <button type="button" class="btn btn-sm btn-primary" id="new-custom-food-btn">+ Custom Food</button>
        </div>

        <div class="field-row">
          <input type="text" class="input" id="foods-search-in" placeholder="Filter foods..." value="${S.escapeHtml(foodSearch)}" />
          <select class="select" id="foods-cat-sel">
            ${cats.map((c) => `<option value="${c}" ${c === foodCategory ? 'selected' : ''}>${c}</option>`).join('')}
          </select>
        </div>

        <div class="list-stack mt-12">
          ${filtered.slice(0, 45).map((f) => `
            <div class="list-item">
              <div class="list-item-main">
                <p class="list-item-title">${S.escapeHtml(f.name)} <span class="chip" style="margin-left:4px;">${S.escapeHtml(f.category)}</span></p>
                <p class="list-item-sub">100g: ${Math.round(f.cal)} kcal · P ${f.p}g · C ${f.c}g · F ${f.f}g · Fi ${f.fi || 0}g</p>
              </div>
              ${f.category === 'Custom' ? `<button type="button" class="btn btn-xs btn-danger" data-del-food="${f.id}">✕</button>` : ''}
            </div>
          `).join('')}
        </div>
      </div>
    `;

    mount.querySelector('#foods-search-in').addEventListener('input', (e) => {
      foodSearch = e.target.value;
      renderFoods(mount, app);
    });
    mount.querySelector('#foods-cat-sel').addEventListener('change', (e) => {
      foodCategory = e.target.value;
      renderFoods(mount, app);
    });
    mount.querySelector('#new-custom-food-btn').addEventListener('click', () => openNewFoodModal(app));
    mount.querySelectorAll('[data-del-food]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const st = S.getState();
        st.customFoods = st.customFoods.filter((x) => x.id !== btn.dataset.delFood);
        S.saveState();
        app.toast('Custom food deleted');
        renderFoods(mount, app);
      });
    });
  }

  function openNewFoodModal(app) {
    app.openModal('Create Custom Food (per 100g)', `
      <form id="cf-form">
        <div class="field"><label>Food Name</label><input class="input" id="cf-name" placeholder="e.g. Trader Joe's Teriyaki Tofu" required /></div>
        <div class="field-row-4">
          <div class="field"><label>Kcal</label><input type="number" step="0.1" class="input" id="cf-cal" required /></div>
          <div class="field"><label>Protein</label><input type="number" step="0.1" class="input" id="cf-p" value="0" /></div>
          <div class="field"><label>Carbs</label><input type="number" step="0.1" class="input" id="cf-c" value="0" /></div>
          <div class="field"><label>Fat</label><input type="number" step="0.1" class="input" id="cf-f" value="0" /></div>
        </div>
        <div class="field-row-3">
          <div class="field"><label>Fiber (g)</label><input type="number" step="0.1" class="input" id="cf-fi" value="0" /></div>
          <div class="field"><label>Sodium (mg)</label><input type="number" class="input" id="cf-na" value="0" /></div>
          <div class="field"><label>Serving Size (g)</label><input type="number" class="input" id="cf-srv" value="100" /></div>
        </div>
        <button type="submit" class="btn btn-primary btn-block mt-8">Save Food</button>
      </form>
    `);
    document.getElementById('cf-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('cf-name').value.trim();
      const srv = Number(document.getElementById('cf-srv').value) || 100;
      const st = S.getState();
      st.customFoods.unshift({
        id: S.uid('cf'), name, category: 'Custom', keys: [name.toLowerCase()],
        cal: Number(document.getElementById('cf-cal').value) || 0,
        p: Number(document.getElementById('cf-p').value) || 0,
        c: Number(document.getElementById('cf-c').value) || 0,
        f: Number(document.getElementById('cf-f').value) || 0,
        fi: Number(document.getElementById('cf-fi').value) || 0,
        sodium: Number(document.getElementById('cf-na').value) || 0,
        sugar: 0, potassium: 0, iron: 0, calcium: 0, vitC: 0,
        defaultUnit: 'serving', unitGrams: { serving: srv, g: 1, oz: 28.35 }
      });
      S.saveState();
      app.closeModal();
      app.toast(`Saved "${name}" to Foods DB!`);
      app.renderAll();
    });
  }

  /* -------------------- SUB-TAB 3: RECIPES & SMART PARSER -------------------- */
  function sumRecipe(rec) {
    return (rec.ingredients || []).reduce((acc, it) => ({
      grams: acc.grams + (Number(it.grams) || 0),
      cal: acc.cal + (Number(it.cal) || 0),
      p: acc.p + (Number(it.p) || 0),
      c: acc.c + (Number(it.c) || 0),
      f: acc.f + (Number(it.f) || 0),
      fi: acc.fi + (Number(it.fi) || 0),
      sugar: acc.sugar + (Number(it.sugar) || 0),
      sodium: acc.sodium + (Number(it.sodium) || 0),
      potassium: acc.potassium + (Number(it.potassium) || 0),
      iron: acc.iron + (Number(it.iron) || 0),
      calcium: acc.calcium + (Number(it.calcium) || 0),
      vitC: acc.vitC + (Number(it.vitC) || 0)
    }), { grams: 0, cal: 0, p: 0, c: 0, f: 0, fi: 0, sugar: 0, sodium: 0, potassium: 0, iron: 0, calcium: 0, vitC: 0 });
  }

  function renderRecipes(mount, app, dateISO) {
    const state = S.getState();
    mount.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <div class="card-eyebrow violet">📖 Saved Recipes &amp; Smart Importer</div>
            <h3 class="card-title">${state.recipes.length} Custom Recipes</h3>
          </div>
          <button type="button" class="btn btn-sm btn-primary" id="new-recipe-btn">+ Build / Import Recipe</button>
        </div>

        <div class="list-stack">
          ${state.recipes.map((rec) => {
            const sum = sumRecipe(rec);
            const per = 1 / Math.max(1, rec.servings || 1);
            return `
              <div class="list-item" style="flex-direction:column;align-items:stretch;gap:8px;">
                <div class="flex-between">
                  <div>
                    <p class="list-item-title">${S.escapeHtml(rec.name)}</p>
                    <p class="list-item-sub">${rec.servings} serving(s) · Per serving: ${Math.round(sum.cal * per)} kcal · P ${S.round1(sum.p * per)}g · C ${S.round1(sum.c * per)}g · F ${S.round1(sum.f * per)}g</p>
                  </div>
                  <div class="flex-wrap">
                    <button type="button" class="btn btn-xs btn-outline-cyan" data-log-rec="${rec.id}">+ Log</button>
                    <button type="button" class="btn btn-xs btn-danger" data-del-rec="${rec.id}">✕</button>
                  </div>
                </div>
                <div class="small muted">${(rec.ingredients || []).map((i) => `${i.grams}g ${i.name}`).join(' · ')}</div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;

    mount.querySelector('#new-recipe-btn').addEventListener('click', () => openRecipeBuilderModal(app));
    mount.querySelectorAll('[data-log-rec]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const st = S.getState();
        const rec = st.recipes.find((r) => r.id === btn.dataset.logRec);
        if (!rec) return;
        const sum = sumRecipe(rec);
        const per = 1 / Math.max(1, rec.servings || 1);
        st.diaryEntries.push({
          id: S.uid('d'), date: dateISO, mealSlot: 'Lunch', name: rec.name,
          amount: 1, unit: 'serving', grams: S.round0(sum.grams * per),
          cal: S.round1(sum.cal * per), p: S.round1(sum.p * per), c: S.round1(sum.c * per),
          f: S.round1(sum.f * per), fi: S.round1(sum.fi * per), sugar: S.round1(sum.sugar * per),
          sodium: S.round0(sum.sodium * per), potassium: S.round0(sum.potassium * per),
          iron: S.round1(sum.iron * per), calcium: S.round0(sum.calcium * per), vitC: S.round1(sum.vitC * per)
        });
        S.saveState();
        app.toast(`Logged 1 serving of ${rec.name}!`);
        app.renderAll();
      });
    });
    mount.querySelectorAll('[data-del-rec]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const st = S.getState();
        st.recipes = st.recipes.filter((r) => r.id !== btn.dataset.delRec);
        S.saveState();
        app.toast('Recipe deleted');
        renderRecipes(mount, app, dateISO);
      });
    });
  }

  function openRecipeBuilderModal(app) {
    app.openModal('Smart Recipe Builder', `
      <div class="field-row">
        <div class="field"><label>Recipe Name</label><input class="input" id="rb-name" placeholder="e.g. Matcha Protein Oats" /></div>
        <div class="field"><label>Servings</label><input type="number" min="1" value="1" class="input" id="rb-servings" /></div>
      </div>
      <div class="field">
        <label>Paste Ingredients (1 per line — auto-parsed offline)</label>
        <textarea class="textarea" id="rb-lines" placeholder="60g rolled oats&#10;1 scoop whey protein&#10;240ml soy milk&#10;1 banana&#10;1 tsp matcha"></textarea>
      </div>
      <button type="button" class="btn btn-outline-cyan btn-sm mb-12" id="rb-parse-btn">Parse Ingredients</button>
      <div id="rb-preview" class="list-stack mb-12"></div>
      <button type="button" class="btn btn-primary btn-block" id="rb-save-btn">Save Recipe</button>
    `);

    let parsed = [];
    const previewEl = document.getElementById('rb-preview');

    function doParse() {
      const lines = document.getElementById('rb-lines').value.split('\n').map((l) => l.trim()).filter(Boolean);
      parsed = lines.map((l) => S.parseIngredientLine(l)).filter(Boolean);
      const totalCal = Math.round(parsed.reduce((a, b) => a + b.cal, 0));
      const totalP = S.round1(parsed.reduce((a, b) => a + b.p, 0));
      previewEl.innerHTML = parsed.map((p) => `
        <div class="list-item" style="border-color:${p.matched ? 'var(--border-subtle)' : 'rgba(255,209,102,0.5)'}">
          <div class="list-item-main">
            <p class="list-item-title">${S.escapeHtml(p.name)} ${p.matched ? '' : '<span class="chip gold">Unmatched</span>'}</p>
            <p class="list-item-sub">${p.grams}g · ${Math.round(p.cal)} kcal · P ${p.p}g · C ${p.c}g · F ${p.f}g</p>
          </div>
        </div>
      `).join('') + (parsed.length ? `<div class="small mono" style="color:var(--cyan);">Total Batch: ${totalCal} kcal · ${totalP}g Protein</div>` : '');
    }

    document.getElementById('rb-parse-btn').addEventListener('click', doParse);
    document.getElementById('rb-save-btn').addEventListener('click', () => {
      if (!parsed.length) doParse();
      const name = document.getElementById('rb-name').value.trim();
      if (!name || !parsed.length) { app.toast('Enter a recipe name and at least 1 ingredient.'); return; }
      const st = S.getState();
      st.recipes.unshift({
        id: S.uid('rec'),
        name,
        servings: Math.max(1, Number(document.getElementById('rb-servings').value) || 1),
        ingredients: parsed
      });
      S.saveState();
      app.closeModal();
      app.toast(`Saved recipe "${name}"!`);
      app.renderAll();
    });
  }

  /* -------------------- SUB-TAB 4: WATER & MICRONUTRIENTS -------------------- */
  function renderMicros(mount, app, dateISO, totals, targets) {
    const state = S.getState();
    const waterMl = state.waterLogs[dateISO] || 0;
    const waterGoal = targets.waterMl || 2500;
    const wPct = Math.min(100, (waterMl / waterGoal) * 100);

    const micros = [
      { label: 'Fiber', val: S.round1(totals.fi), target: targets.fiber || 30, unit: 'g', color: 'mint' },
      { label: 'Sugar', val: S.round1(totals.sugar), target: 45, unit: 'g', color: 'gold' },
      { label: 'Sodium', val: Math.round(totals.sodium), target: targets.sodium || 2300, unit: 'mg', color: totals.sodium > (targets.sodium || 2300) ? 'crimson' : 'violet' },
      { label: 'Potassium', val: Math.round(totals.potassium), target: 3500, unit: 'mg', color: 'cyan' },
      { label: 'Calcium', val: Math.round(totals.calcium), target: 1000, unit: 'mg', color: 'cyan' },
      { label: 'Iron', val: S.round1(totals.iron), target: 18, unit: 'mg', color: 'violet' },
      { label: 'Vitamin C', val: S.round1(totals.vitC), target: 90, unit: 'mg', color: 'gold' }
    ];

    mount.innerHTML = `
      <div class="card card-hero">
        <div class="card-header">
          <div>
            <div class="card-eyebrow">💧 Hydration Control · ${S.prettyDate(dateISO)}</div>
            <h3 class="card-title mono">${waterMl} / ${waterGoal} ml (${Math.round(wPct)}%)</h3>
          </div>
          <button type="button" class="btn btn-xs btn-danger" id="water-reset-btn">Reset</button>
        </div>
        <div class="meter-track mb-12"><div class="meter-fill cyan" style="width:${wPct.toFixed(1)}%"></div></div>
        <div class="btn-row">
          <button type="button" class="btn btn-sm btn-outline-cyan" data-w-add="250">+250 ml</button>
          <button type="button" class="btn btn-sm btn-outline-cyan" data-w-add="500">+500 ml</button>
          <button type="button" class="btn btn-sm btn-outline-cyan" data-w-add="750">+750 ml</button>
          <button type="button" class="btn btn-sm btn-ghost" data-w-add="-250">-250 ml</button>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <div class="card-eyebrow gold">✦ Micronutrients Breakdown</div>
            <h3 class="card-title">Daily Vitamins &amp; Minerals</h3>
          </div>
        </div>
        <div class="list-stack" style="gap:11px;">
          ${micros.map((m) => {
            const p = Math.min(100, (m.val / Math.max(1, m.target)) * 100);
            return `
              <div>
                <div class="macro-meter-head">
                  <span>${m.label}</span>
                  <span class="mono">${m.val} <span class="dim">/ ${m.target} ${m.unit}</span></span>
                </div>
                <div class="meter-track"><div class="meter-fill ${m.color}" style="width:${p.toFixed(1)}%"></div></div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;

    mount.querySelectorAll('[data-w-add]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const st = S.getState();
        st.waterLogs[dateISO] = Math.max(0, (st.waterLogs[dateISO] || 0) + Number(btn.dataset.wAdd));
        S.saveState();
        renderMicros(mount, app, dateISO, totals, targets);
        app.updateBadges();
      });
    });

    mount.querySelector('#water-reset-btn').addEventListener('click', () => {
      const st = S.getState();
      st.waterLogs[dateISO] = 0;
      S.saveState();
      renderMicros(mount, app, dateISO, totals, targets);
    });
  }

  global.SparkyModules = global.SparkyModules || {};
  global.SparkyModules.nutrition = { render, setSubTab, openLogFoodModal };
})(window);
