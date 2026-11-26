"use strict";

function startMission(index) {
  state = {mission:index, seen:[], feedback:"", result:null};
  renderMission();
}

function renderMission() {
  const index = state.mission;
  const m = swapMissions[index];
  home.hidden = false;
  app.replaceChildren();
  node("p", m.level + " · " + (index+1) + "/" + swapMissions.length, "eyebrow");
  node("h1", m.title);
  const p = node("section", "", "panel");
  node("p", m.brief, "", p);
  if (state.result) {
    const {kind, explanation, evidence} = state.result;
    node("h2", kind === "safe" ? (evidence ? "獲得徽章｜"+m.badge : "方向對了，還差證據") :
      (kind === "partial" ? "有保護到一部分" : "風險事件觸發"), "", p);
    node("p", explanation, "note", p);
    if (kind === "safe" && !evidence) node("p", "你沒先查「"+m.clues[m.required][0]+"」；重練一次，試著用文件支持你的判斷。", "quote", p);
    node("h3", "下一步可以做什麼？", "", p);
    node("p", m.move, "", p);
    const review = node("details", "", "", p);
    node("summary", "復盤：查看全部線索", "", review);
    for (const [label, clue] of m.clues) node("p", label+"："+clue, "", review);
    const actions = node("div","","actions",p);
    button(index+1 < swapMissions.length ? "下一案 →" : "進入談判演練 →",
      () => index+1 < swapMissions.length ? startMission(index+1) : start(0), actions, true);
    button("重練此案", () => startMission(index), actions);
    button("開啟實戰工作台", showToolbox, actions);
    focusHeading();
    return;
  }
  node("h2", "查證機會 "+(2-state.seen.length)+"／2", "", p);
  const clues = node("div", "", "choices", p);
  m.clues.forEach(([label, clue], i)=>{
    const read = state.seen.includes(i);
    const b = button((read ? "已查｜" : "查｜")+label, ()=>{
      state.seen.push(i);
      state.feedback=clue;
      renderMission();
      app.querySelector("#mission-evidence").focus();
    }, clues);
    b.disabled=read || state.seen.length===2;
  });
  if (state.feedback) {
    const box = node("div", "", "note", p);
    box.id="mission-evidence";
    box.tabIndex=-1;
    state.seen.forEach(i=>node("p",m.clues[i][0]+"："+m.clues[i][1],"",box));
  }
  node("h3", "你要採取哪個行動？", "", p);
  const actions=node("div","","choices",p);
  m.choices.forEach(([label, kind, explanation])=>button(label,()=>{
    const evidence = m.required === undefined || state.seen.includes(m.required);
    state.result={kind,explanation,evidence};
    const won=kind === "safe" && evidence;
    missionRecords[index]={last:kind, won:won || !!missionRecords[index]?.won};
    renderMission();
  },actions));
  focusHeading();
}

const worksheetChecklist = [
  "舊案：契約與附件、已繳收據、下一期款日、違約與通知條款。",
  "新案：含／不含車位的報價、主建物面積、付款表、融資條件、訂購單的退訂與退費約定。",
  "談判：確認有權窗口；準備一份較高淨退方案、一份較快到帳方案。只提自己都能接受的條件。",
  "簽前：確認簽約方、擬扣項目、淨額、分期各筆日期、解約生效、剩餘款項、逾期安排、放棄權利的範圍及時點。",
  "談不成：先核對原約期限；保留舊案、延後新案，或帶資料找消保／法律專業。不要把尚未核准的讓與或未入帳款項算成已取得。"
];

const openingScript = "您好，我想了解雙方合意解約的可能性。請提供有權核定的窗口，以及已繳款、各項擬扣金額與依據、實退淨額、付款日期和解約草案。我希望比較較高淨退和較早到帳兩種方案；確認書面前，這封訊息只是詢問，不表示同意任何扣款或免除權利。";

function showToolbox() {
  state = {toolbox:true};
  home.hidden=false;
  app.replaceChildren();
  node("h1","換屋實戰工作台");
  node("p","先確認新房是不是真的更適合，再算舊案還沒退出時，最缺錢的那一天。輸入只留在此頁，不上傳、不保存；離開即清空。", "muted");
  const p=node("section","","panel");
  node("h2","雙案現金流壓力測試","",p);
  node("p","請用萬元填寫，以今天為第 0 天。只填每案最近一筆必付款；這是短期試算，不是完整預算。不知道的金額先查，不要拿 0 當成沒有義務。","",p);
  const form=node("form","","",p);
  const inputs=node("div","","terms cash-inputs",form);
  const fields=[
    ["手上可動用現金（萬）",70,false],["想保留的安全預備金（萬）",15,false],
    ["舊案下一筆付款（萬）",25,false],["舊案付款在第幾天",7,true],
    ["新案下一筆付款（萬）",50,false],["新案付款在第幾天",10,true],
    ["預期淨退款（萬；沒有則填 0）",60,false],["預期退款在第幾天（未知可留空）",30,true]
  ].map(([label, sample, day],i)=>{
    const row=node("label",label,"",inputs);
    const input=node("input","","",row);
    input.type="number";
    input.min=0;
    input.max=day?3650:100000;
    input.step=day?1:"0.01";
    input.inputMode=day?"numeric":"decimal";
    input.required=i<7;
    return {input,sample};
  });
  const actions=node("div","","actions",form);
  const compute=node("button","試算兩種情境","primary",actions);
  compute.type="submit";
  button("帶入虛構範例",()=>{fields.forEach(({input,sample})=>input.value=sample);form.requestSubmit();},actions);
  const output=node("section","","note",p);
  output.hidden=true;
  output.setAttribute("aria-live","polite");
  const txt=new Intl.NumberFormat("zh-TW",{maximumFractionDigits:2});
  const money=cents=>txt.format(cents/100)+" 萬";
  const formatChange=cents=>(cents<0?"−":"＋")+money(Math.abs(cents));
  form.addEventListener("input",()=>{output.hidden=true;});
  form.addEventListener("submit",event=>{
    event.preventDefault();
    const [cash,reserve,oldPay,oldDay,newPay,newDay,refund,refundDay]=fields.map(({input})=>input.valueAsNumber);
    const cents=n=>Math.round(n*100);
    const outgoing=[[oldDay,-cents(oldPay),"舊案付款"],[newDay,-cents(newPay),"新案付款"]];
    const usableRefund=refund>0 && Number.isFinite(refundDay);
    let worstToCover=0;
    output.hidden=false;
    output.replaceChildren();
    for(const [label,include] of [["壓力情境｜退款未到，兩案照付",false],["假設情境｜退款按填寫日到帳",true]]){
      node("h3",label,"",output);
      if(include && refund>0 && !usableRefund){
        node("p","沒填退款日，不能把這筆收入排到付款之前。","",output);
        continue;
      }
      const ledger=[...outgoing,...(include && usableRefund?[[refundDay,cents(refund),"假設退款"]]:[])];
      ledger.sort((a,b)=>a[0]-b[0] || a[1]-b[1]);
      let balance=cents(cash);
      const safety=cents(reserve);
      let worst=balance;
      let firstGap=balance<safety ? 0 : null;
      const list=node("ul","","",output);
      for(const [day,delta,name] of ledger) {
        balance+=delta;
        worst=Math.min(worst,balance);
        if(firstGap===null && balance<safety) firstGap=day;
        node("li","第 "+day+" 天｜"+name+" "+formatChange(delta)+" → 餘 "+money(balance),"",list);
      }
      const deficit=Math.max(0,safety-worst);
      if(!include) worstToCover=deficit;
      node("p",firstGap===null?"未跌破預備金（限已列款項）。":"第 "+firstGap+" 天首次跌破預備金；最低點比安全線少 "+money(deficit)+"。","",output);
    }
    node("p",worstToCover>0?"先談付款時點或減少承諾；不要用未到帳款項補洞。":"仍要確認金額、期限和是否另有款項；沒有缺口不表示可以直接簽約。","",output);
    node("p","同日先扣款再計退款；若退款已確實入帳，應更新手上現金，避免重複計入。","muted",output);
  });
  const checklist=node("section","","panel");
  node("h2","談判前、簽字前：兩張合約一起查","",checklist);
  const items=node("ul","","",checklist);
  worksheetChecklist.forEach(item=>node("li",item,"",items));
  const script=node("details","","",checklist);
  node("summary","可修改的詢問開場（不會自動傳送）","",script);
  node("p",openingScript,"quote",script);
  button("下載談判清單與開場",()=>downloadText("presale-negotiation-checklist.txt",["換屋談判工作單","保留舊案／談舊案退出／延後或放棄新案：各寫下成本、最早付款日、不確定事項。",...worksheetChecklist,"","詢問範例",openingScript].join("\n")),node("div","","actions",checklist),true);
  focusHeading();
}
