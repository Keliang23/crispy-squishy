// All coordinates are in toy space. The camera and the light use the same meshes.
const plus=(a,b)=>a.map((v,i)=>v+b[i]), minus=(a,b)=>a.map((v,i)=>v-b[i]);
const times=(a,k)=>a.map(v=>v*k), dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0);
const unit=a=>times(a,1/(Math.hypot(...a)||1));
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const mix3=(a,b,t)=>plus(times(a,1-t),times(b,t));
const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v));
const TAU=2*Math.PI;
function fruitSurface(d,shape) {
  const [x,y,z]=d, waist=Math.sqrt(Math.max(0,1-y*y));
  if(shape==="seal"){
    const width=1.03-.075*y+.018*Math.sin(5*x+y)*Math.cos(4*z-2*y);
    return [x*width,.82*y+.016*Math.sin(4*x)*z,z*(width-.09)];
  }
  if(shape==="peach"){
    const groove=Math.exp(-Math.pow((x-.085*z-.055*y)/.115,2))*Math.pow(Math.abs(z),.9);
    const side=1.02+.13*y+.035*Math.sin(3*y)-.10*groove;
    const crown=.18*Math.exp(-waist*waist/.075)*Math.max(0,y);
    return [x*side*1.055+.025*y,y*.79-crown+.027*x-.052*Math.max(-y,0)**8,z*side*.92];
  }
  if(shape==="berry"){
    const s=.87+.40*y-.10*y*y;
    return [x*s,1.06*y-.20*Math.max(0,y)**7,z*s*.96];
  }
  if(shape==="brick"){
    const radius=(x**6+y**6+z**6)**(-1/6);
    return [x*radius*.85,y*radius*.73,z*radius*.78];
  }
  if(shape==="watermelon")return [1.07*x,.79*y,.84*z];
  if(shape==="pumpkin"){
    const ribs=.5+.5*Math.cos(9*Math.atan2(z,x));
    const width=1.03-.12*ribs*ribs*waist*waist;
    return [x*width,.76*y-.19*Math.max(0,y)**9+.075*Math.max(0,-y)**9,z*width];
  }
  if(shape==="toast"){
    const round=(x**6+y**6+z**6)**(-1/6),height=y*round;
    const crown=.12*Math.exp(-((height-.58)**2)/.05);
    return [x*round*(.79+crown),.84*height+.09*Math.max(0,height)**3*(1-x*x),.36*z*round];
  }
  if(shape==="heart"){
    const top=Math.max(0,y),bottom=Math.max(0,-y);
    const notch=.33*top**3*Math.exp(-x*x/.045);
    return [x*(.96+.32*y),.88*y-notch-.085*bottom**5,.44*z*(1+.18*y)];
  }
  if(shape==="madeleine"){
    const width=.68+.20*y,angle=Math.atan2(x,1.20+y);
    const ribs=(.5+.5*Math.cos(32*angle))*Math.max(0,z)**2*clamp((1+y)/.75);
    return [x*width,.99*y,.44*z+.025*ribs];
  }
  if(shape==="onigiri"){
    const r=Math.hypot(x,y),angle=Math.atan2(y,x)-Math.PI/2;
    const edge=1+.16*Math.cos(3*angle)*r*r;
    return [x*edge,.91*y*edge,.51*z];
  }
  if(shape==="macaron"){
    const ridge=1-.13*Math.exp(-y*y/.016)+.05*Math.exp(-((Math.abs(y)-.31)**2)/.012);
    return [x*ridge,.60*y,z*ridge];
  }
  if(shape==="dumpling"){
    const pleat=.075*Math.cos(22*x)*Math.max(y,0)**2;
    return [1.02*x,.68*y+.13*(1-x*x),z*(.66-.25*y+pleat)];
  }
  if(shape==="waffle"){
    const r=(x**6+y**6+z**6)**(-1/6),px=x*r*.88,pz=z*r*.77;
    const ridges=Math.max(Math.cos(18*px),Math.cos(18*pz));
    return [px,y*r*.36+.045*ridges*Math.max(0,y),pz];
  }
  if(shape==="prism"){
    const twist=1+.115*Math.cos(6*Math.atan2(z,x)+4*y)*(1-y*y);
    return [x*twist*.87,y*.95,z*twist*.87];
  }
  if(shape==="express"){
    // One continuous skin across the boiler, the coupling and the passenger car.
    const side=Math.hypot(y,z);
    const along=1.21*x,axial=expressAxis(along);
    if(side<1e-7)return [axial,x<0?.11:0,0];
    const cap=Math.sqrt(Math.max(0,1-x**20));
    const up=y/side,out=z/side;
    const cab=clamp((along+.26)/.21),coupling=Math.exp(-((along-.08)**2)/.016);
    const section=1+cab*((up**6+out**6)**(-1/6)-1);
    const front=clamp((-along-.55)/.54),visor=front*Math.max(0,up)**5;
    const hoops=Math.max(...[-.92,-.56].map(at=>Math.exp(-((along-at)**2)/.00064)));
    const top=.37+.06*cab-.13*coupling+.065*visor+.020*hoops;
    const wheel=Math.max(...[-.90,-.51,.37,.91].map(at=>Math.exp(-((along-at)**2)/.019)));
    const bottom=.27+.125*wheel;
    const prow=front*clamp((-up+.05)/.85);
    const runners=.64+.54*Math.exp(-((Math.abs(out)-.56)**2)/.028);
    const width=(.32+.04*cab-.09*coupling+.15*prow+.020*hoops)*cap;
    const pilot=(.45*prow*runners+.12*visor)*cap;
    return [axial-pilot,.11*(1-cab)*(1-Math.max(0,-up)*cap)+up*section*cap*(up>0?top:bottom+.12*prow),out*section*width];
  }
  if(shape==="duckegg"){
    const width=.71-.12*y;
    return [x*width,.97*y,z*width*.96];
  }
  if(shape==="saucer"){
    const r=Math.hypot(x,z),dome=.19+.48*Math.exp(-4*r*r);
    const rim=1+.08*Math.exp(-90*y*y);
    return [x*rim,y*(y>0?dome:.32),z*rim];
  }
  if(shape==="pudding"){
    const side=Math.hypot(x,z),round=(side**6+y**6)**(-1/6);
    const flutes=1+.045*Math.cos(10*Math.atan2(z,x))*side**2;
    const width=(.87-.15*y*round)*flutes;
    return [x*round*width,.64*y*round,z*round*width];
  }
  if(shape==="scallop"){
    const width=.88+.43*y;
    const angle=Math.atan2(x*width,y+.99);
    const fan=1+.052*Math.cos(18*angle)*clamp(y+.50);
    const ribs=.07*Math.cos(18*angle)*clamp(y+.99);
    return [x*width*fan,.90*y*fan,z*(.43+ribs)];
  }
  if(shape==="lemon"){
    const tip=Math.max(0,(Math.abs(x)-.78)/.22);
    return [x*(1.02+.12*tip**3),y*(.72-.19*tip),z*(.71-.19*tip)];
  }
  if(shape==="milkcandy"){
    // A long lozenge with rounded ends and a soft spiral pressed into its sides.
    const side=Math.hypot(y,z),radius=(x**6+side**6)**(-1/6);
    const flute=1-.025*side*side*(1+Math.cos(3*Math.atan2(z,y)+5*x));
    return [1.10*x*radius,.51*y*radius*flute,.55*z*radius*flute];
  }
  if(shape==="star" || shape==="flower"){
    const star=shape==="star",radial=Math.hypot(x,y);
    const angle=Math.atan2(y,x)-Math.PI/2;
    const wave=Math.cos(5*angle);
    const groove=((1-wave)*.5)**3;
    const lobes=star?.77+.22*wave+.045*wave*wave:1-.30*groove;
    const radius=1+(lobes-1)*radial**2;
    const depth=star?.44:.53;
    // Fade the outline modulation into the faces, keeping smooth front/back poles.
    const dimple=star?1:1-.17*Math.exp(-(radial**2)/.055)-.23*groove*radial**2;
    return [1.10*x*radius,1.05*y*radius,depth*z*dimple];
  }
  const ripple=1+.010*Math.sin(12*x+3*y)*Math.cos(9*z);
  return [x*ripple,y*.87*ripple,z*ripple];
}
function surfaceSample(d,shape){
  const tangent=unit(cross(Math.abs(d[1])<.85?[0,1,0]:[1,0,0],d)), bitangent=cross(d,tangent);
  const p=fruitSurface(d,shape);
  const du=minus(fruitSurface(unit(plus(d,times(tangent,.001))),shape),p);
  const dv=minus(fruitSurface(unit(plus(d,times(bitangent,.001))),shape),p);
  return [p,unit(cross(du,dv))];
}
function vertex(mesh,p,n,uv=[0,0]){mesh.push(...p,...n,...uv);}
function sphereGrid(fn,rows,cols){
  const mesh=[], grid=[];
  for(let j=0;j<=rows;j++){
    const row=[];for(let i=0;i<=cols;i++)row.push(fn(i/cols,j/rows));grid.push(row);
  }
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const a=grid[j][i],b=grid[j][i+1],c=grid[j+1][i],d=grid[j+1][i+1];
    for(const v of [a,b,c,c,b,d])vertex(mesh,...v);
  }
  return mesh;
}
function ball(u,v){const t=u*TAU,p=v*Math.PI;return [Math.sin(p)*Math.cos(t),Math.cos(p),Math.sin(p)*Math.sin(t)];}
// Start with coarse spherical Voronoi regions, then branch cracks through individual
// regions. A cut ends at the older crack that it meets, creating T junctions.
function shellCells(seed,shell="medium"){
  const rand=seeded(seed^0x9e3779b9);
  function direction(){
    const y=rand()*2-1,a=TAU*rand(),r=Math.sqrt(1-y*y);
    return [r*Math.cos(a),y,r*Math.sin(a)];
  }
  const sites=[],count=10+Math.floor(rand()*6);
  while(sites.length<count){
    const candidate=direction();
    if(sites.every(p=>dot(candidate,p)<.88))sites.push(candidate);
  }
  const rings=sites.map(()=>[]);
  for(let i=0;i<count;i++)for(let j=0;j<i;j++)for(let k=0;k<j;k++){
    const normal=unit(cross(minus(sites[j],sites[i]),minus(sites[k],sites[i])));
    for(const sign of [-1,1]){
      const corner=times(normal,sign),bound=dot(corner,sites[i]);
      if(sites.every(p=>dot(corner,p)<=bound+1e-8)){
        for(const site of [i,j,k])rings[site].push(corner);
      }
    }
  }
  const center=ring=>unit(ring.reduce(plus,[0,0,0]));
  const size=ring=>{
    const c=center(ring);
    return ring.reduce((sum,p,i)=>sum+Math.hypot(...cross(minus(p,c),minus(ring[(i+1)%ring.length],c))),0);
  };
  const pieces=rings.map((ring,i)=>{
    const c=sites[i],t=unit(cross(Math.abs(c[1])>.9?[1,0,0]:[0,1,0],c)),b=cross(c,t);
    const angle=p=>Math.atan2(dot(p,b),dot(p,t));
    return ring.sort((p,q)=>angle(p)-angle(q));
  });
  const target={thin:46,medium:42,thick:36}[shell]+Math.floor(rand()*8);
  function split(ring){
    const c=center(ring),corner=ring[Math.floor(rand()*ring.length)];
    const through=unit(mix3(c,corner,.08+rand()*.42)),plane=unit(cross(through,direction()));
    const halves=[[],[]];
    for(let i=0;i<ring.length;i++){
      const p=ring[i],q=ring[(i+1)%ring.length],dp=dot(plane,p),dq=dot(plane,q);
      halves[dp>0?1:0].push(p);
      if((dp>0)!==(dq>0)){
        const cut=unit(mix3(p,q,dp/(dp-dq)));halves[0].push(cut);halves[1].push(cut);
      }
    }
    return halves;
  }
  for(let attempt=0;pieces.length<target && attempt<1600;attempt++){
    const weights=pieces.map(p=>size(p)**1.45);let ticket=rand()*weights.reduce((a,b)=>a+b,0);
    let pick=0;while(pick<weights.length-1 && (ticket-=weights[pick])>0)pick++;
    const halves=split(pieces[pick]);
    if(halves.every(h=>h.length>=3 && size(h)>.093))pieces.splice(pick,1,...halves);
  }
  // These internal seams share one transform until the parent plate fails.
  const regions=[];
  for(const poly of pieces){
    const family={dir:center(poly),damage:0,work:0,opening:0,members:[]};
    const parts=[poly],limit={thin:.39,medium:.48,thick:.61}[shell]*(.78+.40*rand());
    for(let i=0;i<parts.length;i++){
      if(size(parts[i])<limit)continue;
      for(let j=0;j<12;j++){
        const halves=split(parts[i]);
        if(!halves.every(h=>h.length>=3 && size(h)>.078))continue;
        parts.splice(i,1,...halves);i--;break;
      }
    }
    for(const part of parts)regions.push({poly:part,family});
  }
  // Insert T junctions on both sides before tessellation so the intact shell is watertight.
  const corners=[...new Set(regions.flatMap(r=>r.poly))];
  return regions.map(({poly,family})=>{
    const ring=[];
    for(let i=0;i<poly.length;i++){
      const a=poly[i],b=poly[(i+1)%poly.length],normal=unit(cross(a,b)),ab=dot(a,b);
      const inside=corners.filter(p=>p!==a && p!==b && Math.abs(dot(normal,p))<1e-8 &&
        dot(a,p)>ab+1e-9 && dot(b,p)>ab+1e-9);
      ring.push(a,...inside.sort((p,q)=>dot(a,q)-dot(a,p)));
    }
    return {dir:center(poly),ring,family};
  });
}
function shellGeometry(r){
  const cells=shellCells(r.seed,r.shell);
  const thickness={thin:.024,medium:.041,thick:.061}[r.shell], divisions=6;
  const rand=seeded(r.seed^0x730ab2),phase=[rand()*TAU,rand()*TAU,rand()*TAU];
  function sample(direction){
    const d=unit(direction), [x,y,z]=d;
    // Distort the shared boundary so neighbouring fragments interlock.
    const warp=[Math.sin(17*y+5*z+phase[0]),Math.sin(19*z-4*x+phase[1]),Math.sin(16*x+11*y+phase[2])];
    return surfaceSample(unit(plus(d,times(warp,.030))),r.shape);
  }
  for(const cell of cells){
    cell.center=sample(cell.dir)[0];cell.mesh=[];cell.walls=[];
    cell.family.members.push(cell);
    cell.family.center??=sample(cell.family.dir)[0];
    function face(a,b,c){
      for(const v of [a,b,c])vertex(cell.mesh,...v);
      for(const [p,n] of [c,b,a])vertex(cell.walls,times(p,1-thickness),times(n,-1),[1,-3]);
    }
    cell.ring.forEach((a,k)=>{
      const b=cell.ring[(k+1)%cell.ring.length], grid=[];
      for(let i=0;i<=divisions;i++){
        const row=[];
        for(let j=0;j<=divisions-i;j++)row.push(sample(plus(times(cell.dir,1-(i+j)/divisions),plus(times(a,i/divisions),times(b,j/divisions)))));
        grid.push(row);
      }
      for(let i=0;i<divisions;i++)for(let j=0;j<divisions-i;j++){
        face(grid[i][j],grid[i+1][j],grid[i][j+1]);
        if(i+j+1<divisions)face(grid[i+1][j],grid[i+1][j+1],grid[i][j+1]);
      }
      for(let j=0;j<divisions;j++){
        const p=sample(mix3(a,b,j/divisions))[0],q=sample(mix3(a,b,(j+1)/divisions))[0];
        const n=unit(cross(minus(q,p),p)),scale=1-thickness;
        const innerP=times(p,scale),innerQ=times(q,scale);
        for(const [v,depth] of [[p,0],[q,0],[innerP,1],[innerP,1],[q,0],[innerQ,1]])
          vertex(cell.walls,v,n,[depth,-2]);
      }
    });
  }
  if(r.shape==="express")embossExpress(cells);
  return cells;
}
// Fit the fittings to the triangulated wax itself. Each small face belongs to
// the shell fragment directly underneath it and follows that fragment as it cracks.
function expressAxis(x){return .27+(x-.08)*(x<.08?1.07:.82);}
function embossExpress(cells){
  const bins=new Map(),pitch=.12;
  const key=(x,y)=>Math.floor(x/pitch)+","+Math.floor(y/pitch);
  for(const cell of cells){
    const vertices=cell.mesh;
    for(let i=0;i<vertices.length;i+=24){
      const a=vertices.slice(i,i+3),b=vertices.slice(i+8,i+11),c=vertices.slice(i+16,i+19);
      const det=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
      if(Math.abs(det)<1e-8)continue;
      const triangle={a,b,c,det,cell};
      for(let x=Math.floor(Math.min(a[0],b[0],c[0])/pitch);x<=Math.floor(Math.max(a[0],b[0],c[0])/pitch);x++){
        for(let y=Math.floor(Math.min(a[1],b[1],c[1])/pitch);y<=Math.floor(Math.max(a[1],b[1],c[1])/pitch);y++){
          const bin=x+","+y;if(!bins.has(bin))bins.set(bin,[]);bins.get(bin).push(triangle);
        }
      }
    }
  }
  for(const side of [-1,1]){
    function surface(x,y,lift){
      x=expressAxis(x);
      let front=-Infinity,owner=null;
      for(const {a,b,c,det,cell} of bins.get(key(x,y))||[]){
        const u=((x-a[0])*(c[1]-a[1])-(y-a[1])*(c[0]-a[0]))/det;
        const v=((b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]))/det;
        if(u<-.0001 || v<-.0001 || u+v>1.0001)continue;
        const depth=side*(a[2]+u*(b[2]-a[2])+v*(c[2]-a[2]));
        if(depth>front){front=depth;owner=cell;}
      }
      return owner?{p:[x,y,side*(front+lift)],owner}:null;
    }
    function face(a,b,c,finish){
      if(!a || !b || !c)return;
      let n=unit(cross(minus(b.p,a.p),minus(c.p,a.p)));
      if(n[2]*side<0)n=times(n,-1);
      const owner=b.owner===c.owner?b.owner:a.owner;
      for(const v of [a,b,c])vertex(owner.mesh,v.p,n,[0,finish]);
    }
    // Profiles give each wheel a dark tire, brass rim, recessed web and axle cap.
    for(const x of [-.90,-.51,.37,.91]){
      let last=[];
      for(const [radius,lift,finish] of [[.120,.004,2],[.114,.033,2],[.095,.041,3],[.083,.025,3],[.032,.026,4],[.028,.050,3],[0,.054,3]]){
        const ring=Array.from({length:24},(_,i)=>surface(x+radius*Math.cos(TAU*i/24),-.232+radius*Math.sin(TAU*i/24),lift));
        if(last.length)for(let i=0;i<24;i++){
          const j=(i+1)%24;face(last[i],last[j],ring[i],finish);
          if(radius)face(last[j],ring[j],ring[i],finish);
        }
        last=ring;
      }
    }
    for(const [left,right] of [[-.90,-.51],[.37,.91]]){
      let old=[];
      for(let i=0;i<=10;i++){
        const x=left+(right-left)*i/10,y=-.232+.018*Math.sin(i*Math.PI/10);
        const next=[surface(x,y-.010,.054),surface(x,y+.010,.054)];
        if(i){face(old[0],old[1],next[0],5);face(old[1],next[1],next[0],5);}
        old=next;
      }
    }
    // Bevel the glazing with a raised frame and clipped Art Deco corners.
    for(const x of [-.23,.295,.525,.755,.985]){
      const outline=[[-1,-.85],[-.8,-1],[.8,-1],[1,-.85],[1,.6],[.63,1],[-.63,1],[-1,.6]];
      let last=[];
      for(const [w,h,lift] of [[.084,.103,.004],[.080,.099,.021],[.065,.083,.021],[.061,.078,.008]]){
        const ring=outline.map(([u,v])=>surface(x+u*w,.15+v*h,lift));
        if(last.length)for(let i=0;i<8;i++){
          const j=(i+1)%8;face(last[i],last[j],ring[i],3);face(last[j],ring[j],ring[i],3);
        }
        last=ring;
      }
    }
  }
  // The prow projects in front of the boiler. Give the medallion a planar face
  // and each plow runner a separate tip so their silhouette reads end-on as well.
  function plate(a,b,c,finish,outward){
    const mid=times(plus(plus(a,b),c),1/3);
    let best=Infinity,owner=cells[0];
    for(const cell of cells){
      const d=minus(cell.center,mid),dist=dot(d,d);if(dist<best){best=dist;owner=cell;}
    }
    let n=unit(cross(minus(b,a),minus(c,a)));if(dot(n,outward)<0)n=times(n,-1);
    for(const v of [a,b,c])vertex(owner.mesh,v,n,[0,finish]);
  }
  function frontDisc(cy,radius,profile){
    let last=[];
    for(const [scale,x,finish] of profile){
      const ring=Array.from({length:36},(_,i)=>[x,cy+radius*scale*Math.cos(i*TAU/36),radius*scale*Math.sin(i*TAU/36)]);
      if(last.length)for(let i=0;i<36;i++){
        const j=(i+1)%36,normal=[-.65,Math.cos(i*TAU/36),Math.sin(i*TAU/36)];
        plate(last[i],last[j],ring[i],finish,normal);
        if(scale)plate(last[j],ring[j],ring[i],finish,normal);
      }
      last=ring;
    }
  }
  frontDisc(.125,.257,[[1,-1.045,2],[1,-1.119,2],[.94,-1.143,3],[.87,-1.146,2],[.85,-1.151,3],[0,-1.153,6]]);
  frontDisc(.412,.063,[[1,-1.01,2],[1,-1.119,2],[.78,-1.132,3],[0,-1.135,7]]);
  for(const side of [-1,1]){
    const root=[-.61,-.095,side*.30],shoulder=[-.89,-.007,side*.32];
    const ridge=[-1.12,-.15,side*.35],tip=[-1.48,-.305,side*.31];
    const foot=[-.78,-.32,side*.385],toe=[-1.46,-.322,side*.37],inner=[-1.39,-.30,side*.17];
    const n=[0,.6,side];plate(root,shoulder,ridge,5,n);plate(root,ridge,foot,5,n);
    plate(ridge,tip,foot,5,n);plate(tip,toe,foot,3,n);plate(shoulder,inner,ridge,2,[0,1,0]);
    plate(inner,tip,ridge,3,[0,1,0]);plate(toe,inner,tip,2,[-1,0,0]);
    const brim=[-1.18,.477,side*.085],back=[-.81,.462,side*.15],edge=[-1.09,.394,side*.109];
    plate(brim,back,edge,5,n);plate(brim,[-1.18,.477,0],back,2,[0,1,0]);
  }
}
function leafMesh(angle,length,width,drop,berry){
  return sphereGrid((u,v)=>{
    function pos(t,s){
      const blade=Math.pow(Math.max(.00001,Math.sin(t*Math.PI)),.78);
      const w=(s*2-1)*width*blade*(1+.026*Math.sin(t*98));
      const h=(berry?.907:.64)+(berry?.115:.19)*Math.sin(t*Math.PI)-drop*t*t-.065*Math.abs(s*2-1)*blade+.09*Math.sin(t*3.6)*(s-.5)*blade;
      return [Math.cos(angle)*t*length-Math.sin(angle)*w,h,Math.sin(angle)*t*length+Math.cos(angle)*w];
    }
    const p=pos(u,v),n=unit(cross(minus(pos(u,v+.001),p),minus(pos(u+.001,v),p)));
    return [p,n,[u,v]];
  },14,54);
}
function stemMesh(shape){
  return sphereGrid((u,v)=>{
    const phi=u*TAU,rad=.049*(1-.44*v)*(1+.05*Math.sin(7*phi));
    const normal=[Math.cos(phi),.02,Math.sin(phi)];
    const h=shape==="berry"?.23:.19;
    return [[-.025+.13*v*v+normal[0]*rad,(shape==="berry"?.695:.60)+h*v,normal[2]*rad-.026*v],normal,[u,v]];
  },8,16);
}
function plinthMesh(){
  const ring=(w,y)=>Array.from({length:40},(_,i)=>{
    const corner=Math.floor(i/10),a=corner*Math.PI/2+(i%10)/9*Math.PI/2;
    const r=.12,x=(corner===0||corner===3?1:-1)*(w-r)+r*Math.cos(a);
    const z=(corner<2?1:-1)*(w-r)+r*Math.sin(a);
    return [x*.9397+z*.342,y,-x*.342+z*.9397];
  });
  const mesh=[],top=ring(1.54,-.984),edge=ring(1.57,-1.013),bottom=ring(1.55,-1.083);
  for(let i=0;i<top.length;i++){
    const j=(i+1)%top.length;
    for(const p of [[0,-.984,0],top[i],top[j]])vertex(mesh,p,[0,1,0]);
    for(const [a,b] of [[top,edge],[edge,bottom]]){
      const n=unit(cross(minus(b[i],a[i]),minus(a[j],a[i])));
      for(const p of [a[i],a[j],b[i],b[i],a[j],b[j]])vertex(mesh,p,times(n,-1));
    }
  }return mesh;
}
