// A persistent height field in rest space. Both the lining and its attached wax
// sample it, so a groove stays with the clay when the toy rotates or stretches.
class ClayRelief {
  static size=40;
  constructor(){
    this.size=ClayRelief.size;this.data=new Float32Array(this.size**3);this.dirty=true;this.worked=false;
  }
  stamp(p,normal,amount,side=null){
    if(amount<=0)return;
    const n=this.size,spacing=2.6/(n-1),radius=.42;
    const lo=p.map(v=>Math.max(0,Math.ceil((v-radius+1.3)/spacing)));
    const hi=p.map(v=>Math.min(n-1,Math.floor((v+radius+1.3)/spacing)));
    for(let z=lo[2];z<=hi[2];z++)for(let y=lo[1];y<=hi[1];y++)for(let x=lo[0];x<=hi[0];x++){
      const dx=x*spacing-1.3-p[0],dy=y*spacing-1.3-p[1],dz=z*spacing-1.3-p[2];
      const h=dx*normal[0]+dy*normal[1]+dz*normal[2];
      const r2=Math.max(0,dx*dx+dy*dy+dz*dz-h*h);
      if(r2>.095 || Math.abs(h)>.28)continue;
      const edge=(Math.sqrt(r2)-.17)/.065;
      const across=side?dx*side[0]+dy*side[1]+dz*side[2]:0;
      const bank=side ? .16+.84*clamp(across*across/Math.max(r2,.0001)) : 1;
      const profile=.35*bank*Math.exp(-edge*edge)-Math.exp(-r2/.012);
      const i=x+n*(y+n*z),old=this.data[i],limit=profile<0?.20:.13;
      const headroom=1-clamp(Math.sign(profile)*old/limit);
      this.data[i]=clamp(old+amount*profile*Math.exp(-h*h/.032)*headroom,-.20,.13);
    }
    this.dirty=this.worked=true;
  }
  stroke(from,to,normal,travel,strength){
    const delta=minus(to,from),length=Math.hypot(...delta);
    if(!length || length>.48 || !travel)return;
    const side=unit(cross(normal,delta));
    const steps=Math.max(1,Math.ceil(length/.045)),amount=Math.min(travel,length,.48)*strength/steps;
    for(let i=0;i<steps;i++)this.stamp(mix3(from,to,(i+.5)/steps),normal,amount,side);
  }
  height(p){
    if(!this.worked)return 0;
    const n=this.size,t=p.map(v=>clamp(v/2.6+.5)*(n-1));
    const i=t.map(v=>Math.min(n-2,Math.floor(v))),f=t.map((v,j)=>v-i[j]);
    let value=0;
    for(let z=0;z<2;z++)for(let y=0;y<2;y++)for(let x=0;x<2;x++){
      value+=this.data[i[0]+x+n*(i[1]+y+n*(i[2]+z))]*(x?f[0]:1-f[0])*(y?f[1]:1-f[1])*(z?f[2]:1-f[2]);
    }
    return value;
  }
}
// The damped spring network carries the core and its attached wax.
class SquishyBody {
  constructor(cells,kind){
    this.cells=cells;this.kind=kind;this.tacky=kind!=="foam";this.grip=null;this.bonds=[];
    this.relief=kind==="clay"?new ClayRelief():null;
    this.spreadGrips=[];this.size=8;this.field=new Float32Array(this.size**3*4);this.weights=[];
    this.restGrid=[];this.gridEdges=[];
    const corners=new Map();
    for(const c of cells){
      c.shift=[0,0,0];c.vel=[0,0,0];c.crease=[0,0,0];c.neighbors=new Set();
      if(kind==="clay")c.mold=[0,0,0];
      for(const v of c.ring){
        const peers=corners.get(v)||[];
        for(const other of peers){c.neighbors.add(other);other.neighbors.add(c);}
        peers.push(c);corners.set(v,peers);
      }
    }
    for(let z=0;z<this.size;z++)for(let y=0;y<this.size;y++)for(let x=0;x<this.size;x++){
      const p=[x,y,z].map(v=>(v/(this.size-1)-.5)*2.6);
      const index=this.restGrid.length;
      this.restGrid.push(p);
      for(const stride of [x && 1,y && this.size,z && this.size**2]){
        if(stride)this.gridEdges.push([4*(index-stride),4*index]);
      }
      const closest=cells.map(c=>({c,w:1/(.043+dot(minus(c.center,p),minus(c.center,p)))**2.7})).sort((a,b)=>b.w-a.w).slice(0,6);
      const total=closest.reduce((sum,q)=>sum+q.w,0);
      for(const q of closest)q.w/=total;
      this.weights.push(closest);
    }
  }
  sample(p){
    const n=this.size,t=p.map(v=>clamp(v/2.6+.5)*(n-1)),i=t.map(v=>Math.min(n-2,Math.floor(v))),f=t.map((v,j)=>v-i[j]),v=[0,0,0];
    for(let z=0;z<2;z++)for(let y=0;y<2;y++)for(let x=0;x<2;x++){
      const k=4*(i[0]+x+n*(i[1]+y+n*(i[2]+z))),w=(x?f[0]:1-f[0])*(y?f[1]:1-f[1])*(z?f[2]:1-f[2]);
      for(let j=0;j<3;j++)v[j]+=w*this.field[k+j];
    }
    const height=this.relief?.height(p);
    return height?plus(v,times(unit(p),height)):v;
  }
  position(c){return plus(c.center,this.sample(c.center));}
  compress(contacts,load,motion=0){
    if(this.kind!=="clay" || !contacts.length || load<=0)return;
    const [a,b]=contacts,pair=b && a!==b;
    const exposure=pair?(a.damage+b.damage)/2:a.damage;
    const work=load*clamp((exposure-.22)/.65)*(1+.22*motion);
    if(!work)return;
    const center=pair?mix3(a.center,b.center,.5):a.center;
    const axis=pair?unit(minus(b.center,a.center)):a.dir;
    const halfSpan=pair?Math.hypot(...minus(a.center,b.center))*.5:0;
    for(const cell of this.cells){
      const offset=minus(cell.center,center),along=dot(offset,axis);
      const radial=minus(offset,times(axis,along)),radius2=dot(radial,radial);
      const end=Math.max(0,Math.abs(along)-halfSpan);
      const weight=Math.exp(-radius2/(pair?.48:.23)-end*end/.22);
      if(weight<.018)continue;
      // Shorten the material between the pads; the displaced clay gathers at the sides.
      const flow=plus(times(axis,pair?-.60*along:-.42),times(radial,pair?.26:.18));
      const length=Math.hypot(...flow),goal=times(flow,Math.min(1,.47/(length||1)));
      const gain=1-Math.exp(-2.1*work*weight);
      for(let j=0;j<3;j++)cell.mold[j]+=(goal[j]-cell.mold[j])*gain;
    }
  }
  pullOffset(move){
    const length=Math.hypot(...move);
    if(!length)return move;
    // A small tug takes up slack. Sustained travel yields progressively more clay.
    const distance=this.kind==="clay"?Math.min(.95,length*(.23+.49*length/(length+.39))):Math.min(1.35,length);
    return times(move,distance/length);
  }
  moveGrip(grip,move,motion){
    grip.delta=plus(grip.start,this.pullOffset(move));
    if(this.kind!=="clay" || motion===undefined)return;
    const stroke=minus(move,grip.previous||[0,0,0]);
    grip.previous=move;
    const exposure=clamp((grip.c.damage-.25)/.65);
    // Accumulate only new travel. Pausing the finger must not undo its last stroke.
    const slip=plus(grip.slip||[0,0,0],times(stroke,.14*motion*exposure));
    grip.slip=times(slip,Math.min(1,.10/(Math.hypot(...slip)||1)));
    grip.delta=plus(grip.delta,grip.slip);
    if(!exposure || !Math.hypot(...stroke))return;
    for(const c of this.cells){
      const offset=minus(c.center,grip.c.center),r2=dot(offset,offset);
      if(r2>.8)continue;
      const yieldAmount=exposure*(.34+.095*motion)*Math.exp(-r2/.17);
      const mold=plus(c.mold,times(stroke,yieldAmount));
      c.mold=times(mold,Math.min(1,.47/(Math.hypot(...mold)||1)));
    }
  }
  drag(c,delta,dest,motion){
    if(!this.grip || this.grip.c!==c)this.grip={c,start:c.shift.slice()};
    const g=this.grip;this.moveGrip(g,delta,motion);g.dest=dest;
    if(Math.hypot(...delta)>.32 && !dest)this.bonds=this.bonds.filter(b=>
      Math.min(Math.hypot(...minus(b.a.center,c.center)),Math.hypot(...minus(b.b.center,c.center)))>.36);
  }
  spread(a,b,da,db,motionA,motionB){
    if(a===b || !a || !b)return;
    if(!this.spreadGrips.length){
      this.spreadGrips=[a,b].map(c=>({c,start:c.shift.slice()}));
    }
    this.moveGrip(this.spreadGrips[0],da,motionA);
    this.moveGrip(this.spreadGrips[1],db,motionB);
    if(Math.hypot(...minus(da,db))>.38){
      this.bonds=this.bonds.filter(bond=>![a,b].some(c=>
        Math.min(Math.hypot(...minus(bond.a.center,c.center)),Math.hypot(...minus(bond.b.center,c.center)))<.36));
    }
  }
  release(stick){
    const g=this.grip;this.grip=null;this.spreadGrips=[];
    if(!stick || !g?.dest || !this.tacky)return false;
    const a=g.c,b=g.dest;
    if(this.bonds.some(v=>v.a===a && v.b===b || v.a===b && v.b===a))return false;
    // Both surfaces move towards the seam. A small separation preserves the fold.
    const seam=mix3(plus(a.center,g.delta),this.position(b),.70);
    if(this.bonds.length===8)this.bonds.shift();
    this.bonds.push({a,b,seam,biasA:[0,0,0],biasB:[0,0,0]});return true;
  }
  // Project steep displacement gradients onto neighbouring nodes. A bound on all
  // three column lengths also bounds the gradient throughout a trilinear cell.
  limitStrain(){
    const f=this.field,limit=.53*2.6/(this.size-1);
    for(let pass=0;pass<8;pass++){
      let peak=0;
      for(const [a,b] of this.gridEdges){
        const x=f[b]-f[a],y=f[b+1]-f[a+1],z=f[b+2]-f[a+2],sq=x*x+y*y+z*z;
        peak=Math.max(peak,sq);
        if(sq<=limit*limit)continue;
        const w=.5*(1-limit/Math.sqrt(sq));
        f[a]+=w*x;f[b]-=w*x;f[a+1]+=w*y;f[b+1]-=w*y;f[a+2]+=w*z;f[b+2]-=w*z;
      }
      if(peak<=limit*limit*1.002)return;
    }
    let peak=limit;
    for(const [a,b] of this.gridEdges)peak=Math.max(peak,Math.hypot(f[b]-f[a],f[b+1]-f[a+1],f[b+2]-f[a+2]));
    if(peak>limit)for(let i=0;i<f.length;i++)f[i]*=limit/peak;
  }
  step(dt,pressure,axis,contacts,remaining,floor,marks=[]){
    const cells=this.cells;
    const crush=this.kind==="foam"?0:cells.reduce((sum,c)=>sum+c.damage,0)/cells.length;
    const acc=cells.map(c=>{
      const p=c.center,ax=dot(p,axis),broken=c.damage;
      const loss=this.kind==="jam"||this.kind==="juice"?1-remaining:0;
      const clay=this.kind==="clay";
      const desired=plus(c.crease,times(axis,-ax*(clay?.08:.28)*pressure));
      if(clay)for(let j=0;j<3;j++)desired[j]+=c.mold[j];
      desired[0]+=.13*crush*p[0];desired[2]+=.13*crush*p[2];
      desired[1]-=(clay?.20:.46)*crush*(p[1]+.83);
      desired[1]+=(1-Math.min(1,Math.abs(ax)))*(clay?.025:.11)*pressure;
      for(const finger of contacts){
        const d=minus(p,finger.center),r=dot(d,d);
        const indentation=-.22*Math.exp(-r/.16)+.094*Math.exp(-((Math.sqrt(r)-.53)**2)/.05);
        const amount=pressure*indentation*(clay?.48:1);
        for(let j=0;j<3;j++)desired[j]+=c.dir[j]*amount;
        if(broken>.42 && pressure>.30 && !clay && this.kind!=="foam"){
          const creep=(this.kind==="slime"?.24:.87)*dt*broken*pressure;
          for(let j=0;j<3;j++)c.crease[j]+=(c.dir[j]*indentation-c.crease[j])*creep;
        }
      }
      desired[1]-=(loss*.32+.057)*broken*(.75+.45*p[1]);
      for(let j=0;j<3;j++)desired[j]-=c.dir[j]*loss*broken*.085;
      if(c.wet && !clay && this.kind!=="foam"){
        const swell=c.wet*(.045+pressure*.19);
        for(let j=0;j<3;j++)desired[j]+=swell*c.dir[j];
        desired[1]-=.12*c.wet;
      }
      const force=minus(desired,c.shift),k=this.kind==="foam"?46:88;
      for(let j=0;j<3;j++)force[j]=force[j]*k-(clay?19:14)*c.vel[j];
      for(const o of c.neighbors)for(let j=0;j<3;j++)force[j]+=(o.shift[j]-c.shift[j])*17/c.neighbors.size;
      return force;
    });
    const attract=(anchor,delta,k,radius)=>{
      for(let i=0;i<cells.length;i++){
        const c=cells[i],d=minus(c.center,anchor.center),w=Math.exp(-dot(d,d)/radius);
        if(w<.012)continue;
        for(let j=0;j<3;j++)acc[i][j]+=(delta[j]-c.shift[j])*w*k;
      }
    };
    for(const {a,b,seam,biasA,biasB} of this.bonds){
      for(const [node,bias] of [[a,biasA],[b,biasB]]){
        const error=minus(seam,this.position(node));
        for(let j=0;j<3;j++)bias[j]=clamp(bias[j]+error[j]*dt*6,-.84,.84);
        attract(node,plus(minus(seam,node.center),bias),540,.12);
      }
    }
    for(const {c:anchor,delta} of this.grip?.delta?[this.grip]:this.spreadGrips){
      attract(anchor,delta,590,.13+.12*clamp(Math.hypot(...delta)));
    }
    let moving=false;
    for(let i=0;i<cells.length;i++){
      const c=cells[i];
      for(let j=0;j<3;j++){c.vel[j]+=acc[i][j]*dt;c.shift[j]+=c.vel[j]*dt;}
      if(c.center[1]+c.shift[1]<floor){
        c.shift[1]=floor-c.center[1];c.vel[1]=Math.max(0,c.vel[1]);
      }
      if(Math.hypot(...c.vel)>.003)moving=true;
    }
    for(let i=0;i<this.weights.length;i++){
      const k=i*4;for(let j=0;j<3;j++){
        let v=0;for(const q of this.weights[i])v+=q.w*q.c.shift[j];this.field[k+j]=v;
      }
      const p=this.restGrid[i];
      let x=0,y=0,z=0,load=0;
      for(const {cell,depth} of marks){
        const c=cell.center,dx=p[0]-c[0],dy=p[1]-c[1],dz=p[2]-c[2];
        const d=dx*dx+dy*dy+dz*dz,w=depth*Math.exp(-7*d);
        const dent=.22*depth*Math.exp(-12*(Math.sqrt(d)-.39)**2)-w;
        load+=w;x+=cell.dir[0]*dent;y+=cell.dir[1]*dent;z+=cell.dir[2]*dent;
      }
      const cover=1/(1+2*load);
      this.field[k]+=x*cover;this.field[k+1]+=y*cover;this.field[k+2]+=z*cover;
    }
    this.limitStrain();
    return moving;
  }
}
