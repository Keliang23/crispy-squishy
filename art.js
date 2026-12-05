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
  return cells;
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
