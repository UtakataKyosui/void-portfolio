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
  let drawing = false;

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
    button.innerHTML = '<span aria-hidden="true">✦</span> もう一度引く <span aria-hidden="true">✦</span>';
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

  button.addEventListener("click", () => {
    if (drawing) return;
    drawing = true;
    button.disabled = true;
    button.textContent = "おみくじを引いています…";
    paper.setAttribute("aria-busy", "true");
    announcement.textContent = "";
    box.classList.remove("is-revealed");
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
      if (paper.getBoundingClientRect().top > window.innerHeight - 90) {
        paper.scrollIntoView({behavior:reduceMotion.matches ? "instant" : "smooth",block:"nearest"});
      }
    }, reduceMotion.matches ? 0 : 1920);
  });
})();
