// Cut the existing triangles in toy space. Both sides keep the original
// surface and UVs, so a new crack opens exactly where the old plate was.
function fractureWax(geometry, direction, thickness, random) {
  const tangent = unit(cross(Math.abs(direction[1]) < .9 ? [0,1,0] : [1,0,0], direction));
  const across = cross(direction, tangent);
  const axis = angle => plus(times(tangent, Math.cos(angle)), times(across, Math.sin(angle)));
  function centroid(data) {
    let sum = [0,0,0], area = 0;
    for (let i = 0; i < data.length; i += 24) {
      if (data[i+7] !== 0) continue;
      const [a,b,c] = [0,8,16].map(j => Array.from(data.slice(i+j,i+j+3)));
      const weight = Math.hypot(...cross(minus(b,a),minus(c,a)));
      sum = plus(sum, times(plus(plus(a,b),c), weight/3));
      area += weight;
    }
    return area ? times(sum, 1/area) : null;
  }
  function cut(data, center, normal) {
    const halves = [[],[]];
    for (let i = 0; i < data.length; i += 24) {
      const tri = [0,8,16].map(j => data.slice(i+j,i+j+8));
      const ds = tri.map(v => dot(normal,v)-dot(normal,center));
      if (ds.every(d=>d>=0) || ds.every(d=>d<0)) {
        halves[Number(ds[0]>=0)].push(...tri[0],...tri[1],...tri[2]);
        continue;
      }
      const sides = [[],[]], seam = [];
      for (let j=0; j<3; j++) {
        const k=(j+1)%3, side=Number(ds[j]>=0);
        sides[side].push(tri[j]);
        if (side===Number(ds[k]>=0)) continue;
        const t=ds[j]/(ds[j]-ds[k]);
        const v=tri[j].map((x,n)=>x+t*(tri[k][n]-x));
        for (const polygon of sides) polygon.push(v);
        seam.push(Array.from(v.slice(0,3)));
      }
      sides.forEach((poly,s)=>{
        for (let j=1;j+1<poly.length;j++) halves[s].push(...poly[0],...poly[j],...poly[j+1]);
        if (tri[0][7]!==0 || seam.length!==2) return;
        const [a,b]=seam, innerA=times(a,1-thickness), innerB=times(b,1-thickness);
        const n=times(normal,s?-1:1);
        for (const [p,d] of [[a,0],[b,0],[innerB,1],[a,0],[innerB,1],[innerA,1]])
          vertex(halves[s],p,n,[d,-2]);
      });
    }
    return halves;
  }
  const center=centroid(geometry), angle=random()*TAU, leaves=[];
  if (!center) return leaves;
  for (const half of cut(geometry,center,axis(angle))) {
    const hinge=centroid(half);
    if (!hinge) continue;
    for (const data of cut(half,hinge,axis(angle+1.05+random()*.95))) {
      const pivot=centroid(data);
      if (pivot) leaves.push({data,pivot,hinge,lag:random()*.13});
    }
  }
  return leaves;
}
