"use strict";

const playbooks = {
  everyday: [
    ["限時結帳", "特價倒數剩一分鐘，手已經放在結帳鍵。","先看購物清單與含運價格","清單沒這項，含運又超出預算。","先結帳，再想需不需要","先存清單，明天按需求和預算重看","倒數是促銷條件，不是你的需求。"],
    ["訊息還沒回", "對方已讀，你想再連發三則。","先核對約定和訊息","你們沒約即時回覆；但明天下午前需要答案。","連發訊息要求立刻回覆","留下明早一次追問，寫清楚需要答案的時間","把不確定的等待改成有下一步的等待。"],
    ["下載停在 99%", "安裝進度停住，你想連按重新啟動。","先查狀態，不重複送指令","狀態顯示正在驗證檔案；沒有錯誤提示。","連按重啟，讓它快一點","先等驗證；若顯示錯誤再依訊息排查","有動作不代表有進展。驗證中與失敗要分開。"],
    ["不能只等的期限", "你想等對方回覆再交件，但期限快到了。","先核對截止時間和手邊的版本","10 分鐘後截止，已核對的版本可以先交；對方的補充不是必需。","沒有回覆就一直等","在期限前先交已核對的版本，另註明可補充的項目","耐心不是一律等。條件已齊備且有期限時，就採取可行的下一步。"]
  ],
  road: [
    ["後車按喇叭", "你開車準備右轉。後車催促，同行乘客也說快走。","先減速確認行穿線","有行人正在穿越你要轉入的道路。","先轉過去，不要擋到後車","停在行穿線前禮讓，等行人通過並確認安全再轉","催促不能取代停讓。再確認後才轉，不靠後車替你判斷。"],
    ["公車旁看不清", "你走到行穿線旁，公車車身擋住一側視線。朋友已經往前。","先在安全處停下觀察","公車移開前看不到後方；移開後仍要確認號誌和來車。","跟著朋友走，公車會替我擋車","先等視線恢復，再依號誌確認各方向安全","看不到來車，就不能把沒看見當作沒車。"],
    ["大貨車的空隙", "你騎機車等紅燈，旁邊大貨車打右方向燈。右側看起來還有空間。","先辨認對方動向","車輪開始轉向；車身旁正是視線死角及後輪可能掃過的範圍。","加速鑽過貨車右側","不鑽車側，保持安全距離，等大車轉完再重新確認","內輪差讓後輪的路徑比前輪更靠內側。眼前有空隙不等於可以通行。"],
    ["該走的時候", "你在路口準備轉彎，剛才有行人通過。","重新看行穿線和轉入方向","行人已完全通過，號誌仍允許，視線清楚、轉入車道有空間。","為了追上綠燈而急踩油門","確認安全後平順通過，持續注意周遭","安全不是一直停。確認條件滿足，再正常前進，不為了把時間追回來而急加速。"]
  ]
};

function mountPauseDecisions(host) {
  const cases = playbooks[host.dataset.pauseDecisions];
  if (!cases) return;
  const topic = host.dataset.pauseDecisions;
  const badge = topic === "road" ? "安全判斷" : "穩住一步";
  const body = host.querySelector("[data-drill]");
  let index = 0;
  let first = [];
  let latest = [];
  let rushed = false;
  let observed = false;

  function add(tag, copy, parent = body) {
    const element = document.createElement(tag);
    element.textContent = copy;
    parent.append(element);
    return element;
  }

  function choice(copy, action) {
    const button = add("button", copy);
    button.type = "button";
    button.onclick = action;
    return button;
  }

  function restart() {
    index = 0;
    first = [];
    latest = [];
    begin();
  }

  function begin() {
    rushed = observed = false;
    draw();
  }

  function draw() {
    const [title, story, inspect, clue, shortcut, safe, explanation] = cases[index];
    body.replaceChildren();
    const heading = add("h3", (index+1) + "／" + cases.length + "｜" + title);
    heading.tabIndex = -1;
    add("p", story);
    if (rushed) add("p", "你想立刻行動，但關鍵條件還沒核對。這次先把選擇停在模擬裡，再回頭找線索。");
    if (observed) {
      add("p", "觀察結果：" + clue);
      const answers = index % 2 ? [[safe,true],[shortcut,false]] : [[shortcut,false],[safe,true]];
      answers.forEach(([label,pass])=>choice(label,()=>finish(pass)));
    } else {
      choice(inspect, ()=>{ observed=true; draw(); });
      if (!rushed) choice("不查，直接行動", ()=>{ rushed=true; draw(); });
    }
    heading.focus();

    function finish(pass) {
      const earns = pass && !rushed;
      first[index] ??= earns;
      latest[index] = earns;
      body.replaceChildren();
      const result = add("h3", earns ? "獲得「"+badge+"」" : "這一題可以再練");
      result.tabIndex=-1;
      add("p", pass ? explanation : "這個做法忽略了剛看到的條件。" + explanation);
      add("p", "線索：" + clue);
      if (rushed && pass) add("p", "你後來改選了有依據的做法。下次試著一開始就先看。");
      add("p", "首次取得 "+first.filter(Boolean).length+"／"+cases.length+"；最近取得 "+latest.filter(Boolean).length+"／"+cases.length+"。");
      choice("重練此題",begin);
      if (index < cases.length-1) choice("下一題",()=>{index++;begin();});
      else add("p","本輪完成。挑一題，用自己的話說出：我為什麼想急著動？什麼條件出現才該動？");
      choice("重開一輪",restart);
      result.focus();
    }
  }

  host.querySelector("[data-drill-start]").addEventListener("click",event=>{
    event.currentTarget.hidden=true;
    body.hidden=false;
    restart();
  });
}

document.querySelectorAll("[data-pause-decisions]").forEach(mountPauseDecisions);
