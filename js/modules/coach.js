/* ==========================================================================
   Sparky Senshi — Sensei Coach, Boss Domain & Character Inspiration Module
   Sub-tabs: Sensei Coach | Boss Domain | Inspo & Reminders
   ========================================================================== */

(function (global) {
  'use strict';

  const S = global.SparkyStore;
  const CAT = global.SPARKY_CATALOG;
  const VAULT = global.SparkyVoiceVault;

  let subTab = 'sensei'; // 'sensei' | 'boss' | 'lines' | 'inspo'
  let oneLinerFilter = 'all';
  let sending = false;
  let preCaching = false;
  let currentLine = '';
  let currentLineIsAI = false;
  let generatingLine = false;
  const recentLines = [];

  // Gemini Native Audio / TTS state
  const GEMINI_VOICES = [
    { id: 'Algieba', label: 'Algieba · Smooth' },
    { id: 'Enceladus', label: 'Enceladus · Breathy' },
    { id: 'Charon', label: 'Charon · Deep & Composed' },
    { id: 'Umbriel', label: 'Umbriel · Easygoing' },
    { id: 'Fenrir', label: 'Fenrir · Bold' },
    { id: 'Puck', label: 'Puck · Upbeat' },
    { id: 'Algenib', label: 'Algenib · Gravelly' },
    { id: 'Orus', label: 'Orus · Firm' },
    { id: 'Aoede', label: 'Aoede · Breezy' },
    { id: 'Kore', label: 'Kore · Crisp' }
  ];
  const audioCache = new Map(); // cacheKey -> objectURL
  let activeAudio = null;
  let activeSpeakBtn = null;

  function base64ToUint8Array(b64) {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }

  function pcmToWavBlob(pcmBytes, sampleRate = 24000, numChannels = 1, bitsPerSample = 16) {
    const header = new ArrayBuffer(44);
    const view = new DataView(header);
    const writeStr = (off, str) => { for (let i = 0; i < str.length; i++) view.setUint8(off + i, str.charCodeAt(i)); };
    const byteRate = sampleRate * numChannels * (bitsPerSample / 8);
    const blockAlign = numChannels * (bitsPerSample / 8);

    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + pcmBytes.length, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true); // PCM
    view.setUint16(22, numChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, byteRate, true);
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, bitsPerSample, true);
    writeStr(36, 'data');
    view.setUint32(40, pcmBytes.length, true);

    return new Blob([header, pcmBytes], { type: 'audio/wav' });
  }

  function stopSpeaking() {
    if (activeAudio) {
      try { activeAudio.pause(); activeAudio.currentTime = 0; } catch (_) {}
      activeAudio = null;
    }
    if (window.speechSynthesis) {
      try { window.speechSynthesis.cancel(); } catch (_) {}
    }
    if (activeSpeakBtn) {
      activeSpeakBtn.textContent = activeSpeakBtn.dataset.origLabel || '🔊';
      activeSpeakBtn.disabled = false;
      activeSpeakBtn = null;
    }
  }

  function stripAudioTags(text) {
    return String(text || '').replace(/\[[^\]]+\]\s*/g, '').trim();
  }

  function extractAudioTags(text) {
    const matches = String(text || '').match(/\[([^\]]+)\]/g) || [];
    return matches.map((m) => m.slice(1, -1).trim()).filter(Boolean);
  }

  async function generateTTSBlob(rawText, overrideCfg = null) {
    const clean = String(rawText || '')
      .replace(/```[\s\S]*?```/g, '')
      .replace(/[*_`#]/g, '')
      .replace(/[“”"]/g, '')
      .trim();
    if (!clean) throw new Error('Empty text');

    const cfg = { ...S.getState().aiConfig, ...(overrideCfg || {}) };
    if (!cfg.apiKey) throw new Error('Add your Gemini API key in ⚙ AI & Voice first.');

    const customVoiceId = (cfg.ttsCustomVoiceId || '').trim();
    const ttsModel = (cfg.ttsModel || (customVoiceId ? 'gemini-3.8-flash-tts' : 'gemini-3.8-flash-tts')).trim();
    const voiceName = cfg.ttsVoice || 'Algieba';
    const globalStyle = (cfg.ttsStyle || '').trim();
    const inlineTags = extractAudioTags(clean);
    const spokenOnly = stripAudioTags(clean);
    const useCustom = Boolean(customVoiceId);
    const isLegacyPreview = /(?:2\.5|3\.1).*tts/i.test(ttsModel);

    const speechConfig = useCustom
      ? { voiceConfig: { voice: customVoiceId } }
      : { voiceConfig: { prebuiltVoiceConfig: { voiceName } } };

    // Build part cleanly so style instructions are NEVER read out loud:
    // - Gemini 3.8 TTS treats `text` strictly as verbatim transcript and reads `part.speechMetadata.style`
    // - Legacy 2.5/3.1 preview TTS supports `[inline tags]` in text, without raw instruction text spoken aloud
    const combinedStyle = [...inlineTags, globalStyle].filter(Boolean).join(', ');
    let part;
    if (isLegacyPreview) {
      part = { text: clean };
    } else {
      part = { text: spokenOnly };
      if (combinedStyle) {
        part.speechMetadata = { style: combinedStyle };
      }
    }

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(ttsModel)}:generateContent?key=${encodeURIComponent(cfg.apiKey)}`;
    const makeRequest = (p) => fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [p] }],
        generationConfig: { responseModalities: ['AUDIO'], speechConfig }
      })
    });

    let res = await makeRequest(part);
    // Graceful fallback if a specific model variant rejects speechMetadata
    if (!res.ok && res.status === 400 && part.speechMetadata) {
      res = await makeRequest({ text: spokenOnly });
    }
    if (!res.ok) {
      const err = await res.text();
      throw new Error(`Gemini TTS ${res.status}: ${err.slice(0, 140)}`);
    }
    const data = await res.json();
    const parts = (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts) || [];
    const audioPart = parts.find((p) => p.inlineData && p.inlineData.data);
    if (!audioPart) throw new Error('No audio returned — check your TTS Model ID in ⚙ AI & Voice.');

    const mime = audioPart.inlineData.mimeType || 'audio/L16;codec=pcm;rate=24000';
    const rawBytes = base64ToUint8Array(audioPart.inlineData.data);
    let blob;
    if (/pcm|l16/i.test(mime)) {
      const rateMatch = mime.match(/rate=(\d+)/i);
      const rate = rateMatch ? Number(rateMatch[1]) : 24000;
      blob = pcmToWavBlob(rawBytes, rate, 1, 16);
    } else {
      blob = new Blob([rawBytes], { type: mime });
    }
    return { blob, voiceLabel: customVoiceId || voiceName, ttsModel, styleCue: combinedStyle, clean };
  }

  async function playAudioUrl(audioUrl, btnEl, app) {
    const audio = new Audio(audioUrl);
    activeAudio = audio;
    if (btnEl) {
      btnEl.textContent = '⏹';
      btnEl.disabled = false;
    }
    audio.onended = () => stopSpeaking();
    audio.onerror = () => {
      stopSpeaking();
      app.toast('Could not play audio.');
    };
    await audio.play();
  }

  async function speakText(rawText, btnEl, app, overrideCfg = null) {
    const clean = String(rawText || '')
      .replace(/```[\s\S]*?```/g, '')
      .replace(/[*_`#]/g, '')
      .replace(/[“”"]/g, '')
      .trim();
    if (!clean) return;

    if (btnEl && activeSpeakBtn === btnEl && activeAudio) {
      stopSpeaking();
      return;
    }
    stopSpeaking();

    const cfg = { ...S.getState().aiConfig, ...(overrideCfg || {}) };
    if (btnEl) {
      btnEl.dataset.origLabel = btnEl.dataset.origLabel || btnEl.textContent;
      btnEl.textContent = '⏳';
      btnEl.disabled = true;
      activeSpeakBtn = btnEl;
    }

    if (!cfg.apiKey) {
      if (window.speechSynthesis) {
        const utt = new SpeechSynthesisUtterance(stripAudioTags(clean));
        utt.onend = () => stopSpeaking();
        utt.onerror = () => stopSpeaking();
        if (btnEl) { btnEl.textContent = '⏹'; btnEl.disabled = false; }
        window.speechSynthesis.speak(utt);
        app.toast('Using device voice (add Gemini API key in ⚙ AI & Voice for Gemini Native Audio).');
      } else {
        stopSpeaking();
        app.toast('Add your Gemini API key in ⚙ AI & Voice to enable Gemini Native Audio.');
      }
      return;
    }

    const customVoiceId = (cfg.ttsCustomVoiceId || '').trim();
    const ttsModel = (cfg.ttsModel || (customVoiceId ? 'gemini-3.8-flash-tts' : 'gemini-3.1-flash-tts-preview')).trim();
    const voiceName = cfg.ttsVoice || 'Algieba';
    const styleCue = (cfg.ttsStyle || '').trim();
    const cacheKey = `${ttsModel}|${customVoiceId || voiceName}|${styleCue}|${clean}`;

    try {
      let audioUrl = audioCache.get(cacheKey);
      if (!audioUrl) {
        const { blob } = await generateTTSBlob(clean, overrideCfg);
        audioUrl = URL.createObjectURL(blob);
        audioCache.set(cacheKey, audioUrl);
      }
      await playAudioUrl(audioUrl, btnEl, app);
    } catch (err) {
      stopSpeaking();
      app.toast(`⚠ ${err.message}`);
    }
  }

  /* Play a saved One-Liner: uses persistent IndexedDB cache (0 tokens!) first */
  async function playOneLiner(lineObj, btnEl, app, opts = {}) {
    if (!lineObj || !lineObj.text) return;
    if (btnEl && activeSpeakBtn === btnEl && activeAudio) {
      stopSpeaking();
      return;
    }
    stopSpeaking();

    const allowGenerate = opts.allowGenerate !== false;
    const forceRegen = Boolean(opts.forceRegen);

    if (btnEl) {
      btnEl.dataset.origLabel = btnEl.dataset.origLabel || btnEl.textContent;
      activeSpeakBtn = btnEl;
    }

    try {
      let cachedUrl = (!forceRegen && VAULT) ? await VAULT.getAudioUrl(lineObj.id) : null;
      if (cachedUrl) {
        await playAudioUrl(cachedUrl, btnEl, app);
        return;
      }

      if (!allowGenerate) {
        if (opts.silentIfUncached) { activeSpeakBtn = null; return; }
        activeSpeakBtn = null;
        return;
      }

      const cfg = S.getState().aiConfig || {};
      if (!cfg.apiKey) {
        activeSpeakBtn = null;
        await speakText(lineObj.text, btnEl, app);
        return;
      }

      if (btnEl) { btnEl.textContent = '⏳'; btnEl.disabled = true; }
      const { blob, voiceLabel } = await generateTTSBlob(lineObj.text);
      const savedUrl = VAULT ? await VAULT.saveBlob(lineObj.id, blob, { voice: voiceLabel }) : URL.createObjectURL(blob);
      await playAudioUrl(savedUrl, btnEl, app);
      if (opts.onCached) opts.onCached();
    } catch (err) {
      stopSpeaking();
      if (!opts.silentIfUncached) app.toast(`⚠ ${err.message}`);
    }
  }

  function setSubTab(t) { subTab = t; }

  function getVoicePack(state) {
    const id = (state.aiConfig && state.aiConfig.coachTone) || 'velvet';
    return CAT.SENSEI_VOICES[id] || CAT.SENSEI_VOICES.velvet;
  }

  function pickRandomPresetLine(state, dateISO) {
    const v = getVoicePack(state);
    const { totals } = S.getDayNutrition(dateISO);
    const t = state.profile.targets;
    const water = state.waterLogs[dateISO] || 0;
    const boss = S.getWeeklyBossStatus(dateISO);
    const todayWks = state.workoutLogs.filter((w) => w.date === dateISO);

    const pool = [...v.general];
    if (boss.defeated) pool.push(v.bossDefeated);
    else if (boss.hpPct <= 25) pool.push(v.bossLowHp);
    if (todayWks.length > 0) pool.push(v.workoutDone);
    if (state.activeFast) pool.push(v.fastingActive);
    if (totals.p >= (t.protein || 120)) pool.push(v.proteinHit);
    else if (totals.cal > 0 && (t.protein - totals.p) > 35) pool.push(v.lowProtein);
    if (water < (t.waterMl || 2500) * 0.45) pool.push(v.lowWater);

    const unseen = pool.filter((line) => !recentLines.includes(line));
    const candidates = unseen.length ? unseen : pool.filter((l) => l !== currentLine);
    const chosen = candidates[Math.floor(Math.random() * candidates.length)] || pool[0];
    return chosen;
  }

  function rememberLine(line) {
    currentLine = line;
    recentLines.push(line);
    if (recentLines.length > 14) recentLines.shift();
  }

  function getContextualSenseiLine(state, dateISO) {
    if (!currentLine) {
      rememberLine(pickRandomPresetLine(state, dateISO));
      currentLineIsAI = false;
    }
    return currentLine;
  }

  async function generateFreshLine(dateISO, app, btnEl) {
    if (generatingLine) return;
    stopSpeaking();
    const state = S.getState();
    const cfg = state.aiConfig || {};
    const hasAI = Boolean(cfg.apiKey) || cfg.provider === 'custom';

    // Offline or no AI key configured -> instant random non-repeating pick from expanded pool
    if (!hasAI) {
      currentLineIsAI = false;
      rememberLine(pickRandomPresetLine(state, dateISO));
      app.renderAll();
      return;
    }

    generatingLine = true;
    const origLabel = btnEl ? btnEl.textContent : '';
    if (btnEl) { btnEl.disabled = true; btnEl.textContent = '✦ ...'; }

    const angles = [
      'a short punchy reminder about hydration or posture',
      'a confident motivational line referencing their protein or nutrition pace',
      'a playful nudge about crushing this week\'s boss fight',
      'a calm check-in about sleep, recovery, or daily momentum',
      'a short charismatic pep talk tailored to their current day'
    ];
    const angle = angles[Math.floor(Math.random() * angles.length)];
    const avoidBlock = recentLines.length
      ? `\nDo NOT repeat or closely paraphrase any of these recent lines:\n- ${recentLines.slice(-6).join('\n- ')}`
      : '';
    const prompt = `Give me ONE fresh, spoken-style coaching line (1 to 2 short sentences, max 28 words total) focusing on ${angle}. Plain text only — no markdown, no bullet points, no meal_json.${avoidBlock}`;

    try {
      const reply = await callAIProvider(prompt, dateISO, { stateless: true });
      const cleaned = reply.replace(/```[\s\S]*?```/g, '').replace(/\s+/g, ' ').trim().replace(/^["“]+|["”]+$/g, '');
      if (cleaned) {
        currentLineIsAI = true;
        rememberLine(`“${cleaned}”`);
      } else {
        currentLineIsAI = false;
        rememberLine(pickRandomPresetLine(state, dateISO));
      }
    } catch (err) {
      currentLineIsAI = false;
      rememberLine(pickRandomPresetLine(state, dateISO));
      app.toast(`Offline line used (${err.message.slice(0, 60)})`);
    } finally {
      generatingLine = false;
      if (btnEl) { btnEl.disabled = false; btnEl.textContent = origLabel; }
      app.renderAll();
    }
  }

  function buildContextSummary(dateISO) {
    const state = S.getState();
    const { totals, entries } = S.getDayNutrition(dateISO);
    const t = state.profile.targets;
    const water = state.waterLogs[dateISO] || 0;
    const sleep = state.sleepLogs[dateISO];
    const mood = state.moodLogs[dateISO];
    const boss = S.getWeeklyBossStatus(dateISO);
    const latestMeas = [...state.measurements].sort((a, b) => b.date.localeCompare(a.date))[0];
    const recentWorkouts = state.workoutLogs.slice(0, 3).map((w) => `${w.date}: ${w.name} (${Math.round((w.durationSec || 0) / 60)}m)`).join('; ');
    const fastStr = state.activeFast ? `Active fast (${state.activeFast.label}, ${S.round1((Date.now() - state.activeFast.startedAt) / 3600000)}h elapsed)` : 'Not fasting';

    return [
      `Date: ${dateISO}`,
      `User: ${state.profile.name}`,
      `Weekly Boss: ${boss.boss.name} (${boss.currentHp}/${boss.boss.maxHp} HP remaining, ${boss.defeated ? 'DEFEATED' : 'ACTIVE'})`,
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
    const v = getVoicePack(state);
    const { totals } = S.getDayNutrition(dateISO);
    const t = state.profile.targets;
    const calRem = Math.round(t.calories - totals.cal);
    const proRem = S.round1(t.protein - totals.p);
    const water = state.waterLogs[dateISO] || 0;
    const lowStockMeds = state.medications.filter((m) => m.stock <= (m.lowStockAt || 5));
    const boss = S.getWeeklyBossStatus(dateISO);
    const insights = [];

    if (proRem > 25) {
      insights.push({
        color: 'cyan',
        title: `Protein Pace · ${proRem}g left`,
        body: state.aiConfig.coachTone === 'velvet'
          ? `${v.lowProtein} (${S.round1(totals.p)}g / ${t.protein}g logged — a Greek yogurt bowl, tofu-egg bowl, or matcha shake closes 28–38g effortlessly.)`
          : `You're at ${S.round1(totals.p)}g of ${t.protein}g. A Greek yogurt bowl, tofu-egg bowl, or matcha protein shake can close 28–38g cleanly.`
      });
    } else if (totals.p >= t.protein) {
      insights.push({ color: 'mint', title: 'Protein Target Crushed ✦', body: v.proteinHit });
    }

    if (boss.defeated && !boss.claimed) {
      insights.push({ color: 'gold', title: `Boss Exorcised · Claim ¥${boss.boss.rewardYen}!`, body: v.bossDefeated });
    } else if (!boss.defeated) {
      insights.push({ color: 'violet', title: `Weekly Boss · ${boss.currentHp} HP left`, body: `${boss.boss.name} has taken ${boss.totalDmg} DMG this week. One workout (+220 DMG) or protein win (+95 DMG) pushes it closer to stardust.` });
    }

    if (calRem > 0 && calRem < 500) {
      insights.push({ color: 'gold', title: `Finishing Budget · ${calRem} kcal left`, body: 'Close the night clean with lean protein + berries or leafy greens.' });
    } else if (calRem < -150) {
      insights.push({ color: 'violet', title: `${Math.abs(calRem)} kcal Over Target`, body: 'Relax, darling—zero guilt. Call it extra fuel for your next session and keep hydration crisp.' });
    }

    if (water < (t.waterMl || 2500) * 0.6) {
      insights.push({ color: 'cyan', title: `Hydration Check · ${water} ml`, body: `${v.lowWater} (${Math.max(0, (t.waterMl || 2500) - water)} ml to target.)` });
    }

    if (lowStockMeds.length) {
      insights.push({ color: 'crimson', title: 'Low Supplement/Med Stock', body: lowStockMeds.map((m) => `${m.name} (${m.stock} left)`).join(', ') });
    }

    return insights;
  }

  function buildSystemPrompt(dateISO) {
    const state = S.getState();
    const cfg = state.aiConfig;
    const tone = cfg.coachTone || 'velvet';
    let persona = (cfg.customPersona || '').trim();
    if (!persona) {
      if (tone === 'velvet') {
        persona = 'You are the Sparky Senshi Coach—confident, charismatic, composed, and supportive with a sharp Limitless Senshi presence. Keep replies concise, motivating, zero-shame, and genuinely science-grounded.';
      } else if (tone === 'tease') {
        persona = 'You are the Sparky Senshi Coach—sharp, playful, confident, and motivating with light banter and zero guilt.';
      } else {
        persona = 'You are Sparky Senshi AI Coach—calm, tactical, supportive, and science-grounded.';
      }
    }

    return [
      persona,
      'Be concise, actionable, and tailored to the user\'s live stats. Never shame the user.',
      'If the user asks to log a meal or describes food they ate, include a fenced JSON block labeled ```meal_json with {"name":"...","mealSlot":"Breakfast|Lunch|Dinner|Snacks","cal":450,"p":35,"c":45,"f":12,"fi":6} so the app renders a 1-click Log button.',
      cfg.shareContext ? `\n--- USER LIVE HEALTH CONTEXT ---\n${buildContextSummary(dateISO)}` : ''
    ].join('\n');
  }

  async function callAIProvider(prompt, dateISO, opts = {}) {
    const state = S.getState();
    const cfg = state.aiConfig;
    const systemPrompt = buildSystemPrompt(dateISO);

    // Include recent multi-turn chat history unless stateless single-line generation
    const prior = opts.stateless ? [] : (state.chatHistory || []).slice(-9, -1);

    if (cfg.provider === 'gemini') {
      const model = cfg.model || 'gemini-3.8-flash';
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(cfg.apiKey)}`;
      const contents = prior.map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.text }]
      }));
      contents.push({ role: 'user', parts: [{ text: prompt }] });

      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents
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

    const messages = [
      { role: 'system', content: systemPrompt },
      ...prior.map((m) => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: m.text })),
      { role: 'user', content: prompt }
    ];

    const res = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: cfg.model || (cfg.provider === 'openai' ? 'gpt-4o-mini' : 'llama3.2'),
        messages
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

  /* ==================== MAIN RENDER WITH 4 SUB-TABS ==================== */
  function render(container, app) {
    container.innerHTML = `
      <div class="segmented">
        <button type="button" class="seg-btn ${subTab === 'sensei' ? 'active' : ''}" data-sub="sensei">✦ Coach</button>
        <button type="button" class="seg-btn ${subTab === 'boss' ? 'active' : ''}" data-sub="boss">⚔ Boss</button>
        <button type="button" class="seg-btn ${subTab === 'lines' ? 'active' : ''}" data-sub="lines">🎙 Lines</button>
        <button type="button" class="seg-btn ${subTab === 'inspo' ? 'active' : ''}" data-sub="inspo">★ Inspo</button>
      </div>
      <div id="coach-subview" class="list-stack" style="gap:14px;"></div>
    `;

    container.querySelectorAll('[data-sub]').forEach((b) => {
      b.addEventListener('click', () => { subTab = b.dataset.sub; render(container, app); });
    });

    const mount = container.querySelector('#coach-subview');
    if (subTab === 'sensei') renderSenseiTab(mount, app);
    else if (subTab === 'boss') renderBossDomainTab(mount, app);
    else if (subTab === 'lines') renderOneLinersTab(mount, app);
    else renderInspoTab(mount, app);
  }

  /* ==================== SUB-TAB 1: SENSEI COACH ==================== */
  function renderSenseiTab(mount, app) {
    const state = S.getState();
    const dateISO = app.getSelectedDate();
    const cfg = state.aiConfig;
    const v = getVoicePack(state);
    const hasKey = Boolean(cfg.apiKey) || cfg.provider === 'custom';
    const insights = buildOfflineInsights(dateISO);
    const speechLine = getContextualSenseiLine(state, dateISO);

    mount.innerHTML = `
      <!-- SENSEI PERSONA HERO -->
      <div class="card card-hero">
        <div class="sensei-banner">
          <img src="assets/coach-sensei.jpg" alt="Sensei Coach" class="sensei-avatar sensei-avatar-lg" />
          <div style="flex:1;min-width:0;">
            <div class="flex-between" style="flex-wrap:wrap;gap:6px;">
              <span class="chip cyan">✦ ${S.escapeHtml(v.badge)}${currentLineIsAI ? ' · AI Live' : ''}</span>
              <div class="flex-wrap">
                <button type="button" class="btn btn-xs btn-outline-gold" id="sensei-speak-line" title="Play voiceline with Gemini Native Audio">🔊 Speak</button>
                <button type="button" class="btn btn-xs btn-ghost" id="sensei-save-line" title="Save to One-Liners Vault">★ Save</button>
                <button type="button" class="btn btn-xs btn-outline-cyan" id="sensei-next-line">${hasKey ? '✦ AI Line' : 'New Line ✦'}</button>
                <button type="button" class="btn btn-xs btn-outline-violet" id="ai-cfg-btn">⚙ AI &amp; Voice</button>
              </div>
            </div>
            <p class="sensei-speech">${S.escapeHtml(speechLine)}</p>
          </div>
        </div>

        <div class="divider"></div>
        <div class="flex-between" style="flex-wrap:wrap;gap:8px;">
          <span class="small muted">Coach Persona Tone:</span>
          <div class="flex-wrap">
            ${Object.values(CAT.SENSEI_VOICES).map((vp) => `
              <button type="button" class="tag-toggle ${(cfg.coachTone || 'velvet') === vp.id ? 'active' : ''}" data-tone="${vp.id}">${S.escapeHtml(vp.name)}</button>
            `).join('')}
          </div>
        </div>
      </div>

      <!-- OFFLINE SMART INSIGHTS -->
      <div class="card">
        <div class="card-header">
          <div>
            <div class="card-eyebrow">👁 Six-Eyes Live Readout · ${S.prettyDate(dateISO)}</div>
            <h3 class="card-title">Smart Insights (Works 100% Offline)</h3>
          </div>
        </div>
        <div class="list-stack">
          ${insights.map((ins) => `
            <div class="list-item" style="border-color:var(--border);">
              <div class="list-item-main">
                <p class="list-item-title"><span class="chip ${ins.color}" style="margin-right:6px;">Readout</span>${S.escapeHtml(ins.title)}</p>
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
            <div class="card-eyebrow violet">✦ Private Chat with Sensei</div>
            <h3 class="card-title">${hasKey ? `Connected: ${cfg.provider.toUpperCase()} (${S.escapeHtml(cfg.model)})` : 'Offline Parser Active — Add Gemini/OpenAI Key for Full Chat'}</h3>
          </div>
          ${state.chatHistory.length ? `<button type="button" class="btn btn-xs btn-ghost" id="ai-clear-btn">Clear Chat</button>` : ''}
        </div>

        <div class="flex-wrap mb-12">
          <button type="button" class="btn btn-xs btn-outline-cyan" data-quick-prompt="Analyze my macros today and suggest a high-protein dinner that fits my remaining calories.">Dinner Idea</button>
          <button type="button" class="btn btn-xs btn-outline-violet" data-quick-prompt="Hype me up and build a sleek 25-minute workout to wreck this week's boss.">Boss-Crushing Workout</button>
          <button type="button" class="btn btn-xs btn-outline-gold" data-quick-prompt="I just ate a salmon avocado poke bowl with brown rice and edamame. Estimate macros and give me a meal_json block to log it.">Estimate &amp; Log Meal</button>
        </div>

        <div class="chat-stream mb-12" id="ai-chat-stream">
          ${state.chatHistory.length ? state.chatHistory.map((msg, idx) => {
            const cleanText = S.escapeHtml(msg.text.replace(/```meal_json[\s\S]*?```/gi, '').trim());
            const speakBtn = msg.role === 'assistant'
              ? `<div style="display:flex;justify-content:flex-end;margin-top:6px;"><button type="button" class="btn btn-xs btn-ghost" data-speak-msg="${idx}" title="Play voice">🔊</button></div>`
              : '';
            return `<div class="chat-bubble ${msg.role}"><div class="chat-text">${cleanText}</div>${msg.mealProposal ? `<div class="list-item mt-8" style="background:rgba(0,212,255,0.1);border-color:var(--border-cyan);"><div class="list-item-main"><p class="list-item-title">${S.escapeHtml(msg.mealProposal.name)}</p><p class="list-item-sub">${Math.round(msg.mealProposal.cal)} kcal · P ${msg.mealProposal.p || 0}g · C ${msg.mealProposal.c || 0}g · F ${msg.mealProposal.f || 0}g</p></div><button type="button" class="btn btn-xs btn-primary" data-log-proposal="${idx}">+ Log Meal</button></div>` : ''}${speakBtn}</div>`;
          }).join('') : `
            <div class="empty-state">
              ${S.escapeHtml(v.greeting)}<br/>
              <span class="small dim">Type ingredients offline (e.g. "2 eggs, 150g cooked rice") to 1-click log, or add a Gemini API key in ⚙ AI Setup for live coaching.</span>
            </div>
          `}
        </div>

        <form id="ai-chat-form" class="flex-between" style="gap:8px;">
          <input type="text" class="input" id="ai-prompt-in" placeholder="${hasKey ? 'Talk to Sensei...' : 'Type a meal (e.g. 2 eggs, 150g cooked rice) or connect AI...'}" autocomplete="off" ${sending ? 'disabled' : ''} />
          <button type="submit" class="btn btn-primary" style="flex-shrink:0;" ${sending ? 'disabled' : ''}>${sending ? '...' : 'Send'}</button>
        </form>
      </div>
    `;

    const stream = mount.querySelector('#ai-chat-stream');
    stream.scrollTop = stream.scrollHeight;

    mount.querySelector('#sensei-speak-line').addEventListener('click', (e) => {
      speakText(speechLine, e.currentTarget, app);
    });

    mount.querySelector('#sensei-save-line').addEventListener('click', () => {
      openSaveOneLinerModal(speechLine, app);
    });

    mount.querySelector('#sensei-next-line').addEventListener('click', (e) => {
      generateFreshLine(dateISO, app, e.currentTarget);
    });

    mount.querySelectorAll('[data-speak-msg]').forEach((b) => {
      b.addEventListener('click', () => {
        const msg = S.getState().chatHistory[Number(b.dataset.speakMsg)];
        if (msg) speakText(msg.text, b, app);
      });
    });

    mount.querySelectorAll('[data-tone]').forEach((b) => {
      b.addEventListener('click', () => {
        S.getState().aiConfig.coachTone = b.dataset.tone;
        S.saveState();
        currentLine = '';
        currentLineIsAI = false;
        app.toast(`✦ Coach voice switched to ${CAT.SENSEI_VOICES[b.dataset.tone].name}`);
        app.renderAll();
      });
    });

    mount.querySelector('#ai-cfg-btn').addEventListener('click', () => openAIConfigModal(app));
    const clearBtn = mount.querySelector('#ai-clear-btn');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        S.getState().chatHistory = [];
        S.saveState();
        renderSenseiTab(mount, app);
      });
    }

    mount.querySelectorAll('[data-quick-prompt]').forEach((b) => {
      b.addEventListener('click', () => {
        document.getElementById('ai-prompt-in').value = b.dataset.quickPrompt;
        document.getElementById('ai-chat-form').dispatchEvent(new Event('submit'));
      });
    });

    mount.querySelectorAll('[data-log-proposal]').forEach((b) => {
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

    mount.querySelector('#ai-chat-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const inp = document.getElementById('ai-prompt-in');
      const text = inp.value.trim();
      if (!text || sending) return;

      const st = S.getState();
      st.chatHistory.push({ id: S.uid('msg'), role: 'user', text, ts: Date.now() });
      S.saveState();
      inp.value = '';

      if (!hasKey) {
        const parts = text.split(/,|\band\b|\n/i).map((x) => S.parseIngredientLine(x)).filter((x) => x && x.matched);
        if (parts.length) {
          const sum = parts.reduce((a, b) => ({ cal: a.cal + b.cal, p: a.p + b.p, c: a.c + b.c, f: a.f + b.f, fi: a.fi + b.fi }), { cal: 0, p: 0, c: 0, f: 0, fi: 0 });
          st.chatHistory.push({
            id: S.uid('msg'), role: 'assistant', ts: Date.now(),
            text: `Mm, look at you actually tracking cleanly—my Six Eyes caught ${parts.length} food(s): ${parts.map((x) => `${x.grams}g ${x.name}`).join(', ')}. Tap below to lock it in, darling.`,
            mealProposal: { name: parts.map((x) => x.name.split('(')[0].trim()).slice(0, 3).join(' + '), mealSlot: 'Lunch', cal: S.round0(sum.cal), p: S.round1(sum.p), c: S.round1(sum.c), f: S.round1(sum.f), fi: S.round1(sum.fi) }
          });
        } else {
          st.chatHistory.push({
            id: S.uid('msg'), role: 'assistant', ts: Date.now(),
            text: `You haven't connected an AI key yet. Tap "⚙ AI & Voice" above for live Gemini/OpenAI coaching, or type foods like "2 eggs, 150g cooked rice" to parse them offline.`
          });
        }
        S.saveState();
        renderSenseiTab(mount, app);
        return;
      }

      sending = true;
      renderSenseiTab(mount, app);
      try {
        const reply = await callAIProvider(text, dateISO);
        const proposal = extractMealProposal(reply);
        st.chatHistory.push({ id: S.uid('msg'), role: 'assistant', text: reply, ts: Date.now(), mealProposal: proposal });
      } catch (err) {
        st.chatHistory.push({ id: S.uid('msg'), role: 'assistant', text: `⚠ Could not reach AI provider: ${err.message}`, ts: Date.now() });
      } finally {
        sending = false;
        S.saveState();
        renderSenseiTab(mount, app);
      }
    });
  }

  /* ==================== SUB-TAB 2: BOSS DOMAIN & REWARD SHOP ==================== */
  function claimBossReward(dateISO, app) {
    const st = S.getState();
    const status = S.getWeeklyBossStatus(dateISO);
    if (!status.defeated || status.claimed) return;
    st.claimedBossWeeks = st.claimedBossWeeks || {};
    st.claimedBossWeeks[status.monday] = status.boss.id;
    st.yen = (Number(st.yen) || 0) + status.boss.rewardYen;
    S.saveState();
    app.playBeep(880, 0.22);
    app.toast(`✦ Hollow Purple Finisher! Claimed +¥${status.boss.rewardYen}!`);
    app.renderAll();
    app.triggerMilestone('boss_defeated', dateISO, { force: true });
  }

  function renderBossDomainTab(mount, app) {
    const state = S.getState();
    const dateISO = app.getSelectedDate();
    const status = S.getWeeklyBossStatus(dateISO);
    const { boss, hits, totalDmg, currentHp, hpPct, defeated, claimed } = status;

    mount.innerHTML = `
      <!-- ACTIVE WEEKLY BOSS ARENA -->
      <div class="card card-violet">
        <div class="card-header">
          <div>
            <div class="card-eyebrow crimson">⚔ Domain Battle · Week of ${status.monday}</div>
            <h2 class="card-title">${S.escapeHtml(boss.name)}</h2>
            <p class="card-subtitle">${S.escapeHtml(boss.grade)} · ${S.escapeHtml(boss.element)}</p>
          </div>
          <span class="yen-badge">¥ ${state.yen || 0}</span>
        </div>

        <div class="boss-visual-wrap ${defeated ? 'defeated' : ''} mb-12">
          <img src="${boss.image}" alt="${S.escapeHtml(boss.name)}" class="boss-visual-img" />
          <div class="boss-visual-overlay">
            <div class="flex-between">
              <span class="chip ${defeated ? 'mint' : 'crimson'}">${defeated ? '✦ EXORCISED' : 'ACTIVE CURSE'}</span>
              <span class="chip gold mono">Bounty: ¥${boss.rewardYen}</span>
            </div>
            <div>
              <div class="flex-between">
                <span class="small" style="font-weight:800;color:#FFF;">${defeated ? '0 HP — Domain Shattered!' : `${currentHp} / ${boss.maxHp} HP`}</span>
                <span class="small mono" style="color:var(--cyan);">${totalDmg} DMG Dealt</span>
              </div>
              <div class="boss-hp-bar-track">
                <div class="boss-hp-bar-fill ${defeated ? 'defeated' : ''}" style="width:${defeated ? 100 : hpPct.toFixed(1)}%"></div>
              </div>
            </div>
          </div>
        </div>

        <div class="flex-between" style="align-items:flex-start;gap:10px;margin-bottom:10px;">
          <p class="mentor-quote" style="margin:0;flex:1;">
            ${defeated ? S.escapeHtml(boss.defeatLine) : `${S.escapeHtml(boss.taunt)}<br/><span style="color:var(--cyan);font-style:normal;font-weight:700;">Sensei:</span> ${S.escapeHtml(boss.senseiQuip)}`}
          </p>
          <button type="button" class="btn btn-xs btn-outline-gold" id="boss-speak-btn" title="Play Sensei line">🔊</button>
        </div>

        ${defeated && !claimed ? `
          <button type="button" class="btn btn-gold btn-block" id="boss-claim-btn">✦ Unleash Hollow Purple Finisher (+¥${boss.rewardYen})</button>
        ` : defeated && claimed ? `
          <div class="chip mint">✦ Weekly Bounty Claimed (+¥${boss.rewardYen})</div>
        ` : `
          <div class="small muted">Deal damage automatically by logging Workouts (<strong>220</strong>), Protein hits (<strong>95</strong>), Fasts (<strong>120</strong>), Water (<strong>55</strong>), Sleep (<strong>50</strong>), and Meds (<strong>45</strong>).</div>
        `}
      </div>

      <!-- BOSS ROSTER SELECTOR -->
      <div class="card">
        <div class="card-header">
          <div>
            <div class="card-eyebrow">👹 Weekly Curse Roster</div>
            <h3 class="card-title">Choose Your Opponent</h3>
          </div>
        </div>
        <div class="grid-3">
          ${CAT.WEEKLY_BOSSES.map((b) => `
            <div class="boss-roster-card ${b.id === boss.id ? 'selected' : ''}" data-pick-boss="${b.id}">
              <img src="${b.image}" alt="${S.escapeHtml(b.name)}" class="boss-roster-thumb" />
              <div style="padding:9px 10px;">
                <div class="list-item-title" style="font-size:13px;">${S.escapeHtml(b.name)}</div>
                <div class="small muted mono">${b.maxHp} HP · ¥${b.rewardYen}</div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="grid-2">
        <!-- COMBAT LOG -->
        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-eyebrow cyan">⚡ Weekly Combat Log</div>
              <h3 class="card-title">${hits.length} Hits Landed (${totalDmg} DMG)</h3>
            </div>
          </div>
          ${hits.length ? `
            <div class="list-stack" style="max-height:300px;overflow-y:auto;">
              ${hits.map((h) => `
                <div class="list-item">
                  <div class="list-item-main">
                    <p class="list-item-title">${S.escapeHtml(h.skill)}</p>
                    <p class="list-item-sub">${h.date} · ${S.escapeHtml(h.source)}</p>
                  </div>
                  <span class="chip ${h.color} mono">-${h.dmg} HP</span>
                </div>
              `).join('')}
            </div>
          ` : `<div class="empty-state">Log a workout, hit protein, or log hydration to strike this week's boss!</div>`}
        </div>

        <!-- SENSHI REWARD SHOP -->
        <div class="card card-gold">
          <div class="card-header">
            <div>
              <div class="card-eyebrow gold">★ Senshi Reward Shop</div>
              <h3 class="card-title">Spend Earned Yen (¥${state.yen || 0})</h3>
            </div>
            <button type="button" class="btn btn-xs btn-outline-gold" id="add-reward-btn">+ Custom</button>
          </div>
          <div class="list-stack">
            ${(state.rewards || []).map((r) => {
              const canAfford = (state.yen || 0) >= r.cost;
              return `
                <div class="list-item">
                  <div class="list-item-main">
                    <p class="list-item-title">${r.icon || '✦'} ${S.escapeHtml(r.name)}</p>
                    <p class="list-item-sub">${S.escapeHtml(r.note || '')}</p>
                  </div>
                  <button type="button" class="btn btn-xs ${canAfford ? 'btn-gold' : 'btn-ghost'}" data-redeem-rew="${r.id}" ${canAfford ? '' : 'disabled'}>¥${r.cost}</button>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    `;

    const claimBtn = mount.querySelector('#boss-claim-btn');
    if (claimBtn) claimBtn.addEventListener('click', () => claimBossReward(dateISO, app));

    const bossSpeakBtn = mount.querySelector('#boss-speak-btn');
    if (bossSpeakBtn) {
      bossSpeakBtn.addEventListener('click', () => {
        speakText(defeated ? boss.defeatLine : boss.senseiQuip, bossSpeakBtn, app);
      });
    }

    mount.querySelectorAll('[data-pick-boss]').forEach((card) => {
      card.addEventListener('click', () => {
        S.getState().selectedBossId = card.dataset.pickBoss;
        S.saveState();
        app.toast('⚔ Switched active Weekly Boss!');
        app.renderAll();
      });
    });

    mount.querySelectorAll('[data-redeem-rew]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const st = S.getState();
        const rew = (st.rewards || []).find((x) => x.id === btn.dataset.redeemRew);
        if (!rew || (st.yen || 0) < rew.cost) return;
        st.yen -= rew.cost;
        st.redeemedRewards = st.redeemedRewards || [];
        st.redeemedRewards.unshift({ id: S.uid('red'), name: rew.name, cost: rew.cost, date: dateISO });
        S.saveState();
        app.playBeep(784, 0.16);
        app.toast(`✦ Redeemed "${rew.name}" — enjoy it guilt-free, Senshi!`);
        renderBossDomainTab(mount, app);
      });
    });

    mount.querySelector('#add-reward-btn').addEventListener('click', () => {
      app.openModal('Add Custom Self-Care Reward', `
        <form id="rew-form">
          <div class="field"><label>Reward Name</label><input class="input" id="rf-name" placeholder="e.g. New Manga Volume" required /></div>
          <div class="field-row">
            <div class="field"><label>Cost (¥)</label><input type="number" min="50" class="input" id="rf-cost" value="300" required /></div>
            <div class="field"><label>Emoji Icon</label><input class="input" id="rf-icon" value="🎀" /></div>
          </div>
          <div class="field"><label>Note</label><input class="input" id="rf-note" placeholder="Why it feels amazing" /></div>
          <button type="submit" class="btn btn-gold btn-block">Add to Shop</button>
        </form>
      `);
      document.getElementById('rew-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const st = S.getState();
        st.rewards = st.rewards || [];
        st.rewards.push({
          id: S.uid('rew'),
          name: document.getElementById('rf-name').value.trim(),
          cost: Number(document.getElementById('rf-cost').value) || 300,
          icon: document.getElementById('rf-icon').value.trim() || '✦',
          note: document.getElementById('rf-note').value.trim()
        });
        S.saveState();
        app.closeModal();
        app.toast('Reward added to shop!');
        renderBossDomainTab(mount, app);
      });
    });
  }

  /* ==================== SUB-TAB 3: CHARACTER INSPIRATIONS & REMINDERS ==================== */
  function resizeImageFileToDataURL(file, maxDim = 420) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = () => {
        const img = new Image();
        img.onerror = reject;
        img.onload = () => {
          const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
          const w = Math.max(1, Math.round(img.width * scale));
          const h = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', 0.82));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function renderInspoTab(mount, app) {
    const state = S.getState();
    const list = state.inspirations || [];

    mount.innerHTML = `
      <div class="card card-hero">
        <div class="card-header">
          <div>
            <div class="card-eyebrow gold">★ Character Inspirations &amp; Visual Reminders</div>
            <h2 class="card-title">Your Aesthetic &amp; Mindset Board</h2>
            <p class="card-subtitle">Upload characters from your Camera Roll or paste an image URL, attach a personal reminder, and pin your favorite straight to Today HQ.</p>
          </div>
          <button type="button" class="btn btn-sm btn-primary" id="add-inspo-btn">+ Add Character</button>
        </div>

        <div class="list-stack">
          ${list.length ? list.map((item) => `
            <div class="inspo-card ${item.pinned ? 'pinned' : ''}">
              <img src="${S.escapeHtml(item.image || 'assets/inspo-senshi.jpg')}" alt="${S.escapeHtml(item.name)}" class="inspo-thumb" />
              <div style="flex:1;min-width:0;">
                <div class="flex-between" style="flex-wrap:wrap;gap:6px;">
                  <div>
                    <div class="list-item-title">${S.escapeHtml(item.name)} ${item.pinned ? '<span class="chip gold" style="margin-left:5px;">★ Pinned to HQ</span>' : ''}</div>
                    <div class="small muted">${S.escapeHtml(item.archetype || '')}${item.cue ? ` · <span style="color:var(--cyan);">${S.escapeHtml(item.cue)}</span>` : ''}</div>
                  </div>
                  <div class="flex-wrap">
                    <button type="button" class="btn btn-xs ${item.pinned ? 'btn-gold' : 'btn-outline-cyan'}" data-pin-inspo="${item.id}">${item.pinned ? 'Pinned ★' : 'Pin to HQ'}</button>
                    <button type="button" class="btn btn-xs btn-danger" data-del-inspo="${item.id}">✕</button>
                  </div>
                </div>
                <p class="sensei-speech" style="margin-top:7px;">“${S.escapeHtml(item.reminder)}”</p>
              </div>
            </div>
          `).join('') : `<div class="empty-state">Add your favorite anime or character inspirations to stay locked in every day!</div>`}
        </div>
      </div>
    `;

    mount.querySelector('#add-inspo-btn').addEventListener('click', () => openAddInspoModal(app, mount));

    mount.querySelectorAll('[data-pin-inspo]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const st = S.getState();
        const id = btn.dataset.pinInspo;
        st.inspirations = (st.inspirations || []).map((x) => ({
          ...x,
          pinned: x.id === id ? !x.pinned : false
        }));
        S.saveState();
        app.toast('★ Updated Today HQ pinned inspiration!');
        app.renderAll();
      });
    });

    mount.querySelectorAll('[data-del-inspo]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const st = S.getState();
        st.inspirations = (st.inspirations || []).filter((x) => x.id !== btn.dataset.delInspo);
        S.saveState();
        app.toast('Inspiration removed');
        renderInspoTab(mount, app);
      });
    });
  }

  function openAddInspoModal(app, mount) {
    let uploadedDataUrl = '';
    app.openModal('Add Character Inspiration & Reminder', `
      <form id="inspo-form">
        <div class="field-row">
          <div class="field"><label>Character / Muse Name</label><input class="input" id="in-name" placeholder="e.g. Character or Aesthetic Muse" required /></div>
          <div class="field"><label>Vibe / Archetype</label><input class="input" id="in-arch" placeholder="e.g. Effortless Power · Posture" /></div>
        </div>
        <div class="field">
          <label>Personal Reminder / Quote</label>
          <textarea class="textarea" id="in-rem" style="min-height:74px;" placeholder="What does this character remind you to embody today?" required></textarea>
        </div>
        <div class="field-row">
          <div class="field"><label>Reminder Cue / Moment</label><input class="input" id="in-cue" placeholder="e.g. Morning / Pre-Workout" /></div>
          <div class="field"><label>Upload Photo (iPhone / PC)</label><input type="file" accept="image/*" class="input" id="in-file" style="padding:7px;" /></div>
        </div>
        <div class="field">
          <label>Or Paste Image URL (optional)</label>
          <input class="input" id="in-url" placeholder="https://... (leave blank to use uploaded photo or default art)" />
        </div>
        <div id="in-preview-wrap" class="hidden mb-12" style="display:flex;align-items:center;gap:10px;">
          <img id="in-preview-img" class="inspo-thumb" alt="Preview" />
          <span class="small mint">Photo optimized for offline storage ✓</span>
        </div>
        <div class="field">
          <label style="display:flex;align-items:center;gap:8px;cursor:pointer;">
            <input type="checkbox" id="in-pin" checked />
            Pin this character card to Today HQ
          </label>
        </div>
        <button type="submit" class="btn btn-primary btn-block">Save Character Inspiration</button>
      </form>
    `);

    document.getElementById('in-file').addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        uploadedDataUrl = await resizeImageFileToDataURL(file, 420);
        const wrap = document.getElementById('in-preview-wrap');
        document.getElementById('in-preview-img').src = uploadedDataUrl;
        wrap.classList.remove('hidden');
      } catch (_) {
        app.toast('Could not read that image file.');
      }
    });

    document.getElementById('inspo-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const st = S.getState();
      const pin = document.getElementById('in-pin').checked;
      st.inspirations = st.inspirations || [];
      if (pin) st.inspirations.forEach((x) => { x.pinned = false; });

      st.inspirations.unshift({
        id: S.uid('inspo'),
        name: document.getElementById('in-name').value.trim(),
        archetype: document.getElementById('in-arch').value.trim() || 'Character Muse',
        reminder: document.getElementById('in-rem').value.trim(),
        cue: document.getElementById('in-cue').value.trim(),
        image: uploadedDataUrl || document.getElementById('in-url').value.trim() || 'assets/inspo-senshi.jpg',
        pinned: pin
      });
      S.saveState();
      app.closeModal();
      app.toast('★ Character inspiration added!');
      renderInspoTab(mount, app);
    });
  }

  /* ==================== AI & GEMINI NATIVE VOICE CONFIG MODAL ==================== */
  function openAIConfigModal(app) {
    const cfg = S.getState().aiConfig;
    app.openModal('AI Coach & Gemini Native Voice', `
      <form id="aicfg-form">
        <div class="card-eyebrow mb-8">Chat Model</div>
        <div class="field-row">
          <div class="field">
            <label>Provider</label>
            <select class="select" id="ac-prov">
              <option value="gemini" ${cfg.provider === 'gemini' ? 'selected' : ''}>Google Gemini API</option>
              <option value="openai" ${cfg.provider === 'openai' ? 'selected' : ''}>OpenAI API</option>
              <option value="custom" ${cfg.provider === 'custom' ? 'selected' : ''}>Local Ollama / Compatible</option>
            </select>
          </div>
          <div class="field"><label>Chat Model Name</label><input class="input" id="ac-model" value="${S.escapeHtml(cfg.model)}" placeholder="gemini-3.8-flash" /></div>
        </div>
        <div class="field"><label>API Key (saved locally in browser only)</label><input type="password" class="input" id="ac-key" value="${S.escapeHtml(cfg.apiKey)}" placeholder="AIza..." /></div>
        <div class="field">
          <label>Private Coach Persona / Instructions (local-only, overrides default)</label>
          <textarea class="textarea" id="ac-persona" style="min-height:76px;" placeholder="Optional: describe exact tone, catchphrases, or few-shot examples. Saved only on this device.">${S.escapeHtml(cfg.customPersona || '')}</textarea>
        </div>

        <div class="divider"></div>
        <div class="card-eyebrow gold mb-8">🔊 Gemini Native Audio / TTS (Uses Your Same Gemini Key)</div>
        <div class="field">
          <label>Custom Saved Voice ID (<code>voice_...</code> or <code>voicekey_...</code> — local-only)</label>
          <div class="flex-between" style="gap:8px;">
            <input class="input mono" id="ac-tts-custom" value="${S.escapeHtml(cfg.ttsCustomVoiceId || '')}" placeholder="Paste voice_... or leave blank for prebuilt voice" />
            <button type="button" class="btn btn-sm btn-outline-cyan" id="ac-fetch-voices-btn" style="flex-shrink:0;">Fetch Saved</button>
          </div>
          <div id="ac-saved-voices-list" class="flex-wrap mt-8 hidden"></div>
        </div>
        <div class="field-row">
          <div class="field">
            <label>Prebuilt Voice (used when Custom ID is blank)</label>
            <select class="select" id="ac-tts-voice">
              ${GEMINI_VOICES.map((v) => `<option value="${v.id}" ${(cfg.ttsVoice || 'Algieba') === v.id ? 'selected' : ''}>${v.label}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label>TTS Model ID</label>
            <input class="input" id="ac-tts-model" value="${S.escapeHtml(cfg.ttsModel || 'gemini-3.8-flash-tts')}" placeholder="gemini-3.8-flash-tts" />
          </div>
        </div>
        <div class="flex-wrap mb-8">
          <button type="button" class="btn btn-xs btn-outline-cyan" data-tts-preset="gemini-3.8-flash-tts">3.8-flash-tts</button>
          <button type="button" class="btn btn-xs btn-outline-violet" data-tts-preset="gemini-3.1-flash-tts-preview">3.1-flash-tts-preview</button>
          <button type="button" class="btn btn-xs btn-ghost" data-tts-preset="gemini-2.5-flash-preview-tts">2.5-flash-preview-tts</button>
          <button type="button" class="btn btn-xs btn-outline-gold" id="ac-test-voice-btn">🔊 Test Voice</button>
        </div>
        <div class="field">
          <label>Private Voice Delivery Style (optional, local-only)</label>
          <input class="input" id="ac-tts-style" value="${S.escapeHtml(cfg.ttsStyle || '')}" placeholder="e.g. smooth, calm, playfully confident" />
        </div>

        <div class="divider"></div>
        <div class="field"><label>Custom Endpoint (only if Provider = Local/Compatible)</label><input class="input" id="ac-url" value="${S.escapeHtml(cfg.customEndpoint)}" /></div>
        <div class="field">
          <label style="display:flex;align-items:center;gap:8px;cursor:pointer;">
            <input type="checkbox" id="ac-ctx" ${cfg.shareContext ? 'checked' : ''} />
            Share today's macro, boss, workout &amp; sleep summary with AI prompts
          </label>
        </div>
        <button type="submit" class="btn btn-primary btn-block">Save AI &amp; Voice Settings</button>
      </form>
    `);
    document.getElementById('ac-prov').addEventListener('change', (e) => {
      const m = document.getElementById('ac-model');
      if (e.target.value === 'gemini') m.value = 'gemini-3.8-flash';
      else if (e.target.value === 'openai') m.value = 'gpt-4o-mini';
      else m.value = 'llama3.2';
    });
    document.querySelectorAll('[data-tts-preset]').forEach((b) => {
      b.addEventListener('click', () => { document.getElementById('ac-tts-model').value = b.dataset.ttsPreset; });
    });
    document.getElementById('ac-fetch-voices-btn').addEventListener('click', async (e) => {
      const key = document.getElementById('ac-key').value.trim();
      const listEl = document.getElementById('ac-saved-voices-list');
      if (!key) { app.toast('Enter your Gemini API key above first.'); return; }
      const btn = e.currentTarget;
      btn.disabled = true;
      btn.textContent = '...';
      try {
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/voices?key=${encodeURIComponent(key)}`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        const custom = (data.voices || []).filter((v) => v.type === 'prompted' || v.type === 'replicated' || String(v.id || '').startsWith('voice_'));
        listEl.classList.remove('hidden');
        if (!custom.length) {
          listEl.innerHTML = `<span class="small muted">No stored custom voices found on this API key yet (save with store=true in AI Studio).</span>`;
        } else {
          listEl.innerHTML = custom.map((v) => `
            <button type="button" class="btn btn-xs btn-outline-gold" data-use-saved-voice="${S.escapeHtml(v.id)}">${S.escapeHtml(v.display_name || v.displayName || v.id)}</button>
          `).join('');
          listEl.querySelectorAll('[data-use-saved-voice]').forEach((vb) => {
            vb.addEventListener('click', () => {
              document.getElementById('ac-tts-custom').value = vb.dataset.useSavedVoice;
              document.getElementById('ac-tts-model').value = 'gemini-3.8-flash-tts';
              app.toast(`Selected saved voice: ${vb.textContent}`);
            });
          });
        }
      } catch (err) {
        app.toast(`⚠ Could not fetch saved voices: ${err.message}`);
      } finally {
        btn.disabled = false;
        btn.textContent = 'Fetch Saved';
      }
    });
    document.getElementById('ac-test-voice-btn').addEventListener('click', (e) => {
      speakText(
        'Relax—you are already the strongest in this room. Hit your protein and stay hydrated.',
        e.currentTarget,
        app,
        {
          apiKey: document.getElementById('ac-key').value.trim(),
          ttsModel: document.getElementById('ac-tts-model').value.trim(),
          ttsVoice: document.getElementById('ac-tts-voice').value,
          ttsCustomVoiceId: document.getElementById('ac-tts-custom').value.trim(),
          ttsStyle: document.getElementById('ac-tts-style').value.trim()
        }
      );
    });
    document.getElementById('aicfg-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const st = S.getState();
      st.aiConfig = {
        ...st.aiConfig,
        provider: document.getElementById('ac-prov').value,
        model: document.getElementById('ac-model').value.trim(),
        apiKey: document.getElementById('ac-key').value.trim(),
        customPersona: document.getElementById('ac-persona').value.trim(),
        ttsVoice: document.getElementById('ac-tts-voice').value,
        ttsCustomVoiceId: document.getElementById('ac-tts-custom').value.trim(),
        ttsModel: document.getElementById('ac-tts-model').value.trim() || 'gemini-3.8-flash-tts',
        ttsStyle: document.getElementById('ac-tts-style').value.trim(),
        customEndpoint: document.getElementById('ac-url').value.trim(),
        shareContext: document.getElementById('ac-ctx').checked
      };
      S.saveState();
      app.closeModal();
      app.toast('✦ AI & Gemini Voice settings saved!');
      app.renderAll();
    });
  }

  /* ==================== SUB-TAB 3: SAVED ONE-LINERS & VOICE CACHE ==================== */
  function openSaveOneLinerModal(prefillText = '', app, defaultEvent = 'hype') {
    const cleanPrefill = String(prefillText || '').replace(/^["“]+|["”]+$/g, '').trim();
    const events = CAT.ONE_LINER_EVENTS || [];
    app.openModal('Save One-Liner to Voice Vault', `
      <form id="ol-save-form">
        <div class="field">
          <label>Milestone / Trigger Event</label>
          <select class="select" id="ol-ev">
            ${events.map((ev) => `<option value="${ev.id}" ${ev.id === defaultEvent ? 'selected' : ''}>${ev.icon} ${ev.label}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label>One-Liner Text (supports inline <code>[audio tags]</code> like <code>[low, breathy]</code>)</label>
          <textarea class="textarea" id="ol-txt" style="min-height:80px;" placeholder="[warm, smiling] Clean session locked in." required>${S.escapeHtml(cleanPrefill)}</textarea>
        </div>
        <div class="field">
          <label style="display:flex;align-items:center;gap:8px;cursor:pointer;">
            <input type="checkbox" id="ol-cache-now" ${S.getState().aiConfig.apiKey ? 'checked' : ''} />
            Generate &amp; cache Gemini voice audio now (replays forever at 0 tokens)
          </label>
        </div>
        <button type="submit" class="btn btn-primary btn-block" id="ol-submit-btn">Save One-Liner</button>
      </form>
    `);

    document.getElementById('ol-save-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const text = document.getElementById('ol-txt').value.trim();
      if (!text) return;
      const ev = document.getElementById('ol-ev').value;
      const cacheNow = document.getElementById('ol-cache-now').checked;
      const item = { id: S.uid('ol'), event: ev, text };
      const st = S.getState();
      st.oneLiners = st.oneLiners || [];
      st.oneLiners.unshift(item);
      S.saveState();

      if (cacheNow && st.aiConfig.apiKey) {
        const subBtn = document.getElementById('ol-submit-btn');
        subBtn.disabled = true;
        subBtn.textContent = '⏳ Caching Gemini Voice...';
        try {
          const { blob, voiceLabel } = await generateTTSBlob(item.text);
          if (VAULT) await VAULT.saveBlob(item.id, blob, { voice: voiceLabel });
          app.toast('✦ Saved one-liner + cached offline voice!');
        } catch (err) {
          app.toast(`Saved text (voice cache skipped: ${err.message.slice(0, 60)})`);
        }
      } else {
        app.toast('★ Saved one-liner to Vault!');
      }
      app.closeModal();
      app.renderAll();
    });
  }

  async function renderOneLinersTab(mount, app) {
    const state = S.getState();
    const lines = state.oneLiners || [];
    const events = CAT.ONE_LINER_EVENTS || [];
    const metaMap = VAULT ? await VAULT.listCachedMeta() : {};
    const cachedCount = lines.filter((l) => Boolean(metaMap[l.id])).length;
    const totalBytes = lines.reduce((acc, l) => acc + ((metaMap[l.id] && metaMap[l.id].size) || 0), 0);
    const sizeLabel = totalBytes >= 1048576 ? `${(totalBytes / 1048576).toFixed(2)} MB` : `${Math.round(totalBytes / 1024)} KB`;

    const filtered = oneLinerFilter === 'all' ? lines : lines.filter((l) => l.event === oneLinerFilter);
    const hasKey = Boolean(state.aiConfig && state.aiConfig.apiKey);

    mount.innerHTML = `
      <div class="card card-hero">
        <div class="card-header">
          <div>
            <div class="card-eyebrow gold">🎙 Milestone One-Liners &amp; Offline Voice Cache</div>
            <h2 class="card-title">${cachedCount} / ${lines.length} Voicelines Cached (${sizeLabel})</h2>
            <p class="card-subtitle">Cached audio plays automatically when you finish workouts, hit protein/water, defeat bosses, or complete a full day — using <strong>0 API tokens</strong> on every replay.</p>
          </div>
        </div>

        <div class="flex-wrap mb-12">
          <button type="button" class="btn btn-sm btn-primary" id="ol-add-btn">+ Add One-Liner</button>
          <button type="button" class="btn btn-sm btn-outline-violet" id="ol-ai-gen-btn" ${hasKey ? '' : 'title="Add Gemini API key in ⚙ AI & Voice"'}>✦ AI Write 3 Lines</button>
          <button type="button" class="btn btn-sm btn-outline-gold" id="ol-precache-btn" ${preCaching ? 'disabled' : ''}>${preCaching ? '⏳ Caching...' : '⚡ Pre-Cache All Audio'}</button>
          ${cachedCount > 0 ? `<button type="button" class="btn btn-sm btn-danger" id="ol-clear-cache-btn">Clear Audio Cache</button>` : ''}
        </div>

        <label class="small muted" style="display:flex;align-items:center;gap:8px;cursor:pointer;">
          <input type="checkbox" id="ol-autoplay-chk" ${state.oneLinerAutoPlay !== false ? 'checked' : ''} />
          Auto-play cached voice audio when milestones trigger (never spends tokens on uncached lines)
        </label>
      </div>

      <div class="card">
        <div class="flex-wrap mb-12">
          <button type="button" class="tag-toggle ${oneLinerFilter === 'all' ? 'active' : ''}" data-ol-filter="all">All (${lines.length})</button>
          ${events.map((ev) => {
            const cnt = lines.filter((l) => l.event === ev.id).length;
            return `<button type="button" class="tag-toggle ${oneLinerFilter === ev.id ? 'active' : ''}" data-ol-filter="${ev.id}">${ev.icon} ${ev.label} (${cnt})</button>`;
          }).join('')}
        </div>

        ${filtered.length ? `
          <div class="list-stack">
            ${filtered.map((item) => {
              const ev = events.find((e) => e.id === item.event) || { icon: '✦', label: item.event, color: 'cyan' };
              const cached = metaMap[item.id];
              const tags = extractAudioTags(item.text);
              const spokenDisplay = stripAudioTags(item.text);
              return `
                <div class="list-item" style="flex-direction:column;align-items:stretch;gap:8px;">
                  <div class="flex-between" style="flex-wrap:wrap;gap:6px;">
                    <div class="flex-wrap">
                      <span class="chip ${ev.color}">${ev.icon} ${S.escapeHtml(ev.label)}</span>
                      <span class="chip ${cached ? 'mint' : ''}">${cached ? `Cached ✓ (${Math.round(cached.size / 1024)} KB)` : 'Not Cached'}</span>
                      ${tags.map((tg) => `<span class="chip violet mono" style="font-size:10.5px;">[${S.escapeHtml(tg)}]</span>`).join('')}
                    </div>
                    <div class="flex-wrap">
                      <button type="button" class="btn btn-xs btn-outline-gold" data-ol-play="${item.id}" title="${cached ? 'Play cached audio (0 tokens)' : 'Generate & cache audio'}">🔊 Play</button>
                      ${cached ? `<button type="button" class="btn btn-xs btn-ghost" data-ol-regen="${item.id}" title="Re-record with current voice">↻ Regen</button>` : ''}
                      <button type="button" class="btn btn-xs btn-outline-cyan" data-ol-test="${item.id}" title="Preview milestone celebration">🎉 Test</button>
                      <button type="button" class="btn btn-xs btn-danger" data-ol-del="${item.id}">✕</button>
                    </div>
                  </div>
                  <p class="sensei-speech" style="margin:0;">“${S.escapeHtml(spokenDisplay)}”</p>
                </div>
              `;
            }).join('')}
          </div>
        ` : `<div class="empty-state">No one-liners for this milestone yet — tap "+ Add One-Liner" or "✦ AI Write 3 Lines"!</div>`}
      </div>
    `;

    mount.querySelector('#ol-add-btn').addEventListener('click', () => {
      openSaveOneLinerModal('', app, oneLinerFilter === 'all' ? 'workout_complete' : oneLinerFilter);
    });

    mount.querySelector('#ol-autoplay-chk').addEventListener('change', (e) => {
      S.getState().oneLinerAutoPlay = e.target.checked;
      S.saveState();
      app.toast(e.target.checked ? '🔊 Milestone auto-play enabled (cached audio only)' : 'Milestone auto-play paused');
    });

    mount.querySelectorAll('[data-ol-filter]').forEach((b) => {
      b.addEventListener('click', () => {
        oneLinerFilter = b.dataset.olFilter;
        renderOneLinersTab(mount, app);
      });
    });

    mount.querySelector('#ol-ai-gen-btn').addEventListener('click', async (e) => {
      if (!hasKey) { app.toast('Add your Gemini API key in ⚙ AI & Voice first.'); return; }
      const targetEv = oneLinerFilter === 'all' ? 'workout_complete' : oneLinerFilter;
      const evMeta = events.find((x) => x.id === targetEv) || { label: targetEv };
      const btn = e.currentTarget;
      btn.disabled = true;
      btn.textContent = '✦ Writing...';
      try {
        const prompt = `Write 3 distinct, punchy spoken celebration one-liners (each 1 short sentence, max 20 words, no quotes, no numbering, one per line) for the fitness milestone: "${evMeta.label}". Plain text only.`;
        const reply = await callAIProvider(prompt, app.getSelectedDate(), { stateless: true });
        const newLines = reply.split('\n')
          .map((l) => l.replace(/^\s*(?:\d+[\.\)]\s*|[-*•]\s*)/, '').replace(/^["“]+|["”]+$/g, '').trim())
          .filter((l) => l.length >= 8)
          .slice(0, 3);
        if (!newLines.length) throw new Error('No lines parsed');
        const st = S.getState();
        st.oneLiners = st.oneLiners || [];
        newLines.reverse().forEach((txt) => st.oneLiners.unshift({ id: S.uid('ol'), event: targetEv, text: txt }));
        S.saveState();
        app.toast(`✦ Added ${newLines.length} new "${evMeta.label}" one-liners!`);
        renderOneLinersTab(mount, app);
      } catch (err) {
        app.toast(`⚠ ${err.message}`);
        btn.disabled = false;
        btn.textContent = '✦ AI Write 3 Lines';
      }
    });

    mount.querySelector('#ol-precache-btn').addEventListener('click', async (e) => {
      if (!hasKey) { app.toast('Add your Gemini API key in ⚙ AI & Voice first.'); return; }
      const uncached = filtered.filter((l) => !metaMap[l.id]);
      if (!uncached.length) { app.toast('All visible one-liners are already cached offline ✓'); return; }
      preCaching = true;
      const btn = e.currentTarget;
      btn.disabled = true;
      let done = 0;
      let failed = 0;
      for (const item of uncached) {
        btn.textContent = `⏳ Caching ${done + 1}/${uncached.length}...`;
        try {
          const { blob, voiceLabel } = await generateTTSBlob(item.text);
          if (VAULT) await VAULT.saveBlob(item.id, blob, { voice: voiceLabel });
          done++;
        } catch (_) {
          failed++;
        }
      }
      preCaching = false;
      app.toast(failed ? `Cached ${done} voicelines (${failed} skipped — check rate limit/model).` : `⚡ Cached ${done} voicelines offline! Zero tokens on future replays.`);
      renderOneLinersTab(mount, app);
    });

    const clearCacheBtn = mount.querySelector('#ol-clear-cache-btn');
    if (clearCacheBtn) {
      clearCacheBtn.addEventListener('click', async () => {
        if (!confirm('Clear cached audio files? Your saved one-liner text stays intact.')) return;
        if (VAULT) await VAULT.clearAll();
        app.toast('Cleared cached voice audio');
        renderOneLinersTab(mount, app);
      });
    }

    mount.querySelectorAll('[data-ol-play]').forEach((b) => {
      b.addEventListener('click', () => {
        const item = lines.find((x) => x.id === b.dataset.olPlay);
        if (item) {
          playOneLiner(item, b, app, {
            allowGenerate: true,
            onCached: () => renderOneLinersTab(mount, app)
          });
        }
      });
    });

    mount.querySelectorAll('[data-ol-regen]').forEach((b) => {
      b.addEventListener('click', () => {
        const item = lines.find((x) => x.id === b.dataset.olRegen);
        if (item) {
          playOneLiner(item, b, app, {
            allowGenerate: true,
            forceRegen: true,
            onCached: () => renderOneLinersTab(mount, app)
          });
        }
      });
    });

    mount.querySelectorAll('[data-ol-test]').forEach((b) => {
      b.addEventListener('click', () => {
        const item = lines.find((x) => x.id === b.dataset.olTest);
        if (item) {
          // Force trigger this exact one-liner's celebration banner
          const st = S.getState();
          const saved = st.oneLiners;
          st.oneLiners = [item];
          app.triggerMilestone(item.event, app.getSelectedDate(), { force: true });
          st.oneLiners = saved;
        }
      });
    });

    mount.querySelectorAll('[data-ol-del]').forEach((b) => {
      b.addEventListener('click', async () => {
        const id = b.dataset.olDel;
        const st = S.getState();
        st.oneLiners = (st.oneLiners || []).filter((x) => x.id !== id);
        S.saveState();
        if (VAULT) await VAULT.deleteBlob(id);
        app.toast('One-liner deleted');
        renderOneLinersTab(mount, app);
      });
    });
  }

  global.SparkyModules = global.SparkyModules || {};
  global.SparkyModules.coach = {
    render,
    setSubTab,
    openAIConfigModal,
    openSaveOneLinerModal,
    getContextualSenseiLine,
    generateFreshLine,
    claimBossReward,
    speakText,
    playOneLiner,
    stopSpeaking
  };
})(window);
