'use strict';

// Coffee Brew — offline pour-over ratio calculator & voice-guided step timer.
// Persistence uses direct getItem/setItem/removeItem calls so offline history archiving stays isolated.
const STORAGE_KEY = 'coffee-brew-state-v1';
const LANG_KEY = 'language';
const RING_CIRCUMFERENCE = 2 * Math.PI * 106;
const SCHEMA_VERSION = 1;

const $ = id => document.getElementById(id);

const defaultState = {
  schemaVersion: SCHEMA_VERSION,
  method: 'v60',
  recipeId: 'v60-classic',
  dose: 15,
  ratio: 16,
  tempC: 93,
  tempUnit: 'C',
  voiceOn: true,
  chimeOn: true,
  logs: []
};

let storageWarningShown = false;

function safeGet(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key, val) {
  try {
    localStorage.setItem(key, val);
    return true;
  } catch {
    if (!storageWarningShown) {
      storageWarningShown = true;
      showToast(tr('storageError'), 3500);
    }
    return false;
  }
}

function safeRemove(key) {
  try {
    localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}

function clampNum(v, min, max, fallback) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function sanitizeLogEntry(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const id = typeof raw.id === 'string' && raw.id.length <= 64 ? raw.id : 'log-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7);
  const recipe = getRecipeById(raw.recipeId);
  const method = BREW_METHODS.some(m => m.id === raw.method) ? raw.method : recipe.method;
  const dose = clampNum(raw.dose, 5, 120, recipe.dose);
  const ratio = clampNum(raw.ratio, 10, 20, recipe.ratio);
  const water = clampNum(raw.water, 50, 2000, Math.round(dose * ratio));
  const tempC = clampNum(raw.tempC, 60, 100, recipe.tempC);
  const durationSec = clampNum(raw.durationSec, 1, 3600, 165);
  const rating = Math.round(clampNum(raw.rating, 1, 5, 4));
  const bean = typeof raw.bean === 'string' ? raw.bean.trim().slice(0, 80) : '';
  const notes = typeof raw.notes === 'string' ? raw.notes.trim().slice(0, 300) : '';
  const createdAt = typeof raw.createdAt === 'string' && !Number.isNaN(Date.parse(raw.createdAt))
    ? raw.createdAt
    : new Date().toISOString();
  return { id, method, recipeId: recipe.id, dose, ratio, water, tempC, durationSec, rating, bean, notes, createdAt };
}

function loadState() {
  const raw = safeGet(STORAGE_KEY);
  if (!raw) return { ...defaultState, logs: [] };
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return { ...defaultState, logs: [] };
    const recipe = getRecipeById(parsed.recipeId);
    const method = BREW_METHODS.some(m => m.id === parsed.method) ? parsed.method : recipe.method;
    const logs = Array.isArray(parsed.logs)
      ? parsed.logs.map(sanitizeLogEntry).filter(Boolean).slice(0, 200)
      : [];
    return {
      schemaVersion: SCHEMA_VERSION,
      method,
      recipeId: recipe.id,
      dose: clampNum(parsed.dose, 5, 120, recipe.dose),
      ratio: clampNum(parsed.ratio, 10, 20, recipe.ratio),
      tempC: Math.round(clampNum(parsed.tempC, 60, 100, recipe.tempC)),
      tempUnit: parsed.tempUnit === 'F' ? 'F' : 'C',
      voiceOn: parsed.voiceOn !== false,
      chimeOn: parsed.chimeOn !== false,
      logs
    };
  } catch {
    return { ...defaultState, logs: [] };
  }
}

let state = loadState();
let transientOverride = false; // Hash links apply for current session without clobbering saved prefs.

function saveState() {
  if (transientOverride) return;
  safeSet(STORAGE_KEY, JSON.stringify({
    schemaVersion: SCHEMA_VERSION,
    method: state.method,
    recipeId: state.recipeId,
    dose: state.dose,
    ratio: state.ratio,
    tempC: state.tempC,
    tempUnit: state.tempUnit,
    voiceOn: state.voiceOn,
    chimeOn: state.chimeOn,
    logs: state.logs
  }));
}

// Language resolution (per languages.md: ?lang= > saved > primary navigator lang > en)
const queryLang = matchLanguage(new URLSearchParams(location.search).get('lang'));
const savedLang = matchLanguage(safeGet(LANG_KEY));

function currentLang() {
  return document.documentElement.lang || 'en';
}

function uiLang() {
  return currentLang() === 'zh-TW' ? 'zh-TW' : 'en';
}

function tr(key, vars) {
  const dict = BREW_TEXT[uiLang()] || BREW_TEXT.en;
  let text = dict[key] ?? BREW_TEXT.en[key] ?? key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      text = text.replaceAll('{' + k + '}', String(v));
    }
  }
  return text;
}

function locObj(obj) {
  if (!obj) return '';
  return obj[uiLang()] || obj.en || '';
}

function kitMsg(key) {
  const lang = currentLang();
  return (messages[lang] && messages[lang][key]) || messages.en[key] || '';
}

// Safe DOM helper for guide copy with <strong> tags only (never uses HTML injection).
function fillStrongText(el, str) {
  el.replaceChildren();
  const parts = String(str).split(/(<strong>.*?<\/strong>)/g);
  for (const part of parts) {
    if (part.startsWith('<strong>') && part.endsWith('</strong>')) {
      const strong = document.createElement('strong');
      strong.textContent = part.slice(8, -9);
      el.append(strong);
    } else if (part) {
      el.append(document.createTextNode(part));
    }
  }
}

// Toast (Top Layer popover="manual" with Undo support)
let toastTimer = null;
let undoHandler = null;

function showToast(message, durationMs = 1900, onUndo = null) {
  const toast = $('toast');
  const textEl = $('toastText');
  const undoBtn = $('toastUndoBtn');
  textEl.textContent = message;
  undoHandler = onUndo;
  undoBtn.hidden = !onUndo;
  if (toastTimer) clearTimeout(toastTimer);
  try {
    if (typeof toast.showPopover === 'function') {
      if (!toast.matches(':popover-open')) toast.showPopover();
    } else {
      toast.classList.add('show');
    }
  } catch {
    toast.classList.add('show');
  }
  toastTimer = setTimeout(hideToast, durationMs);
}

function hideToast() {
  const toast = $('toast');
  if (toastTimer) {
    clearTimeout(toastTimer);
    toastTimer = null;
  }
  undoHandler = null;
  $('toastUndoBtn').hidden = true;
  try {
    if (typeof toast.hidePopover === 'function' && toast.matches(':popover-open')) {
      toast.hidePopover();
    }
  } catch { /* ignore */ }
  toast.classList.remove('show');
}

// Audio & Voice synthesis (zero external assets)
let audioCtx = null;
function ensureAudioCtx() {
  if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq, startOffset, duration, gainPeak) {
  const ctx = ensureAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

function playChime(kind) {
  if (!state.chimeOn) return;
  try {
    if (kind === 'done') {
      playTone(659.25, 0, 0.35, 0.12);
      playTone(880, 0.18, 0.55, 0.13);
    } else if (kind === 'tick') {
      playTone(523.25, 0, 0.14, 0.06);
    } else {
      playTone(783.99, 0, 0.34, 0.11);
    }
  } catch {
    /* ignore blocked audio */
  }
}

function speakCue(text) {
  if (!state.voiceOn) return false;
  if (typeof speechSynthesis === 'undefined' || typeof SpeechSynthesisUtterance === 'undefined') {
    return false;
  }
  try {
    speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = uiLang() === 'zh-TW' ? 'zh-TW' : 'en-US';
    utter.rate = uiLang() === 'zh-TW' ? 1.02 : 0.98;
    speechSynthesis.speak(utter);
    return true;
  } catch {
    return false;
  }
}

function announceStep(step) {
  if (!step) return;
  playChime('step');
  const title = locObj(step.title);
  const text = step.delta > 0
    ? tr('speakPour', { title, delta: step.delta, target: step.targetWater })
    : tr('speakStart', { title });
  speakCue(text);
}

// Wake Lock
let wakeLock = null;
async function requestWakeLock() {
  if (!('wakeLock' in navigator) || wakeLock) return;
  try {
    wakeLock = await navigator.wakeLock.request('screen');
    $('wakeBadge').hidden = false;
    wakeLock.addEventListener('release', () => {
      wakeLock = null;
      $('wakeBadge').hidden = true;
    });
  } catch {
    $('wakeBadge').hidden = true;
  }
}

function releaseWakeLock() {
  if (wakeLock) {
    wakeLock.release().catch(() => {});
    wakeLock = null;
  }
  $('wakeBadge').hidden = true;
}

// Timer Engine (drift-corrected monotonic clock)
let timerStatus = 'idle'; // 'idle' | 'running' | 'paused' | 'done'
let elapsedMs = 0;
let startTimestamp = 0;
let rafId = null;
let intervalId = null;
let lastStepIndex = -1;
let warnedSoonStep = -1;
let resetArmedUntil = 0;
let resetArmTimer = null;
let draftRating = 4;

window.__coffeeBrewActive = () => timerStatus === 'running' || timerStatus === 'paused';

function activeRecipe() {
  return getRecipeById(state.recipeId);
}

function activeTotalWater() {
  return Math.max(50, Math.min(2000, Math.round(state.dose * state.ratio)));
}

function activeSchedule() {
  return computeBrewSchedule(activeRecipe(), activeTotalWater());
}

function currentElapsedSec() {
  if (timerStatus === 'running') {
    return Math.max(0, (elapsedMs + (performance.now() - startTimestamp)) / 1000);
  }
  return Math.max(0, elapsedMs / 1000);
}

function findStepAt(sec, schedule) {
  for (let i = 0; i < schedule.steps.length; i++) {
    if (sec < schedule.steps[i].endSec) return schedule.steps[i];
  }
  return schedule.steps[schedule.steps.length - 1];
}

function tempText(tempC) {
  if (state.tempUnit === 'F') return cToF(tempC) + '°F';
  return Math.round(tempC) + '°C';
}

function updateDocumentTitle(sec) {
  const name = tr('appName');
  if (timerStatus === 'running' || timerStatus === 'paused') {
    document.title = formatClock(sec) + ' · ' + name;
  } else {
    document.title = name;
  }
}

function renderSchedule() {
  const schedule = activeSchedule();
  const list = $('scheduleList');
  const sec = currentElapsedSec();
  const currentStep = timerStatus === 'done' ? null : findStepAt(sec, schedule);
  list.replaceChildren();
  for (const step of schedule.steps) {
    const li = document.createElement('li');
    li.className = 'step-row';
    if (timerStatus === 'done' || (timerStatus !== 'idle' && sec >= step.endSec)) {
      li.classList.add('is-completed');
    } else if (timerStatus !== 'idle' && currentStep && currentStep.index === step.index) {
      li.classList.add('is-current');
    }

    const time = document.createElement('div');
    time.className = 'step-time';
    time.dir = 'ltr';
    time.textContent = formatClock(step.startSec) + '–' + formatClock(step.endSec);

    const body = document.createElement('div');
    body.className = 'step-body';
    const title = document.createElement('div');
    title.className = 'step-title';
    title.textContent = locObj(step.title);
    const desc = document.createElement('div');
    desc.className = 'step-desc';
    desc.textContent = locObj(step.cue);
    body.append(title, desc);

    const weight = document.createElement('div');
    weight.className = 'step-weight';
    weight.dir = 'ltr';
    const wMain = document.createElement('strong');
    wMain.textContent = step.delta > 0 ? '+' + step.delta + ' g' : '—';
    const wSub = document.createElement('span');
    wSub.textContent = step.delta > 0 ? tr('stepTotal') + ' ' + step.targetWater + ' g' : step.duration + ' ' + tr('unitSec');
    weight.append(wMain, wSub);

    li.append(time, body, weight);
    list.append(li);
  }
}

function renderTimerVisuals() {
  const schedule = activeSchedule();
  const sec = Math.min(currentElapsedSec(), schedule.totalDuration);
  const progress = schedule.totalDuration > 0 ? Math.min(1, sec / schedule.totalDuration) : 0;
  const ring = $('ringProgress');
  ring.style.strokeDasharray = String(RING_CIRCUMFERENCE);
  ring.style.strokeDashoffset = String(RING_CIRCUMFERENCE * (1 - progress));

  const panel = document.querySelector('.timer-panel');
  panel.classList.toggle('is-done', timerStatus === 'done');

  $('totalClock').textContent = formatClock(schedule.totalDuration);
  $('totalTimeSpec').textContent = formatClock(schedule.totalDuration);
  $('clockDisplay').textContent = formatClock(sec);

  const stageBadge = $('stageBadge');
  const stageCue = $('stageCue');
  const nextCue = $('nextCue');
  const targetWaterVal = $('targetWaterVal');
  const startLabel = $('startPauseLabel');
  const playIcon = $('playIcon');
  const pauseIcon = $('pauseIcon');

  if (timerStatus === 'idle') {
    stageBadge.textContent = tr('readyTitle');
    stageCue.textContent = tr('readyCue');
    nextCue.hidden = true;
    $('stepClock').textContent = '00:00';
    targetWaterVal.textContent = schedule.totalWater + ' g';
    startLabel.textContent = tr('startBtn');
    playIcon.hidden = false;
    pauseIcon.hidden = true;
  } else if (timerStatus === 'done') {
    stageBadge.textContent = tr('doneTitle');
    stageCue.textContent = tr('doneCue');
    nextCue.hidden = true;
    $('stepClock').textContent = formatClock(schedule.totalDuration);
    targetWaterVal.textContent = schedule.totalWater + ' g';
    startLabel.textContent = tr('startBtn');
    playIcon.hidden = false;
    pauseIcon.hidden = true;
  } else {
    const step = findStepAt(sec, schedule);
    const stepElapsed = Math.max(0, sec - step.startSec);
    const stepRemaining = Math.max(0, step.endSec - sec);
    stageBadge.textContent = (step.index + 1) + '/' + schedule.steps.length + ' · ' + locObj(step.title);
    stageCue.textContent = locObj(step.cue);
    $('stepClock').textContent = formatClock(stepElapsed) + ' (-' + formatClock(Math.ceil(stepRemaining)) + ')';
    targetWaterVal.textContent = step.delta > 0
      ? '+' + step.delta + ' → ' + step.targetWater + ' g'
      : step.targetWater + ' g';

    const nextStep = schedule.steps[step.index + 1];
    if (nextStep) {
      nextCue.hidden = false;
      const nextTarget = nextStep.delta > 0 ? ' · ' + nextStep.targetWater + ' g' : '';
      nextCue.textContent = tr('nextLabel') + ': ' + locObj(nextStep.title) + ' @ ' + formatClock(nextStep.startSec) + nextTarget;
    } else {
      nextCue.hidden = true;
    }

    if (timerStatus === 'running') {
      startLabel.textContent = tr('pauseBtn');
      playIcon.hidden = true;
      pauseIcon.hidden = false;
    } else {
      startLabel.textContent = tr('resumeBtn');
      playIcon.hidden = false;
      pauseIcon.hidden = true;
    }
  }

  $('prevStepBtn').disabled = timerStatus === 'idle';
  $('nextStepBtn').disabled = timerStatus === 'idle' || timerStatus === 'done';
  updateDocumentTitle(sec);
}

function tick() {
  if (timerStatus !== 'running') return;
  const schedule = activeSchedule();
  const sec = currentElapsedSec();
  if (sec >= schedule.totalDuration) {
    elapsedMs = schedule.totalDuration * 1000;
    timerStatus = 'done';
    stopLoops();
    releaseWakeLock();
    playChime('done');
    speakCue(tr('speakDone'));
    renderTimerVisuals();
    renderSchedule();
    openLogForm();
    return;
  }

  const step = findStepAt(sec, schedule);
  if (step.index !== lastStepIndex) {
    lastStepIndex = step.index;
    warnedSoonStep = -1;
    announceStep(step);
    renderSchedule();
  } else {
    const remaining = step.endSec - sec;
    if (remaining <= 3.05 && remaining > 2.0 && warnedSoonStep !== step.index && step.index < schedule.steps.length - 1) {
      warnedSoonStep = step.index;
      playChime('tick');
    }
  }

  renderTimerVisuals();
  rafId = requestAnimationFrame(tick);
}

function startLoops() {
  stopLoops();
  rafId = requestAnimationFrame(tick);
  intervalId = setInterval(() => {
    if (timerStatus === 'running' && document.hidden) tick();
  }, 500);
}

function stopLoops() {
  if (rafId !== null) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
  if (intervalId !== null) {
    clearInterval(intervalId);
    intervalId = null;
  }
}

function toggleStartPause() {
  ensureAudioCtx();
  const schedule = activeSchedule();
  if (timerStatus === 'running') {
    elapsedMs += performance.now() - startTimestamp;
    timerStatus = 'paused';
    stopLoops();
    releaseWakeLock();
    renderTimerVisuals();
    return;
  }
  if (timerStatus === 'done' || timerStatus === 'idle') {
    elapsedMs = 0;
    lastStepIndex = -1;
    warnedSoonStep = -1;
  }
  timerStatus = 'running';
  startTimestamp = performance.now();
  requestWakeLock();
  if (lastStepIndex === -1) {
    const first = schedule.steps[0];
    lastStepIndex = 0;
    announceStep(first);
  }
  renderSchedule();
  renderTimerVisuals();
  startLoops();
}

function jumpStep(delta) {
  const schedule = activeSchedule();
  if (timerStatus === 'idle') return;
  const sec = currentElapsedSec();
  const cur = findStepAt(sec, schedule);
  const nextIdx = Math.max(0, Math.min(schedule.steps.length - 1, cur.index + delta));
  const targetStep = schedule.steps[nextIdx];
  elapsedMs = targetStep.startSec * 1000;
  if (timerStatus === 'running') startTimestamp = performance.now();
  if (timerStatus === 'done') timerStatus = 'paused';
  lastStepIndex = targetStep.index;
  warnedSoonStep = -1;
  if (timerStatus === 'running') announceStep(targetStep);
  renderSchedule();
  renderTimerVisuals();
}

function resetTimerImmediate() {
  timerStatus = 'idle';
  elapsedMs = 0;
  lastStepIndex = -1;
  warnedSoonStep = -1;
  disarmReset();
  stopLoops();
  releaseWakeLock();
  if (typeof speechSynthesis !== 'undefined') {
    try { speechSynthesis.cancel(); } catch { /* ignore */ }
  }
  renderSchedule();
  renderTimerVisuals();
  showToast(tr('resetDone'), 1600);
}

function disarmReset() {
  resetArmedUntil = 0;
  if (resetArmTimer) {
    clearTimeout(resetArmTimer);
    resetArmTimer = null;
  }
  const btn = $('resetTimerBtn');
  btn.classList.remove('is-armed');
  btn.textContent = tr('resetBtn');
}

function handleResetClick() {
  if (timerStatus === 'idle' && elapsedMs === 0) {
    disarmReset();
    return;
  }
  const now = Date.now();
  if (now < resetArmedUntil) {
    resetTimerImmediate();
    return;
  }
  resetArmedUntil = now + 4000;
  const btn = $('resetTimerBtn');
  btn.classList.add('is-armed');
  btn.textContent = tr('resetConfirm');
  showToast(tr('resetConfirm'), 2400);
  if (resetArmTimer) clearTimeout(resetArmTimer);
  resetArmTimer = setTimeout(disarmReset, 4000);
}

// Render Recipes, Calculator & Logs
function renderMethodsAndRecipes() {
  for (const method of BREW_METHODS) {
    const btn = $('method-' + method.id);
    const active = state.method === method.id;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
    const span = btn.querySelector('[data-method-label]');
    if (span) span.textContent = locObj(method.name);
  }

  const pills = $('recipePills');
  pills.replaceChildren();
  const list = getRecipesByMethod(state.method);
  for (const r of list) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'recipe-pill' + (state.recipeId === r.id ? ' is-active' : '');
    btn.textContent = locObj(r.name);
    btn.onclick = () => selectRecipe(r.id);
    pills.append(btn);
  }
}

function renderCalculator() {
  const recipe = activeRecipe();
  const water = activeTotalWater();
  $('recipeNote').textContent = locObj(recipe.note);
  if (document.activeElement !== $('doseInput')) {
    $('doseInput').value = Number.isInteger(state.dose) ? String(state.dose) : state.dose.toFixed(1);
  }
  if (document.activeElement !== $('waterInput')) {
    $('waterInput').value = String(water);
  }
  $('ratioRange').value = String(state.ratio);
  $('ratioDisplay').textContent = '1:' + (Number.isInteger(state.ratio) ? state.ratio : state.ratio.toFixed(1));
  for (const val of [14, 15, 16, 17]) {
    $('ratio' + val).classList.toggle('is-active', Math.abs(state.ratio - val) < 0.01);
  }
  $('tempDisplay').textContent = tempText(state.tempC);
  $('grindDisplay').textContent = locObj(recipe.grind);
  $('unitCBtn').classList.toggle('is-active', state.tempUnit === 'C');
  $('unitCBtn').setAttribute('aria-pressed', String(state.tempUnit === 'C'));
  $('unitFBtn').classList.toggle('is-active', state.tempUnit === 'F');
  $('unitFBtn').setAttribute('aria-pressed', String(state.tempUnit === 'F'));
}

function renderCueToggles() {
  const voice = $('voiceToggle');
  const chime = $('chimeToggle');
  voice.classList.toggle('is-on', state.voiceOn);
  voice.setAttribute('aria-pressed', String(state.voiceOn));
  chime.classList.toggle('is-on', state.chimeOn);
  chime.setAttribute('aria-pressed', String(state.chimeOn));
}

function renderLogs() {
  const list = $('logsList');
  const empty = $('logsEmpty');
  $('logsCount').textContent = tr('logsCount', { n: state.logs.length });
  list.replaceChildren();
  empty.hidden = state.logs.length > 0;
  for (const entry of state.logs) {
    const recipe = getRecipeById(entry.recipeId);
    const li = document.createElement('li');
    li.className = 'log-item';

    const top = document.createElement('div');
    top.className = 'log-top';
    const meta = document.createElement('div');
    meta.className = 'log-meta';
    const nameEl = document.createElement('strong');
    nameEl.textContent = entry.bean || (locObj(BREW_METHODS.find(m => m.id === entry.method)?.name) + ' · ' + locObj(recipe.name));
    const statsEl = document.createElement('div');
    statsEl.className = 'log-stats';
    const dateStr = entry.createdAt.slice(0, 10);
    statsEl.textContent = dateStr + ' · ' + entry.dose + 'g / ' + entry.water + 'ml (1:' + entry.ratio + ') · ' + tempText(entry.tempC) + ' · ' + formatClock(entry.durationSec);
    meta.append(nameEl, statsEl);
    top.append(meta);
    li.append(top);

    if (entry.notes) {
      const noteEl = document.createElement('p');
      noteEl.className = 'log-note';
      noteEl.textContent = entry.notes;
      li.append(noteEl);
    }

    const actions = document.createElement('div');
    actions.className = 'log-actions';
    const stars = document.createElement('span');
    stars.className = 'log-stars';
    stars.setAttribute('aria-label', tr('starAria', { n: entry.rating }));
    stars.textContent = '★'.repeat(entry.rating) + '☆'.repeat(5 - entry.rating);

    const btns = document.createElement('div');
    btns.className = 'log-btns';
    const reuse = document.createElement('button');
    reuse.type = 'button';
    reuse.textContent = tr('loadLogHint');
    reuse.onclick = () => {
      transientOverride = false;
      state.method = entry.method;
      state.recipeId = entry.recipeId;
      state.dose = entry.dose;
      state.ratio = entry.ratio;
      state.tempC = entry.tempC;
      saveState();
      resetTimerIfIdle();
      renderAll();
      showToast(tr('logLoaded'), 1800);
    };
    const del = document.createElement('button');
    del.type = 'button';
    del.textContent = tr('deleteEntry');
    del.onclick = () => deleteLogEntry(entry.id);
    btns.append(reuse, del);
    actions.append(stars, btns);
    li.append(actions);
    list.append(li);
  }
}

function renderAll() {
  renderMethodsAndRecipes();
  renderCalculator();
  renderCueToggles();
  renderSchedule();
  renderTimerVisuals();
  renderLogs();
}

// Actions
function resetTimerIfIdle() {
  if (timerStatus === 'done') {
    timerStatus = 'idle';
    elapsedMs = 0;
    lastStepIndex = -1;
  }
}

function selectMethod(methodId) {
  if (state.method === methodId) return;
  transientOverride = false;
  state.method = methodId;
  const first = getRecipesByMethod(methodId)[0];
  if (first) {
    state.recipeId = first.id;
    state.dose = first.dose;
    state.ratio = first.ratio;
    state.tempC = first.tempC;
  }
  saveState();
  resetTimerIfIdle();
  renderAll();
}

function selectRecipe(recipeId) {
  if (state.recipeId === recipeId) return;
  const r = getRecipeById(recipeId);
  transientOverride = false;
  state.method = r.method;
  state.recipeId = r.id;
  state.dose = r.dose;
  state.ratio = r.ratio;
  state.tempC = r.tempC;
  saveState();
  resetTimerIfIdle();
  renderAll();
}

function updateDose(val) {
  transientOverride = false;
  state.dose = Math.round(clampNum(val, 5, 120, state.dose) * 2) / 2;
  saveState();
  renderCalculator();
  renderSchedule();
  renderTimerVisuals();
}

function updateWater(val) {
  transientOverride = false;
  const water = clampNum(val, 50, 2000, activeTotalWater());
  state.dose = Math.round(clampNum(water / state.ratio, 5, 120, state.dose) * 2) / 2;
  saveState();
  renderCalculator();
  renderSchedule();
  renderTimerVisuals();
}

function updateRatio(val) {
  transientOverride = false;
  state.ratio = Math.round(clampNum(val, 10, 20, state.ratio) * 2) / 2;
  saveState();
  renderCalculator();
  renderSchedule();
  renderTimerVisuals();
}

function updateTemp(delta) {
  transientOverride = false;
  state.tempC = Math.round(clampNum(state.tempC + delta, 60, 100, state.tempC));
  saveState();
  renderCalculator();
}

// Shareable Deep Link & Summary (R053 & R102)
function buildShareUrl() {
  const base = location.protocol === 'file:'
    ? 'https://peterkuo.github.io/coffee-brew/'
    : location.origin + location.pathname;
  const params = new URLSearchParams();
  params.set('method', state.method);
  params.set('recipe', state.recipeId);
  params.set('dose', String(state.dose));
  params.set('ratio', String(state.ratio));
  params.set('temp', String(state.tempC));
  return base + '#' + params.toString();
}

function buildShareText() {
  const r = activeRecipe();
  const m = BREW_METHODS.find(x => x.id === state.method);
  const w = activeTotalWater();
  const total = formatClock(activeSchedule().totalDuration);
  return [
    tr('appName') + ' · ' + locObj(m?.name) + ' (' + locObj(r.name) + ')',
    state.dose + 'g / ' + w + 'ml (1:' + state.ratio + ') · ' + tempText(state.tempC) + ' · ' + total,
    buildShareUrl()
  ].join('\n');
}

async function shareRecipe() {
  const text = buildShareText();
  if (typeof navigator.share === 'function' && /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)) {
    try {
      await navigator.share({ title: tr('appName'), text });
      return;
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
  }
  try {
    await navigator.clipboard.writeText(text);
    showToast(tr('recipeCopied'), 2200);
  } catch {
    showToast(tr('copyFailed'), 2800);
  }
}

function applyHashParams() {
  if (!location.hash || location.hash.length < 2) return;
  const params = new URLSearchParams(location.hash.slice(1));
  let applied = false;
  const recipeParam = params.get('recipe');
  if (recipeParam && BREW_RECIPES.some(r => r.id === recipeParam)) {
    const r = getRecipeById(recipeParam);
    state.method = r.method;
    state.recipeId = r.id;
    state.dose = r.dose;
    state.ratio = r.ratio;
    state.tempC = r.tempC;
    applied = true;
  } else {
    const methodParam = params.get('method');
    if (methodParam && BREW_METHODS.some(m => m.id === methodParam)) {
      const r = getRecipesByMethod(methodParam)[0];
      if (r) {
        state.method = r.method;
        state.recipeId = r.id;
        state.dose = r.dose;
        state.ratio = r.ratio;
        state.tempC = r.tempC;
        applied = true;
      }
    }
  }
  if (params.has('dose')) {
    const d = Number(params.get('dose'));
    if (Number.isFinite(d) && d >= 5 && d <= 120) {
      state.dose = Math.round(d * 2) / 2;
      applied = true;
    }
  }
  if (params.has('ratio')) {
    const rt = Number(params.get('ratio'));
    if (Number.isFinite(rt) && rt >= 10 && rt <= 20) {
      state.ratio = Math.round(rt * 2) / 2;
      applied = true;
    }
  }
  if (params.has('temp')) {
    const tp = Number(params.get('temp'));
    if (Number.isFinite(tp) && tp >= 60 && tp <= 100) {
      state.tempC = Math.round(tp);
      applied = true;
    }
  }
  if (applied) transientOverride = true;
}

// Brew Log CRUD & JSON Backup
function renderRatingStars() {
  for (let i = 1; i <= 5; i++) {
    const btn = $('star' + i);
    btn.classList.toggle('is-active', i <= draftRating);
    btn.setAttribute('aria-pressed', String(i === draftRating));
  }
}

function openLogForm() {
  const schedule = activeSchedule();
  const r = activeRecipe();
  const dur = elapsedMs > 0 ? Math.max(1, Math.round(currentElapsedSec())) : schedule.totalDuration;
  $('logFormSummary').textContent =
    locObj(BREW_METHODS.find(m => m.id === state.method)?.name) + ' · ' +
    locObj(r.name) + ' · ' +
    state.dose + 'g / ' + schedule.totalWater + 'ml (1:' + state.ratio + ') · ' +
    tempText(state.tempC) + ' · ' + formatClock(dur);
  $('logFormPanel').hidden = false;
  renderRatingStars();
  $('logFormPanel').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function closeLogForm() {
  $('logFormPanel').hidden = true;
}

function saveLogEntry() {
  const schedule = activeSchedule();
  const dur = elapsedMs > 0 ? Math.max(1, Math.round(currentElapsedSec())) : schedule.totalDuration;
  const entry = sanitizeLogEntry({
    id: 'log-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
    method: state.method,
    recipeId: state.recipeId,
    dose: state.dose,
    ratio: state.ratio,
    water: schedule.totalWater,
    tempC: state.tempC,
    durationSec: dur,
    rating: draftRating,
    bean: $('beanInput').value,
    notes: $('notesInput').value,
    createdAt: new Date().toISOString()
  });
  transientOverride = false;
  state.logs.unshift(entry);
  state.logs = state.logs.slice(0, 200);
  saveState();
  $('beanInput').value = '';
  $('notesInput').value = '';
  closeLogForm();
  renderLogs();
  showToast(tr('entrySaved'), 2000);
}

function deleteLogEntry(id) {
  const idx = state.logs.findIndex(e => e.id === id);
  if (idx === -1) return;
  const removed = state.logs[idx];
  transientOverride = false;
  state.logs.splice(idx, 1);
  saveState();
  renderLogs();
  showToast(tr('entryDeleted'), 4200, () => {
    state.logs.splice(idx, 0, removed);
    saveState();
    renderLogs();
    hideToast();
  });
}

function exportBackupJson() {
  const payload = {
    app: 'coffee-brew',
    schemaVersion: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    prefs: {
      method: state.method,
      recipeId: state.recipeId,
      dose: state.dose,
      ratio: state.ratio,
      tempC: state.tempC,
      tempUnit: state.tempUnit,
      voiceOn: state.voiceOn,
      chimeOn: state.chimeOn
    },
    logs: state.logs
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.setAttribute('href', url);
  a.download = 'coffee-brew-backup-' + new Date().toISOString().slice(0, 10) + '.json';
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast(tr('exportDone'), 2200);
}

function handleImportFile(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result));
      if (!parsed || typeof parsed !== 'object' || parsed.app !== 'coffee-brew' || !Array.isArray(parsed.logs)) {
        showToast(tr('importInvalid'), 3200);
        return;
      }
      const existing = new Set(state.logs.map(l => l.id));
      let added = 0;
      for (const raw of parsed.logs) {
        const clean = sanitizeLogEntry(raw);
        if (clean && !existing.has(clean.id)) {
          existing.add(clean.id);
          state.logs.push(clean);
          added++;
        }
      }
      state.logs.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
      state.logs = state.logs.slice(0, 200);
      if (parsed.prefs && typeof parsed.prefs === 'object') {
        const r = getRecipeById(parsed.prefs.recipeId);
        state.method = BREW_METHODS.some(m => m.id === parsed.prefs.method) ? parsed.prefs.method : r.method;
        state.recipeId = r.id;
        state.dose = clampNum(parsed.prefs.dose, 5, 120, state.dose);
        state.ratio = clampNum(parsed.prefs.ratio, 10, 20, state.ratio);
        state.tempC = Math.round(clampNum(parsed.prefs.tempC, 60, 100, state.tempC));
        if (parsed.prefs.tempUnit === 'F' || parsed.prefs.tempUnit === 'C') state.tempUnit = parsed.prefs.tempUnit;
      }
      transientOverride = false;
      saveState();
      renderAll();
      showToast(added > 0 ? tr('importDone', { n: added }) : tr('importNone'), 2800);
    } catch {
      showToast(tr('importInvalid'), 3200);
    }
  };
  reader.onerror = () => showToast(tr('importInvalid'), 3200);
  reader.readAsText(file);
}

// Apply 18-language kit strings + bilingual app strings
function applyLanguage(lang) {
  const valid = Object.hasOwn(messages, lang) ? lang : 'en';
  document.documentElement.lang = valid;
  document.documentElement.dir = valid === 'ar' ? 'rtl' : 'ltr';
  const kitWords = messages[valid];

  for (const el of document.querySelectorAll('[data-text]')) {
    const key = el.dataset.text;
    if (kitWords[key]) el.textContent = kitWords[key];
  }
  for (const el of document.querySelectorAll('[data-i18n]')) {
    el.textContent = tr(el.dataset.i18n);
  }
  for (const el of document.querySelectorAll('[data-i18n-html]')) {
    fillStrongText(el, tr(el.dataset.i18nHtml));
  }

  $('appTitle').textContent = tr('appName');
  $('language').setAttribute('aria-label', kitWords.language);
  $('help').setAttribute('aria-label', kitWords.help);
  $('close').setAttribute('aria-label', kitWords.close);
  $('doseDecBtn').setAttribute('aria-label', tr('decDose'));
  $('doseIncBtn').setAttribute('aria-label', tr('incDose'));
  $('waterDecBtn').setAttribute('aria-label', tr('decWater'));
  $('waterIncBtn').setAttribute('aria-label', tr('incWater'));
  $('tempDecBtn').setAttribute('aria-label', tr('decTemp'));
  $('tempIncBtn').setAttribute('aria-label', tr('incTemp'));
  $('prevStepBtn').setAttribute('aria-label', tr('prevStep'));
  $('nextStepBtn').setAttribute('aria-label', tr('nextStep'));
  $('beanInput').placeholder = tr('beanPlaceholder');
  $('notesInput').placeholder = tr('notesPlaceholder');

  const feedback = $('feedback');
  if (feedback) {
    feedback.setAttribute('aria-label', kitWords.feedback + ' (' + valid + ')');
  }
  const moreApps = $('moreApps');
  if (moreApps) {
    moreApps.setAttribute('aria-label', kitWords.moreApps);
  }
  renderAll();
}

function initLanguageSelector() {
  const select = $('language');
  const auto = document.createElement('option');
  auto.value = 'auto';
  select.append(auto);
  for (const [code, data] of Object.entries(messages)) {
    const opt = document.createElement('option');
    opt.value = code;
    opt.textContent = data.name;
    select.append(opt);
  }
  function updateAutoLabel() {
    auto.textContent = kitMsg('auto');
  }
  select.value = queryLang || savedLang || 'auto';
  const resolved = queryLang || savedLang || detectLanguage(navigator.languages, navigator.language);
  applyLanguage(resolved);
  updateAutoLabel();
  select.addEventListener('change', () => {
    const v = select.value;
    if (v === 'auto') {
      safeRemove(LANG_KEY);
      applyLanguage(detectLanguage(navigator.languages, navigator.language));
    } else {
      safeSet(LANG_KEY, v);
      applyLanguage(v);
    }
    updateAutoLabel();
  });
}

// Event Wiring
function initEvents() {
  $('version').textContent = typeof RELEASE === 'string' ? RELEASE : 'v001';
  $('help').onclick = () => $('helpDialog').showModal();
  $('toastUndoBtn').onclick = () => {
    if (typeof undoHandler === 'function') undoHandler();
  };
  $('reloadBtn').onclick = () => history.go(0);

  $('method-v60').onclick = () => selectMethod('v60');
  $('method-aeropress').onclick = () => selectMethod('aeropress');
  $('method-frenchpress').onclick = () => selectMethod('frenchpress');

  $('startPauseBtn').onclick = toggleStartPause;
  $('prevStepBtn').onclick = () => jumpStep(-1);
  $('nextStepBtn').onclick = () => jumpStep(1);
  $('resetTimerBtn').onclick = handleResetClick;

  $('voiceToggle').onclick = () => {
    transientOverride = false;
    state.voiceOn = !state.voiceOn;
    saveState();
    renderCueToggles();
  };
  $('chimeToggle').onclick = () => {
    transientOverride = false;
    state.chimeOn = !state.chimeOn;
    if (state.chimeOn) playChime('step');
    saveState();
    renderCueToggles();
  };
  $('testAudioBtn').onclick = () => {
    ensureAudioCtx();
    const prevChime = state.chimeOn;
    state.chimeOn = true;
    playChime('step');
    state.chimeOn = prevChime;
    const spoke = state.voiceOn ? speakCue(tr('speakPour', { title: locObj(activeRecipe().steps[0].title), delta: activeSchedule().steps[0].delta, target: activeSchedule().steps[0].targetWater })) : false;
    showToast(spoke || !state.voiceOn ? tr('audioTested') : tr('audioUnavailable'), 2200);
  };

  $('doseDecBtn').onclick = () => updateDose(state.dose - 1);
  $('doseIncBtn').onclick = () => updateDose(state.dose + 1);
  $('doseInput').addEventListener('change', e => updateDose(e.target.value));
  $('doseInput').addEventListener('input', e => {
    const n = Number(e.target.value);
    if (Number.isFinite(n) && n >= 5 && n <= 120) updateDose(n);
  });

  $('waterDecBtn').onclick = () => updateWater(activeTotalWater() - 10);
  $('waterIncBtn').onclick = () => updateWater(activeTotalWater() + 10);
  $('waterInput').addEventListener('change', e => updateWater(e.target.value));
  $('waterInput').addEventListener('input', e => {
    const n = Number(e.target.value);
    if (Number.isFinite(n) && n >= 50 && n <= 2000) updateWater(n);
  });

  $('ratioRange').addEventListener('input', e => updateRatio(e.target.value));
  $('ratio14').onclick = () => updateRatio(14);
  $('ratio15').onclick = () => updateRatio(15);
  $('ratio16').onclick = () => updateRatio(16);
  $('ratio17').onclick = () => updateRatio(17);

  $('tempDecBtn').onclick = () => updateTemp(-1);
  $('tempIncBtn').onclick = () => updateTemp(1);

  $('unitCBtn').onclick = () => {
    transientOverride = false;
    state.tempUnit = 'C';
    saveState();
    renderCalculator();
    renderLogs();
  };
  $('unitFBtn').onclick = () => {
    transientOverride = false;
    state.tempUnit = 'F';
    saveState();
    renderCalculator();
    renderLogs();
  };

  $('shareRecipeBtn').onclick = shareRecipe;
  $('shareFromHelpBtn').onclick = shareRecipe;

  $('openLogFormBtn').onclick = openLogForm;
  $('cancelLogBtn').onclick = closeLogForm;
  $('confirmLogBtn').onclick = saveLogEntry;
  $('star1').onclick = () => { draftRating = 1; renderRatingStars(); };
  $('star2').onclick = () => { draftRating = 2; renderRatingStars(); };
  $('star3').onclick = () => { draftRating = 3; renderRatingStars(); };
  $('star4').onclick = () => { draftRating = 4; renderRatingStars(); };
  $('star5').onclick = () => { draftRating = 5; renderRatingStars(); };

  $('exportJsonBtn').onclick = exportBackupJson;
  $('helpExportBtn').onclick = exportBackupJson;
  $('importJsonBtn').onclick = () => $('importFileInput').click();
  $('helpImportBtn').onclick = () => $('importFileInput').click();
  $('importFileInput').addEventListener('change', e => {
    const f = e.target.files?.[0];
    if (f) handleImportFile(f);
    e.target.value = '';
  });

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && timerStatus === 'running') {
      requestWakeLock();
      tick();
    }
  });

  document.addEventListener('keydown', e => {
    if (e.key === '?' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const tag = document.activeElement?.tagName;
      if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT' && !$('helpDialog').open) {
        e.preventDefault();
        $('helpDialog').showModal();
      }
    }
  });

  window.addEventListener('error', () => {
    const b = $('crashBanner');
    if (b) b.hidden = false;
  });
  window.addEventListener('unhandledrejection', () => {
    const b = $('crashBanner');
    if (b) b.hidden = false;
  });
}

applyHashParams();
initEvents();
initLanguageSelector();
