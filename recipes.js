'use strict';

// Built-in barista recipes (zero paywall) and bilingual en/zh-TW UI text.
const BREW_METHODS = [
  { id: 'v60', name: { en: 'V60', 'zh-TW': 'V60 濾杯' } },
  { id: 'aeropress', name: { en: 'AeroPress', 'zh-TW': '愛樂壓' } },
  { id: 'frenchpress', name: { en: 'French Press', 'zh-TW': '法壓壺' } }
];

// Each step has duration (sec), weightShare (0..1 fraction of total water added in this step),
// kind ('bloom' | 'pour' | 'stir' | 'steep' | 'swirl' | 'press' | 'wait' | 'skim'),
// and bilingual title + short cue.
const BREW_RECIPES = [
  {
    id: 'v60-classic',
    method: 'v60',
    name: { en: 'Classic Balanced', 'zh-TW': '經典均衡手沖' },
    dose: 15,
    ratio: 16,
    tempC: 93,
    grind: { en: 'Medium-Fine', 'zh-TW': '中細研磨' },
    note: {
      en: 'Clean sweetness with 45s bloom and two smooth concentric pours.',
      'zh-TW': '45 秒悶蒸搭配兩段畫圓注水，甜感與乾淨度均衡。'
    },
    steps: [
      {
        duration: 45,
        share: 0.19,
        kind: 'bloom',
        title: { en: 'Bloom', 'zh-TW': '悶蒸' },
        cue: { en: 'Wet all grounds gently and swirl once.', 'zh-TW': '輕柔浸濕全部咖啡粉，輕晃濾杯排出氣體。' }
      },
      {
        duration: 30,
        share: 0.41,
        kind: 'pour',
        title: { en: 'First Pour', 'zh-TW': '第一段注水' },
        cue: { en: 'Pour steadily in slow concentric circles.', 'zh-TW': '從中心向外緩慢同心圓穩定注水。' }
      },
      {
        duration: 30,
        share: 0.40,
        kind: 'pour',
        title: { en: 'Final Pour', 'zh-TW': '第二段注水' },
        cue: { en: 'Top up smoothly and avoid pouring on the paper.', 'zh-TW': '平穩補足水量，避免直接沖刷濾紙壁。' }
      },
      {
        duration: 60,
        share: 0,
        kind: 'wait',
        title: { en: 'Drawdown', 'zh-TW': '等待萃取完成' },
        cue: { en: 'Give one gentle swirl, let it drain completely.', 'zh-TW': '輕轉一圈整平粉床，靜待濾杯完全滴乾。' }
      }
    ]
  },
  {
    id: 'v60-46',
    method: 'v60',
    name: { en: '4:6 Method', 'zh-TW': '四六法' },
    dose: 20,
    ratio: 15,
    tempC: 92,
    grind: { en: 'Medium-Coarse', 'zh-TW': '中粗研磨' },
    note: {
      en: 'Five equal pours every 45s. First 40% tunes flavor, last 60% tunes strength.',
      'zh-TW': '每 45 秒等量注水一次；前 40% 調風味，後 60% 調濃度。'
    },
    steps: [
      {
        duration: 45,
        share: 0.20,
        kind: 'bloom',
        title: { en: 'Pour 1 (Sweetness)', 'zh-TW': '第 1 次注水（酸甜）' },
        cue: { en: 'Saturate evenly and let drain between pours.', 'zh-TW': '均勻浸潤粉層，待水位接近見底。' }
      },
      {
        duration: 45,
        share: 0.20,
        kind: 'pour',
        title: { en: 'Pour 2 (Balance)', 'zh-TW': '第 2 次注水（平衡）' },
        cue: { en: 'Finish the first 40% base extraction.', 'zh-TW': '完成前 40% 風味段，等待濾乾。' }
      },
      {
        duration: 45,
        share: 0.20,
        kind: 'pour',
        title: { en: 'Pour 3 (Body)', 'zh-TW': '第 3 次注水（醇度）' },
        cue: { en: 'Begin the 60% strength phase with a calm stream.', 'zh-TW': '進入後 60% 濃度段，穩定小水柱注水。' }
      },
      {
        duration: 45,
        share: 0.20,
        kind: 'pour',
        title: { en: 'Pour 4 (Body)', 'zh-TW': '第 4 次注水（厚度）' },
        cue: { en: 'Pour evenly over the center and let it settle.', 'zh-TW': '均勻注於粉床中央，靜候滴落。' }
      },
      {
        duration: 30,
        share: 0.20,
        kind: 'pour',
        title: { en: 'Pour 5 (Finish)', 'zh-TW': '第 5 次注水（收尾）' },
        cue: { en: 'Final pour; lift dripper once drained.', 'zh-TW': '最後一段注水，滴盡後立即移開濾杯。' }
      }
    ]
  },
  {
    id: 'aeropress-standard',
    method: 'aeropress',
    name: { en: 'Daily Standard', 'zh-TW': '日常標準式' },
    dose: 15,
    ratio: 14,
    tempC: 88,
    grind: { en: 'Medium-Fine', 'zh-TW': '中細研磨' },
    note: {
      en: 'Quick, syrupy, forgiving 2-minute cup with clean finish.',
      'zh-TW': '2 分鐘完成，口感飽滿順口、容錯率高。'
    },
    steps: [
      {
        duration: 20,
        share: 1.0,
        kind: 'pour',
        title: { en: 'Pour Water', 'zh-TW': '一次注水' },
        cue: { en: 'Add all hot water smoothly to saturate grounds.', 'zh-TW': '平穩注入全部熱水浸濕咖啡粉。' }
      },
      {
        duration: 10,
        share: 0,
        kind: 'stir',
        title: { en: 'Stir & Seal', 'zh-TW': '攪拌並扣上' },
        cue: { en: 'Stir gently 5 times, then insert plunger lightly to hold vacuum.', 'zh-TW': '輕柔攪拌 5 下，輕插推桿形成微負壓。' }
      },
      {
        duration: 60,
        share: 0,
        kind: 'steep',
        title: { en: 'Steep', 'zh-TW': '浸泡' },
        cue: { en: 'Let the coffee extract peacefully.', 'zh-TW': '靜置浸泡讓香氣完整釋放。' }
      },
      {
        duration: 30,
        share: 0,
        kind: 'press',
        title: { en: 'Slow Press', 'zh-TW': '緩慢下壓' },
        cue: { en: 'Press steadily until you hear a gentle hiss.', 'zh-TW': '均勻施力緩壓至聽見輕微嘶聲停止。' }
      }
    ]
  },
  {
    id: 'aeropress-gentle',
    method: 'aeropress',
    name: { en: 'Clean Gentle Cup', 'zh-TW': '清爽細膩式' },
    dose: 11,
    ratio: 18,
    tempC: 95,
    grind: { en: 'Fine', 'zh-TW': '偏細研磨' },
    note: {
      en: 'Brighter, tea-like clarity inspired by long immersion & gentle swirl.',
      'zh-TW': '較長浸泡加上輕晃沈降，呈現明亮清爽如茶感。'
    },
    steps: [
      {
        duration: 20,
        share: 1.0,
        kind: 'pour',
        title: { en: 'Pour All', 'zh-TW': '注入全部熱水' },
        cue: { en: 'Wet all grounds cleanly and seal the top with plunger.', 'zh-TW': '完全浸濕咖啡粉後，輕扣推桿防止滴漏。' }
      },
      {
        duration: 100,
        share: 0,
        kind: 'steep',
        title: { en: 'Steep', 'zh-TW': '靜置浸泡' },
        cue: { en: 'Keep steady heat and avoid stirring.', 'zh-TW': '保持靜置，不額外攪動。' }
      },
      {
        duration: 10,
        share: 0,
        kind: 'swirl',
        title: { en: 'Gentle Swirl', 'zh-TW': '輕輕搖晃' },
        cue: { en: 'Give the brewer a small swirl so the crust drops.', 'zh-TW': '輕晃愛樂壓讓表層粉渣自然下沉。' }
      },
      {
        duration: 20,
        share: 0,
        kind: 'wait',
        title: { en: 'Settle', 'zh-TW': '靜置沉降' },
        cue: { en: 'Wait for fines to settle onto the filter.', 'zh-TW': '等待細粉平穩落至底部濾紙。' }
      },
      {
        duration: 30,
        share: 0,
        kind: 'press',
        title: { en: 'Gentle Press', 'zh-TW': '輕壓萃取' },
        cue: { en: 'Press slowly with steady arm weight.', 'zh-TW': '以柔和均勻的力道緩慢壓完。' }
      }
    ]
  },
  {
    id: 'frenchpress-classic',
    method: 'frenchpress',
    name: { en: 'Classic Immersion', 'zh-TW': '經典浸泡式' },
    dose: 20,
    ratio: 15,
    tempC: 94,
    grind: { en: 'Coarse', 'zh-TW': '粗研磨' },
    note: {
      en: 'Rich body and classic warmth with a 4-minute steep.',
      'zh-TW': '4 分鐘經典浸泡，醇厚溫潤、油脂豐富。'
    },
    steps: [
      {
        duration: 30,
        share: 1.0,
        kind: 'pour',
        title: { en: 'Pour All', 'zh-TW': '一次注水' },
        cue: { en: 'Wet every coarse ground evenly and place lid on top.', 'zh-TW': '均勻浸濕粗粉後輕蓋上蓋保溫。' }
      },
      {
        duration: 210,
        share: 0,
        kind: 'steep',
        title: { en: 'Steep', 'zh-TW': '浸泡萃取' },
        cue: { en: 'Steep undisturbed for full sweetness and body.', 'zh-TW': '靜置浸泡，讓風味充分融合。' }
      },
      {
        duration: 30,
        share: 0,
        kind: 'skim',
        title: { en: 'Break Crust & Skim', 'zh-TW': '破渣與撈除浮沫' },
        cue: { en: 'Stir top crust gently and spoon off foam.', 'zh-TW': '輕攪表層粉渣使其沉降並撈除浮沫。' }
      },
      {
        duration: 30,
        share: 0,
        kind: 'press',
        title: { en: 'Settle & Serve', 'zh-TW': '輕壓倒出' },
        cue: { en: 'Lower plunger just to the surface and pour slowly.', 'zh-TW': '濾網壓至液面下方即可緩慢倒出享用。' }
      }
    ]
  },
  {
    id: 'frenchpress-clean',
    method: 'frenchpress',
    name: { en: 'Clean Settled Cup', 'zh-TW': '澄澈長浸式' },
    dose: 30,
    ratio: 16,
    tempC: 95,
    grind: { en: 'Medium-Coarse', 'zh-TW': '中粗研磨' },
    note: {
      en: 'Longer settle dramatically reduces silt for a cleaner cup.',
      'zh-TW': '延長靜置讓細粉徹底沉底，入口明顯乾淨許多。'
    },
    steps: [
      {
        duration: 30,
        share: 1.0,
        kind: 'pour',
        title: { en: 'Pour All', 'zh-TW': '注入全部熱水' },
        cue: { en: 'Pour vigorously enough to wet all grounds.', 'zh-TW': '注水徹底浸濕所有咖啡粉。' }
      },
      {
        duration: 210,
        share: 0,
        kind: 'steep',
        title: { en: 'Steep', 'zh-TW': '靜置浸泡' },
        cue: { en: 'Leave undisturbed for 4 minutes total.', 'zh-TW': '不攪拌，靜置至滿 4 分鐘。' }
      },
      {
        duration: 45,
        share: 0,
        kind: 'skim',
        title: { en: 'Stir & Skim Foam', 'zh-TW': '攪拌與撈渣' },
        cue: { en: 'Stir top crust gently, wait for it to sink, skim floating oils.', 'zh-TW': '輕攪表層粉層，撈除浮起的泡沫與碎渣。' }
      },
      {
        duration: 300,
        share: 0,
        kind: 'wait',
        title: { en: 'Deep Settle', 'zh-TW': '深度沉澱' },
        cue: { en: 'Wait 5 minutes, hover filter at surface, pour without disturbing bottom.', 'zh-TW': '靜待 5 分鐘讓細粉沉底，濾網停於液面緩緩倒出。' }
      }
    ]
  }
];

// Bilingual product UI copy (Beta scope: en + zh-TW). Common shell keys stay in locales.js (18 languages).
const BREW_TEXT = {
  en: {
    appName: 'Coffee Brew',
    methodLabel: 'Method',
    recipeLabel: 'Recipe',
    calcTitle: 'Ratio Calculator',
    doseLabel: 'Coffee',
    ratioLabel: 'Ratio',
    waterLabel: 'Water',
    tempLabel: 'Temp',
    grindLabel: 'Grind',
    totalTimeLabel: 'Total time',
    targetWater: 'Target',
    addWater: 'Pour',
    stepLabel: 'Step',
    nextLabel: 'Next',
    readyTitle: 'Ready to brew',
    readyCue: 'Press Start when your kettle is ready.',
    doneTitle: 'Brew complete',
    doneCue: 'Remove the dripper or press gently, swirl, and enjoy.',
    startBtn: 'Start',
    pauseBtn: 'Pause',
    resumeBtn: 'Resume',
    prevStep: 'Previous',
    nextStep: 'Skip',
    resetBtn: 'Reset',
    resetConfirm: 'Tap again to reset timer',
    resetDone: 'Timer reset',
    stepsTitle: 'Pour Schedule',
    stepTotal: 'Total',
    voiceCue: 'Voice',
    chimeCue: 'Chime',
    testAudio: 'Test sound',
    audioTested: 'Chime & voice cue triggered',
    audioUnavailable: 'Speech voice unavailable in this browser; chime only.',
    audioWarning: 'Keep the screen awake while brewing. Silent switch or locking your phone may pause voice and chime cues.',
    shareRecipe: 'Share recipe',
    recipeCopied: 'Recipe summary & link copied',
    copyFailed: 'Could not copy automatically. Select and copy manually.',
    saveBrewBtn: 'Save to brew log',
    logsTitle: 'Brew Log',
    logsCount: '{n} saved',
    logsEmpty: 'No brews saved yet. Finish a brew or add your current recipe above.',
    beanLabel: 'Bean / Roaster',
    beanPlaceholder: 'e.g. Ethiopia Yirgacheffe Washed',
    ratingLabel: 'Rating',
    notesLabel: 'Tasting notes',
    notesPlaceholder: 'Acidity, sweetness, grind tweak for next cup…',
    saveEntry: 'Save entry',
    cancelBtn: 'Cancel',
    entrySaved: 'Brew saved to log',
    deleteEntry: 'Delete',
    entryDeleted: 'Log entry removed',
    undoBtn: 'Undo',
    exportJson: 'Export JSON',
    importJson: 'Import JSON',
    exportDone: 'Backup JSON downloaded',
    importDone: 'Imported {n} new brew record(s)',
    importNone: 'All records in that backup already exist',
    importInvalid: 'Invalid backup file. Please choose a Coffee Brew JSON export.',
    tempUnitLabel: 'Temperature unit',
    brewSettingsTitle: 'Brew Preferences',
    backupTitle: 'Backup & Data',
    backupHint: 'All recipes, preferences, and brew logs stay strictly on this device. Export a JSON backup anytime to move devices or safeguard your history.',
    guideIntroTitle: 'Quick Guide',
    guideIntro: 'Pick <strong>V60</strong>, <strong>AeroPress</strong>, or <strong>French Press</strong>. Adjust coffee dose, ratio, or total water — every pour step recalculates automatically.',
    guideVoice: 'Toggle <strong>Voice</strong> and <strong>Chime</strong> cues to brew hands-free. Tap <strong>Test sound</strong> before pouring hot water.',
    guideReset: '<strong>Reset</strong> uses a quick double-tap confirmation so you never lose an active brew by accident.',
    guideBackup: 'Your brew log stays in local browser storage. Use <strong>Export JSON</strong> and <strong>Import JSON</strong> for manual backups.',
    guideInstallHint: 'On iPhone/iPad Safari, add Coffee Brew to your Home Screen for a full-screen bedside & kitchen timer.',
    storageError: 'Browser storage is full or unavailable. Changes stay for this session only.',
    crashBanner: 'Something went wrong. You can reload safely or reset preferences.',
    reloadBtn: 'Reload',
    decDose: 'Decrease coffee dose',
    incDose: 'Increase coffee dose',
    decWater: 'Decrease water',
    incWater: 'Increase water',
    decTemp: 'Decrease temperature',
    incTemp: 'Increase temperature',
    loadLogHint: 'Reuse',
    logLoaded: 'Recipe loaded from log',
    speakStart: '{title}.',
    speakPour: '{title}. Pour {delta} grams, to {target} grams total.',
    speakDone: 'Brew complete. Enjoy your coffee.',
    speakSoon: 'Next step in 3 seconds.',
    stepCompleted: 'done',
    unitSec: 's',
    unitGram: 'g',
    unitMl: 'ml',
    ratioPrefix: '1:',
    customRatio: 'Ratio',
    wakeLockActive: 'Screen awake',
    starAria: 'Rate {n} out of 5'
  },
  'zh-TW': {
    appName: '手沖咖啡',
    methodLabel: '沖煮器具',
    recipeLabel: '經典配方',
    calcTitle: '水粉比計算',
    doseLabel: '咖啡粉',
    ratioLabel: '水粉比',
    waterLabel: '總水量',
    tempLabel: '水溫',
    grindLabel: '研磨度',
    totalTimeLabel: '總時間',
    targetWater: '目標水量',
    addWater: '本段注水',
    stepLabel: '階段',
    nextLabel: '下一段',
    readyTitle: '準備沖煮',
    readyCue: '水溫就緒後，按「開始」啟動語音計時。',
    doneTitle: '沖煮完成',
    doneCue: '移開濾杯或輕壓完成，輕晃咖啡壺即可享用。',
    startBtn: '開始',
    pauseBtn: '暫停',
    resumeBtn: '繼續',
    prevStep: '上一段',
    nextStep: '下一段',
    resetBtn: '重設',
    resetConfirm: '再按一次確認重設',
    resetDone: '計時器已重設',
    stepsTitle: '分段注水時間表',
    stepTotal: '累計',
    voiceCue: '語音提醒',
    chimeCue: '提示音',
    testAudio: '試聽音效',
    audioTested: '已播放提示音與語音',
    audioUnavailable: '此瀏覽器不支援語音朗讀，將改用提示音提醒。',
    audioWarning: '沖煮時請保持螢幕開啟；靜音撥桿、鎖屏或切到背景可能暫停語音與提示音。',
    shareRecipe: '分享配方',
    recipeCopied: '已複製配方摘要與連結',
    copyFailed: '無法自動複製，請手動選取複製。',
    saveBrewBtn: '記錄本次沖煮',
    logsTitle: '沖煮紀錄',
    logsCount: '共 {n} 筆',
    logsEmpty: '尚無沖煮紀錄。完成一次沖煮或點上方按鈕即可儲存筆記。',
    beanLabel: '豆名／烘豆商',
    beanPlaceholder: '例如：衣索比亞 耶加雪菲 水洗',
    ratingLabel: '評分',
    notesLabel: '風味與調整筆記',
    notesPlaceholder: '酸質、甜感、下次想調整的研磨度或水溫…',
    saveEntry: '儲存紀錄',
    cancelBtn: '取消',
    entrySaved: '已儲存沖煮紀錄',
    deleteEntry: '刪除',
    entryDeleted: '已刪除該筆紀錄',
    undoBtn: '復原',
    exportJson: '匯出 JSON 備份',
    importJson: '匯入 JSON 備份',
    exportDone: '已下載 JSON 備份檔',
    importDone: '已匯入 {n} 筆新沖煮紀錄',
    importNone: '備份檔內的紀錄皆已存在，未新增重複資料',
    importInvalid: '備份檔格式不正確，請選擇手沖咖啡匯出的 JSON 檔。',
    tempUnitLabel: '水溫單位',
    brewSettingsTitle: '沖煮偏好',
    backupTitle: '備份與資料',
    backupHint: '所有配方偏好與沖煮紀錄僅保存在本機瀏覽器。隨時可匯出 JSON 備份換機保存或避免遺失。',
    guideIntroTitle: '快速上手',
    guideIntro: '選擇 <strong>V60</strong>、<strong>愛樂壓</strong> 或 <strong>法壓壺</strong>，調整粉重、水粉比或總水量，所有分段注水重量會自動即時重算。',
    guideVoice: '開啟 <strong>語音提醒</strong> 與 <strong>提示音</strong> 即可免盯螢幕；倒水前可先點 <strong>試聽音效</strong> 確認音量。',
    guideReset: '<strong>重設</strong> 採用連按兩次確認，避免單手操作時誤觸清空進行中的計時。',
    guideBackup: '沖煮紀錄僅存於本機。建議定期使用 <strong>匯出 JSON 備份</strong> 與 <strong>匯入 JSON 備份</strong> 保存資料。',
    guideInstallHint: '在 iPhone／iPad Safari 加入主畫面後，即可像原生 App 一樣滿版使用。',
    storageError: '瀏覽器儲存空間不足或受限，本次變更僅保留於當前分頁。',
    crashBanner: '發生未預期的錯誤，您可以重新載入或重設設定。',
    reloadBtn: '重新載入',
    decDose: '減少粉重',
    incDose: '增加粉重',
    decWater: '減少水量',
    incWater: '增加水量',
    decTemp: '降低水溫',
    incTemp: '提高水溫',
    loadLogHint: '套用',
    logLoaded: '已套用紀錄中的參數',
    speakStart: '{title}。',
    speakPour: '{title}，注水 {delta} 克，累計至 {target} 克。',
    speakDone: '沖煮完成，請享用您的咖啡。',
    speakSoon: '三秒後進入下一階段。',
    stepCompleted: '完成',
    unitSec: '秒',
    unitGram: '克',
    unitMl: 'ml',
    ratioPrefix: '1:',
    customRatio: '比例',
    wakeLockActive: '螢幕常亮',
    starAria: '評分 {n} 分（滿分 5 分）'
  }
};

function getRecipeById(id) {
  return BREW_RECIPES.find(r => r.id === id) || BREW_RECIPES[0];
}

function getRecipesByMethod(methodId) {
  return BREW_RECIPES.filter(r => r.method === methodId);
}

// Compute exact integer pour weights per step with zero rounding drift on the final pour.
function computeBrewSchedule(recipe, totalWater) {
  const water = Math.max(50, Math.min(2000, Math.round(totalWater)));
  let allocated = 0;
  let elapsed = 0;
  let pourIndexes = [];
  recipe.steps.forEach((s, i) => {
    if (s.share > 0) pourIndexes.push(i);
  });
  const lastPourIdx = pourIndexes.length ? pourIndexes[pourIndexes.length - 1] : -1;

  const steps = recipe.steps.map((step, index) => {
    let delta = 0;
    if (step.share > 0) {
      if (index === lastPourIdx) {
        delta = Math.max(0, water - allocated);
      } else {
        delta = Math.round(water * step.share);
      }
      allocated += delta;
    }
    const startSec = elapsed;
    elapsed += step.duration;
    return {
      index,
      kind: step.kind,
      duration: step.duration,
      startSec,
      endSec: elapsed,
      delta,
      targetWater: allocated,
      title: step.title,
      cue: step.cue
    };
  });

  return { steps, totalDuration: elapsed, totalWater: water };
}

function formatClock(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return String(mins).padStart(2, '0') + ':' + String(secs).padStart(2, '0');
}

function cToF(c) {
  return Math.round(c * 9 / 5 + 32);
}

if (typeof module !== 'undefined') {
  module.exports = {
    BREW_METHODS,
    BREW_RECIPES,
    BREW_TEXT,
    getRecipeById,
    getRecipesByMethod,
    computeBrewSchedule,
    formatClock,
    cToF
  };
}
