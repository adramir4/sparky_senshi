/* ==========================================================================
   Sparky Senshi — Offline-First State Store, Helpers & Backup/Export Engine
   ========================================================================== */

(function (global) {
  'use strict';

  const STORAGE_KEY = 'sparky_senshi_state_v1';
  const CATALOG = global.SPARKY_CATALOG;

  /* ==================== DATE & FORMAT HELPERS ==================== */
  function toISODate(dateObj = new Date()) {
    const d = new Date(dateObj);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function shiftISODate(isoDate, deltaDays) {
    const [y, m, d] = isoDate.split('-').map(Number);
    const dt = new Date(y, m - 1, d, 12, 0, 0);
    dt.setDate(dt.getDate() + deltaDays);
    return toISODate(dt);
  }

  function getPastDates(count = 14, endISO = toISODate()) {
    const out = [];
    for (let i = count - 1; i >= 0; i--) {
      out.push(shiftISODate(endISO, -i));
    }
    return out;
  }

  function prettyDate(isoDate) {
    const today = toISODate();
    if (isoDate === today) return 'Today';
    if (isoDate === shiftISODate(today, -1)) return 'Yesterday';
    if (isoDate === shiftISODate(today, 1)) return 'Tomorrow';
    const [y, m, d] = isoDate.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }

  function daysBetween(isoA, isoB) {
    const [y1, m1, d1] = isoA.split('-').map(Number);
    const [y2, m2, d2] = isoB.split('-').map(Number);
    const t1 = Date.UTC(y1, m1 - 1, d1);
    const t2 = Date.UTC(y2, m2 - 1, d2);
    return Math.round((t2 - t1) / 86400000);
  }

  function clamp(num, min, max) {
    return Math.max(min, Math.min(max, num));
  }

  function round1(num) {
    return Math.round((Number(num) || 0) * 10) / 10;
  }

  function round0(num) {
    return Math.round(Number(num) || 0);
  }

  function uid(prefix = 'id') {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatDuration(sec) {
    const s = Math.max(0, Math.floor(sec));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const r = s % 60;
    if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  /* ==================== DEFAULT STATE ==================== */
  function createInitialState() {
    return {
      version: 1,
      profile: {
        name: 'Senshi',
        weightUnit: 'lb', // 'lb' | 'kg'
        waterUnit: 'ml',  // 'ml' | 'oz'
        enableCycleHub: true,
        cycleLengthAvg: 28,
        periodLengthAvg: 5,
        targets: {
          calories: 1950,
          protein: 140,
          carbs: 195,
          fat: 65,
          fiber: 30,
          sodium: 2300,
          waterMl: 2500,
          sleepHours: 8,
          steps: 8500
        }
      },
      aiConfig: {
        provider: 'gemini', // 'gemini' | 'openai' | 'custom'
        apiKey: '',
        model: 'gemini-3.8-flash',
        customEndpoint: 'http://localhost:11434/v1/chat/completions',
        shareContext: true,
        coachTone: 'velvet', // 'velvet' | 'tease' | 'calm'
        customPersona: '',   // Private localStorage-only custom coach instructions
        ttsModel: 'gemini-3.8-flash-tts',
        ttsVoice: 'Algieba',
        ttsCustomVoiceId: '', // Private localStorage-only Gemini custom voice_... or voicekey_...
        ttsStyle: ''         // Private localStorage-only voice delivery direction
      },
      // Boss Domain, Character Inspirations, One-Liners & Reward Shop
      yen: 150,
      selectedBossId: null, // null = auto weekly rotation
      claimedBossWeeks: {}, // { 'YYYY-MM-DD (monday)': bossId }
      inspirations: JSON.parse(JSON.stringify(CATALOG.STARTER_INSPIRATIONS)),
      rewards: JSON.parse(JSON.stringify(CATALOG.STARTER_REWARDS)),
      redeemedRewards: [], // { id, name, cost, date }
      oneLiners: JSON.parse(JSON.stringify(CATALOG.STARTER_ONE_LINERS)),
      oneLinersPackVersion: 2,
      oneLinerAutoPlay: true, // Auto-play cached IndexedDB audio (0 tokens) on milestones
      triggeredMilestones: {}, // { 'YYYY-MM-DD': { protein_hit: true, water_hit: true, ... } }
      // Nutrition
      customFoods: [],
      recipes: JSON.parse(JSON.stringify(CATALOG.STARTER_RECIPES)),
      diaryEntries: [], // { id, date, mealSlot, name, amount, unit, grams, cal, p, c, f, fi, sugar, sodium, potassium, iron, calcium, vitC }
      waterLogs: {},    // { 'YYYY-MM-DD': mlNumber }

      // Workouts
      customExercises: [],
      routines: JSON.parse(JSON.stringify(CATALOG.STARTER_ROUTINES)),
      activeWorkout: null, // { id, name, routineId, startedAt, exercises: [{ exerciseId, name, restSec, sets: [{ weight, reps, rpe, type, done }] }] }
      workoutLogs: [],     // { id, date, name, routineId, durationSec, totalVolume, exercises: [...] }

      // Health Metrics & Fasting
      measurements: [], // { id, date, weight, bodyFat, waist, hips, chest, arms, thighs, neck, note }
      sleepLogs: {},    // { 'YYYY-MM-DD': { hours, quality, bedtime, wake, note } }
      moodLogs: {},     // { 'YYYY-MM-DD': { moodId, energy, steps, note } }
      activeFast: null, // { id, startedAt, targetHours, label }
      fastHistory: [],  // { id, startedAt, endedAt, targetHours, elapsedHours, completed, label }

      // Medical & Cycle
      medications: [
        { id: 'med_vitd', name: 'Vitamin D3 + K2', dosage: '2000 IU', schedule: 'Morning', stock: 45, lowStockAt: 10, active: true },
        { id: 'med_mag', name: 'Magnesium Glycinate', dosage: '300 mg', schedule: 'Bedtime', stock: 30, lowStockAt: 7, active: true }
      ],
      medLogs: {},   // { 'YYYY-MM-DD': { [medId]: { status: 'taken'|'skipped', time } } }
      labResults: [], // { id, date, biomarkerId, name, value, unit, min, max, note }
      vaccines: [],   // { id, date, name, provider, nextDue, note }
      cycleLogs: {},  // { 'YYYY-MM-DD': { flow: 'none'|'spotting'|'light'|'medium'|'heavy', symptoms: [], note } }

      // Coach Chat
      chatHistory: [] // { id, role: 'user'|'assistant', text, ts, mealProposal?: {...} }
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createInitialState();
      const parsed = JSON.parse(raw);
      const base = createInitialState();
      const merged = {
        ...base,
        ...parsed,
        profile: {
          ...base.profile,
          ...(parsed.profile || {}),
          targets: { ...base.profile.targets, ...((parsed.profile && parsed.profile.targets) || {}) }
        },
        aiConfig: { ...base.aiConfig, ...(parsed.aiConfig || {}) }
      };
      if (Array.isArray(merged.inspirations)) {
        merged.inspirations.forEach((it) => {
          if (it.id === 'inspo_sensei' && String(it.name || '').startsWith('Six-Eyes Mentor (')) {
            it.name = 'Six-Eyes Mentor';
          }
        });
      }
      // Upgrade starter one-liners pack to v2 (16 inline-tagged voicelines) while preserving custom user lines
      if ((merged.oneLinersPackVersion || 1) < 2) {
        const legacyStarterRe = /^ol_(wk|boss|day|pro|wat|fast|med|hype)_\d+$/;
        const userCustom = (merged.oneLiners || []).filter((l) => !legacyStarterRe.test(l.id));
        merged.oneLiners = [...userCustom, ...JSON.parse(JSON.stringify(CATALOG.STARTER_ONE_LINERS))];
        merged.oneLinersPackVersion = 2;
      }
      return merged;
    } catch (e) {
      console.warn('Failed to load state, resetting to defaults:', e);
      return createInitialState();
    }
  }

  let state = loadState();
  const listeners = new Set();

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.error('localStorage save failed:', e);
    }
    listeners.forEach((fn) => {
      try { fn(state); } catch (_) {}
    });
  }

  function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  function getState() {
    return state;
  }

  function replaceState(newState) {
    const base = createInitialState();
    state = {
      ...base,
      ...newState,
      profile: {
        ...base.profile,
        ...(newState.profile || {}),
        targets: { ...base.profile.targets, ...((newState.profile && newState.profile.targets) || {}) }
      },
      aiConfig: { ...base.aiConfig, ...(newState.aiConfig || {}) }
    };
    saveState();
  }

  function resetState() {
    state = createInitialState();
    saveState();
  }

  /* ==================== DERIVED HELPERS ==================== */
  function getAllFoods() {
    return [...state.customFoods, ...CATALOG.FOODS_DB];
  }

  function getAllExercises() {
    return [...state.customExercises, ...CATALOG.EXERCISES_DB];
  }

  function findExercise(id) {
    return getAllExercises().find((e) => e.id === id) || null;
  }

  function getDayNutrition(dateISO) {
    const entries = state.diaryEntries.filter((e) => e.date === dateISO);
    const totals = {
      cal: 0, p: 0, c: 0, f: 0, fi: 0,
      sugar: 0, sodium: 0, potassium: 0, iron: 0, calcium: 0, vitC: 0
    };
    entries.forEach((e) => {
      totals.cal += Number(e.cal) || 0;
      totals.p += Number(e.p) || 0;
      totals.c += Number(e.c) || 0;
      totals.f += Number(e.f) || 0;
      totals.fi += Number(e.fi) || 0;
      totals.sugar += Number(e.sugar) || 0;
      totals.sodium += Number(e.sodium) || 0;
      totals.potassium += Number(e.potassium) || 0;
      totals.iron += Number(e.iron) || 0;
      totals.calcium += Number(e.calcium) || 0;
      totals.vitC += Number(e.vitC) || 0;
    });
    return { entries, totals };
  }

  function estimate1RM(weight, reps) {
    const w = Number(weight) || 0;
    const r = Number(reps) || 0;
    if (w <= 0 || r <= 0) return 0;
    if (r === 1) return w;
    return round1(w * (1 + r / 30));
  }

  function getExercisePRs() {
    const prs = {}; // exerciseId -> { bestWeight, best1RM, bestVolume, date }
    state.workoutLogs.forEach((wk) => {
      (wk.exercises || []).forEach((ex) => {
        (ex.sets || []).forEach((s) => {
          if (!s.done) return;
          const w = Number(s.weight) || 0;
          const r = Number(s.reps) || 0;
          const rm = estimate1RM(w, r);
          const cur = prs[ex.exerciseId] || { bestWeight: 0, best1RM: 0, bestReps: 0, date: wk.date };
          if (rm > cur.best1RM || (w === 0 && r > cur.bestReps)) {
            prs[ex.exerciseId] = {
              bestWeight: Math.max(cur.bestWeight, w),
              best1RM: Math.max(cur.best1RM, rm),
              bestReps: Math.max(cur.bestReps, r),
              date: wk.date
            };
          }
        });
      });
    });
    return prs;
  }

  /* ==================== SMART TEXT RECIPE / INGREDIENT PARSER ==================== */
  function parseIngredientLine(rawLine) {
    const line = rawLine.trim();
    if (!line) return null;

    // Match patterns like "200g chicken breast", "2 eggs", "1.5 tbsp olive oil", "1/2 cup oats"
    const m = line.match(/^(\d+(?:\.\d+)?|\d+\/\d+)\s*(?:(grams|gram|gm|g|kg|oz|ml|l|cups|cup|tbsp|tsp|scoops|scoop|slices|slice|pieces|piece|cans|can|fillets|fillet|blocks|block|half|handfuls|handful|bowls|bowl|packs|pack|cloves|clove)\s+)?(?:of\s+)?(.+)$/i);
    let qty = 1;
    let unit = '';
    let query = line.toLowerCase();

    if (m) {
      if (m[1].includes('/')) {
        const [a, b] = m[1].split('/').map(Number);
        qty = b ? a / b : 1;
      } else {
        qty = parseFloat(m[1]) || 1;
      }
      unit = (m[2] || '').toLowerCase().replace(/s$/, '');
      if (unit === 'gm' || unit === 'gram') unit = 'g';
      query = m[3].trim().toLowerCase();
    }

    const foods = getAllFoods();
    let best = null;
    let bestScore = 0;

    foods.forEach((food) => {
      const keys = [...(food.keys || []), food.name.toLowerCase()];
      keys.forEach((k) => {
        const kl = k.toLowerCase();
        if (query === kl) {
          if (100 > bestScore) { bestScore = 100; best = food; }
        } else if (query.includes(kl) && kl.length > bestScore) {
          bestScore = kl.length;
          best = food;
        } else if (kl.includes(query) && query.length >= 3 && query.length * 0.8 > bestScore) {
          bestScore = query.length * 0.8;
          best = food;
        }
      });
    });

    if (!best) {
      return { raw: line, matched: false, name: line, grams: 100, cal: 0, p: 0, c: 0, f: 0, fi: 0, sugar: 0, sodium: 0, potassium: 0, iron: 0, calcium: 0, vitC: 0 };
    }

    const ug = best.unitGrams || { g: 1 };
    let grams = 100;
    if (unit === 'kg' || unit === 'l') {
      grams = qty * 1000;
    } else if (unit === 'oz') {
      grams = qty * 28.35;
    } else if (unit && ug[unit]) {
      grams = qty * ug[unit];
    } else if (!unit) {
      const def = best.defaultUnit && ug[best.defaultUnit] ? ug[best.defaultUnit] : (ug.piece || ug.egg || ug.scoop || 100);
      grams = qty * def;
    } else {
      grams = qty;
    }

    const factor = grams / 100;
    return {
      raw: line,
      matched: true,
      foodId: best.id,
      name: best.name,
      grams: round0(grams),
      cal: round1(best.cal * factor),
      p: round1(best.p * factor),
      c: round1(best.c * factor),
      f: round1(best.f * factor),
      fi: round1((best.fi || 0) * factor),
      sugar: round1((best.sugar || 0) * factor),
      sodium: round0((best.sodium || 0) * factor),
      potassium: round0((best.potassium || 0) * factor),
      iron: round1((best.iron || 0) * factor),
      calcium: round0((best.calcium || 0) * factor),
      vitC: round1((best.vitC || 0) * factor)
    };
  }

  /* ==================== ONLINE OPENFOODFACTS LOOKUP (OPTIONAL) ==================== */
  async function searchOpenFoodFacts(queryOrBarcode) {
    const q = queryOrBarcode.trim();
    if (!q) return [];
    const isBarcode = /^\d{8,14}$/.test(q);
    if (isBarcode) {
      const res = await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(q)}.json`);
      if (!res.ok) throw new Error('Lookup failed');
      const data = await res.json();
      if (!data.product) return [];
      return [mapOFFProduct(data.product)].filter(Boolean);
    }
    const url = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=12`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Search failed');
    const data = await res.json();
    return (data.products || []).map(mapOFFProduct).filter(Boolean).slice(0, 10);
  }

  function mapOFFProduct(p) {
    const name = p.product_name || p.product_name_en;
    if (!name) return null;
    const n = p.nutriments || {};
    const cal = Number(n['energy-kcal_100g'] || n['energy-kcal'] || 0);
    return {
      id: 'off_' + (p.code || uid('off')),
      name: p.brands ? `${name} (${p.brands.split(',')[0].trim()})` : name,
      category: 'OpenFoodFacts',
      keys: [name.toLowerCase()],
      cal: round1(cal),
      p: round1(n.proteins_100g || 0),
      c: round1(n.carbohydrates_100g || 0),
      f: round1(n.fat_100g || 0),
      fi: round1(n.fiber_100g || 0),
      sugar: round1(n.sugars_100g || 0),
      sodium: round0((n.sodium_100g || 0) * 1000),
      potassium: round0((n.potassium_100g || 0) * 1000),
      iron: round1((n.iron_100g || 0) * 1000),
      calcium: round0((n.calcium_100g || 0) * 1000),
      vitC: round1((n['vitamin-c_100g'] || 0) * 1000),
      defaultUnit: 'g',
      unitGrams: { g: 1, oz: 28.35, serving: Number(p.serving_quantity) || 100 }
    };
  }

  /* ==================== SAMPLE DATA SEEDER (OPTIONAL DEMO) ==================== */
  function loadSampleData() {
    const today = toISODate();
    const s = createInitialState();

    // 7 days of nutrition, water, sleep, mood, weight & 3 workouts
    const sampleWeights = [149.4, 149.0, 148.6, 148.8, 148.1, 147.9, 147.5];
    const sampleSleep = [7.4, 6.8, 8.1, 7.6, 8.3, 7.9, 8.0];
    const sampleWater = [2100, 2400, 2600, 2250, 2750, 2500, 1750];
    const sampleMoods = ['calm', 'focused', 'radiant', 'tired', 'focused', 'radiant', 'focused'];

    for (let i = 6; i >= 0; i--) {
      const dt = shiftISODate(today, -i);
      const idx = 6 - i;
      s.measurements.push({
        id: uid('m'),
        date: dt,
        weight: sampleWeights[idx],
        bodyFat: round1(23.5 - idx * 0.08),
        waist: round1(28.5 - idx * 0.05),
        hips: 38.0,
        chest: 35.5,
        arms: 11.4,
        thighs: 21.5,
        neck: 13.0,
        note: i === 0 ? 'Morning fasted weigh-in' : ''
      });
      s.waterLogs[dt] = sampleWater[idx];
      s.sleepLogs[dt] = { hours: sampleSleep[idx], quality: i % 2 === 0 ? 4 : 5, bedtime: '23:00', wake: '07:00', note: '' };
      s.moodLogs[dt] = { moodId: sampleMoods[idx], energy: 3 + (idx % 3), steps: 7200 + idx * 450, note: '' };

      // Log breakfast + lunch on past days; breakfast + lunch on today
      s.diaryEntries.push({
        id: uid('d'), date: dt, mealSlot: 'Breakfast', name: 'Starlight Greek Yogurt & Berry Bowl',
        amount: 1, unit: 'serving', grams: 317, cal: 332, p: 26.5, c: 36.3, f: 9.0, fi: 9.2,
        sugar: 15.9, sodium: 120, potassium: 513, iron: 2.2, calcium: 324, vitC: 28.2
      });
      s.diaryEntries.push({
        id: uid('d'), date: dt, mealSlot: 'Lunch', name: 'Special Grade Tofu, Egg & Rice Bowl',
        amount: 1, unit: 'serving', grams: 440, cal: 530, p: 38.0, c: 50.1, f: 20.2, fi: 4.2,
        sugar: 2.4, sodium: 167, potassium: 629, iron: 7.1, calcium: 621, vitC: 2.4
      });
      if (i > 0) {
        s.diaryEntries.push({
          id: uid('d'), date: dt, mealSlot: 'Dinner', name: 'Celestial Salmon & Sweet Potato Plate',
          amount: 1, unit: 'serving', grams: 460, cal: 529, p: 38.3, c: 44.1, f: 21.5, fi: 8.5,
          sugar: 9.6, sodium: 233, potassium: 1567, iron: 3.2, calcium: 124, vitC: 111.3
        });
        s.diaryEntries.push({
          id: uid('d'), date: dt, mealSlot: 'Snacks', name: 'Limitless Iced Matcha Protein Shake',
          amount: 1, unit: 'serving', grams: 336, cal: 234, p: 35.9, c: 9.2, f: 6.4, fi: 3.2,
          sugar: 2.2, sodium: 205, potassium: 552, iron: 2.2, calcium: 482, vitC: 2.4
        });
      }
    }

    // 3 past workouts
    s.workoutLogs.push(
      {
        id: uid('wk'), date: shiftISODate(today, -5), name: 'Upper Body Power & Sculpt', routineId: 'rt_upper_power',
        durationSec: 2520, totalVolume: 7120,
        exercises: [
          { exerciseId: 'ex_db_incline', name: 'Incline Dumbbell Press', sets: [{ weight: 30, reps: 10, rpe: 8, done: true }, { weight: 30, reps: 10, rpe: 8, done: true }, { weight: 35, reps: 8, rpe: 9, done: true }] },
          { exerciseId: 'ex_lat_pulldown', name: 'Lat Pulldown', sets: [{ weight: 85, reps: 10, rpe: 8, done: true }, { weight: 90, reps: 10, rpe: 8.5, done: true }, { weight: 90, reps: 9, rpe: 9, done: true }] }
        ]
      },
      {
        id: uid('wk'), date: shiftISODate(today, -3), name: 'Lower Body & Glute Strength', routineId: 'rt_lower_glutes',
        durationSec: 2880, totalVolume: 11850,
        exercises: [
          { exerciseId: 'ex_goblet_squat', name: 'Goblet Squat', sets: [{ weight: 45, reps: 12, rpe: 7.5, done: true }, { weight: 50, reps: 10, rpe: 8, done: true }, { weight: 50, reps: 10, rpe: 8.5, done: true }] },
          { exerciseId: 'ex_rdl', name: 'Romanian Deadlift (RDL)', sets: [{ weight: 95, reps: 10, rpe: 8, done: true }, { weight: 105, reps: 10, rpe: 8.5, done: true }, { weight: 105, reps: 10, rpe: 9, done: true }] }
        ]
      },
      {
        id: uid('wk'), date: shiftISODate(today, -1), name: 'Limitless Senshi · Standing Grace & Core', routineId: 'rt_senshi_standing',
        durationSec: 1620, totalVolume: 0,
        exercises: [
          { exerciseId: 'ex_plie_squat', name: 'Standing Plié Squat + Relevé', sets: [{ weight: 0, reps: 15, rpe: 7, done: true }, { weight: 0, reps: 15, rpe: 7.5, done: true }, { weight: 0, reps: 18, rpe: 8, done: true }] },
          { exerciseId: 'ex_t_balance', name: 'Single-Leg T-Balance (Arabesque)', sets: [{ weight: 0, reps: 10, rpe: 7.5, done: true }, { weight: 0, reps: 10, rpe: 8, done: true }] }
        ]
      }
    );

    // Sample Labs
    s.labResults.push(
      { id: uid('lab'), date: shiftISODate(today, -20), biomarkerId: 'lab_vitd', name: 'Vitamin D (25-OH)', value: 48, unit: 'ng/mL', min: 30, max: 100, note: 'Annual wellness panel' },
      { id: uid('lab'), date: shiftISODate(today, -20), biomarkerId: 'lab_ferritin', name: 'Ferritin', value: 62, unit: 'ng/mL', min: 30, max: 150, note: 'Solid iron stores' },
      { id: uid('lab'), date: shiftISODate(today, -20), biomarkerId: 'lab_glucose', name: 'Fasting Glucose', value: 86, unit: 'mg/dL', min: 70, max: 99, note: '' }
    );

    // Sample Fast History
    s.fastHistory.push({
      id: uid('f'),
      startedAt: Date.now() - 36 * 3600000,
      endedAt: Date.now() - 19.5 * 3600000,
      targetHours: 16,
      elapsedHours: 16.5,
      completed: true,
      label: '16:8 Classic'
    });

    // Sample Cycle Logs (12 days ago start)
    for (let d = 14; d >= 10; d--) {
      const flow = d === 14 ? 'light' : d >= 12 ? 'medium' : 'light';
      s.cycleLogs[shiftISODate(today, -d)] = { flow, symptoms: d === 13 ? ['Cramps', 'Fatigue'] : [], note: '' };
    }

    replaceState(s);
  }

  /* ==================== EXPORT HELPERS ==================== */
  function downloadFile(filename, content, mime = 'application/json') {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportJSON() {
    downloadFile(`sparky-senshi-backup-${toISODate()}.json`, JSON.stringify(state, null, 2), 'application/json');
  }

  function exportNutritionCSV() {
    const header = 'date,mealSlot,name,amount,unit,grams,calories,protein,carbs,fat,fiber,sodium\n';
    const rows = state.diaryEntries.map((e) =>
      [e.date, e.mealSlot, `"${String(e.name).replace(/"/g, '""')}"`, e.amount, e.unit, e.grams, e.cal, e.p, e.c, e.f, e.fi || 0, e.sodium || 0].join(',')
    );
    downloadFile(`sparky-senshi-nutrition-${toISODate()}.csv`, header + rows.join('\n'), 'text/csv');
  }

  function getMondayISO(isoDate = toISODate()) {
    const [y, m, d] = isoDate.split('-').map(Number);
    const dt = new Date(y, m - 1, d, 12, 0, 0);
    const day = dt.getDay();
    const diff = day === 0 ? -6 : 1 - day;
    dt.setDate(dt.getDate() + diff);
    return toISODate(dt);
  }

  function getWeeklyBossStatus(dateISO = toISODate()) {
    const monday = getMondayISO(dateISO);
    const weekDates = Array.from({ length: 7 }, (_, i) => shiftISODate(monday, i));
    const weekSet = new Set(weekDates);

    const bosses = CATALOG.WEEKLY_BOSSES;
    const weekIdx = Math.abs(Math.floor(daysBetween('2026-01-05', monday) / 7)) % bosses.length;
    const boss = (state.selectedBossId && bosses.find((b) => b.id === state.selectedBossId)) || bosses[weekIdx];

    const t = state.profile.targets;
    const hits = [];

    // 1. Workouts this week (220 DMG each)
    const weekWorkouts = state.workoutLogs.filter((w) => weekSet.has(w.date));
    weekWorkouts.forEach((w) => {
      hits.push({ date: w.date, source: `⚡ ${w.name}`, skill: 'Cursed Technique: Red', dmg: 220, color: 'cyan' });
    });

    // 2. Daily habits across the week
    const activeMeds = state.medications.filter((m) => m.active !== false);
    weekDates.forEach((d) => {
      const { totals } = getDayNutrition(d);
      if (totals.p >= (t.protein || 100) * 0.85) {
        hits.push({ date: d, source: `Protein ${round0(totals.p)}g`, skill: 'Limitless Fuel Crit', dmg: 95, color: 'mint' });
      }
      if ((state.waterLogs[d] || 0) >= (t.waterMl || 2000) * 0.8) {
        hits.push({ date: d, source: `Hydration ${state.waterLogs[d]}ml`, skill: 'Starlight Surge', dmg: 55, color: 'cyan' });
      }
      if (state.sleepLogs[d] && Number(state.sleepLogs[d].hours) >= 7) {
        hits.push({ date: d, source: `Sleep ${state.sleepLogs[d].hours}h`, skill: 'Reverse Cursed Recovery', dmg: 50, color: 'violet' });
      }
      if (activeMeds.length > 0) {
        const ml = state.medLogs[d] || {};
        const allTaken = activeMeds.every((m) => ml[m.id] && ml[m.id].status === 'taken');
        if (allTaken) {
          hits.push({ date: d, source: 'All Meds Taken', skill: 'Silver Crystal Ward', dmg: 45, color: 'gold' });
        }
      }
    });

    // 3. Completed fasts this week (120 DMG each)
    state.fastHistory.forEach((f) => {
      const fd = toISODate(new Date(f.endedAt || f.startedAt));
      if (weekSet.has(fd) && f.completed) {
        hits.push({ date: fd, source: `${f.label} Fast`, skill: 'Void Discipline', dmg: 120, color: 'violet' });
      }
    });

    hits.sort((a, b) => b.date.localeCompare(a.date));
    const totalDmg = hits.reduce((a, b) => a + b.dmg, 0);
    const currentHp = Math.max(0, boss.maxHp - totalDmg);
    const hpPct = clamp((currentHp / Math.max(1, boss.maxHp)) * 100, 0, 100);
    const defeated = currentHp <= 0;
    const claimed = Boolean(state.claimedBossWeeks && state.claimedBossWeeks[monday]);

    return { monday, weekDates, boss, hits, totalDmg, currentHp, hpPct, defeated, claimed };
  }

  global.SparkyStore = {
    toISODate,
    getMondayISO,
    shiftISODate,
    getPastDates,
    prettyDate,
    daysBetween,
    clamp,
    round1,
    round0,
    uid,
    escapeHtml,
    formatDuration,
    getState,
    saveState,
    subscribe,
    replaceState,
    resetState,
    loadSampleData,
    getAllFoods,
    getAllExercises,
    findExercise,
    getDayNutrition,
    estimate1RM,
    getExercisePRs,
    getWeeklyBossStatus,
    parseIngredientLine,
    searchOpenFoodFacts,
    exportJSON,
    exportNutritionCSV
  };
})(window);
