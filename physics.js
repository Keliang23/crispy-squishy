const TRAY_Y=-.984;
const GROUND_Y=-1.09;
function trayDistance(x,z){
  const u=Math.abs(.9397*x-.342*z),v=Math.abs(.342*x+.9397*z);
  return Math.hypot(Math.max(0,u-1.42),Math.max(0,v-1.42))-.12;
}
function supportHeight(x,z){
  const edge=trayDistance(x,z);
  if(edge<=0)return TRAY_Y;
  return edge<.03?TRAY_Y-edge*.97:GROUND_Y;
}
function rotateAroundY(p,a){
  const c=Math.cos(a),s=Math.sin(a);
  return [c*p[0]+s*p[2],p[1],c*p[2]-s*p[0]];
}

// Height is stored in world units. Transfers subtract exactly what they add.
class SpillSurface {
  constructor(runny){
    this.n=runny?89:65;this.runny=runny;this.dx=.069;this.h=new Float32Array(this.n*this.n);
    this.molten=new Float32Array(this.h.length);
    this.base=this.h.map((_,i)=>supportHeight(this.coord(i%this.n),this.coord(Math.floor(i/this.n))));
    this.mobility=runny?6.8:3.6;this.yieldSlope=runny?.013:.024;
    this.footprint=runny?2.7:2.15;
    this.active=0;this.volume=0;this.mesh=[];
  }
  coord(i){return (i-(this.n-1)/2)*this.dx;}
  deposit(x,z,volume){
    const mid=(this.n-1)/2;
    const cx=clamp(x/this.dx+mid,1,this.n-2),cz=clamp(z/this.dx+mid,1,this.n-2);
    const col=Math.round(cx),row=Math.round(cz);
    const footprint=this.footprint+Math.min(2.5,this.h[row*this.n+col]*11),weights=[];
    let total=0;
    const radius=Math.ceil(footprint+.5);
    for(let dz=-radius;dz<=radius;dz++)for(let dx=-radius;dx<=radius;dx++){
      const weight=Math.max(0,1-((col+dx-cx)**2+(row+dz-cz)**2)/(footprint*footprint))**1.6;
      if(!weight)continue;
      const i=clamp(row+dz,0,this.n-1)*this.n+clamp(col+dx,0,this.n-1);
      weights.push([i,weight]);total+=weight;
    }
    const height=volume/(total*this.dx*this.dx);
    for(const [i,weight] of weights){
      const layer=height*weight;this.h[i]+=layer;this.molten[i]+=layer;
    }
    this.volume+=volume;this.active=1;
  }
  wetAt(x,z){
    const mid=(this.n-1)/2;
    const col=Math.round(x/this.dx+mid),row=Math.round(z/this.dx+mid);
    if(col<0||row<0||col>=this.n||row>=this.n)return 0;
    return this.molten[row*this.n+col];
  }
  stir(from,to){
    const {n,dx,h,molten}=this,mid=(n-1)/2,brush=.23;
    let movedWax=false;
    const vx=to[0]-from[0],vz=to[1]-from[1],length=Math.hypot(vx,vz);
    if(length<.0005)return;
    const steps=Math.min(40,Math.ceil(length/(dx*.6)));
    for(let k=0;k<steps;k++){
      const cx=from[0]+vx*(k+.5)/steps,cz=from[1]+vz*(k+.5)/steps;
      const change=new Map();
      for(let row=Math.max(1,Math.floor((cz-brush)/dx+mid));row<=Math.min(n-2,Math.ceil((cz+brush)/dx+mid));row++){
        for(let col=Math.max(1,Math.floor((cx-brush)/dx+mid));col<=Math.min(n-2,Math.ceil((cx+brush)/dx+mid));col++){
          const i=row*n+col;
          if(molten[i]<=0)continue;
          const dist=Math.hypot(this.coord(col)-cx,this.coord(row)-cz)/brush;
          if(dist>=1)continue;
          const drag=(1-dist*dist)**2*Math.min(1,molten[i]/Math.max(.012,h[i]));
          const x=clamp(col+vx/steps/dx*drag,0,n-1.001),z=clamp(row+vz/steps/dx*drag,0,n-1.001);
          const a=Math.floor(x),b=Math.floor(z),fx=x-a,fz=z-b;
          for(const [j,w] of [[b*n+a,(1-fx)*(1-fz)],[b*n+a+1,fx*(1-fz)],[(b+1)*n+a,(1-fx)*fz],[(b+1)*n+a+1,fx*fz]]){
            if(j===i||w===0)continue;
            const moved=molten[i]*w;
            change.set(j,(change.get(j)||0)+moved);
            change.set(i,(change.get(i)||0)-moved);
          }
        }
      }
      for(const [i,delta] of change){h[i]+=delta;molten[i]+=delta;}
      if(change.size){this.active=1;movedWax=true;}
    }
    return movedWax;
  }
  step(dt){
    if(this.active<=0)return;
    const {h,n,base,molten}=this,rate=Math.min(.17,dt*this.mobility);
    this.active=0;
    // A thin film sets first. Later pours add a mobile layer over the solid relief.
    for(let i=0;i<h.length;i++)if(molten[i]>0){
      molten[i]=Math.max(0,molten[i]-dt*(this.runny?.010:.014));
      if(molten[i]>0)this.active=1;
    }
    if(!this.active)return;
    const flux=(a,b)=>{
      const diff=h[a]+base[a]-h[b]-base[b];
      const src=diff>0?a:b,dst=diff>0?b:a;
      if(h[dst]<.0004 && h[src]<(this.runny?.035:.055))return;
      const mobile=molten[src];
      if(mobile<=0)return;
      const fraction=mobile/h[src];
      const amount=Math.min(mobile,rate*fraction*Math.max(0,Math.abs(diff)-this.yieldSlope));
      molten[src]-=amount;molten[dst]+=amount;
      h[src]-=amount;h[dst]+=amount;
    };
    for(let i=0;i<h.length;i++){
      if(i%n!==n-1 && (h[i]>.0001||h[i+1]>.0001))flux(i,i+1);
      if(i+n<h.length && (h[i]>.0001||h[i+n]>.0001))flux(i,i+n);
    }
  }
  geometry(){
    const {h,n,dx,base}=this,out=[],threshold=this.runny?.0065:.012;
    const sample=i=>{
      const col=i%n,row=Math.floor(i/n);
      const nx=((h[i-(col>0?1:0)]-h[i+(col<n-1?1:0)]))/(2*dx);
      const nz=((h[i-(row>0?n:0)]-h[i+(row<n-1?n:0)]))/(2*dx);
      const meniscus=1+2.2*Math.exp(-Math.abs(h[i]-threshold)/.022);
      const x=this.coord(col),z=this.coord(row);
      return {heat:h[i]>0?this.molten[i]/h[i]:0,edge:trayDistance(x,z),p:[x,base[i]+.002+h[i],z],n:unit([nx*meniscus,1,nz*meniscus]),h:h[i]};
    };
    const tri=(a,b,c)=>{
      let poly=[];const points=[a,b,c];
      for(let j=0;j<3;j++){
        const v=points[j],w=points[(j+1)%3];if(v.h>=threshold)poly.push(v);
        if((v.h>=threshold)!==(w.h>=threshold)){
          const f=(threshold-v.h)/(w.h-v.h);poly.push({p:mix3(v.p,w.p,f),n:unit(mix3(v.n,w.n,f)),edge:v.edge+(w.edge-v.edge)*f,heat:v.heat+(w.heat-v.heat)*f,h:threshold});
        }
      }
      if(poly.length<3)return;
      const emit=(ring,y)=>{
        for(let k=1;k<ring.length-1;k++)for(const v of [ring[0],ring[k],ring[k+1]])
          vertex(out,[v.p[0],y+.002+v.h-threshold*Math.exp(-(v.h-threshold)/.012),v.p[2]],v.n,[v.h,1+v.heat]);
      };
      if(poly.every(v=>v.edge<=0)){emit(poly,TRAY_Y);return;}
      if(poly.every(v=>v.edge>0)){emit(poly,GROUND_Y);return;}
      // Split exactly where the tray ends instead of draping a grid cell across the lip.
      const top=[],ground=[],rim=[];
      for(let j=0;j<poly.length;j++){
        const v=poly[j],w=poly[(j+1)%poly.length];(v.edge<=0?top:ground).push(v);
        if((v.edge<=0)===(w.edge<=0))continue;
        const t=v.edge/(v.edge-w.edge);
        const joint={p:mix3(v.p,w.p,t),n:unit(mix3(v.n,w.n,t)),h:Math.min(v.h,w.h,.012),heat:v.heat+(w.heat-v.heat)*t};
        top.push(joint);ground.push(joint);rim.push(joint);
      }
      emit(top,TRAY_Y);emit(ground,GROUND_Y);
      if(rim.length===2){
        const [a,b]=rim,normal=unit([b.p[2]-a.p[2],0,a.p[0]-b.p[0]]);
        if(dot(normal,a.p)<0)for(let k=0;k<3;k++)normal[k]*=-1;
        for(const [v,y,offset] of [[a,TRAY_Y,0],[b,TRAY_Y,0],[a,GROUND_Y,.037],[a,GROUND_Y,.037],[b,TRAY_Y,0],[b,GROUND_Y,.037]]){
          vertex(out,[v.p[0]+normal[0]*offset,y+.002+v.h,v.p[2]+normal[2]*offset],normal,[v.h,1+v.heat]);
        }
      }
    };
    for(let z=0;z<n-1;z++)for(let x=0;x<n-1;x++){
      const i=z*n+x;if(Math.max(h[i],h[i+1],h[i+n],h[i+n+1])<threshold)continue;
      const a=sample(i),b=sample(i+1),c=sample(i+n),d=sample(i+n+1);
      tri(a,c,b);tri(b,c,d);
    }
    this.mesh=out;return out;
  }
}
// Side trail and terminal drop reference: Ember, CandleView.kt (MIT), lines 374-398.
// https://github.com/sumitraj-saroj/Ember/blob/6a0257f410a35998c078d3b366e9a78d4b83a051/app/src/main/kotlin/app/ember/focus/ui/candle/CandleView.kt
// Here the trail follows a 3D shell and is fed by displaced wax volume.
class WaxTrail {
  constructor(cell,shape,runny){
    const low=cell.ring.reduce((a,b)=>a[1]<b[1]?a:b);
    const lip=unit(mix3(cell.dir,low,.90)),theta=Math.acos(clamp(lip[1],-1,1));
    const azimuth=Math.atan2(lip[2],lip[0]);
    this.runny=runny;this.inlet=0;this.bead=0;this.hot=0;this.neckAge=0;
    this.inletHold=runny?.00095:.00145;this.capacity=runny?.0036:.0048;
    this.layers=new Float64Array(32);
    this.path=[];
    const stop=Math.min(Math.PI,Math.max(theta+.20,2.04+.10*Math.sin(azimuth*4)));
    for(let i=0;i<=32;i++){
      const t=i/32,lat=theta+(stop-theta)*t;
      const lon=azimuth+.048*Math.sin(t*3.6+azimuth)*Math.sin(Math.PI*t);
      const dir=[Math.sin(lat)*Math.cos(lon),Math.cos(lat),Math.sin(lat)*Math.sin(lon)];
      const [p,n]=surfaceSample(dir,shape),last=this.path[i-1];
      this.path.push({p,n,dir,s:last?last.s+Math.hypot(...minus(p,last.p)):0});
    }
    this.end=this.path[this.path.length-1];
    for(let i=0;i<this.path.length;i++){
      const a=this.path[Math.max(0,i-1)],b=this.path[Math.min(32,i+1)],pt=this.path[i];
      pt.side=unit(cross(pt.n,minus(b.p,a.p)));
      // Sample a curved transverse slice once, so even a wide puddle hugs the fruit.
      const sidePoint=fruitSurface(unit(plus(pt.dir,times(pt.side,.19))),shape);
      pt.curve=dot(minus(sidePoint,pt.p),pt.n)/(.19*.19);
    }
  }
  get length(){
    for(let i=31;i>=0;i--)if(this.layers[i]>.000004)return this.path[i+1].s;
    return 0;
  }
  get volume(){return this.inlet+this.bead+this.layers.reduce((a,b)=>a+b,0);}
  advance(dt,budget,force){
    const feed=Math.min(budget,dt*(this.runny?.0088:.0068)*(.65+.45*force));
    this.inlet+=feed;
    this.hot=feed>0?1:Math.max(0,this.hot-dt*.21);
    const spill=Math.min(Math.max(0,this.inlet-this.inletHold),dt*9*Math.max(0,this.inlet-this.inletHold*.78))*this.hot;
    this.inlet-=spill;this.layers[0]+=spill;
    // Shallow portions pin to the shell. A deeper upstream layer overtakes them.
    for(let i=31;i>=0;i--){
      const ds=Math.max(.003,this.path[i+1].s-this.path[i].s);
      const slope=clamp((this.path[i].p[1]-this.path[i+1].p[1])/ds,.08,1);
      const lower=i/31,area=this.layers[i]/ds,retained=.0008+.0023*lower**2;
      const speed=(this.runny?.72:.54)*Math.sqrt(slope)*(1-.54*lower**2)*clamp((area-retained)/.007,0,1.8);
      let moved=Math.max(0,this.layers[i]-ds*retained)*Math.min(.9,speed*dt/ds)*this.hot;
      // A narrowing neck limits inflow; excess stays on the shell for the next drop.
      if(i===31)moved=Math.min(moved,Math.max(0,this.capacity*1.08-this.bead));
      this.layers[i]-=moved;
      if(i===31)this.bead+=moved;else this.layers[i+1]+=moved;
    }
    if(this.bead>=this.capacity)this.neckAge+=dt;
    return feed;
  }
  get detachTime(){return this.runny?.67:.91;}
  pendant(){
    const r=Math.cbrt(3*this.bead/(4*Math.PI)),neck=clamp((this.neckAge/this.detachTime-.48)/.52);
    const root=plus(this.end.p,times(this.end.n,.007));
    const center=plus(root,times(this.end.n,r*.67));
    center[1]-=r*(.68+1.45*neck*neck);
    return {root,center,r,neck};
  }
  mesh(out){
    if(!this.inlet && !this.volume)return;
    const rows=[],uvHeat=1+this.hot;
    const fullness=clamp(this.inlet/this.inletHold,0,2);
    const poolWidth=(this.runny?.118:.153)*Math.sqrt(fullness);
    const poolDepth=(this.runny?.027:.035)*Math.sqrt(fullness);
    const append=(pt,center,w,d,skew)=>{
      const row=[];
      for(let j=0;j<=12;j++){
        const u=(j-6)/6,offset=w*u*(1+skew*u);
        const dome=(1-u*u)**1.45;
        const layer=d*dome;
        const lift=.0012+pt.curve*offset*offset+layer;
        row.push([plus(plus(center,times(pt.side,offset)),times(pt.n,lift)),pt.n,[Math.max(.001,layer),uvHeat]]);
      }
      rows.push(row);
    };
    // The meniscus widens backwards along the lip before the lower edge spills.
    const lip=this.path[0],up=unit(minus(lip.p,this.path[1].p));
    for(let k=0;k<5;k++){
      const t=(5-k)/5,away=t*.09*Math.sqrt(fullness);
      const spread=Math.sqrt(Math.max(.0005,1-t*t));
      append(lip,plus(lip.p,times(up,away)),poolWidth*spread,poolDepth*spread,.16);
    }
    for(let i=0;i<=32;i++){
      const pt=this.path[i],a=Math.min(31,i),b=Math.max(0,i-1);
      const areaAt=k=>this.layers[k]/Math.max(.003,this.path[k+1].s-this.path[k].s);
      const area=(areaAt(a)+areaAt(b))*.5;
      const reservoir=Math.exp(-((pt.s/.102)**2));
      const belly=Math.exp(-(((this.end.s-pt.s-.10)/.13)**2));
      const taper=clamp((this.end.s-pt.s)/.105);
      const contact=.12+.88*taper*taper*(3-2*taper);
      const width=Math.max(reservoir*poolWidth,Math.sqrt(area)*(.84+.36*belly+.15*reservoir))*contact;
      const thickness=area/Math.max(.006,1.35*width/contact);
      const depth=Math.max(reservoir*poolDepth,thickness)*(.30+.70*Math.sqrt(contact));
      append(pt,pt.p,width,depth,.12*Math.sin(pt.s*11+.7)+.1*reservoir);
      if(width<.001 && i>0)break;
    }
    // Surface normals include the downhill change in thickness and the curved shell.
    for(let i=0;i<rows.length;i++){
      const before=rows[Math.max(0,i-1)],after=rows[Math.min(rows.length-1,i+1)];
      const row=rows[i];
      for(let j=0;j<row.length;j++){
        const across=minus(row[Math.min(12,j+1)][0],row[Math.max(0,j-1)][0]);
        const grad=cross(minus(after[j][0],before[j][0]),across);
        if(dot(grad,grad)>1e-14)row[j][1]=times(unit(grad),dot(grad,row[j][1])<0?-1:1);
      }
      if(i)joinWaxRings(out,before,row);
    }
    if(this.bead>.000001){
      const {root,center,r,neck}=this.pendant();
      waxPendantMesh(out,root,center,r,neck,uvHeat);
    }
  }
}
function joinWaxRings(out,a,b){
  for(let j=1;j<a.length;j++)for(const v of [a[j-1],b[j-1],a[j],a[j],b[j-1],b[j]])vertex(out,...v);
}
// Revolved profile with a narrow attachment and a rounded underside.
function waxPendantMesh(out,root,center,r,full,heat){
  let previous=null;
  const axis=unit(minus(center,root));
  const side=unit(cross(Math.abs(axis[1])>.88?[1,0,0]:[0,1,0],axis)),other=cross(axis,side);
  const length=Math.hypot(...minus(center,root));
  const profile=[[0,.45],[.13,.50-.43*full],[.37,.67-.44*full],[.66,.85-.12*full],[1,1]];
  const sections=profile.map(([t,w])=>[length*t,r*w]);
  for(let i=1;i<=6;i++){const a=i*Math.PI/12;sections.push([length+r*Math.sin(a),r*Math.cos(a)]);}
  for(let i=0;i<sections.length;i++){
    const [along,width]=sections[i],last=sections[Math.max(0,i-1)],next=sections[Math.min(i+1,sections.length-1)];
    const slope=(next[1]-last[1])/Math.max(.00001,next[0]-last[0]);
    const p=plus(root,times(axis,along)),ring=[];
    for(let j=0;j<=14;j++){
      const a=j*TAU/14,dir=plus(times(side,Math.cos(a)),times(other,Math.sin(a)));
      ring.push([plus(p,times(dir,width)),unit(minus(dir,times(axis,slope))),[Math.max(.01,r),heat]]);
    }
    if(previous)joinWaxRings(out,previous,ring);
    previous=ring;
  }
}
class FillingPhysics {
  constructor(r){
    this.recipe=r;this.runny=r.fill==="juice";this.fluid=!!materials[r.fill].liquid;
    this.rand=seeded(r.seed^5929);this.remaining=.62;this.particles=[];this.sources=new Map();
    this.surface=new SpillSurface(this.runny);this.trails=new Map();
    this.marks=[];this.folds=[];
    this.impacts=0;
  }
  squeeze(cell,delta,pressure){
    let mark=this.marks.find(m=>m.cell===cell);
    if(!mark){if(this.marks.length===8)this.marks.shift();mark={cell,depth:0};this.marks.push(mark);}
    // Clay stores the main indentation in the body; the surface mark adds fingertip detail.
    const clay=this.recipe.fill==="clay";
    mark.depth=clamp(mark.depth+delta*(clay?.15:this.fluid?.22:.65),0,clay?.10:this.fluid?.14:.38);
    if(!this.fluid)return true;
    const volume=Math.min(this.remaining,delta*(this.runny?.046:.034));
    if(volume<=0)return false;
    if(!this.trails.has(cell))this.trails.set(cell,new WaxTrail(cell,this.recipe.shape,this.runny));
    this.remaining-=volume;this.sources.set(cell,(this.sources.get(cell)||0)+volume);cell.force=pressure;
    return true;
  }
  step(dt,yaw,height){
    if(!this.fluid){
      const decay=this.recipe.fill==="foam"?1.45:this.recipe.fill==="slime"?2.7:0;
      for(const m of this.marks){m.depth*=Math.exp(-decay*dt);if(m.depth<.001)m.depth=0;}
      return decay>0 && this.marks.some(m=>m.depth>0);
    }
    let cooling=false;
    for(const [cell,trail] of this.trails){
      const budget=this.sources.get(cell)||0;
      const used=trail.advance(dt,budget,cell.force||0);
      if(budget-used<1e-10)this.sources.delete(cell);else this.sources.set(cell,budget-used);
      if(trail.bead>0){
        const {center,r}=trail.pendant();
        const p=this.worldPoint(center,yaw,height);
        if(p[1]-r<=supportHeight(p[0],p[2])+.002){
          this.surface.deposit(p[0],p[2],trail.bead);trail.bead=0;
        }else if(trail.neckAge>=trail.detachTime){
          const volume=trail.bead*.94;
          this.particles.push({pos:p,v:[0,-.12,0],r:Math.cbrt(3*volume/(4*Math.PI)),volume});
          trail.bead-=volume;trail.neckAge=0;
        }
        if(!trail.bead)trail.neckAge=0;
      }
      if(trail.hot>0 || trail.neckAge>0)cooling=true;
    }
    const live=this.particles;
    this.solveWaxContacts(dt);
    for(let i=live.length-1;i>=0;i--){
      const p=live[i];p.v[1]-=4.8*dt;p.pos=plus(p.pos,times(p.v,dt));
      if(p.pos[1]-p.r<=supportHeight(p.pos[0],p.pos[2])+.002){
        this.surface.deposit(p.pos[0],p.pos[2],p.volume);
        this.impacts=Math.max(this.impacts,Math.min(1,Math.abs(p.v[1])*.35));live.splice(i,1);
      }
    }
    this.surface.step(dt);
    return cooling || live.length>0 || this.sources.size>0 || this.surface.active>0;
  }
  knead(cell,end,travel,shells){
    if(travel<=0 || cell.damage<.38 || this.recipe.fill==="foam")return;
    const amount=Math.min(travel,.28),dir=minus(end,cell.center),length2=dot(dir,dir);
    const proximity=p=>{
      const delta=minus(p,cell.center),t=clamp(dot(delta,dir)/Math.max(.0001,length2));
      const separation=minus(delta,times(dir,t));
      return Math.exp(-dot(separation,separation)/.105);
    };
    let wax=0,chips=0;
    for(const trail of this.trails.values()){
      const rub=amount*trail.hot*.93;
      if(!rub)continue;
      const picked=trail.inlet*rub*proximity(trail.path[0].p);
      wax+=picked;trail.inlet-=picked;
      for(let i=0;i<trail.layers.length;i++){
        const pick=trail.layers[i]*rub*proximity(trail.path[i].p);
        trail.layers[i]-=pick;wax+=pick;
      }
    }
    for(const c of shells){
      if(c.flight || c.damage<.46)continue;
      const near=proximity(c.center);if(near<.10)continue;
      const rubbed=(1-c.groundIn)*near*amount*(.75+1.05*c.adhesion);
      c.groundIn=(c.groundIn||0)+rubbed;chips+=rubbed;
      c.family.work+=near*amount/c.family.members.length;
    }
    let fold=this.folds.find(f=>f.cell===cell);
    if(!fold && (wax>0 || chips>.001)){
      if(this.folds.length<8){fold={cell,end:end.slice(),wax:0,chips:0,work:0};this.folds.push(fold);}
      else fold=this.folds.reduce((a,b)=>proximity(a.cell.center)>proximity(b.cell.center)?a:b);
    }
    if(fold){
      fold.end=mix3(fold.end,end,.4);fold.wax+=wax;fold.chips+=chips;fold.work+=amount;
      // Kneading shears the actual soft body; some of that displacement remains after release.
      const delta=minus(end,cell.center);
      for(const c of [cell,...cell.neighbors]){
        const gain=amount*.18*proximity(c.center)*c.damage;
        for(let k=0;k<3;k++)c.crease[k]=clamp(c.crease[k]+delta[k]*gain,-.34,.34);
      }
      const embedded=(1-Math.exp(-2*fold.chips))/(1+.30*fold.work);
      return {chips,wax,embedded};
    }
  }
  worldPoint(rest,yaw,height){
    const p=rotateAroundY(plus(rest,this.body.sample(rest)),yaw);p[1]+=height;return p;
  }
  shellMesh(){const out=[];for(const trail of this.trails.values())trail.mesh(out);return out;}
  // Adapted from LiquidFun SolveViscous and SolveTensile (see LiquidFun-notice.txt).
  // Contacts use spatial neighbors in 3D. Each impulse is shared by parcel mass.
  solveWaxContacts(dt){
    if(this.particles.length<2)return;
    const sorted=this.particles.slice().sort((a,b)=>a.pos[0]-b.pos[0]);
    const reach=this.runny?.17:.20,contacts=[];
    const weight=new Float32Array(sorted.length),normal=new Float32Array(sorted.length*3);
    for(let a=0;a<sorted.length;a++){
      const pa=sorted[a].pos;
      for(let b=a+1;b<sorted.length;b++){
        const pb=sorted[b].pos,dx=pb[0]-pa[0];
        if(dx>=reach)break;
        const dy=pb[1]-pa[1],dz=pb[2]-pa[2],distance=Math.hypot(dx,dy,dz);
        if(distance>=reach || distance<1e-7)continue;
        const w=1-distance/reach,n=[dx/distance,dy/distance,dz/distance];
        const balance=(1-w)*w;
        weight[a]+=w;weight[b]+=w;
        for(let axis=0;axis<3;axis++){
          normal[3*a+axis]-=balance*n[axis];normal[3*b+axis]+=balance*n[axis];
        }
        contacts.push({a,b,w,n});
      }
    }
    const viscosity=1-Math.exp(-dt*(this.runny?7:15));
    const tension=this.runny?2.8:5.6;
    for(const {a,b,w,n} of contacts){
      const first=sorted[a],second=sorted[b],volume=first.volume+second.volume;
      let curvature=0;
      for(let k=0;k<3;k++)curvature+=(normal[3*b+k]-normal[3*a+k])*n[k];
      const pressure=weight[a]+weight[b]-2+.48*curvature;
      const push=dt*tension*w*clamp(pressure,-2,2.5);
      for(let k=0;k<3;k++){
        const drag=viscosity*w*(second.v[k]-first.v[k]);
        const impulse=drag-push*n[k];
        first.v[k]+=impulse*(2*second.volume/volume);
        second.v[k]-=impulse*(2*first.volume/volume);
      }
    }
  }
  streamMesh(){
    const out=[];
    for(const p of this.particles){
      const root=plus(p.pos,[0,p.r*1.16,0]);
      waxPendantMesh(out,root,p.pos,p.r,0,0);
    }
    return out;
  }
}
