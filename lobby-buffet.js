export const sky='#29182a',floor='#332335',accent='#ffdc91',pad=12;
export const cues=[[7,1.5,'flame'],[7,4.6,'plate'],[10,7.2,'lid']];
function dish(a,type,x,y,s){
  const {at,oval,box,path}=a;
  at(x,y,s,()=>{
    oval('#513a3a77',0,4,49,15);oval('#ffeed8',0,0,48,14);oval('#dbc7af',0,0,39,10);
    if(type===0){
      oval('#6b3020',0,-5,32,11,-.05);oval('#bd5831',0,-9,30,10);
      for(let j=-2;j<=2;j++)path('#713324',[j*9-5,-15,j*9+4,-3],3);
      oval('#ffe082',-7,-13,7,4);
    }else if(type===1){
      for(const k of [-1,1]){
        for(let i=0;i<4;i++)path('#d94920',[k*10,-6,k*(21+i*4),-10+i*4,k*(24+i*4),1+i*2],3);
        path('#f16823',[k*13,-11,k*29,-23],6);oval('#fb5522',k*31,-24,9,6);
        path('#812e1b',[k*36,-29,k*31,-25],2);
      }
      oval('#fd612d',0,-10,18,12);oval('#ffb049',0,-13,14,6);
      for(let i of [-6,6])oval('#422b30',i,-20,2);
    }else if(type===2){
      for(let i=-1;i<=1;i++){
        box('#fff4b2',i*22-10,-21,20,22,3);box('#5d2827',i*22-10,-16,20,6);
        box('#733032',i*22-10,-23,20,6,3);oval('#ff3245',i*22,-27,5,6);
      }
    }else{
      for(let i=-1;i<=1;i++){
        box('#fff7df',i*22-10,-10,20,12,5);
        box(i?'#ff7c47':'#b73441',i*22-12,-17,24,11,4);
        for(let j=0;j<3;j++)path('#ffd49c',[i*22-5+j*5,-16,i*22-9+j*5,-10],1);
      }
    }
    for(let i=0;i<5;i++)oval('#70a637',-33+i*3,-6+4*Math.sin(i),6,3,i);
  });
}
const counters=[],plates=[];
export function back(a,q){
  const {box,path,oval,text,glow,grad,rand}=a;
  plates[q]=a.layer(132,72,()=>dish(a,q,66,46,1.26));
  counters[q]=a.layer(640,108,()=>{
    a.ctx().translate(0,-300);
    box(grad(312,90,'#bd8455','#58362b','#30212b'),0,312,640,96);
    box('#ffca85',0,314,640,3);
    for(let j=0;j<4;j++)dish(a,(q+[3,0,0,2][j])%4,90+j*124,373,.93);
    if(!q){
      box('#181a27',250,309,183,34,6);
      for(let i=0;i<15;i++)path('#685658',[254+i*11,340,267+i*11,311],2);
    }else if(q>1){
      for(let i=0;i<4;i++)dish(a,q,191+i*88,330,.77);
    }
    for(let i=0;i<7;i++)oval(i%2?'#b4a8a5':'#f9eddd',563,350-4*i,41,8);
  });
  box(grad(0,680,sky,'#7b4938','#e0965b','#7b4836',floor),0,0,640,680);
  for(let i=0;i<16;i++)box('#402737',i*40,70,37,259);
  for(const y of [98,116,213,286,307]){
    box('#2d2130',0,y,640,8);box('#ffc977',0,y+7,640,2);
  }
  for(let i=0;i<22;i++){
    const x=i*29+5,col=['#587b56','#aa5738','#d29544'][i%3];
    box(col,x,250,16,35,4);box(col,x+4,237,8,19);box('#ffe6b3',x,259,16,15);
    for(let j=0;j<5;j++)oval('#ffe9ca',x,205-j*4,13,2.5);
  }
  box('#1c2632',176,131,288,68,8);
  text('#ffdaa1',['炙燒牛排','現流海鮮','甜點工房','握壽司'][q],320,155,26);
  text('#edaf6d',['FIRE   &   SALT','ON   ICE','PÂTISSERIE','SUSHI   BAR'][q],320,183,13);
  for(const x of [80,560]){
    box('#28172d',x-2,0,4,155);path('#ca8150',[x-13,125,x+13,125,x+40,166,x-40,166]);
    oval('#fff4ca',x,165,40,6);glow('#ffb94999',x,176,94);
  }
  box('#2e2430',0,311,640,145);box('#cd945f',0,413,640,4);
  for(let i=0;i<53;i++)box('#754b36',i*12,421,4,34);
  for(let i=0;i<8;i++)path('#ffdfab40',[i*80,456,i*130-180,680],2);
}
export function live(a,q,t,left,right){
  const {box,oval,path,grad,person,glow,at}=a;
  if(left<358&&right>217)person(268,377,1.02,'#fff3d9',q+1,t,'chef');
  if(left<182&&right>69)person(109+7*Math.sin(t*.77+q),372,.85,'#f4b569',3,t+q,'point');
  if(left<540&&right>440)person(493,374,.9,'#6ac4b8',0,t,'',true);
  counters[q](0,300);
  if(right<41||left>461)return;
  if(!q){
    const fire=Math.max(0,1-Math.abs(t%7-2)*1.5);
    if(fire)glow('#ff9e00aa',360,314,112*fire);
    for(let i=0;i<12;i++){
      const x=289+i*9,h=(9+fire*89)*(.76+.24*Math.sin(t*15+i*1.36));
      path(i%2?'#ff6618ef':'#ffd040ef',[x-8,329,x-4,311-h*.2,x+Math.sin(i+t*10)*9,320-h,x+9,329]);
    }
    oval('#672723',351,325,30,9);oval('#b2592c',351,322,27,8);
    for(let j=-2;j<=2;j++)path('#73342b',[j*9+345,318,j*9+353,326],2);
  }else if(q===1){
    const lift=Math.min(1,Math.max(0,Math.sin((t-7.2)*Math.PI/5)*4));
    at(320,364-lift*58,1,()=>{
      oval('#a5c7cb',0,0,54,29);box('#9ab1b8',-54,-3,108,20,5);oval('#fff2d2',-18,-12,16,6,-.4);box('#ebaf63',-8,-34,16,9,4);
    });
  }
  if(!q||q===3)for(let i=0;i<10;i++){
    const u=(t*.56+i*.27)%1;
    oval('rgba(255,243,218,'+(.2*(1-u))+')',358+24*Math.sin(i*3+u*2),312-u*78,3+u*11,7+u*8);
  }
  // Carry one plate in, set it on the counter, then pick it up and exit.
  const phase=(t+q*1.23)%7;
  const ramp=v=>{v=Math.min(1,Math.max(0,v));return v*v*(3-2*v)};
  const out=ramp((phase-4.6)/1.63),enter=ramp(phase/1.48);
  const hand=157+41*enter+127*out;
  const drop=(1-enter+out)*318;
  const grip=ramp((phase-1.43)/.58)-ramp((phase-3.9)/.7);
  oval('#190e2170',hand,412+drop,60,7);
  if(drop<310)at(0,drop-15,1,()=>{
    at(-grip*82,grip*184,1,()=>{
      path('#366b75',[hand-88,714,hand-38,473],46);
      path('#d99666',[hand-38,457,hand-6,432,hand+23,432],25);
    });
    plates[q](hand-66,379);
    if(grip<.24)oval('#f2b680',hand-40-40*grip,437+grip*44,15,6,-.36);
  });
  if(!q){
    const heat=Math.max(0,1-Math.abs(t%7-2)*1.55);
    if(heat)for(let j=0;j<16;j++){
      const age=(t*2.4+j*.67)%1;
      oval('#ffe597',295+j*6+13*age*Math.sin(j*3),315-heat*age*(55+5*j),1.5*(1-age),3*(1-age));
    }
  }
}
