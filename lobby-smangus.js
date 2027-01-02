// A compressed scenic tour, not a geographically continuous viewpoint.
// Landmarks: https://www.smangus.org/poi.html
export const headroom=224;
export const sky='#64a8bd',floor='#142f29',accent='#ffd691',pad=0;
// Arrival and vocal response belong to the same visit. Some landings are quiet.
const visits=[[0,2],[23,0],[59,1],[76,2],[117,1],[146,0],[169,2]];
export const cues=[[3.2,.24,'cascade',1600],
  ...[.28,18,54,82,114,152,175].map(at=>[191,at,'grove']),
  ...[1.38,13,41,72,93,128,161].map(at=>[187,at,'canopy']),
  ...visits.flatMap(([start,n])=>[4.45,7.2].slice(0,n).map(dt=>[201,start+dt,'bulbul',293]))];
const {sin,cos,PI}=Math;
const smooth=n=>n<0?0:n>1?1:n*n*(3-2*n);
const leaf=[],mist=[],fern=[];
function prepare({layer,rand,oval,path,glow,ctx}){
  // Cache irregular foliage, including the small sunlit leaves on its edge.
  for(const [dark,mid,light] of [['#173e39','#28604a','#639148'],['#27462e','#557535','#bbbc51'],['#374733','#a75724','#ffb64a'],['#244540','#416c56','#81a271']]){
    leaf.push(layer(112,84,()=>{
      const c=ctx();
      for(let i=0;i<90;i++){
        const r=Math.sqrt(rand()),a=rand()*6.28,x=56+42*r*cos(a),y=42+29*r*sin(a);
        oval(y>42+rand()*18?dark:mid,x,y,5+8*rand(),5+6*rand());
        c.fillStyle=y<28+rand()*17?light:mid;
        for(let j=0;j<6;j++)c.fillRect(x+rand()*15-7,y-9+rand()*10,1+rand()*3,2);

      }
    }));
  }
  for(let i=0;i<3;i++){
    mist.push(layer(360,94,()=>{
      for(let n=0;n<24;n++)glow('#fff9db57',35+rand()*290,42+rand()*15,12+rand()*22);
    }));
    fern.push(layer(120,95,()=>{
      for(let n=-3;n<=3;n++){
        const w=n*17,h=47+rand()*30-Math.abs(n)*6;
        for(let j=0;j<14;j++){
          const t=j/14,x=60+w*t,y=93-h*t*(1.64-.64*t),b=7*(1-t)+1;
          path('#83a658',[x,y,x+w/14,93-h*(t+1/14)*(1.64-.64*(t+1/14))],1);
          for(const k of [-1,1])path(n%2?'#80ab46':'#458654',[x,y,x+k*b+w*.08,y-b-3,x+1,y-3]);
        }
      }
    }));
  }
}
function bush(a,x,y,s,n=0){a.at(x,y,s,()=>leaf[n](-56,-42))}
function range(a,q){
  const {box,path,grad,oval,glow,rand}=a;
  box(grad(0,302,sky,'#ace0df','#ffe7bc','#fff5ce'),0,-headroom,640,385+headroom);
  if(!q){
    glow('#ffecacbe',235,176,158);oval('#fffde2',235,176,19);
  }
  for(let i=0;i<32;i++)oval('#ffffee42',rand()*640,75+rand()*93,rand()*55,rand()*3);
  for(let n=0;n<5;n++){
    const line=[0,390];
    for(let i=0;i<=200;i++){
      const x=i*3.2,u=(q*640+x)*PI/1280;
      const y=186+n*32+sin((5+n)*u+n)*31+sin((13+n)*u+2*n)*15+sin(39*u+n)*4+sin(92*u)*2+sin(237*u+n)*(n+1)*.51;
      line.push(x,y);
    }
    path(grad(153+n*30,112,['#779da8','#558492','#346777','#285858','#234a40'][n],'#b9cec2'),[...line,640,line.at(-1),640,390]);
    for(let j=0;j<200;j++){
      const x=j*3.2,y=line[3+2*j],next=line[5+2*j];
      const u=(q*640+x)*PI/1280,dx=9*cos(u*17+n),len=18+12*sin(u*29+n);
      path((next-y)*sin(.58-u)>0?'#ffeca61e':'#13434218',[x,y,x+3.2,next,x+3.2+dx,next+len,x+dx,y+len]);
    }
  }
  for(let i=0;i<48;i++){
    const x=rand()*640,y=337+rand()*30,h=rand()*37+10;
    path('#254b40',[x-7,y,x,y-h,x+8,y]);
  }
  box(grad(353,290,'#415c3b','#687245','#334b30',floor,floor),0,353,640,327);
}
function house(a,x,y,s,church=false){
  const {box,path,at,grad,oval}=a;
  at(x,y,s,()=>{
    oval('#081e2080',0,0,96,13);
    path('#684831',[-80,-51,-14,-60,-14,0,-80,-8]);
    for(let j=0;j<8;j++)path('#bc8451',[-80,-50+j*5,-14,-57+j*6],1.7);
    path(church?'#ffeed0':'#c99363',[-15,0,-15,-67,29,-121,76,-60,76,0]);
    for(let i=0;i<12;i++)box('#67382136',-14,-60+i*5,90,1);
    const roof=church?'#9d3139':'#374445';
    path(roof,[-96,-56,-39,-128,30,-121,-20,-53]);
    for(let i=0;i<11;i++)path('#ffc79068',[-95+i*7,-57,-39+i*6.6,-127+i*.6],1.4);
    path('#462831',[-96,-54,-18,-51,29,-117,84,-53],6);
    path(church?'#d84e39':'#798782',[-21,-56,29,-124,84,-57],4);
    box('#432f27',17,-45,24,45);
    box('#a96d41',21,-40,16,40);
    for(const xx of [-65,-39,-6,51]){
      box('#362a28',xx,-43,16,24);
      box(grad(-41,18,'#457277','#ffe69b'),xx+2,-41,12,20);
      box('#432f27',xx+7,-42,2,22);box('#432f27',xx,-33,15,2);
    }
    path('#47230e52',[-14,-51,29,-113,76,-53,76,-44,30,-102,-14,-42]);
    for(let h=0;h<4;h++)box('#61301a5c',22+h*4,-40,1,39);
    oval('#ffd97d',33,-19,1.7);
    for(const xx of [-65,-39,-6,51]){
      box('#402e26',xx-2,-19,20,2);
      path('#fff3bf73',[xx+2,-41,xx+10,-41,xx+2,-34]);
    }
    if(church){
      box('#542f27',27,-164,4,44);box('#542f27',14,-152,31,4);
      oval('#744236',29,-80,12);oval('#84a3a0',29,-80,9);
      box('#fff4d9',27,-90,3,21);box('#fff4d9',19,-82,20,3);
    }
  });
}
function fence({box,grad,path,rand},y){
  for(let i=0;i<9;i++){
    const x=26+i*72;
    box('#352b23',x,y-6,13,81,3);box('#e9ae74',x,y-6,3,76);box('#b07848',x,y-6,13,4);
  }
  for(const h of [y,y+31]){
    box(grad(h,12,'#f0c388','#995d35','#492b1e'),0,h,640,12);
    for(let i=0;i<43;i++){const x=rand()*603;path('#52291288',[x,h+4,x+rand()*33,h+6],.7)}
  }
}
function village(a){
  const {path,box,grad,text,rand,oval}=a;
  for(let i=0;i<26;i++)bush(a,rand()*640,323+rand()*30,.42+rand()*.48,i%2);
  for(let i=0;i<7;i++)house(a,44+i*83,323+11*sin(i),.3+.12*rand());
  house(a,428,356,1.04,true);
  house(a,510,367,.64);
  path('#ceaf81',[382,350,438,350,353,380,283,420,90,420,336,366]);
  for(let i=0;i<13;i++)bush(a,rand()*237,357+rand()*29,.34+rand()*.65,i%4);
  for(let i=0;i<6;i++)bush(a,503+rand()*133,355+rand()*24,.43+rand()*.5,i%2);
  for(let j=0;j<8;j++){
    const x=415-11*j,y=353+j*3;
    path('#73503499',[x-24-j*2,y,x+18+j*2,y],1);
    path('#ffe7be',[x-24-j*2,y-1,x+18+j*2,y-1],1);
  }
  for(let i=0;i<66;i++){
    const x=219+i*1.7,y=363+10*sin(i*5.3)+5*cos(i*1.55);
    path('#486127',[x,y+15,x-2,y],1);
    oval(i%3?'#fff7ca':'#f0ac83',x-2,y,2.1,1.6);
  }
  fence(a,371);
  // The upright village marker stands in front of the lookout rail.
  path(grad(221,198,'#8a6344','#654630','#453122'),[131,409,133,242,143,224,189,229,197,300,203,411]);
  for(let i=0;i<16;i++){
    const x=138+rand()*51,y=239+rand()*110;
    path(i%2?'#ddaf715f':'#180e1084',[x,y,x+rand()*4,y+45],1.2);
  }
  box('#332321',146,237,39,146,3);box('#a6744a',147,235,36,144,3);
  Array.from('司馬庫斯').forEach((s,i)=>{
    text('#fff3bc',s,165,259+i*32,25);text('#86291a',s,164,258+i*32,25);
  });
  oval('#dac785',165,243,2);
}
function grove(a){
  const {box,grad,path,rand,oval,glow,at}=a;
  // Twisting red cypress with fluted buttress roots and a broad fork.
  for(let i=0;i<36;i++){
    const x=rand()*640;
    path('#23463c',[x,350,x+rand()*52-26,-10],5+rand()*8);
    bush(a,x,73+rand()*104,1.5,i%2);
  }
  for(let i=0;i<14;i++)bush(a,rand()*640,16+rand()*50,1.7,i%2);
  glow('#ffeeaabb',195,218,153);
  for(let i=0;i<10;i++)path('#fff4bb20',[193+i*4,128,76+i*13,380,32+i*11,389]);
  at(321,395,1,()=>{
    const bark='#522f22';
    path(bark,[-126,6,-67,-50,-51,-161,-92,-210,-114,-302,-78,-292,-46,-229,-11,-202,-37,-326,-2,-388,21,-388,20,-307,33,-231,94,-283,119,-377,140,-364,119,-253,64,-165,53,-85,90,-28,138,12,51,5,13,17,-41,3]);
    for(let i=0;i<59;i++){
      const u=i/58,k=2*u-1,top=u<.29?-289:u<.7?-329:-268;
      const x=k*48+sin(i*.91)*4;
      path(['#794126','#ae6337','#bb7951','#8c4728','#432e21','#6a3621'][Math.floor(rand()*6)],
        [k*106,5-rand()*9,k*64,-39-rand()*23,x+sin(i*.32)*8,-96,x+sin(i)*7,-128,x+4,-176,
         u<.29?-102+u*120:u<.7?x:76+(u-.7)*116,top],2+rand()*3);
    }
    for(let i=0;i<140;i++){
      const x=rand()*94-47,y=-215+rand()*180;
      path(i%3?'#401c1770':'#ffc48a66',[x,y,x+sin(i)*3,y+12,x+sin(i)*6,y+21+rand()*16],.6+rand()*2);
    }
    for(let i=0;i<12;i++){
      const x=rand()*93-46,y=-49-rand()*131;
      oval('#46291e',x,y,4,12);oval('#251f19',x,y,2.5,9);
    }
    for(let i=0;i<20;i++)bush(a,rand()*238-119,-321+rand()*71,.9+rand()*.48,i%2);
    for(let i=0;i<22;i++)bush(a,rand()*178-89,-14+rand()*22,.08+rand()*.28,i%2);
  });
  for(let i=0;i<19;i++)bush(a,rand()*130+(i%2?461:32),344+rand()*56,.56+rand()*.4,i%2);
  // Keep both sides of the deck inside the clearing, not at the tile cuts.
  const edge=y=>139-(y-405)*.42;
  for(let i=0;i<13;i++){
    const y=405+i*9+i*i*.83,end=y+9+(2*i+1)*.83;
    const x=edge(y),z=edge(end);
    path(i%2?'#53372a':'#694633',[x,y,640-x,y,640-z,end,z,end]);
    path('#c09060',[x,y,640-x,y],2);
    for(const side of [x+13,627-x])oval('#271e19',side,y+5,1.8,1.1);
  }
  for(const side of [-1,1]){
    path('#886141',[320+side*181,405,320+side*275,629],6);
  }
  fence(a,399);
}
// Each sheet leaves a lip with lateral velocity. Vertical displacement
// follows gravity; the wet rock, moving aeration and spray use the same jets.
// x, lip, drift, impact, initial and final half-width, flight time
const jets=[
  [305,147,9,238,21,30,.79],
  [329,149,19,242,4,8,.86],
  [298,235,-28,382,9,17,1.02],
  [317,238,1,385,19,32,1.07],
  [343,241,22,381,4,8,1.01],
  [288,237,-41,383,3,6,1.12]
];
const flowOrder=[0,0,1,2,3,3,4,5];
const textureOrder=[0,0,0,1,2,2,3,3,3,4];
function stream(j,u,lane){
  const [x,y,dx,end,w,r]=j;
  return [x+dx*u+lane*(w+(r-w)*u*u),y+(end-y)*u*(.16+.84*u)];
}
function torrents(a,t){
  const {ctx,oval}=a,c=ctx();
  // Streak length is time in flight, not a fixed number of pixels.
  for(let pass=0;pass<3;pass++){
    c.beginPath();
    for(let i=0;i<56;i++){
      const n=i+pass*56,j=jets[flowOrder[n%flowOrder.length]];
      const u=(t/j[6]+n*.618034)%1;
      const lane=.98*sin(n*3.71)+.065*sin(8*t+n);
      const tail=Math.max(0,u-.022-.061*(.5+.5*sin(n*7)));
      const [x,y]=stream(j,tail,lane),[b,h]=stream(j,u,lane);
      c.moveTo(x,y);c.quadraticCurveTo((x+b)/2+sin(n+t*12)*.95,(y+h)/2,b,h);
    }
    c.lineCap='round';c.lineWidth=[4.2,2.3,1.1][pass];
    c.strokeStyle=['#4e89994d','#e3ffffa1','#fffff7b9'][pass];c.stroke();
  }
  // A broken reflection carried out from the foot of the falls.
  c.save();c.beginPath();
  c.ellipse(302,390,83,41,0,0,PI*2);c.clip();
  for(let i=0;i<38;i++){
    const u=(i*.618+t*.19)%1,x=309+(69+u*57)*sin(i*37)+sin(i+t*4)*6;
    c.globalAlpha=.42*sin(PI*u);
    oval(i%4?'#cbffef':'#154c47',x,387+u*43,3+8*sin(i+t)**2,.6+u*.6);
  }
  for(let i=0;i<9;i++){
    const u=(t*.46+i*.382)%1;
    c.globalAlpha=(1-u)*.54;
    c.beginPath();c.ellipse(308+10*cos(i*8),385,26+65*u,4+30*u*u,0,.14+i*.27,.66+i*.27);
    c.strokeStyle='#d6fff6';c.lineWidth=1+u;c.stroke();
  }
  c.restore();
  for(let i=0;i<jets.length;i++){
    const [x,,dx,y,,w]=jets[i],cx=x+dx;
    for(let k=0;k<12;k++){
      const u=(t*(1.3+k%4*.38)+k*.618+i*.347)%1;
      const side=sin(5*k+13*i),h=(k%3===1?1:.34)*Math.min(24,w);
      c.globalAlpha=sin(PI*u)*.68;
      oval('#ecfffb',cx+side*(w*.46+u*(w+7)),y-4*u*(1-u)*h+2*u,
        k%3===1?.8:1+u*w*.14,k%3===1?1.1:1.4+u);
    }
  }
  for(let i=0;i<3;i++){
    c.globalAlpha=.25+.12*sin(2*t+i);
    mist[i](127+18*sin(t*.66+i*2),320+5*cos(t+i*2));
  }
  c.globalAlpha=1;
}
function waterfall(a){
  const {grad,box,path,rand,oval}=a;
  box('#384845',0,126,640,254);
  for(let j=0;j<8;j++)for(let i=0;i<10;i++){
    const x=64*i-12+rand()*34,y=121+j*34,r=rand()*15;
    path(['#364543','#5b6258','#485850','#727262'][Math.floor(rand()*4)],
      [x,y,x+36,y-r,x+79,y+7,x+68-r,y+59,x+9,y+44]);
    path('#babc875c',[x,y,x+36,y-r,x+64,y+6,x+30,y+3]);
    if(rand()<.52)bush(a,x+24,y,.25+rand()*.48,0);
  }
  for(let i=0;i<19;i++)bush(a,i*36,122+rand()*29,.9,i%2);
  box(grad(380,164,'#8ad2b7','#237768','#154843',floor),0,380,640,213);
  for(let i=0;i<142;i++)oval('#baffde52',rand()*640,382+rand()*94,rand()*15,1);
  // Dark wet fracture underneath the two drops, a projecting shelf and
  // a recessed source. Keep the foliage RNG independent of animation time.
  path(grad(144,244,'#163630','#142d31','#1d4245','#143e3b'),
    [272,139,350,145,374,207,394,226,381,257,405,334,390,381,222,381,233,321,253,284,241,246,273,212]);
  for(let i=0;i<9;i++){
    const x=i%2?360:234,y=165+i*20,dx=12*sin(i*31);
    path('#344941',[x,y,x+38,y+dx,x+46,y+23,x+28,y+42,x-15,y+23]);
    path('#83a17388',[x,y,x+38,y+dx,x+27,y+dx+6,x-6,y+4]);
  }
  path('#283e36',[194,381,204,365,232,350,250,358,258,378,232,383]);
  path('#6a8863',[204,365,232,350,250,358,222,360]);
  path('#152927',[242,233,293,229,347,236,377,231,366,260,319,271,264,255]);
  path('#718377',[238,236,290,228,333,234,367,229,381,236,343,246,294,239]);
  path('#91c3bade',[281,236,311,229,355,235,348,244,323,241,299,238,285,240]);
  path('#9ac3b5',[277,152,289,140,337,136,344,151]);
  for(const j of jets){
    const [x,y,dx,end,w,r]=j,points=[];
    for(let i=0;i<=16;i++)points.push(...stream(j,i/16,-1));
    for(let i=16;i>=0;i--)points.push(...stream(j,i/16,1));
    path(grad(y,end-y,'#9eddd9ca','#5793999a','#b7ece5ae','#d8f9eead'),points);
    oval('#d8fff383',x+dx,end,r+3,4);
    a.glow('#d6fff693',x+dx,end,r+12);
  }
  for(let j=0;j<58;j++){
    const points=[],k=rand()*2-1;
    const jet=jets[textureOrder[j%textureOrder.length]];
    for(let i=0;i<=28;i++){
      const [x,y]=stream(jet,i/28,k);
      points.push(x+(rand()-.5)*(1+i*.12),y);
    }
    path(['#f5fff859','#afd9e049','#d4f8f753','#59969a55'][j%4],points,rand()*3+.6);
  }
  path('#2e4239',[349,286,367,264,382,261,379,298,357,310]);
  path('#709265',[349,286,365,262,383,259,376,269,362,273]);
  for(let i=0;i<27;i++)oval('#dcfffe5a',242+rand()*135,381+rand()*9,rand()*21,rand()*7);
  for(let i=0;i<13;i++)bush(a,rand()*145+233,133,.48,i%2);
  for(let i=0;i<27;i++)bush(a,rand()*206+(i%2?418:0),359+rand()*55,.67+rand()*.4,i%2);
}
function lookout(a){
  const {box,grad,path,oval,text}=a;
  path('#427478',[228,344,321,324,414,351,285,379]);
  for(const y of [332,346]){
    const arch=[];
    for(let i=0;i<=28;i++){
      const x=130+i*13;
      arch.push(x,y-82*sin(i/28*PI));
      if(i%2===0)box('#a2dfcb',x,y-82*sin(i/28*PI),3,2+82*sin(i/28*PI));
    }
    path('#176967',arch,11);path('#9ce7d1',arch,4);
    path('#5a3930',[130,y,494,y],8);
  }
  for(let i=0;i<9;i++)bush(a,65+i*21,351,.6,i%2);
  for(let i=0;i<7;i++)bush(a,493+i*15,352,.76,i%3);
  box(grad(368,119,'#cd8a4b','#77412a','#402b22'),80,368,480,118);
  for(let i=0;i<8;i++)box('#351816',80,374+i*13,480,1);
  oval('#35292175',315,400,90,13);
  oval('#e8be8b',304,392,65,12);
  oval('#ffffd7',304,389,65,12);
  oval('#fffddd',349,363,18,16);oval('#a66b40',349,363,11,10);
  box(grad(344,46,'#deedf0','#91c9c3','#538b86'),262,344,79,47,17);
  oval('#fbffe7',301,346,39,9);oval('#382315',301,346,35,6);
  text('#183c38','Smangus',302,368,12);
}
export function back(a,q){
  const {ctx,rand,box,grad,path}=a,c=ctx();
  if(!q)prepare(a);
  c.save();c.beginPath();c.rect(0,-headroom,640,680+headroom);c.clip();
  range(a,q);
  [village,grove,waterfall,lookout][q](a);
  // Frame each transition with forest, not a vertical cut in the terrain.
  for(const k of [-1,1])a.at(k<0?640:0,0,1,()=>{
    for(let i=0;i<9;i++)bush(a,rand()*65,50+i*49,1.1+rand()*.6,i%2);
    path('#30291d',[0,474,16,284,6,151,0,-28],34);
    for(let j=0;j<6;j++){
      const x=rand()*14;
      path('#90553992',[x,442,x+14,296,x+7,146,x,-8],1+rand()*3);
    }
    for(let j=0;j<9;j++)bush(a,rand()*54,rand()*210,1.05+rand()*.5,j%2);
    path('#826441',[35,443,36,294,21,170],6);
    for(let i=0;i<12;i++)bush(a,rand()*95,427+rand()*61,.68+rand()*.5,i%2);
  },k<0);
  for(let i=0;i<25;i++){
    const x=rand()*640;
    const y=429+rand()*67;
    if(q!==1||Math.abs(x-320)>249)fern[i%3](x-60,y);
  }
  box(grad(435,205,'#142f2900',floor),0,435,640,245);
  c.restore();
}
// Paint the crowns after the four backgrounds, without a panel clip.
// Duplicate only the tree straddling the wrap, with identical geometry.
export function finish(a){
  const {at,path,oval,rand,ctx,box,grad}=a;
  function crown(x,y,size,phase){
    at(x,y,size,()=>{
      path('#493729',[-6,37,-8,0,-17,-37,-7,-28,3,-63,6,-24,31,-40,10,-9,7,31,1,44]);
      for(let j=0;j<7;j++){
        const side=j%2?1:-1,dx=side*(38-j*3+10*sin(phase+j));
        const dy=15-j*13+7*cos(phase*2+j);
        path('#493729',[0,dy+32,dx,dy,1,dy+22]);
        bush(a,dx,dy,.96+.24*cos(phase+j*4),(j+phase)%3===0?1:0);
      }
      bush(a,3,-63,.8+.18*sin(phase),1);
      bush(a,8*cos(phase),40+7*sin(phase),.95,0);
    });
  }
  for(let j=0;j<9;j++){
    const x=673+j*72;
    crown(x,6+16*sin(5*j),.81+.22*cos(j*2),j);
  }
  // The tall central fork and its outward limbs break the skyline.
  crown(856,-3,1.13,4);
  crown(1086,4,1.29,7);
  crown(962,-29,1.54,2);
  for(let q=0;q<=4;q++){
    const x=q*640,n=q%4;
    // Bridge the foreground planting across each join, including the wrap.
    for(let j=-2;j<=2;j++)fern[(n+j+3)%3](x+j*33-60,461+17*cos(j*3+n));
    crown(x,1,1.17+.2*sin(n*4),n);
    for(let j=0;j<7;j++){
      const side=j%2?1:-1;
      bush(a,x+side*(8+9*sin(n+j)),73+j*25,.7+.18*cos(j+n),j%3===0?1:0);
    }
  }
  // Paint the understory once across all four panels. Wrap the same frond
  // at both ends so the shadow and leaves meet when turning through north.
  for(let i=0;i<115;i++){
    const x=rand()*2560,y=525+rand()*105,size=.45+rand()*.72;
    const tile=fern[i%3],angle=rand()*.7-.35;
    for(const dx of [x,x<1280?x+2560:x-2560]){
      if(dx< -112||dx>2672)continue;
      at(dx,y,size,()=>{
        oval('#091f20a0',0,3,51,8);
        if(i%3){
          ctx().globalAlpha=.25+.48*(635-y)/110;
          ctx().rotate(angle);tile(-60,-92);
        }else{
          path('#263e36',[-32,0,-21,-16,4,-25,27,-18,38,0,12,6]);
          path('#4e6646',[-32,0,-21,-16,4,-25,27,-18,6,-14]);
          path('#869553',[-21,-16,4,-25,14,-22,2,-21]);
        }
      });
    }
  }
  for(let i=0;i<340;i++){
    const x=10+rand()*2540,y=512+rand()*147;
    oval(i%4?'#55714096':'#be8b45a6',x,y,2+rand()*6,1+rand()*1.5,rand()*1.6-.8);
  }
  box(grad(529,148,'#142f2900',floor),0,529,2560,151);
}
function bulbul(a,u,count=2){
  const {at,oval,path,ctx}=a,c=ctx();
  if(u>11.65)return;
  const arrive=smooth(u/3.6),leave=smooth((u-9)/2.65),fly=1-arrive+leave;
  const x=293-271*(1-arrive)+314*leave;
  const y=371-160*(1-arrive)-173*leave-45*sin(PI*arrive)+fly*11*sin(5*u);
  // Lift the head once per phrase. Only the mandible follows each note.
  const age=count<(u<6?1:2)?-1:u-(u<6?4.45:7.2),note=age%.2;
  const call=smooth((age+.16)/.17)*smooth((.73-age)/.22);
  const gape=age>=0&&age<.6?smooth(note/.042)*smooth((.14-note)/.08):0;
  const tuck=smooth(fly*9);
  const flap=sin(u*27)*tuck;
  const settle=smooth((u-3.56)/.16)*smooth((3.98-u)/.26);
  c.globalAlpha=smooth(u/.84)*smooth((11.65-u)/.97);
  at(x,y,.85,()=>{
    if(fly<.06)oval('rgba(69,34,24,'+(.58*(1-fly/.06))+')',0,(372-y)/.85,19,2);
    // Extend both feet before landing, then absorb the landing above fixed toes.
    for(const k of [-5,6]){
      const heel=k-8*tuck,toe=-1-7*tuck;
      path('#c84c2a',[k-3,-13+3*settle,heel,toe,heel+5-3*tuck,toe],2.2);
    }
    at(0,-19+fly*6+sin(4*u)*.55+3*settle,1,()=>{
      c.rotate(.08*sin(u*3)+fly*.34);
      path('#132331',[-10,-1,-44,10,-48,14,-13,9]);
      oval('#122229',0,0,21,12,-.35);
      oval('#314351',-2,-3,17,7,-.31);
      path('#121c28',[5,-7,-19,-7-40*flap,-31,3-36*flap,-18,6,4,3]);
      path('#59717c',[3,-6,-14,-6-34*flap,-25,-32*flap],1.6);
      at(13,-10-2*call+sin(2.7*u)*1.3*(1-call),1,()=>{
        c.rotate(-.38*call+.1*sin(u*3)*(1-call));
        oval('#152022',0,0,10,10);
        path('#131f24',[0,-8,-13,-16,-9,-9,-16,-12,-8,-2]);
        oval('#e6ece0',4,-2,2.1);oval('#100e13',4,-2,1.4);
        path('#ff5735',[7,0,22,1,9,3]);
        path('#dd4128',[8,2,21,2+5*gape,8,5]);
      });
    });
  });
  c.globalAlpha=1;
}
// The insects leave the landing patch at slightly different times.
export function scatterAt(u,i){
  return smooth((u-2.58-i*.18)/.78)*(1-smooth((u-9.68-.54*i)/2.7));
}
export function live(a,q,t,left,right){
  const {ctx,oval,path,at}=a,c=ctx();
  c.globalAlpha=q===1?.19:.42;
  for(let i=0;i<3;i++){
    const x=128*i+46*sin(t*.15+i)-11;
    if(x<right&&x+360>left)mist[i](x,185+26*i+7*sin(t*.24+i));
  }
  c.globalAlpha=1;
  if(!q){
    const age=t%201;
    const [start,count]=visits.findLast(([at])=>age>=at);
    // Butterflies linger over the flower bed; wings fold around the body.
    for(let i=0;i<3;i++){
      // Hover over one cluster, move on to another, then glide.
      const wind=t*(.137+.021*i)+i*3;
      const phase=t*(.67+i*.17)+i*3+.9*sin(wind);
      const lift=smooth((sin(wind*.73+i)+.63)/.86);
      const flee=scatterAt(age-start,i);
      const home=274+37*sin(wind)+lift*(38*sin(phase)+10*sin(phase*1.78));
      const x=home+flee*([175,402,221][i]+17*sin(phase)-home);
      const y=355-16*lift+lift*(14*cos(phase*2)+5*sin(phase*4))-flee*(25+13*i+9*cos(phase));
      if(x<left-10||x>right+10)continue;
      const span=1+(1+2.8*lift)*Math.abs(sin(phase*14));
      for(const k of [-1,1]){
        oval('#392733',x+k*span*.76,y-2,span,4,k*.53);
        oval(i===1?'#a8e2ef':'#ffb23f',x+k*span*.74,y-2,span*.76,3,k*.53);
      }
      oval('#332433',x,y,1,3);
    }
    bulbul(a,age-start,count);
  }
  if(q===1){
    for(let i=0;i<19;i++){
      const u=(t*.11+i*.38)%1;
      c.globalAlpha=.83*sin(u*PI);
      oval('#fff9ae',135+(i*113)%381+12*sin(i+u*6),355-u*183,1.6);
    }
  }
  if(q===2&&left<520&&right>100)torrents(a,t);
  if(q===3&&left<332&&right>270){
    for(let i=0;i<9;i++){
      const r=(t*.44+i/9)%1;
      c.globalAlpha=.42*sin(PI*r);
      oval('#fff4d5',301+sin(i+t)*13,344-83*r,2+5*r,6+9*r,.32*sin(i+t));
    }
  }
  c.globalAlpha=1;
  for(let i=0;i<6;i++){
    const x=76+i*96,y=500+sin(i)*12;
    if(q===1&&i!==0&&i!==5)continue;
    if(x+70<left||x-70>right)continue;
    at(x,y,.99,()=>{c.rotate(.08*sin(2*t+i)+.04*sin(3*t));fern[i%3](-60,-93)});
  }
}
