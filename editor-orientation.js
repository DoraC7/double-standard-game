'use strict';

// Each mission gives the goal before revealing the real-world route.
const chapters = [
  {
    name: '認識介面',
    options: ['檔案總管', '搜尋', '原始檔控制', '執行與偵錯', '擴充功能', '終端機', '問題面板', '狀態列'],
    tasks: [
      [0, '我要找到專案裡的檔案', '你剛開啟一個資料夾，想打開裡面的 index.html。', '點活動列的「檔案總管（Explorer）」。要切到另一個專案：檔案 → 開啟資料夾。'],
      [1, '我知道文字，但不知道在哪個檔案', '要找整個專案裡所有寫著「開始遊戲」的地方，不只是目前那一頁。', '用活動列的「搜尋」。Ctrl／⌘+Shift+F 搜全專案；Ctrl／⌘+F 只搜尋目前的編輯器。'],
      [2, '先看看剛改了什麼', '你不想直接提交。想逐個檔案核對新增與刪除的行。', '開「原始檔控制（Source Control）」，點已修改的檔案看差異。檢視差異不會提交或推送。'],
      [3, '想停在某一行看變數', '程式有跑，但結果不對。你要設中斷點，暫停後一步步看。', '用「執行與偵錯（Run and Debug）」。可以先點行號左側設中斷點；是否能直接偵錯取決於語言和專案設定。'],
      [4, '檢查是誰提供了 AI 聊天', '看到一個 Chat，但不知道是 Copilot、Codex 還是其他工具。想先核對安裝來源。', '開「擴充功能（Extensions）」查看已安裝清單與發行者。聊天功能的實際選單還會因代理和版本而變。'],
      [5, '我要自己輸入專案測試指令', 'README 有一條測試指令。先核對指令與所在資料夾，再決定是否執行。', '從「終端機 → 新增終端機」開命令列。開終端機和執行指令是兩件事。'],
      [6, '剛才的紅線是哪裡有問題？', '你想一次看到程式碼編輯器已偵測到的錯誤與警告。', '開「檢視 → 問題（Problems）」。這裡不等於終端機，也不是所有執行錯誤都會出現在這裡。'],
      [7, '目前這個檔案被當成哪種語言？', '副檔名不標準，語法沒有上色。你想檢查目前的語言模式。', '看視窗底部的狀態列。點語言模式（例如 Plain Text）可以切換目前檔案的語言模式。']
    ]
  },
  {
    name: '找設定與捷徑',
    options: ['使用者設定', '工作區設定', '命令選擇區', '快速開啟', '鍵盤快速鍵'],
    tasks: [
      [0, '所有專案的字都想放大', '這是你自己的偏好，不要只改這一個專案。', '開設定 Ctrl／⌘+,，選「使用者（User）」，搜尋 Editor: Font Size。'],
      [1, '只有這個專案不要自動儲存', '其他專案照舊。改之前，你想先看這個專案的設定範圍。', '開設定選「工作區（Workspace）」，搜尋 Files: Auto Save。工作區設定可能存進專案的 .vscode/settings.json，若納入版本控制會一起分享。'],
      [2, '記得命令名稱，但忘了選單位置', '你知道有一個 Toggle Word Wrap，想直接叫出來。', '按 F1 或 Ctrl／⌘+Shift+P 開「命令選擇區」，搜尋 Toggle Word Wrap。'],
      [3, '知道檔名，想立刻打開', '只記得叫 README.md，不想展開一層層資料夾。', '按 Ctrl／⌘+P 開「快速開啟」，輸入檔名。要找命令可先輸入 >，或直接按 F1。'],
      [4, '有兩個指令在搶同一組按鍵', '你想搜尋某個指令綁了什麼，也看看有沒有衝突。', '從管理選單開 Keyboard Shortcuts，搜尋指令或用錄製按鍵功能找綁定。']
    ]
  },
  {
    name: 'AI 工作情境',
    options: ['Plan｜先擬計畫', 'Interactive｜一起做', 'Autopilot｜持續執行', '核對差異與測試', '檢查代理與權限'],
    tasks: [
      [0, '先想清楚，再動手', '你只說「把登入流程改簡單」，連驗收條件都還沒談好。現在不要修改檔案。', '找聊天輸入區的代理選擇器；Copilot 可選 Plan（若有提供）。先要求列假設、步驟與驗收點，核對後再進入實作。Plan 不等於另一個工具權限等級。'],
      [1, '想跟著 AI 一起改一個檔案', '你想看每一輪如何判斷。需要互動，也希望保留該有的核准。', '若代理提供 Interactive，可用它逐輪合作。Copilot 也可用一般 Agent 工作流程搭配 Default Approvals；對話是否互動和某個工具是否要核准不是同一件事。'],
      [2, '在獨立分支跑一段短任務', '只有固定範圍的格式整理和測試，指令已檢查，不接觸帳密、部署或推送。你希望減少逐輪介入。', '若所選 Copilot 環境提供 Autopilot，可用於範圍明確的工作。它可能持續推進並減少提示；先訂停止條件，最後仍要自己檢查。不是所有擴充功能都支援。'],
      [3, 'AI 說完成，不代表交件', '代理剛回報全部完成，但你還沒看改了哪些檔案或測試結果。', '先去原始檔控制看差異，再核對實際測試結果。每個改動都要和原始要求對得上。'],
      [4, '我的選單沒有 Autopilot', '朋友的聊天選單和你的不一樣。你不想為了找名字就把所有核准關掉。', '先核對使用的擴充功能、代理環境、版本與管理政策，再看輸入區附近的模式和核准選單。Interactive、Autopilot、Plan 不一定同時出現在同一個選單。']
    ]
  }
];

const mapRegions = [[1, 1, 1, 1, 1, 4, 4, 5], [0, 0, 0, 0, 0], [3, 3, 3, 1, 3]];
const byId = id => document.getElementById(id);
let chapter = 0;
let question = 0;
let firstTry = 0;
let tried = false;
let finished = false;

function button(label, action) {
  const element = document.createElement('button');
  element.type = 'button';
  element.textContent = label;
  element.addEventListener('click', action);
  return element;
}

function render() {
  const {tasks, options} = chapters[chapter];
  const title = byId('question');
  const next = byId('next');
  const choices = byId('choices');
  choices.replaceChildren();
  byId('feedback').textContent = '';
  byId('progress').textContent = finished ? '本章完成' : '本章第 ' + (question + 1) + '／' + tasks.length + ' 關';
  byId('meter').max = tasks.length;
  byId('meter').value = question;
  next.hidden = !finished;
  byId('map').hidden = finished;
  for (const region of byId('map').children) region.classList.remove('located');
  if (finished) {
    title.textContent = '這章走完了！';
    byId('story').textContent = '第一次就找到：' + firstTry + '／' + tasks.length + '。下方速查可隨時翻閱。';
    next.textContent = chapter === chapters.length - 1 ? '回到第一章' : '開始下一章';
    choices.append(button('再練一次', () => start(chapter)));
    return;
  }
  const [correct, prompt, story, route] = tasks[question];
  title.textContent = prompt;
  byId('story').textContent = story;
  next.textContent = question === tasks.length - 1 ? '看本章結果' : '下一關';
  options.forEach((label, index) => {
    const choice = button(label, () => {
      if (choice.getAttribute('aria-disabled') === 'true') return;
      if (index !== correct) {
        tried = true;
        choice.setAttribute('aria-disabled', 'true');
        choice.classList.add('miss');
        byId('feedback').textContent = '不是這裡。再看一次任務要找的是什麼，換個工具試試。';
        return;
      }
      if (!tried) firstTry++;
      choices.querySelectorAll('button').forEach(item => { item.disabled = true; });
      choice.classList.add('hit');
      byId('map').children[mapRegions[chapter][index]].classList.add('located');
      byId('feedback').textContent = '找到了！' + route;
      byId('meter').value = question + 1;
      next.hidden = false;
      next.focus();
    });
    choices.append(choice);
  });
}

function start(index) {
  chapter = index;
  question = 0;
  firstTry = 0;
  tried = false;
  finished = false;
  [...byId('chapters').children].forEach((item, i) => item.setAttribute('aria-pressed', i === index));
  render();
  byId('question').focus();
}

chapters.forEach(({name, options, tasks}, index) => {
  const tab = button(name, () => start(index));
  tab.setAttribute('aria-pressed', index === 0);
  byId('chapters').append(tab);
  const heading = document.createElement('h3');
  heading.textContent = name;
  const list = document.createElement('dl');
  tasks.forEach(([answer,,,route]) => {
    const term = document.createElement('dt');
    term.textContent = options[answer];
    const definition = document.createElement('dd');
    definition.textContent = route;
    list.append(term, definition);
  });
  byId('reference').append(heading, list);
});

byId('next').addEventListener('click', () => {
  if (finished) {
    start((chapter + 1) % chapters.length);
    return;
  }
  question++;
  tried = false;
  finished = question === chapters[chapter].tasks.length;
  render();
  byId('question').focus();
});
render();
