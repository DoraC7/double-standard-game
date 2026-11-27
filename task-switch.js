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
  rounds.push(
    {title:"出餐前插進一張過敏單",main:"餐盒",side:"餐具",work:["確認原訂單","啟動備餐","核對內容再出餐"],sideWork:"備好餐具",delay:2,due:4,limit:7,
      event:{at:2,due:3,task:"確認過敏資訊並通知廚房"},hint:"過敏訊息有更短的期限，不能照原本順序一路做下去。"},
    {title:"送印時發現附件缺頁",main:"資料包",side:"進度回覆",work:["盤點資料","送印資料包","清點頁數並交件"],sideWork:"回報目前進度",delay:2,due:4,limit:7,
      event:{at:2,due:3,task:"補上缺頁並重新送印",rework:true},hint:"重新送印會重算等待格數；舊版本好了也不能驗收。"},
    {title:"會議快開始，投影片還在轉檔",main:"簡報",side:"議程",work:["選定簡報版本","開始轉檔","確認畫面並交付"],sideWork:"發出議程",delay:2,due:3,limit:6,
      event:{at:1,due:2,task:"回覆更換會議室的通知",optional:true},hint:"換教室已由主持人統一通知。副線快到期，先保住議程。"},
    {title:"訪客已到，名牌不能貼錯",main:"名牌",side:"訪客登記",work:["核對姓名","送印名牌","比對姓名與名牌"],sideWork:"請訪客確認登記資料",delay:1,due:2,limit:6,
      event:{at:2,due:4,task:"確認來訪對象後通知接待人"},hint:"先處理兩格內的登記，再安排接待通知與列印。"},
    {title:"主檔驗收優先，封面可以晚一點",main:"上傳包",side:"封面美化",work:["核對交付清單","背景壓縮","解壓抽查後交付"],sideWork:"美化封面",delay:2,due:2,limit:6,
      event:{at:2,due:4,task:"補上必交的檔案說明"},canDefer:true,hint:"封面不影響驗收。可先約定稍後補做，把格數留給必交的檔案說明。"},
    {title:"圖片在跑，需求卻改了",main:"圖片",side:"交接備註",work:["確認尺寸","開始轉圖","開圖核對尺寸"],sideWork:"交付交接備註",delay:2,due:4,limit:7,
      event:{at:2,due:3,task:"依新尺寸重新轉圖",rework:true},hint:"尺寸變了，先切換到正確版本，再趁重新轉圖寫交接。"},
    {title:"查詢還沒回，別答應未知結果",main:"庫存查詢",side:"收件確認",work:["確認品項","送出庫存查詢","核對結果並答覆"],sideWork:"回覆已收到需求",delay:3,due:4,limit:6,
      event:{at:3,due:5,task:"回覆可確認結果的時間"},hint:"先答覆可確定的時間，不把查詢中的資訊說成有貨。"},
    {title:"兩件都急，還有一件只想催你",main:"交付檔",side:"交付通知",work:["核對最終版本","背景處理檔案","驗收檔案並交付"],sideWork:"先發出交付時程",delay:2,due:2,limit:6,
      event:{at:2,due:3,task:"立刻重回一次已回覆的催件訊息",optional:true},hint:"已經交代時程；重回訊息不是交付。把剩下的格數留給背景處理和驗收。"},
    {title:"閉店前的最後交班",main:"結算",side:"待辦整理",work:["核對收據","執行背景結算","比對結算後交班"],sideWork:"整理非急件待辦",delay:3,due:4,limit:6,
      event:{at:2,due:3,task:"標記一筆待核對的差額"},canDefer:true,hint:"差額必須先留痕；非急件可以約定交班後再整理，不能默默忘掉。"}
  );
  let index, turn, step, sideDone, late, notes, first, best, readyAt, checkpoint, interruptAt, deferred;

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
    readyAt = interruptAt = null;
    deferred = false;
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
    const sideCost = r.canDefer ? 2 : 1;
    const event = r.event;
    const visibleEvent = event && turn >= event.at;
    const eventDone = !event || event.optional || interruptAt !== null;
    const done = step === r.work.length && sideDone && eventDone;
    const ended = done || turn >= r.limit;
    body.replaceChildren();
    const h = add("h3", (index + 1) + "／" + rounds.length + "｜" + r.title);
    h.tabIndex = -1;
    add("p", "已用 " + turn + "／" + r.limit + " 格；" + r.side + "須在第 " + r.due + " 格內完成。沒有真實倒數。"+(r.canDefer ? "執行副線用兩格，約定延後只用一格。" : "每次操作用一格。"));
    const lanes = add("ul", "");
    add("li", r.main + "｜" + (step === 3 ? "已驗收" : step === 2 && turn < readyAt ? "背景作業中，第 " + readyAt + " 格完成" : "下一步：" + r.work[step]), lanes);
    add("li", r.side + "｜" + (sideDone ? (deferred ? "已約定延後" : late ? "已交，逾期" : "已按時交") : (turn >= r.due ? "已過期限，仍可補交" : "待處理")), lanes);
    if (visibleEvent) add("li", (event.optional ? "可延後的插單" : "必處理插單，第 "+event.due+" 格到期") + "｜" + event.task + (interruptAt === null ? "" : "（已處理）"), lanes);
    if (notes.length) {
      const log = add("details", "");
      add("summary", "操作紀錄", log);
      const items = add("ol", "", log);
      notes.forEach(note => add("li", note, items));
    }
    if (ended) {
      const pass = done && !late && (!event || event.optional || interruptAt <= event.due);
      first[index] ??= pass;
      best[index] = pass || best[index] === true;
      add("p", pass ? "關鍵任務按時完成！" : "這輪未完成所有必要任務，或有任務逾期。");
      add("p", (checkpoint ? "切去副線時，主線已在背景處理。" : "試試讓背景工作跑，再去處理另一件。") + r.hint);
      add("p", "本輪首次達標 " + first.filter(Boolean).length + "／"+rounds.length+"，目前最佳達標 " + best.filter(Boolean).length + "／"+rounds.length+"。");
      button("重練本關", begin);
      if (index < rounds.length - 1) button("下一關", () => { index++; begin(); });
      else button("重開全部", start);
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
      if (!sideDone && turn + sideCost <= r.limit) button(r.sideWork, () => {
        sideDone = true;
        late = turn + sideCost > r.due;
        checkpoint = step === 2;
        advance(r.sideWork, sideCost);
      }, controls);
      if (r.canDefer && !sideDone) button("約定交班後再做："+r.side, () => {
        sideDone = deferred = true;
        late = turn + 1 > r.due;
        advance("已留下後續安排："+r.side);
      }, controls);
      if (visibleEvent && interruptAt === null) button(event.task, () => {
        interruptAt = turn + 1;
        if (event.rework && step >= 2) {
          step = 2;
          readyAt = interruptAt + r.delay;
        }
        advance(event.task);
      }, controls);
      button("等一格，再看狀態", () => advance("等待一格"), controls);
    }
    h.focus();

    function advance(action, cost = 1) {
      turn += cost;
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
