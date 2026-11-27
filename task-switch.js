(() => {
  "use strict";
  const host = document.querySelector("#task-switch");
  const body = host.querySelector("[data-switch-body]");
  const rounds = [
    {title:"咖啡要等，餐點也在排", main:"咖啡", side:"餐點", work:["寫下咖啡訂單","開機萃取","核對杯標並交杯"], sideWork:"打包並核對餐點", delay:1, due:4, limit:5,
      hint:"開機後再過一格才完成。機器運作時，可以先打包餐點，再切回核對杯標。"},
    {title:"要印標籤，回覆也快截止", main:"寄件", side:"送件回覆", work:["核對收件資料","送印標籤","核對包裹與標籤"], sideWork:"確認版本並送出回覆", delay:1, due:2, limit:6,
      hint:"先保住第 2 格到期的送件回覆。送印後再過一格才好；等它準備好再回來。"},
    {title:"排好匯出與補件", main:"匯出", side:"補件", work:["確認輸出範圍","開始背景匯出","打開檔案驗收"], sideWork:"核對備註並送出補件", delay:2, due:3, limit:6,
      hint:"派出背景匯出前確認範圍；補件到期前交付，別把匯出進度當成檔案已驗收。"}
  ];
  let index, turn, step, sideDone, late, notes, first, best, readyAt, checkpoint;

  function add(tag, copy, parent = body) {
    const n = document.createElement(tag);
    n.textContent = copy;
    parent.append(n);
    return n;
  }
  function button(copy, action, parent = body) {
    const n = add("button", copy, parent);
    n.type = "button";
    n.onclick = action;
    return n;
  }
  function begin() {
    turn = step = 0;
    sideDone = late = checkpoint = false;
    notes = [];
    readyAt = null;
    draw();
  }
  function start() {
    index = 0;
    first = [];
    best = [];
    begin();
  }

  function draw() {
    const r = rounds[index];
    const done = step === r.work.length && sideDone;
    const ended = done || turn >= r.limit;
    body.replaceChildren();
    const h = add("h3", (index + 1) + "／" + rounds.length + "｜" + r.title);
    h.tabIndex = -1;
    add("p", "已用 " + turn + "／" + r.limit + " 格；" + r.side + "須在第 " + r.due + " 格內完成。每次操作用一格，沒有真實倒數。");
    const lanes = add("ul", "");
    add("li", r.main + "｜" + (step === 3 ? "已驗收" : step === 2 && turn < readyAt ? "背景作業中，第 " + readyAt + " 格完成" : "下一步：" + r.work[step]), lanes);
    add("li", r.side + "｜" + (sideDone ? (late ? "已交，逾期" : "已按時交") : (turn >= r.due ? "已過期限，仍可補交" : "待處理")), lanes);
    if (notes.length) {
      const log = add("details", "");
      add("summary", "操作紀錄", log);
      const items = add("ol", "", log);
      notes.forEach(note => add("li", note, items));
    }
    if (ended) {
      const pass = done && !late;
      first[index] ??= pass;
      best[index] = pass || best[index] === true;
      add("p", pass ? "兩件都交付，副線也沒逾期！" : "這輪還沒把兩件事都按條件交付。");
      add("p", (checkpoint ? "切去副線時，主線已在背景處理。" : "試試讓背景工作跑，再去處理另一件。") + r.hint);
      add("p", "本輪首次達標 " + first.filter(Boolean).length + "／3，重練後達標 " + best.filter(Boolean).length + "／3。");
      button("重練本關", begin);
      if (index < rounds.length - 1) button("下一關", () => { index++; begin(); });
      else button("重開三關", start);
    } else {
      const controls = add("div", "");
      controls.className = "daily-actions";
      if (step < 3) button(r.work[step], () => {
        if (step === 2 && turn < readyAt) {
          advance("背景還沒完成，沒有驗收。");
          return;
        }
        if (step === 1) readyAt = turn + 1 + r.delay;
        advance(r.work[step++]);
      }, controls);
      if (!sideDone) button(r.sideWork, () => {
        sideDone = true;
        late = turn + 1 > r.due;
        checkpoint = step === 2;
        advance(r.sideWork);
      }, controls);
      button("等一格，再看狀態", () => advance("等待一格"), controls);
    }
    h.focus();

    function advance(action) {
      turn++;
      notes.push("第 " + turn + " 格：" + action);
      draw();
    }
  }
  host.querySelector("[data-switch-start]").addEventListener("click", event => {
    event.currentTarget.hidden = true;
    body.hidden = false;
    start();
  });
})();
