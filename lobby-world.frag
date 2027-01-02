precision highp float;
uniform sampler2D uSigns;
uniform sampler2D uSkyline;
uniform sampler2D uPalm;
uniform vec4 uCars[6];
uniform vec4 uBrakes[6];
uniform vec2 uSize;
uniform float uTraceStep;
uniform vec4 uTraceEdges;
uniform vec3 uLens; // virtual viewport offset in pixels, optical zoom
uniform float uTime;
uniform vec2 uVent;
uniform float uView;
uniform float uPitch;

// Rotate the orthonormal camera frame, not the image plane.
vec3 turnCamera(vec3 f){
  float yaw=uView*1.57079632679, pitch=uPitch*.89;
  vec3 side=normalize(cross(f,vec3(0.,1.,0.)));
  vec3 horizontal=vec3(f.x,0.,f.z)*cos(yaw)+side*length(f.xz)*sin(yaw);
  vec3 turned=horizontal+vec3(0.,f.y,0.);
  vec3 up=cross(normalize(cross(turned,vec3(0.,1.,0.))),turned);
  return turned*cos(pitch)+up*sin(pitch);
}
vec3 cameraArc(vec3 f){
  return vec3(0.);
}
uniform vec4 uHotel[4];
uniform vec2 uLobby;
uniform float uWorkPass;
uniform vec4 uHaul; // bank, truck distance, dig azimuth, parked arm
uniform vec4 uLeap; // landing XZ, seconds from impact, direction
uniform sampler2D uTerrain;
uniform bool uTerrainReady;
uniform sampler2D uBark;
uniform bool uBarkReady;
uniform sampler2D uEarth;
uniform sampler2D uMoon;
uniform bool uEarthReady;
uniform bool uMoonReady;

// Compressed orbital illustration: one turn of Earth in 166.7 seconds.
// Use one longitude clock for daylight, the city atlas and cloud advection.
const float earthRate=.006;
// The orbit is inclined. Inverse rotation about its normal keeps the
// same lunar hemisphere facing Earth, including at the highest point.
vec3 lunarSurface(vec3 q,float t){
  vec3 axis=normalize(cross(vec3(15.,7.,-6.),vec3(-6.,0.,-15.)));
  float a=t*earthRate*6.2831853/27.32;
  return q*cos(a)-cross(axis,q)*sin(a)+axis*dot(axis,q)*(1.-cos(a));
}
vec3 lunarCenter(float t){
  float a=t*earthRate*6.2831853/27.32;
  vec3 start=vec3(15.,7.,-6.);
  // Orthogonal axes of equal length put Earth at the centre of the orbit.
  vec3 tangent=normalize(vec3(-6.,0.,-15.))*length(start);
  return vec3(0.,0.,-31.)+start*cos(a)+tangent*sin(a);
}
vec2 globeUV(vec3 q,float spin){
  return vec2(fract(atan(q.z,q.x)/6.2831853+.25+spin), .5-asin(clamp(q.y,-1.,1.))/3.1415927);
}

float hash(vec2 p){
  p=fract(p*vec2(123.34,456.21));
  p+=dot(p,p+45.32);
  return fract(p.x*p.y);
}
float noise(vec2 p){
  // Derive both ends directly. Some mobile compilers distribute the
  // scale in hash across (i+1), rounding shared corners differently.
  // At an exact integer the upper weight is zero, so ceil is safe there.
  vec2 lo=floor(p),hi=ceil(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(lo),hash(vec2(hi.x,lo.y)),f.x),
             mix(hash(vec2(lo.x,hi.y)),hash(hi),f.x),f.y);
}
float fbm(vec2 p){return .57*noise(p)+.29*noise(p*2.03)+.14*noise(p*4.13);}
// Fade each noise band toward its mean before detail becomes subpixel.
float bandNoise(vec2 p,float footprint){
  return mix(noise(p),.5,smoothstep(.34,.93,footprint));
}
float filteredFbm(vec2 p,float footprint){
  return .57*bandNoise(p,footprint)+.29*bandNoise(p*2.03,footprint*2.03)
    +.14*bandNoise(p*4.13,footprint*4.13);
}
float box(vec3 p,vec3 b){
  vec3 q=abs(p)-b;
  return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.);
}
// Short, broken bands are less repetitive than uninterrupted sine-wave stripes.
float materialBands(vec2 p,float phase){
  return sin(p.x+sin(p.y)*.6+phase)*.66+sin(p.x*.59-p.y*1.4+phase*.7)*.34;
}
float roundBox(vec3 p,vec3 b,float radius){return box(p,b-vec3(radius))-radius;}
float segment(vec3 p,vec3 a,vec3 b){
  vec3 v=b-a,q=p-a;
  return length(q-v*clamp(dot(q,v)/dot(v,v),0.,1.));
}
float ridge(vec2 p){return 1.-abs(2.*fbm(p)-1.);}
// Rectangular coastal fishpond, bordered by a low earthen bund.
const vec2 PondAerator=vec2(10.1,-22.5);
const float PaddleSpeed=3.6;
const float PaddleAxle=.11;
const float PaddleRadius=.27;
float pondEdge(vec2 p){
  return max(abs(p.x-13.)-6.3,abs(p.y+24.5)-14.);
}
const vec3 WorkMachine=vec3(.4,.51,-10.8);
const vec2 WorkYaws=vec2(.58,-.58);
const float WestBank=1.48;
const float WorkReach=3.14;
vec2 workAxis(float yaw){return vec2(cos(yaw),-sin(yaw));}
vec2 workPile(float yaw){return WorkMachine.xz+workAxis(yaw)*(WorkReach+.30);}
const float WorkTruckYaw=-.44;
float haulOffset(vec2 p){
  vec2 bed=workPile(WorkYaws.y);
  return dot(p-bed,vec2(cos(WorkTruckYaw),-sin(WorkTruckYaw)));
}
// Split the rear pond with a dry causeway on the truck's actual heading.
// Terrain, tyres and water shading must agree even in a rear view.
float workWaterEdge(vec2 p){
  if(p.y<20.)return pondEdge(p);
  vec2 edge=abs(p-vec2(-2.,35.))-vec2(24.,11.);
  return max(max(edge.x,edge.y),3.35-abs(haulOffset(p)));
}
float workRuts(vec2 p){
  float course=p.x-2.1+1.2*sin(p.y*.115);
  return min(abs(course-1.12),abs(course+1.12));
}
float workBase(vec2 p){
  float edge=workWaterEdge(p);
  float grit=fbm(p*.37);
  float mud=.13+noise(p*.15)*.47+grit*.32;
  mud-=(.10+.15*noise(p*.88))*(1.-smoothstep(.09,.56,workRuts(p)))*(1.-smoothstep(12.,25.,abs(p.y+2.)));
  float bund=.52*(1.-smoothstep(.06,1.05,abs(edge-.40)));
  float far=smoothstep(32.,60.,-p.y);
  float flats=.87+.15*noise(p*vec2(.09,.028));
  return mix(.11,mix(mud+bund,flats,far),smoothstep(-.35,.24,edge));
}

// Three passes per bank. A new load starts only beyond the far clip.
vec4 earthCycle(){
  float cycle=min(uWorkPass,3.);
  float passIndex=min(2.,floor(cycle));
  float f=cycle-passIndex;
  return vec4(f,passIndex,smoothstep(.145,.285,f),smoothstep(.655,.79,f));
}
float bankHeight(vec4 step){return .75-.17*(step.y+step.z);}
float truckLoad(vec4 step){return (step.y+step.w)/3.;}
float pileShape(vec2 near,vec2 axis){
  float d=length(vec2(dot(near,axis),dot(near,vec2(-axis.y,axis.x))*1.14));
  return 1.-smoothstep(.12,1.24,d);
}
vec4 workPhase;
vec2 workBankHeight;
float workDigHeight;
float workLoad;
void prepareEarthWork(){
  workPhase=earthCycle();
  float level=bankHeight(workPhase);
  workBankHeight=mix(vec2(level,.75),vec2(.24,level),uHaul.x);
  // The parked bucket is already above the next bank before the empty
  // truck turns back. Switching loads must not lift it a second time.
  workDigHeight=(uHaul.z>1.
    ? workBase(workPile(WestBank))+workBankHeight.y
    : workBase(workPile(WorkYaws.x))+workBankHeight.x)-WorkMachine.y;
  workLoad=truckLoad(workPhase);
}
float workGround(vec2 p){
  float height=workBase(p);
  if(p.x<-.65||p.x>4.55||p.y< -15.5||p.y> -11.4)return height;
  bool west=p.x<1.96;
  vec2 axis=west?workAxis(WestBank):workAxis(WorkYaws.x);
  vec2 near=p-(WorkMachine.xz+axis*(WorkReach+.30));
  return height+(west?workBankHeight.y:workBankHeight.x)*pileShape(near,axis);
}
float ground(vec2 p){
  if(mode(7.))return workGround(p);
  if(mode(0.))return fbm(p*.085)*3.-2.+sin(p.x*.29+p.y*.2)*.45;
  if(mode(2.)){
    float r=length((p-vec2(0,-42))*vec2(.72,1.));
    float angle=atan(p.x*.72,p.y+42.);
    float flutes=.71*sin(angle*11.+r*.17)+.37*sin(angle*19.-r*.095);
    return fbm(p*.065)*2.1-.9+max(0.,17.-r*.59+flutes*smoothstep(2.,11.,r))-4.1*exp(-r*r*.054);
  }
  if(mode(3.))return -.6;
  if(mode(4.)){
    float far=smoothstep(35.,76.,-p.y);
    float valley=-.45+fbm(p*.06)*1.4+clamp(-p.y-24.,0.,26.)*.075*ridge(p*.043);
    vec2 hills=vec2(p.x*.034,p.y*.027);
    float shoulders=smoothstep(4.,42.,abs(p.x));
    float rise=(.95+4.6*shoulders)*(.4+.6*noise(hills));
    return mix(valley,rise,far);
  }
  if(mode(5.))return fbm(p*.072)*4.-1.;
  return fbm(p*.04)*3.;
}

// Taipei 101's eight upward-flared modules sit between a broad shaft and a slim crown.
// The rotated podium reaches 4.56 units either side. Keep it on the
// west pavement, clear of the avenue, its drains and both vehicle lanes.
const vec3 Taipei101 = vec3(-8.,-.6,-39.);
const float tierBase = 6.8;
const float tierHeight = 3.0;

vec3 towerAxes(vec3 p){
  // A slight rotation lets viewers see the street-facing facade and its return.
  p.xz=mat2(.966,-.259,.259,.966)*p.xz;
  return p;
}

// Softened, chamfered corner posts are part of the silhouette, not painted lines.
float towerTier(vec3 p,float floorY){
  float y=p.y-floorY;
  float width=2.14+.47*clamp(y/tierHeight,0.,1.);
  // Clipped corners provide a third glass facet instead of a plain square profile.
  vec2 a=abs(p.xz);
  float wall=max(max(a.x,a.y)-width,(a.x+a.y-2.*width+.48)*.7071);
  float body=max(wall*.96,max(-y,y-tierHeight));
  float collar=max(wall-.16,abs(y-tierHeight+.13)-.13);
  float rebate=max(wall-.05,abs(y-tierHeight+.32)-.045);
  float post=max(length(a-vec2(width-.19))-.125,max(-y+.04,y-tierHeight+.08));
  return min(min(body,post),min(collar,rebate));
}

float taipeiTower(vec3 p){
  float bounds=box(p-vec3(0.,18.2,0.),vec3(4.55,18.2,4.55));
  if(bounds>1.5)return bounds;
  p=towerAxes(p);
  float y=tierBase+clamp(floor((p.y-tierBase)/tierHeight),0.,7.)*tierHeight;
  float tier=towerTier(p,y);
  if(y>tierBase)tier=min(tier,towerTier(p,y-tierHeight));
  if(y<tierBase+7.*tierHeight)tier=min(tier,towerTier(p,y+tierHeight));
  float shaftWidth=mix(3.02,2.14,clamp((p.y-1.3)/5.5,0.,1.));
  float shaft=max((max(abs(p.x),abs(p.z))-shaftWidth)*.98,abs(p.y-3.4)-3.4);
  float podium=box(p-vec3(0.,.58,0.),vec3(3.72,.58,3.72));
  float crown=roundBox(p-vec3(0.,tierBase+8.*tierHeight+.90,0.),vec3(1.69,.91,1.69),.12);
  crown=min(crown,roundBox(p-vec3(0.,32.65,0.),vec3(1.22,.44,1.22),.15));
  float lantern=box(p-vec3(0.,33.15,0.),vec3(.84,.56,.84));
  float mast=max(length(p.xz)-mix(.20,.065,clamp((p.y-33.5)/2.7,0.,1.)),abs(p.y-34.85)-1.45);
  return min(min(tier,shaft),min(min(podium,crown),min(lantern,mast)));
}

// The city shares a grid, but its podiums, residential blocks and offices do not share a silhouette.
float cityHeight(float r){return 2.2+pow(r,1.65)*10.5;}
float cityStyle(vec2 id){return floor(hash(id+vec2(13.,41.))*3.);}
float cityBlock(vec3 q,vec2 id,float r){
  float h=cityHeight(r),style=cityStyle(id);
  vec2 w=vec2(1.60+.45*r,1.70+.28*hash(id+7.));
  float hall=box(q-vec3(0.,.66,0.),vec3(w.x+.20,.66,w.y+.18));
  float body=box(q-vec3(0.,h*.5,0.),vec3(w.x,h*.5,w.y));
  float roof=box(q-vec3(0.,h+.07,0.),vec3(w.x+.07,.10,w.y+.07));
  if(style<.5){
    // Continuous balcony slabs on the street face, with lobby and roof above/below.
    float y=clamp(floor((q.y-1.6)/.92+.5),0.,floor(max(0.,h-1.9)/.92));
    float ledge=box(q-vec3(-sign(id.x)*w.x*.56,1.6+y*.92,0.),vec3(w.x*.62,.07,w.y*.88));
    body=min(body,ledge);
  }else if(style>1.5){
    roof=min(roof,box(q-vec3(.36,h+.32,-.30),vec3(w.x*.58,.32,w.y*.60)));
  }
  // Offset glazing bays and roof plant break up the repeated block outline.
  if(style>.5&&style<1.5){
    float stair=roundBox(q-vec3(w.x*.58,h*.45,-w.y*.63),vec3(w.x*.53,h*.45,w.y*.27),.09);
    body=min(body,stair);
  }
  if(style>1.5){
    float blade=box(q-vec3(0.,h*.53,-w.y),vec3(.13,h*.48,.13));
    body=min(body,blade);
  }
  return min(min(hall,body),roof);
}

// Three-storey shophouses: recessed shopfronts, continuous covered walk and upper balconies.
vec2 streetHouse(vec3 p,vec2 cell){
  vec3 q=vec3(p.x*-sign(cell.x),p.y,p.z);
  float h=mix(4.3,6.3,hash(cell));
  float envelope=box(q-vec3(0.,h*.5,0.),vec3(2.34,h*.5,2.56));
  if(envelope>.52)return vec2(envelope,16.);
  float main=box(q-vec3(-.28,h*.50,0.),vec3(1.70,h*.50,2.36));
  float room=roundBox(q-vec3(.13,(h+1.62)*.5,0.),vec3(1.87,(h-1.62)*.5,2.25),.06);
  float column=box(vec3(q.x-2.02,q.y-.84,abs(q.z)-1.91),vec3(.16,.84,.18));
  float canopy=roundBox(q-vec3(1.93,1.57,0.),vec3(.47,.11,2.43),.045);
  float floorY=clamp(floor((q.y-2.33)/1.16+.5),0.,floor((h-2.55)/1.16))*1.16+2.33;
  float balconies=box(q-vec3(1.88,floorY,0.),vec3(.42,.075,1.69));
  float posts=box(vec3(q.x-2.24,q.y-floorY-.20,abs(q.z)-1.62),vec3(.039,.20,.042));
  float rails=box(q-vec3(2.24,floorY+.38,0.),vec3(.036,.037,1.67));
  float parapet=box(q-vec3(0.,h+.12,0.),vec3(2.06,.15,2.37));
  float wall=min(min(main,room),min(column,parapet));
  float fittings=min(min(canopy,balconies),min(posts,rails));
  return wall<fittings?vec2(wall,16.):vec2(fittings,17.);
}
// Empty slots leave real gaps in both the distance field and contact
// shade. Stop at a conservative cell bound so rays cannot skip a neighbour.
bool taipeiVehicle(float index,bool bus){
  return bus?mod(3.*index+1.,11.)<7.:mod(7.*index+3.,19.)<12.;
}
vec3 busAxes(vec3 p){
  float cell=p.z-uTime*2.5+29.;
  float z=mod(cell,32.)-16.;
  return vec3(p.x+1.46,p.y+.60,taipeiVehicle(floor(cell/32.),true)?z:13.);
}
vec2 streetBus(vec3 q){
  float limit=box(q-vec3(0.,1.02,0.),vec3(.82,1.04,3.05));
  if(limit>.30)return vec2(limit,18.);
  float body=roundBox(q-vec3(0.,1.10,0.),vec3(.75,.91,2.92),.16);
  float grille=roundBox(q-vec3(0.,.52,2.86),vec3(.66,.22,.15),.09);
  float roof=roundBox(q-vec3(0.,2.015,-.55),vec3(.48,.09,.81),.055);
  float arch=length(vec2(abs(q.z)-1.81,q.y-.28));
  body=max(body,-max(arch-.37,.46-abs(q.x)));
  float tyres=max(arch-.28,abs(abs(q.x)-.64)-.113);
  float mirrors=roundBox(vec3(abs(q.x),q.y,q.z)-vec3(.795,1.55,2.64),vec3(.11,.12,.13),.032);
  float d=min(min(body,grille),min(roof,mirrors));
  return tyres<d?vec2(tyres,19.):vec2(d,18.);
}

vec3 carAxes(vec3 p,float lane){
  float trip=lane>0.?16.:22.;
  float cell=p.z+lane*uTime*(lane>0.?4.1:3.3)+trip*.5+(lane>0.?13.:18.);
  float z=taipeiVehicle(floor(cell/trip),false)?mod(cell,trip)-trip*.5:6.;
  return vec3(p.x-lane*1.43,p.y+.606,-z*lane);
}

vec2 cityCar(vec3 q,float taxi){
  float bound=box(q-vec3(0.,.40,0.),vec3(.69,.43,1.36));
  if(bound>.42)return vec2(bound,7.+taxi);
  float shell=roundBox(q-vec3(0.,.32,-.03),vec3(.555,.188,1.243),.11);
  float hood=roundBox(q-vec3(0.,.465,.72),vec3(.524,.105,.48),.085);
  float boot=roundBox(q-vec3(0.,.437,-.87),vec3(.516,.105,.32),.075);
  shell=min(shell,min(hood,boot));
  float cabin=max(max(abs(q.x)+max(0.,q.y-.52)*.47-.475,(q.z-.08)+(q.y-.49)*1.34-.58)*.59,
    max((-.09-q.z)+(q.y-.49)*1.11-.66,abs(q.y-.584)-.198)*.65)-.022;
  // The tyres sit in cut arches, separate from the wheel wells and the body shell.
  float axle=length(vec2(abs(q.z)-.78,q.y-.198));
  shell=max(shell,-max(axle-.248,.392-abs(q.x)));
  float wheel=max(abs(abs(q.x)-.490)-.091,axle-.192);
  float mirrors=roundBox(vec3(abs(q.x),q.y,q.z)-vec3(.529,.635,.44),vec3(.097,.047,.081),.025);
  float signBox=roundBox(q-vec3(0.,.815,-.06),vec3(.20,.035,.088),.015);
  if(taxi>0.)shell=min(shell,signBox);
  float d=min(mirrors,min(cabin,shell));
  return wheel<d?vec2(wheel,12.+taxi):vec2(d,7.+taxi);
}

// The foreground hatchback follows the road grade, rather than sliding
// through it with its wheelbase fixed parallel to the horizon.
vec3 ruralCarAxes(vec3 p,float center,out mat2 roadRotation){
  float front=ground(vec2(.63,center-.85));
  float rear=ground(vec2(.63,center+.85));
  float pitch=atan((front-rear)/1.7);
  vec3 q=vec3(p.x-.63,p.y-(front+rear)*.5,center-p.z);
  roadRotation=mat2(cos(pitch),sin(pitch),-sin(pitch),cos(pitch));
  q.yz=roadRotation*q.yz;
  return q;
}

vec2 ruralCar(vec3 q){
  float bound=box(q-vec3(0.,.45,0.),vec3(.66,.45,1.33));
  if(bound>.27)return vec2(bound,7.);
  // Taper both bumpers in plan, then round the rear shoulder at the hatch.
  float taper=.095*smoothstep(.66,1.28,abs(q.z));
  vec3 panel=vec3(abs(q.x)+taper,q.y,q.z);
  float body=roundBox(panel-vec3(0.,.352,.02),vec3(.573,.215,1.25),.123);
  float bumper=roundBox(panel-vec3(0.,.247,-1.10),vec3(.563,.105,.19),.082);
  float shoulder=roundBox(panel-vec3(0.,.480,-.29),vec3(.532,.107,.83),.088);
  body=min(min(body,bumper),shoulder);
  float apron=max(abs(q.x)+max(0.,q.y-.54)*.55-.480,abs(q.y-.65)-.238);
  float screen=q.z+.96*(q.y-.49)-.55;
  float hatch=-q.z+.66*(q.y-.49)-1.12;
  float cabin=max(max(apron,screen*.72),hatch*.83)*.82-.023;
  // Cut wheel openings through the outer panel; keep a visible sidewall
  // and a narrow air gap between the rubber and the painted arch.
  float axle=length(vec2(abs(q.z-.015)-.81,q.y-.215));
  float arch=max(axle-.262,.38-abs(q.x));
  float shell=max(min(body,cabin),-arch);
  float tire=roundBox(vec3(abs(q.x)-.507,axle,0.),vec3(.087,.212,.05),.03);
  float mirror=roundBox(vec3(abs(q.x),q.y,q.z)-vec3(.55,.60,.35),vec3(.079,.042,.065),.032);
  float d=min(shell,mirror);
  return tire<d?vec2(tire,12.):vec2(d,7.);
}

// Broken, embedded rock profiles give sand, lava and meadow their own real foreground depth.
float outcrop(vec3 q,vec3 scale,float seed){
  q/=scale;
  float rounded=(length(q)-1.)*.74;
  float face=max(abs(q.y+q.x*.22)-.78,abs(q.x-q.z*.24)-.94);
  return (max(rounded,face)+.09*sin(q.x*4.+seed)*sin(q.z*3.8-q.y))*
    min(scale.x,min(scale.y,scale.z));
}
vec2 terrainProp(vec3 p){
  float cell=mode(2.)?6.6:5.8;
  vec2 id=floor((p.xz+cell*.5)/cell);
  float seed=hash(id+19.);
  vec2 center=id*cell+vec2(seed-.5,hash(id+3.)-.5)*1.3;
  vec2 local=p.xz-center;
  float radius=mix(.62,1.55,seed);
  if(mode(0.))radius*=1.27;
  if(mode(6.)){
    radius*=.88;
    // Talus is anchored to the lower meadow, not repeated across steep distant ridges.
    if(length(center-vec2(0.,12.))>29.)return vec2(100.,14.);
  }
  float limit=max(abs(local.x),abs(local.y))-(radius+.61);
  if(limit>.42)return vec2(limit,14.);
  float clearance=mode(2.)?abs(center.x-2.5*sin(center.y*.16)-1.3*sin(center.y*.36)):abs(center.x);
  if(clearance<(mode(2.)?2.5:2.9)||seed<.28)return vec2(100.,14.);
  float base=ground(center);
  vec3 q=vec3(local.x,p.y-base-.11,local.y);
  if(mode(6.)){
    // Alternate low slabs, chunky erratics and fractured twin stones.
    // The seed is tied to the terrain lot, not to camera position or time.
    float shape=hash(id+31.);
    float angle=hash(id+9.)*6.2831853;
    vec2 rotated=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*q.xz;
    vec3 rock=vec3(rotated.x,q.y,rotated.y);
    float d;
    if(shape<.34){
      rock.y+=rock.x*.15;
      d=outcrop(rock,vec3(1.17,.37,.62)*radius,seed*19.);
    }else if(shape<.68){
      rock.x-=rock.y*.23;
      d=outcrop(rock,vec3(.85,.91,.77)*radius,seed*19.);
    }else{
      float mainRock=outcrop(rock+vec3(.24,.04,0.)*radius,vec3(.75,.63,.84)*radius,seed*19.);
      float chip=outcrop(rock-vec3(.59,-.12,.23)*radius,vec3(.43,.38,.48)*radius,seed*17.);
      d=min(mainRock,chip);
    }
    return vec2(d*.78,14.);
  }
  float d=outcrop(q,vec3(radius,radius*.68,radius*.80),seed*7.);
  float stone=outcrop(q-vec3(radius*.63,-.05,radius*.46),vec3(.66,.42,.52)*radius,seed*4.);
  return vec2(min(d,stone)*.83,14.);
}

vec3 fishSpace(vec3 p,float school){
  // Each fish steers along its own loop rather than sliding sideways.
  float side=mod(school,2.)*2.-1.;
  float lead=1.-step(1.5,school);
  float pace=.53+school*.042;
  float beat=uTime*(4.4+school*.36)+school*1.72;
  // A short surge follows each stroke; the phase stays monotonic.
  float phase=uTime*pace+.28*sin(uTime*.31+school*2.)+school*.96+.042*sin(beat-.72);
  float span=mix(1.78,2.34,lead);
  float arc=mix(.61,.68,lead)*side;
  // A slow current carries each orbit sideways. Include that drift in
  // the tangent so a fish entering a turn never slides against its nose.
  float tide=uTime*(.103+.008*school)+1.77*school;
  float lane=mix(side*(2.25+school*.63),-1.,lead)+1.24*sin(tide);
  float speed=pace+.0868*cos(uTime*.31+school*2.)+.042*(4.4+school*.36)*cos(beat-.72);
  float drift=1.24*(.103+.008*school)*cos(tide)/speed;
  vec3 q=p-vec3(lane+span*sin(phase),
    4.25+school*.23+side*.62+.47*sin(phase+.55)+.035*sin(beat)+.45*cos(tide),
    -school*6.-1.+arc*cos(phase));
  vec2 course=vec2(span*cos(phase)+drift,-arc*sin(phase));
  float run=length(course);
  vec2 heading=course/run;
  q.xz=vec2(-dot(q.xz,heading),dot(q.xz,vec2(heading.y,-heading.x)));
  // Follow the climb or descent relative to forward motion, especially
  // through the turn, rather than nodding at a fixed amplitude.
  // The normalized tangent already contains the cosine and sine of pitch.
  float rise=clamp(.47*cos(phase+.55)-.45*(.103+.008*school)*sin(tide)/speed,-.3425249*run,.3425249*run);
  vec2 pitch=normalize(vec2(run,rise));
  q.xy=mat2(pitch.x,pitch.y,-pitch.y,pitch.x)*q.xy;
  float bank=side*(.24*abs(sin(phase))+.061*sin(beat));
  q.yz=mat2(cos(bank),sin(bank),-sin(bank),cos(bank))*q.yz;
  q/=mix(.94+hash(vec2(school,3.))*.25,1.43,lead);
  // The wave runs down the body and opens out into the forked tail.
  float flex=smoothstep(-.67,1.43,q.x);
  q.z+=mix(.023,.36,flex)*sin(beat-q.x*2.65);
  q.y+=.044*flex*sin(beat-q.x*2.65+1.4);
  return q;
}

vec2 crownWind(vec2 id){
  // Gusts travel across neighbouring crowns with quiet intervals.
  float wind=uTime*.14+id.x*.43+id.y*.21;
  float gust=.58+.25*sin(wind)+.17*sin(.57*wind+.43*id.y);
  float phase=uTime*.55+id.x+id.y*.27+.37*sin(wind);
  return gust*vec2(.28*sin(phase),.12*sin(phase*.86+1.1));
}

const vec3 WorkOffice=vec3(-4.45,1.72,-14.5);
const vec3 WorkStore=vec3(-10.,1.46,-19.);

vec2 workPick(vec2 a,float d,float m){return d<a.x?vec2(d,m):a;}

mat2 workYawRotation;
mat2 workBucketRotation;
const vec3 pivot=vec3(.70,1.07,-.19);
vec3 wrist;
vec3 elbow;
void prepareWorkMachine(){
  vec4 cycle=workPhase;
  float f=cycle.x;
  float from=uHaul.z,to=WorkYaws.y;
  float swing=smoothstep(.395,.585,f);
  float back=smoothstep(.808,1.,f);
  float yaw=mix(from,to,swing*(1.-back));
  float c=cos(yaw),s=sin(yaw);
  workYawRotation=mat2(c,s,-s,c);
  float press=smoothstep(0.,.145,f);
  float raised=smoothstep(.285,.395,f);
  float settle=smoothstep(.79,1.,f);
  // Mount heights are in world units, relative to the same ground sampled
  // by the mound renderer. Teeth lower into the source as its crest drops.
  float digY=workDigHeight;
  float dumpY=1.47-WorkMachine.y;
  float reach=mix(WorkReach,2.72,cycle.z*(1.-swing));
  reach=mix(reach,WorkReach,settle);
  float elevation=mix(1.49,digY+.26,press);
  elevation=mix(elevation,2.42,raised);
  elevation=mix(elevation,dumpY+1.05,smoothstep(.585,.65,f));
  elevation=mix(elevation,1.49,settle);
  elevation=mix(elevation,digY+.36,uHaul.w);
  wrist=vec3(reach,elevation,-.19);
  // Two fixed lengths; solve the elbow instead of stretching either link.
  vec2 delta=wrist.xy-pivot.xy;
  float distanceToWrist=max(.01,length(delta));
  vec2 along=delta/distanceToWrist;
  const float boom=1.82, stick=1.54;
  float projection=(boom*boom-stick*stick+distanceToWrist*distanceToWrist)/(2.*distanceToWrist);
  float height=sqrt(max(.004,boom*boom-projection*projection));
  elbow=vec3(pivot.xy+along*projection+vec2(-along.y,along.x)*height,pivot.z);
  float roundTrip=smoothstep(.63,.73,f);
  float curl=-.32+1.19*cycle.z-1.49*roundTrip+.30*settle;
  workBucketRotation=mat2(cos(curl),sin(curl),-sin(curl),cos(curl));
}

vec3 workBucketAxes(vec3 rotated){
  vec3 bucket=rotated-wrist;
  bucket.xy=workBucketRotation*bucket.xy;
  return bucket;
}
vec2 workMachine(vec3 p){
  vec3 q=p-WorkMachine;
  float outer=box(q-vec3(1.0,1.75,0.),vec3(4.2,2.35,2.78));
  if(outer>.48)return vec2(outer,24.);
  vec3 track=vec3(q.x,q.y-.23,abs(q.z)-.81);
  vec2 hit=vec2(roundBox(track,vec3(1.43,.43,.32),.22),24.);
  hit=workPick(hit,roundBox(q-vec3(0.,.60,0.),vec3(1.35,.16,1.07),.10),24.);
  // Walking gear, recessed rollers, and exposed end hubs.
  vec3 wheels=vec3(track.x,track.y,abs(q.z)-1.108);
  for(int j=0;j<5;j++){
    vec2 axle=wheels.xy-vec2(float(j-2)*.51,0.);
    float rim=j==0||j==4?.267:.19;
    float wheel=max(length(axle)-rim,abs(wheels.z)-.046);
    float hub=max(length(axle)-rim*.42,abs(wheels.z-.052)-.021);
    hit=workPick(hit,wheel,30.);
    hit=workPick(hit,hub,27.);
  }
  float f=workPhase.x;
  float dumpY=1.47-WorkMachine.y;
  q.xz=workYawRotation*q.xz;
  hit=workPick(hit,roundBox(q-vec3(-.67,1.01,-.10),vec3(.94,.45,.94),.21),25.);
  hit=workPick(hit,box(q-vec3(-.98,1.05,.846),vec3(.47,.18,.022)),30.);
  hit=workPick(hit,box(q-vec3(-.94,1.53,-.38),vec3(.063,.27,.066)),24.);
  vec3 cab=q-vec3(.24,1.67,.58);
  hit=workPick(hit,roundBox(cab,vec3(.57,.65,.40),.087),26.);
  hit=workPick(hit,roundBox(cab-vec3(0.,.63,0.),vec3(.65,.079,.46),.043),25.);
  hit=workPick(hit,box(cab-vec3(-.12,-.07,.423),vec3(.026,.49,.03)),24.);
  hit=workPick(hit,box(cab-vec3(.0,-.51,.424),vec3(.51,.041,.035)),24.);
  hit=workPick(hit,box(cab-vec3(.58,-.34,-.25),vec3(.055,.074,.075)),31.);

  hit=workPick(hit,segment(q,pivot,elbow)-.19,25.);
  hit=workPick(hit,segment(q,elbow,wrist)-.145,25.);
  hit=workPick(hit,max(length((q-elbow).xy)-.139,abs(q.z-elbow.z)-.213),30.);
  hit=workPick(hit,max(length((q-wrist).xy)-.10,abs(q.z-wrist.z)-.264),27.);
  vec3 rodA=pivot+vec3(-.31,.18,.225),rodB=mix(pivot,elbow,.81)+vec3(0.,.05,.225);
  vec3 rodC=elbow+vec3(-.33,-.095,.205),rodD=mix(elbow,wrist,.68)+vec3(.12,.015,.205);
  hit=workPick(hit,segment(q,rodA,mix(rodA,rodB,.57))-.086,24.);
  hit=workPick(hit,segment(q,mix(rodA,rodB,.51),rodB)-.044,27.);
  hit=workPick(hit,segment(q,rodC,mix(rodC,rodD,.56))-.074,24.);
  hit=workPick(hit,segment(q,mix(rodC,rodD,.50),rodD)-.038,27.);
  vec3 bucket=workBucketAxes(q);
  float shell=roundBox(bucket-vec3(.08,-.24,0.),vec3(.37,.29,.40),.13);
  float scoop=max(shell,-box(bucket-vec3(.23,-.09,0.),vec3(.23,.28,.315)));
  hit=workPick(hit,scoop,24.);
  for(int j=0;j<4;j++){
    hit=workPick(hit,box(bucket-vec3(.40,-.41,(float(j)-1.5)*.184),vec3(.14,.048,.054)),27.);
  }
  float cargo=workPhase.z*(1.-smoothstep(.65,.76,f));
  if(cargo>.025){
    vec3 fill=bucket-vec3(.13,-.21,0.);
    float soil=length(fill/vec3(.278,.19,.335))-pow(cargo,.34);
    hit=workPick(hit,soil*.19,39.);
  }
  if(f>.645&&f<.807){
    // Clods drop under gravity from the lip into the rising receiving pile.
    for(int j=0;j<9;j++){
      float k=float(j);
      float age=(f-(.648+k*.0105))*7.4;
      if(age>=0.&&age<.39){
        float seed=hash(vec2(k,15.));
        vec3 clod=vec3(WorkReach+.30+(seed-.5)*.46+age*.22,
          dumpY+.48-5.8*age*age,-.19+(hash(vec2(k,8.))-.5)*.60);
        float d=length((q-clod)*vec3(1.3,1.,1.))-mix(.045,.105,seed);
        hit=workPick(hit,d,29.);
      }
    }
  }
  return hit;
}


float workTruckTravel(){
  return uHaul.y;
}
vec3 workTruckPosition(){
  float travel=workTruckTravel();
  vec2 bed=workPile(WorkYaws.y);
  vec2 course=vec2(sin(WorkTruckYaw),cos(WorkTruckYaw));
  return vec3(bed.x+course.x*travel,0.,bed.y+course.y*travel);
}
vec3 truckPosition;
float truckHeight;
float truckSlope;
void prepareWorkTruck(){
  truckPosition=workTruckPosition();
  vec2 course=vec2(sin(WorkTruckYaw),cos(WorkTruckYaw));
  vec2 center=truckPosition.xz;
  // Read both axles once per fragment, not again at each ray sample.
  float front=workBase(center+course*1.77);
  float rear=workBase(center-course*.89);
  truckSlope=clamp((front-rear)/2.66,-.14,.14);
  truckHeight=mix(rear,front,.89/2.66)-.30;
}
vec3 workTruckAxes(vec3 p){
  vec3 q=p-truckPosition;
  float c=cos(WorkTruckYaw),s=sin(WorkTruckYaw);
  q.xz=mat2(c,s,-s,c)*q.xz;
  q.y-=truckHeight;
  float slope=truckSlope;
  q.yz=mat2(1.,slope,-slope,1.)*q.yz*inversesqrt(1.+slope*slope);
  return q;
}
vec2 workTruck(vec3 p){
  float rough=box(p-truckPosition-vec3(0.,1.5,.6),vec3(2.3,1.9,2.75));
  if(rough>.30)return vec2(rough,32.);
  vec3 q=workTruckAxes(p);
  float bound=box(q-vec3(0.,1.36,.59),vec3(1.14,1.27,2.35));
  if(bound>.27)return vec2(bound,32.);
  vec2 hit=vec2(roundBox(q-vec3(0.,.81,.57),vec3(.80,.17,1.99),.09),24.);
  vec3 bed=q-vec3(0.,1.26,-.17);
  float pan=roundBox(bed,vec3(.94,.39,1.37),.095);
  float cavity=box(bed-vec3(0.,.22,0.),vec3(.81,.43,1.24));
  hit=workPick(hit,max(pan,-cavity),32.);
  float load=workLoad;
  if(load>.01){
    float dirt=1.13+load*.41*(1.-.44*length(vec2(bed.x,bed.z*.6)));
    dirt+=noise(bed.xz*9.)*.09*load;
    hit=workPick(hit,max(q.y-dirt,box(bed-vec3(0.,-.015,0.),vec3(.79,.42,1.22))),38.);
  }
  vec3 cab=q-vec3(0.,1.40,1.82);
  hit=workPick(hit,roundBox(cab,vec3(.91,.65,.61),.13),33.);
  hit=workPick(hit,box(cab-vec3(0.,.23,.594),vec3(.71,.25,.027)),35.);
  hit=workPick(hit,roundBox(cab-vec3(0.,-.24,.613),vec3(.43,.12,.029),.035),36.);
  vec3 lamp=vec3(abs(cab.x)-.65,cab.y+.32,cab.z-.611);
  hit=workPick(hit,roundBox(lamp,vec3(.15,.085,.032),.034),37.);
  for(int j=0;j<3;j++){
    float axle=j==0?1.77:(j==1?-.56:-1.22);
    vec3 wheel=vec3(q.z-axle,q.y-.63,abs(q.x)-.77);
    hit=workPick(hit,max(length(wheel.xy)-.36,abs(wheel.z)-.158),24.);
    hit=workPick(hit,max(length(wheel.xy)-.174,abs(wheel.z-.165)-.023),34.);
  }
  return hit;
}

vec2 workSite(vec3 p,float gap){
  vec2 hit=vec2(gap*.68,1.);
  float office=roundBox(p-WorkOffice,vec3(2.85,1.22,1.16),.06);
  float store=roundBox(p-WorkStore,vec3(2.28,.98,1.08),.06);
  hit=workPick(hit,office,20.);
  hit=workPick(hit,store,21.);
  if(office<1.0){
    vec3 q=p-WorkOffice;
    hit=workPick(hit,box(q-vec3(.84,-.16,1.20),vec3(.41,.93,.045)),22.);
    hit=workPick(hit,box(q-vec3(-1.15,.18,1.21),vec3(.71,.38,.067)),23.);
    hit=workPick(hit,box(q-vec3(-1.15,.60,1.32),vec3(.83,.056,.29)),20.);
  }
  vec2 machine=workMachine(p);
  if(machine.x<hit.x)hit=machine;
  vec2 truck=workTruck(p);
  if(truck.x<hit.x)hit=truck;
  // Pond poles and a simple aerator platform on the water.
  float edge=pondEdge(p.xz);
  if(abs(edge)<1.6 && p.y<2.4){
    vec3 pole=vec3(abs(p.x-13.)-6.75,p.y-.92,mod(p.z+2.4,4.8)-2.4);
    hit=workPick(hit,box(pole,vec3(.055,.72,.055)),27.);
  }
  vec3 paddle=p-vec3(PondAerator.x,.24,PondAerator.y);
  vec3 floatPod=vec3(abs(paddle.x)-.91,paddle.y+.053,paddle.z);
  hit=workPick(hit,roundBox(floatPod,vec3(.22,.15,.65),.08),28.);
  hit=workPick(hit,box(paddle-vec3(0.,.032,0.),vec3(.88,.050,.13)),27.);
  if(length(paddle.xz)<1.6){
    // Lower the axle so each blade crosses the .11 pond surface.
    vec3 wheel=paddle-vec3(0.,PaddleAxle,0.);
    float a=uTime*PaddleSpeed;
    wheel.yz=mat2(cos(a),sin(a),-sin(a),cos(a))*wheel.yz;
    float blades=min(box(wheel,vec3(.68,.05,PaddleRadius)),box(wheel,vec3(.68,PaddleRadius,.05)));
    hit=workPick(hit,blades,47.);
  }
  return hit;
}

vec3 workPaint(vec3 p,vec3 n,float id,float pixel){
  if(id==1.){
    float dirt=filteredFbm(p.xz*2.8,pixel*2.8);
    float rut=1.-smoothstep(.14,.48,workRuts(p.xz));
    float track=(.5+.5*cos(p.z*28.+p.x*5.))*rut*(1.-smoothstep(.013,.052,pixel));
    vec2 axis=p.x<1.96?workAxis(WestBank):workAxis(WorkYaws.x);
    float pile=pileShape(p.xz-(WorkMachine.xz+axis*(WorkReach+.30)),axis);
    vec3 wet=mix(vec3(.24,.15,.095),vec3(.52,.36,.23),dirt)*(.98-.25*rut-.09*track);
    if(p.z>1.){
      float offset=abs(haulOffset(p.xz));
      float road=smoothstep(1.,9.,p.z)*(1.-smoothstep(2.3,3.2,offset));
      float tyre=1.-smoothstep(.13,.40+pixel,abs(offset-.87));
      wet=mix(wet,mix(vec3(.42,.31,.20),vec3(.68,.53,.34),dirt)*(1.-.24*tyre),road);
    }
    // Compacted chevrons follow the same curved wheel paths as the pools.
    if(pixel<.12&&pondEdge(p.xz)>-.2){
      float course=p.x-2.1+1.2*sin(p.z*.115);
      float lug=abs(fract(p.z*3.9-abs(abs(course)-1.12)*2.1)-.5);
      float close=1.-smoothstep(.025,.12,pixel);
      wet*=1.-rut*close*.37*(1.-smoothstep(.09,.30,lug));
      // Offset stones with a buried shadow and a sunlit upper shoulder.
      vec2 uv=p.xz*vec2(3.9,4.7);
      float seed=hash(floor(uv));
      vec2 rock=fract(uv)-.32-.36*vec2(seed,fract(seed*27.));
      float radius=.064+.145*fract(seed*7.);
      float aa=max(.02,pixel*3.);
      float cover=close*(1.-rut)*smoothstep(.41,.68,seed)
        *smoothstep(.31,.63,noise(floor(uv)*.24));
      wet*=1.-.68*cover*(1.-smoothstep(radius,radius+aa+.07,length(rock-vec2(.07,.09))));
      vec3 stone=mix(vec3(.19,.135,.10),vec3(.64,.53,.39),smoothstep(-.15,.19,-rock.x-rock.y));
      wet=mix(wet,stone,cover*(1.-smoothstep(radius-aa,radius+aa,length(rock))));
    }
    return mix(wet,mix(vec3(.30,.137,.059),vec3(.68,.40,.20),dirt),pile*.88);
  }
  if(id==20.||id==21.){
    vec3 q=p-(id==20.?WorkOffice:WorkStore);
    float axis=abs(n.z)>abs(n.x)?q.x:q.z;
    float ribs=sin(axis*36.)*(1.-smoothstep(.018,.074,pixel));
    float rust=smoothstep(.54,.83,filteredFbm(vec2(axis*3.7,q.y*1.5),pixel*3.7));
    float base=1.-smoothstep(.86,1.20,abs(q.x));
    vec3 paint=id==20.?mix(vec3(.30,.52,.56),vec3(.57,.67,.62),base*.58):vec3(.56,.27,.15);
    float height=id==20.?1.22:.98;
    float width=abs(n.z)>abs(n.x)?(id==20.?2.85:2.28):(id==20.?1.16:1.08);
    float rim=min(width-abs(axis),height-abs(q.y));
    float rail=1.-smoothstep(.06,.13,rim);
    paint=mix(paint,vec3(.35,.17,.084),rust*.76)*(.91+.13*ribs);
    paint*=.57+.43*smoothstep(-height,-height+.47,q.y);
    paint=mix(paint,vec3(.13,.16,.15),rail*.84);
    if(id==21.&&n.z>.6){
      float hinge=abs(abs(axis)-1.51);
      paint*=.48+.52*smoothstep(.02,.08,abs(axis));
      paint=mix(paint,vec3(.65,.62,.52),1.-smoothstep(.025,.078,hinge));
    }
    return paint;
  }
  if(id==22.)return vec3(.37,.42,.40)*(.88+.12*sin(p.y*39.));
  if(id==23.||id==26.){
    vec3 q=p-(id==23.?WorkOffice:WorkMachine);
    float frame=id==23.?max(abs(q.y-.18)/.38,abs(q.x+1.15)/.71):max(abs(q.y-1.65)/.59,abs(q.x-.25)/.66);
    return mix(vec3(.075,.20,.25)+.13*pow(max(0.,n.y+.2),2.),vec3(.12,.14,.13),smoothstep(.82,.98,frame));
  }
  if(id==24.){
    vec3 q=p-WorkMachine;
    float tread=(.5+.5*cos(q.x*27.))*(1.-smoothstep(.022,.062,pixel))*step(.70,abs(q.z));
    return vec3(.115,.102,.083)*(.75+.45*tread)+vec3(.05,.024,.008)*noise(p.xz*3.);
  }
  if(id==25.)return mix(vec3(.52,.28,.053),vec3(.96,.64,.13),filteredFbm(p.xz*2.3,pixel*2.3));
  if(id==28.)return vec3(.55,.66,.50);
  // Blue enamel distinguishes moving blades from the fixed frame.
  if(id==47.)return vec3(.13,.42,.54);
  if(id==29.||id==38.||id==39.){
    // The haul load is shaded in bed coordinates so its clods travel with it.
    vec3 samplePos=id==38.?workTruckAxes(p):p;
    if(id==39.){
      vec3 rotated=p-WorkMachine;
      rotated.xz=workYawRotation*rotated.xz;
      samplePos=workBucketAxes(rotated);
    }
    // Keep broad clod shades as the soil recedes; fade sub-pixel grains.
    vec2 soil=samplePos.xz+samplePos.y*vec2(.39,.34);
    float clods=noise(soil*4.8);
    float grain=bandNoise(soil*18.,pixel*18.);
    return mix(vec3(.28,.115,.047),vec3(.65,.34,.155),clods*.68+grain*.32);
  }
  if(id==30.)return vec3(.19,.19,.165)*(.79+.21*sin(p.x*77.));
  if(id==31.)return vec3(.95,.78,.41);
  if(id==32.){
    vec3 q=workTruckAxes(p);
    return vec3(.48,.275,.095)*(.84+.16*sin(q.z*25.)*(1.-smoothstep(.02,.08,pixel)));
  }
  if(id==33.){
    // Splash marks stay on the cab as it moves, and thin out above the wheels.
    vec3 q=workTruckAxes(p);
    vec2 uv=vec2(q.z+q.x*.82,q.y);
    float splatter=filteredFbm(uv*vec2(8.,12.),pixel*12.);
    float lower=1.-smoothstep(1.02,1.46,q.y);
    float streaks=smoothstep(.37,.68,splatter);
    return mix(vec3(.72,.74,.68),vec3(.27,.17,.103),lower*(.31+.48*streaks));
  }
  if(id==36.||id==37.){
    vec3 q=workTruckAxes(p)-vec3(0.,1.40,1.82);
    if(id==37.){
      float lens=abs(q.x)-.65;
      float amber=smoothstep(.065,.095,lens);
      float gleam=smoothstep(-.36,-.26,q.y);
      return mix(mix(vec3(.61,.66,.66),vec3(.94,.93,.78),gleam),
        vec3(.83,.42,.095),amber);
    }
    float rail=(.5+.5*cos((q.y+.24)*116.))*(1.-smoothstep(.014,.044,pixel));
    return mix(vec3(.065,.074,.073),vec3(.25,.27,.25),.19+rail*.74);
  }
  if(id==35.){
    // Keep the glass, gasket and parked wipers in the moving cab's axes.
    vec3 q=workTruckAxes(p)-vec3(0.,1.63,2.414);
    float edge=max(abs(q.x)/.71,abs(q.y)/.25);
    float trim=smoothstep(.82,.98,edge);
    float pane=smoothstep(-.19,.23,q.y+q.x*.11);
    vec3 glass=mix(vec3(.08,.16,.18),vec3(.27,.40,.45),pane);
    float wiper=1.-smoothstep(.012,.012+max(pixel,.008),
      segment(vec3(abs(q.x),q.y,0.),vec3(.07,-.184,0.),vec3(.55,-.127,0.)));
    wiper*=1.-smoothstep(.032,.082,pixel);
    return mix(glass,vec3(.057,.065,.064),max(trim,wiper*.92));
  }
  if(id==34.){
    vec3 q=workTruckAxes(p);
    float axle=q.z>.6?1.77:(q.z>-.89?-.56:-1.22);
    vec2 hub=vec2(q.z-axle,q.y-.63);
    float r=length(hub);
    float phase=atan(hub.y,hub.x)+workTruckTravel()/.36;
    float bolts=(1.-smoothstep(.34,.68,abs(sin(phase*3.))))
      *smoothstep(.062,.085,r)*(1.-smoothstep(.11,.14,r));
    return mix(vec3(.145,.15,.14),vec3(.49,.49,.42),.23+.61*bolts);
  }
  return vec3(.36,.40,.39);
}

vec2 forestOffset(vec2 cell){
  return (vec2(hash(cell+vec2(19.,42.)),hash(cell+vec2(71.,13.)))-.5)*2.0;
}
vec2 forestRayXZ=vec2(0.);
float ruralRayX=0.;
vec2 scene(vec3 p){
  float groundGap=p.y-ground(p.xz);
  if(mode(7.))return workSite(p,groundGap);
  float d=groundGap*(mode(3.)?1.:(mode(4.)||mode(5.))?.65:.35);
  vec2 hit=vec2(d,1.);
  if(mode(0.)||mode(2.)||mode(6.)){
    vec2 rock=terrainProp(p);
    if(rock.x<hit.x)hit=rock;
  }
  if(mode(3.)){
    vec2 id=floor((p.xz+3.5)/7.);
    vec2 q=p.xz-id*7.;
    float t=taipeiTower(p-Taipei101);
    if(t<hit.x)hit=vec2(t,3.);
    // Joined sidewalks leave openings where the cross streets meet the avenue.
    float crossStreet=abs(mod(p.z+3.5,7.)-3.5);
    float sidewalk=max(max(2.94-abs(p.x),crossStreet-2.65),p.y+.49)*.75;
    if(sidewalk<hit.x)hit=vec2(sidewalk,11.);
    // Reserve the lots under the podium and the forecourt in front.
    bool plaza=abs(id.x+1.5)<1. && abs(id.y+5.)<1.5;
    if(abs(id.x)>.1 && id.y>=-7. && !plaza){
      vec3 buildingP=vec3(q.x,p.y+.6,q.y);
      if(abs(id.x)==1.&&id.y>=-4.&&mod(id.y+id.x,3.)!=0.){
        vec2 building=streetHouse(buildingP,id);
        if(building.x<hit.x)hit=building;
      }else{
        float building=cityBlock(buildingP,id,hash(id));
        if(building<hit.x)hit=vec2(building,2.);
      }
    }
    // In the foreground an empty lot must not skip the next block's facade.
    if(p.z>-70.&&p.y<14.){
      float blockEdge=max(.32,3.5-max(abs(q.x),abs(q.y))+.16);
      hit.x=min(hit.x,blockEdge);
    }
    // The taxi recedes in the right lane; the bus approaches on the left.
    vec2 car=cityCar(carAxes(p,1.),1.);
    if(car.x<hit.x)hit=car;
    vec2 bus=streetBus(busAxes(p));
    if(bus.x<hit.x)hit=bus;
  }
  if(mode(4.)){
    float cell=10.;
    vec2 id=floor((p.xz+cell*.5)/cell);
    vec2 q=mod(p.xz+cell*.5,cell)-cell*.5;
    float rand=hash(id);
    bool nearby=id.y>=-4.&&length(id*cell-vec2(0.,12.))<53.;
    if(abs(id.x)>.1 && rand>.39 && nearby){
      float base=ground(id*cell);
      float h=1.44+rand*.95;
      vec2 halfSize=vec2(2.65+rand*.54,2.38+hash(id+3.)*.42);
      vec3 house=vec3(q.x,p.y-base,q.y);
      if(rand>.64)house.xz=house.zx;
      float wall=box(house-vec3(0.,(h-.48)*.5,0.),vec3(halfSize.x,(h+.48)*.5,halfSize.y));
      float gable=house.y-h+abs(house.x)*.38-halfSize.x*.38;
      wall=min(wall,max(max(abs(house.z)-halfSize.y,abs(house.x)-halfSize.x),max(gable,h-house.y))*.91);
      // Measure the roof in pitch space: the clay slab has an actual fascia
      // and a small bevel, not the squared-off ends of an infinite plane.
      vec2 slope=vec2(abs(house.x),house.y-h-halfSize.x*.38);
      vec2 pitch=mat2(.9348,.3552,-.3552,.9348)*slope;
      float run=(halfSize.x+.24)/.9348;
      float roof=roundBox(vec3(pitch.x-run*.44,pitch.y,house.z),
        vec3(run*.56,.093,halfSize.y+.22),.035);
      // Keep the ridge tile seated inside the slab with recessed, rounded ends.
      float ridgeY=h+halfSize.x*.38;
      float ridgeEnd=halfSize.y+.14;
      float ridgeCap=segment(house,vec3(0.,ridgeY-.005,-ridgeEnd),
        vec3(0.,ridgeY-.005,ridgeEnd))-.103;
      float sill=box(house-vec3(0.,.10,0.),vec3(halfSize.x+.13,.14,halfSize.y+.09));
      float building=min(wall,sill);
      float tiles=min(roof,ridgeCap);
      // Some farmhouses use a low concrete slab instead of a clay gable.
      if(rand>.77){
        building=min(box(house-vec3(0.,(h-.48)*.5,0.),
          vec3(halfSize.x,(h+.48)*.5,halfSize.y)),sill);
        tiles=roundBox(house-vec3(0.,h+.10,0.),
          vec3(halfSize.x+.19,.14,halfSize.y+.21),.038);
      }
      if(building<hit.x)hit=vec2(building,2.);
      if(tiles<hit.x)hit=vec2(tiles,15.);
    }
    // Without a cell guard a ray can jump from an empty plot past the side of the next house.
    float lot=max(.22,5.-max(abs(q.x),abs(q.y))+.05);
    if(p.z>-58.&&p.y<7.)hit.x=min(hit.x,lot);
  }
  // End the forest at a complete row, not at the ray's distance cap.
  // A ray clipped through the last tree can otherwise leave a floating sliver.
  if(mode(5.)&&p.z>=-73.5){
    vec2 id=floor((p.xz+3.5)/7.);
    vec2 lot=mod(p.xz+3.5,7.)-3.5;
    vec2 offset=forestOffset(id);
    // Irregular root placement without introducing a seam at the lot edge.
    float interior=1.-smoothstep(1.,3.45,max(abs(lot.x),abs(lot.y)));
    vec2 q=lot-offset*interior;
    float r=hash(id),h=5.2+r*5.3;
    float y=p.y-ground(id*7.+offset*.75);
    float trunkRadius=.16+r*.14;
    // Long buttress flutes carry the root flare into the lower trunk.
    float flutes=.5+.5*cos(atan(q.y,q.x)*5.+r*6.);
    float roots=(1.-smoothstep(.05,1.34,y))*(.23+.32*flutes)
      +(.10+.07*flutes)*(1.-smoothstep(.4,h*.54,y));
    vec2 bend=vec2(sin(id.x+id.y*.7),cos(id.y-id.x*.5))*.46;
    vec2 axis=q-bend*smoothstep(0.,h,y);
    // Seat the roots below the sloping terrain at each sample, not at
    // the elevation of the cell centre, which can leave a planar gap.
    // Retain girth up to the first fork; taper above the branch collar.
    float girth=(trunkRadius+.064)*(1.-.58*smoothstep(.38,.99,y/h));
    float trunk=max(length(axis)-girth-roots,
      max(-groundGap-.30,y-h*.98));
    vec2 sway=crownWind(id);
    vec3 canopy=vec3(q.x+sway.x,(y-h)*1.5,q.y+sway.y);
    float side=id.x+id.y;
    // Layer the crown around separated branch tips, leaving gaps between outer lobes.
    vec2 branchSide=vec2(sin(r*6.283),cos(r*6.283));
    float leaf=length(canopy*vec3(1.08,1.18,1.09))-(.88+r*.40);
    // An enclosing box provides only a conservative lower bound. Skip
    // crown detail when ground/trunk are already closer than that bound.
    bool canBranch=y>h*.48&&y<h+.85&&dot(q,q)<2.9*2.9;
    float crownBound=box(canopy,vec3(4.05,2.90,4.05));
    bool canCrown=crownBound*.50<min(hit.x,trunk)+.13;
    float near=1.-smoothstep(11.,40.,length(vec2(id.x*7.-3.4,id.y*7.-8.)));
    for(int k=0;k<5;k++){
      if(!canCrown&&!canBranch)break;
      // A different crown habit per stem; keep the tip and its limb paired.
      float angle=float(k)*(2.18+.44*r)+side*1.7+r*4.1;
      vec2 branch=vec2(cos(angle),sin(angle));
      float variation=hash(id+vec2(float(k),17.));
      // Outer branches lag the main crown and flex more than the trunk.
      // Suppress the extra silhouette detail in the distant windbreak.
      float gust=0.,flick=0.;
      if(near>0.){
        gust=sin(uTime*.78+side*.73-angle)*near;
        flick=sin(uTime*1.13+variation*6.28+side)*near;
      }
      vec2 tip=branch*(1.01+variation*.73+.105*gust)+branchSide*.16
        +vec2(-branch.y,branch.x)*(.11*flick);
      float tipY=(variation-.5)*1.99+.15*gust+.35*branchSide.x*branch.y;
      if(canCrown){
      vec3 spray=canopy-vec3(tip.x,tipY,tip.y);
      float lobe=length(spray*vec3(1.08-.18*r,.93+.55*variation,1.+.16*r))-(.49+variation*.30+r*.12);
      if(near>.2){
        vec3 tuft=spray-vec3(branch.x*.34,.40+.12*flick,branch.y*.34);
        float tuftDistance=length(tuft*vec3(1.12,1.40,1.12))-(.40+.23*variation);
        lobe=min(lobe,mix(lobe,tuftDistance,near));
      }
      // Blend the foliage at the join instead of leaving isolated sharp lips.
      float join=max(.19-abs(leaf-lobe),0.)/.19;
      leaf=min(leaf,lobe)-join*join*.0475;
      }
      if(canBranch){
        // Branch tips and leaf lobes use the same position and wind displacement.
        vec3 limb=vec3(q.x,y,q.y);
        vec3 end=vec3(tip.x-sway.x,h+tipY/1.5,tip.y-sway.y);
        float startY=h*(.50+variation*.28);
        vec2 start=bend*smoothstep(0.,h,startY);
        vec3 joint=vec3(start.x,startY,start.y);
        vec3 elbow=mix(joint,end,.51)+vec3(branch.y*.31,-.13-.54*r,-branch.x*.31);
        vec3 a=elbow-joint,b=end-elbow;
        float u=clamp(dot(limb-joint,a)/dot(a,a),0.,1.);
        float v=clamp(dot(limb-elbow,b)/dot(b,b),0.,1.);
        float branchWidth=trunkRadius*(.53-.14*float(k)/2.);
        float lower=length(limb-joint-a*u)-mix(branchWidth,branchWidth*.66,u);
        float upper=length(limb-elbow-b*v)-mix(branchWidth*.66,.021,v);
        float fork=min(lower,upper);
        float forkJoin=max(.105-abs(trunk-fork),0.)/.105;
        trunk=min(trunk,fork)-forkJoin*forkJoin*.02625;
      }
    }
    if(trunk<hit.x)hit=vec2(trunk,4.);
    // Break the outline into dense irregular foliage clusters, including at grazing angles.
    if(canCrown&&abs(leaf)<.8){
      vec2 crownUV=vec2(canopy.x+canopy.y*.49,canopy.z-canopy.y*.66);
      float clusters=fbm(crownUV*2.8+id);
      // Keep the broad lobes in the silhouette. Tiny surface detail belongs
      // in filtered shading, not in a distance field that can drop hits.
      float fine=1.-smoothstep(22.,52.,-p.z);
      leaf+=mix(.10,.34,fine)*(clusters-.57);
    }
    // A hanging stem follows the same crown and is depth-tested by
    // the ordinary ray marcher. The leaves alternate down the stem.
    if(near>.05&&r>.19&&y<h+.4){
      float drop=h-y;
      float fall=1.45+3.26*fract(r*13.);
      vec2 curl=vec2(sin(drop*2.8+r*17.),cos(drop*2.4))*.085;
      // A disturbance travels down the stem, with no motion at the anchor.
      float swing=uTime*.83+id.y-.46*drop;
      vec2 vine=canopy.xz-branchSide*.61-curl-.047*drop*vec2(sin(swing),.61*cos(swing+.3));
      float stem=max(length(vine)-.039,max(-drop,drop-fall));
      if(dot(vine,vine)<.22){
        float slot=drop*3.35+r*12.;
        float flank=mod(floor(slot),2.)*2.-1.;
        vec3 blade=vec3((vine.x-.119*flank)*.65,(fract(slot)-.5)*.49-.37*flank*vine.x,vine.y);
        stem=min(stem,max(length(blade)-.087,max(-drop,drop-fall+.12)));
      }
      leaf=min(leaf,stem);
    }
    leaf*=.57;
    if(canCrown&&leaf<hit.x)hit=vec2(leaf,5.);
    // The next lot can contain a new crown even when this lot's SDF is large.
    // Stay near the boundary while in the tree layer, but never hit the guard itself.
    if(y>.65&&y<12.5&&p.z>=-73.5){
      float guard=3.55-max(abs(lot.x),abs(lot.y));
      if(dot(forestRayXZ,forestRayXZ)>.0001){
        // Only the exit wall in the direction of travel can introduce a new
        // tree. The ground and this cell's tree still limit the distance.
        vec2 exitWall=(3.5-sign(forestRayXZ)*lot)/max(abs(forestRayXZ),vec2(.0001));
        guard=max(guard,min(exitWall.x,exitWall.y));
      }
      hit.x=min(hit.x,max(.15,guard));
    }
  }
  if(mode(0.)){
    float school=floor((-p.z+2.)/6.);
    if(school>=1.&&school<6.){
      vec3 f=fishSpace(p,school);
      float fish=(length(f*vec3(.91,2.65+max(f.x,0.)*.5,3.9))-.95)*.25;
      // A tapering peduncle leads into one forked tail, sharing the body's bend.
      float stem=segment(f,vec3(.84,0.,0.),vec3(1.15,0.,0.))-.074;
      vec3 fin=f-vec3(1.07,0.,0.);
      float y=abs(fin.y);
      float fork=max(max(-fin.x-.085,fin.x-.25-y*.46),
        max(y-.085-fin.x*.63,max(0.,fin.x-.08)*.83-y-.025));
      float tail=max(abs(fin.z)-mix(.045,.021,smoothstep(0.,.36,fin.x)),fork)*.79;
      float dorsal=max(abs(f.z+f.y*.14)-.035,
        max(abs(f.x-.14)*.87+abs(f.y-.31)*1.24-.25,f.y-.49+f.x*.21));
      float finSpan=max(0.,abs(f.z)-.13);
      // Keep the fin root seated. The tips flex with a slight left/right
      // phase offset instead of both fins opening in lockstep.
      float finPhase=uTime*(3.2+school*.23)+school*1.72+sign(f.z)*.38;
      float finStroke=.40*sin(finPhase-finSpan*3.);
      float finTip=smoothstep(0.,.23,finSpan);
      float pectoral=max(abs(f.y+.13+finSpan*(.38+finStroke*finTip))-.038,
        abs(f.x-.17-finSpan*.78)*1.34+abs(finSpan-.10)*1.23-.19);
      // Blend only the tail root, keeping its two thin tips distinct.
      float tailJoin=max(.065-abs(stem-tail),0.)/.065;
      float tailAssembly=min(stem,tail)-tailJoin*tailJoin*.01625;
      float bodyJoin=max(.07-abs(fish-tailAssembly),0.)/.07;
      float body=min(fish,tailAssembly)-bodyJoin*bodyJoin*.0175;
      float silhouette=min(body,min(dorsal,pectoral));
      if(silhouette<hit.x)hit=vec2(silhouette*.92,6.);
    }
  }
  if(mode(4.)){
    float z=mod(p.z+uTime*2.+2.,27.)-13.5;
    float center=p.z-z;
    // Keep repeated traffic in the visible valley. Reject points outside
    // its lane before sampling the road grade under both axles.
    // A ray moving away from the lane cannot hit a car farther along it.
    // Do not let the moving car's bounds change steps toward static roofs.
    bool leavesLane=(p.x<-.37&&ruralRayX<0.)||(p.x>1.63&&ruralRayX>0.);
    if(center>-42.&&!leavesLane){
      float lane=box(vec3(p.x-.63,p.y-1.95,z),vec3(.68,2.60,1.39));
      if(lane<min(hit.x,.31)){
        mat2 roadRotation;
        vec2 car=ruralCar(ruralCarAxes(p,center,roadRotation));
        if(car.x<hit.x)hit=car;
      }else if(lane>0.)hit.x=min(hit.x,lane);
    }
  }
  return hit;
}

// Two independent winds: pale high streaks above a thicker, warm cloud bank.
vec3 cityClouds(vec3 col,vec3 ray,float glare){
  float elevation=max(ray.y,0.);
  vec2 nearUV=ray.xz*vec2(1.55,2.35)/(.34+elevation)
    +vec2(.012,.0017)*uTime+vec2(1.6,-.9);
  vec2 highUV=ray.xz*vec2(1.15,4.2)/(.61+elevation)
    +vec2(.005,-.0023)*uTime+vec2(-5.1,2.7);
  float pixel=max(1.,.83*uSize.y/uSize.x)/uSize.y;
  float high=filteredFbm(highUV,7.*pixel);
  col=mix(col,vec3(.41,.46,.59),smoothstep(.49,.77,high)*smoothstep(.11,.59,ray.y)*.27);

  float footprint=pixel*2.35*(1./(.34+elevation)+1./pow(.34+elevation,2.));
  float density=filteredFbm(nearUV,footprint);
  float upwind=filteredFbm(nearUV+vec2(-.22,-.13),footprint);
  // Both the lit rim and the dark core use the same advected coordinates.
  float transmission=1.-smoothstep(.39,.74,density);
  float rim=smoothstep(.01,.24,density-upwind);
  vec3 bank=mix(vec3(.32,.30,.38),vec3(.96,.66,.44),.48*rim+.36*glare);
  return mix(col,bank,(1.-transmission)*smoothstep(-.035,.16,ray.y)*.72);
}

// Cartesian, world-space relief. The two height channels interpolate
// together, including across byte carries. B stores sun visibility.
uniform highp sampler2D uRelief;
vec2 rangeUV(vec2 p){return .5+(p-vec2(0.,12.))/240.;}
float elevationAt(vec2 p){
  return dot(texture2D(uRelief,rangeUV(p)).rg,vec2(63.75,.2490234375));
}

float rangeHit(vec3 eye,vec3 ray,float end,float start,out float coverage){
  coverage=1.;
  float closest=100.,at=0.,hit=0.;
  for(int i=0;i<102;i++){
    float t=start+float(i);
    vec3 p=eye+ray*t;
    if(t>end||p.y>44.)break;
    float gap=p.y-elevationAt(p.xz);
    if(gap<closest){closest=gap;at=t;}
    if(gap<=0.){hit=t;break;}
  }
  // Resolve a narrow summit between two samples instead of cutting
  // a regular row of notches in the skyline as the view turns.
  if(hit==0.&&closest<2.5){
    float span=.5;
    for(int i=0;i<4;i++){
      float center=at;
      for(int side=-1;side<=1;side+=2){
        float t=clamp(center+span*float(side),start,end);
        vec3 q=eye+ray*t;
        float gap=q.y-elevationAt(q.xz);
        if(gap<closest){closest=gap;at=t;}
      }
      span*=.5;
    }
    if(closest<=0.)hit=at;
    else{
      float width=at*max(1./uSize.y,.83/uSize.x);
      coverage=.5*(1.-smoothstep(0.,width,closest));
      if(coverage>0.)return at;
    }
  }
  if(hit==0.)return 0.;
  float lo=hit-1.,hi=hit;
  for(int i=0;i<6;i++){
    float mid=(lo+hi)*.5;
    vec3 q=eye+ray*mid;
    if(q.y>elevationAt(q.xz))lo=mid;else hi=mid;
  }
  return hi;
}

vec3 mountains(vec3 p,float depth,vec3 ray){
  vec2 e=vec2(.34,0.);
  vec3 n=normalize(vec3(elevationAt(p.xz-e)-elevationAt(p.xz+e),2.*e.x,
                        elevationAt(p.xz-e.yx)-elevationAt(p.xz+e.yx)));
  vec3 sun=normalize(vec3(-.45,.62,-.64));
  float direct=texture2D(uRelief,rangeUV(p.xz)).b;
  float lit=max(0.,dot(n,sun))*(.14+.86*direct);
  float foot=depth*max(1./uSize.y,.83/uSize.x);
  float cuts=bandNoise(p.xz*1.65+p.y*.91,foot*1.65);
  float spurs=fbm(p.xz*.27);
  float shadow=1.-smoothstep(.26,.82,n.y);
  float low=1.-smoothstep(2.,14.,p.y);
  vec3 mat,light=vec3(.29,.36,.47)+vec3(.93,.81,.66)*lit;
  vec3 air=vec3(.59,.71,.81);
  float mist=.11+.49*smoothstep(38.,112.,depth)+low*.15;
  if(mode(6.)){
    // Snow collects on shelves and in shaded couloirs, not on the
    // exposed faces of every cliff at a single fixed altitude.
    float bed=bandNoise(vec2(dot(p.xz,vec2(.42,-.26)),p.y*.92+p.x*.39+p.z*.63+spurs*2.1),foot*1.8);
    vec3 cliff=mix(vec3(.18,.18,.20),vec3(.52,.51,.49),bed*.52+cuts*.48);
    float line=p.y+spurs*6.+cuts*2.-lit*2.5;
    float snow=smoothstep(17.,21.,line)*smoothstep(.26,.72,n.y+.32*(bed-.5)+.18*(cuts-.5));
    vec3 fir=mix(vec3(.054,.116,.092),vec3(.25,.32,.17),cuts);
    vec3 grass=mix(vec3(.18,.25,.10),vec3(.52,.54,.23),spurs);
    float forest=smoothstep(.26,.53,noise(.11*p.xz)+.22*(cuts-.5))*(1.-smoothstep(6.,11.,p.y));
    vec3 hill=mix(grass,fir,forest);
    mat=mix(hill,cliff,max(shadow,smoothstep(9.,16.,line)));
    mat=mix(mat,vec3(.94,.96,1.),snow);
    // Let the pasture continue up the foot of the hills before the tree line.
    float footGrass=1.-smoothstep(1.6,5.6,p.y+.7*spurs);
    mat=mix(mat,vec3(.33,.40,.16)*(.74+.47*cuts),footGrass);
    light=mix(light,vec3(.86,.86,.74),footGrass*.74);
    light*=.87+.28*smoothstep(.2,.7,noise(.066*p.xz+uTime*vec2(.037,.006)));
  }else if(mode(2.)){
    mat=mix(vec3(.107,.074,.076),vec3(.36,.23,.17),.41*cuts+.59*spurs);
    light=vec3(.42,.35,.39)+vec3(.78,.36,.16)*lit;
    light+=vec3(1.,.28,.035)*max(0.,dot(n,normalize(vec3(0.,14.,-42.)-p)))*.73;
    air=vec3(.32,.119,.068);
    mat=mix(vec3(.26,.20,.17),mat,smoothstep(.3,4.5,p.y));
    light=mix(vec3(.84,.76,.70),light,smoothstep(.25,3.,p.y));
  }else{
    mat=mix(vec3(.08,.17,.135),vec3(.44,.52,.23),spurs*.71+cuts*.29);
    mat*=.72+.52*cuts;
    air=vec3(.62,.74,.78);
    mist+=.09;
    mat*=.68+.36*smoothstep(1.,4.,p.y+cuts*1.15);
  }
  return mix(mat*light,air,mist);
}

vec3 starChart(vec2 s){
    vec2 cell=floor(s);
    float seed=hash(cell);
    vec2 center=.35+.30*vec2(hash(cell+11.),hash(cell-7.));
    float magnitude=hash(cell+23.);
    float radius=mix(.08,.24,pow(magnitude,2.));
    float footprint=max(248./uSize.y,248./uSize.x)*.65;
    float widen=min(.32,radius+footprint);
    // Integrate the footprint instead of switching faint stars on and off
    // as camera motion moves them between screen pixels.
    float star=step(.988,seed)*(1.-smoothstep(0.,widen,length(fract(s)-center)));
    star*=radius*radius/(widen*widen);
    vec3 starlight=mix(vec3(.66,.80,1.),vec3(1.,.85,.69),hash(cell+37.));
    return star*starlight*mix(.45,2.3,pow(magnitude,3.));
}

vec3 atmosphere(vec3 ray){
  float up=clamp(ray.y*1.65+.16,0.,1.);
  if(mode(1.)){
    // Equal-area charts overlap at the equator; neither the side nor
    // the rear can collapse to the old projection's ring of stretched stars.
    float seam=smoothstep(-.12,.12,ray.z);
    vec2 front=ray.xy*274.*inversesqrt(max(.86,1.-ray.z));
    vec2 back=ray.xy*274.*inversesqrt(max(.86,1.+ray.z))+91.;
    vec3 stars=vec3(0.);
    vec3 clouds=vec3(0.);
    if(seam<1.){
      stars+=(1.-seam)*starChart(front);
      clouds+=(1.-seam)*vec3(fbm(front*.19),fbm(front*.038),noise(front*1.6));
    }
    if(seam>0.){
      stars+=seam*starChart(back);
      clouds+=seam*vec3(fbm(back*.19),fbm(back*.038),noise(back*1.6));
    }
    // A diffuse stellar band cut by a winding, clumpy dust lane.
    float grain=clouds.x;
    float lane=ray.y-.26+.48*ray.x+.081*(grain-.5);
    float dust=exp(-abs(lane)*8.)*(.11+.57*grain)*clouds.y;
    dust*=1.-.81*exp(-abs(lane+.026)*65.);
    dust+=.042*smoothstep(.77,.98,clouds.z)*exp(-abs(lane)*6.);
    // A warmer galactic core opposite Earth. Direction space avoids a seam
    // as the camera crosses the rear meridian.
    vec2 core=(ray.xy-vec2(.19,.155))*vec2(1.7,3.9);
    core.y+=.88*core.x;
    float bulge=exp(-dot(core,core)*2.8)*smoothstep(.48,.91,ray.z);
    float halo=exp(-abs(lane)*3.6)*smoothstep(.16,.85,ray.z);
    vec3 glow=vec3(.64,.38,.22)*bulge*(.13+grain*.39+dust*1.5);
    glow+=vec3(.083,.104,.205)*halo*grain*(.38+grain);
    return vec3(.011,.019,.051)+glow+dust*vec3(.35,.44,.72)
      +stars;
  }
  vec3 a=vec3(.72,.79,.79),b=vec3(.19,.38,.59);
  if(mode(0.)){a=vec3(.025,.18,.24);b=vec3(.13,.53,.6);}
  if(mode(2.)){a=vec3(.42,.16,.10);b=vec3(.12,.067,.085);}
  if(mode(3.)){a=vec3(.55,.32,.29);b=vec3(.055,.10,.22);}
  if(mode(5.)){a=vec3(.51,.67,.52);b=vec3(.21,.40,.42);}
  if(mode(7.)){a=vec3(.80,.77,.66);b=vec3(.27,.48,.60);}
  vec3 col=mix(a,b,up);
  vec2 uv=ray.xz/max(.13,ray.y+.24);
  vec3 sun=normalize(vec3(-.45,.32,-.9));
  float glare=max(0.,dot(ray,sun));
  if(mode(0.)){
    // Uneven fans converge at a light source above the camera. Sample
    // angular noise rather than repeating equally spaced radial stripes.
    // A hard lower bound bent every shaft at the same elevation.
    // Soften the projection and give way to surface ripples overhead.
    float elevationGap=1.04-ray.y;
    float fan=(ray.x+.36)/sqrt(elevationGap*elevationGap+.0484);
    float drift=uTime*.18;
    float beams=noise(vec2(fan*11.+drift,drift))*.66
               +noise(vec2(fan*46.+.38*sin(ray.y*17.+fan*8.+drift)-drift,drift*.63))*.34;
    float opening=exp(-3.8*abs(ray.x+.34)-2.*abs(ray.y-.56));
    vec3 water=mix(vec3(.004,.058,.112),vec3(.033,.34,.42),smoothstep(-.14,.46,ray.y));
    water+=vec3(.15,.45,.46)*opening;
    water+=vec3(.109,.29,.26)*smoothstep(-.09,.32,ray.y)*smoothstep(.18,.98,beams)
             *(1.-.94*smoothstep(.46,.92,ray.y));
    if(ray.y>.12){
      vec2 waves=ray.xz/(ray.y+.07)*vec2(4.,12.);
      waves.x+=.48*sin(waves.y*.67+uTime*.6);
      waves.y+=.62*sin(waves.x*2.1-drift)+.21*cos(waves.x*5.+drift*2.);
      float swell=noise(waves+drift)+.43*noise(waves*2.7-drift);
      water+=smoothstep(.12,.47,ray.y)*(swell-.53)*vec3(.17,.36,.32);
    }
    return water;
  }
  if(mode(3.))return cityClouds(col,ray,glare)+pow(glare,35.)*vec3(.6,.37,.16);
  // Advect the whole deck in world space, including its shaded side. A
  // smooth projection avoids the kink and compressed streaks at the horizon.
  float elevation=ray.y+.25;
  float projection=sqrt(elevation*elevation+.029);
  vec2 cloudUV=ray.xz/projection*vec2(2.8,1.7)+uTime*vec2(.021,.004);
  float lens=max(1.,.83*uSize.y/uSize.x)/uSize.y;
  float footprint=2.8*lens*(1./projection+abs(elevation)/(projection*projection*projection));
  float cloudField=filteredFbm(cloudUV,footprint*1.35);
  float cloud=smoothstep(.40,.73,cloudField)*smoothstep(-.06,.14,ray.y);
  float silver=max(0.,cloudField-filteredFbm(cloudUV+vec2(.19,.34),footprint*1.35));
  if(mode(2.))return mix(col,vec3(.2,.11,.10),cloud*.8)+pow(glare,13.)*vec3(.43,.15,.05);
  vec3 cloudColor=mix(vec3(.43,.49,.55),vec3(.96,.89,.77),clamp(silver*2.1+glare*.40,0.,1.));
  return mix(col,cloudColor,cloud*.71)+pow(glare,35.)*vec3(.6,.37,.16);
}

// Preserve the apparent average of fine seams, instead of widening them to fill a distant pane.
float seamLine(float coord,float halfWidth,float filterWidth){
  float dist=abs(fract(coord+.5)-.5);
  float w=max(.005,filterWidth);
  return mix(min(1.,halfWidth/w)*(1.-smoothstep(max(0.,halfWidth-w),halfWidth+w,dist)),
    2.*halfWidth,smoothstep(.30,.62,w));
}
vec3 towerGlass(vec3 p,vec3 n,vec3 ray,float depth){
  vec3 q=towerAxes(p-Taipei101);
  n=towerAxes(n);
  ray=towerAxes(ray);
  float level=(q.y-tierBase)/tierHeight;
  float pixel=depth/uSize.y;
  float side=abs(n.x)>abs(n.z)?q.z:q.x;
  float face=abs(n.x)>abs(n.z)?2.+sign(n.x):6.+sign(n.z);
  vec2 grid=vec2(side/.38,level*8.);
  vec2 seam=abs(fract(grid+.5)-.5);
  // Soften window divisions at distance rather than letting them shimmer as the camera moves.
  float foreshortening=1./max(.40,abs(dot(n,ray)));
  float aa=pixel*1.32*foreshortening;
  float ribs=seamLine(grid.x,.055,aa);
  float floors=seamLine(grid.y,.046,aa);
  float edge=1.-smoothstep(.04,.12+pixel,abs(abs(side)-1.70));
  float pane=mix(hash(floor(grid)+face),.5,smoothstep(.20,.46,aa));
  vec3 glass=mix(vec3(.10,.29,.32),vec3(.26,.49,.50),.20+.52*pane);
  vec3 reflected=reflect(ray,n);
  float reflectedSky=smoothstep(-.55,.28,reflected.y);
  glass+=mix(vec3(.14,.11,.065),vec3(.045,.23,.23),reflectedSky)*(.67+.26*pane);
  vec2 mirror=vec2(reflected.x/max(.24,abs(reflected.z)),reflected.y);
  float horizon=1.-smoothstep(-.06,.15,mirror.y+.035*sin(mirror.x*5.));
  float skyline=fbm(vec2(mirror.x*6.,face))*.29-.105;
  float silhouettes=(1.-smoothstep(skyline-.025,skyline+.021,mirror.y))*
    smoothstep(.22,.56,noise(vec2(floor(mirror.x*14.),face)));
  float skyVeil=fbm(mirror*3.5+vec2(.015*uTime,0.));
  float fresnel=pow(1.-clamp(dot(n,-ray),0.,1.),3.);
  glass+=mix(vec3(.11,.082,.056)*silhouettes,vec3(.12,.18,.22)*skyVeil,1.-horizon)*(.26+.52*fresnel);
  glass*=mix(.84,1.05,abs(n.z));
  float occupied=step(.9,pane)*smoothstep(.045,.14,seam.y)*smoothstep(.09,.26,seam.x);
  glass=mix(glass,vec3(.86,.64,.38),occupied*.66);
  glass=mix(glass,vec3(.10,.19,.22),max(floors*.43,ribs*.62));
  glass=mix(glass,vec3(.40,.53,.54),edge*.65);
  if(q.y>=tierBase&&q.y<tierBase+8.*tierHeight){
    float band=fract(level);
    float lip=smoothstep(.895,.941,band);
    float reveal=1.-smoothstep(.02,.12,band);
    glass=mix(glass,vec3(.51,.66,.64),lip*.94);
    glass*=1.-reveal*.32;
  }
  if(q.y<1.16)glass=mix(glass,vec3(.39,.41,.40),.58);
  if(q.y>tierBase+8.*tierHeight){
    float ring=1.-smoothstep(.05,.20,abs(q.y-32.48));
    glass=mix(glass,vec3(.64,.77,.74),ring*.94);
  }
  if(q.y>33.69)glass=mix(vec3(.55,.62,.67),vec3(.94,.59,.44),smoothstep(36.07,36.23,q.y));
  return glass;
}

vec3 cityFacade(vec3 p,vec3 n,vec3 ray,float depth){
  vec2 id=floor((p.xz+3.5)/7.);
  vec2 q=p.xz-id*7.;
  float r=hash(id),h=cityHeight(r),style=cityStyle(id),y=p.y+.6;
  float side=abs(n.x)>.5?q.y:q.x;
  float fade=1.-smoothstep(24.,76.,depth);
  float aa=clamp(depth/uSize.y/max(.46,abs(dot(n,ray)))*1.55,.018,.22);
  float brick=bandNoise(vec2(side*8.,y*13.),aa*8.);
  vec2 grid=vec2(side*mix(1.55,2.1,step(1.5,style)),(y-1.32)/.92);
  vec2 f=abs(fract(grid)-.5);
  vec3 wall=mix(vec3(.30,.245,.197),vec3(.48,.47,.43),r);
  if(style>1.5)wall=vec3(.20,.31,.35);
  if(style>.5&&style<1.5)wall=mix(vec3(.34,.23,.19),vec3(.47,.36,.29),r);
  wall*=.86+brick*.23;
  float floorLine=seamLine(grid.y,.045,aa)*fade;
  wall=mix(wall,wall*.53,floorLine*.64);
  float frame=(1.-smoothstep(.37,.46,f.x))*(1.-smoothstep(.28,.39,f.y));
  float pane=(1.-smoothstep(.28,.38,f.x))*(1.-smoothstep(.20,.29,f.y));
  if(style>1.5){frame=1.;pane=(1.-smoothstep(.39,.49,f.x))*(1.-smoothstep(.38,.49,f.y));}
  // An office suite shares light across a run of bays. In apartments,
  // each household can leave a different room lit.
  float room=hash(floor(grid)+id*1.7);
  float suite=hash(floor(grid*vec2(.3333,1.))+id*7.);
  float lightOn=style>1.5?step(.62,.82*suite+.18*room):step(.80,room);
  float lit=mix(lightOn,style>1.5?.35:.20,smoothstep(.09,.23,aa));
  float reflection=smoothstep(-.42,.26,reflect(ray,n).y);
  vec3 glass=mix(vec3(.13,.137,.151),vec3(.22,.36,.43),reflection);
  float shade=1.-seamLine(grid.y*2.-.055,.055,aa*2.);
  glass=mix(glass,mix(vec3(.39,.28,.18),vec3(.85,.65,.39),shade),lit*.78);
  vec3 upper=mix(wall,wall*.49,frame*.72);
  float reveals=seamLine(grid.x+.5,.028,aa)*step(.5,style);
  // Street opposite the glazing: coherent reflections across several bays,
  // interrupted by individual blinds, transoms and recessed jambs.
  vec3 reflected=reflect(ray,n);
  float bearing=abs(n.x)>.5?reflected.z:reflected.x;
  float skyline=.06+.33*hash(vec2(floor(7.*bearing+side*.24),id.x+id.y));
  float openSky=smoothstep(skyline-.055,skyline+.055,reflected.y);
  float sunset=smoothstep(-.3,.8,bearing)*openSky;
  vec3 sheen=mix(vec3(.038,.067,.102),vec3(.30,.48,.64),openSky);
  sheen=mix(sheen,vec3(.93,.51,.285),sunset*.84);
  glass=mix(glass,sheen,(.51+.31*step(1.5,style))*(1.-lit));
  float blind=hash(floor(grid)+id+9.);
  float curtain=smoothstep(.97-blind*.53,.99-blind*.53,fract(grid.y))*step(.48,blind);
  glass=mix(glass,vec3(.66,.47,.31),curtain*fade*.54);
  glass+=vec3(.62,.34,.13)*lit*shade;
  float mullion=max(seamLine(grid.x+.5,.028,aa),seamLine(grid.y+.35,.027,aa));
  glass*=1.-max(reveals,mullion)*.75;
  glass*=.63+.37*smoothstep(.20,.43,fract(grid.x));
  float sill=seamLine(grid.y+.27,.034,aa)*frame*fade;
  upper=mix(upper,glass,pane*.87*fade);
  upper=mix(upper,wall*1.52,sill*.86);
  if(style<1.5){
    // Projecting slab edges and their shaded soffits below each window.
    float lip=seamLine(grid.y-.135,.045,aa);
    upper*=1.-.58*fade*seamLine(grid.y-.05,.062,aa);
    upper=mix(upper,wall*1.48,lip*fade*.80);
  }
  if(style<.5&&y<h-.2){
    // Balcony planters sit on the sill; upper rails cast a narrow shadow.
    float at=fract(grid.y),rail=max(seamLine(grid.y-.43,.024,aa),seamLine(grid.x*3.,.047,aa*3.));
    float bar=smoothstep(.11,.17,at)*(1.-smoothstep(.40,.48,at));
    upper=mix(upper,vec3(.105,.116,.128),rail*bar*fade);
    float pot=step(.68,room)*(1.-smoothstep(.19,.31,f.x));
    float leaf=1.-smoothstep(.32,.42,at+.086*cos(grid.x*43.));
    upper=mix(upper,at<.24?vec3(.49,.21,.11):vec3(.114,.265,.113),bar*pot*leaf*fade);
  }
  // Shopfronts have wider bays and one muted sign band, not an array of glowing pixels.
  float bay=abs(fract(side*.93)-.5);
  vec3 shop=mix(vec3(.17,.185,.185),vec3(.72,.51,.30),step(.37,r)*.68);
  shop*=.63+.34*smoothstep(.10,.18,y);
  vec3 trim=mix(vec3(.22,.31,.25),vec3(.43,.22,.18),smoothstep(.35,.78,r));
  float signBand=smoothstep(.90,.98,y)*(1.-smoothstep(1.21,1.30,y));
  vec3 lower=mix(wall*.82,shop,1.-smoothstep(.36,.44,bay));
  lower=mix(lower,trim,signBand);
  if(n.y>.48)return wall*(y<h-.4?.66:.80);
  return mix(lower,upper,smoothstep(1.28,1.38,y));
}

vec3 shopMaterials(vec3 p,vec3 n,float id,float pixel){
  vec2 cell=floor((p.xz+3.5)/7.);
  vec2 q=p.xz-cell*7.;
  float side=abs(n.x)>.53?q.y:q.x;
  float y=p.y+.6;
  float seed=hash(cell);
  vec3 plaster=mix(vec3(.54,.43,.32),vec3(.61,.64,.54),seed);
  if(id==17.)return y<1.75?mix(vec3(.72,.52,.30),vec3(.28,.39,.29),seed):vec3(.38,.40,.36);
  float tiles=max(seamLine(side*3.,.048,pixel*3.),seamLine(y*5.,.05,pixel*5.));
  plaster*=.84+.22*bandNoise(vec2(side*12.,y*15.),pixel*15.)-.20*tiles;
  float street=q.x*-sign(cell.x);
  float f=fract(side*1.08+.5)-.5;
  float level=fract((y-1.86)/1.16);
  float opening=(1.-smoothstep(.34,.43,abs(f)))*smoothstep(.17,.24,level)*(1.-smoothstep(.77,.86,level));
  vec3 interior=mix(vec3(.15,.21,.23),vec3(.75,.54,.30),step(.68,hash(floor(vec2(side*1.08+.5,(y-1.86)/1.16))+cell)));
  interior*=1.-.30*seamLine(side*2.16,.051,.07);
  // Sliding sash with a sunset-facing pane, roller blind and projecting sill.
  float unit=hash(cell+floor(vec2(side*1.08+.5,(y-1.86)/1.16))+16.);
  float aa=clamp(pixel,.012,.095);
  interior+=vec3(.14,.11,.09)*smoothstep(.28,.84,level);
  interior=mix(interior,vec3(.73,.55,.36),smoothstep(.89-unit*.32,.95-unit*.32,level)*step(.39,unit));
  float sash=max(1.-smoothstep(.012,.02+aa,abs(f)),1.-smoothstep(.012,.02+aa,abs(level-.66)));
  interior*=1.-.71*sash;
  vec3 facade=mix(plaster,interior,opening*.97);
  float span=1.-smoothstep(.38,.46,abs(f));
  facade*=1.-.54*span*(1.-smoothstep(.01,.075,abs(level-.105)));
  facade+=vec3(.22,.19,.15)*span*(1.-smoothstep(.015,.04+aa,abs(level-.17)));
  if(y<1.62){
    float glazed=1.-smoothstep(.40,.47,abs(fract(side*.91+.5)-.5));
    float column=step(1.8,street);
    vec3 shop=mix(vec3(.27,.21,.13),vec3(.70,.48,.24),glazed*.88);
    shop*=.76+.24*noise(vec2(side*11.,y*9.));
    return mix(shop,plaster,column);
  }
  return facade;
}
vec3 busPaint(vec3 q,vec3 n,vec3 ray,float id,float route){
  if(id==19.){
    vec2 wheel=vec2(q.z-sign(q.z)*1.81,q.y-.28);
    float radial=length(wheel);
    float phase=atan(wheel.y,wheel.x)+uTime*2.5/.28;
    float holes=smoothstep(.53,.84,cos(phase*5.))
      *smoothstep(.045,.067,radial)*(1.-smoothstep(.109,.134,radial));
    vec3 hub=mix(vec3(.52,.52,.47),vec3(.17,.18,.18),holes);
    return mix(hub,vec3(.051,.054,.055),smoothstep(.11,.19,radial));
  }
  float front=smoothstep(.66,.92,abs(n.z)), ahead=step(0.,q.z);
  float strip=smoothstep(.52,.60,q.y)*(1.-smoothstep(.74,.80,q.y));
  vec3 paint=mix(vec3(.33,.45,.49),vec3(.80,.80,.65),smoothstep(.63,.94,q.y));
  paint=mix(paint,mix(vec3(.27,.47,.39),vec3(.71,.28,.14),fract(route*.618)),strip);
  float panes=smoothstep(1.16,1.23,q.y)*(1.-smoothstep(1.72,1.83,q.y));
  panes*=1.-mix(seamLine(q.z*1.17,.059,.063),seamLine(q.x,.042,.035),front);
  vec3 glass=mix(vec3(.080,.127,.136),vec3(.29,.44,.49),smoothstep(-.35,.42,reflect(ray,n).y));
  paint=mix(paint,glass,panes*.97);
  float signBand=front*ahead*(1.-smoothstep(.054,.079,abs(q.y-1.89)))*(1.-smoothstep(.56,.65,abs(q.x)));
  vec3 destination=mix(vec3(.09,.11,.10),vec3(.89,.68,.29),step(.44,fract(q.x*33.))*.75);
  paint=mix(paint,destination,signBand);
  // Lens housings remain separate from the corners and wrap no light onto the side panels.
  vec2 lamp=vec2(abs(q.x)-.50,q.y-.64);
  float lens=length(lamp/vec2(.14,.066));
  float headlights=front*(1.-smoothstep(.72,1.12,lens));
  return mix(paint,mix(vec3(.86,.091,.057),vec3(1.3,1.12,.82),ahead),headlights);
}
vec3 carPaint(vec3 q,float id,vec3 n,vec3 ray,float lane){
  if(id>11.5){
    float ring=length(vec2(abs(q.z)-.78,q.y-.20));
    vec2 wheelUV=vec2(q.z-sign(q.z)*.78,q.y-.198);
    float phase=atan(wheelUV.y,wheelUV.x)+uTime*(lane>0.?4.1:3.3)/.192;
    float spoke=pow(abs(cos(phase*3.)),3.);
    float rim=(1.-smoothstep(.122,.142,ring))*smoothstep(.034,.051,ring);
    vec3 hub=mix(vec3(.135,.145,.156),vec3(.61,.64,.66),spoke);
    return mix(vec3(.047,.050,.053)+.035*smoothstep(.148,.18,ring),hub,rim);
  }
  float tax=step(7.5,id);
  vec3 paint=mix(vec3(.43,.59,.67),vec3(.89,.60,.13),tax);
  vec3 reflected=reflect(ray,n);
  float gleam=smoothstep(-.40,.38,reflected.y);
  float skyStripe=exp(-16.*abs(reflected.y-.11))*pow(max(0.,dot(n,-ray)),.35);
  paint=paint*(.62+.42*gleam)+vec3(.33,.39,.44)*skyStripe*.35;
  float door=1.-smoothstep(.012,.037,abs(q.z+.047));
  float handle=(1.-smoothstep(.056,.109,abs(abs(q.z+.12)-.31)))*
    (1.-smoothstep(.010,.034,abs(q.y-.453)));
  paint*=1.-door*.26*smoothstep(.60,.91,abs(n.x));
  paint=mix(paint,vec3(.48,.53,.56),handle*smoothstep(.68,.90,abs(n.x))*.68);
  float window=smoothstep(.483,.524,q.y)*(1.-smoothstep(.73,.766,q.y));
  float pillar=1.-smoothstep(.035,.080,abs(q.z-.02));
  window*=1.-pillar*smoothstep(.58,.88,abs(n.x));
  paint=mix(paint,mix(vec3(.055,.081,.11),vec3(.24,.36,.43),gleam),window*.97);
  // Keep separate lens housings on the nose and a slim red pair on the rear.
  vec2 lightFace=vec2(abs(q.x)-.39,q.y-.405);
  vec2 lensSize=q.z>0.?vec2(.125,.057):vec2(.101,.046);
  float lamp=(1.-smoothstep(.72,1.15,length(lightFace/lensSize)))
    *smoothstep(.30,.78,abs(n.z));
  if(q.z>1.16)paint=mix(paint,vec3(1.55,1.38,.98),lamp*.92);
  if(q.z< -1.16)paint=mix(paint,vec3(1.36,.12,.069),lamp*.91);
  float plate=(1.-smoothstep(.13,.18,abs(q.x)))*(1.-smoothstep(.037,.059,abs(q.y-.33)));
  if(abs(q.z)>1.18)paint=mix(paint,vec3(.69,.70,.65),plate);
  if(tax>.5&&q.y>.793)paint=vec3(.93,.73,.35);
  return paint;
}

vec3 ruralCarPaint(vec3 q,float id,vec3 n,vec3 ray,float pixel,float vehicleIndex){
  if(id==12.){
    vec2 wheel=vec2(abs(q.z-.015)-.81,q.y-.215);
    float r=length(wheel);
    float spin=atan(wheel.y,wheel.x)+sign(q.z-.015)*uTime*(2./.212);
    float spokes=mix(pow(abs(cos(spin*2.5)),4.),.42,smoothstep(.012,.045,pixel));
    float side=smoothstep(.58,.88,abs(n.x));
    float hub=(1.-smoothstep(.130,.151,r))*side;
    float ring=smoothstep(.116,.132,r);
    vec3 alloy=mix(vec3(.16,.18,.19),vec3(.54,.58,.60),max(ring,spokes));
    return mix(vec3(.043,.048,.051),alloy,hub);
  }
  float view=clamp(dot(n,-ray),0.,1.);
  vec3 reflection=reflect(ray,n);
  float sky=smoothstep(-.32,.43,reflection.y);
  // The same moving lot index stays with the vehicle across frames.
  float fleet=mod(vehicleIndex,3.);
  vec3 coat=fleet<.5?vec3(.19,.32,.37):fleet<1.5?vec3(.43,.40,.32):vec3(.36,.18,.15);
  vec3 paint=mix(coat,coat*.83+vec3(.23,.28,.28),sky);
  paint+=vec3(.27,.34,.36)*exp(-12.*abs(reflection.y-.15))*pow(1.-view,.8)*.55;

  float rear=smoothstep(.48,.79,-q.z)*smoothstep(.29,.76,-n.z);
  float side=smoothstep(.54,.88,abs(n.x));
  float trim=max(.012,min(.06,pixel*.52));
  float belt=smoothstep(.535-trim,.535+trim,q.y);
  float roof=1.-smoothstep(.79-trim,.83+trim,q.y);
  float pillar=1.-smoothstep(.03,.072+trim,abs(q.z+.08));
  float glass=belt*roof*(1.-side*pillar);
  float rearGlass=1.-smoothstep(.335,.393,abs(q.x));
  glass*=mix(1.,rearGlass,rear);
  paint=mix(paint,mix(vec3(.056,.092,.117),vec3(.23,.38,.44),sky),glass*.96);

  // Lamps curve around the rear corner, with a narrow clear centre section.
  float lamp=(1.-smoothstep(.060,.083+trim,abs(q.y-.430)))*
    smoothstep(.258,.332,abs(q.x))*smoothstep(.96,1.07,-q.z);
  float lensStripe=1.-smoothstep(.009,.023+trim,abs(q.y-.423));
  paint=mix(paint,mix(vec3(.77,.070,.057),vec3(.92,.36,.18),lensStripe*.66),lamp);
  float plate=(1.-smoothstep(.139,.161+trim,abs(q.x)))*
    (1.-smoothstep(.036,.052+trim,abs(q.y-.347)))*smoothstep(1.18,1.23,-q.z);
  float lower=(1.-smoothstep(.24,.295,q.y))*smoothstep(1.09,1.21,-q.z);
  paint=mix(paint,vec3(.084,.100,.105),lower*.77);
  return mix(paint,vec3(.68,.70,.64),plate*.88);
}

vec3 mapRelief(vec3 n,vec2 uv,float height){
  vec3 tangent=abs(n.y)<.985?normalize(cross(vec3(0.,1.,0.),n)):vec3(0.,0.,1.);
  vec3 bitangent=cross(n,tangent);
  // Estimate surface slope from the existing, locally hosted photos. No additional maps.
  vec3 luma=vec3(.29,.57,.14);
  float h=dot(texture2D(uTerrain,uv).rgb,luma);
  float dx=dot(texture2D(uTerrain,uv+vec2(.0039,0.)).rgb,luma)-h;
  float dy=dot(texture2D(uTerrain,uv+vec2(0.,.0039)).rgb,luma)-h;
  return normalize(n-height*(bitangent*dx+tangent*dy));
}
// Sample clouds on the sphere itself; longitude does not wrap through
// the noise and the pole does not pinch a rectangular cloud texture.
float orbitalCloud(vec3 q){
  vec3 weights=pow(abs(q),vec3(2.));
  // Wind a front around a moving low in cloud coordinates, not on
  // the screen. Keep fine cloud breakup and its shadow in registration.
  vec2 d=q.xy-vec2(.24,-.29);
  float cyclone=exp(-dot(d,d)*84.)*smoothstep(.35,.75,q.z);
  float angle=cyclone*2.65;
  q.xy+=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*d-d;
  vec3 p=q*vec3(10.2,14.5,10.2);
  p+=.18*sin(p.yzx*2.+p.zxy);
  float detail=noise((p.xy+.48*p.z)*6.)-.5;
  return .28*detail-.28*smoothstep(.96,1.,cyclone)+dot(weights,vec3(fbm(p.zy+vec2(3.2,7.6)),
                           fbm(p.xz+vec2(8.1,2.9)),
                           fbm(p.xy+vec2(5.5,9.8))));
}
// One projected light field for all submerged surfaces. The slight
// height offset projects the same ribbons over rock ledges and nearby sand.
float seabedCaustic(vec3 p,float pixel){
  vec2 q=(p.xz+p.y*vec2(.52,-.29))*.63;
  q+=vec2(uTime*.21,-uTime*.13);
  vec2 wave=q+vec2(.48*sin(q.y*1.31+uTime*.28),
                    .34*sin(q.x*.91-uTime*.19));
  float a=abs(sin(wave.x+cos(wave.y*1.38))+sin(wave.y));
  float b=abs(sin(wave.x*1.61-wave.y*.83)+cos(wave.y*1.19+uTime*.34));
  float width=clamp(pixel*.72,.015,.34);
  float primary=(1.-smoothstep(max(0.,.054-width),.14+width,a))*.14/(.14+width);
  float secondary=(1.-smoothstep(max(0.,.037-width),.105+width,b))*.105/(.105+width);
  return (.75*primary+.38*secondary)*mix(.86,1.12,noise(q*.66));
}
vec3 surface(vec3 p,float id,vec3 n,float pixel,vec3 ray){
  vec2 footprint=p.xz;
  float texture=fbm(footprint*.8);
  float grain=noise(footprint*9.1)+.32*noise(footprint*23.4);
  texture=mix(texture,grain,.21);
  if(id==14.){
    float strata=materialBands(vec2(p.y*9.+p.x*1.3,p.z*2.5),0.);
    vec3 rock=mode(0.)?vec3(.19,.28,.24):mode(2.)?vec3(.18,.128,.106):vec3(.34,.35,.32);
    if(mode(2.)&&uTerrainReady){
      vec2 uv=p.xz*.24+vec2(.13,.30)*p.y;
      rock=mix(rock,texture2D(uTerrain,uv).rgb*vec3(.75,.61,.50),.83);
    }
    if(mode(0.)){
      float algae=smoothstep(.45,.76,fbm(p.xz*2.8+p.y*1.2))*smoothstep(.08,.81,n.y);
      float fissure=1.-smoothstep(.035,.27,abs(strata+.18*texture));
      vec3 basalt=mix(vec3(.13,.21,.21),vec3(.26,.37,.35),texture);
      rock=mix(basalt,vec3(.28,.38,.21),algae*.56)*(1.-.20*fissure);

    }
    if(mode(6.)){
      vec2 face=p.xz+vec2(.61,.38)*p.y;
      float weather=filteredFbm(face*2.2,pixel*2.2);
      float grit=bandNoise(face*17.,pixel*17.);
      float lichen=smoothstep(.56,.77,weather)*smoothstep(.08,.82,n.y);
      rock=mix(rock*mix(.83,1.23,weather),vec3(.36,.38,.23),lichen*.54);
      rock*=.94+.16*grit;
      // Broad weathered beds read on mobile; fade their contrast at distance.
      float beddingPhase=(p.y+.29*p.x-.16*p.z+(weather-.5)*.28)*1.30;
      float bedding=abs(fract(beddingPhase+.5)-.5);
      float bed=(1.-smoothstep(.10,.21,bedding))*(1.-smoothstep(.055,.17,pixel));
      rock=mix(rock,vec3(.16,.17,.15),bed*.42*(1.-lichen*.45));
    }
    return rock*(.79+.24*texture+.13*strata);
  }
  if(mode(1.)&&id>8.5){
    vec3 moon=normalize(p-lunarCenter(uTime));
    if(mode(1.)&&uMoonReady){
      vec2 uv=globeUV(lunarSurface(moon,uTime),.12);
      vec3 albedo=texture2D(uMoon,uv).rgb;
      float h0=dot(albedo,vec3(.29,.57,.14));
      float h1=dot(texture2D(uMoon,uv+vec2(.0021,-.0016)).rgb,vec3(.29,.57,.14));
      // A restrained directional relief cue around crater rims; this is not elevation data.
      return albedo*clamp(1.+(h1-h0)*3.4,.72,1.28);
    }
    return mix(vec3(.20,.19,.19),vec3(.65,.62,.56),texture);
  }
  if(mode(1.)&&id>7.5){
    vec3 q=normalize(p-vec3(0,0,-31));
    float longitude=atan(q.z,q.x)+uTime*earthRate*6.2831853;
    vec2 globe=vec2(longitude,asin(q.y));
    float land=fbm(globe*3.)+.13*noise(globe*19.);
    float coast=smoothstep(.49,.53,land);
    float shore=(1.-smoothstep(.008,.045,abs(land-.51)))*(1.-coast);
    vec3 col=mix(vec3(.018,.088,.27),mix(vec3(.13,.31,.20),vec3(.42,.32,.18),smoothstep(.38,.67,fbm(globe*8.))),coast);
    col+=shore*vec3(.018,.15,.16);
    col=mix(col,vec3(.81,.86,.91),smoothstep(.84,.99,abs(q.y)+noise(globe*8.)*.12));
    if(mode(1.)&&uEarthReady) col=texture2D(uEarth,globeUV(q,uTime*earthRate)).rgb;
    // Rotate with the planet, then let clouds drift at different rates
    // by latitude. The shadow samples the same field, offset toward the sun.
    float spin=uTime*(earthRate*6.2831853+.0014*(1.-q.y*q.y))+.07*sin(q.y*8.);
    vec3 wind=q;
    wind.xz=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*q.xz;
    float cloud=orbitalCloud(wind);
    vec3 lightOffset=normalize(q+vec3(-.013,.007,.006));
    lightOffset.xz=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*lightOffset.xz;
    float deck=smoothstep(.50,.68,cloud);
    float cloudShadow=smoothstep(.49,.68,orbitalCloud(lightOffset));
    col*=1.-cloudShadow*.21*(1.-deck);
    vec3 white=mix(vec3(.55,.65,.75),vec3(.94,.95,.97),smoothstep(.46,.73,cloud));
    return mix(col,white,deck*.88);
  }

  if(id==6.){
    vec3 f=fishSpace(p,floor((-p.z+2.)/6.));
    float flank=smoothstep(-.36,.39,f.y);
    float scaleRow=floor(f.y*17.);
    float scalePattern=materialBands(vec2(f.x*28.+mod(scaleRow,2.)*1.6,f.y*27.),f.z*9.);
    float fine=1.-smoothstep(.024,.076,pixel);
    float lateral=1.-smoothstep(.018,.071+min(.055,pixel*.4),abs(f.y+.01+f.x*.038));
    vec3 skin=mix(vec3(.66,.76,.68),vec3(.17,.36,.43),flank)*(.96+.062*scalePattern*fine);
    // Oblique flank bars taper at the lateral line and stop before the gill.
    float bars=sin(f.x*31.+f.y*4.+2.*sin(f.x*8.));
    float back=smoothstep(.01,.18,f.y)*smoothstep(-.53,-.33,f.x);
    skin*=1.-.48*back*smoothstep(.08,.76,bars)*fine;
    skin=mix(skin,vec3(.97,.79,.28),smoothstep(.88,1.22,f.x)*.92);
    skin+=vec3(.39,.38,.18)*lateral*smoothstep(-.54,-.38,f.x);
    skin*=1.-.56*smoothstep(.25,.41,f.y);
    float gill=1.-smoothstep(.035,.083,abs(f.x+.47+(f.y-.08)*(f.y-.08)*1.9));
    skin*=1.-.26*gill*(1.-smoothstep(.17,.28,abs(f.y)));
    skin=mix(skin,vec3(.23,.38,.37),smoothstep(.91,1.39,f.x)*.63);
    float eye=length(vec2(f.x+.76,(f.y-.060)*1.31));
    skin=mix(skin,vec3(.59,.58,.35),1.-smoothstep(.050,.082,eye));
    skin=mix(skin,vec3(.016,.026,.025),1.-smoothstep(.027,.055,eye));
    return skin;
  }
  if(id==5.){
    // The lighting pattern travels with the crown instead of sliding across
    // it; fine clusters disappear progressively with the pixel footprint.
    vec2 foliageP=p.xz+crownWind(floor((p.xz+3.5)/7.));
    float clusters=fbm(foliageP*2.+p.y*.8);
    float leaf=bandNoise(foliageP*17.+p.y*7.,pixel*17.);
    vec3 shaded=vec3(.025,.087,.041);
    vec3 crown=vec3(.24,.40,.128);
    vec2 foliage=foliageP*5.4+p.y*vec2(3.1,-2.2);
    float leafShade=smoothstep(.27,.72,filteredFbm(foliage,pixel*5.4));
    crown=mix(crown*.68,crown*1.28,leafShade);
    float veins=materialBands(foliage*2.8,.48);
    float veinLight=mix(smoothstep(.25,.90,veins),.27,smoothstep(.07,.24,pixel));
    return mix(shaded,crown,clusters*.58+leaf*.18+max(n.y,0.)*.16)
      +veinLight*pow(max(n.y,0.),2.)*vec3(.034,.063,.017);
  }
  if(id==4.){
    vec3 wood=vec3(.23,.15,.083);
    if(mode(5.)&&uBarkReady){
      vec2 cell=floor((p.xz+3.5)/7.);
      vec2 center=cell*7.+forestOffset(cell);
      vec2 radial=p.xz-center;
      float angle=atan(radial.y,radial.x)/6.2831853;
      vec3 bark=texture2D(uBark,vec2(angle,p.y*.41)).rgb;
      wood=mix(wood,bark*vec3(.89,.78,.62),.78);
      float moss=filteredFbm(p.xz*3.6+p.y*vec2(.64,-.86),pixel*3.6);
      float damp=smoothstep(.43,.71,moss+.11*n.x-.037*max(0.,p.y-2.));
      wood=mix(wood,vec3(.122,.213,.053)*(.42+1.4*bark.g),damp*.89);
    }
    return wood;
  }
  if(id>1.5){
    if(mode(4.)){
      vec2 cell=floor((p.xz+5.)/10.);
      vec2 q=p.xz-cell*10.;
      float rnd=hash(cell);
      if(rnd>.64){q=q.yx;n.xz=n.zx;}
      float y=p.y-ground(cell*10.);
      float h=1.44+rnd*.95;
      if(id==15.){
        if(rnd>.77){
          float weather=filteredFbm(q*1.24,pixel*1.24);
          return mix(vec3(.36,.37,.31),vec3(.61,.61,.53),weather);
        }
        // Rows of overlapping clay tiles follow the pitch of the gable.
        vec2 tr=vec2(q.y*.64,abs(q.x)*.58);
        float strip=seamLine(q.x*3.8+.03*sin(q.y*14.)*(1.-smoothstep(.08,.23,pixel)),.08,pixel*3.8);
        vec3 clay=vec3(.45,.18,.125)*(1.-.28*strip);
        if(uTerrainReady)clay=mix(clay,texture2D(uTerrain,tr).rgb*vec3(1.08,.82,.72),
          .84*(1.-smoothstep(.08,.52,pixel)));
        // Tile texture stays on the pitched surface, not on the shaded
        // vertical trim or soffit. Preserve low-frequency color at distance.
        float face=smoothstep(.36,.76,n.y);
        float variation=filteredFbm(q*.95,pixel*.95);
        return mix(vec3(.175,.108,.077)*(1.+variation*.3),clay*(.86+.18*variation),face);
      }
      vec3 plaster=rnd>.77?vec3(.57,.64,.58):
        mix(vec3(.59,.53,.42),vec3(.79,.74,.59),rnd);
      float weather=filteredFbm(vec2(q.x+q.y,y)*3.8,pixel*3.8);
      plaster*=.81+.26*weather;
      float side=abs(n.x)>.63?q.y:q.x;
      vec2 panel=vec2(side,y);
      float trimAA=min(.18,pixel*.65);
      // Concrete houses have an offset entrance and a wide sliding window;
      // the clay-roof houses retain their narrow paired windows.
      float doorX=rnd>.77?.94:0.;
      float windowX=rnd>.77?abs(side+.80):abs(abs(side)-1.37);
      float windowHalf=rnd>.77?.71:.36;
      float window=(1.-smoothstep(windowHalf-.07-trimAA,windowHalf+.07+trimAA,windowX))*
        (1.-smoothstep(.22-trimAA,.34+trimAA,abs(y-h*.61)));
      float glass=window*(1.-seamLine(panel.x*2.,.036,pixel*2.)*.59);
      float door=(1.-smoothstep(.31-trimAA,.38+trimAA,abs(side-doorX)))*(1.-smoothstep(1.12,1.20,y));
      vec3 trims=mix(vec3(.25,.22,.16),vec3(.25,.30,.22),rnd);
      float row=floor(y*7.);
      float brickX=side*3.2+mod(row,2.)*.5;
      float courses=seamLine(y*7.,.06,pixel*7.);
      float bond=mix(seamLine(brickX,.05,pixel*3.2),.10,smoothstep(.21,.63,pixel*7.));
      float brickTone=mix(hash(vec2(floor(brickX),row)+cell),.5,smoothstep(.024,.11,pixel));
      vec3 brick=mix(vec3(.38,.19,.12),vec3(.56,.32,.22),brickTone);
      brick=mix(brick,vec3(.58,.50,.40),max(courses,bond)*.64);
      float damp=smoothstep(.45,.72,fbm(vec2(side*4.2,y*2.9)))*(1.-smoothstep(.13,.83,y));
      vec3 facade=mix(plaster,brick,1.-smoothstep(.53,.66,y))*(1.-damp*.32);
      facade=mix(facade,trims,max(door*.88,window));
      return mix(facade,vec3(.12,.20,.22),glass*.79);
    }
    vec2 window=vec2(abs(n.x)>.5?p.z:p.x,p.y);
    vec2 grid=fract(window*vec2(1.6,1.4));
    float windowTone=hash(floor(window*vec2(1.6,1.4)));
    float panes=step(.19,grid.x)*step(grid.x,.81)*step(.3,grid.y)*step(grid.y,.73)*step(n.y,.5);
    vec3 facade=vec3(.14,.21,.29);
    facade*=.83+texture*.27+step(.93,grid.y)*.12;
    vec3 glass=mix(vec3(.095,.15,.19),vec3(.91,.63,.33),smoothstep(.67,.85,windowTone));
    return mix(facade,glass,panes*.86);
  }
  if(mode(0.)){
    float ripples=sin(p.x*4.+p.z*2.+texture*6.)*.6+sin(p.z*13.+p.x*2.)*.18;
    vec3 sand=vec3(.23,.32,.29)*(1.+ripples*.1);
    if(uTerrainReady){
      vec3 grains=texture2D(uTerrain,footprint*.22).rgb;
      sand=mix(sand,grains*vec3(.60,.72,.69),.78);
    }
    // Asymmetric current ripples: sunlit stoss face and narrow lee pocket.
    float phase=dot(p.xz,vec2(3.9,12.))+.9*sin(2.5*p.x+p.z)+4.2*noise(p.xz*.52);
    float crest=sin(phase+.54*sin(phase));
    float resolved=1.-smoothstep(.032,.18,pixel);
    return sand*vec3(1.37,1.32,1.22)*(1.+resolved*(.19*crest*(.24+.92*noise(p.xz*.83))+.15*ripples));
  }
  if(mode(2.)){
    float bank=p.x-2.5*sin(p.z*.16)-1.3*sin(p.z*.36);
    // Keep a rough, fixed bank while the hotter centre outruns the edges.
    float bankWidth=.86+.31*filteredFbm(vec2(p.z*.48,sign(bank)*2.),pixel*.48);
    float channel=abs(bank)/bankWidth;
    float lava=(1.-smoothstep(.28,1.3,channel))*smoothstep(-52.,-33.,p.z);
    // The downstream channel disappears beneath a broken, cooling crust.
    lava*=1.-smoothstep(33.,54.,p.z+4.*noise(p.xz*.81));
    // Positive z is downhill toward the camera. Advect in river coordinates
    // so rafts follow the bends instead of slipping through the banks.
    // Blend independently advected fields instead of multiplying time
    // by a varying speed: otherwise the crust shears into threads.
    float margin=smoothstep(.14,1.13,channel);
    vec2 stream=vec2(bank*1.8,p.z*.65-uTime*.73);
    vec2 slow=vec2(bank*1.8,p.z*.65-uTime*.32);
    float flow=filteredFbm(stream,pixel*2.);
    if(margin>0.&&channel<1.4)flow=mix(flow,filteredFbm(slow,pixel*2.),margin);
    vec3 rock=vec3(.13,.095,.08)*(.38+texture*1.32);
    if(uTerrainReady){
      vec3 stone=texture2D(uTerrain,footprint*.15+p.y*.06).rgb;
      rock=mix(rock,stone*vec3(.66,.51,.41),.76);
    }
    // Overflow from the vent fans out in two unequal lobes. Cold levees
    // remain fixed on the cone; only the incandescent seams travel.
    float run=p.z+42.;
    if(run>0. && run<33.){
      float side=sign(p.x);
      float span=run*(.54+.13*side)+sin(run*.53)*.83;
      float edge=abs(abs(p.x)-span+(texture-.5)*2.4);
      float extent=smoothstep(0.,6.,run)*(1.-smoothstep(18.+side*4.,32.,run));
      float split=abs(edge-(1.+.76*sin(.37*run+side)));
      float bed=min(edge,split*2.4+.14);
      float seam=extent*(1.-smoothstep(.08,.79+pixel*.5,bed));
      float pulse=noise(vec2(p.x*1.35,run*1.4-uTime*1.08));
      rock+=extent*vec3(.35,.055,.006)*exp(-bed*1.22);
      rock+=seam*vec3(1.64,.41,.035)*(.22+smoothstep(.28,.71,pulse));
    }
    // Edges cool in place; broken plates in midstream travel with the lava.
    vec2 rafts=stream*vec2(1.48,.91);
    float plates=filteredFbm(rafts+vec2(sin(stream.y)*.42,0.),pixel*3.);
    float slag=smoothstep(.46,.67,plates);
    float fissure=1.-smoothstep(.021,.09+min(.08,pixel*.12),abs(plates-.49));
    float coolingMargin=smoothstep(.62,1.15,channel);
    slag=mix(slag,max(slag,.72),coolingMargin);
    float lip=(1.-smoothstep(.025,.53,abs(channel-.95)))*lava;
    float crack=1.-smoothstep(.02,.085+pixel*.12,abs(flow-.52));
    // Larger, dark crust islands break up the bright channel near the viewer.
    float crust=smoothstep(.50,.68,flow+.16*channel)*smoothstep(.35,.58,plates);
    float heat=clamp(lava*(.86-.81*slag+.14*fissure+.16*crack*slag)*(1.-.70*crust),0.,1.);
    vec3 molten=mix(vec3(.64,.047,.006),vec3(2.1,.86,.13),smoothstep(.22,.75,flow+fissure*.33));
    // Narrow hot seams open between cooling plates. Fade below one pixel.
    float seamHeat=(1.-smoothstep(.008,.044,abs(plates-.57)))*crust;
    molten+=vec3(1.21,.65,.13)*seamHeat*(1.-smoothstep(.035,.22,pixel));
    heat=mix(heat,heat*.52,crust*(1.-seamHeat));
    float crustEdge=1.-smoothstep(.15,1.05,channel);
    float radiance=exp(-channel*1.75)*(1.-exp(-lava*3.));
    // Adjacent basalt picks up red light from the flow instead of remaining uniformly dark.
    rock+=vec3(.40,.076,.011)*radiance*(.58+.42*max(n.y,0.));
    vec3 cooling=mix(vec3(.13,.039,.022),rock,clamp(slag,0.,1.));
    return mix(mix(rock,cooling,crustEdge*.51)+lip*vec3(.25,.052,.008),molten,heat);
  }
  if(mode(3.)){
    float lane=abs(p.x);
    float dash=(1.-smoothstep(.032,.078,lane))*step(.52,fract(p.z*.31));
    float edge=1.-smoothstep(.024,.072,abs(lane-2.82));
    vec3 asphalt=vec3(.105,.13,.17)*(1.+texture*.4);
    if(uTerrainReady)asphalt=mix(asphalt,texture2D(uTerrain,footprint*.37).rgb*vec3(.63,.70,.80),.78);
    float joints=1.-smoothstep(.012,.052,abs(fract(p.z*.66)-.5));
    float tread=abs(abs(lane-1.46)-.53);
    asphalt*=1.-.21*(1.-smoothstep(.10,.28,tread));
    float drain=(1.-smoothstep(.088,.13,abs(lane-2.95)))
               *(1.-smoothstep(.25,.31,abs(mod(p.z,5.)-2.5)));
    float slat=(1.-smoothstep(.012,.064,pixel))*smoothstep(.42,.63,fract(p.z*9.));
    asphalt=mix(asphalt,vec3(.046,.058,.065)+.16*slat,drain);
    vec3 paving=vec3(.28,.27,.26)*(.82+texture*.28-joints*.13);
    vec3 street=mix(asphalt,paving,smoothstep(3.02,3.09,lane));
    float cross=abs(mod(p.z,7.)-3.5);
    float stop=(1.-smoothstep(.04,.09,abs(cross-1.28)))*step(lane,2.8)*step(.09,lane);
    float zebra=(1.-smoothstep(.23,.36,abs(cross-.85)))*smoothstep(.26,.41,abs(fract(p.x*1.65)-.5))*step(lane,2.82);
    // Warm reflections sit only on patches of wet asphalt, between the painted lines.
    float reflection=step(lane,2.78)*smoothstep(.55,.78,fbm(p.xz*vec2(.80,.25)));
    street+=reflection*vec3(.12,.076,.043)*(.58+.42*noise(p.xz*vec2(8.,1.)));
    return street+(dash*.66*step(1.5,cross))*vec3(.56,.43,.17)+(edge*.66*step(1.5,cross)+stop*.65+zebra*.7)*vec3(.42,.43,.40);
  }
  if(mode(4.)){
    // Beyond the blend, only the hillside is visible.
    if(p.z<=-70.)return mix(vec3(.25,.32,.22),vec3(.38,.42,.27),filteredFbm(p.xz*.09,pixel*.09));
    float road=abs(p.x);
    vec3 gravel=vec3(.28,.285,.25)*(.81+grain*.39);
    float verge=smoothstep(1.04,1.44,road);
    float wear=abs(abs(road-.69)-.43);
    gravel*=.94-.24*(1.-smoothstep(.06,.22,wear))+.21*verge;
    float paint=1.-smoothstep(.027,.056+min(.1,pixel),abs(road-1.24));
    gravel=mix(gravel,vec3(.76,.75,.63),paint*(.55+.4*grain));
    // Plant and flood each parcel separately instead of continuing rows across bunds.
    vec2 parcel=floor(p.xz*vec2(.17,.088)+.5);
    float seed=hash(parcel);
    float crossRows=smoothstep(.53,.64,seed);
    vec2 crop=mix(p.xz,p.zx,crossRows);
    float growth=mix(.49,.90,hash(parcel+17.));
    float rowFrequency=mix(4.1,5.0,seed);
    float sway=sin(crop.y*2.7+uTime*1.32+crop.x)*.083;
    float rowPhase=crop.x*rowFrequency+crop.y*.17+sway+.54*(grain-.5);
    // Fade the contrast as several planting gaps fall into one screen pixel.
    float rowDetail=1.-smoothstep(.45,1.50,pixel*rowFrequency);
    float rows=mix(.65,smoothstep(.36,.64,abs(sin(rowPhase))),rowDetail)*growth;
    float bund=max(1.-smoothstep(.04,.12,abs(fract(p.x*.17)-.5)),
                   1.-smoothstep(.012,.046,abs(fract(p.z*.088)-.5)));
    vec3 water=vec3(.18,.26,.23)+noise(footprint*2.+uTime*.3)*vec3(.048,.067,.050);
    vec3 rice=mix(vec3(.30,.38,.17),vec3(.22,.39,.15),seed)*(.83+texture*.48);
    rice=mix(rice,vec3(.62,.51,.15)*(.66+.68*grain),smoothstep(.55,.98,seed)*.84);
    float ripple=materialBands(vec2(p.z*14.,p.x*5.),uTime*.94);
    vec3 breeze=normalize(vec3(.071*cos(p.z*5.+uTime*1.4),1.,.050*sin(p.x*8.-uTime*1.3)));
    vec3 view=-ray; // Reflect toward the moving camera, not a fixed observer.
    float fresnel=pow(1.-max(0.,dot(breeze,view)),3.);
    vec3 reflection=atmosphere(reflect(-view,breeze));
    water=mix(water,reflection,.23+.43*fresnel);
    water+=vec3(.051,.083,.094)*mix(smoothstep(.28,.87,ripple),.23,smoothstep(.085,.28,pixel));
    float shoots=smoothstep(.25,.72,bandNoise(p.xz*vec2(18.,8.),pixel*18.));
    vec3 field=mix(water,rice*(.66+.52*shoots),rows);
    field=mix(field,vec3(.34,.31,.19)*(1.+texture*.25),bund*(1.-smoothstep(.15,.54,pixel)));
    vec3 cultivated=mix(gravel,field,smoothstep(1.38,1.65,road));
    // Crop rows give way to foothills instead of wrapping up the skyline.
    vec3 hillside=mix(vec3(.25,.32,.22),vec3(.38,.42,.27),filteredFbm(p.xz*.09,pixel*.09));
    return mix(cultivated,hillside,smoothstep(37.,70.,-p.z));
  }
  vec3 grass=mix(vec3(.10,.23,.087),vec3(.43,.50,.19),texture);
  if(mode(6.)){
    grass=mix(grass,vec3(.39,.42,.43),smoothstep(.42,.82,1.-n.y));
    // Snow lingers higher up on exposed rock ribs and lower down in sheltered gullies.
    float snowLine=14.+1.8*(1.-n.y)+1.4*ridge(p.xz*.17)+(noise(p.xz*1.9)-.5)*1.1;
    float snow=smoothstep(snowLine-.39,snowLine+.76,p.y);
    float crags=smoothstep(.39,.72,1.-n.y)*(1.-snow);
    vec3 shale=mix(vec3(.21,.24,.25),vec3(.46,.47,.45),noise(vec2(p.x+p.z,p.y*3.4)));
    // Oblique sedimentary bedding breaks through steep snow faces.
    vec2 strata=vec2(p.x*.48+p.z*.19,p.y*1.64+p.x*.39-p.z*.23);
    float ledge=bandNoise(strata,pixel*1.6);
    float rib=noise(vec2(p.x*.89+p.z*.31,p.y*.22));
    float cliff=smoothstep(.34,.83,1.-n.y);
    float bare=cliff*smoothstep(.39,.68,rib*.56+ledge*.44);
    snow=max(snow,smoothstep(11.,16.,p.y)*smoothstep(.55,.84,n.y+rib*.26));
    snow*=1.-bare*.92;
    shale*=.59+.62*ledge+.26*rib;
    grass=mix(mix(grass,shale,max(crags*.78,bare)),vec3(.83,.88,.92),snow);
  }
  if(mode(5.)&&uTerrainReady){
    vec3 litter=texture2D(uTerrain,footprint*.31).rgb;
    return mix(grass,litter*vec3(.74,.80,.60),.79);
  }
  float flecks=noise(footprint*3.8);
  float dry=smoothstep(.63,.81,noise(vec2(footprint.x*1.2,footprint.y*4.4)));
  vec3 meadow=mix(grass*(.83+.32*flecks),vec3(.47,.45,.25),dry*.25);
  if(mode(6.)&&uTerrainReady){
    vec3 field=texture2D(uTerrain,footprint*.115).rgb;
    float nearGround=1.-smoothstep(1.5,9.,p.y);
    meadow=mix(meadow,field*vec3(.87,1.06,.76),nearGround*.76);
  }
  return meadow;
}

// A short shell above the ground tests only nearby rooted clumps. The
// vertical cards intersect the viewing ray before it reaches the terrain.
vec3 meadowBlades(vec3 col,vec3 hit,vec3 n,vec3 ray,float depth,float pixel,vec3 light){
  float reach=(1.-smoothstep(24.,40.,depth))*smoothstep(.65,.91,n.y);
  if(reach<.01||hit.y>5.5)return col;
  const float spacing=.93;
  vec2 along=normalize(ray.xz);
  vec2 across=vec2(-along.y,along.x);
  float slope=max(.14,-dot(n,ray));
  float horizon=max(.2,length(ray.xz));
  float nearest=depth;
  vec3 result=col;
  for(int j=0;j<3;j++){
    vec3 samplePos=hit-ray*((float(j)*.20+.04)/slope);
    vec2 cell=floor(samplePos.xz/spacing);
    float seed=hash(cell+34.);
    float patch=noise(cell*.28+17.);
    if(seed<mix(.68,.16,smoothstep(.23,.76,patch)))continue;
    vec2 root=(cell+.27+.46*vec2(hash(cell+2.),hash(cell+12.)))*spacing;
    float shift=dot(root-hit.xz,along)/horizon;
    float distance=depth+shift;
    if(distance<=0.||distance>=nearest)continue;
    vec3 plane=hit+ray*shift;
    float height=plane.y-ground(root)+.065;
    float width=dot(plane.xz-root,across);
    if(abs(width)>.83||height<0.||height>.71)continue;
    // Pockets of wind pass through fixed clumps. Bend grows toward each tip.
    vec2 wind=vec2(.77,-.64);
    float gust=smoothstep(.26,.73,noise(root*.22-wind*uTime*.89));
    float flutter=.5+.5*sin(uTime*2.7+seed*11.);
    float bend=dot(wind,across)*(.12+.34*gust+.065*flutter);
    float cover=0.,tips=0.,seedHead=0.;
    for(int k=0;k<4;k++){
      float blade=float(k);
      float lengthY=(.27+.32*hash(cell+vec2(blade,5.)))*(.75+.23*seed+.14*patch);
      float y=height/lengthY;
      float fan=(blade-1.5)*.16;
      float axis=fan*(.12+.74*y)+bend*y*y;
      float halfWidth=mix(.038,.008,clamp(y,0.,1.));
      float aa=clamp(pixel*.55,.008,.077);
      float mask=(1.-smoothstep(max(0.,halfWidth-aa),halfWidth+aa,abs(width-axis)))*
        (1.-smoothstep(.88,1.,y))*smoothstep(.01,.16,y);
      mask*=halfWidth/(halfWidth+aa*.45);
      cover=max(cover,mask);
      tips=max(tips,mask*clamp(y,0.,1.));
      if(k==2&&seed>.72&&depth<23.){
        // Seed heads sit on the same bent stem, not on an animated overlay.
        float grainY=(y-.915)/.13;
        // A rigid flower follows the tip, rather than stretching sideways
        // along the moving blade as each row of petals is drawn.
        float tipAxis=fan*(.12+.74*.92)+bend*.92*.92;
        float grainX=(width-tipAxis)/.026;
        float kernel=1.-smoothstep(.72,1.34,length(vec2(grainX,grainY)));
        seedHead=kernel*(1.-smoothstep(.025,.069,pixel));
        // Alpine buttercups occupy sunny patches, on the moving third stem.
        if(patch>.48 && pixel<.066){
          vec2 bud=vec2(width-tipAxis,height-lengthY*.92);
          float petals=.053+.011*cos(5.*atan(bud.y,bud.x)+seed*17.);
          seedHead=(1.-smoothstep(petals-aa,petals+aa,length(bud)))*(1.-smoothstep(.029,.066,pixel));
        }
      }
    }
    if(max(cover,seedHead)>.045){
      vec3 base=mix(vec3(.10,.16,.045),vec3(.23,.26,.093),seed);
      vec3 tip=mix(vec3(.26,.36,.103),vec3(.47,.43,.19),seed*seed);
      vec3 blade=mix(base,tip,clamp(tips/max(cover,.001),0.,1.))*light;
      float alpha=max(cover,seedHead);
      vec3 grain=mix(vec3(.42,.31,.11),vec3(.68,.54,.23),seed)*light;
      if(patch>.48)grain=mix(vec3(1.,.56,.036),vec3(.98,.92,.79),step(.89,seed))*light;
      result=mix(col,mix(blade,grain,seedHead/max(alpha,.001)),alpha*reach);
      nearest=distance;
    }
  }
  return result;
}

// Fan-shaped understory plants. Project each rooted leaf onto the local
// ground tangent, with one ray-plane test per clump rather than SDF steps.
vec3 rootedLeaves(vec3 col,vec3 p,vec3 n,vec3 ray,float depth,float pixel,vec3 light){
  if(depth>26.||n.y<.58)return col;
  vec2 along=normalize(ray.xz);
  vec2 across=vec2(-along.y,along.x);
  float incidence=max(.19,-dot(n,ray));
  float nearest=depth;
  for(int j=0;j<2;j++){
    vec2 cell=floor((p.xz-ray.xz*((.23+.48*float(j))/incidence))/1.53);
    float seed=hash(cell+7.);
    if(seed<.29)continue;
    vec2 root=(cell+.31+.38*vec2(seed,hash(cell+21.)))*1.53;
    float shift=dot(root-p.xz,along)/max(.1,length(ray.xz));
    if(shift>=nearest-depth)continue;
    // Different rooted clumps share a projection, not a leaf silhouette.
    float species=hash(cell+34.);
    float scale=.47+.72*seed;
    if(mode(0.)){
      if(noise(root*.28)<.43)continue;
      scale*=1.24;
    }
    float y=(-shift*incidence+.035)/scale;
    float x=dot(p.xz-root,across)/scale;
    if(y>1.||abs(x)>.86)continue;
    float sway=mode(0.)?.22:.075;
    x-=sway*y*y*sin(uTime*1.37+.47*root.x+.33*root.y-2.*y);
    float aa=clamp(pixel/scale,.01,.09);
    float cover=0.;
    vec3 leaves=vec3(0.);
    for(int k=0;k<5;k++){
      float angle=(float(k)-2.)*(mode(0.)?.25:.39+.17*species)+(seed-.5)*.38;
      vec2 axis=vec2(sin(angle),cos(angle));
      float span=.68+.18*sin(seed*26.+float(k)*13.9);
      float arc=dot(vec2(x,y),axis)/span;
      if(arc<=0.||arc>=1.)continue;
      float mid=x*axis.y-y*axis.x-.12*arc*arc*axis.x;
      float width=(.086+.079*species)*sin(3.14159*arc)*smoothstep(.03,.43,arc)+.008;
      if(mode(0.)){
        mid+=.042*arc*sin(arc*9.+root.x+uTime*1.53);
        width=(.041+.032*species)*(1.-arc*arc);
      }else if(species>.62){
        float cuts=.49+.51*sin((arc-abs(mid)*.61)*61.);
        width*=mix(.38+.62*cuts,1.,smoothstep(.012,.062,aa));
      }
      float leaf=1.-smoothstep(width-aa,width+aa,abs(mid));
      float vein=1.-smoothstep(.003,.009+aa,abs(mid));
      vec3 hue=mix(vec3(.012,.064,.022),vec3(.24,.51,.079),arc*(mid<0.?.67:1.));
      if(mode(0.))hue=mix(vec3(.018,.094,.069),vec3(.29,.58,.24),arc*(.48+.52*species));
      else hue*=mix(vec3(.7,.9,1.24),vec3(1.22,1.,.78),species);
      leaves=mix(leaves,hue+vec3(.11,.15,.03)*vein,leaf);
      cover=max(cover,leaf);
    }
    if(cover>.06){
      col=mix(col,leaves*(light+.29),cover*(1.-smoothstep(15.,26.,depth)));
      nearest=depth+shift;
    }
  }
  return col;
}

// Las Vegas Strip: analytic street, tower, observation wheel and moving traffic.
float vegasLine(float d,float w,float aa){return 1.-smoothstep(w,w+aa,abs(d));}
float buildingHit(vec3 eye,vec3 ray,vec3 lo,vec3 hi){
  vec3 a=(lo-eye)/ray,b=(hi-eye)/ray;
  vec3 near=min(a,b),far=max(a,b);
  float d=max(near.x,max(near.y,near.z));
  return d>0.&&d<=min(far.x,min(far.y,far.z))?d:1e4;
}
// Put the pump house beside the eastern pond and material storage on
// the opposite dry bank. Both volumes stay clear of the haul alignment.
vec3 siteBanks(vec3 col,vec3 eye,vec3 ray,float end){
  float pixel=max(1.,.83*uSize.y/uSize.x)/uSize.y;
  if(abs(ray.x)>.27){
    bool east=ray.x>0.;
    vec3 center=east?vec3(22.3,0.,-6.):vec3(-16.,0.,3.);
    vec3 halfSize=east?vec3(2.1,3.68,5.1):vec3(1.4,3.12,4.28);
    float d=buildingHit(eye,ray,center-halfSize,center+halfSize);
    if(d<end){
      vec3 p=eye+ray*d-center;
      bool side=abs(p.z)>halfSize.z-.01;
      float x=side?p.x:p.z,w=side?halfSize.x:halfSize.z;
      float aa=pixel*d;
      float seam=seamLine(x*4.,.12,aa*4.);
      vec3 wall=east?vec3(.58,.65,.61):vec3(.61,.204,.086);
      wall*=.90-.32*seam+.14*noise(vec2(x,p.y)*4.);
      float top=halfSize.y;
      if(p.y>top-.025)wall=east?vec3(.21,.43,.46):vec3(.57,.26,.15);
      else if(p.y>top-.26||abs(x)>w-.16||p.y<.91)wall*=.54;
      else if(east){
        if(!side&&abs(x-2.9)<.78&&p.y<2.95){
          wall=vec3(.14,.25,.27);
          if(abs(x-2.43)<.09&&abs(p.y-1.72)<.07)wall=vec3(.99,.73,.23);
        }else if(abs(x+(side?0.:1.35))<min(2.55,w-.36)&&abs(p.y-2.32)<.52){
          float frame=seamLine(x*1.16,.056,aa);
          wall=mix(vec3(.069,.142,.19)+.11*(p.y-1.8),vec3(.61,.59,.52),frame);
        }
      }else if(side){
        if(abs(abs(x)-.74)<.048||abs(x)<.052)wall=vec3(.55,.51,.43);
      }else if(abs(x-2.81)<.83&&abs(p.y-2.41)<.35){
        wall=vec3(.91,.72,.26)*(1.-.8*step(.52,fract((x+p.y)*2.)));
      }
      float shade=p.y>top-.025?1.06:side?.59:east?.93:.61;
      col=mix(wall*shade,vec3(.64,.61,.55),.12+.15*smoothstep(15.,33.,d));
      end=d;
    }else if(end<41.){
      vec3 p=eye+end*ray-center;
      vec2 dist=abs(p.xz-vec2(.61,1.17))-halfSize.xz;
      col*=.57+.43*smoothstep(-.14,.72,max(dist.x,dist.y));
    }
  }
  if(ray.z>.33){
    // Reeds on the dry lip, interrupted at the actual road crossing.
    float d=(23.58-eye.z)/ray.z;
    vec3 at=eye+ray*d;
    if(at.x> -26.&&at.x<22.&&at.y>.52&&at.y<2.4&&abs(haulOffset(at.xz))>3.7&&d<end+.31){
      float y=at.y-workBase(at.xz)+.17;
      float x=at.x*6.4+y*(1.12*sin(uTime*1.03+at.x)+2.*sin(5.2*at.x));
      float seed=hash(vec2(floor(x),22.));
      float height=(.33+.92*seed)*smoothstep(.18,.75,noise(vec2(at.x*.57,1.)));
      float cover=smoothstep(.0,.14,y)*(1.-smoothstep(height-.11,height+.05,y));
      cover*=1.-smoothstep(.065,.54,abs(fract(x)-.5)+y*.16);
      col=mix(col,mix(vec3(.19,.225,.094),vec3(.72,.63,.28),seed*y),cover);
    }
  }
  return col;
}
// Resolve all the overlapping hotel volumes first. Only the nearest wall
// needs to shade its rooms, glazing, shop fronts and exterior lighting.
struct VegasWall {
  vec3 lo;
  vec3 hi;
  vec3 neon;
  float style;
};
void vegasHotel(vec3 eye,vec3 ray,vec3 lo,vec3 hi,vec3 neon,float style,
                inout float depth,inout VegasWall wall){
  float d=buildingHit(eye,ray,lo,hi);
  if(d>=depth)return;
  depth=d;
  wall=VegasWall(lo,hi,neon,style);
}
vec3 vegasFacade(vec3 p,vec3 ray,float d,VegasWall wall){
  vec3 lo=wall.lo,hi=wall.hi,neon=wall.neon;
  bool endWall=min(abs(p.z-lo.z),abs(p.z-hi.z))<.015;
  bool modern=wall.style>.5;
  float span=endWall?hi.x-lo.x:hi.z-lo.z;
  float u=endWall?p.x-lo.x:p.z-lo.z;
  float aa=max(.012,d/uSize.y*1.5);
  float pitch=modern?1.52:1.2;
  float bays=max(1.,floor(span/pitch+.5));
  // Fit whole bays to each face, including its two corners.
  vec2 cell=vec2(u*bays/span,(p.y-lo.y)*(modern?.85:.93));
  vec2 q=fract(cell)-.5;
  float room=hash(floor(cell)+lo.xz);
  float fine=1.-smoothstep(.04,.12,aa);
  float v=abs(q.x);
  float wing=hash(lo.xz+hi.zx);
  float light=step(.27+.26*wing,room)*(.33+.60*room);
  vec3 tint=mix(vec3(.47,.61,.83),vec3(1.,.66,.34),smoothstep(.45,.79,room));
  // Offset the back wall behind the opening. Window frames stay on the
  // outside while the lit curtains move in perspective with the viewer.
  float slope=endWall?ray.x/max(.1,abs(ray.z)):ray.z/max(.1,abs(ray.x));
  float back=q.x+clamp(slope,-3.,3.)*.058;
  float draw=.04+.19*hash(floor(cell)+hi.zx);
  float drape=smoothstep(draw,draw+.085,abs(back+.16*(room-.5)));
  float interior=(.74+.47*q.y)*(1.-.59*drape);
  float blind=vegasLine(q.y-room*.21-.045,.021,aa);
  interior*=1.-.19*drape*fine*(.5+.5*cos(back*61.));
  interior*=1.-blind*.47*fine;
  vec3 col;
  if(lo.y<.1){
    // Street level: a vaulted gallery to the west and a glazed retail
    // concourse to the east. Lit display cases sit behind the stone piers.
    float h=p.y-.17;
    float top=modern?2.14:1.48+sqrt(max(0.,.41*.41-v*v))*1.49;
    float opening=max(v-.398,max((h-top)*.55,-h));
    float inside=1.-smoothstep(-aa,aa,opening);
    float pier=vegasLine(v-.48,.026,aa*.52);
    float cove=exp(-abs(h-top+.16)*4.3);
    float rim=vegasLine(opening-.027,.012,aa*.52);
    float mullion=vegasLine(v,.013,aa*.51);
    vec3 stone=modern?vec3(.067,.088,.13):vec3(.25,.14,.095);
    vec3 gold=modern?vec3(.37,.74,.96):vec3(1.,.61,.24);
    col=stone*(.62+.55*pier+.28*cove);
    float display=hash(vec2(floor(cell.x),lo.z));
    // Panes reflect the opposite frontage. The reflected ray meets a
    // virtual wall across the boulevard, not the wall inside this shop.
    float run=(endWall?ray.x:ray.z)/max(.15,abs(endWall?ray.z:ray.x));
    float mirror=u+run*14.;
    float reflected=h+ray.y*14./max(.15,abs(endWall?ray.z:ray.x));
    vec3 opposite=modern?vec3(.97,.18,.39):vec3(.16,.55,1.);
    float blue=exp(-abs(reflected-2.4)*1.7)*(.63+.37*cos(mirror*1.7));
    float strip=vegasLine(fract(mirror*.18)-.5,.027,.07)*smoothstep(.0,2.,reflected);
    vec3 shop=mix(vec3(.066,.037,.049),gold,(.08+.34*cove)*(.49+.51*display));
    if(fine>0.){
      // Alternate chandelier bays with pairs of pendant lamps. A dark
      // pedestal and lit plinth anchor the display behind the glazing.
      float lampX=display>.48?abs(back)-.183:back;
      float lampY=h-1.26-.22*display;
      float cord=vegasLine(lampX,.006,aa*.45)*smoothstep(.06,.12,lampY);
      float shade=vegasLine(lampX,.084-.32*clamp(lampY,-.09,.09),aa*.6)
        *vegasLine(lampY,.086,aa*.6);
      float pool=exp(-abs(lampX)*8.-abs(lampY)*4.);
      float plinth=vegasLine(back,.29,aa)*vegasLine(h-.54,.043,aa);
      float stand=vegasLine(back,.211,aa)*vegasLine(h-.32,.16,aa);
      float vase=vegasLine(back,.037+.06*exp(-abs(h-.74)*12.),aa*.5)
        *vegasLine(h-.79,.19,aa);
      vec3 enamel=mix(vec3(.68,.16,.08),vec3(.08,.34,.53),display);
      shop*=1.-fine*(.65*stand+.78*cord);
      shop+=fine*(vec3(1.,.73,.37)*(.34*pool+.78*shade+.41*plinth)
        +vase*enamel*(.56+.42*cos(back*46.+1.)));
    }
    shop+=opposite*(.22*blue+.16*strip);
    shop*=1.-.78*mullion;
    shop+=gold*.32*vegasLine(v-.048,.011,aa*.43)*vegasLine(h-.86,.15,aa)*fine;
    col=mix(col,shop,inside)+gold*(.49*rim+.085*exp(-abs(opening)*9.));
    col+=gold*vegasLine(h-2.26,.035,aa)*.45;
    float frieze=vegasLine(h-2.69,.29,aa);
    // Scalloped bronze fanlights set into the stone panels.
    vec2 trans=vec2(q.x*.76,h-2.52);
    float radius=length(trans);
    float fan=vegasLine(radius-.271,.015,aa*.55);
    fan+=vegasLine(abs(trans.y)-abs(trans.x)*1.42,.013,aa)*fine;
    fan+=vegasLine(q.x,.014,aa)*fine;
    fan*=smoothstep(2.48,2.55,h)*(1.-smoothstep(.27,.30,radius));
    if(!modern){
      float joint=vegasLine(fract(h*3.6)-.5,.035,aa*1.8);
      col*=1.-.29*joint*(1.-inside)*fine;
      float cap=vegasLine(h-1.65,.061,aa)+vegasLine(h-.28,.12,aa);
      col+=gold*vegasLine(v-.47,.094,aa)*(.28*cap+.12*pier);
      col+=gold*vegasLine(v,.046,aa)*vegasLine(h-2.15,.109,aa)*.37;
      col+=gold*.22*vegasLine(h-2.49,.02,aa);
    }
    float rib=vegasLine(abs(v-.21)-.08,.012,aa*.45);
    col+=gold*frieze*(modern?rib:fan)*.26*fine;
    col+=gold*.21*vegasLine(h-3.08,.019,aa);
    col+=gold*.16*exp(-abs(v-.465)*14.)*exp(-abs(h-2.1));
    col*=.55+.45*smoothstep(.0,.39,h);
  }else if(modern){
    // Blue curtain glass: mirrored bands and broken silhouettes of the
    // opposite buildings, interrupted at each floor and mullion.
    float floorBand=vegasLine(abs(q.y)-.47,.033,aa*.68);
    float frame=vegasLine(v-.48,.016,aa*.6);
    float panel=hash(vec2(floor(cell.x),lo.z));
    float az=(endWall?ray.x:ray.z)*32.+.18*panel;
    float skyline=.08+.36*noise(vec2(az,lo.x));
    float city=1.-smoothstep(skyline-.02,skyline+.02,ray.y);
    float streak=exp(-abs(ray.y-.16+.025*sin(az))*16.);
    vec3 facade=mix(vec3(.035,.153,.188),vec3(.18,.082,.17),wing);
    vec3 glass=mix(facade,vec3(.039,.041,.093),city);
    glass+=vec3(.24,.076,.13)*streak*city*(.4+.6*panel);
    float window=(1.-smoothstep(.31,.39,v))*(1.-smoothstep(.21,.34,abs(q.y)));
    col=glass*(.66+.49*panel)+window*light*interior*tint*.76;
    col*=1.-.65*max(frame,floorBand);
    col+=vec3(.105,.142,.19)*vegasLine(v-.431,.012,aa*.4)*fine;
    col+=neon*.35*vegasLine(q.y+.406,.012,aa*.48)*(1.-step(1.,mod(floor(cell.y),3.)));
  }else{
    // The central loggia and the two wings have different window orders.
    // Repeat the stone string course every three storeys, not every room.
    float axis=abs(floor(cell.x)+.5-.5*bays);
    float tier=mod(floor(cell.y),3.);
    bool suite=axis<1.1;
    bool roundTop=suite || tier>1.5;
    float width=suite?.342:.273;
    float foot=suite?-.39:-.252;
    float head=roundTop?length(vec2(v,max(0.,q.y-.036)))-width:max(v-width,q.y-.258);
    float arch=max(foot-q.y,head);
    float opening=1.-smoothstep(-aa,aa,arch);
    float casing=vegasLine(arch-.041,.017,aa*.56);
    float column=smoothstep(.363,.436,v);
    float uplight=exp(-abs(mod(cell.y+.5,3.)-1.)*1.25);
    vec3 stone=mix(vec3(.265,.17,.148),vec3(.51,.36,.202),wing)*(.46+.58*uplight);
    float groove=vegasLine(v-.416,.015,aa*.5);
    float seam=vegasLine(fract(cell.y*4.)-.5,.032,aa*2.);
    col=stone*(.79+.39*column+.77*casing-.47*groove-.23*seam*fine);
    col+=vec3(.63,.39,.19)*column*uplight*(suite?.25:.55);
    // The jamb and soffit occlude the inside in the direction of the view.
    float reveal=max(abs(q.x+clamp(slope,-2.,2.)*.047)-width,arch+.024);
    float glass=1.-smoothstep(-aa,aa,reveal);
    float mullion=vegasLine(suite?v-.117:q.x,.015,aa*.54);
    float crossbar=vegasLine(q.y-(roundTop?.067:.16),.015,aa*.5);
    vec3 lamp=mix(vec3(1.,.60,.29),vec3(.66,.72,.85),step(.87,room));
    float shade=vegasLine(back-.14,.069,aa)*vegasLine(q.y+.057,.046,aa);
    vec3 inside=vec3(.026,.028,.054)+lamp*light*(interior+.66*shade*fine);
    inside+=neon*(.028+.068*max(0.,-q.y))*(1.-light);
    inside*=1.-.72*max(mullion,crossbar);
    col=mix(col,mix(stone*.28,inside,glass),opening);
    float ledge=vegasLine(q.y-foot+.035,.027,aa*.6)*(1.-.77*column);
    col+=vec3(.32,.217,.122)*ledge;
    if(suite || tier<.5){
      // Wrought iron guards with a continuous brass handrail.
      float rail=vegasLine(q.y+.158,.018,aa*.6);
      float baluster=vegasLine(fract(q.x*10.+.5)-.5,.088,aa*5.)*fine;
      float grille=baluster*vegasLine(q.y+.277,.12,aa);
      col=mix(col,vec3(.053,.034,.028),max(grille,rail)*.92);
      col+=vec3(.43,.255,.096)*vegasLine(q.y+.141,.008,aa*.47);
    }
    if(tier<.5){
      float course=vegasLine(q.y+.45,.046,aa*.58);
      col=mix(col,vec3(.50,.306,.148),course*.83);
      col*=1.-.51*vegasLine(q.y+.382,.023,aa*.58);
    }
  }
  if(!modern)col*=.92+.15*bandNoise(vec2(u,p.y)*14.,aa*14.);
  if(endWall)col*=.76;
  float cap=vegasLine(p.y-hi.y+.2,.09,aa);
  float base=vegasLine(p.y-lo.y-.23,.075,aa);
  float wash=exp(-abs(p.y-hi.y+.2)*3.6);
  col+=neon*(cap*.89+base*.44+wash*.23);
  if(lo.y>2. && hi.y-lo.y>4.){
    // Grazing uplight at the vertical returns breaks up the long dark walls.
    float corner=endWall?min(p.x-lo.x,hi.x-p.x):min(p.z-lo.z,hi.z-p.z);
    float edge=exp(-max(0.,corner)*2.8);
    col+=neon*edge*(.12+.41*exp(-max(0.,p.y-lo.y)*.46));
  }
  // Street-level glass doors and warm canopy lights; tower windows stay dark above them.
  if(lo.y<.1 && !endWall){
    float kind=hash(lo.xz+vec2(5.1,9.3));
    bool arcade=kind>.52;
    float width=arcade?2.22:1.32;
    vec2 lobby=vec2(p.z-mix(lo.z,hi.z,mix(.33,.63,kind)),p.y);
    float arch=lobby.y-1.21+pow(abs(lobby.x)/width,2.)*.48;
    float top=arcade?(1.-smoothstep(.62,.68,arch)):(1.-smoothstep(1.72,1.88,lobby.y));
    float entry=vegasLine(lobby.x,width,aa)*smoothstep(.10,.23,lobby.y)*top;
    float door=abs(lo.z+9.)<.01?(lo.x<0.?uLobby.x:uLobby.y):0.;
    float pane=abs(fract((abs(lobby.x)-.85*door)/(arcade?1.07:.58))-.5);
    float division=vegasLine(pane,.045,aa*.3);
    vec3 tone=arcade?vec3(.61,.36,.18):vec3(.19,.46,.63);
    vec3 foyer=mix(vec3(.102,.074,.083),tone,smoothstep(.24,1.8,lobby.y));
    float transom=vegasLine(lobby.y-1.26,.025,aa);
    float downlight=exp(-abs(lobby.y-1.47)*5.)*pow(1.-pane,6.);
    foyer+=vec3(1.,.72,.42)*downlight*.82;
    vec3 glass=foyer*(1.-.77*max(division,transom));
    float gap=1.-smoothstep(.85*door,.85*door+aa,abs(lobby.x)+aa);
    col=mix(col,mix(glass,vec3(.25,.111,.048)+.26*tone*lobby.y,gap),entry);
    float awning=arcade?vegasLine(arch-.65,.046,aa):vegasLine(lobby.y-2.05,.072,aa);
    float canopy=vegasLine(lobby.x,width+.21,aa)*awning;
    col+=canopy*(tone+neon*.34);
    // Casino marquee: dark enamel, illuminated diamond and perimeter bulbs.
    vec2 sign=vec2(lobby.x,lobby.y-2.58);
    float widthSign=arcade?2.37:1.65;
    vec2 lim=abs(sign)-vec2(widthSign,.32);
    float border=max(lim.x,lim.y);
    float panel=1.-smoothstep(0.,aa,border);
    float trim=vegasLine(border+.052,.027,aa*.46);
    float pitch=(lim.y>lim.x?sign.x:sign.y)*5.8;
    float dotLight=vegasLine(fract(pitch)-.5,.12,min(.29,aa*1.4));
    float sweep=.70+.30*cos(floor(pitch)*.60-uTime*2.8);
    vec3 gold=arcade?vec3(1.,.57,.13):vec3(.83,.23,.52);
    float badge=vegasLine(abs(sign.x)*.72+abs(sign.y)-.24,.028,aa*.55);
    float stripes=vegasLine(abs(sign.y)-.074,.021,aa*.54)
      *smoothstep(.38,.5,abs(sign.x))*(1.-smoothstep(widthSign-.43,widthSign-.30,abs(sign.x)));
    col=mix(col,vec3(.082,.020,.057),panel*.88);
    col+=gold*(trim*(.64+1.1*dotLight*sweep)+panel*(1.2*badge+.76*stripes)
      +.23*exp(-abs(border)*5.));
  }

  return mix(col,vec3(.112,.062,.145),smoothstep(24.,125.,d)*.68);
}
// Intersect a convex panel with the current ray interval.
void vegasClip(float offset,float speed,inout vec2 range){
  if(abs(speed)<.00001){if(offset>0.)range.y=-1.;}
  else if(speed<0.)range.x=max(range.x,-offset/speed);
  else range.y=min(range.y,-offset/speed);
}
vec2 vegasSlab(vec3 ro,vec3 ray,vec3 lo,vec3 hi){
  vec3 a=(lo-ro)/ray,b=(hi-ro)/ray;
  vec3 near=min(a,b),far=max(a,b);
  return vec2(max(near.x,max(near.y,near.z)),min(far.x,min(far.y,far.z)));
}
// Model the shell, glasshouse and two visible tire faces separately. Positive
// local Z is always the end facing the viewer, not always the bonnet.
struct VegasCarHit {
  vec3 p;
  float model;
  float seed;
  float brake;
  bool front;
  bool taxi;
  bool glass;
  float originZ;
};
// Intersection planes and trim share the same dimensions.
struct VegasProfile {
  float belt,roof,halfLength,shift,frontRake,rearRake,taper;
};
VegasProfile vegasProfile(bool coupe,bool suv,float facing,float seed){
  return VegasProfile(suv?.735:coupe?.634:.68, suv?1.19:coupe?.898:.97+.10*seed,
    suv?1.15:coupe?.956:.92, facing*(suv?.253:coupe?.186:.09),
    suv?.78:coupe?1.57:1.19, suv?.169:coupe?1.81:1.24, suv?.194:.33);
}
void vegasVehicle(vec3 ro,vec3 ray,bool front,float seed,float model,bool taxi,float brake,inout float depth,inout vec3 col,inout VegasCarHit hit){
  vec2 bounds=vegasSlab(ro,ray,vec3(-.72,0.,-1.46),vec3(.72,1.25,1.46));
  if(bounds.x>bounds.y||bounds.x>=depth||bounds.y<=0.)return;
  // Long bonnet and swept rear glass on the coupe; the SUV has a tall,
  // almost vertical hatch. Both ends stay inside the common lane bounds.
  bool coupe=model<.5;
  bool suv=model>1.5;
  float facing=front?1.:-1.;
  VegasProfile shape=vegasProfile(coupe,suv,facing,seed);
  float hood=suv?.145:coupe?.204:.245;
  float boot=suv?.028:.105;
  vec2 shell=vegasSlab(ro,ray,vec3(-.69,.135,-1.46),vec3(.69,shape.belt,1.46));
  vegasClip(facing*ro.z*hood+ro.y-.75*hood-shape.belt,facing*ray.z*hood+ray.y,shell);
  vegasClip(-facing*ro.z*boot+ro.y-.75*boot-shape.belt,-facing*ray.z*boot+ray.y,shell);
  float baseY=shape.belt-.071;
  vec3 cabin=ro+vec3(0.,0.,shape.shift);
  vec2 glass=vegasSlab(cabin,ray,vec3(-.586,baseY,-shape.halfLength),vec3(.586,shape.roof,shape.halfLength));
  for(int j=0;j<2;j++){
    float side=j==0?-1.:1.;
    vegasClip(side*ro.x+ro.z-1.97,side*ray.x+ray.z,shell);
    vegasClip(side*ro.x-ro.z-1.97,side*ray.x-ray.z,shell);
    vegasClip(side*ro.x+.55*(ro.y-.51)-.69,side*ray.x+.55*ray.y,shell);
    // Roll the bumper lips under the body and soften the deck corners.
    vegasClip(side*ro.z-.58*(ro.y-.252)-1.46,side*ray.z-.58*ray.y,shell);
    vegasClip(side*ro.z+.65*(ro.y-shape.belt+.118)-1.46,side*ray.z+.65*ray.y,shell);
    float rake=side*facing>0.?shape.frontRake:shape.rearRake;
    vegasClip(side*cabin.z+rake*(cabin.y-baseY)-shape.halfLength,side*ray.z+rake*ray.y,glass);
    vegasClip(side*cabin.x+shape.taper*(cabin.y-baseY)-.586,side*ray.x+shape.taper*ray.y,glass);
  }
  float body=shell.x<=shell.y?shell.x:1e4;
  float cab=glass.x<=glass.y?glass.x:1e4;
  float d=min(body,cab);
  if(taxi){
    vec2 cap=vegasSlab(ro,ray,vec3(-.235,shape.roof,-.085),vec3(.235,shape.roof+.154,.085));
    if(cap.x<=cap.y&&cap.x>0.&&cap.x<min(d,depth)){
      hit.model=-1.;
      depth=cap.x;
      vec3 point=ro+cap.x*ray;
      float base=step(point.y,shape.roof+.032);
      float side=step(.23,abs(point.x));
      float end=step(.16,abs(point.x))*step(abs(point.y-shape.roof-.09),.035);
      col=mix(vec3(1.,.82,.36),vec3(.088,.042,.018),max(base,max(end,side)));
      return;
    }
  }
  // Cylindrical tread remains visible end-on underneath the bumper.
  float tire=suv?.243:.215;
  float wheel=(sign(ro.x)*.695-ro.x)/ray.x;
  if(abs(ro.x)>.695&&wheel>0.&&wheel<min(d,depth)){
    vec3 hub=ro+wheel*ray;
    vec2 spoke=vec2(hub.z-sign(hub.z)*.91,hub.y-tire);
    float radius=length(spoke)*(.215/tire);
    if(radius<.215){
      hit.model=-1.;
      depth=wheel;
      float aa=max(.008,wheel/uSize.y);
      // The camera stays at z=12. Use distance, not time, so traffic
      // that slows to a stop also stops turning its wheels.
      float angle=atan(spoke.y,spoke.x+.00001)+(12.-ro.z)/tire;
      float blades=vegasLine(sin(angle*3.)*radius,.009,aa);
      blades=mix(blades,.36,smoothstep(.014,.036,aa));
      float rim=vegasLine(radius-.128,.011,aa);
      float disc=1.-smoothstep(.106,.13,radius);
      float shine=.55+.42*clamp(spoke.y/tire+.45,0.,1.);
      col=vec3(.019,.018,.028)+vec3(.063,.061,.074)*vegasLine(radius-.175,.009,aa);
      col+=vec3(.48,.46,.51)*shine*(rim+disc*(.18+.65*blades)+.45*vegasLine(radius,.024,aa));
      return;
    }
  }
  if(ray.y<-.01&&ro.y+ray.y*min(d,depth)<2.*tire){
    for(int j=0;j<2;j++){
      vec2 q=ro.yz-vec2(tire,j==0?.91:-.91);
      float a=dot(ray.yz,ray.yz),b=dot(q,ray.yz);
      float det=b*b-a*(dot(q,q)-tire*tire);
      if(det<0.)continue;
      float t=(-b-sqrt(det))/a;
      float x=abs(ro.x+t*ray.x);
      if(t>0.&&t<min(d,depth)&&x>.52&&x<.695){
        hit.model=-1.;
        depth=t;
        float ribs=vegasLine(abs(x-.608)-.036,.009,.009);
        col=vec3(.052,.048,.059)*(.52+.48*smoothstep(0.,tire,ro.y+t*ray.y))*(1.-.63*ribs);
      }
    }
  }
  if(d<=0.||d>=depth)return;
  depth=d;
  hit=VegasCarHit(ro+ray*d,model,seed,brake,front,taxi,cab<body,ro.z);
}

// Multiple cars may overlap on the horizon. Shade the nearest shell just once.
// One pair of amber lanterns per 18 m of pavement, starting at z=0.
const vec3 stripLamp=vec3(6.18,3.77,0.);
const vec3 lampTint=vec3(1.,.666,.317);
float lampSpan(float z){return mod(z-stripLamp.z+9.,18.)-9.;}
vec3 vegasFinish(VegasCarHit hit,float d,float worldX){
  float worldZ=hit.p.z-hit.originZ+12.;
  // Body intersections use world axes. Shade the end facing the observer.
  vec3 p=hit.p,col;
  if(hit.originZ<0.){p.z=-p.z;hit.front=!hit.front;}
  float seed=hit.seed,brake=hit.brake;
  bool front=hit.front,taxi=hit.taxi;
  bool coupe=hit.model<.5,suv=hit.model>1.5;
  float facing=front?1.:-1.;
  VegasProfile shape=vegasProfile(coupe,suv,facing,seed);
  float baseY=shape.belt-.071;
  float aa=max(.012,d/uSize.y*1.3);
  float wx=abs(p.x),y=p.y;
  vec3 paint=mix(vec3(.075,.125,.215),vec3(.41,.43,.47),smoothstep(.32,.63,seed));
  paint=mix(paint,vec3(.42,.055,.069),smoothstep(.69,.87,seed));
  if(suv)paint=mix(vec3(.031,.049,.072),vec3(.72,.69,.635),smoothstep(.23,.58,seed));
  if(coupe)paint=mix(vec3(.043,.20,.33),vec3(.67,.052,.032),smoothstep(.37,.64,seed));
  if(taxi)paint=vec3(.97,.50,.042);
  // Warm and cool shop fronts skim opposite flanks as cars pass each block.
  float stripe=.5+.5*cos(worldZ*.71);
  vec3 neon=mix(vec3(1.,.22,.23),vec3(.15,.59,1.),smoothstep(-.2,.2,p.x));
  vec3 glint=neon*(.09+.33*stripe*stripe);
  if(hit.glass){
    float edge=wx+shape.taper*(y-baseY);
    float z=p.z+shape.shift;
    float post=abs(z)+(z*facing>0.?shape.frontRake:shape.rearRake)*(y-baseY);
    float frame=smoothstep(.508,.578,edge)*smoothstep(shape.halfLength-.11,shape.halfLength-.012,post);
    if(edge>.584){
      frame=max(frame,vegasLine(z*facing+(coupe?.27:.024),.031,aa));
      if(suv)frame=max(frame,vegasLine(z*facing+.62,.022,aa));
    }
    float h=(y-shape.belt)/(shape.roof-shape.belt);
    float sweep=.5+.5*cos(worldZ*.67+p.x*2.5);
    float reflection=vegasLine(h+.29*p.x-.29-.56*sweep,.025,aa*4.);
    vec3 pane=mix(vec3(.012,.015,.033),vec3(.094,.155,.258),smoothstep(.1,1.,h));
    // Headrests sit behind the reflections and below the tinted header.
    float seat=length(vec2((wx-.264)/.128,(h-.33)/.245));
    float interior=max(1.-smoothstep(.81,1.12,seat),1.-smoothstep(.12,.24,h));
    pane*=1.-.66*interior*(1.-smoothstep(.48,.57,edge));
    pane+=vec3(.12,.14,.19)*smoothstep(.69,1.,h)*(.44+.56*stripe);
    pane+=glint*(reflection*.68+smoothstep(.31,.54,edge)*.41);
    pane*=.72+.28*smoothstep(.05,.22,abs(p.x));
    vec3 roofPaint=paint*(.52+.27*stripe)+glint*(.13+.59*smoothstep(.39,.57,edge));
    col=mix(pane,roofPaint,max(frame,vegasLine(y-shape.roof,.021,aa)));
    float trim=vegasLine(y-shape.belt-.017,.006,aa)*smoothstep(.28,.49,wx);
    col+=vec3(.26,.25,.23)*trim;
    if(suv&&!front&&z>.89){
      float wiper=vegasLine(y-.824-.087*p.x,.011,aa)*vegasLine(p.x+.071,.246,aa);
      col*=1.-.81*wiper;
    }
    if(y>shape.roof-.001){
      float sunroof=vegasLine(p.x,.335,aa)*vegasLine(z,suv?.51:.203,aa);
      vec3 sky=vec3(.038,.059,.094)+glint*(.09+.40*vegasLine(z+p.x*.28,.042,.11));
      col=taxi?roofPaint:mix(roofPaint,sky,sunroof);
      if(suv)col+=vec3(.41,.40,.37)*vegasLine(wx-.421,.016,aa)*vegasLine(z,.61,aa);
    }
    if(!front&&z>0.)col+=brake*vec3(.99,.037,.042)*vegasLine(y-(suv?shape.roof-.075:shape.belt+.032),.013,aa)*vegasLine(p.x,.185,aa);
  }else{
    float face=smoothstep(1.23,1.41,p.z);
    float shoulder=vegasLine(wx+.55*(y-.51)-.65,.036,aa);
    col=paint*(.27+.63*smoothstep(.24,.64,y))*(1.-.37*smoothstep(.62,.69,wx));
    float corner=smoothstep(.47,.67,wx)*smoothstep(1.21,1.44,abs(p.z));
    col*=1.-.31*corner-.24*(1.-smoothstep(.16,.275,y));
    col+=glint*(shoulder+.17*vegasLine(y-.45,.018,aa));
    float crown=vegasLine(wx-.38-.065*p.z*facing,.014,aa);
    float flank=step(.681,wx);
    float tire=suv?.243:.215;
    float arch=length(vec2(abs(p.z)-.91,y-tire))-tire;
    col*=1.-.84*flank*(1.-smoothstep(.012,.044,arch));
    col+=glint*.35*vegasLine(arch-.056,.012,aa)*flank;
    float door=vegasLine(p.z*facing+(coupe?.44:.07),.009,aa);
    col*=1.-.52*flank*door;
    float sill=vegasLine(y-.206,.04,aa);
    col=mix(col,vec3(.032,.032,.048),flank*sill*.82);
    // Narrow moving clear-coat highlights over the hood and wheel shoulders.
    float clearcoat=vegasLine(wx-.23-.09*stripe-.058*p.z*facing,.009,aa*2.5);
    col+=glint*(.69*clearcoat+.14)*smoothstep(.49,shape.belt,y);
    col+=glint*(.10+.51*crown)*smoothstep(.48,.58,y);
    col+=vec3(.11,.10,.13)*vegasLine(y-.46,.016,aa)*vegasLine(abs(p.z)-.38,.084,aa)*step(.68,wx);
    vec3 light=front?vec3(1.,.86,.62):vec3(1.,.045,.095);
    if(taxi&&wx>.68){
      float band=vegasLine(y-.48,.045,aa)*vegasLine(p.z,.69,aa);
      float checks=mod(floor(p.z*12.)+step(.48,y),2.);
      col=mix(col,mix(vec3(.035,.023,.013),vec3(.81,.64,.36),checks),band*.88);
    }
    if(!front)light*=.56+.93*brake;
    float lensY=front?(suv?.517:.435)+.048*smoothstep(.29,.62,wx):(suv?.559:.491);
    float lamp=vegasLine(y-lensY,.031,aa)*vegasLine(wx-.46,.153,aa);
    float trim=vegasLine(y-.24,.017,aa);
    float inset=vegasLine(p.x,front?.31:.165,aa)*vegasLine(y-.326,.068,aa);
    if(front){
      float intake=vegasLine(p.x,(suv?.34:.286)+.36*(y-.326),aa)*vegasLine(y-.326,suv?.108:.069,aa);
      float fin=vegasLine(fract(y*24.)-.5,.075,.21);
      col*=1.-(.92-.25*fin)*intake*face;
      if(suv)lamp+=vegasLine(y-.436,.021,aa)*vegasLine(wx-.47,.106,aa);
      if(coupe)lamp*=smoothstep(.31,.39,wx);
      lamp+=vegasLine(wx-.56,.027,aa)*vegasLine(y-.421,.049,aa);
    }else{
      float surround=vegasLine(y-lensY,.058,aa)*vegasLine(wx-.46,.181,aa);
      if(suv)surround=max(surround,vegasLine(wx-.55,.066,aa)*vegasLine(y-.51,.132,aa));
      col=mix(col,vec3(.082,.01,.017),surround*face);
      float plate=vegasLine(p.x,.143,aa)*vegasLine(y-.326,.044,aa);
      col=mix(col,vec3(.029,.021,.043),inset*face);
      float letters=vegasLine(fract(p.x*28.)-.5,.164,.22)*vegasLine(y-.329,.017,aa*.48)*vegasLine(p.x,.104,aa);
      col+=vec3(.52,.47,.39)*plate*face*(1.-.82*letters*(1.-smoothstep(4.,10.,d)));
      col+=vec3(.16,.11,.14)*vegasLine(y-(suv?.665:.58),.016,aa)*face;
      if(suv){
        lamp+=vegasLine(wx-.55,.039,aa)*vegasLine(y-.51,.102,aa);
        // Tailgate seam curves under the lamp cluster into the bumper.
        float jamb=.417+.084*smoothstep(.37,.68,y);
        float seam=max(wx-jamb,.245-y);
        col*=1.-.58*vegasLine(seam,.006,aa*.73)*face;
        float recess=vegasLine(p.x,.173,aa)*vegasLine(y-.397,.014,aa);
        col=mix(col,vec3(.042,.035,.048),recess*face);
        col+=vec3(.45,.38,.25)*vegasLine(wx-.093,.028,aa)*vegasLine(y-.385,.007,aa)*face;
        col*=1.-.69*vegasLine(y-.195,.06,aa)*face;
        col+=vec3(.42,.027,.018)*vegasLine(wx-.484,.076,aa)*vegasLine(y-.204,.012,aa)*face;
        lamp*=.64+.36*smoothstep(.008,.023,abs(y-.536));
      }else{
        lamp+=vegasLine(y-.491,.011,aa)*vegasLine(p.x,.31,aa)*.48;
        if(coupe)lamp*=.35+.65*vegasLine(abs(wx-.463)-.071,.028,aa);
      }
    }
    col+=face*(light*(lamp+.27*exp(-length(vec2(wx-.46,y-lensY))*8.))+vec3(.13,.12,.16)*trim);
  }
  // A broad wash slides along the bonnet, followed by a narrower reflection
  // on the windscreen as each vehicle moves past a fixed pool of light.
  float dz=lampSpan(worldZ);
  float across=abs(worldX)-stripLamp.x;
  float incident=exp(-.044*across*across-.135*dz*dz);
  float ridge=vegasLine(wx-.43,.042,.115);
  float spec=exp(-abs(dz+p.x*sign(worldX)*1.4)*2.15);
  col+=lampTint*incident*smoothstep(.24,.69,y)*(.13+.26*ridge*spec+.27*spec*(hit.glass?.7:.26));
  return col;
}
// The two curbside streams pass the camera in opposite directions. Select
// the nearest moving interval in world Z so distant people cost no extra loop.
float vegasSpeed(float side){return side<0.?.83:-.71;}
vec2 vegasWalker(float z,float side,float t){
  float travel=t*vegasSpeed(side)-(side<0.?3.4:1.8);
  float id=floor((z-travel)/6.8+.5);
  float seed=hash(vec2(id+43.,side));
  return vec2(travel+6.8*id+(seed-.5)*1.9,seed);
}
// A planted foot cancels the body's forward travel. In the second
// half-cycle it catches up by one full stride with zero endpoint velocity.
vec2 vegasStep(float t,float side,float seed,float leg){
  float period=6.2831853/(5.05+.85*seed);
  float u=fract(t/period+seed+(leg<0.?.5:0.));
  float swing=max(0.,(u-.57)/.43);
  float z=vegasSpeed(side)*period*(.285-u+smoothstep(0.,1.,swing));
  float lift=4.*swing*(1.-swing);
  return vec2(z,lift*lift*(1.38-.76*swing));
}
vec2 vegasDropOff(float inner,float entrance,float index,vec4 visit){
  return vec2(inner+.48-.28*abs(visit.x),entrance+.36-.72*index);
}
float vegasLimb(vec2 p,vec2 a,vec2 b,float width,float aa){
  vec2 v=b-a;
  float h=clamp(dot(p-a,v)/dot(v,v),0.,1.);
  return 1.-smoothstep(width*(1.-.28*h),width*(1.-.28*h)+aa,length(p-a-h*v));
}
float guestVisibility(float z){
  return smoothstep(-26.,-22.,z)*(1.-smoothstep(39.,48.,z));
}
void vegasGuest(vec3 eye,vec3 ray,vec2 foot,float seed,float t,bool moving,vec4 visit,
                inout float depth,inout vec3 col){
  // A vertical plane facing the viewer keeps the silhouette intact
  // when looking straight across the pavement, not just down the strip.
  vec2 delta=foot-eye.xz;
  vec2 normal=normalize(delta);
  vec2 right=vec2(-normal.y,normal.x);
  float d=length(delta)/max(.001,dot(ray.xz,normal));
  // A forward shoe can be closer than the billboard centre. Permit
  // only a pavement hit here, never an intervening vehicle or wall.
  if(d<=0.||d>depth+.53)return;
  if(d>=depth&&abs(eye.y+depth*ray.y-.17)>.001)return;
  float scale=.87+.18*seed;
  vec2 p=vec2(dot(ray.xz*d-delta,right),eye.y+ray.y*d-.17)/scale;
  if(abs(p.x)>.59||p.y<-.17||p.y>1.46)return;
  float aa=clamp(d/uSize.y*1.08,.011,.05);
  float phase=t*(5.05+.85*seed)+seed*6.2831853;
  float steps=abs(visit.x),mark=floor(steps+.5);
  float progress=mark==0.?steps*2.:mark==4.?1.+(steps-4.)*2.:steps-mark+.5;
  float stride=moving?cos(phase-.17):sin(steps*3.14159265);
  float gateSide=sign(foot.x);
  float rest=moving?0.:seed-.5;
  float facing=moving?-gateSide:gateSide*(2.*visit.w-1.);
  float idle=sin(t*(.83+.38*seed)+seed*13.);
  float bob=moving?.015*cos(2.*phase-.57):.005*idle+.018*stride*stride;
  float lean=moving?.018*sin(phase):rest*.078+.021*idle;
  vec2 hip=vec2(lean,.63-bob);
  vec2 neck=vec2(lean*.54-rest*.042,1.10-bob);
  vec2 projection=vec2(right.y,-normal.y*ray.y/max(.001,dot(ray.xz,normal)));
  if(!moving)projection=vec2(right.x,-normal.x*ray.y/max(.001,dot(ray.xz,normal)));
  float profile=moving?abs(right.y):abs(right.x*facing)*(.64+.25*abs(stride));
  float breadth=1.-.78*profile;
  float forward=projection.x*facing;
  float frontHand=0.,bag=0.;
  float leg=0.,arm=0.,shoe=0.,hands=0.,sleeve=0.,crease=0.,forearm=0.;
  for(int i=0;i<2;i++){
    float s=i==0?-1.:1.;
    float stepZ=stride*s*facing;
    // The shoulder leads; a relaxed wrist trails the elbow.
    float swingArm=moving?cos(phase-.42)*s*facing:0.;
    float roll=moving?.028*s*facing*cos(phase+.06):.005*s*idle;
    // Project the foot along the boulevard, including the change in screen
    // height. Lift the returning shoe and bend that knee ahead of the hip.
    vec2 stepPose=vec2(0.);
    if(moving)stepPose=vegasStep(t,foot.x,seed,s);
    else if(mod(mark,2.)==float(i)){
      float anchor=mix(max(0.,mark-1.),min(4.,mark+1.),smoothstep(0.,1.,progress));
      stepPose=vec2((steps-anchor)*.28*gateSide,4.*progress*(1.-progress));
    }else stepPose.x=(steps-mark)*.28*gateSide;
    float swing=stepPose.y;
    vec2 ankle=vec2(s*(.068*breadth+abs(rest)*.044),.048+.102*swing)+projection*(stepPose.x/scale);
    float reach=stepPose.x/scale;
    float rise=hip.y-.048-.102*swing;
    float bend=moving?sqrt(max(.0004,.1024-.25*(rise*rise+reach*reach))):.02;
    vec2 knee=mix(ankle,hip,.5)+vec2(s*.025*breadth,-bend*reach*facing/.63)+projection*(bend*facing*rise/.63);
    leg=max(leg,vegasLimb(p,hip+vec2(.05*breadth*s,0.),knee,.059,aa));
    leg=max(leg,vegasLimb(p,knee,ankle,.043,aa));
    crease=max(crease,vegasLimb(p,hip+vec2(.057*breadth*s,-.037),knee,.016,aa));
    shoe=max(shoe,vegasLimb(p,ankle,ankle+vec2(.014*s,-.017)+projection*.097*facing-vec2(0.,.035*swing),.033,aa));
    vec2 elbow=hip+vec2(.174*breadth*s-stepZ*projection.x*.091,.229);
    vec2 hand=hip+vec2(.183*breadth*s-swingArm*projection.x*.175,.042+.061*stepZ*stepZ-.019*stride*s);
    if(!moving){
      hand.x+=.065*stride*s;
      elbow.x+=.033*stride*s;
    }
    if(!moving&&s*rest>0.){
      elbow.x+=s*.048;
      hand=hip+vec2(.096*s,.254+rest*.08+.011*idle);
      elbow=mix(elbow,hip+vec2(.283*s,.38),visit.z);
      hand=mix(hand,hip+vec2(.31*s,.61),visit.z);
    }
    vec2 shoulder=neck+vec2(.113*breadth*s,-.074+.36*roll)+projection*roll;
    sleeve=max(sleeve,vegasLimb(p,shoulder,mix(shoulder,elbow,.61),.062,aa));
    arm=max(arm,vegasLimb(p,shoulder,elbow,.046,aa));
    float lower=vegasLimb(p,elbow,hand,.039,aa);
    arm=max(arm,lower);
    float palm=vegasLimb(p,hand,hand+.19*(hand-elbow),.031,aa);
    float nearArm=moving?smoothstep(.0,.42,stepZ*normal.y-s*normal.x):step(.001,s*rest);
    forearm=max(forearm,lower*nearArm);
    frontHand=max(frontHand,palm*nearArm);
    hands=max(hands,palm);
  }
  float torso=vegasLimb(p,neck-vec2(0.,.125),hip+vec2(0.,.078),.149-.034*profile,aa);
  torso=max(torso,sleeve);
  torso*=smoothstep(.568-bob,.59-bob,p.y);
  vec2 face=p-neck-vec2(.038*rest+.03*forward*profile,.128);
  float head=1.-smoothstep(.098,.098+aa,length(face*vec2(1.09,.86)));
  float skin=vegasLimb(p,neck,neck+vec2(0.,.089),.056,aa);
  float hair=smoothstep(.012,.04,face.y+.49*abs(face.x)+.28*face.x);
  float locks=0.;
  if(seed>.61){
    locks=vegasLimb(p,neck+vec2(.066,.15),neck+vec2(.104,.004),.049,aa);
    locks=max(locks,vegasLimb(p,neck+vec2(-.072,.15),neck+vec2(-.084,-.004),.042,aa));
  }
  float light=exp(-abs(lampSpan(foot.y))*.65);
  float front=moving?smoothstep(-.27,.27,-normal.y*facing):1.-visit.w;
  hair=mix(1.,hair,front);
  if(moving){
    hair=mix(hair,max(1.-smoothstep(-.028,.012,face.x*forward),
      smoothstep(.041,.058,face.y)),profile);
    head=max(head,profile*(1.-smoothstep(.014,.014+aa,length(face-vec2(.09*forward,-.012)))));
  }
  float shape=max(hands,max(max(leg,arm),max(max(head,skin),max(torso,shoe))));
  vec3 fabric=mix(vec3(.065,.15,.25),vec3(.66,.156,.118),smoothstep(.24,.56,seed));
  fabric=mix(fabric,vec3(.66,.53,.38),smoothstep(.63,.82,seed));
  float localX=p.x-mix(hip.x,neck.x,smoothstep(.6,1.08,p.y));
  float seam=vegasLine(localX-.047,.009,aa);
  float lapel=vegasLine(abs(p.x-lean)+.6*(p.y-1.10+bob)-.025,.011,aa);
  fabric*=.56+.39*smoothstep(.63,1.12,p.y)+.045*sin(34.*localX+4.*p.y+seed*5.);
  fabric+=vec3(.13,.122,.14)*(lapel+seam*.37)*step(.89,p.y);
  float fold=smoothstep(.024,.145,abs(p.x-lean));
  fabric*=1.-.41*fold;
  // Open jackets, pale shirts and short sleeves read at different distances.

  if(seed<.34 || seed>.68){
    float opening=.034+.036*smoothstep(.88,1.07,p.y);
    float shirt=vegasLine(localX,opening,aa)*front;
    float collar=vegasLine(abs(localX)-opening-.015,.012,aa)*front;
    fabric=mix(fabric,vec3(.73,.68,.59)*(.55+.39*smoothstep(.62,1.05,p.y)),shirt);
    fabric+=vec3(.18,.15,.12)*collar;
  }else{
    fabric+=vec3(.12,.10,.08)*vegasLine(localX+.078,.012,aa);
  }
  if(aa<.025){
    float cuff=vegasLine(p.y-.65+bob,.012,aa)*vegasLine(abs(localX)-.109,.034,aa);
    float pocket=vegasLine(localX+.081,.036,aa)*vegasLine(p.y-.979+bob,.008,aa);
    fabric+=vec3(.16,.13,.11)*(cuff+front*pocket);
    fabric*=1.-.19*smoothstep(.57,.99,sin(46.*p.y+localX*14.+seed*21.))*fold;
  }
  vec3 denim=mix(vec3(.033,.037,.065),vec3(.073,.12,.17),1.-seed);
  vec3 clothing=mix(denim*(.76+.40*crease),fabric,max(torso,arm*.68));
  if(seed>.51){
    float strap=vegasLine(p.x+.45*(p.y-.84)-lean,.014,aa)*torso;
    bag=vegasLimb(p,hip+vec2(.125,.092),hip+vec2(.125,-.034),.073,aa);
    clothing=mix(clothing,vec3(.058,.036,.055),max(strap,bag));
    shape=max(shape,bag);
  }
  clothing=mix(clothing,vec3(.54,.49,.44),shoe*.79);
  vec3 skinTone=vec3(.61,.35,.215)*(.62+.39*seed);
  float exposed=1.-max(torso,bag);
  float bare=seed>.34?arm*exposed:0.;
  clothing=mix(clothing,seed>.34?skinTone:fabric*.71,forearm);
  clothing=mix(clothing,skinTone,max(frontHand,max(hands*exposed,bare)));
  vec3 portrait=mix(skinTone*(.76+.23*smoothstep(-.08,.04,face.y)),vec3(.047,.028,.038),hair);
  if(front>.5||profile>.65){
    float brow=vegasLine(abs(face.x)-.037,.014,aa)*vegasLine(face.y-.006,.007,aa);
    float chin=smoothstep(.03,.09,-face.y)*head;
    portrait*=1.-.51*brow-.26*chin;
    // Keep the face legible under the neon, without speckling distant heads.
    if(aa<.019){
      float nose=vegasLine(face.x-.009,.006,aa)*vegasLine(face.y+.019,.012,aa);
      float mouth=vegasLine(face.y+.055-abs(face.x)*.12,.004,aa)*vegasLine(face.x,.024,aa);
      float eye=vegasLine(abs(face.x-.041*forward*profile)-.035,.009,aa)*vegasLine(face.y+.008,.005,aa);
      float fringe=vegasLine(face.y-.051-.013*sin(face.x*55.+seed*5.),.008,aa)*hair;
      portrait+=vec3(.095,.062,.04)*(nose+fringe);
      portrait*=1.-(.59*eye+.38*mouth)*(1.-hair);
    }
  }
  float sideLight=smoothstep(-.067,.072,face.x*sign(foot.x));
  portrait*=.78+.69*sideLight;
  float cheek=vegasLine(abs(face.x)-.043,.022,aa)*vegasLine(face.y+.029,.024,aa);
  portrait+=vec3(.22,.125,.073)*cheek*(1.-hair);
  portrait+=vec3(.14,.082,.048)*sideLight*hair;
  clothing=mix(clothing,portrait,max(head,skin));
  clothing=mix(clothing,vec3(.09,.044,.03),locks);
  shape=max(shape,locks);
  if(seed<.33){
    float crown=1.-smoothstep(.102,.102+aa,length((face-vec2(0.,.067))*vec2(1.,1.54)));
    float brim=vegasLine(face.x+rest*.07,.123,aa)*vegasLine(face.y-.042,.013,aa);
    clothing=mix(clothing,vec3(.14,.21,.28)*(.68+sideLight)+vec3(.23,.17,.09)*brim,max(crown,brim));
    shape=max(shape,max(crown,brim));
  }
  float edge=smoothstep(.064,.18,abs(p.x-lean));
  vec3 neon=foot.x<0.?vec3(1.,.29,.12):vec3(.16,.61,1.);
  float rim=smoothstep(.042,.10,abs(face.x))*head;
  clothing=clothing*(moving?.62+.33*light:.95)+neon*(.17*edge+.14*rim)*(.7+.3*sign(-foot.x*p.x));
  float shoulderLight=(1.-smoothstep(.025,.078,length(vec2(abs(p.x-neck.x)-.112,p.y-neck.y+.058))))*sleeve;
  clothing+=vec3(1.,.68,.39)*(.115+.23*light)*(shoulderLight+.59*sideLight*head);
  clothing+=vec3(.17,.109,.052)*light*smoothstep(.64,1.2,p.y);
  float alpha=smoothstep(.06,.92,shape)*guestVisibility(foot.y);
  if(!moving)alpha*=smoothstep(1.34,2.04,steps);
  col=mix(col,clothing,alpha);
  if(alpha>.5)depth=min(depth,d);
}
// The first palms sit in flush tree grates, staggered across the two pavements.
const vec2 palmRow=vec2(-5.8,.8);
vec2 palmWind(vec2 q,float t,float seed){
  float phase=t*.91+seed*6.;
  q.x+=.047*sin(phase+q.y*2.)*q.y;
  q.y+=.056*sin(phase+q.x*3.)*q.x;
  q.x+=.019*sin(phase*2.3+q.x*8.+q.y*5.)*dot(q,q);
  return q;
}
// Intersect the ray back to each lantern with the lower trunk. At the
// trunk plane, the apparent lantern radius grows with the blocked fraction.
float palmOcclusion(vec2 tree,vec2 toLamp,float aa){
  vec2 ray=toLamp-tree;
  float u=clamp(-dot(tree,ray)/dot(ray,ray),0.,1.);
  float radius=.15-.045*u;
  float blur=aa+.13*u;
  return (1.-smoothstep(radius-blur,radius+blur,length(tree+ray*u)))
    *(1.-smoothstep(.62,.9,u));
}
const vec3 luckySign=vec3(-6.32,5.46,-12.9);
const vec3 oasisSign=vec3(6.32,5.28,-5.38);
vec3 vegasSky(vec3 eye,vec3 ray,float t){
  vec3 c=mix(vec3(.135,.058,.143),vec3(.013,.018,.071),smoothstep(-.07,.49,ray.y));
  // The Strip washes out most stars; low clouds pick up the city's light.
  vec2 cloudUV=vec2(ray.x*7.4,ray.y*18.)+vec2(t*.021,0.);
  float cloud=smoothstep(.43,.75,fbm(cloudUV));
  float skyBand=smoothstep(.035,.18,ray.y)*(1.-smoothstep(.28,.62,ray.y));
  c+=vec3(.053,.026,.062)*cloud*skyBand;
  vec2 starCell=ray.xy*233.;
  float starSeed=hash(floor(starCell));
  float stars=step(.998,starSeed)*(1.-smoothstep(.08,.34,length(fract(starCell)-.5)));
  c+=stars*.12*smoothstep(.27,.65,ray.y)*(1.-cloud*skyBand);
  // The boulevard opens onto a basin: a dim mountain ridge above distant city lights.
  if(ray.y<.11){
    float az=ray.x/max(.2,-ray.z);
    float ridge=.038+.027*sin(az*9.+.8)+.013*sin(az*27.)+.007*sin(az*61.);
    float feather=max(.0012,1.4/uSize.y);
    float mountains=1.-smoothstep(ridge-feather,ridge+feather,ray.y);
    c=mix(c,vec3(.068,.054,.105),mountains*.93);
  }
  // The distant canvas spans 160 world units, with its horizon at row 448.
  // Project with the same lens as the street so the skyline drifts less than the signs.
  vec2 cityUV=vec2(.5+eye.x/160.,.875)+vec2(ray.x,-2.*ray.y)/max(.001,abs(ray.z));
  vec4 city=texture2D(uSkyline,cityUV);
  c=mix(c,city.rgb,city.a*(1.-smoothstep(.40,.50,abs(cityUV.x-.5))));
  return c;
}

vec3 vegasStrip(vec2 uv){
  float t=uTime;
  vec3 eye=vec3(1.5+.44*sin(t*.22),3.5,12.);
  vec3 f=normalize(vec3(-1.,4.3,-35.)-eye);
  eye+=cameraArc(f);
  f=turnCamera(f);
  vec3 r=normalize(cross(f,vec3(0.,1.,0.)));
  vec3 ray=normalize(f+uv.x*r+uv.y*cross(r,f));
  float depth=160.;
  // Rays that meet the road before the far plane cannot see the sky.
  vec3 c=vec3(0.);
  if(ray.y>=-eye.y/depth)c=vegasSky(eye,ray,t);
  float aggregate=.35;
  if(ray.y<-.001){
    float d=-eye.y/ray.y;
    if(d<depth){
      depth=d;
      vec3 p=eye+ray*d;
      float aa=max(.02,d/uSize.y*3.);
      c=mix(vec3(.040,.027,.085),vec3(.107,.066,.13),smoothstep(5.,6.4,abs(p.x)));
      float lane=vegasLine(abs(p.x)-2.25,.035,aa)*smoothstep(.28,.38,abs(fract(p.z/7.)-.5));
      float curb=vegasLine(abs(p.x)-5.4,.065,aa);
      // Paint sits on the asphalt: a warm centre line and worn pedestrian crossings.
      float crossing=mod(p.z+10.,34.)-17.;
      float reach=1.-smoothstep(4.65,4.82,abs(p.x));
      float zebra=vegasLine(crossing,.70,aa)*(1.-smoothstep(5.26,5.4,abs(p.x)))*
        vegasLine(fract((p.x+.19)*1.55)-.5,.25,min(.16,aa*.45));
      float stopLine=vegasLine(abs(crossing)-1.42,.066,aa)*reach;
      float center=vegasLine(abs(p.x)-.11,.033,aa)*(1.-vegasLine(crossing,1.85,aa));
      // Tile the existing asphalt scan in road coordinates; retain the procedural
      // surface while the optional diffuse texture loads or if it is unavailable.
      if(uTerrainReady)aggregate=texture2D(uTerrain,p.xz*.235,-.45).g;
      float wear=clamp(.74+.24*noise(p.xz*vec2(7.,5.))+(aggregate-.35)*1.55,.26,1.);
      vec3 studColor=vec3(.82,.48,.12);
      float stud=vegasLine(p.x,.025,aa*.57)*vegasLine(mod(p.z+1.,3.5)-1.75,.057,aa*.65);
      c+=studColor*stud*(1.-vegasLine(crossing,1.88,aa))*(1.-smoothstep(14.,42.,d));
      c+=wear*(vec3(.14,.105,.079)*center+vec3(.22,.20,.19)*(zebra*.85+stopLine*.66));
      c+=vec3(.28,.19,.24)*lane*(1.-vegasLine(crossing,1.86,aa))+vec3(.24,.13,.26)*curb;
      // Patchy asphalt spreads nearby sign colours into broken parallel streaks.
      float wet=smoothstep(.24,.77,noise(p.xz*vec2(1.35,.31)));
      float grit=bandNoise(p.xz*7.,aa*7.);
      c*=.87+.25*grit;
      c+=vec3(.048,.056,.068)*aggregate;
      float fresnel=.28+.72*pow(1.-clamp(-ray.y,0.,1.),3.);
      float streak=noise(vec2(p.x*5.6,p.z*.35));
      float lampPools=.28+.72*pow(.5+.5*cos((p.z+3.)*.37),3.);
      vec3 spill=mix(vec3(.24,.045,.095),vec3(.048,.109,.26),step(0.,p.x));
      c+=spill*wet*fresnel*streak*lampPools*exp(-abs(abs(p.x)-4.2)*.51);
      // The nearest luminaire casts a grazing, irregular highlight on the
      // asphalt. Resolve the reflected lamp row in mirror space, not at p.z.
      if(abs(p.x)<5.42&&p.z<6.){
        float dx=abs(p.x)-stripLamp.x;
        float dz=lampSpan(p.z);
        float pool=exp(-.17*dx*dx-.126*dz*dz);
        c+=lampTint*pool*(.109+.164*wet)*(.49+.74*grit);
        float reflectedZ=p.z+(p.z-eye.z)*stripLamp.y/eye.y;
        float along=lampSpan(reflectedZ);
        float crosswise=(p.x-eye.x)*(1.+stripLamp.y/eye.y)+eye.x
          -sign(p.x)*stripLamp.x+.9*(aggregate-.35);
        float glimmer=exp(-2.6*crosswise*crosswise-.067*along*along);
        c+=lampTint*glimmer*streak*(.084+.29*wet)*smoothstep(.24,.48,aggregate);
      }
      // Reflect the sign centres across the road plane. Rough aggregate breaks
      // the reflection up much more along the viewing direction than across it.
      vec3 light=p.x<0.?luckySign:oasisSign;
      vec2 mirror=mix(eye.xz,light.xz,eye.y/(eye.y+light.y));
      float longitudinal=p.z-mirror.y;
      float lateral=p.x-mirror.x-longitudinal*ray.x/ray.z+.9*(aggregate-.35);
      vec2 offset=vec2(lateral*1.46,longitudinal*.21);
      float reflection=exp(-dot(offset,offset))*(.26+.74*wet)*(.33+grit)*(.18+.82*streak);
      c+=(p.x<0.?vec3(.71,.18,.063):vec3(.044,.41,.74))*reflection;
      // Broken highlights down the centre of the neon streaks, not a flat tint.
      c+=vec3(.90,.72,.49)*reflection*exp(-10.*lateral*lateral)*smoothstep(.30,.51,aggregate);
    }
  }
  // Raised sidewalks and curb faces meet the asphalt as separate surfaces.
  if(ray.y<-.001){
    float d=(.17-eye.y)/ray.y;
    vec3 p=eye+ray*d;
    // At the marked crossing, the curb ramps from street level to the first slab.
    float crossing=abs(mod(p.z+10.,34.)-17.);
    bool ramp=crossing<.83&&abs(p.x)>=5.32&&abs(p.x)<6.32;
    if(ramp){
      float side=sign(p.x);
      float dRamp=(-eye.y+.17*(side*eye.x-5.4))/(ray.y-.17*side*ray.x);
      vec3 at=eye+ray*dRamp;
      if(dRamp>0.&&abs(at.x)>=5.4&&abs(at.x)<6.4){
        d=dRamp;
        p=at;
      }else ramp=false;
    }
    if(d>0.&&d<depth&&abs(p.x)>=5.4&&abs(p.x)<13.){
      depth=d;
      float aa=max(.02,d/uSize.y*1.5);
      vec2 slab=vec2((abs(p.x)-5.4)*.83,p.z*.56);
      float seam=max(vegasLine(fract(slab.x)-.5,.016,aa*.35),vegasLine(fract(slab.y)-.5,.016,aa*.45));
      float grain=bandNoise(p.xz*4.,aa*4.);
      float edge=1.-smoothstep(.18,.36,abs(p.x)-5.4);
      c=mix(vec3(.105,.083,.118)*(1.-.36*seam)*(.78+.35*grain),vec3(.20,.16,.19),edge);
      if(ramp){
        float pad=(1.-smoothstep(.62,.79,crossing))*(1.-smoothstep(.22,.41,abs(p.x)-5.4));
        float dots=1.-smoothstep(.12,.31,length(fract(p.xz*vec2(10.,12.))-.5));
        c=mix(c,vec3(.30,.222,.114)*(.76+.24*dots),pad*.85);
      }
      float lightZ=lampSpan(p.z);
      vec2 lightOffset=vec2(abs(p.x)-stripLamp.x,lightZ);
      float lit=exp(-dot(lightOffset,lightOffset)*.201);
      vec2 tree=vec2(abs(p.x)-6.45,p.z-(p.x<0.?palmRow.x:palmRow.y));
      if(abs(tree.y)<3.2&&abs(tree.x)<2.4){
        // High hotel lighting reaches the pavement from above and outside
        // the row. Only shade this ambient layer, never the lower lamps.
        float seed=hash(vec2(6.,sign(p.x)));
        float h=5.32+1.14*seed;
        vec2 q=(tree-vec2(.15,0.)+vec2(.14,.06)*(h-.17))/(1.70+.26*seed);
        if(max(abs(q.x),abs(q.y))<1.){
          q=palmWind(q,t,seed);
          c*=1.-.25*texture2D(uPalm,.5+q*vec2(.5,-.5),2.).a;
        }
        if(lit>.01){
          vec2 post=tree-lightOffset;
          vec2 arm=vec2(.348,0.);
          float shade=palmOcclusion(tree,post-arm,aa)+palmOcclusion(tree,post+arm,aa);
          lit*=1.-.46*shade*(1.-smoothstep(2.4,3.2,abs(tree.y)));
        }
      }
      c+=lampTint*(.19+.19*grain)*lit*(1.-.17*seam);
      float footplate=length(lightOffset);
      c*=1.-.76*exp(-footplate*6.);
      c+=lampTint*.14*vegasLine(footplate-.198,.019,aa*.5);
      // Match the canopy above this pavement, not a repeating screen-space glow.
      float block=floor((3.-p.z)/17.);
      if(block>=0.&&block<2.){
        float side=sign(p.x);
        float inner=6.8+hash(vec2(side,block+4.))*2.2;
        float z=-block*17.-9.;
        float frontage=min(side*inner,side*(inner+6.8));
        float kind=hash(vec2(frontage,z)+vec2(5.1,9.3));
        float entrance=mix(z,z+12.,mix(.33,.63,kind));
        vec2 pool=vec2((abs(p.x)-inner+1.05)*.82,(p.z-entrance)*.57);
        float spill=exp(-dot(pool,pool))*(1.-smoothstep(inner,inner+.10,abs(p.x)));
        c+=vec3(.28,.153,.061)*spill*(.7+.3*grain);
        float postDistance=length(vec2(abs(p.x)-max(inner-1.82,6.12),abs(p.z-entrance)-1.32));
        c*=1.-.72*exp(-postDistance*7.);
        if(block==0.){
          for(int i=0;i<2;i++){
            vec4 visit=side<0.?uHotel[i]:uHotel[i+2];
            if(abs(visit.x)<1.34)continue;
            vec2 foot=vegasDropOff(inner,entrance,float(i),visit);
            vec2 delta=(vec2(abs(p.x),p.z)-foot)*vec2(4.8,3.);
            c*=1.-.65*exp(-dot(delta,delta))*smoothstep(1.34,2.04,abs(visit.x));
          }
        }
      }
      if(abs(tree.x)<1.15&&abs(tree.y)<1.15){
        float dist=length(tree);
        float boxEdge=max(abs(tree.x),abs(tree.y));
        float grate=1.-smoothstep(.39,.39+aa,boxEdge);
        float slats=vegasLine(fract(tree.x*13.)-.5,.25,min(.23,aa*5.));
        float lip=vegasLine(boxEdge-.38,.016,aa);
        c+=vec3(.21,.11,.04)*exp(-dist*2.);
        c=mix(c,vec3(.037,.023,.028)+vec3(.16,.103,.062)*(lip+.51*slats),grate);
        c*=smoothstep(.11,.31,dist);
      }
      if(abs(p.x)<6.23){
        vec2 walker=vegasWalker(p.z,sign(p.x),t);
        vec2 delta=p.xz-vec2(sign(p.x)*5.67,walker.x);
        // Project the guest away from the lamp. The head is farther from
        // the receiver than the feet, so the penumbra widens at the tip.
        vec2 fromLamp=vec2(sign(p.x)*(5.67-stripLamp.x),lampSpan(walker.x));
        if(abs(fromLamp.y)<4.35){
          float height=1.34*(.87+.18*walker.y);
          vec2 shadowVector=fromLamp*(height/(stripLamp.y-.17-height));
          float u=clamp(dot(delta,shadowVector)/dot(shadowVector,shadowVector),0.,1.);
          float radius=.12+.12*u;
          float shade=1.-smoothstep(radius*.4,radius+.048,length(delta-u*shadowVector));
          c*=1.-.52*shade*(1.-smoothstep(1.5,4.35,abs(fromLamp.y)))*guestVisibility(walker.x);
        }
        if(abs(delta.y)<.93){
          float shade=.45*exp(-dot(delta*vec2(4.9,2.7),delta*vec2(4.9,2.7)));
          for(int i=0;i<2;i++){
            float s=i==0?-1.:1.;
            vec2 pose=vegasStep(t,p.x,walker.y,s);
            vec2 shoe=(delta-vec2(s*.068*(1.-.78*abs(normalize(vec2(sign(p.x)*5.67,walker.x)-eye.xz).x))*(.87+.18*walker.y),pose.x-sign(p.x)*.049))*vec2(13.,6.1);
            shade+=.69*exp(-dot(shoe,shoe))*(1.-.87*pose.y);
          }
          c*=1.-min(.91,shade)*guestVisibility(walker.x);
        }
      }
      c+=mix(vec3(.19,.052,.092),vec3(.038,.101,.24),step(0.,p.x))*
        (.30+.70*pow(.5+.5*cos((p.z+3.)*.37),3.))*.49;
    }
    float side=ray.x<0.?-1.:1.;
    float curb=(side*5.4-eye.x)/ray.x;
    vec3 edgePoint=eye+ray*curb;
    if(curb>0.&&curb<depth&&edgePoint.y>0.&&edgePoint.y<.17&&abs(mod(edgePoint.z+10.,34.)-17.)>=.83){
      depth=curb;
      c=vec3(.119,.094,.126)*(.75+.25*noise(edgePoint.xz*2.));
    }
  }
  // Foreground podiums and setback towers expose different faces as the camera drifts.
  VegasWall wall=VegasWall(vec3(0.),vec3(0.),vec3(0.),0.);
  // The camera stays between the curbs. Check only the facing row and
  // stop as soon as the ray runs out of depth or passes the outer wall.
  float reachX=abs(ray.x);
  float dirX=sign(ray.x);
  if(depth*reachX>=4.65-dirX*eye.x){
    float dir=dirX;
    int side=dir<0.?0:1;
    float across=reachX/(-ray.z);
    for(int block=0;block<5;block++){
      // The landmark resorts occupy their own lots, not the traffic lanes.
      if(block==2 || (side==1 && block==3))continue;
      float j=float(block),z=-j*17.-9.;
      float nearZ=eye.z-z-12.;
      if(nearZ>=-ray.z*depth||nearZ*across>16.5-dir*eye.x)break;
      if((eye.z-z)*across<(block<2?4.65:6.8)-dir*eye.x)continue;
      float seed=hash(vec2(dir,j+4.));
      float inner=6.8+seed*2.2;
      vec3 neon=side==0?vec3(.94,.16,.40):vec3(.18,.55,1.);
      neon=mix(neon,vec3(1.,.59,.21),step(.64,seed)*.78);
      float style=block==0?float(side):block==1?1.-float(side):step(.48,seed);
      vec2 podium=vec2(dir*inner,dir*(inner+6.8));
      vec2 tower=vec2(dir*(inner+2.3),dir*(inner+7.5));
      vegasHotel(eye,ray,vec3(min(podium.x,podium.y),0.,z),
        vec3(max(podium.x,podium.y),2.8+seed*1.4,z+12.),neon,style,depth,wall);
      vegasHotel(eye,ray,vec3(min(tower.x,tower.y),2.7,z+1.2+seed),
        vec3(max(tower.x,tower.y),7.+seed*11.,z+10.1),neon,style,depth,wall);
      // The closest casino entrances have projecting porte-cocheres.
      if(block<2){
        float frontage=min(podium.x,podium.y);
        float kind=hash(vec2(frontage,z)+vec2(5.1,9.3));
        float entrance=mix(z,z+12.,mix(.33,.63,kind));
        vec2 span=vec2(dir*(inner-2.15),dir*inner);
        vec3 low=vec3(min(span.x,span.y),2.08,entrance-1.56);
        vec3 high=vec3(max(span.x,span.y),2.55,entrance+1.56);
        float awning=buildingHit(eye,ray,low,high);
        if(awning<depth){
          depth=awning;
          wall.hi.y=0.;
          vec3 pt=eye+ray*awning;
          float aa=max(.018,awning/uSize.y);
          vec3 accent=side==0?vec3(1.,.23,.095):vec3(.08,.67,.94);
          bool endFace=abs(pt.z-high.z)<.002;
          float u=endFace?pt.x-low.x:pt.z-low.z;
          float h=pt.y-low.y;
          float bevel=vegasLine(abs(h-.235)-.207,.016,aa*.56);
          float bulb=vegasLine(abs(h-.235)-.158,.018,aa*.47);
          float socket=u*7.5;
          float chase=.73+.27*cos(floor(socket)*.66-uTime*2.8);
          float lamps=vegasLine(fract(socket)-.5,.127,min(.23,aa*2.));
          c=vec3(.054,.025,.039)+accent*.11;
          if(!endFace&&h<.469){
            float along=side==0?1.-u/3.12:u/3.12;
            vec2 uv=vec2(along,.625+float(side)*.25-(h-.235)*.44);
            c=texture2D(uSigns,uv).rgb;
          }else if(h>.469){
            float edge=min(abs(pt.x)-inner+2.15,1.56-abs(pt.z-entrance));
            c=vec3(.073,.049,.079)+accent*.24*exp(-edge*8.);
            c*=1.-.23*vegasLine(fract(u*3.)-.5,.035,aa);
          }else{
            float emblem=vegasLine(abs(u-1.075)*.5+abs(h-.235)-.114,.016,aa*.52);
            float ribbon=vegasLine(abs(h-.235)-.047,.011,aa*.48)*smoothstep(.27,.39,abs(u-1.075));
            c+=accent*(emblem+.68*ribbon);
          }
          c+=accent*.83*bevel+vec3(1.,.72,.34)*bulb*(.16+1.23*chase*lamps);
        }
        // Recess the bronze posts from the fascia and keep the kerbside
        // pedestrian path clear even at the narrowest hotel frontage.
        float supportX=dir*max(inner-1.82,6.12);
        for(int post=0;post<2;post++){
          vec3 axis=vec3(supportX,1.14,entrance+(post==0?-1.32:1.32));
          vec3 halfSize=vec3(.092,.97,.092);
          float hitPost=buildingHit(eye,ray,axis-halfSize,axis+halfSize);
          if(hitPost>=depth)continue;
          vec3 local=eye+ray*hitPost-axis;
          float aa=max(.012,hitPost/uSize.y);
          float rib=min(abs(local.x),abs(local.z));
          float band=vegasLine(abs(local.y)-.835,.043,aa);
          c=vec3(.107,.068,.052)+vec3(.72,.396,.155)*(.48*band+.39*vegasLine(rib-.054,.009,aa));
          c+=vec3(.73,.42,.19)*exp(-abs(local.y-.96)*3.4);
          depth=hitPost;
          wall.hi.y=0.;
        }
      }
      // Only selected towers have stepped penthouses. Leave the rest flat.
      if(seed>.58 && block>0){
        float roof=7.+seed*11.;
        float center=dir*(inner+4.9);
        vegasHotel(eye,ray,vec3(center-1.65,roof,z+3.0),
          vec3(center+1.65,roof+1.2,z+8.6),neon*.63,style,depth,wall);
        vegasHotel(eye,ray,vec3(center-.84,roof+1.2,z+4.25),
          vec3(center+.84,roof+2.35,z+7.55),neon*.45,style,depth,wall);
      }
    }
  }
  // The avenue continues past the viewer, with a second row of hotels.
  if(reachX*depth>6.5-dirX*eye.x){
    for(int j=0;j<6;j++){
      float z=3.+float(j)*15.;
      float seed=hash(vec2(dirX,13.+float(j)));
      float x=7.1+seed*1.3;
      vec3 trim=mix(vec3(1.,.41,.09),vec3(.31,.23,1.),seed);
      vec2 ends=dirX*vec2(x,x+8.);
      vegasHotel(eye,ray,vec3(min(ends.x,ends.y),0.,z),
        vec3(max(ends.x,ends.y),4.1,z+14.95),trim,step(.45,seed),depth,wall);
      ends+=dirX*1.8;
      vegasHotel(eye,ray,vec3(min(ends.x,ends.y),4.,z+1.),
        vec3(max(ends.x,ends.y),9.+seed*19.,z+13.),trim,step(.55,seed),depth,wall);
    }
  }
  if(wall.hi.y>0.)c=vegasFacade(eye+ray*depth,ray,depth,wall);
  // Visitors waiting at the two closest drop-offs stand inside the canopy.
  // The moving lane stays between the kerb and the line of lamp posts.
  if(ray.y<-.035){
    float side=ray.x<0.?-1.:1.;
    float path=(side*5.67-eye.x)/ray.x;
    // Bound the whole pavement strip before evaluating any walking pose.
    float pathY=eye.y+path*ray.y;
    // Allow for the forward shoe at grazing angles.
    if(path>0.&&path<42.&&pathY>-.41&&pathY<2.72&&
       (depth+.53)*abs(ray.x)>5.06-side*eye.x){
      vec2 walk=vegasWalker(eye.z+ray.z*path,side,t);
      if(pathY<1.98&&walk.x> -26.&&walk.x<48.)
        vegasGuest(eye,ray,vec2(side*5.67,walk.x),walk.y,t,true,vec4(0.),depth,c);
      // Both waiting guests are on block zero, between z=-4.82 and -.60.
      // Reject rays which cannot reach the frontage at that depth.
      float slope=abs(ray.x)/(-ray.z);
      if(slope*17.>5.61-side*eye.x&&slope*12.<9.-side*eye.x){
        float inner=6.8+hash(vec2(side,4.))*2.2;
        float kind=hash(vec2(min(side*inner,side*(inner+6.8)),-9.)+vec2(5.1,9.3));
        float entrance=-9.+12.*mix(.33,.63,kind);
        for(int i=0;i<2;i++){
          float j=float(i);
          vec4 visit=side<0.?uHotel[i]:uHotel[i+2];
          if(abs(visit.x)<1.34)continue;
          vec2 foot=vegasDropOff(inner,entrance,j,visit)*vec2(side,1.);
          vegasGuest(eye,ray,foot,visit.y,t,false,visit,depth,c);
        }
      }
    }
  }
  // Face the lamps down the avenue. The flared base, bronze crossarm,
  // tapered milk glass and pointed caps share one depth at each post.
  if(ray.z<-.001&&abs(ray.x)*depth>stripLamp.x-abs(eye.x)-1.14){
    float side=sign(ray.x);
    float reach=stripLamp.x-side*eye.x;
    float across=abs(ray.x)/(-ray.z);
    for(int i=0;i<4;i++){
      float ahead=eye.z-stripLamp.z+18.*float(i);
      float d=ahead/(-ray.z);
      float x=ahead*across-reach;
      if(d>=depth||x>1.14)break;
      if(x< -1.14)continue;
      float y=eye.y+ray.y*d;
      if(y<.155||y>4.93)continue;
      float aa=max(.011,d/uSize.y*1.09);
      float ax=abs(x);
      float base=1.-smoothstep(.36,.66,y);
      float width=.047+.073*base+.018*(1.-smoothstep(.5,3.5,y));
      float post=vegasLine(x,width,aa)*smoothstep(.154,.19,y)*(1.-smoothstep(3.71,3.82,y));
      float collar=max(vegasLine(y-.28,.054,aa),vegasLine(y-3.26,.057,aa))*vegasLine(x,width+.039,aa);
      float arm=vegasLine(y-3.43,.031,aa)*vegasLine(x,.397,aa);
      arm=max(arm,vegasLine(y-3.09-ax*.90,.022,aa)*vegasLine(x,.354,aa));
      float h=y-stripLamp.y;
      float offset=ax-.348;
      float box=vegasLine(offset,.132+.098*clamp(h,-.225,.225),aa);
      float frame=box*vegasLine(h,.231,aa);
      float cap=vegasLine(h-.245,.036,aa)*vegasLine(offset,.193,aa);
      cap=max(cap,vegasLine(abs(offset)*.77+h-.411,.074,aa)*vegasLine(h-.352,.08,aa));
      float socket=vegasLine(offset,.072,aa)*vegasLine(h+.286,.071,aa);
      float bronze=max(max(arm,collar),max(post,max(frame,max(cap,socket))));
      vec3 metal=vec3(.058,.039,.046)+lampTint*(.11+.19*base)*vegasLine(x+.024,.012,aa);
      float bevel=vegasLine(h-.224,.013,aa)+vegasLine(h+.218,.012,aa);
      metal+=lampTint*(.32*collar+.15*arm+.11*cap+.22*socket+.32*bevel*box);
      c=mix(c,metal,bronze);
      float pane=vegasLine(offset,.106+.09*clamp(h,-.2,.2),aa*.72)*vegasLine(h,.199,aa*.73);
      float halo=exp(-length(vec2(offset,h*.88))*4.6);
      float glow=1.-smoothstep(.012,.19,length(vec2(offset,h*.82)));
      float bar=vegasLine(abs(offset)-.066,.011,aa*.7);
      c+=mix(vec3(.86,.47,.14),vec3(1.,.91,.71),glow)*pane*(1.-bar*.56)+lampTint*.38*halo;
      if(bronze>.5)depth=d;
    }
  }
  // Stagger the two rows so the near crowns frame rather than hide the signs.
  // A frontal plane keeps leaf spread independent of the pavement's foreshortening.
  float palmSide=sign(ray.x);
  // Reject rays outside the entire row before looking at individual trees.
  float nearEdge=4.25-palmSide*eye.x;
  float farEdge=8.65-palmSide*eye.x;
  if(ray.z<-.001&&ray.y>-.34&&abs(ray.x)>.043&&nearEdge<depth*abs(ray.x)&&
     ray.y*nearEdge<5.3*abs(ray.x)&&ray.y*nearEdge> -3.36*abs(ray.x)){
    float dir=palmSide;
    for(int i=0;i<4;i++){
      if(i==1&&dir>0.)continue; // Keep a clear view across the sphere plaza.
      float z=(dir<0.?palmRow.x:palmRow.y)-float(i)*18.;
      float d=(z-eye.z)/ray.z;
      if(d>=depth||d*abs(ray.x)>farEdge)break;
      if(d*abs(ray.x)<nearEdge)continue;
      vec2 p=eye.xy+ray.xy*d-vec2(dir*6.45,0.);
      if(abs(p.x)>2.2||p.y<.14||p.y>8.8)continue;
      float seed=hash(vec2(float(i)+6.,dir));
      float h=5.32+1.14*seed;
      float level=clamp(p.y/h,0.,1.);
      float aa=max(.012,d/uSize.y*max(1.,.85*uSize.y/uSize.x));
      float axis=p.x-.15*dir*level*level;
      float width=mix(.15,.078,level)+.06*smoothstep(.85,1.,level);
      if(abs(axis)<width+aa&&p.y<h+.06){
        // Staggered leaf scars wrap around a tapering trunk.
        float side=clamp(axis/width,-1.,1.);
        float band=p.y*6.7+.31*side*side+seed;
        float cell=fract(side*1.4+.5*floor(band))-.5;
        float scar=fract(band+.76*abs(cell));
        float relief=smoothstep(.05,.28,scar)-smoothstep(.68,.97,scar);
        float bark=.62+.46*relief+.32*noise(vec2(axis*33.,p.y*19.));
        float trunk=vegasLine(axis,width,aa)*smoothstep(.14,.19,p.y);
        vec3 wood=mix(vec3(.065,.031,.030),vec3(.46,.25,.102),.5-.5*dir*axis/width);
        wood+=vec3(.44,.23,.067)*exp(-level*6.);
        vec3 rim=dir<0.?vec3(.64,.075,.17):vec3(.035,.35,.59);
        wood+=rim*smoothstep(.32,1.,dir*side)*(.25+.64*level);
        wood*=1.-.56*smoothstep(.82,.99,level);
        wood*=.24+.76*smoothstep(.17,.53,p.y);
        c=mix(c,wood*bark,trunk);
        if(trunk>.5)depth=d;
      }
      vec2 q=(p-vec2(.15*dir,h))/(1.70+.26*seed);
      if(max(abs(q.x),abs(q.y))<1.07){
        q.x*=dir;
        q=palmWind(q,t,seed);
        vec4 fan=texture2D(uPalm,.5+q*vec2(.5,-.5));
        float uplight=smoothstep(-.22,.75,-q.y);
        vec3 leaves=fan.rgb*mix(vec3(.57,.68,.68),vec3(1.68,1.31,.66),uplight);
        leaves+=vec3(.34,.15,.045)*exp(-dot(q,q)*9.);
        vec3 spill=dir<0.?vec3(.84,.14,.29):vec3(.09,.56,.92);
        leaves+=spill*fan.g*smoothstep(.04,.83,q.x)*.83;
        c=mix(c,leaves,fan.a);
        if(fan.a>.5)depth=d;
      }
    }
  }
  // Road-facing blades, anchored behind the curb. The atlas contains the
  // tube cores; only the chase bulbs and light in the air vary with time.
  for(int side=0;side<2;side++){
    bool left=side==0;
    vec3 center=left?luckySign:oasisSign;
    vec2 extent=left?vec2(1.55,2.70):vec2(1.04,2.62);
    float d=(center.z-eye.z)/ray.z;
    if(d<=0.||d>=depth)continue;
    vec3 p=eye+ray*d;
    vec2 q=(p.xy-center.xy)/extent;
    float aa=max(.014,d/uSize.y);
    if(abs(q.x)<1.9 && abs(q.y)<1.8){
      vec2 h=max(abs(q)-vec2(left?.70:.51,.62),0.);
      vec3 tint=left?vec3(1.,.15,.04):vec3(.06,.56,1.);
      c+=tint*.19*exp(-dot(h,h)*6.);
    }
    float support=vegasLine(abs(p.x-center.x)-.23,.057,aa)*step(.16,p.y)*step(p.y,center.y);
    c=mix(c,vec3(.092,.066,.085)+vec3(.12,.06,.03)*max(0.,1.+q.y),support);
    if(support>.5)depth=d;
    if(max(abs(q.x),abs(q.y))<1.){
      vec2 st=vec2((q.x+1.)*.25+float(side)*.5,.5-.5*q.y);
      vec4 signFace=texture2D(uSigns,st*vec2(1.,.5));
      float row=left?abs(q.x)-.9:abs(q.x)-.77;
      float pitch=q.y*15.;
      float chase=vegasLine(row,.023,aa)*vegasLine(fract(pitch)-.5,.09,.22)
        *step(abs(q.y),.39+.14*float(side))*(.53+.47*cos(floor(pitch)-t*4.));
      c=mix(c,signFace.rgb,signFace.a)+vec3(1.,.76,.36)*chase;
      if(signFace.a>.5)depth=d;
    }
  }
  // Stylized landmark arrangement, not a geographically exact street map.
  vec3 apex=vec3(-19.4,21.6,-38.);
  const float slope=.62; // Inner edge x=-6.008 stays outside the carriageway.
  vec3 ro=eye-apex;
  float enter=0.,leave=depth;
  vec3 face=vec3(0.);
  for(int side=0;side<4;side++){
    float signSide=mod(float(side),2.)<.5?-1.:1.;
    vec3 n=side<2?vec3(signSide,slope,0.):vec3(0.,slope,signSide);
    float origin=dot(ro,n),velocity=dot(ray,n);
    if(abs(velocity)<.0001){if(origin>0.)leave=-1.;}
    else if(velocity<0.){
      float hit=-origin/velocity;
      if(hit>enter){enter=hit;face=n;}
    }else leave=min(leave,-origin/velocity);
  }
  if(enter>0.&&enter<leave){
    vec3 q=eye+ray*enter-apex;
    if(q.y>=-apex.y){
      depth=enter;
      float aa=max(.02,depth/uSize.y*1.5);
      float light=.35+.65*max(0.,dot(normalize(face),normalize(vec3(-.7,.5,.45))));
      float across=face.x==0.?q.x:q.z;
      float seam=vegasLine(abs(across)+q.y*slope,.019,aa);
      float row=vegasLine(fract(q.y*1.5)-.5,.026,aa*.5);
      float panel=hash(floor(vec2(across*.93,q.y*1.5)));
      vec3 tint=face.x==0.?vec3(.075,.106,.174):vec3(.29,.126,.075);
      c=tint*(light+.32*panel)+vec3(.056,.082,.121)*row*.53;
      c+=vec3(.74,.45,.23)*seam*.76+vec3(.62,.34,.16)*row*smoothstep(.82,.98,panel);
    }
  }
  // Beam and beacon share the actual apex of the solid landmark.
  float monument=(apex.z-eye.z)/ray.z;
  if(monument>0.&&monument<depth){
    vec3 q=eye+ray*monument-apex;
    // The narrow core remains visible through a wider cone of suspended dust.
    float height=max(0.,q.y);
    float width=.069+.013*height;
    float cone=abs(q.x)/width;
    float haze=exp(-cone*.24)*(.75+.25*noise(vec2(height*.39,t*.066)));
    float beam=exp(-cone*cone)+.28*haze;
    c+=vec3(.54,.69,.98)*beam*exp(-height*.068)*smoothstep(-.06,.12,q.y);
    c+=vec3(1.,.91,.72)*exp(-length(q)*3.2);
  }
  vec3 sphereCenter=vec3(11.6,5.6,-37.);
  vec3 toSphere=sphereCenter-eye;
  float along=dot(toSphere,ray);
  float radius=5.4;
  float disc=radius*radius-dot(toSphere-ray*along,toSphere-ray*along);
  // An illuminated circular concourse under the display shell. The roof
  // overhang and the recessed glass have separate intersections.
  if(along>0.&&disc> -20.&&ray.y<0.){
    vec2 offset=eye.xz-sphereCenter.xz;
    float planar=dot(ray.xz,ray.xz);
    float axis=-dot(offset,ray.xz)/planar;
    vec2 closest=offset+axis*ray.xz;
    float gap=dot(closest,closest);
    for(int k=0;k<2;k++){
      float r=k==0?4.72:5.08;
      if(gap>=r*r)continue;
      float entry=axis-sqrt((r*r-gap)/planar);
      float ceiling=k==0?1.61:1.86;
      entry=max(entry,(ceiling-eye.y)/ray.y);
      if(entry>=depth)continue;
      vec3 local=eye+ray*entry-vec3(sphereCenter.x,0.,sphereCenter.z);
      if(local.y<(k==0?.08:1.61)||dot(local.xz,local.xz)>r*r)continue;
      depth=entry;
      float angle=atan(local.x,local.z);
      float bay=fract(angle*7.64);
      float aa=clamp(entry/uSize.y,.02,.19);
      if(k==0){
        float frame=vegasLine(bay-.5,.05,aa);
        float glow=exp(-abs(local.y-1.27)*2.7);
        c=mix(vec3(.032,.09,.18),vec3(.92,.59,.28),glow*(.67+.29*cos(angle*48.)));
        c*=1.-.8*frame;
        c+=vec3(.12,.26,.43)*vegasLine(local.y-.32,.04,aa);
      }else{
        c=vec3(.036,.064,.125)+vec3(.19,.59,.94)*vegasLine(local.y-1.69,.03,aa);
        c+=vec3(.18,.32,.52)*vegasLine(bay-.5,.065,aa);
      }
    }
  }
  if(disc>0.&&along>0.){
    float entry=along-sqrt(disc);
    if(entry<depth){
      depth=entry;
      vec3 n=(eye+ray*entry-sphereCenter)/radius;
      // Map the rotating display to the shell, not the screen. Tip the globe
      // northward so the Mediterranean passes across the exposed face.
      vec3 q=n;
      q.yz=mat2(.94,-.3412,.3412,.94)*q.yz;
      float spin=.12*t;
      q.xz=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*q.xz;
      vec2 coord=q.xy*4.3+q.z*vec2(1.6,2.9);
      vec3 led;
      if(uEarthReady){
        vec3 earth=texture2D(uEarth,globeUV(vec3(-q.x,q.yz),.13)).rgb;
        led=earth*vec3(1.14,1.24,1.44)+vec3(.016,.064,.13);
      }else{
        float mass=fbm(coord+vec2(5.,2.));
        vec3 ocean=mix(vec3(.032,.13,.35),vec3(.11,.43,.70),smoothstep(.32,.53,mass));
        vec3 terrain=mix(vec3(.18,.34,.24),vec3(.61,.44,.23),smoothstep(.54,.70,mass));
        led=mix(ocean,terrain,smoothstep(.48,.57,mass));
      }
      float cloud=smoothstep(.56,.77,fbm(coord*2.8+vec2(-.028*t,3.)));
      led=mix(led,vec3(.80,.88,1.),cloud*.67);
      float rim=pow(1.-clamp(dot(n,-ray),0.,1.),2.);
      float top=.65+.35*smoothstep(-.68,.70,n.y);
      // Keep the lower service ring and shell joints fixed in world space.
      float joint=vegasLine(fract(n.y*11.)-.5,.014,.09);
      float skirt=smoothstep(-.708,-.596,n.y);
      c=led*top*(1.-.052*joint)+rim*vec3(.10,.36,.72);
      c=mix(vec3(.034,.052,.125),c,skirt);
      c+=vec3(.14,.43,.85)*vegasLine(n.y+.636,.009,.013);
    }
  }
  // Wheel and slender observation tower, separated in the skyline.
  float d=(-57.-eye.z)/ray.z;
  if(d>0.&&d<depth){
    vec3 p=eye+ray*d;
    float aa=max(.018,d/uSize.y*1.45);
    vec2 q=p.xy-vec2(10.2,14.4);
    float rad=length(q);
    if(rad<5.88||abs(q.x)<3.84){
      // Fixed A-frame and axle. Only the rim, cables and pod centres turn.
      float brace=abs(q.x)+q.y*.24;
      float leg=vegasLine(brace,.106,aa)*smoothstep(.04,.3,-q.y)*smoothstep(.0,.24,p.y);
      c=mix(c,vec3(.23,.33,.51)+vec3(.23,.32,.42)*vegasLine(brace+.07,.018,aa),leg);
      if(rad<5.88){
        const float pitch=6.2831853/28.;
        float spin=.031*t;
        float angle=atan(q.y,q.x+.00001)+spin;
        float index=floor(angle/pitch+.5);
        float station=index*pitch-spin;
        vec2 normal=vec2(cos(station),sin(station));
        vec2 pod=q-5.26*normal;
        float rim=vegasLine(rad-5.,.057,aa);
        float inner=vegasLine(rad-4.77,.025,aa*.7);
        float cable=vegasLine(sin(angle*14.)*rad,.041,aa*1.6)*(1.-smoothstep(4.7,4.85,rad));
        float pin=vegasLine(length(q-4.96*normal),.12,aa);
        float hub=vegasLine(rad,.305,aa);
        vec3 steel=vec3(.29,.58,1.);
        c+=steel*(.82*rim+.35*inner+.17*cable+.38*pin);
        c=mix(c,vec3(.11,.19,.34)+steel*vegasLine(rad-.217,.033,aa),hub);
        // Glazing and floor are level in every cabin, even at the sides.
        float shell=1.-smoothstep(1.,1.+aa*3.,length(pod/vec2(.275,.199)));
        float window=vegasLine(pod.y-.025,.061,aa*.55);
        float divider=vegasLine(pod.x,.014,aa*.42);
        float band=vegasLine(pod.y+.117,.023,aa*.55);
        vec3 cabin=mix(vec3(.11,.14,.28),vec3(.86,.62,.49),window*(1.-.73*divider));
        cabin+=mix(steel,vec3(.97,.23,.58),.5+.5*cos(index*pitch*4.+t*.63))*band;
        c=mix(c,cabin,shell);
      }
    }
    vec2 tower=p.xy-vec2(-7.7,0.);
    // The observation tower has a tapered shaft, stacked viewing decks and an antenna.
    float shaftWidth=mix(.74,.38,smoothstep(2.,17.,tower.y));
    float shaft=vegasLine(tower.x,shaftWidth,aa)*step(0.,tower.y)*step(tower.y,18.);
    float side=tower.x/shaftWidth;
    float uplight=.47+.42*smoothstep(10.,17.,tower.y);
    vec3 concrete=mix(vec3(.13,.10,.15),vec3(.84,.60,.37),smoothstep(-.2,.9,side));
    concrete+=vec3(.37,.39,.54)*vegasLine(side+.64,.16,aa/shaftWidth);
    // Outboard piers converge into the core below the lookout.
    float rise=smoothstep(1.,15.6,tower.y);
    float pierX=mix(2.15,.31,rise);
    float pier=vegasLine(abs(tower.x)-pierX,.19,aa)*step(0.,tower.y)*step(tower.y,17.7);
    vec3 stone=mix(vec3(.37,.39,.56),vec3(.95,.72,.44),step(0.,tower.x));
    c=mix(c,stone*(.42+.54*rise),pier);
    concrete*=1.-.52*vegasLine(side-.14,.12,aa/shaftWidth);
    c=mix(c,concrete*uplight,shaft);
    // A splayed concrete collar carries the gold restaurant and glazed lookout.
    vec2 qDeck=vec2(abs(tower.x),tower.y-18.4);
    float span=1.76-max(0.,-qDeck.y-.17)*.96-max(0.,qDeck.y-.35)*1.4;
    float deck=vegasLine(qDeck.x,max(.01,span),aa)*vegasLine(qDeck.y+.18,1.23,aa);
    float glass=vegasLine(qDeck.y-.10,.20,aa*.55);
    float ribs=vegasLine(fract(tower.x*2.7)-.5,.065,aa*1.1);
    float cornice=vegasLine(qDeck.y+.21,.046,aa)+vegasLine(qDeck.y-.42,.044,aa);
    vec3 shellColor=mix(vec3(.17,.105,.16),vec3(.91,.54,.23),smoothstep(-1.,-.18,qDeck.y));
    shellColor=mix(shellColor,vec3(.23,.54,.91)*(1.-.76*ribs),glass);
    c=mix(c,shellColor+vec3(.99,.66,.31)*cornice,deck);
    c+=vec3(.17,.066,.018)*exp(-dot(qDeck,qDeck)*.39);
    float crown=vegasLine(qDeck.x,.47,aa)*vegasLine(qDeck.y-1.18,.20,aa);
    c=mix(c,vec3(.41,.37,.47),crown);
    float mast=vegasLine(tower.x,.17,aa)*vegasLine(qDeck.y-2.06,.71,aa);
    c=mix(c,vec3(.51,.38,.32),mast);
    float aerial=vegasLine(tower.x,.049,aa*.72)*step(19.3,tower.y)*step(tower.y,23.6);
    float tip=length(tower-vec2(0.,23.6));
    c+=vec3(.87,.65,.48)*aerial*.83+vec3(1.,.09,.03)*exp(-tip*3.1);
  }
  // Only asphalt receives the moving lamps; the shared road point stays fixed
  // even when a nearer vehicle later occludes it.
  float asphalt=-eye.y/min(-.0001,ray.y);
  vec3 roadPoint=eye+ray*asphalt;
  bool roadVisible=ray.y<-.001&&abs(roadPoint.x)<5.4&&abs(asphalt-depth)<.001;
  vec3 lampSpill=vec3(0.);
  // Project the tallest cab lights (1.25) down to y=0. Even at the
  // extreme camera offset their footprint stays inside x=+/-8.1.
  if(ray.y<-.015&&abs(roadPoint.x)<8.1){
    VegasCarHit hit=VegasCarHit(vec3(0.),-1.,0.,0.,false,false,false,0.);
    // Follow the same 136-unit periodic flow in both directions. The camera
    // is at z=12, leaving 12 units for overlapping bodies and lamp footprints.
    bool rear=ray.z>0.;
    vec3 clearRoad=c;
    // Inner and curb lanes share one projection for geometry, lamps and contact.
    for(int lane=0;lane<4;lane++){
      bool front=lane==0||lane==2;
      float s=front?-1.:1.;
      float x=s*(lane<2?1.31:3.71);
      float across=abs(roadPoint.x-x);
      if(across>max(2.50,.73+.56*(abs(x-eye.x)+.72)))continue;
      vec2 range=vegasSlab(eye,ray,vec3(x-.72,0.,-119.5),vec3(x+.72,1.25,137.5));
      vec2 ends=eye.z+ray.z*range;
      float lo=min(ends.x,ends.y)-1.46,hi=max(ends.x,ends.y)+1.46;
      bool canHit=range.x<=range.y&&range.x<depth&&range.y>0.;
      bool lit=roadVisible&&across<2.50;
      if(!canHit&&!lit)continue;
      for(int car=0;car<6;car++){
        float z=uCars[car][lane];
        if(rear&&z<0.)z+=136.;
        float visibility=1.-smoothstep(94.,111.,abs(z-eye.z));
        if(visibility<=0.)continue;
        float brake=uBrakes[car][lane];
        float offset=z-roadPoint.z;
        bool taxi=(lane==2&&car==0)||(lane==3&&car==1);
        float model=taxi?1.:mod(float(car+lane)-floor(float(lane)*.5),3.);
        if(lit&&abs(offset)<9.8){
          vec2 under=max(vec2(across-.54,abs(offset)-1.17),0.);
          if(abs(asphalt-depth)<.001)c*=1.-.82*exp(-dot(under,under)*9.);
          float ahead=offset*s-1.46;
          float beam=1.-smoothstep(.24,1.32+clamp(ahead,0.,8.)*.14,across);
          float pool=beam*smoothstep(0.,.7,ahead)*(1.-smoothstep(3.,8.3,ahead));
          float behind=-ahead-2.92;
          float tail=smoothstep(0.,.32,behind)*(1.-smoothstep(.6,2.8,behind))
            *(1.-smoothstep(.22,.92,across));
          lampSpill+=visibility*(vec3(.161,.143,.106)*pool
            +vec3(.14,.016,.025)*tail*(.66+1.33*brake));
          // Extend the viewing ray below the street to the two virtual lenses.
          // Rough aggregate breaks up the image; the diffuse beam stays on axis.
          bool headlights=rear?!front:front;
          float h=headlights?.46:.491;
          if(model>1.5)h=headlights?.54:.559;
          vec2 mirror=roadPoint.xz+(roadPoint.xz-eye.xz)*(h/eye.y);
          float lateral=abs(mirror.x-x+.21*(aggregate-.35))-.46;
          float longitudinal=(mirror.y-z)*(rear?-1.:1.)-1.46;
          float spread=.13+.008*min(asphalt,23.);
          vec2 delta=vec2(lateral/spread,longitudinal/(.61+.074*asphalt));
          float glint=exp(-dot(delta,delta))*smoothstep(1.39,1.87,rear?offset:-offset)
            *(1.-smoothstep(7.,9.8,rear?offset:-offset));
          lampSpill+=visibility*glint*(headlights?vec3(.68,.59,.43):vec3(.52,.026,.042)*(.68+1.45*brake));
        }
        if(!canHit||z<lo||z>hi)continue;
        float seed=hash(vec2(float(car+lane*6)+4.,s));
        vegasVehicle(eye-vec3(x,0.,z),ray,front,seed,model,taxi,brake,depth,c,hit);
      }
    }
    if(hit.model>=0.)c=vegasFinish(hit,depth,eye.x+ray.x*depth);
    c=mix(c,clearRoad,smoothstep(94.,111.,abs(ray.z)*depth));
  }
  if(roadVisible&&abs(asphalt-depth)<.001){
    float wet=.34+.66*noise(roadPoint.xz*vec2(4.,.45));
    float tracks=abs(mod(abs(roadPoint.x)-.11,2.4)-1.2);
    float polish=1.-smoothstep(.035,.27,abs(tracks-.49));
    c*=1.-.093*polish*(1.-smoothstep(9.,32.,asphalt));
    c+=lampSpill*wet*(.88+.32*polish);
    c*=clamp(1.+(aggregate-.35)*2.55,.47,1.75);
  }
  // A shallow urban light dome softens the distant horizon without bleaching the foreground.
  float lowAir=exp(-abs(ray.y-.035)*9.);
  float horizon=exp(-abs(ray.x+.035)*3.);
  float air=lowAir*horizon*(1.-exp(-max(0.,depth-10.)*.016));
  c=mix(c,vec3(.18,.089,.155),air*.31);
  return pow(clamp(c,0.,1.),vec3(.86));
}

void main(){
  vec2 cell=gl_FragCoord.xy;
  vec2 screen=cell+(uTraceStep-1.)*(min(cell,uTraceEdges.xy)+max(cell-uTraceEdges.zw,0.));
  if(mode(8.)){
    vec2 vegasUV=(screen+uLens.xy-uSize*.5)/uSize.y;
    // In portrait the poster caption sits near mid-screen. Shift the lens
    // instead of pitching the camera so the hotel verticals stay upright.
    if(uSize.x<uSize.y){
      float headroom=mix(157.,120.,smoothstep(320.,380.,uSize.x/uLens.z));
      vegasUV.y-=clamp(.34-headroom*uLens.z/uSize.y,0.,.24);
    }else vegasUV.x-=.17*smoothstep(1.,1.45,uSize.x/uSize.y);
    vegasUV*=max(1.,.85*uSize.y/uSize.x);

    gl_FragColor=vec4(vegasStrip(vegasUV),1.);
    return;
  }

  if(mode(7.)){prepareEarthWork();prepareWorkMachine();prepareWorkTruck();}
  // Keep a useful horizontal field of view on narrow portrait screens.
  vec2 uv=(screen+uLens.xy-uSize*.5)/uSize.y;
  float aspect=uSize.x/uSize.y;

  if(mode(1.)){
    // Isotropic portrait framing keeps the Earth and Moon round.
    uv*=max(1.,1.05/aspect);
    uv.y-=.38*(1.-smoothstep(.55,1.15,aspect));
  }else{
    // Open the lens equally on both axes instead of stretching trees and buildings.
    uv*=max(1.,.83/aspect);
    // Give visible ground and silhouettes room inside the portrait viewfinder.
    uv.y+=(mode(3.)?.16:mode(5.)?.035:mode(0.)?-.31:mode(2.)?-.39:mode(4.)?-.36:-.15)*(1.-smoothstep(.55,1.05,aspect));
  }
  // On landscape displays the copy is on the left of the viewfinder.
  // Centre the planet, vent and loader inside the unobstructed part.
  float wideFrame=smoothstep(1.,1.56,aspect);
  if(mode(1.)){
    uv+=vec2(-.21*min(aspect,1.75),-.136)*wideFrame;
    uv*=1.+.37*wideFrame;
  }
  if(mode(2.)||mode(7.))uv.x-=.30*wideFrame;
  if(mode(7.)){uv*=mix(1.21,1.,wideFrame);uv.y-=.189*(1.-wideFrame);}
  float t=uTime;
  vec3 origin=vec3(sin(t*.19)*.60,5.,12.+sin(t*.14)*1.25);
  if(mode(0.)){
    origin.y=4.8;
    // Place the shoal inside the desktop viewfinder rather than under the headline.
    uv.x-=.23*smoothstep(.83,1.55,aspect);
    uv.y+=.13*smoothstep(1.63,1.89,aspect);
  }
  if(mode(1.))origin=vec3(sin(t*.19)*3.,1.4+sin(t*.24),4.);
  if(mode(2.))origin.y=7.;
  if(mode(3.))origin=vec3(2.2,3.1,12.+sin(t*.19)*1.35);
  if(mode(4.))origin.y=3.6;
  if(mode(5.))origin=vec3(3.25+sin(t*.16)*.36,2.45,8.);
  if(mode(6.))origin.y=5.4;
  if(mode(7.))origin=vec3(5.6+sin(t*.19)*.52,5.4,6.2);
  vec3 target=vec3(0.,mode(6.)?5.:3.,-19.);
  if(mode(3.)){
    // Keep the crown in the upper part of the viewfinder and away from the title.
    float wide=smoothstep(.78,1.55,aspect);
    target=vec3(-.8,9.6,-39.);
    // Reframe the off-axis tower without steering the street or its audio.
    uv.x-=mix(.11,.45,wide);
    // Include the intersection without clipping the spire on tall phones.
    uv*=mix(1.87,1.,wide);
    uv.y-=mix(.78,-.115,wide);
  }
  if(mode(2.))target=vec3(1.4,8.7,-41.);
  if(mode(4.))target=vec3(1.4,1.7,-19.);
  if(mode(5.)){
    target=vec3(3.8,3.28,-27.);
    uv.x-=.29*wideFrame;
    uv.y-=.083+.114*(1.-wideFrame);
  }
  if(mode(6.)){
    target=vec3(0.,6.45,-30.);
    uv*=mix(1.32,1.,wideFrame);
    uv.y-=mix(.201,.024,wideFrame);
  }
  if(mode(7.))target=vec3(3.90,1.68,-15.);
  // Dolly without constantly steering at the landmark. Far clouds retain
  // their direction while nearby facades still move with perspective.
  vec3 eye=mode(3.)?vec3(2.2,3.1,12.):origin;
  vec3 forward=normalize(target-eye);
  origin+=cameraArc(forward);
  forward=turnCamera(forward);
  vec3 right=normalize(cross(forward,vec3(0,1,0)));
  // Inverse stereographic lens for the sky globe. A circle on the
  // celestial sphere stays a circle even at the sides of a wide viewport.
  float axial=mode(1.)?1.-.25*dot(uv,uv):1.;
  vec3 ray=normalize(axial*forward+uv.x*right+uv.y*cross(right,forward));
  vec3 sky=atmosphere(ray);
  // A narrow sun-facing haze makes the horizon luminous without bleaching the foreground.
  if(!mode(0.)&&!mode(1.)){
    float scatter=exp(-abs(ray.y-.075)*9.)*pow(max(0.,dot(ray,normalize(vec3(-.60,.08,-.8)))),8.);
    sky+=scatter*(mode(2.)?vec3(.24,.085,.03):vec3(.22,.16,.095));
  }
  if(mode(3.)&&ray.y<.16){
    // Continuous skyline; lot 0 abuts lot 239 behind the camera.
    float unit=atan(ray.x,-ray.z)*(240./6.28318530718);
    float lot=mod(floor(unit),240.);
    float y=origin.y+ray.y*66.;
    float top=1.8+6.8*hash(vec2(lot,21.));
    float x=abs(fract(unit)-.5);
    float silhouette=(1.-smoothstep(top-.16,top+.17,y))*
      (1.-smoothstep(.39,.50,x))*smoothstep(-1.,.12,y);
    float windows=step(.72,hash(vec2(lot,floor(y*1.4))))*
      smoothstep(.15,.36,fract(y*1.4))*(1.-smoothstep(.50,.74,fract(y*1.4)));
    sky=mix(sky,vec3(.29,.255,.30)+vec3(.24,.13,.04)*windows,silhouette*.59);
  }
  if(mode(7.)){
    // Low coastal windbreak, not a city skyline. Its connected base also
    // meets the back of the terrain without a sky seam at grazing angles.
    vec3 far=origin+ray*73.;
    float crown=.88+2.25*noise(far.xz*.21)+.72*noise(far.xz*.68);
    float windbreak=1.-smoothstep(crown-.18,crown+.22,far.y);
    vec3 sun=normalize(vec3(.19,.059,-1.));
    float radius=length(ray-sun);
    sky+=vec3(1.,.56,.16)*(.76*exp(-radius*6.)+1.65*(1.-smoothstep(.026,.032,radius)));
    sky=mix(sky,vec3(.42,.46,.37),windbreak*.82);
    // Stagger a darker belt of individual crowns in front of the hazy ridge.
    if(far.y<6.&&far.y>-.45){
      float grove=noise(far.xz*.094);
      float leaf=noise(far.xz*1.45+far.y*vec2(.23,-.52));
      float bark=noise(far.xz*3.18+far.y*vec2(-1.,.83));
      float h=.45+grove*3.45+leaf*.77+bark*.42;
      sky=mix(sky,mix(vec3(.10,.19,.14),vec3(.46,.47,.22),.56*leaf+.44*bark),
              smoothstep(-.45,.99,far.y)*smoothstep(.30,.64,grove)*(1.-smoothstep(h-.12,h+.12,far.y))*.86);
    }
  }
  float depth=.3,id=0.,coverage=1.;
  if(mode(1.)){
    // The exact sphere intersection keeps the outer half of the anti-aliased rim.
    for(int j=0;j<2;j++){
      bool lunar=j==1;
      vec3 center=lunar?lunarCenter(t):vec3(0.,0.,-31.);
      vec3 offset=center-origin;
      float along=dot(offset,ray);
      if(along<=0.)continue;
      float radius=lunar?2.7:10.5;
      float rim=length(offset-along*ray)-radius;
      float pixel=max(.01,along/uSize.y*max(1.,1.05/aspect));
      float alpha=1.-smoothstep(-.5*pixel,.5*pixel,rim);
      float entry=along-sqrt(max(0.,-rim*(2.*radius+rim)));
      if(alpha>0.&&(id==0.||entry<depth)){
        depth=entry;
        id=lunar?9.:8.;
        coverage=alpha;
      }
      if(!lunar && rim>=0.){
        float glow=exp(-max(0.,rim)*7.0)*(1.-smoothstep(.06,.73,rim));
        vec3 tangent=normalize(offset-along*ray);
        float daylight=smoothstep(-.4,.72,dot(tangent,vec3(-.77,.42,.36)));
        sky+=glow*vec3(.15,.47,.91)*(.08+.92*daylight);
      }
    }
  }else{
  // Props stop short of the outer slopes on every side of the meadow.
  float alpineFar=54./max(length(ray.xz),.01);
  // Shallow city rays can cross several guarded lots before reaching a
  // distant facade. Keep marching those rays; a premature sky return cuts
  // holes in the skyline. Hits and rays outside the scene still exit early.
  if(mode(5.))forestRayXZ=ray.xz;
  if(mode(4.))ruralRayX=ray.x;
  // Only bound the near geometry. The relief, clouds, birds, eruption
  // and light shafts are resolved independently after the march.
  float ceiling=mode(0.)?10.:mode(2.)?22.:mode(3.)?39.:mode(4.)?11.:
                mode(5.)?17.:5.4;
  for(int i=0;i<168;i++){
    if(ray.y>=0. && origin.y+ray.y*depth>=ceiling)break;
    if(!mode(3.)&&i>=(mode(5.)?168:mode(4.)?132:104))break;
    if(mode(0.)&&i>=70)break;
    if(mode(6.)&&depth>=alpineFar)break;
    vec2 probe=scene(origin+ray*depth);
    bool fishProbe=mode(0.)&&probe.y==6.;
    bool preciseRural=mode(4.)&&(probe.y==15.||probe.y==2.||probe.y==7.||probe.y==12.);
    // Keep the distance shell on thin silhouettes smaller than their bevels.
    float hitWidth=fishProbe?.012+depth*.00026:
      preciseRural?.009+depth*.00016:.035+depth*.00065;
    if(probe.x<hitWidth){
      id=probe.y;
      if(mode(3.)&&id==3.){
        // Resolve the facade edges and spire without tightening the entire city march.
        for(int j=0;j<4;j++)depth+=max(0.,taipeiTower(origin+ray*depth-Taipei101))*.8;
      }
      break;
    }
    depth+=max(fishProbe?.016:preciseRural?.012:.045,probe.x*.83);
    if(depth>103.)break;
  }
    forestRayXZ=vec2(0.);
    ruralRayX=0.;
    if(id==0.&&mode(0.)&&ray.y<-.025){
      // Grazing rays can exhaust the near march while descending between
      // reefs. Trace just the heightfield from its conservative upper bound
      // so the solid seabed does not disappear behind otherwise intact rocks.
      float lo=max(.3,(1.45-origin.y)/ray.y);
      for(int j=0;j<72;j++){
        float hi=lo+1.5;
        if(hi>113.)break;
        vec3 at=origin+ray*hi;
        if(at.y<=ground(at.xz)){
          for(int k=0;k<6;k++){
            float mid=(lo+hi)*.5;
            vec3 q=origin+ray*mid;
            if(q.y>ground(q.xz))lo=mid;else hi=mid;
          }
          depth=hi;
          id=1.;
          break;
        }
        lo=hi;
      }
    }
    if(id==0.&&((mode(2.)&&ray.y<.26)||(mode(5.)&&ray.y<-.035))){
      // After the main march, test the actual terrain so shallow rays do not
      // expose the sky through mountain folds or gaps in the forest floor.
      float nearDepth=depth;
      for(int j=0;j<24;j++){
        vec3 samplePos=origin+ray*depth;
        if(samplePos.y<=ground(samplePos.xz)){
          float farDepth=depth;
          for(int k=0;k<5;k++){
            float mid=(nearDepth+farDepth)*.5;
            vec3 q=origin+ray*mid;
            if(q.y>ground(q.xz))nearDepth=mid;else farDepth=mid;
          }
          depth=farDepth;
          id=1.;
          break;
        }
        nearDepth=depth;
        depth+=mode(2.)?1.65:2.4;
        if(depth>131.)break;
      }
    }
    if(id==0.&&mode(7.)&&ray.z<-.14&&ray.y<0.){
      // Anchor the shallow ray at the far flats, independent of how many
      // steps it spent in the muddy foreground. Trace only actual ground.
      float lo=max(.3,min((-42.-origin.z)/ray.z,depth)-2.);
      float span=max(3.,.15/max(.004,-ray.y));
      for(int j=0;j<42;j++){
        float hi=lo+span;
        if(hi>238.)break;
        vec3 at=origin+ray*hi;
        if(at.y<workGround(at.xz)){
          for(int k=0;k<5;k++){
            float mid=(lo+hi)*.5;
            vec3 q=origin+ray*mid;
            if(q.y>workGround(q.xz))lo=mid;else hi=mid;
          }
          depth=hi;id=1.;break;
        }
        lo=hi;
      }
    }
    // Cross the real valley surface beyond the house lots. A flat-plane
    // substitute leaves small foreground hill crests floating above it.
    if(id==0.&&mode(4.)&&ray.z<-.12&&ray.y<.07){
      float start=(-42.-origin.z)/ray.z;
      float lo=max(.3,min(start,depth)-1.5);
      for(int j=0;j<65;j++){
        float hi=lo+2.1;
        vec3 q=origin+ray*hi;
        if(hi>150.||(ray.y>0.&&q.y>5.7))break;
        if(q.y<=ground(q.xz)){
          for(int k=0;k<6;k++){
            float mid=(lo+hi)*.5;
            vec3 at=origin+ray*mid;
            if(at.y>ground(at.xz))lo=mid;else hi=mid;
          }
          depth=hi;
          id=1.;
          break;
        }
        lo=hi;
      }
    }
    // The city is flat beyond the finite block geometry.
    if(id==0.&&mode(3.)&&ray.y<-.012){
      float plane=(-.6-origin.y)/ray.y;
      if(plane<246.){
        depth=plane;
        id=1.;
      }
    }
  }
  if(mode(6.)||mode(4.)||mode(2.)){
    float start=mode(6.)?24.:mode(2.)?34.:48.;
    if((id==0.||depth>start)&&ray.y<.54&&ray.y>-.23){
      float cover;
      float hit=rangeHit(origin,ray,id==0.?123.:min(depth,123.),start,cover);
      // A grazing edge can fade into the sky, never through a nearer
      // pasture, village prop or the lava cone.
      if(hit>0.&&(id==0.||(cover==1.&&hit<depth))){
        depth=hit; id=31.; coverage=ray.y<.012?1.:cover;
      }
    }
  }
  vec3 col=sky;
  if((mode(6.)||mode(4.)||mode(2.))&&id==31.)col=mix(sky,mountains(origin+ray*depth,depth,ray),coverage);
  else if(id>0.){
    vec3 p=origin+ray*depth;
    bool landmark=mode(3.)&&id==3.;
    bool fish=mode(0.)&&id==6.;
    bool ruralFine=mode(4.)&&(id==15.||id==7.||id==12.);
    vec2 e=vec2(fish?.024:landmark?.021:ruralFine?.018:mode(3.)?.043:.062,0);
    vec3 n;
    if(mode(1.)){
      vec3 center=id>8.5?lunarCenter(t):vec3(0.,0.,-31.);
      n=normalize(p-center);
    }else{
      // Keep the six central differences, but do not inline the entire
      // scene six times when compiling a material's surface normal.
      vec3 gradient=vec3(0.);
      for(int axis=0;axis<3;axis++){
        vec3 offset=axis==0?e.xyy:axis==1?e.yxy:e.yyx;
        gradient=vec3(gradient.yz,scene(p+offset).x-scene(p-offset).x);
      }
      n=normalize(gradient);
    }
    vec3 sun=normalize(mode(1.)?vec3(-.77,.42,.36):mode(3.)?vec3(-.63,.32,-.70):vec3(-.45,.62,-.64));
    float diffuse=max(0.,dot(n,sun));
    bool vehicle=(mode(3.)||mode(4.))&&(id==7.||id==8.||id==12.||id==13.);
    float pixel=depth*max(1.,.83/aspect)/uSize.y/max(.30,abs(dot(n,ray)));
    vec3 mat;
    if(landmark)mat=towerGlass(p,n,ray,depth);
    else if(vehicle){
      if(mode(3.)){
        float direction=-sign(p.x);
        mat=carPaint(carAxes(p,sign(p.x)),id,n*vec3(1.,1.,direction),ray*vec3(1.,1.,direction),sign(p.x));
      }else{
        float z=mod(p.z+uTime*2.+2.,27.)-13.5;
        float center=p.z-z;
        mat2 roadRotation;
        vec3 local=ruralCarAxes(p,center,roadRotation);
        vec2 localNormal=roadRotation*vec2(n.y,-n.z);
        vec2 localRay=roadRotation*vec2(ray.y,-ray.z);
        float vehicleIndex=floor((p.z+uTime*2.+2.)/27.);
        mat=ruralCarPaint(local,id,vec3(n.x,localNormal),vec3(ray.x,localRay),pixel,vehicleIndex);
      }
    }
    else if(mode(3.)&&(id==18.||id==19.))mat=busPaint(busAxes(p),n,ray,id,floor((p.z-uTime*2.5+29.)/32.));
    else if(mode(3.)&&(id==16.||id==17.))mat=shopMaterials(p,n,id,pixel);
    else if(mode(3.)&&id==2.)mat=cityFacade(p,n,ray,depth);
    else if(mode(3.)&&id==11.){
      vec2 tiles=abs(fract(p.xz*vec2(2.1,1.43))-.5);
      float seam=smoothstep(.444,.5,max(tiles.x,tiles.y));
      float curb=1.-smoothstep(.01,.085,abs(abs(p.x)-2.94));
      mat=mix(vec3(.29,.276,.248)*(1.-.24*seam),vec3(.45,.43,.36),curb*.62);
    }
    else if(mode(7.))mat=workPaint(p,n,id,pixel);
    else mat=surface(p,id,n,pixel,ray);
    // Use the finer surface normal only for lighting; contact and silhouette keep the geometric normal.
    vec3 shadingNormal=n;
    if(uTerrainReady&&depth<27.){
      float strength=(1.-smoothstep(7.,27.,depth))*1.8;
      if(mode(2.) && (id==14.||id==1.))shadingNormal=mapRelief(n,p.xz*(id==14.?.24:.15)+p.y*(id==14.?vec2(.13,.30):vec2(.06)),strength);
      if(id==1.&&mode(0.))shadingNormal=mapRelief(n,p.xz*.22,strength*.68);
      if(id==1.&&mode(6.))shadingNormal=mapRelief(n,p.xz*.115,strength*.85);
    }
    float lit=max(0.,dot(shadingNormal,sun));
    float ambient=mode(1.)?.053:landmark?.73:vehicle?.61:mode(3.)?.52:fish?.79:.39;
    vec3 bounce=mix(vec3(.73,.80,.92),vec3(1.,.96,.88),clamp(n.y,0.,1.));
    vec3 light=mode(0.)?vec3(.63,.90,1.):mode(2.)?vec3(1.,.80,.59):vec3(1.,.93,.82);
    float shade=1.;
    if(!mode(1.) && diffuse>0.){
      for(int j=0;j<4;j++){
        float d=.24+float(j)*.54;
        shade=min(shade,clamp(scene(p+n*.09+sun*d).x*6./d,.22,1.));
        if(shade<=.22)break;
      }
    }
    float glint=pow(max(0.,dot(reflect(-sun,shadingNormal),-ray)),28.);
    col=mat*(ambient*bounce+.82*lit*shade*light);
    if(mode(3.)&&id==1.&&abs(p.x)<2.8){
      // Contact shade follows each vehicle, including the far lane.
      vec3 q=p.x<0.?busAxes(p):carAxes(p,1.);
      vec2 size=p.x<0.?vec2(.79,2.67):vec2(.48,1.14);
      vec2 edge=abs(q.xz)-size;
      float shadow=1.-smoothstep(-.06,.32+pixel,max(edge.x,edge.y));
      col*=1.-.39*shadow;
    }
    if(mode(7.)&&id==1.){
      float pond=1.-smoothstep(-.38,-.12,workWaterEdge(p.xz));
      float puddles=smoothstep(.46,.54,fbm(p.xz*vec2(.7,1.22)))*smoothstep(.42,.70,1.-workRuts(p.xz));
      puddles*=1.-smoothstep(.38,.55,p.y);
      // Rainwater collects in broken segments at the bottom of wheel ruts.
      // Use the same path as the carved tracks; don't wet the whole road.
      float rutBottom=1.-smoothstep(.11,.35,workRuts(p.xz));
      float rutReach=1.-smoothstep(12.,25.,abs(p.z+2.));
      float pooled=smoothstep(.37,.64,noise(p.xz*vec2(.49,.94)));
      float lowMud=1.-smoothstep(.35,.67,p.y);
      puddles=max(puddles,rutBottom*rutReach*pooled*lowMud*.82);
      // Dry ground cannot show the reflected sky or pond ripples.
      if(pond>0.||puddles>0.){
        float wave=sin(p.x*1.5+p.z*6.4+t*2.6+.72*sin(p.z*.51-p.x*.3))
          +.49*sin(p.z*8.2-p.x*3.7-t*1.9);
        float small=sin(p.x*10.1-p.z*4.7+t*3.1)*(1.-smoothstep(.025,.11,pixel));
        float contact=sqrt(PaddleRadius*PaddleRadius-pow(.24+PaddleAxle-.11,2.));
        vec2 wakeUV=p.xz-PondAerator-vec2(0.,contact);
        // Treat the paddle contact as a line, not a light painted on the pond.
        wakeUV.x=(wakeUV.x-clamp(wakeUV.x,-.63,.63))*1.21;
        float spread=length(wakeUV);
        float phase=spread*9.2-t*PaddleSpeed*4.;
        float visibleWave=pond*(1.-smoothstep(.035,.16,pixel))
          *smoothstep(.04,.22,spread)*(1.-smoothstep(.40,3.65,spread));
        vec2 wakeSlope=wakeUV/max(spread,.10)*cos(phase)*visibleWave*.079;
        // Shallow trapped water barely ripples; the open pond still
        // follows the wind and the aerator. Both use the same sky.
        float chop=mix(.22,1.,pond)*(1.-.7*smoothstep(.09,.38,pixel));
        vec3 ripple=normalize(vec3(.021*wave*chop+wakeSlope.x,1.,(.014*small-.033*wave)*chop+wakeSlope.y));
        vec3 skyWater=atmosphere(reflect(ray,ripple));
        float fresnel=pow(1.-clamp(dot(ripple,-ray),0.,1.),3.);
        float froth=smoothstep(.53,.96,sin(phase))*visibleWave
          *(1.-smoothstep(.42,1.6,spread))*mix(.32,1.,bandNoise(p.xz*17.+t*.42,pixel*17.));
        vec3 water=mix(vec3(.18,.31,.30),skyWater,.24+.65*fresnel)
          +vec3(.14,.16,.14)*froth;
        if(pond>0.){
          // Broken sunlight, dark shallow margins and a turbulent paddle plume.
          vec3 bounce=reflect(ray,ripple);
          float glint=length((bounce.xy-vec2(.186,.058))*vec2(1.,.48));
          water+=vec3(1.,.66,.25)*exp(-glint*17.)*max(0.,-bounce.z)*1.08;
          float flash=1.-smoothstep(.003,.035,abs(bounce.y-.066));
          water+=vec3(.92,.65,.31)*flash*exp(-glint*12.)*max(0.,-bounce.z);
          water*=.58+.42*smoothstep(.35,1.25,-workWaterEdge(p.xz)+.18*wave);
          float jet=length((p.xz-PondAerator-vec2(0.,.48))*vec2(.95,1.55));
          if(jet<1.55)water+=vec3(.60,.74,.70)*(1.-smoothstep(.37,1.53,jet))
            *(.37+.63*noise(p.xz*9.-vec2(0.,t*6.)));
          float age=uLeap.z;
          if(age>=0.&&age<2.5){
            float r=length(p.xz-uLeap.xy);
            float pulse=r-age*(1.92-.31*age);
            float crest=exp(-abs(pulse)*8.)+.53*exp(-abs(pulse+.34)*9.);
            water+=vec3(.66,.76,.72)*crest*(1.-smoothstep(.08,2.5,age));
          }
        }
        col=mix(col,water,pond);
        col=mix(col,skyWater,puddles*(1.-pond)*(.20+.42*fresnel));
      }
    }
    if(mode(6.)&&(id==1.||id==14.)){
      float sunPatch=smoothstep(.29,.68,noise(p.xz*.086+vec2(t*.039,0.)));
      col*=mix(vec3(.74,.81,.93),vec3(1.31,1.28,1.06),sunPatch);
    }
    if(mode(6.)&&id==1.){
      // Golden grass follows contour bands; rock faces keep their cooler colour.
      float pasture=smoothstep(.56,.9,n.y)*smoothstep(.34,.71,noise(p.xz*.34+p.y*.19));
      col+=pasture*vec3(.118,.077,.012)*(.31+.69*lit)*shade;
    }
    if(mode(6.)&&id==1.)col=meadowBlades(col,p,n,ray,depth,pixel,ambient*bounce+.82*lit*shade*light);
    if(mode(0.)||mode(4.)||vehicle)col+=glint*shade*light*.11;
    if(mode(3.)&&id<1.5&&abs(p.x)<3.02){
      float damp=smoothstep(.43,.70,fbm(p.xz*.42));
      vec3 mirrored=reflect(ray,normalize(vec3(shadingNormal.x*.33,1.,shadingNormal.z*.33)));
      vec3 reflectedSky=atmosphere(mirrored);
      float grazing=pow(1.-max(0.,dot(n,-ray)),3.);
      float broken=smoothstep(.39,.68,fbm(p.xz*vec2(.34,1.49)));
      vec3 skyPatch=reflectedSky*vec3(.66,.78,.92);
      col=mix(col,skyPatch,damp*broken*(.17+.28*grazing));
      col+=glint*light*damp*.17;
    }
    if(mode(0.)){
      if(id==1.||id==14.){
        float incidence=max(0.,dot(n,normalize(vec3(.33,.89,-.20))));
        float caustic=seabedCaustic(p,pixel)*incidence*sqrt(shade)*exp(-depth*.012);
        col+=vec3(.15,.35,.34)*caustic;
      }
      if(id==1.)col=rootedLeaves(col,p,n,ray,depth,pixel,ambient*bounce+.82*lit*shade*light);
      // Water filters red preferentially as the distance to the object grows.
      col*=exp(-depth*vec3(.042,.014,.009))*vec3(.75,.98,1.);
      if(fish){
        // A broad silver reflection sweeps the flank when the fish banks;
        // the dorsal side stays dark. Both still fade in the water below.
        vec3 reflectedSurface=normalize(vec3(-.14,.47,.87));
        float flankLight=pow(max(0.,dot(shadingNormal,reflectedSurface)),1.75);
        float silver=smoothstep(.046,.34,mat.g);
        col+=silver*mat*vec3(.35,.49,.52)*(.51+.49*abs(n.z));
        // Moving surface light passes over the upper flank as well as the seabed.
        float causticBand=seabedCaustic(p,pixel)*exp(-depth*.018);
        col+=vec3(.07,.21,.22)*causticBand*silver*smoothstep(-.25,.6,n.y);
        flankLight*=silver;
        float fishRim=pow(1.-clamp(dot(n,-ray),0.,1.),3.);
        float upperEdge=smoothstep(-.24,.75,n.y);
        col+=(vec3(.27,.54,.56)*flankLight
            +vec3(.07,.18,.19)*fishRim*upperEdge)*exp(-depth*.014);
      }
      // Scattered daylight lifts the shoulders of the outcrops, not their undersides.
      if(id==14.)col+=mat*vec3(.28,.51,.43)*smoothstep(-.18,.87,n.y)*exp(-depth*.025);
    }
    if(mode(2.))col+=max(mat-vec3(.45),0.)*.52;
    if(mode(5.)&&(id==1.||id==4.)){
      if(id==1.)col=rootedLeaves(col,p,n,ray,depth,pixel,ambient*bounce+.82*lit*shade*light);
      vec2 opening=p.xz-sun.xz*(p.y/sun.y)+vec2(.16*sin(t*.77),.08*cos(t*.93));
      float gaps=filteredFbm(opening*1.28,pixel*1.28);
      float shaft=smoothstep(.51,.72,gaps)*smoothstep(.28,.63,noise(opening*.29));
      col*=.82+shaft*vec3(1.55,1.46,.81);
      col+=shaft*vec3(.091,.113,.033)*max(n.y,.19);
    }
    if(mode(5.)&&id==5.){
      float backlight=pow(max(0.,dot(ray,sun)),3.)*(1.-max(dot(n,sun),0.));
      float fronds=smoothstep(.35,.70,filteredFbm((p.xz+crownWind(floor((p.xz+3.5)/7.)))*4.6+p.y*2.1,pixel*4.6));
      // Separate the shadowed underside from sunlit leaf clusters.
      // A lime rim on leaf sprays against the sky; preserve dark inner folds.
      float rim=1.-abs(dot(n,ray));
      col*=mix(.52,1.66,fronds);
      col+=vec3(.26,.38,.065)*fronds*rim*rim*(.5+.5*n.y);
      col+=fronds*vec3(.19,.26,.054)*(backlight+.49*smoothstep(.22,.88,n.y));
    }
    if(mode(1.) && id>7.5 && id<8.5){
      float limb=pow(1.-clamp(dot(n,-ray),0.,1.),3.);
      float solar=dot(n,sun);
      float glancing=1.-clamp(dot(n,-ray),0.,1.);
      col+=vec3(.026,.113,.235)*glancing*glancing*smoothstep(-.3,.28,solar);
      col+=limb*vec3(.15,.47,.91)*(.08+.92*smoothstep(-.4,.72,solar));
      col+=vec3(.13,.049,.012)*exp(-abs(solar)*15.)*(.22+limb);
      if(uEarthReady && solar<.06){
        // Illustrative settlement clusters, not a satellite night map.
        vec2 atlas=globeUV(n,t*earthRate);
        vec3 base=texture2D(uEarth,atlas).rgb;
        float land=smoothstep(-.025,.055,max(base.r,base.g)-base.b);
        float clearSky=1.-smoothstep(.04,.37,mat.b-base.b);
        vec2 town=atlas*vec2(920.,460.);
        float density=smoothstep(.48,.74,fbm(town*.075));
        vec3 adjacent=texture2D(uEarth,vec2(fract(atlas.x+.003),min(1.,atlas.y+.002))).rgb;
        float shore=smoothstep(.02,.09,adjacent.b-max(adjacent.r,adjacent.g));
        float lights=smoothstep(.50,.84,noise(town))*max(density,shore*.84);
        col+=vec3(1.,.52,.16)*lights*land*clearSky*(1.-smoothstep(-.23,.06,solar));
      }
      float ocean=smoothstep(.018,.13,mat.b-max(mat.r,mat.g));
      col+=pow(max(0.,dot(reflect(-sun,n),-ray)),48.)*ocean*vec3(.28,.41,.48);
    }
    // A low bank of haze picks up sunlight along the valley floor.
    if((mode(6.)||mode(7.)||mode(3.))&&depth>16.){
      float low=1.-smoothstep(1.,mode(6.)?10.:6.,p.y);
      float air=low*smoothstep(16.,58.,depth);
      vec3 mist=mode(3.)?vec3(.69,.40,.29):mode(6.)?vec3(.69,.78,.86):vec3(.84,.82,.69);
      col=mix(col,mist,air*(mode(6.)?.24:.14));
    }
    float fog=mode(1.)?0.:1.-exp(-depth*(mode(0.)?.033:mode(5.)?.023:landmark?.006:.012));
    if(mode(3.) && id==2.){
      // Recede block geometry into dusk without washing out the landmark or the near shopfronts.
      fog=mix(fog,.89,smoothstep(25.,67.,depth)*.79);
    }
    vec3 haze=mode(1.)?sky:mix(sky,atmosphere(normalize(vec3(ray.x,.08,ray.z))),.48);
    col=mix(col,haze,fog);
    // At the finite seabed range, converge to the *same* open-water
    // color a missed ray uses, rather than drawing a dark cutoff line.
    if(mode(0.)&&(id==1.||id==14.))col=mix(col,sky,smoothstep(67.,110.,depth));
    if(mode(7.))col=mix(col,sky,smoothstep(48.,77.,depth));
    if(mode(1.))col=mix(sky,col,coverage);
  }
  // Individual clumps rooted in the same relief as the meadow. Intersect
  // each stand in world space, so panning cannot move a tree off its slope.
  if(mode(6.)&&ray.y>-.22&&ray.y<.30){
    vec2 eye=origin.xz-vec2(0.,12.),dir=normalize(ray.xz);
    float proj=dot(eye,dir);
    for(int j=0;j<5;j++){
      float row=float(j),r=48.-row*5.1;
      float entry=sqrt(r*r-dot(eye,eye)+proj*proj)-proj;
      vec2 root=eye+dir*entry;
      float cells=floor(r*4.15);
      float arc=(atan(root.y,root.x)/6.2831853+.5)*cells;
      float cell=mod(floor(arc),cells);
      vec2 key=vec2(cell,61.+row);
      float seed=hash(key);
      float grove=noise(root*.102)+.22*noise(root*.26);
      if(grove<.44+.07*row||seed<.12)continue;
      float offset=.39+.22*hash(key+3.);
      float dx=(fract(arc)-offset)*6.2831853*r/cells;
      float dist=(entry+3.3*(hash(key+10.)-.5))/length(ray.xz);
      if(id!=0.&&dist>depth+.18)continue;
      vec2 point=origin.xz+ray.xz*dist+vec2(dir.y,-dir.x)*dx;
      float base=max(ground(point),elevationAt(point));
      float h=1.26+1.89*seed;
      float y=(origin.y+ray.y*dist-base+.13)/h;
      if(y<0.||y>1.||base>10.)continue;
      float x=dx-.012*h*y*y*sin(uTime*1.43+cell*2.);
      float tier=fract(y*(7.+4.*seed)+seed+.27*sign(x));
      float branch=noise(vec2(y*21.+seed,cell+4.*sign(x)));
      float width=(1.-y)*h*(.093+.06*tier+.074*branch)*smoothstep(.04,.17,y);
      float aa=dist*max(1.,.83/aspect)/uSize.y;
      float pine=1.-smoothstep(-aa,aa,abs(x)-max(width,.039*(1.-y)));
      vec3 fir=mix(vec3(.035,.092,.088),vec3(.23,.31,.145),(.53-.32*sign(x))*(.61*branch+.39*tier));
      col=mix(col,mix(fir,vec3(.53,.67,.72),.1+dist*.0034),pine*smoothstep(.0,.064,y));
    }
  }
  // A roadside utility run. Intersect the vertical cable sheet once;
  // poles and construction barricades are depth-tested against the march.
  if(mode(4.)&&ray.x<-.012){
    float d=(-1.77-origin.x)/ray.x;
    vec3 a=origin+ray*d;
    if(a.z> -50.&&a.z<=28.&&(id==0.||depth>d)){
      float span=fract((a.z-2.)/13.);
      float sag=span*(1.-span)*1.95;
      float dist=abs(a.y+sag-5.41)-.17;
      float aa=max(.012,d*max(1.,.83/aspect)/uSize.y);
      float wire=1.-smoothstep(.0,aa,abs(dist)-.009);
      col=mix(col,vec3(.105,.12,.14),wire*min(.85,.034/aa));
    }
  }
  if(mode(7.))col=siteBanks(col,origin,ray,id==0.?1e4:depth);
  // Local vertical sections, depth tested against the truck, berm and floats.
  if(mode(7.)&&ray.z<-.2){
    float lens=max(1.,.83/aspect)/uSize.y;
    // Broken clumps along the front lip of the bund, below the sightline to the fish.
    float bank=(-10.1-origin.z)/ray.z;
    vec2 grass=origin.xy+ray.xy*bank;
    if(grass.x>6.85&&grass.x<19.1&&grass.y>.74&&grass.y<1.96&&
       (id==0.||depth>bank-.28)){
      float base=workBase(vec2(grass.x,-10.1))-.07;
      float y=grass.y-base;
      float tuft=noise(vec2(grass.x*1.34,7.));
      float blade=grass.x*8.+y*(1.15*sin(t*1.6+grass.x)+2.2*sin(grass.x*7.));
      float seed=hash(vec2(floor(blade),3.));
      float height=(.24+.51*seed)*smoothstep(.26,.82,tuft);
      float alpha=(1.-smoothstep(height-.08,height+.02,y))*smoothstep(-.02,.08,y)
         *(1.-smoothstep(.04,.46,abs(fract(blade)-.5)+y*.25));
      col=mix(col,mix(vec3(.12,.21,.06),vec3(.82,.75,.27),seed*y*1.62),alpha);
    }
    float d=(PondAerator.y-origin.z)/ray.z;
    vec2 q=origin.xy+ray.xy*d-vec2(PondAerator.x,.11);
    if(abs(q.x)<1.22&&q.y>0.&&q.y<1.25&&(id==0.||depth>d-.18)){
      float jet=.34+.22*cos(t*PaddleSpeed*4.-q.y*4.);
      float mist=noise(q*vec2(13.,9.)-vec2(0.,t*6.));
      float foam=(1.-smoothstep(.58,.96,abs(q.x)))*(1.-smoothstep(.06,.56+jet,q.y));
      col=mix(col,vec3(.94,1.,.96),foam*smoothstep(.16,.79,mist)*.89);
    }
    float age=uLeap.z;
    if(age>=-.85&&age<.62){
      d=(uLeap.y-origin.z)/ray.z;
      q=origin.xy+ray.xy*d-vec2(uLeap.x,.11);
      q.x*=uLeap.w;
      if(abs(q.x)<2.1&&q.y>0.&&q.y<1.5&&(id==0.||depth>d-.15)){
        float aa=d*lens*.72;
        // Clip against the waterline, not the centre of the fish.
        // Let the tail finish its arc during the first splash frames.
        if(age<.11){
          float a=1.+age/.74;
          vec2 axis=normalize(vec2(1.56,4.*(1.-2.*a)));
          vec2 body=q-vec2((a-1.)*1.56,4.*a*(1.-a));
          vec2 b=vec2(dot(body,axis),dot(body,vec2(-axis.y,axis.x)));
          float fish=length(b*vec2(.39,1.))-.119;
          float tail=max(abs(b.x+.325)-.105,abs(b.y+.05*sin(36.*age))+.56*(b.x+.22)-.033);
          vec3 scales=mix(vec3(.91,.88,.63),vec3(.055,.19,.20),smoothstep(-.066,.051,b.y));
          col=mix(col,scales,1.-smoothstep(-aa,aa,min(fish,tail)));
        }
        if(age>=0.){
          float arc=age*(.62-age)*7.;
          float spray=abs(abs(q.x)-age*1.45)+abs(q.y-arc*.59)*.49;
          float drop=noise(q*15.-vec2(0.,age*13.))*smoothstep(0.,.044,age);
          col=mix(col,vec3(1.,.99,.84),(1.-smoothstep(.04,.42,spray))*
            smoothstep(.14,.60,drop)*(1.-smoothstep(.18,.62,age)));
        }
      }
    }
  }
  if((mode(4.)&&abs(ray.z)>.12)||(mode(7.)&&ray.z<-.18)){
    bool farm=mode(4.);
    for(int j=3;j>=0;j--){
      float k=float(j);
      float z=farm?(ray.z>0.?28.-13.*k:2.-13.*k):-3.2;
      float d=(z-origin.z)/ray.z;
      if(d<=0.||(id!=0.&&depth<d))continue;
      vec2 a=origin.xy+ray.xy*d;
      float aa=max(.008,d*max(1.,.83/aspect)/uSize.y*.72);
      float fog=exp(-d*.021);
      if(farm){
        a.x+=1.77;
        float shaft=abs(a.x)-.094+.006*a.y;
        float arm=max(abs(a.x)-.43,abs(a.y-5.16)-.052);
        float pin=max(abs(abs(a.x)-.34)-.038,abs(a.y-5.25)-.11);
        float pole=min(min(arm,pin),max(shaft,a.y-5.72));
        vec3 cement=mix(vec3(.52,.49,.40),vec3(.12,.145,.145),smoothstep(-.07,.035,a.x));
        if(a.y<1.68)cement=mix(vec3(.058),vec3(.92,.60,.10),smoothstep(.42,.57,fract(a.y*3.+a.x*2.)));
        col=mix(col,cement,(1.-smoothstep(-aa,aa,pole))*fog);
      }else{
        // Tapered safety cones on weighted rubber feet at the loading edge.
        a-=vec2(-5.7+1.65*k,.48);
        float base=max(abs(a.x)-.34,abs(a.y)-.095);
        float cone=max(abs(a.x)-.244+.226*a.y,abs(a.y-.44)-.41);
        vec3 orange=mix(vec3(.91,.19,.036),vec3(.92,.88,.73),1.-smoothstep(.06,.095,abs(a.y-.52)));
        orange*=.51+.58*smoothstep(-.12,.05,-a.x);
        col=mix(col,base<cone?vec3(.071,.060,.048):orange,(1.-smoothstep(-aa,aa,min(base,cone)))*fog);
      }
    }
  }
  if(mode(2.) && ray.z<-.1){
    vec3 vent=origin+ray*((-40.-origin.z)/ray.z)-vec3(0.,15.,-40.);
    float ventDepth=(-40.-origin.z)/ray.z;
    float halo=dot(vent.xy*vec2(.19,.27),vent.xy*vec2(.19,.27));
    float flare=uVent.y*smoothstep(0.,.34,uVent.x)*(1.-smoothstep(.5,2.5,uVent.x));
    col+=vec3(.85,.176,.012)*(1.+1.35*flare)*exp(-halo)*(id==0.?1.:smoothstep(ventDepth-8.,ventDepth,depth));
    // Composite three world-space slices back to front. Each rises from the
    // same vent, spreading and bending downwind as it gains altitude.
    for(int layer=0;layer<3;layer++){
      float slice=float(layer)-1.;
      float plane=(-42.+slice*1.65-origin.z)/ray.z;
      if(id==0.||plane<depth+.2){
        vec3 at=origin+ray*plane;
        float rise=at.y-13.15;
        float lift=max(0.,rise);
        // A single denser puff moves up after the glow, not the whole sky.
        float delay=uVent.x-lift*.29;
        float puff=uVent.y*smoothstep(0.,.58,delay)*(1.-smoothstep(.72,2.4,delay));
        float spread=(1.96+lift*.48)*(1.+.32*puff);
        float drift=lift*.58+.53*sin(lift*.41-t*.39)*smoothstep(0.,3.,lift);
        float side=(at.x-drift)/spread;
        float envelope=1.-smoothstep(.18,1.12,abs(side-slice*.12));
        float fade=smoothstep(-.25,1.1,rise)*(1.-smoothstep(9.,20.,rise));
        if(envelope*fade>.001){
          vec2 uv=vec2((at.x-drift)*.64+slice*.73,rise*.48-t*.43);
          float pixel=plane*max(1.,.83/aspect)/uSize.y;
          float curl=bandNoise(uv*.64,pixel*.43);
          uv.x+=(curl-.5)*1.36;
          float density=filteredFbm(uv,pixel*.78);
          float sunward=filteredFbm(uv-vec2(.28,-.16),pixel*.78);
          float rim=smoothstep(-.04,.21,density-sunward);
          vec3 ash=mix(vec3(.126,.087,.084),vec3(.50,.285,.188),rim*.66);
          ash+=vec3(.72,.161,.012)*(1.+1.55*puff)*(1.-smoothstep(.0,6.2,lift));
          float occlusion=id==0.?1.:smoothstep(-.2,.3,depth-plane);
          float alpha=envelope*fade*smoothstep(.24,.67,density+.17*puff)*(.78-.10*abs(slice))*occlusion;
          col=mix(col,ash,alpha);
        }
      }
    }
  }
  // Mid-water shoals orbit the reef. Three staggered streams use integer
  // numbers of cells per revolution; neither the fins nor the shoal mask
  // pop when longitude wraps. One candidate per stream, no extra ray march.
  if(mode(0.)&&abs(ray.y)<.27){
    vec2 off=origin.xz-vec2(0.,10.);
    float aa=dot(ray.xz,ray.xz),bb=dot(off,ray.xz);
    for(int j=0;j<3;j++){
      float row=float(j),r=19.+row*3.;
      float d=(sqrt(bb*bb+aa*(r*r-dot(off,off)))-bb)/aa;
      if(id!=0.&&d>depth+.25)continue;
      vec3 v=origin+ray*d;
      // Preserve a common current speed on three different radii.
      float u=atan(v.x,10.-v.z)/6.28318530718-t*.007*19./r;
      float group=cos(u*18.849556+2.+row*.61);
      if(group<.41)continue;
      float pitch=4.25+row*1.03+1.02*sin(u*12.566371+.3*t);
      float cells=40.+row*4.,slot=u*cells+row*.49;
      float seed=hash(vec2(mod(floor(slot),cells),row+18.));
      vec2 q=vec2((fract(slot)-.5)*3.1,v.y-pitch+.55*(seed-.5));
      if(abs(q.y)>.42||seed<.19)continue;
      // Pitch along the local swell; the tail trails the head.
      q.y-=q.x*1.02*12.566371*cos(u*12.566371+.3*t)/(3.1*cells);
      q.y+=.105*sin(2.8*t+seed*52.+q.x*.8);
      q/= .75+.45*seed;
      float body=length(q*vec2(1.,2.85))-.59;
      float tail=max(abs(q.x+.66)-.19,abs(q.y)-(.13-.49*(q.x+.66))*(.8+.2*sin(9.*t+seed*55.)));
      float edge=clamp(d*max(1.,.83/aspect)/uSize.y,.012,.15);
      float mask=(1.-smoothstep(-edge,edge,min(body,tail)))*smoothstep(.41,.77,group);
      if(id!=0.)mask*=smoothstep(-.25,.25,depth-d);
      vec3 silver=mix(vec3(.012,.083,.109),vec3(.22,.47,.49),smoothstep(-.14,.12,q.y));
      col=mix(col,silver,mask*(.72-.12*row));
    }
  }
  if((mode(0.)||mode(2.)||mode(5.))&&abs(ray.y)<.96){
    // Two vertical cylinders surround the entire camera path. Wrap only
    // the random cell IDs, so motes cross the seam without jumping.
    vec2 offset=origin.xz-vec2(0.,10.);
    float a=dot(ray.xz,ray.xz), b=dot(ray.xz,offset);
    float polarFade=1.-smoothstep(.81,.96,abs(ray.y));
    vec3 tint=mode(2.)?vec3(.58,.21,.061):mode(0.)?vec3(.15,.23,.22):vec3(.17,.20,.12);
    vec2 wind=mode(2.)?vec2(.32,.48):mode(0.)?vec2(.10,.11):vec2(.14,-.075);
    float lens=max(1.,.83/aspect)/uSize.y;
    for(int layer=0;layer<2;layer++){
      float distance=float(layer);
      float shell=14.+distance*14.;
      float plane=(sqrt(b*b+a*(shell*shell-dot(offset,offset)))-b)/a;
      float visible=id==0.?1.:smoothstep(-.35,.35,depth-plane);
      if(visible>.001){
        vec3 point=origin+ray*plane;
        float spacing=mix(2.85,1.94,distance);
        float cells=mix(31.,91.,distance);
        float arc=atan(point.x,10.-point.z)*(cells/6.28318530718);
        vec2 field=vec2(arc,point.y/spacing)-wind*t*(1.+distance*.57)/spacing+distance*29.;
        vec2 cell=floor(field);
        cell.x=mod(cell.x,cells);
        float seed=hash(cell+17.);
        vec2 center=.27+.46*vec2(hash(cell+4.),hash(cell+9.));
        // Bounded offsets keep the particle within its wrapped cell.
        float phase=seed*37.+t*(.61+seed*.49);
        if(mode(0.))center+=vec2(.107*sin(phase),.046*cos(phase*.8));
        else if(mode(2.))center+=vec2(.124*sin(phase*2.1),.065*cos(phase*1.7));
        else center+=vec2(.12*sin(phase*.8),.083*sin(phase*1.33));
        float radius=mix(.014,.035,seed);
        float pixel=clamp(plane*lens/spacing,.005,.12);
        float widen=radius+.58*pixel;
        float falloff=1.-smoothstep(max(0.,radius-.55*pixel),widen,length(fract(field)-center));
        // Keep approximate coverage as a particle shrinks below one pixel.
        float opacity=radius*radius/(widen*widen);
        float heightFade=mode(0.)?.59:smoothstep(.75,4.8,point.y)*.67;
        // Only embers radiate; pollen brightens when crossing sunlight.
        float lightCycle=mode(2.)?1.15+.68*sin(phase*3.4):mode(5.)?.8+.56*sin(phase):1.;
        col+=tint*lightCycle*falloff*opacity*heightFade*polarFade*visible*step(.38,seed)*mix(1.,.66,distance);
      }
    }
  }
  col*=1.-min(.38,dot(uv,uv)*.16);
  col=max(col,0.);
  col=col/(1.+.18*col);
  gl_FragColor=vec4(pow(col,vec3(.87)),1.);
}
