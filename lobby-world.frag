precision highp float;
uniform vec2 uSize;
uniform float uTime;
uniform sampler2D uTerrain;
uniform bool uTerrainReady;
uniform sampler2D uBark;
uniform bool uBarkReady;
uniform sampler2D uEarth;
uniform sampler2D uMoon;
uniform bool uEarthReady;
uniform bool uMoonReady;

vec2 globeUV(vec3 q,float spin){
  return vec2(fract(atan(q.z,q.x)/6.2831853+.25+spin), .5-asin(clamp(q.y,-1.,1.))/3.1415927);
}

float hash(vec2 p){
  p=fract(p*vec2(123.34,456.21));
  p+=dot(p,p+45.32);
  return fract(p.x*p.y);
}
float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float fbm(vec2 p){return .57*noise(p)+.29*noise(p*2.03)+.14*noise(p*4.13);}
float box(vec3 p,vec3 b){
  vec3 q=abs(p)-b;
  return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.);
}
// Short, broken bands are less repetitive than uninterrupted sine-wave stripes.
float materialBands(vec2 p,float phase){
  return sin(p.x+sin(p.y)*.6+phase)*.66+sin(p.x*.59-p.y*1.4+phase*.7)*.34;
}
float ridge(vec2 p){return 1.-abs(2.*fbm(p)-1.);}
float ground(vec2 p){
  if(mode(0.))return fbm(p*.085)*3.-2.+sin(p.x*.29+p.y*.2)*.45;
  if(mode(2.)){
    float r=length((p-vec2(0,-42))*vec2(.72,1.));
    return fbm(p*.065)*3.-1.+max(0.,15.-r*.56)-3.*exp(-r*r*.035);
  }
  if(mode(3.))return -.6;
  if(mode(4.))return -.45+fbm(p*.06)*1.4+max(0.,-p.y-24.)*.075*ridge(p*.043);
  if(mode(5.))return fbm(p*.072)*4.-1.;
  float background=smoothstep(10.,58.,-p.y);
  vec2 slope=vec2(p.x*.055+p.y*.013,p.y*.038);
  float folds=pow(ridge(slope),3.)*(.58+.42*ridge(slope*2.7));
  return fbm(p*.04)*3.+background*(4.+24.*folds);
}

// Taipei 101's eight upward-flared modules sit between a broad shaft and a slim crown.
const vec3 Taipei101 = vec3(-.8,-.6,-39.);
const float tierBase = 6.8;
const float tierHeight = 3.0;

vec3 towerAxes(vec3 p){
  // A slight rotation lets viewers see the street-facing facade and its return.
  p.xz=mat2(.966,-.259,.259,.966)*p.xz;
  return p;
}

float towerTier(vec3 p,float floorY){
  float y=p.y-floorY;
  float width=2.14+.47*clamp(y/tierHeight,0.,1.);
  // Clipped corners provide a third glass facet instead of a plain square profile.
  vec2 a=abs(p.xz);
  float wall=max(max(a.x,a.y)-width,(a.x+a.y-2.*width+.48)*.7071);
  float body=max(wall*.96,max(-y,y-tierHeight));
  float collar=max(wall-.105,abs(y-tierHeight+.10)-.10);
  return min(body,collar);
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
  float crown=box(p-vec3(0.,tierBase+8.*tierHeight+.90,0.),vec3(1.69,.91,1.69));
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
  return min(min(hall,body),roof);
}

vec3 carAxes(vec3 p,float lane){
  float trip=lane>0.?16.:22.;
  float z=mod(p.z+lane*uTime*(lane>0.?4.1:3.3)+trip*.5+(lane>0.?13.:18.),trip)-trip*.5;
  return vec3(p.x-lane*1.43,p.y+.59,-z*lane);
}

vec2 cityCar(vec3 q,float taxi){
  float bound=box(q-vec3(0.,.40,0.),vec3(.69,.43,1.36));
  if(bound>.42)return vec2(bound,7.+taxi);
  float shell=box(q-vec3(0.,.33,0.),vec3(.49,.135,1.18))-.065;
  float hood=box(q-vec3(0.,.47,.66),vec3(.48,.064,.40))-.04;
  shell=min(shell,hood);
  // A raked windshield and backlight, bevelled side glass and a less boxy roof.
  float cabin=max(max(abs(q.x)+max(0.,q.y-.51)*.42-.465,(q.z-.13)+(q.y-.49)*1.04-.55)*.70,
    max((-.13-q.z)+(q.y-.49)*.71-.60,abs(q.y-.585)-.185)*.79);
  float wheel=max(abs(abs(q.x)-.49)-.093,length(vec2(abs(q.z)-.78,q.y-.20))-.196);
  float signBox=box(q-vec3(0.,.80,-.06),vec3(.20,.035,.088));
  if(taxi>0.)shell=min(shell,signBox);
  float d=min(cabin,shell);
  return wheel<d?vec2(wheel,12.+taxi):vec2(d,7.+taxi);
}

vec2 scene(vec3 p){
  if(mode(1.)){
    vec3 rock=p-vec3(0.,0.,-31.);
    float planet=length(rock)-10.5;
    float moon=length(p-vec3(15.+sin(uTime*.2),7.,-37.))-2.7;
    return planet<moon?vec2(planet,8.):vec2(moon,9.);
  }
  float d=(p.y-ground(p.xz))*.35;
  vec2 hit=vec2(d,1.);
  if(mode(3.)){
    vec2 id=floor((p.xz+3.5)/7.);
    vec2 q=p.xz-id*7.;
    float t=taipeiTower(p-Taipei101);
    if(t<hit.x)hit=vec2(t,3.);
    // Joined sidewalks leave openings where the cross streets meet the avenue.
    float crossStreet=abs(mod(p.z+3.5,7.)-3.5);
    float sidewalk=max(max(2.94-abs(p.x),crossStreet-2.65),p.y+.49)*.75;
    if(sidewalk<hit.x)hit=vec2(sidewalk,11.);
    if(abs(id.x)>.1 && length(id-vec2(0,-5))>1.45){
      float building=cityBlock(vec3(q.x,p.y+.6,q.y),id,hash(id));
      if(building<hit.x)hit=vec2(building,2.);
    }
    // Cars move away on the right and toward the viewer on the left.
    vec2 car=cityCar(carAxes(p,1.),1.);
    if(car.x<hit.x)hit=car;
    car=cityCar(carAxes(p,-1.),0.);
    if(car.x<hit.x)hit=car;
  }
  if(mode(4.)){
    float cell=10.;
    vec2 id=floor((p.xz+cell*.5)/cell);
    vec2 q=mod(p.xz+cell*.5,cell)-cell*.5;
    float rand=hash(id);
    float base=ground(id*cell);
    if(abs(id.x)>.1 && rand>.36){
      float h=1.6+rand;
      float building=box(vec3(q.x,p.y-base-h*.5,q.y),vec3(cell*.31,h*.5,cell*.32));
      vec3 r=vec3(q.x,p.y-base-h-.25,q.y);
      building=min(building,max(abs(r.z)-3.4,max(abs(r.x)-3.3,(abs(r.x)*.35+abs(r.y+.4)-1.)*.75)));
      if(building<hit.x)hit=vec2(building,2.);
    }
  }
  if(mode(5.)){
    vec2 id=floor((p.xz+3.5)/7.);
    vec2 q=mod(p.xz+3.5,7.)-3.5;
    float r=hash(id),h=4.+r*6.;
    float y=p.y-ground(id*7.);
    float trunkRadius=.16+r*.14;
    float roots=(1.-smoothstep(.05,1.1,y))*(.45+.18*cos(atan(q.y,q.x)*5.+r*6.));
    float trunk=max(length(q)-trunkRadius-roots,abs(y-h*.48)-h*.5);
    vec3 canopy=vec3(q.x+.28*sin(uTime*.55+id.x),(y-h)*1.5,q.y);
    float side=id.x+id.y;
    vec2 spread=vec2(cos(side*1.7),sin(side*1.7));
    float leaf=length(canopy)-(1.75+r*.7)+.23*sin(canopy.x*2.1)*sin(canopy.z*2.);
    leaf=min(leaf,length(canopy-vec3(spread.x*1.65,.24,spread.y*1.65))-(1.03+r*.55));
    leaf=min(leaf,length(canopy+vec3(spread.x*1.28,.63,spread.y*1.28))-(1.08+r*.35));
    if(trunk<hit.x)hit=vec2(trunk,4.);
    // Break the outline into dense irregular foliage clusters, including at grazing angles.
    float roughness=length(canopy);
    if(abs(leaf)<.8){
      vec2 crownUV=vec2(canopy.x+canopy.y*.49,canopy.z-canopy.y*.66);
      float clusters=fbm(crownUV*2.8+id);
      float fringe=noise(crownUV*11.5+roughness*3.);
      leaf+=.40*(clusters-.57)+.14*(fringe-.52);
    }
    if(leaf<hit.x)hit=vec2(leaf*.57,5.);
  }
  if(mode(0.)){
    float school=floor((-p.z+2.)/6.);
    if(school>=1.&&school<6.){
      vec3 f=p-vec3(sin(uTime*.48+school*.72)*6.,2.4+school*.28+sin(uTime*.66+school),-school*6.-.5);
      // Let the rear of the body follow the tail instead of translating a rigid oval.
      f.z+=smoothstep(-.28,1.2,f.x)*.15*sin(uTime*4.+school-f.x*2.);
      float fish=(length(f*vec3(.91,2.65+max(f.x,0.)*.5,3.9))-.95)*.25;
      vec3 fin=f-vec3(.95,0.,.19*sin(uTime*4.+school));
      float tail=max(abs(fin.z)-.06,abs(fin.y)*1.65+abs(fin.x)*.92-.30);
      float dorsal=max(abs(f.z)-.045,abs(f.x-.15)*.95+abs(f.y-.30)*1.45-.22);
      float silhouette=min(fish,min(tail,dorsal));
      if(silhouette<hit.x)hit=vec2(silhouette,6.);
    }
  }
  if(mode(4.)){
    vec3 car=p;
    car.x-=1.6;
    car.z=mod(car.z+uTime*2.,15.)-7.5;
    float c=box(car-vec3(0.,.15,0.),vec3(.55,.29,1.05));
    if(c<hit.x)hit=vec2(c,7.);
  }
  return hit;
}

vec3 atmosphere(vec3 ray){
  float up=clamp(ray.y*1.65+.16,0.,1.);
  if(mode(1.)){
    vec2 s=ray.xy/(1.2-ray.z)*420.;
    float star=step(.993,hash(floor(s)))*(1.-smoothstep(.05,.43,length(fract(s)-.5)));
    float dust=pow(fbm(s*.024),4.)*exp(-abs(ray.y+.18+ray.x*.3)*5.);
    return vec3(.011,.019,.051)+dust*vec3(.35,.44,.72)+star*(.55+.35*sin(uTime*1.6+hash(floor(s))*60.));
  }
  vec3 a=vec3(.72,.79,.79),b=vec3(.19,.38,.59);
  if(mode(0.)){a=vec3(.025,.18,.24);b=vec3(.13,.53,.6);}
  if(mode(2.)){a=vec3(.42,.16,.10);b=vec3(.12,.067,.085);}
  if(mode(3.)){a=vec3(.55,.32,.29);b=vec3(.055,.10,.22);}
  if(mode(5.)){a=vec3(.51,.67,.52);b=vec3(.21,.40,.42);}
  vec3 col=mix(a,b,up);
  vec2 uv=ray.xz/max(.13,ray.y+.24);
  float cloud=smoothstep(.44,.70,fbm(uv*2.2+vec2(uTime*.047,0.)));
  vec3 sun=normalize(vec3(-.45,.32,-.9));
  float glare=max(0.,dot(ray,sun));
  if(mode(0.)){
    float shafts=pow(max(0.,sin(uv.x*10.+uv.y*.8+uTime*.47)),5.);
    float water=materialBands(uv*vec2(11.,8.),uTime*.7);
    float canopy=smoothstep(.10,.53,ray.y);
    return col+shafts*smoothstep(-.12,.50,ray.y)*vec3(.05,.14,.17)
      +canopy*smoothstep(.28,.93,water)*vec3(.035,.12,.13);
  }
  if(mode(2.))return mix(col,vec3(.2,.11,.10),cloud*.8)+pow(glare,13.)*vec3(.43,.15,.05);
  return mix(col,vec3(.91,.88,.78),cloud*(mode(3.)?.25:.62))+pow(glare,35.)*vec3(.6,.37,.16);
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
  float aa=min(.28,pixel*1.7);
  float ribs=1.-smoothstep(.04,.05+aa,seam.x);
  float floors=1.-smoothstep(.028,.045+aa,seam.y);
  float edge=1.-smoothstep(.04,.12+pixel,abs(abs(side)-1.70));
  float pane=hash(floor(grid)+face);
  vec3 glass=mix(vec3(.10,.29,.32),vec3(.26,.49,.50),.20+.52*pane);
  vec3 reflected=reflect(ray,n);
  float reflectedSky=smoothstep(-.55,.28,reflected.y);
  glass+=mix(vec3(.14,.11,.065),vec3(.045,.23,.23),reflectedSky)*(.67+.26*pane);
  vec2 mirror=vec2(reflected.x/max(.24,abs(reflected.z)),reflected.y);
  float horizon=1.-smoothstep(-.06,.15,mirror.y+.035*sin(mirror.x*5.));
  float silhouettes=smoothstep(.27,.69,noise(vec2(mirror.x*11.+.13*pane,face)));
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
  float fade=1.-smoothstep(28.,72.,depth);
  float brick=noise(vec2(side*8.,y*13.));
  vec2 grid=vec2(side*mix(1.55,2.1,step(1.5,style)),(y-1.32)/.92);
  vec2 f=abs(fract(grid)-.5);
  vec3 wall=mix(vec3(.30,.245,.197),vec3(.48,.47,.43),r);
  if(style>1.5)wall=vec3(.20,.31,.35);
  if(style>.5&&style<1.5)wall=mix(vec3(.34,.23,.19),vec3(.47,.36,.29),r);
  wall*=.86+brick*.23;
  float floorLine=smoothstep(.42,.49,f.y)*fade;
  wall=mix(wall,wall*.53,floorLine*.64);
  float frame=(1.-smoothstep(.37,.46,f.x))*(1.-smoothstep(.28,.39,f.y));
  float pane=(1.-smoothstep(.28,.38,f.x))*(1.-smoothstep(.20,.29,f.y));
  if(style>1.5){frame=1.;pane=(1.-smoothstep(.39,.49,f.x))*(1.-smoothstep(.38,.49,f.y));}
  float lit=step(.80,hash(floor(grid)+id*1.7));
  float reflection=smoothstep(-.42,.26,reflect(ray,n).y);
  vec3 glass=mix(vec3(.13,.137,.151),vec3(.22,.36,.43),reflection);
  float shade=step(.11,fract(grid.y*2.));
  glass=mix(glass,mix(vec3(.39,.28,.18),vec3(.85,.65,.39),shade),lit*.78);
  vec3 upper=mix(wall,wall*.49,frame*.72);
  upper=mix(upper,glass,pane*.87);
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

vec3 cityVehicle(vec3 p,float id,vec3 n,vec3 ray){
  float lane=sign(p.x);
  vec3 q=carAxes(p,lane);
  if(id>11.5){
    float ring=length(vec2(abs(q.z)-.78,q.y-.20));
    return mix(vec3(.45,.48,.49),vec3(.080,.084,.086),smoothstep(.09,.14,ring));
  }
  float tax=step(7.5,id);
  vec3 paint=mix(vec3(.43,.59,.67),vec3(.89,.60,.13),tax);
  float gleam=smoothstep(-.48,.4,reflect(ray,n).y);
  paint*=.71+.38*gleam;
  float window=smoothstep(.483,.524,q.y)*(1.-smoothstep(.73,.766,q.y));
  float pillar=1.-smoothstep(.035,.080,abs(q.z-.02));
  window*=1.-pillar*smoothstep(.58,.88,abs(n.x));
  paint=mix(paint,mix(vec3(.055,.081,.11),vec3(.24,.36,.43),gleam),window*.97);
  float lamp=smoothstep(.21,.30,abs(q.x))*smoothstep(.32,.38,q.y)*(1.-smoothstep(.46,.49,q.y));
  if(q.z>1.16)paint=mix(paint,vec3(1.55,1.38,.98),lamp*.92);
  if(q.z< -1.16)paint=mix(paint,vec3(1.36,.12,.069),lamp*.91);
  float plate=(1.-smoothstep(.13,.18,abs(q.x)))*(1.-smoothstep(.037,.059,abs(q.y-.33)));
  if(abs(q.z)>1.18)paint=mix(paint,vec3(.69,.70,.65),plate);
  if(q.y>.78)paint=vec3(.93,.73,.35);
  return paint;
}

vec3 surface(vec3 p,float id,vec3 n){
  vec2 footprint=p.xz;
  float texture=fbm(footprint*.8);
  float grain=noise(footprint*9.1)+.32*noise(footprint*23.4);
  texture=mix(texture,grain,.21);
  if(id>8.5){
    vec3 moon=normalize(p-vec3(15.+sin(uTime*.2),7.,-37.));
    if(mode(1.)&&uMoonReady)return texture2D(uMoon,globeUV(moon,.12)).rgb;
    return mix(vec3(.20,.19,.19),vec3(.65,.62,.56),texture);
  }
  if(id>7.5){
    vec3 q=normalize(p-vec3(0,0,-31));
    vec2 v=q.xy*5.+q.z*3.;
    float longitude=atan(q.z,q.x)+uTime*.045;
    vec2 globe=vec2(longitude,asin(q.y));
    float land=fbm(globe*3.)+.13*noise(globe*19.);
    float coast=smoothstep(.49,.53,land);
    float shore=(1.-smoothstep(.008,.045,abs(land-.51)))*(1.-coast);
    vec3 col=mix(vec3(.018,.088,.27),mix(vec3(.13,.31,.20),vec3(.42,.32,.18),smoothstep(.38,.67,fbm(globe*8.))),coast);
    col+=shore*vec3(.018,.15,.16);
    col=mix(col,vec3(.81,.86,.91),smoothstep(.84,.99,abs(q.y)+noise(globe*8.)*.12));
    if(mode(1.)&&uEarthReady) col=texture2D(uEarth,globeUV(q,uTime*.006)).rgb;
    // Cloud bands shear gently with latitude; only the underlying globe uses the Earth map.
    vec2 cloudUV=globe*vec2(3.0,5.2);
    cloudUV.x+=sin(q.y*12.)*.35+uTime*.022;
    float cloud=fbm(cloudUV)+.10*noise(v*9.);
    return mix(col,vec3(.79,.88,.95),smoothstep(.50,.80,cloud)*.82);
  }
  if(id>6.5)return vec3(.68,.16,.075)+.37*step(.85,fract(p.z*.3+uTime*.6));
  if(id>5.5){
    float flank=smoothstep(-.25,.65,n.y);
    float scales=materialBands(vec2(p.x*18.,p.y*23.),p.z*9.);
    return mix(vec3(.43,.63,.60),vec3(.10,.26,.35),flank)*(.90+.13*scales);
  }
  if(id>4.5){
    float clusters=fbm(p.xz*2.+p.y*.8);
    float leaf= noise(p.xz*17.+p.y*7.);
    vec3 shaded=vec3(.025,.087,.041);
    vec3 crown=vec3(.24,.40,.128);
    vec2 foliage=p.xz*5.4+p.y*vec2(3.1,-2.2);
    float leafShade=smoothstep(.27,.72,fbm(foliage));
    crown=mix(crown*.68,crown*1.28,leafShade);
    float veins=materialBands(foliage*2.8,uTime*.48);
    return mix(shaded,crown,clusters*.58+leaf*.18+max(n.y,0.)*.16)
      +smoothstep(.25,.90,veins)*pow(max(n.y,0.),2.)*vec3(.034,.063,.017);
  }
  if(id>3.5){
    vec3 wood=vec3(.23,.15,.083);
    if(mode(5.)&&uBarkReady){
      vec2 center=floor((p.xz+3.5)/7.)*7.;
      vec2 radial=p.xz-center;
      float angle=atan(radial.y,radial.x)/6.2831853;
      vec3 bark=texture2D(uBark,vec2(angle,p.y*.41)).rgb;
      wood=mix(wood,bark*vec3(.89,.78,.62),.78);
    }
    return wood;
  }
  if(id>1.5){
    if(mode(4.)){
      float tile= smoothstep(.12,.28,fract(p.z*3.9))*.75+.25;
      float grout=smoothstep(.05,.14,fract(p.y*5.))*.08;
      if(n.y>.29){
        vec3 roof=vec3(.49,.19,.13)*tile;
        if(uTerrainReady){
          vec3 clay=texture2D(uTerrain,vec2(p.z,p.y)*.72).rgb;
          roof=mix(roof,clay*vec3(1.,.78,.67),.76);
        }
        return roof;
      }
      return vec3(.72,.64,.48)*(.91+grout+texture*.13);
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
    vec2 current=footprint*.50+vec2(sin(uTime*.5),cos(uTime*.38));
    float caustics=1.-smoothstep(.03,.20,abs(sin(current.x+cos(current.y*1.4))+sin(current.y)));
    return sand+caustics*caustics*vec3(.13,.24,.19);
  }
  if(mode(2.)){
    float channel=abs(p.x-2.5*sin(p.z*.16)-1.3*sin(p.z*.36));
    float lava=(1.-smoothstep(.28,1.3,channel))*smoothstep(-52.,-33.,p.z);
    vec2 stream=vec2(p.x*1.8,p.z*.65+uTime*.85);
    float flow=fbm(stream);
    float crust=smoothstep(.54,.72,fbm(stream*2.5+vec2(flow*2.,0.)));
    flow=mix(flow,flow*.30,crust);
    vec3 rock=vec3(.13,.095,.08)*(.38+texture*1.32);
    if(uTerrainReady){
      vec3 stone=texture2D(uTerrain,footprint*.15+p.y*.06).rgb;
      rock=mix(rock,stone*vec3(.66,.51,.41),.76);
    }
    float slag=smoothstep(.51,.72,fbm(stream*2.1+vec2(sin(stream.y)*.8,0.)));
    float heat=lava*(1.-.84*slag);
    vec3 molten=mix(vec3(.56,.047,.008),vec3(2.1,.80,.11),flow);
    return mix(rock+lava*vec3(.13,.024,.003),molten,heat);
  }
  if(mode(3.)){
    float lane=abs(p.x);
    float dash=(1.-smoothstep(.032,.078,lane))*step(.52,fract(p.z*.31));
    float edge=1.-smoothstep(.024,.072,abs(lane-2.82));
    vec3 asphalt=vec3(.105,.13,.17)*(1.+texture*.4);
    if(uTerrainReady)asphalt=mix(asphalt,texture2D(uTerrain,footprint*.37).rgb*vec3(.63,.70,.80),.78);
    float joints=1.-smoothstep(.012,.052,abs(fract(p.z*.66)-.5));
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
    float road=abs(p.x);
    vec3 gravel=vec3(.28,.285,.25)*(.81+grain*.39);
    float rows=smoothstep(.36,.64,abs(sin(p.x*4.7+p.z*.23)));
    float bund=max(1.-smoothstep(.04,.12,abs(fract(p.x*.17)-.5)),
                   1.-smoothstep(.012,.046,abs(fract(p.z*.088)-.5)));
    vec3 water=vec3(.18,.26,.23)+noise(footprint*2.+uTime*.3)*vec3(.048,.067,.050);
    vec3 rice=vec3(.29,.40,.16)*(.83+texture*.48);
    float ripple=materialBands(vec2(p.z*14.,p.x*5.),uTime*.94);
    water+=vec3(.10,.16,.18)*smoothstep(.28,.87,ripple)*(.45+.55*smoothstep(.7,1.,n.y));
    float shoots=smoothstep(.25,.72,noise(p.xz*vec2(18.,8.)));
    vec3 field=mix(water,rice*(.66+.52*shoots),rows);
    field=mix(field,vec3(.34,.31,.19)*(1.+texture*.25),bund);
    return mix(gravel,field,smoothstep(1.38,1.65,road));
  }
  vec3 grass=mix(vec3(.10,.23,.087),vec3(.43,.50,.19),texture);
  if(mode(6.)){
    grass=mix(grass,vec3(.39,.42,.43),smoothstep(.42,.82,1.-n.y));
    grass=mix(grass,vec3(.75,.80,.82),smoothstep(12.,16.,p.y+texture*2.));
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
  if(mode(6.)){
    float sway=materialBands(vec2(p.x*.6+p.z*.9,p.z*.42),-uTime*1.15);
    float grassy=smoothstep(.63,.90,n.y)*(1.-smoothstep(7.,13.,p.y));
    meadow*=1.+grassy*.16*sway;
  }
  return meadow;
}

void main(){
  // Keep a useful horizontal field of view on narrow portrait screens.
  vec2 uv=(gl_FragCoord.xy-uSize*.5)/uSize.y;
  float aspect=uSize.x/uSize.y;
  if(mode(1.)){
    // Isotropic portrait framing keeps the Earth and Moon round.
    uv*=max(1.,1.05/aspect);
    uv.y-=.38*(1.-smoothstep(.55,1.15,aspect));
  }else{
    // Open the lens equally on both axes instead of stretching trees and buildings.
    uv*=max(1.,.83/aspect);
    uv.y+=.16*(1.-smoothstep(.55,1.05,aspect));
  }
  float t=uTime;
  vec3 origin=vec3(sin(t*.22)*.8,5.,12.+sin(t*.16)*1.7);
  if(mode(0.))origin.y=4.8;
  if(mode(1.))origin=vec3(sin(t*.19)*3.,1.4+sin(t*.24),4.);
  if(mode(2.))origin.y=7.;
  if(mode(3.))origin=vec3(2.2,3.1,12.+sin(t*.24)*2.);
  if(mode(4.))origin.y=3.6;
  if(mode(5.))origin=vec3(3.4+sin(t*.19),5.,8.);
  if(mode(6.))origin.y=5.4;
  vec3 target=vec3(0.,mode(6.)?5.:3.,-19.);
  if(mode(3.)){
    // Keep the crown in the upper part of the viewfinder and away from the title.
    float wide=smoothstep(.78,1.55,aspect);
    target=vec3(-.8,9.6,-39.);
    uv.x-=mix(.038,.32,wide);
    uv.y-=mix(.27,-.115,wide);
  }
  if(mode(2.))target=vec3(3.5,6.,-36.);
  if(mode(5.))target=vec3(4.2,4.1,-27.);
  vec3 forward=normalize(target-origin);
  vec3 right=normalize(cross(forward,vec3(0,1,0)));
  vec3 ray=normalize(forward+uv.x*right+uv.y*cross(right,forward));
  vec3 sky=atmosphere(ray);
  // A narrow sun-facing haze makes the horizon luminous without bleaching the foreground.
  if(!mode(0.)&&!mode(1.)){
    float scatter=exp(-abs(ray.y-.075)*9.)*pow(max(0.,dot(ray,normalize(vec3(-.60,.08,-.8)))),8.);
    sky+=scatter*(mode(2.)?vec3(.24,.085,.03):vec3(.22,.16,.095));
  }
  float depth=.3,id=0.;
  for(int i=0;i<70;i++){
    vec2 probe=scene(origin+ray*depth);
    if(probe.x<.035+depth*.00065){
      id=probe.y;
      if(mode(3.)&&id==3.){
        // Resolve the facade edges and spire without tightening the entire city march.
        for(int j=0;j<4;j++)depth+=max(0.,taipeiTower(origin+ray*depth-Taipei101))*.8;
      }
      break;
    }
    depth+=max(.045,probe.x*.83);
    if(depth>103.)break;
  }
  vec3 col=sky;
  if(id>0.){
    vec3 p=origin+ray*depth;
    bool landmark=mode(3.)&&id==3.;
    vec2 e=vec2(landmark?.028:.08,0);
    vec3 n=normalize(vec3(scene(p+e.xyy).x-scene(p-e.xyy).x,scene(p+e.yxy).x-scene(p-e.yxy).x,scene(p+e.yyx).x-scene(p-e.yyx).x));
    vec3 sun=normalize(mode(1.)?vec3(-.66,.40,.57):vec3(-.45,.62,-.64));
    float diffuse=max(0.,dot(n,sun));
    bool vehicle=mode(3.)&&(id==7.||id==8.||id>=12.);
    vec3 mat;
    if(landmark)mat=towerGlass(p,n,ray,depth);
    else if(vehicle)mat=cityVehicle(p,id,n,ray);
    else if(mode(3.)&&id==2.)mat=cityFacade(p,n,ray,depth);
    else if(mode(3.)&&id==11.){
      vec2 tiles=abs(fract(p.xz*vec2(2.1,1.43))-.5);
      float seam=smoothstep(.444,.5,max(tiles.x,tiles.y));
      float curb=1.-smoothstep(.01,.085,abs(abs(p.x)-2.94));
      mat=mix(vec3(.29,.276,.248)*(1.-.24*seam),vec3(.45,.43,.36),curb*.62);
    }
    else mat=surface(p,id,n);
    float ambient=mode(1.)?.09:landmark?.76:vehicle?.70:mode(3.)?.54:.41;
    vec3 bounce=mix(vec3(.73,.80,.92),vec3(1.,.96,.88),clamp(n.y,0.,1.));
    vec3 light=mode(0.)?vec3(.63,.90,1.):mode(2.)?vec3(1.,.80,.59):vec3(1.,.93,.82);
    float shade=1.;
    if(!mode(1.) && diffuse>0.){
      for(int j=0;j<4;j++){
        float d=.24+float(j)*.54;
        shade=min(shade,clamp(scene(p+n*.09+sun*d).x*6./d,.22,1.));
      }
    }
    float glint=pow(max(0.,dot(reflect(-sun,n),-ray)),28.);
    col=mat*(ambient*bounce+.80*diffuse*shade*light);
    if(mode(0.)||mode(4.)||vehicle)col+=glint*shade*light*.11;
    if(mode(3.)&&id<1.5&&abs(p.x)<3.02){
      float damp=smoothstep(.43,.70,fbm(p.xz*.42));
      col+=glint*light*damp*.19;
    }
    if(mode(0.))col*=vec3(.52,.82,.91);
    if(mode(2.))col+=max(mat-vec3(.45),0.)*.52;
    if(mode(1.) && id>7.5 && id<8.5){
      float limb=pow(1.-clamp(dot(n,-ray),0.,1.),3.);
      col+=limb*vec3(.068,.25,.54)*(.12+.88*diffuse);
      float ocean=smoothstep(.018,.13,mat.b-max(mat.r,mat.g));
      col+=pow(max(0.,dot(reflect(-sun,n),-ray)),48.)*ocean*vec3(.28,.41,.48);
    }
    float fog=mode(1.)?0.:1.-exp(-depth*(mode(0.)?.040:mode(5.)?.023:landmark?.006:.012));
    vec3 haze=mode(1.)?sky:mix(sky,atmosphere(normalize(vec3(ray.x,.08,ray.z))),.48);
    col=mix(col,haze,fog);
    if(mode(1.)){
      // Analytic coverage at the spherical limb; WebGL MSAA only sees the fullscreen triangle.
      vec3 center=id>8.5?vec3(15.+sin(t*.2),7.,-37.):vec3(0.,0.,-31.);
      vec3 offset=center-origin;
      float along=dot(offset,ray);
      float rim=length(offset-along*ray)-(id>8.5?2.7:10.5);
      float pixel=along/uSize.y*max(1.,1.05/aspect);
      col=mix(sky,col,1.-smoothstep(-pixel*.75,pixel*.35,rim));
    }
  }
  if(mode(0.)||mode(2.)||mode(5.)){
    vec2 particle=uv*vec2(87.,67.)+vec2(t*.7,-t*1.7);
    float mote=step(.92,hash(floor(particle)))*(1.-smoothstep(.07,.21,length(fract(particle)-.5)));
    col+=mote*(mode(2.)?vec3(.52,.16,.034):vec3(.11,.19,.17));
  }
  col*=1.-min(.38,dot(uv,uv)*.16);
  col=max(col,0.);
  col=col/(1.+.18*col);
  gl_FragColor=vec4(pow(col,vec3(.87)),1.);
}
