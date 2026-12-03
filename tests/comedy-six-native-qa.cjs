const{chromium}=require('/home/openclaw/.local/lib/node_modules/openclaw/node_modules/playwright-core');
(async()=>{const b=await chromium.connectOverCDP('http://127.0.0.1:18800'),c=await b.newContext({viewport:{width:360,height:740},hasTouch:true,isMobile:true}),p=await c.newPage(),base=process.argv[2]||'http://127.0.0.1:8778/';
 const start=async id=>{await p.goto(base+id+'.html?native=1');await p.locator('#start').tap();};
 const tap=async(a,v)=>p.locator(`[data-action="${a}"]`+(v===undefined?'':`[data-value="${v}"]`)).tap();
 const key=async(a,v)=>{await p.locator(`[data-action="${a}"]`+(v===undefined?'':`[data-value="${v}"]`)).focus();await p.keyboard.press('Enter');};
 const select=async(a,v)=>p.locator('#input-'+a.replace(':','-')).selectOption(String(v));
 const state=()=>p.evaluate(()=>ComedyGame.snapshot().state);
 await start('dont-press');await p.locator('#big-button').focus();await p.keyboard.press('Space');await key('inspect');await tap('unplug');await tap('dissolve');await tap('archive');if(!(await state()).pass)throw Error('按鈕鍵盤觸控');console.log('dont-press keyboard and emulated touch complete');
 await start('office-goose');await p.keyboard.press('ArrowUp');if((await state()).y!==3)throw Error('鵝方向鍵');await p.locator('#cell-0-3').tap();if((await state()).x!==0)throw Error('鵝點鄰格');await tap('honk');await p.keyboard.press('Escape');if(!await p.locator('#overlay').isVisible())throw Error('暫停');await p.locator('#resume').tap();console.log('office-goose keyboard, adjacent-cell touch and pause passed');
 // Verify the map and every tap target stay on screen together without scroll adjustments.
 const plan=require('./comedy-six-solutions.cjs').goosePlan(require('../comedy-six-engine.js'));
 for(const [width,height] of [[320,568],[393,660],[740,360]]){
  await p.setViewportSize({width,height});await start('office-goose');
  const checkViewport=()=>p.evaluate(()=>{
   const v=visualViewport;
   return [...document.querySelectorAll('.office-grid,.goose-console button')].every(el=>{
    const r=el.getBoundingClientRect();return r.top>=v.offsetTop-.5&&r.left>=v.offsetLeft-.5&&r.bottom<=v.offsetTop+v.height+.5&&r.right<=v.offsetLeft+v.width+.5;
   });
  });
  if(!await checkViewport())throw Error('棋盤和操作未同時顯示 '+width+'×'+height);
  const checkContrast=()=>p.locator('.goose-console button').evaluateAll(buttons=>{
   const luminance=color=>color.match(/\d+/g).slice(0,3).map(Number).map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((total,x,i)=>total+x*[.2126,.7152,.0722][i],0);
   return buttons.length===8&&buttons.every(b=>{
    const style=getComputedStyle(b),a=luminance(style.color),c=luminance(style.backgroundColor);
    return style.opacity==='1'&&(Math.max(a,c)+.05)/(Math.min(a,c)+.05)>=4.5;
   });
  });
  if(!await checkContrast())throw Error('鵝的按鍵文字對比不足');
  for(const action of plan){
   if(!await checkViewport())throw Error('操作中棋盤或按鈕離開畫面');
   await tap(action);
  }
  if(!(await state()).pass||!await p.locator('#round-end').isVisible()||!await p.locator('#next').isHidden())throw Error('單局出口結算');
  if(!await p.locator('#round-end').evaluate(el=>el.getBoundingClientRect().top>=0&&el.getBoundingClientRect().top<visualViewport.height))throw Error('結算未帶入畫面');
  if(!await checkContrast())throw Error('結算後鵝的停用按鍵文字對比不足');
  await p.locator('#retry').tap();if((await state()).tick!==0||!await checkViewport())throw Error('重玩未回到棋盤');
  console.log('office-goose full emulated touch, map/controls, ending and retry:',width,height);
 }
 await p.setViewportSize({width:360,height:740});
 await start('oversize-package');for(const[a,v]of[['box',3],['pad',1],['material',0],['label',2],['lift',1]])await select(a,v);await key('ship');if(!(await state()).pass)throw Error('包裝鍵盤');console.log('oversize-package native selects and keyboard commit passed');
 await start('awkward-elevator');await tap('position',1);if(await p.locator('.position-slot.selected svg').count()!==1)throw Error('人物站位');await key('line',0);await tap('speak');if(!(await state()).mistaken)throw Error('電梯台詞');console.log('awkward-elevator actor, keyboard choice and touch speech passed');
 await start('weird-order');await tap('ask',0);await tap('ask',1);for(const[k,v]of Object.entries({base:0,soup:0,season:1,texture:1}))await select('recipe:'+k,v);await key('serve');if(!(await state()).pass)throw Error('點餐觸控');console.log('weird-order native question/select/serve passed');
 await start('offtopic-press');await tap('card','dinosaur');const range=await p.locator('#input-drama').boundingBox();await p.touchscreen.tap(range.x+range.width*.9,range.y+range.height/2);if((await state()).drama<2)throw Error('滑桿觸控');await key('speak');await tap('open');await tap('card','return');await tap('speak');await tap('card','facts');await key('speak');if(!(await state()).pass)throw Error('記者會觸控');console.log('offtopic-press native touch range and complete recovery passed');
 await p.emulateMedia({reducedMotion:'reduce'});await p.reload();await p.locator('#start').tap();if(await p.locator('#game').isHidden())throw Error('reduced motion');console.log('Reduced-motion setting keeps controls usable; emulation is not a real phone');await c.close();await b.close();
})().catch(e=>{console.error(e);process.exit(1)});
