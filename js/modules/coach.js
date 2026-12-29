/* ==========================================================================
   Sparky Senshi — AI Nutrition & Fitness Coach Module
   Supports Google Gemini, OpenAI, Local Ollama/OpenAI-Compatible APIs
   + 100% Offline Smart Insights Mode & 1-Click Meal Log Proposal
   ========================================================================== */

(function (global) {
  'use strict';

  const S = global.SparkyStore;
  let sending = false;

  function buildContextSummary(dateISO) {
    const state = S.getState();
    const { totals, entries } = S.getDayNutrition(dateISO);
    const t = state.profile.targets;
    const water = state.waterLogs[dateISO] || 0;
    const sleep = state.sleepLogs[dateISO];
    const mood = state.moodLogs[dateISO];
    const latestMeas = [...state.measurements].sort((a, b) => b.date.localeCompare(a.date))[0];
    const recentWorkouts = state.workoutLogs.slice(0, 3).map((w) => `${w.date}: ${w.name} (${Math.round((w.durationSec || 0) / 60)}m)`).join('; ');
    const fastStr = state.activeFast ? `Active fast (${state.activeFast.label}, ${S.round1((Date.now() - state.activeFast.startedAt) / 3600000)}h elapsed)` : 'Not fasting';

    return [
      `Date: ${dateISO}`,
      `User: ${state.profile.name}`,
      `Nutrition Today: ${Math.round(totals.cal)}/${t.calories} kcal, Protein ${S.round1(totals.p)}/${t.protein}g, Carbs ${S.round1(totals.c)}/${t.carbs}g, Fat ${S.round1(totals.f)}/${t.fat}g, Fiber ${S.round1(totals.fi)}/${t.fiber}g`,
      `Meals Logged Today: ${entries.map((e) => `${e.mealSlot}: ${e.name} (${Math.round(e.cal)} kcal)`).join('; ') || 'None yet'}`,
      `Water: ${water}/${t.waterMl} ml`,
      `Sleep: ${sleep ? `${sleep.hours}h (quality ${sleep.quality}/5)` : 'Not logged'}`,
      `Mood/Steps: ${mood ? `${mood.moodId}, energy ${mood.energy}/5, ${mood.steps} steps` : 'Not logged'}`,
      `Latest Weight: ${latestMeas && latestMeas.weight ? `${latestMeas.weight} ${state.profile.weightUnit}` : 'None'}`,
      `Fasting: ${fastStr}`,
      `Recent Workouts: ${recentWorkouts || 'None'}`
    ].join('\n');
  }

  function buildOfflineInsights(dateISO) {
    const state = S.getState();
    const { totals } = S.getDayNutrition(dateISO);
    const t = state.profile.targets;
    const calRem = Math.round(t.calories - totals.cal);
    const proRem = S.round1(t.protein - totals.p);
    const water = state.waterLogs[dateISO] || 0;
    const lowStockMeds = state.medications.filter((m) => m.stock <= (m.lowStockAt || 5));
    const insights = [];

    if (proRem > 25) {
      insights.push({ color: 'cyan', title: `Protein Pace: ${proRem}g remaining`, body: `You're at ${S.round1(totals.p)}g of ${t.protein}g. A Greek yogurt bowl, tofu-egg bowl, or matcha protein shake can close 28–38g cleanly.` });
    } else if (totals.p >= t.protein) {
      insights.push({ color: 'mint', title: 'Protein Target Crushed ✦', body: `You hit ${S.round1(totals.p)}g protein today — Special Grade muscle recovery unlocked.` });
    }

    if (calRem > 0 && calRem < 500) {
      insights.push({ color: 'gold', title: `Clean Finishing Budget (${calRem} kcal left)`, body: `Focus on lean protein + fibrous veggies or berries to finish right on target.` });
    } else if (calRem < -150) {
      insights.push({ color: 'violet', title: `${Math.abs(calRem)} kcal Above Daily Target`, body: `No stress—one higher day is just extra training fuel. Stay hydrated and keep tomorrow steady.` });
    }

    if (water < (t.waterMl || 2500) * 0.6) {
      insights.push({ color: 'cyan', title: `Hydration Check (${water} ml)`, body: `You still have ${Math.max(0, (t.waterMl || 2500) - water)} ml to reach your goal. Grab a 500 ml glass now.` });
    }

    if (lowStockMeds.length) {
      insights.push({ color: 'crimson', title: `Low Supplement/Med Stock`, body: lowStockMeds.map((m) => `${m.name} (${m.stock} left)`).join(', ') });
    }

    if (!insights.length) {
      insights.push({ color: 'mint', title: 'All Systems Balanced ✦', body: 'Your macros, hydration, and logs are looking crisp today. Keep up the effortless consistency!' });
    }
    return insights;
  }

  async function callAIProvider(prompt, dateISO) {
    const state = S.getState();
    const cfg = state.aiConfig;
    const systemPrompt = [
      'You are Sparky Senshi AI Coach — a warm, sharp, science-grounded fitness & nutrition assistant with a subtle Limitless Senshi (stylish, empowering, calm) personality.',
      'Be concise, actionable, and supportive. Never shame the user.',
      'If the user asks to log a meal or describes food they ate, include a fenced JSON block labeled ```meal_json with {"name":"...","mealSlot":"Breakfast|Lunch|Dinner|Snacks","cal":450,"p":35,"c":45,"f":12,"fi":6} so the app can show a 1-click Log button.',
      cfg.shareContext ? `\n--- USER LIVE HEALTH CONTEXT ---\n${buildContextSummary(dateISO)}` : ''
    ].join('\n');

    if (cfg.provider === 'gemini') {
      const model = cfg.model || 'gemini-2.5-flash';
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(cfg.apiKey)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: prompt }] }]
        })
      });
      if (!res.ok) {
        const err = await res.text();
        throw new Error(`Gemini API ${res.status}: ${err.slice(0, 140)}`);
      }
      const data = await res.json();
      return (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts || [])
        .map((p) => p.text || '').join('\n') || 'No response received.';
    }

    const endpoint = cfg.provider === 'openai'
      ? 'https://api.openai.com/v1/chat/completions'
      : (cfg.customEndpoint || 'http://localhost:11434/v1/chat/completions');
    const headers = { 'Content-Type': 'application/json' };
    if (cfg.apiKey) headers.Authorization = `Bearer ${cfg.apiKey}`;

    const res = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: cfg.model || (cfg.provider === 'openai' ? 'gpt-4o-mini' : 'llama3.2'),
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: prompt }
        ]
      })
    });
    if (!res.ok) {
      const err = await res.text();
      throw new Error(`API ${res.status}: ${err.slice(0, 140)}`);
    }
    const data = await res.json();
    return (data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || 'No response received.';
  }

  function extractMealProposal(text) {
    const m = text.match(/```meal_json\s*([\s\S]*?)```/i);
    if (!m) return null;
    try {
      const obj = JSON.parse(m[1].trim());
      if (obj && obj.name && Number.isFinite(Number(obj.cal))) return obj;
    } catch (_) {}
    return null;
  }

  function render(container, app) {
    const state = S.getState();
    const dateISO = app.getSelectedDate();
    const cfg = state.aiConfig;
    const hasKey = Boolean(cfg.apiKey) || cfg.provider === 'custom';
    const insights = buildOfflineInsights(dateISO);

    container.innerHTML = `
      <!-- OFFLINE SMART INSIGHTS -->
      <div class="card card-hero">
        <div class="card-header">
          <div>
            <div class="card-eyebrow">✦ Starlight Smart Insights (100% Offline)</div>
            <h2 class="card-title">Live Analysis · ${S.prettyDate(dateISO)}</h2>
          </div>
          <button type="button" class="btn btn-sm btn-outline-violet" id="ai-cfg-btn">⚙ AI Provider (${S.escapeHtml(cfg.provider.toUpperCase())})</button>
        </div>
        <div class="list-stack">
          ${insights.map((ins) => `
            <div class="list-item" style="border-color:var(--border);">
              <div class="list-item-main">
                <p class="list-item-title"><span class="chip ${ins.color}" style="margin-right:6px;">Insight</span>${S.escapeHtml(ins.title)}</p>
                <p class="list-item-sub" style="font-family:var(--font-sans);margin-top:4px;">${S.escapeHtml(ins.body)}</p>
              </div>
            </div>
          `).join('')}
        </div>
      </div>

      <!-- AI CHAT COACH -->
      <div class="card">
        <div class="card-header">
          <div>
            <div class="card-eyebrow violet">🤖 Sparky Senshi AI Coach (BYO API Key)</div>
            <h3 class="card-title">${hasKey ? `Connected: ${cfg.provider.toUpperCase()} (${S.escapeHtml(cfg.model)})` : 'Offline Mode — Connect Gemini, OpenAI, or Local Ollama'}</h3>
          </div>
          ${state.chatHistory.length ? `<button type="button" class="btn btn-xs btn-ghost" id="ai-clear-btn">Clear Chat</button>` : ''}
        </div>

        <div class="flex-wrap mb-12">
          <button type="button" class="btn btn-xs btn-outline-cyan" data-quick-prompt="Analyze my macros today and suggest a delicious high-protein dinner that fits my remaining calories.">Suggest Dinner for Remaining Macros</button>
          <button type="button" class="btn btn-xs btn-outline-violet" data-quick-prompt="Design a 25-minute energizing workout based on my recent sessions and sleep.">Build Today's Workout</button>
          <button type="button" class="btn btn-xs btn-outline-gold" data-quick-prompt="I just ate a salmon avocado poke bowl with brown rice and edamame. Estimate macros and give me a meal_json block to log it.">Estimate &amp; Log a Meal</button>
        </div>

        <div class="chat-stream mb-12" id="ai-chat-stream">
          ${state.chatHistory.length ? state.chatHistory.map((msg, idx) => {
            const cleanText = S.escapeHtml(msg.text.replace(/```meal_json[\s\S]*?```/gi, '').trim());
            return `<div class="chat-bubble ${msg.role}"><div class="chat-text">${cleanText}</div>${msg.mealProposal ? `<div class="list-item mt-8" style="background:rgba(0,212,255,0.1);border-color:var(--border-cyan);"><div class="list-item-main"><p class="list-item-title">${S.escapeHtml(msg.mealProposal.name)}</p><p class="list-item-sub">${Math.round(msg.mealProposal.cal)} kcal · P ${msg.mealProposal.p || 0}g · C ${msg.mealProposal.c || 0}g · F ${msg.mealProposal.f || 0}g</p></div><button type="button" class="btn btn-xs btn-primary" data-log-proposal="${idx}">+ Log Meal</button></div>` : ''}</div>`;
          }).join('') : `
            <div class="empty-state">
              Ask about meal ideas, macro swaps, workout plans, lab notes, or type what you ate to get a 1-click log card.<br/>
              <span class="small dim">Your API key stays strictly in your browser's localStorage and is never sent anywhere except your selected AI provider.</span>
            </div>
          `}
        </div>

        <form id="ai-chat-form" class="flex-between" style="gap:8px;">
          <input type="text" class="input" id="ai-prompt-in" placeholder="${hasKey ? 'Ask Sparky Senshi AI anything...' : 'Type a meal (e.g. 2 eggs, 150g rice) or configure an API key...'}" autocomplete="off" ${sending ? 'disabled' : ''} />
          <button type="submit" class="btn btn-primary" style="flex-shrink:0;" ${sending ? 'disabled' : ''}>${sending ? '...' : 'Send'}</button>
        </form>
      </div>
    `;

    const stream = container.querySelector('#ai-chat-stream');
    stream.scrollTop = stream.scrollHeight;

    container.querySelector('#ai-cfg-btn').addEventListener('click', () => openAIConfigModal(app));
    const clearBtn = container.querySelector('#ai-clear-btn');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        S.getState().chatHistory = [];
        S.saveState();
        render(container, app);
      });
    }

    container.querySelectorAll('[data-quick-prompt]').forEach((b) => {
      b.addEventListener('click', () => {
        document.getElementById('ai-prompt-in').value = b.dataset.quickPrompt;
        document.getElementById('ai-chat-form').dispatchEvent(new Event('submit'));
      });
    });

    container.querySelectorAll('[data-log-proposal]').forEach((b) => {
      b.addEventListener('click', () => {
        const msg = S.getState().chatHistory[Number(b.dataset.logProposal)];
        if (!msg || !msg.mealProposal) return;
        const p = msg.mealProposal;
        S.getState().diaryEntries.push({
          id: S.uid('d'), date: dateISO, mealSlot: p.mealSlot || 'Lunch',
          name: p.name, amount: 1, unit: 'serving', grams: 250,
          cal: Number(p.cal) || 0, p: Number(p.p) || 0, c: Number(p.c) || 0,
          f: Number(p.f) || 0, fi: Number(p.fi) || 0,
          sugar: 0, sodium: 0, potassium: 0, iron: 0, calcium: 0, vitC: 0
        });
        S.saveState();
        app.toast(`✦ Logged "${p.name}" to ${p.mealSlot || 'Lunch'}!`);
        app.renderAll();
      });
    });

    container.querySelector('#ai-chat-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const inp = document.getElementById('ai-prompt-in');
      const text = inp.value.trim();
      if (!text || sending) return;

      const st = S.getState();
      st.chatHistory.push({ id: S.uid('msg'), role: 'user', text, ts: Date.now() });
      S.saveState();
      inp.value = '';

      // Offline fallback if no API key configured: try smart local ingredient parser!
      if (!hasKey) {
        const parts = text.split(/,|\band\b|\n/i).map((x) => S.parseIngredientLine(x)).filter((x) => x && x.matched);
        if (parts.length) {
          const sum = parts.reduce((a, b) => ({ cal: a.cal + b.cal, p: a.p + b.p, c: a.c + b.c, f: a.f + b.f, fi: a.fi + b.fi }), { cal: 0, p: 0, c: 0, f: 0, fi: 0 });
          st.chatHistory.push({
            id: S.uid('msg'), role: 'assistant', ts: Date.now(),
            text: `Offline Parser matched ${parts.length} food(s): ${parts.map((x) => `${x.grams}g ${x.name}`).join(', ')}. Tap below to log directly!`,
            mealProposal: { name: parts.map((x) => x.name.split('(')[0].trim()).slice(0, 3).join(' + '), mealSlot: 'Lunch', cal: S.round0(sum.cal), p: S.round1(sum.p), c: S.round1(sum.c), f: S.round1(sum.f), fi: S.round1(sum.fi) }
          });
        } else {
          st.chatHistory.push({
            id: S.uid('msg'), role: 'assistant', ts: Date.now(),
            text: `You're in 100% Offline Mode right now. Tap "⚙ AI Provider" above to add a free Google Gemini API key, OpenAI key, or local Ollama endpoint — OR type ingredients like "2 eggs, 150g cooked rice, 100g tofu" to parse & log offline!`
          });
        }
        S.saveState();
        render(container, app);
        return;
      }

      sending = true;
      render(container, app);
      try {
        const reply = await callAIProvider(text, dateISO);
        const proposal = extractMealProposal(reply);
        st.chatHistory.push({ id: S.uid('msg'), role: 'assistant', text: reply, ts: Date.now(), mealProposal: proposal });
      } catch (err) {
        st.chatHistory.push({ id: S.uid('msg'), role: 'assistant', text: `⚠ Could not reach AI provider: ${err.message}`, ts: Date.now() });
      } finally {
        sending = false;
        S.saveState();
        render(container, app);
      }
    });
  }

  function openAIConfigModal(app) {
    const cfg = S.getState().aiConfig;
    app.openModal('AI Coach Provider Settings', `
      <form id="aicfg-form">
        <div class="field">
          <label>Provider</label>
          <select class="select" id="ac-prov">
            <option value="gemini" ${cfg.provider === 'gemini' ? 'selected' : ''}>Google Gemini API</option>
            <option value="openai" ${cfg.provider === 'openai' ? 'selected' : ''}>OpenAI API</option>
            <option value="custom" ${cfg.provider === 'custom' ? 'selected' : ''}>Local Ollama / OpenAI-Compatible</option>
          </select>
        </div>
        <div class="field"><label>Model Name</label><input class="input" id="ac-model" value="${S.escapeHtml(cfg.model)}" placeholder="gemini-2.5-flash / gpt-4o-mini / llama3.2" /></div>
        <div class="field"><label>API Key (stored locally in browser only)</label><input type="password" class="input" id="ac-key" value="${S.escapeHtml(cfg.apiKey)}" placeholder="Leave blank for local Ollama" /></div>
        <div class="field"><label>Custom Endpoint (only for Local/Compatible)</label><input class="input" id="ac-url" value="${S.escapeHtml(cfg.customEndpoint)}" /></div>
        <div class="field">
          <label style="display:flex;align-items:center;gap:8px;cursor:pointer;">
            <input type="checkbox" id="ac-ctx" ${cfg.shareContext ? 'checked' : ''} />
            Share today's macro, workout &amp; sleep summary with AI prompts
          </label>
        </div>
        <button type="submit" class="btn btn-primary btn-block">Save AI Settings</button>
      </form>
    `);
    document.getElementById('ac-prov').addEventListener('change', (e) => {
      const m = document.getElementById('ac-model');
      if (e.target.value === 'gemini') m.value = 'gemini-2.5-flash';
      else if (e.target.value === 'openai') m.value = 'gpt-4o-mini';
      else m.value = 'llama3.2';
    });
    document.getElementById('aicfg-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const st = S.getState();
      st.aiConfig = {
        provider: document.getElementById('ac-prov').value,
        model: document.getElementById('ac-model').value.trim(),
        apiKey: document.getElementById('ac-key').value.trim(),
        customEndpoint: document.getElementById('ac-url').value.trim(),
        shareContext: document.getElementById('ac-ctx').checked
      };
      S.saveState();
      app.closeModal();
      app.toast('✦ AI Coach settings saved!');
      app.renderAll();
    });
  }

  global.SparkyModules = global.SparkyModules || {};
  global.SparkyModules.coach = { render, openAIConfigModal };
})(window);
