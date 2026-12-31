"use strict";
import { mountFortuneTie } from "./fortune-tie.mjs?v=tie-rack-history-2027";
// A friendly New Year game: each draw is local, and nothing is transmitted.
(() => {
  // Original fortune texts, with traditional categories and phrasing.
  const categories = Object.freeze([
    ["願望","wish"], ["待人","visitor"], ["失物","lost"], ["旅行","travel"],
    ["商売","business"], ["学問","study"], ["恋愛","love"], ["健康","health"]
  ]);
  const fortunes = Object.freeze([
    {type:"大吉", message:"朝日が雲を払うがごとく、滞りしことも解ける兆しあり。恵み多き時こそ人への礼を忘るるな。", wish:"志を定めて進めば、助けを得る。", visitor:"遠きところより喜ばしき便りあり。", lost:"身近な場所を探せば手がかりあり。", travel:"よし。新しき景色に心を開け。", business:"信用を重んずれば実りあり。", study:"日々の精進が花開く。油断するな。", love:"素直な言葉にて縁深まる。", health:"節度ある暮らしを心がけよ。"},
    {type:"吉", message:"春風の草木を育むように、静かな努力が幸を呼ぶ。急ぐよりも歩みを確かにせよ。", wish:"一つずつ整えれば望みは開ける。", visitor:"少し待てば便りあり。", lost:"物を置きし順を思い返すべし。", travel:"準備を整えて出立すればよし。", business:"堅実な取引を大切にせよ。", study:"基礎を固めるに適した時なり。", love:"日頃の心遣いが縁を育てる。", health:"疲れをためぬよう休息を取れ。"},
    {type:"中吉", message:"潮の満ちる時を待つ船のごとし。先を争わず機を見定めれば、思いがけぬ道がひらく。", wish:"初め難し。策を練り直すとよい。", visitor:"時を経て知らせが届く兆し。", lost:"普段見ぬところを確かめよ。", travel:"近き所より始めれば吉。", business:"欲を張らず、約束を守ること。", study:"分からぬ点を人に尋ねよ。", love:"急がず相手の心を知るべし。", health:"生活の調子を整えるべし。"},
    {type:"小吉", message:"小さき灯も暗き道を照らす。いま持てるものを大切にし、身近な喜びを積み重ねるべし。", wish:"大事より小事を先に成すがよい。", visitor:"折を見てこちらから便りせよ。", lost:"片付けの折に見つかる兆し。", travel:"予定を詰め込まず、余裕を持て。", business:"小さな工夫を重ねよ。", study:"一日の課題を怠らぬこと。", love:"気配りひとつが春を招く。", health:"食事と睡眠をおろそかにするな。"},
    {type:"末吉", message:"霜の下にも春を待つ芽はあり。目先の結果に心乱されず、いまは土を養うように備えよ。", wish:"時を要す。焦らず備えるべし。", visitor:"返事は遅れがち。気を長く持て。", lost:"すぐには見当たらず。改めて探せ。", travel:"無理な日程を避け、頃合いを見よ。", business:"新事は慎重に。今ある仕事を整えよ。", study:"苦手なところより見直すべし。", love:"言葉を選び、時を待つとよい。", health:"無理を重ねず体を休めよ。"},
    {type:"凶", message:"風強き日は帆をたたみ、波の静まるを待つがよい。己を責めず、思慮深き一歩に後の幸あり。", wish:"急いて進めず。手立てを改めよ。", visitor:"すぐには望めず。自ら連絡を取れ。", lost:"見つけにくし。心当たりを順に確かめよ。", travel:"無理をせず、行く先と道を再確認せよ。", business:"見切りで動かず、よく相談するべし。", study:"焦りは禁物。基礎よりやり直せ。", love:"いさかいを避け、互いの話を聞け。", health:"不調を軽んぜず、必要なら助けを求めよ。"}
  ]);
  const key = "utakata:newyear:2027:omikuji:v1";
  const button = document.getElementById("draw-button");
  const paper = document.getElementById("fortune-paper");
  const box = document.querySelector(".fortune-box");
  const before = document.getElementById("fortune-before");
  const result = document.getElementById("fortune-result");
  const announcement = document.getElementById("fortune-announcement");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const progress = document.getElementById("shake-progress");
  const feedback = document.getElementById("shake-feedback");
  const handMotion = box.querySelector(".hand-motion");
  const instruction = document.getElementById("shake-instructions");
  const REQUIRED_ROUND_TRIPS = 4;
  const REQUIRED_STROKES = REQUIRED_ROUND_TRIPS * 2;
  let drawing = false;
  let revealed = false;
  let strokes = 0;
  let gesture = null;
  let keyAnimation = null;
  const tie = mountFortuneTie(document, window);

  // Recorded CC0 wooden-stick and matchbox sound effects from Freesound.
  // The source is bundled locally; loading bytes is silent. AudioContext starts
  // only from a pointerdown or button activation. See the repository SFX notes.
  const soundToggle = document.getElementById("sound-toggle");
  const soundLabel = document.getElementById("sound-toggle-label");
  const soundKey = "utakata:newyear:2027:omikuji:sound";
  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  const soundVolume = 0.64;
  let soundEnabled = true;
  let audioContext = null;
  let audioMaster = null;
  let rattleBuffer = null;
  let stickBuffer = null;
  let assetsPromise = null;
  let decodePromise = null;
  let resumePromise = null;
  let soundEpoch = 0;
  let lastSoundAt = -1;
  const activeWoodSources = new Set();

  try { soundEnabled = sessionStorage.getItem(soundKey) !== "off"; } catch { /* private mode */ }
  if (!AudioContextConstructor) {
    soundEnabled = false;
    soundToggle.disabled = true;
  }

  function updateSoundControl() {
    soundToggle.setAttribute("aria-pressed", String(soundEnabled));
    soundLabel.textContent = AudioContextConstructor ? "効果音：" + (soundEnabled ? "オン" : "オフ") : "効果音：非対応";
  }
  updateSoundControl();

  function loadSoundAssets() {
    if (!assetsPromise) {
      // Fetch only the two compact same-origin WAV files, never an external service.
      assetsPromise = Promise.all(["./media/omikuji-wood-rattle.wav","./media/omikuji-wood-stick.wav"].map(async (path) => {
        const response = await fetch(path);
        if (!response.ok) throw new Error("Effect unavailable");
        return response.arrayBuffer();
      })).catch(() => null);
    }
    return assetsPromise;
  }

  // A silent prefetch avoids the first real shake being delayed by network IO.
  // A persisted mute preference skips prefetch altogether.
  if (soundEnabled) loadSoundAssets();

  function unlockSound() {
    if (!soundEnabled || !AudioContextConstructor) return null;
    try {
      if (!audioContext) {
        audioContext = new AudioContextConstructor();
        audioMaster = audioContext.createGain();
        audioMaster.gain.value = soundVolume;
        audioMaster.connect(audioContext.destination);
        decodePromise = loadSoundAssets().then((assets) => {
          if (!assets) return null;
          return Promise.all(assets.map((bytes) => audioContext.decodeAudioData(bytes.slice(0))));
        }).then((decoded) => {
          if (decoded) [rattleBuffer,stickBuffer] = decoded;
        }).catch(() => {/* Unavailable audio must never prevent a draw. */});
      }
      if (audioContext.state === "running") return Promise.resolve();
      // Must be called synchronously within pointerdown/click for mobile Safari.
      if (!resumePromise) {
        resumePromise = audioContext.resume().catch(() => {}).finally(() => {resumePromise = null;});
      }
      return resumePromise;
    } catch { return null; }
  }

  function playWoodSound(delay = 0, final = false) {
    if (!soundEnabled || !audioContext) return;
    const epoch = soundEpoch;
    const stroke = strokes;
    const schedule = () => {
      if (!soundEnabled || epoch !== soundEpoch || audioContext.state !== "running" || !rattleBuffer || !stickBuffer) return;
      const now = audioContext.currentTime;
      const at = Math.max(now + Math.max(0,delay), lastSoundAt + 0.065);
      // Rate-limit exceptionally rapid gestures instead of building up a sound queue.
      if (at-now > 0.20) return;
      try {
        const node = audioContext.createBufferSource();
        const volume = audioContext.createGain();
        node.buffer = final ? stickBuffer : rattleBuffer;
        // A tiny pitch/pace change makes neighboring wooden contacts feel less repetitive.
        node.playbackRate.value = final ? 1 : [0.96,1.02,0.99,1.05][stroke % 4];
        volume.gain.value = final ? 0.76 : 0.78 + (stroke % 3)*0.07;
        node.connect(volume);
        volume.connect(audioMaster);
        node.onended = () => {
          activeWoodSources.delete(node);
          node.disconnect();
          volume.disconnect();
        };
        node.start(at);
        activeWoodSources.add(node);
        lastSoundAt = at;
      } catch { /* Unsupported or suspended audio never blocks the draw. */ }
    };
    if (audioContext.state === "running" && rattleBuffer && stickBuffer) schedule();
    else Promise.all([decodePromise,resumePromise]).then(schedule);
  }

  soundToggle.addEventListener("click", () => {
    if (!AudioContextConstructor) return;
    soundEnabled = !soundEnabled;
    soundEpoch += 1;
    updateSoundControl();
    try { sessionStorage.setItem(soundKey,soundEnabled ? "on" : "off"); } catch { /* private mode */ }
    if (soundEnabled) {
      unlockSound();
      if (audioMaster && audioContext) audioMaster.gain.setValueAtTime(soundVolume,audioContext.currentTime);
    } else if (audioMaster && audioContext) {
      audioMaster.gain.setValueAtTime(0,audioContext.currentTime);
      // A very quick on/off/on must not revive a queued collision sound.
      for (const source of activeWoodSources) {
        try { source.stop(); } catch { /* already ended */ }
      }
      activeWoodSources.clear();
      lastSoundAt = -1;
    }
  });

  function setButton(label) {
    button.innerHTML = '<span aria-hidden="true">✦</span> ' + label + ' <span aria-hidden="true">✦</span>';
  }
  function refreshProgress(customText) {
    const completed = Math.floor(strokes / 2);
    const half = strokes % 2 !== 0;
    progress.setAttribute("aria-valuenow", String(completed));
    progress.setAttribute("aria-valuetext", completed + " / " + REQUIRED_ROUND_TRIPS + " 往復" + (half ? "、次の往復の片道" : ""));
    [...progress.children].forEach((segment, i) => {
      segment.classList.toggle("is-filled", i < completed);
      segment.classList.toggle("is-half", half && i === completed);
    });
    feedback.textContent = customText ?? (strokes === REQUIRED_STROKES
      ? "4 / 4 往復　手を離してください"
      : completed + " / 4 往復" + (half ? "　反対方向へ" : ""));
  }
  function addStroke(soundDelay = 0) {
    if (strokes < REQUIRED_STROKES) {
      strokes += 1;
      refreshProgress();
      playWoodSound(soundDelay);
    }
  }
  function reset() {
    tie.clear();
    revealed = false;
    strokes = 0;
    instruction.innerHTML = "筒をつかんだまま、上下に4往復してください。<br>4往復してから手を離すと、棒が出ます。";
    box.classList.remove("is-revealed", "is-key-shaking");
    paper.classList.remove("revealed");
    result.hidden = true;
    before.hidden = false;
    announcement.textContent = "";
    refreshProgress();
    setButton("1往復振る");
    try { sessionStorage.removeItem(key); } catch { /* no persistence */ }
  }

  function randomIndex(n) {
    // Rejection sampling avoids modulo bias. A fallback is only for browsers without Web Crypto.
    if (!globalThis.crypto?.getRandomValues) return Math.floor(Math.random() * n);
    const values = new Uint32Array(1);
    const limit = Math.floor(2 ** 32 / n) * n;
    do { globalThis.crypto.getRandomValues(values); } while (values[0] >= limit);
    return values[0] % n;
  }

  function show(index, animate, announce) {
    const item = fortunes[index];
    tie.show(index,item.type);
    document.getElementById("fortune-number").textContent = "第" + ("一二三四五六"[index]) + "番";
    document.getElementById("fortune-value").textContent = item.type;
    document.getElementById("fortune-message").textContent = item.message;
    for (const [label, field] of categories) {
      document.getElementById("fortune-" + field).textContent = item[field];
    }
    before.hidden = true;
    result.hidden = false;
    paper.classList.remove("revealed");
    if (animate) {
      // Replay just the paper entrance on a deliberate redraw.
      void paper.offsetWidth;
      paper.classList.add("revealed");
    }
    revealed = true;
    strokes = REQUIRED_STROKES;
    refreshProgress("おみくじが出ました");
    instruction.textContent = "今年のひとことが届きました。";
    setButton("もう一度引く");
    if (announce) {
      announcement.textContent = "おみくじの結果は" + item.type + "です。" + item.message
        + " " + categories.map(([label, field]) => label + "。" + item[field]).join(" ");
    }
  }

  try {
    const saved = sessionStorage.getItem(key);
    if (saved !== null && /^[0-5]$/.test(saved)) {
      show(Number(saved), false, false);
      box.classList.add("is-revealed");
    }
  } catch { /* Private browsing can restrict session storage. The game still works. */ }

  function finishDraw() {
    if (drawing || revealed || strokes !== REQUIRED_STROKES) return;
    drawing = true;
    button.disabled = true;
    setButton("おみくじを引いています…");
    refreshProgress("棒が出てくるまで、お待ちください");
    paper.setAttribute("aria-busy", "true");
    announcement.textContent = "";
    box.classList.remove("is-revealed", "is-grabbing", "is-key-shaking");
    handMotion.setAttribute("transform", "translate(0 0)");
    box.classList.add("is-drawing");
    setTimeout(() => {
      const index = randomIndex(fortunes.length);
      playWoodSound(0,true);
      try { sessionStorage.setItem(key, String(index)); } catch { /* no persistence needed */ }
      box.classList.remove("is-drawing");
      box.classList.add("is-revealed");
      paper.removeAttribute("aria-busy");
      show(index, !reduceMotion.matches, true);
      button.disabled = false;
      drawing = false;
      // Let the completed stick remain in view briefly before moving to the result.
      if (paper.getBoundingClientRect().top > window.innerHeight - 90) {
        setTimeout(() => {
          if (revealed && paper.getBoundingClientRect().top > window.innerHeight - 90) {
            paper.scrollIntoView({behavior:reduceMotion.matches ? "instant" : "smooth",block:"nearest"});
          }
        }, reduceMotion.matches ? 0 : 350);
      }
    }, reduceMotion.matches ? 0 : 1100);
  }

  box.addEventListener("pointerdown", (event) => {
    if (drawing || revealed || gesture || !event.isPrimary || (event.pointerType === "mouse" && event.button !== 0)) return;
    // Unlock audio from the gesture, without making sound until a stroke is accepted.
    unlockSound();
    // The drag mode requires four round trips during the same pointer capture.
    strokes = 0;
    refreshProgress();
    const scale = box.getBoundingClientRect().width / 290;
    gesture = {id:event.pointerId,start:event.clientY,extreme:event.clientY,direction:0,threshold:Math.max(14,25*scale),scale};
    box.setPointerCapture(event.pointerId);
    box.classList.add("is-grabbing");
    event.preventDefault();
  });
  box.addEventListener("pointermove", (event) => {
    if (!gesture || gesture.id !== event.pointerId) return;
    const y = event.clientY;
    const offset = Math.max(-40,Math.min(40,(y-gesture.start)/gesture.scale));
    if (!reduceMotion.matches) handMotion.setAttribute("transform", "translate(0 " + offset + ")");
    if (strokes >= REQUIRED_STROKES) return;
    const distance = y - gesture.extreme;
    if (gesture.direction === 0) {
      if (Math.abs(distance) >= gesture.threshold) {
        gesture.direction = Math.sign(distance);
        gesture.extreme = y;
        addStroke();
      }
    } else if (Math.sign(distance) === gesture.direction) {
      // Track the current extreme: jitter inside a stroke does not add progress.
      gesture.extreme = y;
    } else if (Math.abs(distance) >= gesture.threshold) {
      gesture.direction = Math.sign(distance);
      gesture.extreme = y;
      addStroke();
    }
  });

  function endGesture(event, cancelled) {
    if (!gesture || gesture.id !== event.pointerId) return;
    const id = gesture.id;
    gesture = null;
    box.classList.remove("is-grabbing");
    handMotion.setAttribute("transform", "translate(0 0)");
    if (box.hasPointerCapture(id)) box.releasePointerCapture(id);
    if (cancelled || strokes !== REQUIRED_STROKES) {
      // Releasing early or losing capture cannot complete a draw.
      const interrupted = strokes > 0;
      strokes = 0;
      refreshProgress(interrupted ? "手を離しました。もう一度4往復してください。" : undefined);
      return;
    }
    finishDraw();
  }
  box.addEventListener("pointerup", (event) => endGesture(event, false));
  box.addEventListener("pointercancel", (event) => endGesture(event, true));
  box.addEventListener("lostpointercapture", (event) => endGesture(event, true));

  button.addEventListener("click", () => {
    if (drawing || gesture) return;
    if (revealed) {
      reset();
      return;
    }
    // A keyboard / tap activation represents one complete up-and-down round trip.
    unlockSound();
    addStroke();
    addStroke(0.105);
    if (strokes === REQUIRED_STROKES) {
      finishDraw();
      return;
    }
    // An individual button press is exactly one round trip, not a shortcut to the result.
    if (!reduceMotion.matches) {
      clearTimeout(keyAnimation);
      box.classList.remove("is-key-shaking");
      void box.getBoundingClientRect();
      box.classList.add("is-key-shaking");
      keyAnimation = setTimeout(() => box.classList.remove("is-key-shaking"), 380);
    }
    setButton("1往復振る");
  });
})();
