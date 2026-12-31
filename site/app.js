"use strict";
// A friendly New Year game: each draw is local, and nothing is transmitted.
(() => {
  const fortunes = Object.freeze([
    {type:"大吉", message:"目の前の可能性に、素直に手を伸ばす一年に。", work:"思いついたことを小さく試してみる。", life:"心が弾む予定をひとつ立てる。", luck:"朝の光を浴びる。"},
    {type:"吉", message:"丁寧に積み重ねる日々が、明日をつくる。", work:"できたことを一つずつ書き残す。", life:"大切な人に挨拶を送る。", luck:"新しいノートを開く。"},
    {type:"中吉", message:"焦らず、一歩ずつ。小さな前進を喜ぼう。", work:"気になっていたことを調べてみる。", life:"身のまわりを一か所整える。", luck:"温かい飲み物を味わう。"},
    {type:"小吉", message:"いつもの日常にも、思わぬ楽しみがある。", work:"手近な課題を一つ片づける。", life:"いつもと違う道を散歩する。", luck:"青いものを身につける。"},
    {type:"末吉", message:"ゆっくり芽を出すものもある。今は種をまこう。", work:"次の一歩を小さく決めておく。", life:"予定に余白をつくる。", luck:"好きな本を一頁読む。"},
    {type:"凶", message:"立ち止まることも、大切な前進のひとつ。", work:"無理をせず、誰かに相談してみる。", life:"しっかり休む時間を大切に。", luck:"深呼吸して空を見上げる。"}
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
  const REQUIRED = 4;
  let drawing = false;
  let revealed = false;
  let strokes = 0;
  let gesture = null;
  let keyAnimation = null;

  function setButton(label) {
    button.innerHTML = '<span aria-hidden="true">✦</span> ' + label + ' <span aria-hidden="true">✦</span>';
  }
  function refreshProgress(customText) {
    progress.setAttribute("aria-valuenow", String(strokes));
    [...progress.children].forEach((segment, i) => segment.classList.toggle("is-filled", i < strokes));
    feedback.textContent = customText ?? (strokes === REQUIRED ? "4 / 4 回　手を離してください" : strokes + " / 4 回");
  }
  function addStroke() {
    if (strokes < REQUIRED) {
      strokes += 1;
      refreshProgress();
    }
  }
  function reset() {
    revealed = false;
    strokes = 0;
    instruction.innerHTML = "筒をつかんだまま、上下に4回振ってください。<br>振り終えたら手を離すと、棒が出ます。";
    box.classList.remove("is-revealed", "is-key-shaking");
    paper.classList.remove("revealed");
    result.hidden = true;
    before.hidden = false;
    announcement.textContent = "";
    refreshProgress();
    setButton("1回振る");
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
    document.getElementById("fortune-number").textContent = "第" + ("一二三四五六"[index]) + "番";
    document.getElementById("fortune-value").textContent = item.type;
    document.getElementById("fortune-message").textContent = item.message;
    document.getElementById("fortune-work").textContent = item.work;
    document.getElementById("fortune-life").textContent = item.life;
    document.getElementById("fortune-luck").textContent = item.luck;
    before.hidden = true;
    result.hidden = false;
    paper.classList.remove("revealed");
    if (animate) {
      // Replay just the paper entrance on a deliberate redraw.
      void paper.offsetWidth;
      paper.classList.add("revealed");
    }
    revealed = true;
    strokes = REQUIRED;
    refreshProgress("おみくじが出ました");
    instruction.textContent = "今年のひとことが届きました。";
    setButton("もう一度引く");
    if (announce) {
      announcement.textContent = "おみくじの結果は" + item.type + "です。" + item.message
        + " 学び・仕事。" + item.work + " 暮らし。" + item.life + " 福を呼ぶ一歩。" + item.luck;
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
    if (drawing || revealed || strokes !== REQUIRED) return;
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
    if (strokes >= REQUIRED) return;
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
    if (cancelled) {
      // Interrupted gestures never draw. Start another gesture deliberately.
      strokes = Math.min(strokes, REQUIRED-1);
      refreshProgress();
      return;
    }
    if (strokes === REQUIRED) finishDraw();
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
    addStroke();
    if (strokes === REQUIRED) {
      finishDraw();
      return;
    }
    // An individual button press is exactly one shake, not a shortcut to the result.
    if (!reduceMotion.matches) {
      clearTimeout(keyAnimation);
      box.classList.remove("is-key-shaking");
      void box.getBoundingClientRect();
      box.classList.add("is-key-shaking");
      keyAnimation = setTimeout(() => box.classList.remove("is-key-shaking"), 220);
    }
    setButton("1回振る");
  });
})();
