const geometryShader = `#version 300 es
precision highp float;
in vec3 position,normal; in vec2 uv;
uniform vec3 localScale,offset,pivot,tilt;
uniform float yaw,fruitY,aspect,zoom,pitch,lightPass,movable,mat;
uniform vec4 marks[8];

out vec3 world,N,local;out vec2 tex;out vec4 sunClip;
vec3 rotateY(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);}
vec3 rotateX(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z);}
vec3 rotateZ(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(c*p.x-s*p.y,s*p.x+c*p.y,p.z);}
vec3 rotatePiece(vec3 p){return rotateZ(rotateX(p,tilt.x),tilt.z);}
const vec3 L=vec3(-.5433,.7282,.4172);
vec4 sunlight(vec3 p){vec3 r=normalize(cross(vec3(0,1,0),L)),u=cross(L,r);return vec4(dot(p,r)/2.7,dot(p,u)/2.7,-dot(p,L)/4.,1);}
uniform highp sampler3D bodyField;
uniform highp sampler3D clayRelief;
uniform float reliefSize;
vec3 warp(vec3 p){
 vec3 uv=(clamp(p/2.6+.5,0.,1.)*7.+.5)/8.;
 vec3 shift=texture(bodyField,uv).xyz;
 if(reliefSize>1.){
  vec3 coord=(clamp(p/2.6+.5,0.,1.)*(reliefSize-1.)+.5)/reliefSize;
  shift+=p/max(length(p),.001)*texture(clayRelief,coord).r;
 }
 return shift;
}
void main(){
 local=position;tex=uv;
 vec3 p=rotatePiece((position-pivot)*localScale)+pivot+offset;
 vec3 n=rotatePiece(normal/max(localScale,vec3(.005)));
 if(movable>.5){
  if(movable<1.5){
   vec3 u=warp(p);
   mat3 J=mat3(vec3(1,0,0)+(warp(p+vec3(.025,0,0))-u)/.025,
               vec3(0,1,0)+(warp(p+vec3(0,.025,0))-u)/.025,
               vec3(0,0,1)+(warp(p+vec3(0,0,.025))-u)/.025);
   n=cross(J[1],J[2])*n.x+cross(J[2],J[0])*n.y+cross(J[0],J[1])*n.z;
   p+=u;
  }
  p=rotateY(p,yaw);n=rotateY(n,yaw);p.y+=fruitY;
 }
 world=p;N=normalize(n);sunClip=sunlight(p);
 vec3 view=rotateX(p-vec3(0,-.20,0),pitch);
 gl_Position=lightPass>.5?sunClip:vec4(view.x/(zoom*aspect),view.y/zoom,-view.z/8.,1);
}`;
const materialShader = `#version 300 es
precision highp float;
in vec3 world,N,local;in vec2 tex;in vec4 sunClip;
uniform sampler2D depthMap,grain,underGlass,gelMap,clayMap;
uniform vec3 shellTint,coreTint;
uniform vec4 marks[8];
uniform float mat,shape,pitch,seed,foam,coreKind,customTint,thinWax;
uniform vec4 foldStart[8],foldEnd[8];
uniform float foldWork[8];
out vec4 outColor;
const vec3 lightDir=vec3(-.5433,.7282,.4172);
float noise3(vec3 p){
 return (texture(grain,p.xy*.057+p.z*.011).r+texture(grain,p.yz*.063+p.x*.031).g+texture(grain,p.xz*.053).b)/3.;
}
// Sparse cells produce embedded bubbles or pores fixed in the material's coordinates.
vec2 inclusions(vec2 uv,float density,float scale){
 vec2 g=uv*scale,cell=floor(g),f=fract(g);
 float key=dot(cell,vec2(47.13,83.61))+seed;
 vec2 center=.24+.52*fract(sin(key+vec2(3.7,7.3))*4371.21);
 vec2 d=f-center;float radius=.055+.105*fract(sin(key+15.)*941.5);
 float enabled=step(1.-density,fract(sin(key)*6871.3));
 float dist=length(d)/radius,aa=max(.16,fwidth(dist));
 float bubble=enabled*(1.-smoothstep(1.-aa,1.+aa,dist));
 return vec2(bubble,bubble*smoothstep(-.35,.72,dot(d,vec2(-.62,.78))/radius));
}
float softbox(vec2 p,vec2 halfSize,float feather){
 vec2 q=abs(p)-halfSize;
 float d=length(max(q,0.))+min(max(q.x,q.y),0.);
 return 1.-smoothstep(-feather,feather,d);
}
// Oil-clay has a diffuse body and a smoother binder at compressed contact patches.
// Evaluate each print in the rest-space tangent plane so it stretches with the clay.
vec2 fingerTexture(vec3 p){
 float relief=0.,polish=0.;
 for(int i=0;i<8;i++){
  if(marks[i].w<=.001)continue;
  vec3 normal=normalize(marks[i].xyz),d=p-marks[i].xyz;
  vec3 u=normalize(cross(abs(normal.y)<.9?vec3(0,1,0):vec3(1,0,0),normal));
  vec2 q=vec2(dot(d,u),dot(d,cross(normal,u)));
  float mask=(1.-smoothstep(.11,.29,length(q*vec2(1.23,.90))))*
              (1.-smoothstep(.10,.25,abs(dot(d,normal))))*smoothstep(.015,.11,marks[i].w);
  q.x+=.046+.24*q.y*q.y;q.y+=.16+.018*sin(11.*q.x+seed);
  float phase=length(q*vec2(1.14,.82))*246.+1.1*sin(8.*q.x+3.*q.y);
  float ridge=cos(phase)*exp(-.24*pow(fwidth(phase),2.));
  relief+=.00056*mask*ridge;polish=max(polish,mask);
 }
 return vec2(clamp(relief,-.00062,.00062),polish);
}
float shade(){
 vec3 q=sunClip.xyz*.5+.5;
 if(any(lessThan(q,vec3(0)))||any(greaterThan(q,vec3(1))))return 1.;
 float lit=0.;float bias=max(.0014,.003*(1.-max(0.,dot(normalize(N),lightDir))));
 for(int i=0;i<16;i++){
 float a=float(i)*2.39996;vec2 tap=vec2(cos(a),sin(a))*sqrt((float(i)+.5)/16.);
 float d=texture(depthMap,q.xy+tap*(mat>3.5 && mat<4.5?.010:.0034)).r;lit+=step(q.z-bias,d);}
 return .45+.55*lit/16.;
}
void main(){
 vec3 n=normalize(N),view=vec3(0,sin(pitch),cos(pitch)),p=local;
 float micro=noise3(p*10.+seed),cloud=noise3(p*.43+seed);
 vec3 base;float rough=.53,coat=.15,scatter=.0,relief=0.;
 if(mat<.5){
  scatter=.16;
  if(shape<.5){
   float blush=smoothstep(-.64,.88,p.x*.67+p.y*.24+p.z*.32+sin(4.*p.x-2.*p.y)*.18+(cloud-.5)*.84);
   float streak=sin(p.x*66.+p.z*18.+sin(9.*p.y)*1.7);
   blush=clamp(blush+.055*streak*blush+(micro-.5)*.32,0.,1.);
   base=mix(vec3(1.,.82,.57),vec3(.89,.32,.35),blush);
   base=mix(base,vec3(.78,.33,.28),smoothstep(.68,.82,micro)*.28);
   rough=.40;coat=.29;relief=(micro-.5)*.00058;
  }else if(shape<1.5){
   vec3 d=normalize(p);float latitude=acos(clamp(d.y,-1.,1.))/3.14159;
   float row=floor(latitude*12.),cnt=max(6.,floor(28.*sin((row+.5)/12.*3.14159)));
   vec2 cell=vec2(fract((atan(d.z,d.x)/6.28318+.5)*cnt+mod(row,2.)*.5)-.5,fract(latitude*12.)-.5);
   float pit=exp(-dot(cell*vec2(5.,4.),cell*vec2(5.,4.)));
   float pip=1.-smoothstep(.48,1.,length((cell-vec2(-.012,.026))*vec2(9.,5.9)));
   base=mix(vec3(.70,.095,.14),vec3(.98,.29,.19),clamp(.46+.29*p.y+.23*p.x+(cloud-.5)*.8,0.,1.));
   base=mix(base*.99,base*.61,pit);base=mix(base,vec3(.96,.71,.37),pip);
   rough=.32;coat=.49;relief=-.017*pit+.008*pip+(micro-.5)*.001;
  }else if(shape>4.5){
   base=shellTint;rough=.43;coat=.27;scatter=.19;
   if(shape<5.5){
    vec2 ring=vec2(p.y/.79,p.z/.84);
    float longitude=atan(ring.x,ring.y);
    float stripe=cos(10.*longitude+1.25*sin(4.*p.x+seed)+.48*sin(11.*p.x-3.*longitude)+.80*(cloud-.5));
    float rind=smoothstep(.02,.65,stripe)*smoothstep(.04,.30,length(ring));
    base=mix(base,base*vec3(.29,.48,.35),rind*.88)*(1.+.11*(micro-.5));
    relief=(micro-.5)*.001;
   }else if(shape<6.5){
    float ribbon=cos(3.*atan(p.z/.55,p.y/.51)+5.*p.x);
    float stripe=smoothstep(.05,.75,ribbon)*smoothstep(.03,.20,length(p.yz));
    base=mix(base,base*vec3(.86,.62,.52),.62*stripe);
    coat=.32;relief=-.0014*stripe;
   }else if(shape<7.5){
    float rim=smoothstep(.42,1.,length(p.xy));
    base=mix(base,mix(base,vec3(1.,.96,.82),.38),rim);relief=(micro-.5)*.0005;
   }else if(shape<8.5){
    float radius=length(p.xy),petal=.5+.5*cos(5.*(atan(p.y,p.x)-1.5708));
    base*=1.-.19*pow(1.-petal,3.)*smoothstep(.13,.55,radius);
    base=mix(base,mix(base,vec3(1.,.90,.89),.48),petal*smoothstep(.12,.75,radius));
    base=mix(base,vec3(.97,.78,.46),1.-smoothstep(.12,.18,radius));rough=.55;
   }else if(shape<9.5){
    float flute=cos(10.*atan(p.z,p.x));
    float caramel=smoothstep(.46,.55,p.y+.025*flute+.018*(cloud-.5));
    base=mix(base*(.96+.04*flute),base*vec3(.62,.37,.19),caramel);
    coat=mix(.21,.46,caramel);rough=mix(.49,.33,caramel);
   }else if(shape<10.5){
    float angle=atan(p.x,p.y/.90+.99);
    float rib=.5+.5*cos(18.*angle);
    float band=.5+.5*cos(42.*length(vec2(p.x,p.y+.88))+1.8*cloud);
    base=mix(base*.81,mix(base,vec3(1.,.93,.86),.33),rib)*(.96+.04*band);
    coat=.32;relief=.0014*band;
   }else if(shape<11.5){
    float pores=smoothstep(.52,.83,noise3(p*72.+seed));
    base*=1.-.12*pores;
    base=mix(base,base*vec3(.77,.83,.59),smoothstep(.90,1.13,abs(p.x)));
    relief=-.0018*pores;rough=.53;
   }else if(shape<12.5){
    p.x=.08+(p.x-.27)/(p.x<.27?1.07:.82);
    vec3 gold=vec3(.88,.66,.34),iron=base*.53,glass=vec3(.99,.84,.56);
    float side=smoothstep(.10,.23,abs(p.z));
    float coach=smoothstep(.05,.20,p.x);
    float waist=1.-smoothstep(.009,.018,abs(p.y+.07));
    float panel=1.-smoothstep(.012,.021,abs(p.y-.30));
    base=mix(base,iron,smoothstep(.29,.37,p.y));
    base=mix(base,base*vec3(.94,.52,.55),side*coach*(1.-smoothstep(-.10,-.06,p.y)));
    base=mix(base,gold,max(waist,panel*coach)*side);
    // Brass-framed, lit carriage windows and the cab's single window.
    vec2 window=vec2(mod(p.x-.18,.23)-.115,p.y-.15);
    if(p.x<.10)window=vec2(p.x+.23,p.y-.15);
    float windows=side*(step(.18,p.x)*(1.-step(1.12,p.x))+step(-.40,p.x)*(1.-step(-.08,p.x)));
    base=mix(base,gold,windows*softbox(window,vec2(.080,.095),.008));
    base=mix(base,mix(glass,vec3(.58,.75,.83),smoothstep(-.07,.09,window.y)*.46),
             windows*softbox(window,vec2(.061,.074),.006));
    // Boiler bands, swept side piping and brass wheel rims.
    float bands=min(abs(p.x+.92),abs(p.x+.56));
    base=mix(base,gold,(1.-smoothstep(.010,.021,bands))*smoothstep(-.14,-.04,p.y));
    float piping=abs(p.y-(.045+.09*cos((p.x+.90)*6.4)));
    base=mix(base,gold,(1.-smoothstep(.009,.022,piping))*side*(1.-smoothstep(-.48,-.40,p.x)));
    // Swept silver vanes flank the medallion on the Express's engine.
    vec2 wing=vec2((p.x+.98)/.48,(p.y+.06)/.22);
    float vanes=0.;
    for(int i=0;i<3;i++){
     float f=float(i),u=clamp(wing.x,0.,1.);
     float line=.08+(.34+.26*f)*u+.19*sin(u*3.14159);
     float width=(.083-.018*f)*sin(u*3.14159);
     vanes=max(vanes,(1.-smoothstep(width,width+.035,abs(wing.y-line)))*step(.02,wing.x)*step(wing.x,1.-.08*f));
    }
    base=mix(base,vec3(.84,.82,.72),side*vanes);
    vec2 crest=abs(p.xy-vec2(-.98,-.04));
    float star=pow(crest.x/.060,.67)+pow(crest.y/.095,.67);
    base=mix(base,gold,side*(1.-smoothstep(.87,1.02,star)));
    for(int i=0;i<4;i++){
     float at=i==0?-.90:i==1?-.51:i==2?.37:.91;
     vec2 hub=p.xy-vec2(at,-.235);float r=length(hub);
     base=mix(base,iron,side*(1.-smoothstep(.108,.122,r)));
     float spoke=(1.-smoothstep(.15,.48,abs(sin(6.*atan(hub.y,hub.x)))))*.55;
     float wheel=max(1.-smoothstep(.012,.022,abs(r-.092)),max(1.-smoothstep(.018,.030,r),spoke*(1.-smoothstep(.080,.091,r))));
     base=mix(base,gold,side*wheel);
    }
    float front=1.-smoothstep(-1.16,-.99,p.x);
    float pilot=front*(1.-smoothstep(-.12,-.033,p.y));
    float rail=abs(abs(p.z)-(.10+.39*clamp(p.x+1.50,0.,.65)));
    base=mix(base,vec3(.52,.54,.58),pilot*.66);
    base=mix(base,gold,pilot*(1.-smoothstep(.012,.027,rail)));
    base=mix(base,iron,pilot*(1.-smoothstep(.008,.017,abs(mod(p.z+.028,.056)-.028)))*.78);
    vec2 door=p.xy-vec2(.164,.055);
    float doorSeam=softbox(door,vec2(.047,.187),.004)-softbox(door,vec2(.040,.178),.004);
    base=mix(base,iron,doorSeam*side);
    base=mix(base,gold,side*softbox(door-vec2(.022,-.025),vec2(.009,.023),.004));
    float roof=coach*smoothstep(.28,.37,p.y);
    float rivet=length(vec2(mod(p.x+.041,.082)-.041,abs(p.z)-.18));
    base=mix(base,mix(gold,iron,.38),roof*(1.-smoothstep(.009,.016,rivet)));
    float vent=softbox(vec2(p.x-.69,p.z),vec2(.22,.092),.010);
    base=mix(base,iron*.70,roof*vent);
    float louvre=abs(mod(p.x,.048)-.024);
    base=mix(base,vec3(.49,.51,.53),roof*vent*(1.-smoothstep(.004,.010,louvre)));
    if(tex.y>1.5){
     if(tex.y<2.5)base=iron;
     else if(tex.y<3.5)base=gold;
     else if(tex.y<4.5){
      float wheelX=p.x<-.70?-.90:p.x<0.?-.51:p.x<.65?.37:.91;
      float spokes=abs(sin(6.*atan(p.y+.232,p.x-wheelX)));
      base=mix(iron,gold*.75,1.-smoothstep(.19,.46,spokes));
     }else if(tex.y<5.5)base=vec3(.62,.63,.67);
     else if(tex.y<6.5){
      vec2 q=(p.zy-vec2(0.,.125))/.219;
      float h=clamp((q.y+.86)/1.63,0.,1.);
      float width=.67*sin(1.94*h)*smoothstep(0.,.32,h);
      float edge=max(abs(q.x)-width,q.y-.78+.55*abs(q.x));
      float shield=(1.-smoothstep(-.008,.012,edge))*smoothstep(-.87,-.82,q.y);
      float facet=q.x+.25*h-.65*h*h;
      vec3 silver=mix(vec3(.53,.53,.63),vec3(.92,.91,.88),smoothstep(-.025,.018,facet));
      silver*=1.-.38*exp(-abs(q.x+.78*h-.20*h*h)*29.);
      base=mix(vec3(.16,.14,.22),silver,shield);
      float glyph=abs(mod(atan(q.y,q.x)+.105,.21)-.105);
      base=mix(base,gold,(1.-smoothstep(.018,.048,glyph))*(1.-smoothstep(.03,.08,abs(length(q)-.91))));
     }else base=vec3(1.,.96,.80);
    }
    coat=.45;rough=.36;
   }else if(shape<13.5){
    float speck=smoothstep(.64,.82,noise3(p*67.+seed));
    base*=1.-.24*speck;rough=.60;relief=-.0008*speck;
   }else if(shape<14.5){
    float rim=smoothstep(.78,.95,length(p.xz)),azimuth=atan(p.x,p.z);
    float port=smoothstep(.55,.90,cos(12.*azimuth))*rim*(1.-smoothstep(.035,.10,abs(p.y)));
    base=mix(base,mix(base,vec3(.27,.29,.50),.61),rim);
    base=mix(base,vec3(1.,.82,.53),port);
    base=mix(base,mix(base,vec3(.69,.94,.97),.55),smoothstep(.24,.43,p.y));coat=.42;
   }else if(shape<15.5){
    float nori=(1.-smoothstep(.29,.32,abs(p.x)))*(1.-smoothstep(.03,.055,p.y));
    float grain=noise3(p*59.);
    base=mix(base*(.94+.10*grain),vec3(.12,.21,.15)*(.78+.40*grain),nori);rough=.57;
   }else if(shape<16.5){
    float seam=1.-smoothstep(.10,.15,abs(p.y));
    base=mix(base*(.93+.12*micro),vec3(.99,.89,.74),seam);
    relief=(noise3(p*52.)-.5)*.004*(1.-seam);rough=.53;
   }else if(shape<17.5){
    float pleat=.5+.5*cos(p.x*22.);
    base=mix(base,mix(base,vec3(1.,.98,.90),.5),pleat*smoothstep(.15,.70,p.y));coat=.40;
   }else if(shape<18.5){
    float lattice=smoothstep(.38,.87,max(cos(p.x*18.),cos(p.z*18.)));
    base*=mix(vec3(.67,.45,.28),vec3(1.,.95,.84),lattice);relief=.006*lattice;
   }else if(shape<19.5){
    float hue=atan(p.z,p.x)/6.28318+.58*p.y+.19*(1.-abs(dot(n,view)))+seed*.03;
    base=.64+.30*cos(6.28318*(hue+vec3(0.,.667,.333)));coat=.62;rough=.27;
   }else if(shape<20.5){
    float groove=smoothstep(.25,1.,cos(9.*atan(p.z,p.x)))*smoothstep(.05,.55,length(p.xz));
    base*=1.-.19*groove+.06*(cloud-.5);rough=.50;relief=-.003*groove;
   }else if(shape<21.5){
    float crust=1.-smoothstep(.67,.94,abs(n.z));
    float pore=smoothstep(.62,.80,noise3(p*52.+seed));
    base=mix(mix(base,vec3(1.,.96,.83),.42),base*vec3(.74,.53,.38),crust);
    base*=1.-.16*pore;rough=.60;relief=-.003*pore;
   }else if(shape<22.5){
    float ribbon=smoothstep(.64,.91,cos(29.*(p.y+.33*p.x+.055*sin(4.*p.x))))*smoothstep(.32,.67,abs(n.z));
    base=mix(base,mix(base,vec3(1.,.85,.79),.42),ribbon);coat=.52;rough=.31;relief=.003*ribbon;
   }else{
    float flute=.5+.5*cos(32.*atan(p.x/.68,1.20+p.y));
    float toast=.26*(1.-abs(n.z))+.22*flute*smoothstep(.03,.34,p.z);
    base*=vec3(1.,1.-.62*toast,1.-toast);rough=.54;relief=.002*flute;
   }
  }else if(shape>3.5){
   float dip=clamp(.45-.38*p.y+.16*p.x+.14*(cloud-.5),0.,1.);
   base=mix(shellTint,mix(shellTint,vec3(1.,.94,.86),.29),dip);
   rough=.58;coat=.18;scatter=.25;relief=(micro-.5)*.00022;
   if(thinWax>.5 && p.z>.45 && tex.y>=0.){
    vec2 q=vec2(abs(p.x)-.205,p.y-.16);
    float eye=1.-smoothstep(.86,1.06,length(q/vec2(.027,.039)));
    float muzzle=1.-smoothstep(.78,1.06,length((p.xy-vec2(0,.067))/vec2(.108,.060)));
    float nose=1.-smoothstep(.78,1.1,length((p.xy-vec2(0,.082))/vec2(.028,.016)));
    vec2 cheek=(q-vec2(.117,-.09))/vec2(.078,.043);
    base=mix(base,vec3(.94,.64,.62),.36*exp(-dot(cheek,cheek)));
    base=mix(base,vec3(.74,.84,.82),.73*muzzle);
    base=mix(base,vec3(.22,.20,.19),max(eye,nose));
   }
  }else if(shape>2.5){
   float swirl=sin(p.x*5.+p.y*7.+cos(p.z*9.+p.x*3.)+cloud*3.);
   base=mix(vec3(.52,.66,.86),vec3(.93,.87,.91),smoothstep(-.66,.86,swirl));rough=.40;coat=.26;
  }else{
   float band=.5+.5*cos(p.x*24.+6.*p.y+sin(p.y*5.+p.z*3.)*1.2+.68*sin(p.z*7.+p.x*5.));
   float ridge=smoothstep(.77,.99,band);
   base=mix(vec3(.38,.22,.155),vec3(.265,.124,.086),ridge)*(1.+(micro-.5)*.24);
   rough=mix(.54,.28,ridge);coat=.24;relief=.012*ridge;
  }
  if(shape<3.5 && shellTint.x>=0.){
   float lightness=dot(base,vec3(.28,.55,.17));
   base=mix(shellTint*.62,mix(shellTint,vec3(1.),.30),lightness);
  }
  if(tex.y< -1.){
   float fleck=noise3(p*5.2+seed);
   vec3 biscuit=mix(base*.70,vec3(.96,.83,.62),.38+.15*fleck);
   float crust=1.-smoothstep(.04,.32,tex.x);
   base=shape>3.5?mix(base,vec3(1.,.955,.877),.46-.18*crust):mix(biscuit,base*.80,crust)*(.84+.29*fleck);
   rough=.78;coat=.07;relief=(fleck-.5)*.0008;
  }
 }else if(mat<1.5){
   vec3 pigment=shape<.5?vec3(.99,.68,.58):shape<1.5?vec3(.89,.32,.44):shape<2.5?vec3(.69,.44,.32):vec3(.64,.50,.79);
   if(coreKind==2.)pigment=vec3(.81,.59,.73);
   if(foam>.5)pigment=vec3(.98,.87,.76);
   if(coreKind==4.)pigment=vec3(.31,.58,.88);
   if(customTint>.5 || shape>4.5 || (shape>3.5 && coreKind==2.))pigment=coreTint;
   vec2 uv=p.xy+vec2(.36*p.z,.17*p.z);
   if(coreKind<1.5){
    float layer=.44+.36*cloud+.14*sin(5.*p.y+2.5*p.x+cloud*2.);
    base=mix(coreTint,vec3(1.,.965,.92),.27+.22*layer);
    rough=.36;coat=.38;scatter=.20;relief=(cloud-.5)*.0013;
   }else if(coreKind<2.5){
    vec2 printDetail=fingerTexture(p);
    // Project the two baked height scales in undeformed toy space.
    vec3 weights=pow(abs(normalize(p+vec3(.0001))),vec3(5.));
    weights/=dot(weights,vec3(1.));
    vec3 samplePos=p*.52+vec3(seed*.19,seed*.07,seed*.13);
    vec2 stamp=texture(clayMap,samplePos.yz+.37).ra*weights.x
              +texture(clayMap,samplePos.zx+.71).ra*weights.y
              +texture(clayMap,samplePos.xy).ra*weights.z;
    float bruise=clamp((.5-stamp.y)*6.,0.,1.);
    float polish=max(bruise*.5,printDetail.y);
    base=pigment*(.992+.045*(cloud-.5)-.039*bruise);
    rough=mix(.72,.43,polish);coat=.20+.21*polish;scatter=.15;
    float handled=.098*(stamp.y-.5)+.013*(stamp.x-stamp.y);
    if(shape>3.5 && shape<4.5 && coreKind==2.){
     float ribbon=.5+.5*sin(6.*p.y+3.*p.z+1.7*sin(4.*p.x+p.z));
     base=mix(base,mix(pigment,vec3(1.,.96,.90),.31),.13+.45*ribbon);
     handled*=.55;coat*=.65;
    }
    relief=handled*(1.-.85*printDetail.y)+printDetail.x+.00050*(micro-.5);
   }else{
    vec3 weights=pow(abs(normalize(p+vec3(.0001))),vec3(3.));weights/=dot(weights,vec3(1.));
    float fibers=dot(weights,vec3(texture(gelMap,p.yz*.55+.37).g,texture(gelMap,p.xz*.55+.53).g,texture(gelMap,p.xy*.55+.43).g));
    base=pigment*(.88+.18*fibers);relief=(fibers-.69)*.009;
    if(foam>.5){
     vec2 pores=inclusions(uv,.82,34.);base*=1.-.24*pores.x;relief+=.0011*(pores.y-pores.x);
     rough=.71;coat=.20;
    }else{
     float stria=sin(uv.x*36.+4.*sin(uv.y*6.+p.z)+3.*cloud);
     base=mix(base*.82,mix(base,vec3(1.),.2),.5+.5*stria);rough=.13;coat=.98;scatter=.23;
    }
   }
   // Folded wet veins stretch along the stroke; more passes break the shell flecks finer.
   vec3 crumb=shellTint.x>=0.?shellTint:(shape<.5?vec3(.93,.39,.33):shape<1.5?vec3(.85,.15,.20):shape<2.5?vec3(.40,.22,.14):vec3(.62,.70,.87));
   for(int i=0;i<8;i++){
    if(foldWork[i]<=0.)continue;
    vec3 a=foldStart[i].xyz,d=foldEnd[i].xyz-a;
    float t=clamp(dot(p-a,d)/max(dot(d,d),.0001),0.,1.);
    vec3 v=p-a-t*d;
    float mask=exp(-dot(v,v)/.042);
    if(mask<.014)continue;
    float work=foldWork[i],wax=foldStart[i].w,bits=foldEnd[i].w;
    vec3 u=normalize(cross(normalize(a+vec3(.0001)),normalize(d+vec3(.0001,.0003,.0002)))+vec3(.0001));
    float phase=dot(v,u)*(52.+min(work,5.)*5.)+2.9*sin(t*5.4+p.y*5.+seed)+5.*cloud;
    float band=mix(smoothstep(-.45,.72,sin(phase)),.48,clamp(work*.09,0.,.7));
    float stain=mask*wax*(.19+.70*band);
    vec2 flakes=inclusions(vec2(dot(p,u),dot(p,normalize(d+vec3(.01))))+float(i),.64,11.+min(work,5.)*2.);
    float chip=mask*bits*flakes.x;
    base=mix(base,coreTint.x>=0.?coreTint:crumb,stain);
    base=mix(base,crumb,chip*.88);
    rough=mix(rough,.34,stain);coat+=.35*stain;
    relief+=.0017*stain*sin(phase)+.0027*chip;
   }
 }else if(mat>4.5 && mat<5.5){
   base=coreTint;rough=.27;coat=.69;
 }else if(mat<2.5){
   float spine=exp(-abs(tex.y-.5)*120.);
   float veins=pow(max(0.,cos((tex.x*13.-abs(tex.y-.5)*2.7)*6.283)),12.);
   base=mix(vec3(.21,.33,.126),vec3(.43,.53,.20),clamp(.15+.54*tex.y+.34*cloud,0.,1.));
   base=mix(base,vec3(.68,.68,.36),spine*.6+veins*.19);rough=.39;coat=.22;relief=.0018*veins;
 }else if(mat<3.5){
   base=mix(vec3(.245,.145,.07),vec3(.43,.30,.16),cloud+.13*sin(tex.x*98.));rough=.78;
 }else{
   base=mat<4.5?vec3(.91,.885,.815):vec3(.969,.958,.926);
   base+=vec3((micro-.5)*.021);rough=.82;coat=.035;
 }
 vec3 dx=dFdx(world),dy=dFdy(world);
 vec3 r1=cross(dy,n),r2=cross(n,dx);
 float det=dot(dx,r1);
 if(abs(det)>.00000001)n=normalize(n-sign(det)*(dFdx(relief)*r1+dFdy(relief)*r2)/abs(det));
 float nl=max(0.,dot(n,lightDir)),vis=shade();
 vec3 h=normalize(lightDir+view);float nh=max(0.,dot(n,h)),nv=max(.01,dot(n,view));
 float gloss=pow(nh,mix(145.,12.,rough))*coat*.57;
 vec3 reflected=reflect(-view,n);
 float strip=pow(max(0.,dot(reflected,normalize(vec3(.74,.43,.54)))),mix(89.,14.,rough));
 float rim=pow(1.-nv,3.)*scatter;
 float bounce=.58+.12*n.y+.08*max(0.,-n.x);
 float shadowContact=mat>3.5 && mat<4.5?1.-.29*exp(-dot(world.xz,world.xz)*2.8):1.;
 vec3 color=base*(bounce+.36*nl*vis)*shadowContact+vec3(1.,.91,.80)*(gloss*vis+rim*.35)+vec3(.98,.96,.89)*strip*coat*.25;
 if(mat>.5 && mat<1.5 && coreKind<2.5){
  float wrapped=.60+.40*max(0.,(dot(n,lightDir)+.44)/1.44);
  color=base*(.18+.82*wrapped)*(.88+.12*vis);
  color+=vec3(1.,.96,.91)*coat*(.23*pow(nh,12.)+.32*pow(nh,mix(70.,24.,rough)));
 }
 if(mat>4.5 && mat<5.5){
  float depth=max(.001,tex.x),hot=tex.y<.5?1.:clamp(tex.y-1.,0.,1.);
  vec2 screen=gl_FragCoord.xy/vec2(textureSize(underGlass,0));
  vec2 slope=vec2(n.x,n.y*cos(pitch)-n.z*sin(pitch));
  float path=depth/max(.32,nv);
  vec2 refractOffset=slope*min(.017,path*.14)*(.35+.65*hot);
  vec4 ground=texture(underGlass,clamp(screen+refractOffset,vec2(.001),vec2(.999)));
  vec3 behind=mix(vec3(.973,.965,.937),ground.rgb,ground.a);
  // Transmit the plate or shell through thin wax. Crystallising wax scatters
  // more light as it cools; keep the pigment hue in thicker sections.
  vec3 pigment=mix(clamp(base,0.,1.),vec3(1.,.97,.92),.18);
  vec3 transmission=exp(-path*(.6+9.*(1.-pigment)));
  float haze=1.-exp(-path*mix(27.,6.5,hot));
  float wrap=clamp((dot(n,lightDir)+.30)/1.30,0.,1.);
  vec3 scatterColor=mix(pigment,vec3(1.,.967,.914),mix(.49,.24,hot));
  color=mix(behind*transmission,scatterColor*(.80+.24*wrap)*(.95+.05*vis),haze);
  float fresnel=.033+.73*pow(1.-nv,4.);
  float ribbon=softbox(reflected.xy-vec2(-.38,.57),vec2(.38,.055),mix(.17,.052,hot));
  float fill=softbox(reflected.xy-vec2(.56,.34),vec2(.10,.29),.12);
  color=mix(color,vec3(1.,.985,.95),fresnel*(.48+.52*hot));
  color+=vec3(1.,.98,.94)*((.09+.34*hot)*(ribbon+.48*fill)+(.12+.20*hot)*pow(nh,52.));
  outColor=vec4(color,1.);return;
 }
 if(mat>5.5){
 float a=1.-smoothstep(1.6,3.2,length(world.xz));outColor=vec4(color,a);
 }else outColor=vec4(color,1.);
}`;
function shaderProgram(gl,vs,fs){
 const program=gl.createProgram();
 for(const [type,source] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
   const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
   gl.attachShader(program,s);gl.deleteShader(s);
 }
 gl.bindAttribLocation(program,0,"position");gl.bindAttribLocation(program,1,"normal");gl.bindAttribLocation(program,2,"uv");gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));return program;
}
function createScene(canvas){
 const gl=canvas.getContext("webgl2",{alpha:true,antialias:true,premultipliedAlpha:false});
 if(!gl)throw Error("WebGL 2 unavailable");
 const main=shaderProgram(gl,geometryShader,materialShader);
 const shadow=shaderProgram(gl,geometryShader,"#version 300 es\nprecision mediump float;void main(){}");
 const uniforms=new Map();let program, buffer, spans=[],cells=[],families=[],attachments=[],core,board,floor,recipe;
 let yaw=.32,pitch=.29,zoom=1.49,aspect=1,fruitY=0;
 let body,filling,lastTick=0,accumulator=0,flowCount=0,shellFlowCount=0,packedMesh;
 function prepareFlakes(c){
  const start=c.span.start*8,end=(c.edge.start+c.edge.count)*8;
  const flakes=fractureWax(packedMesh.subarray(start,end),c.dir,
   {thin:.024,medium:.041,thick:.061}[recipe.shell],seeded(c.fractureSeed));
  const data=new Float32Array(flakes.reduce((size,f)=>size+f.data.length,0));
  let cursor=0;
  for(const f of flakes){
   data.set(f.data,cursor);f.span={start:cursor/8,count:f.data.length/8};
   cursor+=f.data.length;delete f.data;
  }
  c.flakes=flakes;c.flakeBuffer=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,c.flakeBuffer);
  gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
 }
 const flowBuffer=gl.createBuffer(),underGlass=gl.createTexture();
 gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,underGlass);
 for(const flag of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,flag,gl.LINEAR);
 for(const flag of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,flag,gl.CLAMP_TO_EDGE);
 gl.activeTexture(gl.TEXTURE0);
 let shellTint,coreTint;
 function rgb(hex){return hex==="auto"?[-1,-1,-1]:[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);}

 const flowState={active:false,drewFluid:false,softMoving:false};
 function bindMesh(vbo){
  gl.bindBuffer(gl.ARRAY_BUFFER,vbo);
  for(const [i,n,o] of [[0,3,0],[1,3,12],[2,2,24]]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,32,o);}
 }
 const origin=[0,0,0],one=[1,1,1];
 function loc(k){const key=(program===main?"m":"s")+k;if(!uniforms.has(key))uniforms.set(key,gl.getUniformLocation(program,k));return uniforms.get(key);}
 const scalar=(k,v)=>gl.uniform1f(loc(k),v),vec=(k,v)=>gl.uniform3fv(loc(k),v);
 const depth=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,depth);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,1024,1024,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
 for(const flag of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,flag,gl.NEAREST);
 for(const flag of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,flag,gl.CLAMP_TO_EDGE);
 const fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,depth,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error("Shadow buffer unavailable");
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 const grain=gl.createTexture();gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,grain);
 const pixels=new Uint8Array(256*256*4),rand=seeded(2301);for(let i=0;i<pixels.length;i++)pixels[i]=Math.floor(rand()*256);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,256,256,0,gl.RGBA,gl.UNSIGNED_BYTE,pixels);gl.generateMipmap(gl.TEXTURE_2D);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
 const gelMap=gl.createTexture();gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,gelMap);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([235,186,153,255]));
 const gelImage=new Image();gelImage.onload=()=>{
  if(gl.isContextLost())return;
  gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,gelMap);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,gelImage);gl.generateMipmap(gl.TEXTURE_2D);
  gl.activeTexture(gl.TEXTURE0);requestDraw();
 };gelImage.src=gelTextureURL;
 const clayMap=gl.createTexture();gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,clayMap);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([128,128,128,128]));
 const clayImage=new Image();clayImage.onload=()=>{
  if(gl.isContextLost())return;
  gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,clayMap);
  // Height data must bypass the browser's image color space conversion.
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,clayImage);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.BROWSER_DEFAULT_WEBGL);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.activeTexture(gl.TEXTURE0);requestDraw();
 };clayImage.src=clayTextureURL;
 const field=gl.createTexture();gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_3D,field);
 gl.texStorage3D(gl.TEXTURE_3D,1,gl.RGBA16F,8,8,8);
 for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T,gl.TEXTURE_WRAP_R])gl.texParameteri(gl.TEXTURE_3D,axis,gl.CLAMP_TO_EDGE);
 for(const flag of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_3D,flag,gl.LINEAR);
 const reliefTexture=gl.createTexture();gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_3D,reliefTexture);
 gl.texStorage3D(gl.TEXTURE_3D,1,gl.R16F,ClayRelief.size,ClayRelief.size,ClayRelief.size);
 for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T,gl.TEXTURE_WRAP_R])gl.texParameteri(gl.TEXTURE_3D,axis,gl.CLAMP_TO_EDGE);
 for(const flag of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_3D,flag,gl.LINEAR);
 gl.activeTexture(gl.TEXTURE0);
 gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);
 function mesh(data){const span={start:spans.length/8,count:data.length/8};for(const v of data)spans.push(v);return span;}
 function load(r){
  recipe=r;filling=new FillingPhysics(r);lastTick=0;accumulator=0;flowCount=0;shellFlowCount=0;flowState.active=flowState.drewFluid=flowState.softMoving=false;spans=[];yaw=.32;pitch=.29;
  fruitY={peach:-.145,berry:.075,cocoa:-.115,brick:-.254,seal:TRAY_Y+.82}[r.shape];
  shellTint=rgb(r.shellColor);coreTint=rgb(materials[r.fill].liquid && r.coreColor==="auto"?waxColors[r.shape]:r.coreColor);
  if(r.shape==="seal"){
   yaw=0;
   if(r.shellColor==="auto")shellTint=rgb(r.shell==="thick"?"#eda491":"#fff3de");
   if(r.coreColor==="auto" && r.fill==="clay")coreTint=rgb(r.shell==="thick"?"#ffbb9f":"#9ed5c9");
  }
  for(const c of cells)if(c.flakeBuffer)gl.deleteBuffer(c.flakeBuffer);
  cells=shellGeometry(r);
  if(r.shape==="express"){yaw=.79;pitch=.21;}
  const style=varieties[r.shape];
  if(style.shellTint){
   if(r.shellColor==="auto")shellTint=rgb(style.shellTint);
   if(r.coreColor==="auto")coreTint=rgb(style.coreTint);
   let lowest=Infinity;
   for(const cell of cells)for(let i=1;i<cell.mesh.length;i+=8)lowest=Math.min(lowest,cell.mesh[i]);
   fruitY=TRAY_Y-lowest;
  }
  families=[...new Set(cells.map(c=>c.family))];
  const rng=seeded(r.seed);
  for(const c of cells){
   c.toughness=.83+rng()*.38;c.twist=rng()-.5;
   c.adhesion=({clay:1,slime:.97,jam:.88,juice:.77,foam:.30}[r.fill])*(.83+.17*rng());
   c.groundIn=0;c.wear=0;c.fractureSeed=r.seed^Math.round(c.dir[1]*34213+c.dir[0]*7919);
   c.hull=c.ring.map(dir=>minus(fruitSurface(dir,r.shape),c.center));
   c.pickVertices=new Float32Array(c.mesh.length/8*3);
   for(let i=0;i<c.mesh.length;i+=8)c.pickVertices.set(c.mesh.slice(i,i+3),i/8*3);
   c.reach=Math.max(...c.hull.map(p=>Math.hypot(...p)))+.12;
   c.span=mesh(c.mesh);c.edge=mesh(c.walls);
   // How far the underside projects below the shell centre when lying face up.
   let bottom=0;
   for(let i=0;i<c.walls.length;i+=8){
    bottom=Math.min(bottom,dot(minus(c.walls.slice(i,i+3),c.center),c.dir));
   }
   c.bottom=bottom;delete c.mesh;delete c.walls;c.damage=c.wet=0;
  }
  body=new SquishyBody(cells,r.fill);filling.body=body;
  core=mesh(sphereGrid((u,v)=>surfaceSample(ball(u,v),r.shape),40,80));

  board=mesh(plinthMesh());let plane=[];
  for(const [x,z] of [[-5,-5],[-5,5],[5,5],[-5,-5],[5,5],[5,-5]])vertex(plane,[x,-1.09,z],[0,1,0]);
  floor=mesh(plane);attachments=[];
  if(r.shape==="peach"||r.shape==="berry"){
   attachments.push([mesh(stemMesh(r.shape)),3]);
   const leafAngles=r.shape==="peach"?[-.54]:[-.3,.9,2.03,3.49,4.75];
   leafAngles.forEach((a,i)=>attachments.push([mesh(leafMesh(a+(r.seed%33)/160,r.shape==="peach"?.48:.67,r.shape==="peach"?.118:.115,r.shape==="peach"?.08:.18,r.shape==="berry")),2]));
  }
  if(buffer)gl.deleteBuffer(buffer);buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  packedMesh=new Float32Array(spans);
  gl.bufferData(gl.ARRAY_BUFFER,packedMesh,gl.STATIC_DRAW);spans=[];
  for(const [i,n,o] of [[0,3,0],[1,3,12],[2,2,24]]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,32,o);}
 }
 function resize(){const box=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,1.65);
  canvas.width=Math.max(1,Math.round(box.width*dpr));canvas.height=Math.max(1,Math.round(box.height*dpr));
  gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,underGlass);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,canvas.width,canvas.height,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  gl.activeTexture(gl.TEXTURE0);
  aspect=canvas.width/canvas.height;zoom=Math.max(1.46,1.67/aspect);}
 function project(p){
  const co=Math.cos(yaw),si=Math.sin(yaw),x=p[0]*co+p[2]*si,z=p[2]*co-p[0]*si,y=p[1]+fruitY+.20;
  return [x,y*Math.cos(pitch)-z*Math.sin(pitch),y*Math.sin(pitch)+z*Math.cos(pitch)];
 }
 function point(clientX,clientY){
  const b=canvas.getBoundingClientRect();
  return [(clientX-b.left-b.width*.5)*2*zoom/b.height,(b.top+b.height*.5-clientY)*2*zoom/b.height];
 }
 function trayPoint(p,wetOnly=false){
  const surface=filling.surface,cp=Math.cos(pitch),sp=Math.sin(pitch),x=p[0];
  const floorZ=((TRAY_Y+.20)*cp-p[1])/sp;
  if(surface.volume>0){
   // Intersect the front of the raised puddle before the plane underneath it.
   const half=(surface.n-1)/2,dx=surface.dx;
   const col=Math.round(x/dx+half);
   if(col>=0 && col<surface.n)for(let row=surface.n-1;row>=0;row--){
    const i=row*surface.n+col,h=surface.h[i];if(h<.004)continue;
    const z=surface.coord(row),top=((surface.base[i]+.20+h)*cp-p[1])/sp;
    if(Math.abs(top-z)<dx*.83 && (!wetOnly || surface.molten[i]>.0005))return [x,z];
   }
  }
  return wetOnly?null:[x,floorZ];
 }
 function hit(p,forgiving=true,exclude=null,contactPoint=false){
  const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
  let nearest=null,bestZ=-Infinity,edge=null,edgeDist=Infinity,rest=null,normal=null;
  for(const c of cells){
   if(exclude && Math.hypot(...minus(c.center,exclude.center))<.38)continue;
   const shift=body.sample(c.center),mid=project(plus(c.center,shift)),dist=Math.hypot(mid[0]-p[0],mid[1]-p[1]);
   if(exclude && mid[2]<0)continue;
   if(mid[2]>-.13 && dist<edgeDist){edge=c;edgeDist=dist;}
   if(dist>c.reach)continue;
   const v=c.pickVertices;
   for(let i=0;i<v.length;i+=9){
    const x=[],y=[],z=[];
    for(let k=i;k<i+9;k+=3){
     const X=v[k]+shift[0],Z=v[k+2]+shift[2],depth=Z*cy-X*sy,h=v[k+1]+shift[1]+fruitY+.20;
     x.push(X*cy+Z*sy-p[0]);y.push(h*cp-depth*sp-p[1]);z.push(h*sp+depth*cp);
    }
    const a=x[1]*y[2]-y[1]*x[2],b=x[2]*y[0]-y[2]*x[0],d=x[0]*y[1]-y[0]*x[1],sum=a+b+d;
    if(Math.abs(sum)<1e-10 || a/sum<0 || b/sum<0 || d/sum<0)continue;
    const depth=(a*z[0]+b*z[1]+d*z[2])/sum;
    if(depth>bestZ){
     bestZ=depth;nearest=c;
     if(contactPoint){
      rest=[0,1,2].map(j=>(a*v[i+j]+b*v[i+j+3]+d*v[i+j+6])/sum);
      const ab=[0,1,2].map(j=>v[i+j+3]-v[i+j]),ac=[0,1,2].map(j=>v[i+j+6]-v[i+j]);
      normal=unit(cross(ab,ac));if(dot(normal,c.dir)<0)normal=times(normal,-1);
     }
    }
   }
  }
  if(exclude && nearest?.damage<.35)return null;
  if(contactPoint)return nearest?{cell:nearest,rest,normal}:null;
  return nearest||(forgiving && edgeDist<.42?edge:null);
 }
 function advanceShards(dt,pressure){
  let moving=false;
  for(const family of families){
   family.damage=Math.max(...family.members.map(c=>c.damage));
   if(family.members.length===1){family.opening=1;continue;}
   if(family.work>.23 || family.damage>.93){
    family.opening=Math.min(1,family.opening+dt*6.5);
    moving||=family.opening<1;
   }
  }
  for(const c of cells){
   if(!c.flight){
    if(c.groundIn>0){
     c.wear=Math.min(c.groundIn,c.wear+dt*1.35);
     moving||=c.wear<c.groundIn;
     continue;
    }
    if(c.damage<.94 || c.family.opening<1 || c.groundIn>.28)continue;
    if(!body.grip && !body.spreadGrips.length && c.adhesion>.5)continue;
    // An isolated edge can peel under tension. Pressure against the core seats it.
    const supported=[...c.neighbors].some(n=>!n.flight && n.damage<.67);
    if(supported)continue;
    const anchor=body.position(c);
    let extension=0;
    for(const n of c.neighbors){
     if(n.flight)continue;
     const rest=Math.hypot(...minus(c.center,n.center));
     extension=Math.max(extension,Math.hypot(...minus(anchor,body.position(n)))/Math.max(.04,rest)-1);
    }
    const gravity=.07*Math.max(0,-c.dir[1]);
    if(extension+gravity<c.adhesion*.54+c.groundIn*.85+pressure*.11)continue;
    const n=unit([c.dir[0]+c.twist*.16,0,c.dir[2]+.05]);
    const speed=.025+Math.abs(c.twist)*.045;
    c.flight={yaw,pos:anchor,v:[n[0]*speed,-.04,n[2]*speed],
     tilt:[0,0,0],spin:[1.2*c.dir[2]+c.twist*4,0,-1.5*c.dir[0]+c.twist],still:false};
   }
   const f=c.flight;if(f.still)continue;
   f.v[1]-=5.9*dt;f.pos=plus(f.pos,times(f.v,dt));f.tilt=plus(f.tilt,times(f.spin,dt));
   // Keep a sliding flake on the outside of the core before it reaches the tray.
   const d=unit(f.pos),radius=Math.hypot(...fruitSurface(d,recipe.shape));
   if(Math.hypot(...f.pos)<radius+.035){
    f.pos=times(d,radius+.035);f.v=minus(f.v,times(d,Math.min(0,dot(f.v,d))));
   }
   const p=rotateAroundY(f.pos,f.yaw),floor=supportHeight(p[0],p[2])-fruitY;
   const [rx,,rz]=f.tilt;
   let bottom=0;for(const h of c.hull){
    const y=h[1]*Math.cos(rx)-h[2]*Math.sin(rx);
    bottom=Math.min(bottom,(h[0]*Math.sin(rz)+y*Math.cos(rz))*.9);
   }
   if(f.pos[1]+bottom<=floor+.012){
    f.pos[1]=floor+.012-bottom;
    if(f.v[1]<-.38)impactSound("flake",Math.min(1,-f.v[1]*.32));
    f.v[1]=Math.max(0,-f.v[1]*.16);
    const friction=Math.exp(-dt*13);f.v[0]*=friction;f.v[2]*=friction;f.spin=times(f.spin,friction);
    // Gravity tips a curved flake off its first contact edge as it settles.
    const flatX=Math.atan2(-c.dir[2],c.dir[1]),flatZ=Math.atan2(c.dir[0],Math.hypot(c.dir[1],c.dir[2]));
    const errorX=Math.atan2(Math.sin(flatX-rx),Math.cos(flatX-rx));
    const errorZ=Math.atan2(Math.sin(flatZ-rz),Math.cos(flatZ-rz));
    f.spin[0]+=errorX*36*dt;f.spin[2]+=errorZ*36*dt;
    if(Math.hypot(...f.v)<.048 && Math.hypot(...f.spin)<.11)f.still=true;
   }
   moving||=!f.still;
  }
  return moving;
 }
 function render(pressure,axisAngle,now,contacts){
  let falling=false;
  const axis=[Math.cos(axisAngle),Math.sin(axisAngle),0];
  accumulator+=lastTick?clamp((now-lastTick)/1000,0,.085):1/60;
  lastTick=now;
  let updated=false;
  while(accumulator>=1/90){
   flowState.softMoving=body.step(1/90,pressure,rotateAroundY(axis,-yaw),contacts,filling.remaining/.62,TRAY_Y-fruitY,filling.marks);
   flowState.active=filling.step(1/90,yaw,fruitY);
   falling=advanceShards(1/90,pressure);accumulator-=1/90;updated=true;
  }
  if(!updated)falling=cells.some(c=>c.flight && !c.flight.still) || families.some(f=>f.opening>0 && f.opening<1);
  if(filling.impacts){impactSound("drop",filling.impacts);filling.impacts=0;}
  if(updated && filling.fluid && (flowState.active || flowState.drewFluid)){
   const shell=filling.shellMesh(),stream=filling.streamMesh(),pool=filling.surface.geometry();
   const data=new Float32Array(shell.length+stream.length+pool.length);
   data.set(shell);data.set(stream,shell.length);data.set(pool,shell.length+stream.length);shellFlowCount=shell.length/8;
   gl.bindBuffer(gl.ARRAY_BUFFER,flowBuffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);
   flowCount=data.length/8;flowState.drewFluid=flowState.active;
  }
  if(updated){gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_3D,field);
   gl.texSubImage3D(gl.TEXTURE_3D,0,0,0,0,8,8,8,gl.RGBA,gl.FLOAT,body.field);gl.activeTexture(gl.TEXTURE0);}
  const relief=body.relief;
  if(relief?.worked && relief.dirty){
   gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_3D,reliefTexture);
   gl.texSubImage3D(gl.TEXTURE_3D,0,0,0,0,relief.size,relief.size,relief.size,gl.RED,gl.FLOAT,relief.data);
   gl.activeTexture(gl.TEXTURE0);relief.dirty=false;
  }
  const markData=new Float32Array(32);
  filling.marks.forEach((m,i)=>markData.set([...m.cell.center,m.depth],4*i));
  const foldA=new Float32Array(32),foldB=new Float32Array(32),work=new Float32Array(8);
  filling.folds.forEach((f,i)=>{
   foldA.set([...f.cell.center,1-Math.exp(-f.wax*1150)],i*4);
   foldB.set([...f.end,1-Math.exp(-2*f.chips)],i*4);work[i]=f.work;
  });
  for(const pass of [1,0]){
   program=pass?shadow:main;gl.useProgram(program);gl.bindFramebuffer(gl.FRAMEBUFFER,pass?fb:null);
   gl.viewport(0,0,pass?1024:canvas.width,pass?1024:canvas.height);
   gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,pass?null:depth);
   gl.uniform1i(loc("depthMap"),0);gl.uniform1i(loc("grain"),1);gl.uniform1i(loc("underGlass"),2);gl.uniform1i(loc("gelMap"),3);gl.uniform1i(loc("bodyField"),4);gl.uniform1i(loc("clayMap"),5);
   gl.uniform1i(loc("clayRelief"),6);scalar("reliefSize",relief?.worked?relief.size:0);
   vec("shellTint",shellTint);vec("coreTint",coreTint);
   bindMesh(buffer);gl.uniform4fv(loc("marks[0]"),markData);
   if(!pass){gl.uniform4fv(loc("foldStart[0]"),foldA);gl.uniform4fv(loc("foldEnd[0]"),foldB);gl.uniform1fv(loc("foldWork[0]"),work);}
   scalar("coreKind",["jam","juice","clay","foam","slime"].indexOf(recipe.fill));
   scalar("yaw",yaw);scalar("pitch",pitch);scalar("zoom",zoom);scalar("aspect",aspect);scalar("lightPass",pass);
   scalar("fruitY",fruitY);
   scalar("shape",shapeKeys.indexOf(recipe.shape));scalar("thinWax",recipe.shell==="thin"?1:0);scalar("seed",(recipe.seed%191)/17);scalar("foam",recipe.fill==="foam"?1:0);scalar("customTint",recipe.coreColor==="auto"?0:1);
   function paint(span,mat,scale=one,offset=origin,pivot=origin,tilt=origin){
    vec("localScale",scale);vec("offset",offset);vec("pivot",pivot);vec("tilt",tilt);scalar("mat",mat);
    gl.drawArrays(gl.TRIANGLES,span.start,span.count);
   }
   scalar("movable",0);paint(board,4);if(!pass)paint(floor,6);
   scalar("movable",1);const lining={thin:.977,medium:.962,thick:.947}[recipe.shell]-(recipe.shape==="express"?.023:0);paint(core,1,[lining,lining,lining]);
   for(const c of cells){
    const family=c.family,split=family.opening;
    const d=family.damage+(c.damage-family.damage)*split,opening=d*d;
    const k=1-.085*opening-(d>=.085?.008:0);
    const dir=mix3(family.dir,c.dir,split);
    const lift=(1-.86*c.adhesion)*opening;
    const tilt=[dir[2]*.32*lift,0,-dir[0]*.32*lift];
    const side=unit(cross([0,1,0],dir));
    const seat=(1-lining)*.35*opening;
    let offset=plus(times(side,c.twist*.084*opening),times(dir,-seat));
    if(c.flight){
     offset=minus(c.flight.pos,c.center);tilt[0]=c.flight.tilt[0];tilt[2]=c.flight.tilt[2];
     scalar("movable",2);scalar("yaw",c.flight.yaw);
    }
    const pivot=d>0?(c.flight?c.center:mix3(family.center,c.hinge||c.center,split)):origin;
    if(c.wear>.006 && !c.flight){
     if(!c.flakes)prepareFlakes(c);
     if(c.flakes.length){
      bindMesh(c.flakeBuffer);
      const smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
      const first=smooth((c.wear-.006)/.42);
      for(const f of c.flakes){
       const fine=smooth((c.wear-.24-f.lag)/.58);
       const groupScale=1-.26*first,smallScale=1-.53*fine;
       // Contract around the two successive fracture centres, then press
       // the surviving wax just into the clay while keeping its top visible.
       const shift=plus(times(minus(f.hinge,pivot),1-groupScale),
        times(minus(f.pivot,pivot),groupScale*(1-smallScale)));
       const seatDepth=(1-lining)*(.08*first+.14*fine);
       const shiftToCore=times(c.dir,-seatDepth);
       const flakeOffset=plus(offset,plus(times(shift,k),shiftToCore));
       const scale=k*groupScale*smallScale;
       paint(f.span,0,[scale,scale,scale],flakeOffset,pivot,tilt);
      }
      bindMesh(buffer);continue;
     }
    }
    paint(c.span,0,[k,k,k],offset,pivot,tilt);
    if(d>0)paint(c.edge,0,[k,k,k],offset,pivot,tilt);
    if(c.flight){scalar("movable",1);scalar("yaw",yaw);}
   }
   for(const [part,material] of attachments)paint(part,material);
   if(flowCount){
    if(!pass){
     gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,underGlass);
     gl.copyTexSubImage2D(gl.TEXTURE_2D,0,0,0,0,0,canvas.width,canvas.height);
     gl.activeTexture(gl.TEXTURE0);
    }
    bindMesh(flowBuffer);scalar("movable",1);paint({start:0,count:shellFlowCount},5);
    scalar("movable",0);paint({start:shellFlowCount,count:flowCount-shellFlowCount},5);
   }
  }return falling||flowState.active||flowState.softMoving;
 }
 return {load,resize,render,point,hit,trayPoint,
 get cells(){return cells;},get filling(){return filling;},
 get body(){return body;},
 stretch(cell,dx,dy,cursor,travel,motion){
  const clay=body.kind==="clay",reach=Math.hypot(dx,dy);
  let dest=cursor && (!clay || reach>.22)?hit(cursor,false,cell):null;
  let delta=rotateAroundY([clamp(dx,-1.4,1.4),clamp(dy,-1.4,1.4)*Math.cos(pitch),(clay?0:.10)-dy*Math.sin(pitch)],-yaw);
  if(dest && clay){
   const gripStart=body.grip?.start||cell.shift;
   const hand=plus(plus(plus(cell.center,gripStart),body.pullOffset(delta)),body.grip?.slip||[0,0,0]);
   if(Math.hypot(...minus(body.position(dest),hand))>.26)dest=null;
  }else if(dest)delta=minus(body.position(dest),cell.center);
  const mix=travel && filling.knead(cell,dest?.center||plus(cell.center,delta),travel,cells);
  body.drag(cell,delta,dest,motion);return mix;
 },
 spread(a,b,da,db,motionA,motionB){
  const toBody=([x,y])=>rotateAroundY([x,y*Math.cos(pitch),-y*Math.sin(pitch)],-yaw);
  body.spread(a,b,toBody(da),toBody(db),motionA,motionB);
 },
 pinchFold(a,b,gap,travel){
  if(!body.tacky || !a || !b || a===b || Math.min(a.damage,b.damage)<.50)return false;
  const pa=body.position(a),pb=body.position(b);
  if(gap>.32 || Math.hypot(...minus(a.center,b.center))<.38 || Math.abs(project(pa)[2]-project(pb)[2])>.48)return false;
  if(body.bonds.some(bond=>(bond.a===a && bond.b===b)||(bond.a===b && bond.b===a))){
   return {stuck:false,mix:travel && filling.knead(a,b.center,travel,cells)};
  }
  const mix=filling.knead(a,b.center,.26,cells);body.drag(a,minus(pb,a.center),b);
  return {stuck:body.release(true),mix};
 },
 releasePull(stick=false){return body.release(stick);},turn(dx,dy){yaw+=dx;pitch=clamp(pitch+dy,.08,.85);},get yaw(){return yaw;}};
}
