const $=id=>document.getElementById(id),canvas=$("game"),contacts=new Map();
let current=samples[0],scene=null,recipes=[...samples],page="site",gesture="idle";
let holdStart=0,startGap=0,angle=0,target=0,pressure=0,peak=0,nextWet=0,frame=0;
let touched=[],lastContacts=[],hintTimer,lastForceTime=0;
let closestGap=0,widestPull=0,pullingApart=false,clayPeak=0;
const progress={xp:0,flows:0,made:0,shapes:0,joins:0,playMs:0,splits:0,prisms:0,bestFold:0,bestCrack:0};
for(const a of achievementBook)if(/^(shape_|fill_|shell_)/.test(a.stat))progress[a.stat]=0;
const seenToys=new Set(),earnedIds=new Set();
let pendingAwards=[],activeAward=null,toastTimer=0,countedCurrent=false;
let toyFolds=0,strokeCracks=0;
try{
 const saved=JSON.parse(localStorage.getItem("crispy-squishy-progress")||"{}");
 for(const k of Object.keys(progress))if(Number.isSafeInteger(saved[k]) && saved[k]>=0)progress[k]=saved[k];
 if(Array.isArray(saved.seenToys))for(const code of saved.seenToys)if(typeof code==="string")seenToys.add(code);
 if(Array.isArray(saved.pendingAwards))pendingAwards=[...new Set(saved.pendingAwards.filter(id=>awardById.has(id)))];
}catch{}
const prismLimit=2,prismCounterKey="crispy-squishy-prism-draws";
// Other tabs can still be playing an older snapshot of the main save.
function syncPrismCount(){
 try{
  const stored=Number(localStorage.getItem(prismCounterKey));
  if(Number.isSafeInteger(stored))progress.prisms=Math.max(progress.prisms,stored);
  if(progress.prisms>stored)localStorage.setItem(prismCounterKey,String(progress.prisms));
 }catch{}
}
syncPrismCount();
for(const a of achievementBook)if(awardValue(a)>=a.goal)earnedIds.add(a.id);
function persist(){
 try{localStorage.setItem("crispy-squishy-progress",JSON.stringify({...progress,seenToys:[...seenToys],pendingAwards}));}catch{}
}
function save(){
 for(const a of achievementBook){
  if(!earnedIds.has(a.id) && awardValue(a)>=a.goal){earnedIds.add(a.id);pendingAwards.push(a.id);}
 }
 persist();showNextAward();
}
function showNextAward(){
 if(activeAward || !pendingAwards.length || document.hidden)return;
 activeAward=awardById.get(pendingAwards.shift());persist();
 $("awardToastName").textContent=awardText(activeAward,"title");
 $("awardToastInfo").textContent=awardText(activeAward,"description");
 $("awardToast").hidden=false;toastTimer=setTimeout(closeAwardToast,1500);
}
function closeAwardToast(){
 clearTimeout(toastTimer);activeAward=null;$("awardToast").hidden=true;showNextAward();
}
$("dismissAward").onclick=closeAwardToast;
document.addEventListener("visibilitychange",()=>{if(!document.hidden)showNextAward();});
let lastAction=null,lastTimeSave=0,lastSavedPlayMs=progress.playMs;
function countPlay(now){
 if(document.hidden || page!=="site")return;
 // Count intervals between actual inputs. A tab left open earns no idle time.
 if(lastAction!==null && now>=lastAction && now-lastAction<8000)progress.playMs+=Math.floor(now)-Math.floor(lastAction);
 lastAction=now;
 if(Math.floor(progress.playMs/60000)!==Math.floor(lastSavedPlayMs/60000) || now-lastTimeSave>10000){
  save();lastTimeSave=now;lastSavedPlayMs=progress.playMs;
 }
}
function finishPlay(){if(lastAction!==null){lastAction=null;save();}}
window.addEventListener("pagehide",finishPlay);
document.addEventListener("visibilitychange",()=>{if(document.hidden)finishPlay();});
function hud(){
 $("level").textContent=tr("{n} 级",{n:1+Math.floor(progress.xp/14)});$("xp").value=progress.xp%14;
 $("stats").textContent=(progress.xp%14)+" / 14";
 $("progress").value=scene?scene.cells.reduce((a,c)=>a+c.damage,0)*100/scene.cells.length:0;
}
function localizedStatus(node,key){node.dataset.message=key;node.textContent=tr(key);}
function flash(text){clearTimeout(hintTimer);localizedStatus($("advance"),text);$("advance").hidden=false;hintTimer=setTimeout(()=>$("advance").hidden=true,1050);}
function awards(){
 const root=$("achievements"),wasOpen=new Set(Array.from(root.querySelectorAll("details[open]"),el=>el.dataset.group));
 const groups=new Map(),fmt=new Intl.NumberFormat(language,{maximumFractionDigits:2});
 $("earned").textContent=earnedIds.size+" / "+achievementBook.length;
 for(const a of achievementBook){if(!groups.has(a.group))groups.set(a.group,[]);groups.get(a.group).push(a);}
 const entries=[];
 for(const [group,items] of groups){
  const entry=document.createElement("li"),section=document.createElement("details"),summary=document.createElement("summary");
  section.dataset.group=group;section.open=root.childElementCount?wasOpen.has(group):entries.length===0;
  summary.textContent=tr(group)+" · "+items.filter(a=>earnedIds.has(a.id)).length+" / "+items.length;
  section.append(summary);
  for(const a of items){
   const row=document.createElement("div"),copy=document.createElement("div"),medal=document.createElement("span");
   row.className="achievement"+(earnedIds.has(a.id)?" complete":"");copy.className="description";medal.className="medal";
   const title=document.createElement("b"),info=document.createElement("small"),tally=document.createElement("span");
   title.textContent=awardText(a,"title");info.textContent=awardText(a,"description");tally.className="tally";
   tally.textContent=fmt.format(Math.floor(Math.min(awardValue(a),a.goal)*100)/100)+" / "+fmt.format(a.goal);
   copy.append(title,info);row.append(medal,copy,tally);section.append(row);
  }
  entry.append(section);entries.push(entry);
 }
 root.replaceChildren(...entries);
}
function shelf(){
 $("cards").replaceChildren(...recipes.map(r=>{
  const btn=document.createElement("button");btn.className="tool-row";
  const mark=document.createElement("i");mark.className="swatch "+r.shape;
  const copy=document.createElement("span");copy.className="tool-copy";
  const title=document.createElement("strong"),sub=document.createElement("small"),action=document.createElement("span");
  title.textContent=toyName(r);sub.textContent=[tr(shells[r.shell]),tr(r.filling),...[r.shellColor,r.coreColor].filter(v=>v!=="auto").map(colorLabel)].join(" · ");
  if(r.shape==="seal" && r.shell==="thick")mark.classList.add("rose");
  if(r.shellColor!=="auto")mark.style.background=r.shellColor;action.textContent=tr("试捏 ›");action.className="tool-level";
  copy.append(title,sub);btn.append(mark,copy,action);btn.onclick=()=>choose(r);return btn;
 }));
}
function stopGesture(){
 delete canvas.dataset.cursor;scene?.releasePull();contacts.clear();gesture="idle";target=0;touched=[];requestDraw();
}
function navigate(dest){
 if(dest!=="site")finishPlay();
 stopGesture();page=dest;document.body.dataset.page=dest;
 $("shopPage").hidden=dest!=="shop";$("awardPage").hidden=dest!=="award";canvas.tabIndex=dest==="site"?0:-1;
 document.querySelectorAll("[data-tab]").forEach(b=>{if(b.dataset.tab===dest)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current");});
 if(dest==="award")awards();if(dest==="shop")shelf();
 if(dest==="site")requestDraw();
}
function choose(r){
 clearTimeout(hintTimer);$("advance").hidden=true;
 countedCurrent=seenToys.has(seedCode(r));toyFolds=0;
 current=r;scene?.load(r);pressure=target=peak=0;lastContacts=[];$("sceneName").textContent=toyName(r);hud();navigate("site");
}
function requestDraw(){if(scene && !frame && page==="site")frame=requestAnimationFrame(draw);}
function draw(t){
 frame=0;if(!scene || page!=="site")return;
 if(gesture==="mouse")target=Math.max(target,clamp(limits[current.shell]+.13+(t-holdStart)/1050));
 if(gesture==="key")target=clamp((t-holdStart-245)/1160);
 if(gesture==="key" || gesture==="pinch" || gesture==="mouse")applyForce(t);
 pressure+=(target-pressure)*.34;if(Math.abs(target-pressure)<.001)pressure=target;
 const falling=scene.render(pressure,angle,t,lastContacts);
 if(falling || pressure!==target || scene.body.spreadGrips.length || ((gesture==="key"||gesture==="mouse") && target<1))requestDraw();
}
function begin(mode,cells){
 strokeCracks=0;
 gesture=mode;touched=[...new Set(cells.filter(Boolean))];lastContacts=touched;holdStart=performance.now();target=peak=clayPeak=0;
 nextWet=0;lastForceTime=holdStart;requestDraw();
}
function pressClay(load,motion){
 const relief=scene.body.relief;
 if(!relief || !load)return;
 scene.body.compress(touched,load,motion);
 for(const pointer of contacts.values()){
  const pad=pointer.pad;
  if(pad)relief.stamp(pad.rest,pad.normal,.34*load*clamp((pad.cell.damage-.25)/.55));
 }
 if(gesture==="key")for(const cell of touched)relief.stamp(cell.center,cell.dir,.34*load*clamp((cell.damage-.25)/.55));
}
function applyForce(time,motion=0){
 if(target<=peak || !touched.length)return;
 const threshold=limits[current.shell],delta=Math.max(0,target-Math.max(threshold,peak));peak=target;
 const load=Math.max(0,target-.09),clayLoad=Math.max(0,load-clayPeak);clayPeak=load;
 if(delta===0){pressClay(clayLoad,motion);return;}
 let scored=false,flowed=false,hairlines=0,breaks=0,loose=0;
 const shapeBit=1<<shapeKeys.indexOf(current.shape);
 if(!(progress.shapes&shapeBit)){progress.shapes|=shapeBit;scored=true;}
 for(const c of scene.cells){
  let influence=0,nearestFinger=null;
  for(const finger of touched){
   const distance=Math.hypot(...minus(c.center,finger.center));
   const weight=Math.exp(-distance*distance/(.12+.13*target));
   if(weight>influence){influence=weight;nearestFinger=finger;}
  }
  if(influence<.16)continue;
  const old=c.damage;
  c.damage=clamp(old+delta*1.85*influence/c.toughness);
  if(old>.38 && !c.flight)c.groundIn+=(1-c.groundIn)*c.adhesion*delta*influence*.85;
  if(old>.55 && !c.flight)c.family.work+=delta*influence/c.family.members.length;
  if(current.shape==="seal" && !c.hinge && nearestFinger){
   const away=minus(c.center,nearestFinger.center);
   const edge=c.hull.reduce((best,v)=>dot(v,away)>dot(best,away)?v:best);
   c.hinge=plus(c.center,times(edge,.76));
  }
  if(old<.085 && c.damage>=.085){progress.xp++;scored=true;hairlines++;}
  if(old<.50 && c.damage>=.50)breaks++;
  if(old<.94 && c.damage>=.94)loose++;
 }
 pressClay(clayLoad,motion);
 strokeCracks+=hairlines;progress.bestCrack=Math.max(progress.bestCrack,strokeCracks);
 if(breaks){progress.splits+=breaks;scored=true;}
 if(hairlines && !countedCurrent){
  seenToys.add(seedCode(current));countedCurrent=true;
  for(const key of ["shell_"+current.shell,"fill_"+current.fill,"shape_"+current.shape]){
   if(Object.hasOwn(progress,key))progress[key]++;
  }
 }
 const outlets=touched.filter(c=>c.damage>=.31);
 const weight=c=>Math.exp(9*(c.damage-.7*c.toughness-.20*c.center[1]+.42*c.wet));
 const totalWeight=outlets.reduce((sum,c)=>sum+weight(c),0);
 const portions=outlets.map(c=>scene.filling.fluid?weight(c)/totalWeight:1/outlets.length);
 for(const [i,c] of outlets.entries()){
  if(c.damage<.31)continue;
  const response=scene.filling.squeeze(c,delta*portions[i],target);
  if(response && !c.wet){progress.flows++;scored=true;}
  if(response)c.wet=clamp(c.wet+delta);
  flowed||=response;
 }
 const loadingRate=delta/Math.max(.012,(time-lastForceTime)/1000);lastForceTime=time;
 if(hairlines || breaks || loose)snapSound(target,hairlines,breaks,loose,loadingRate);
 if(flowed && time>=nextWet){coreSound();nextWet=time+170;}
 if(scored)save();hud();
}
function distance(a,b){return Math.hypot(a.x-b.x,a.y-b.y);}
function measureMotion(pointer,time,travel){
 // Travel is in scene units so the same stroke works on a phone and a desktop.
 const dt=Math.max(.004,(time-pointer.moveTime)/1000);
 pointer.moveTime=time;
 const speed=Math.min(8,travel/dt);
 pointer.speed+=(speed-pointer.speed)*(1-Math.exp(-dt/.035));
 return clamp((pointer.speed-.55)/3.2);
}
function startTouch(p,poke){
 p.startX=p.x;p.startY=p.y;p.travel=0;
 begin(p.cell?"rub":"orbit",[p.cell]);
 if(p.cell && poke){
  target=limits[current.shell]+.22;pressure=Math.max(pressure,.24);applyForce(holdStart);
  if(p.cell.damage>=.94)coreSound();
 }
}
canvas.onpointerdown=e=>{
 const mouse=e.pointerType==="mouse",orbit=mouse && (e.button===2 || (e.button===0 && e.shiftKey));
 if(!scene || page!=="site" || (mouse && e.button!==0 && !orbit) || contacts.size>=2 || (mouse && contacts.size))return;
 const pos=scene.point(e.clientX,e.clientY),pad=scene.body.relief && !orbit?scene.hit(pos,false,null,true):null;
 const cell=pad?.cell||scene.hit(pos,!mouse);
 const wet=!orbit && !contacts.size && scene.filling.fluid && !scene.hit(pos,false) && scene.trayPoint(pos,true);
 if(gesture==="stir" && contacts.size)return;
 e.preventDefault();if(!orbit)armSound();canvas.setPointerCapture(e.pointerId);
 const p={x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,cell,pad,canPull:scene.body.tacky && cell?.damage>.38,speed:0,moveTime:e.timeStamp,motion:0};
 contacts.set(e.pointerId,p);
 countPlay(performance.now());
 if(wet){p.tray=wet;begin("stir",[]);canvas.dataset.cursor="stir";return;}
 if(mouse){
  angle=0;
  if(orbit || !cell){begin("orbit",[]);canvas.dataset.cursor="orbit";}
  else{
   begin("mouse",[cell]);target=limits[current.shell]+.13;pressure=Math.max(.12,pressure);
   applyForce(holdStart);
  }
 }else if(contacts.size===1){angle=0;startTouch(p,true);}
 else{
  const [a,b]=contacts.values();startGap=closestGap=distance(a,b);pullingApart=false;angle=Math.atan2(a.y-b.y,b.x-a.x);
  for(const finger of [a,b]){
   finger.origin=scene.point(finger.x,finger.y);finger.cell=scene.hit(finger.origin);
   finger.moveTime=e.timeStamp;finger.speed=finger.motion=0;
  }
  scene.releasePull();begin("pinch",[a.cell,b.cell]);
 }
};
canvas.onpointermove=e=>{
 const p=contacts.get(e.pointerId);if(!p)return;
 countPlay(performance.now());
 const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
 const here=scene.point(p.x,p.y),prev=scene.point(p.x-dx,p.y-dy);
 const travel=Math.hypot(here[0]-prev[0],here[1]-prev[1]);
 p.motion=measureMotion(p,e.timeStamp,travel);
 if(scene.body.relief && gesture!=="orbit" && travel>0){
  const last=p.pad;
  p.pad=scene.hit(here,false,null,true);
  if(last && p.pad){
   const exposure=clamp((Math.min(last.cell.damage,p.pad.cell.damage)-.25)/.55);
   if(exposure>0 && dot(last.normal,p.pad.normal)>.5){
    scene.body.relief.stroke(last.rest,p.pad.rest,p.pad.normal,travel,exposure*(1+.18*p.motion));
   }
  }
 }
 if(gesture==="stir"){
  const dst=scene.trayPoint(scene.point(p.x,p.y));
  if(scene.filling.surface.stir(p.tray,dst))rubSound(0);
  p.tray=dst;requestDraw();return;
 }
 if(gesture==="pinch"){
  const [a,b]=contacts.values(),gap=distance(a,b),pa=scene.point(a.x,a.y),pb=scene.point(b.x,b.y);
  if(!a.cell || !b.cell || a.cell===b.cell){
   if(a.cell && a.cell===b.cell)p.cell=scene.hit(p===a?pa:pb)||p.cell;
   a.cell??=scene.hit(pa);b.cell??=scene.hit(pb);
   touched=lastContacts=[...new Set([a.cell,b.cell].filter(Boolean))];
  }
  angle=Math.atan2(a.y-b.y,b.x-a.x);
  if(pullingApart){
   widestPull=Math.max(widestPull,gap);
   if(widestPull-gap>5){
    pullingApart=false;startGap=widestPull;closestGap=gap;peak=clayPeak=0;scene.releasePull();
   }
  }
  if(gap<=closestGap){closestGap=gap;a.origin=pa;b.origin=pb;}
  if(!pullingApart && gap>closestGap+3 && a.cell && b.cell && a.cell!==b.cell){
   pullingApart=true;widestPull=gap;
  }
  target=pullingApart?0:clamp((startGap-gap)/Math.max(24,startGap*.51));
  applyForce(performance.now(),p.motion);
  if(pullingApart){
   scene.spread(a.cell,b.cell,[pa[0]-a.origin[0],pa[1]-a.origin[1]],[pb[0]-b.origin[0],pb[1]-b.origin[1]],a.motion,b.motion);
   requestDraw();return;
  }
  if(scene.body.spreadGrips.length)scene.releasePull();
  const fold=scene.pinchFold(a.cell,b.cell,Math.hypot(pa[0]-pb[0],pa[1]-pb[1]),travel);
  if(fold?.mix)rubSound(fold.mix.chips,travel,fold.mix.embedded);
  if(fold?.stuck)joinedCore();
 }else{
  if(gesture==="mouse" && Math.hypot(p.x-p.startX,p.y-p.startY)>5){
   if(p.canPull || (scene.body.tacky && p.cell?.damage>.50)){gesture="stretch";coreSound();}
   else{
    target=Math.max(target,clamp(limits[current.shell]+.13+Math.hypot(p.x-p.startX,p.y-p.startY)/115));
    applyForce(performance.now(),p.motion);
   }
  }
  if(gesture==="rub"){
   const travel=Math.hypot(dx,dy);
   p.travel+=travel;
   if(scene.body.tacky && p.cell.damage>.38 && distance(p,{x:p.startX,y:p.startY})>3){
    gesture="stretch";coreSound();
   }else if(p.travel>=5){
    const cell=scene.hit(scene.point(p.x,p.y),false);
    if(cell){
     p.cell=cell;touched=lastContacts=[cell];peak=limits[current.shell];clayPeak=Math.max(0,peak-.09);
     target=peak+Math.min(.18,p.travel/85);applyForce(performance.now(),p.motion);
     if(cell.damage>=.94)rubSound(.1,p.travel*2.92/canvas.clientHeight);
     p.startX=p.x;p.startY=p.y;
    }
    p.travel=0;
   }
  }
  if(gesture==="stretch"){
   const start=scene.point(p.startX,p.startY);
   target=0;const mix=scene.stretch(p.cell,here[0]-start[0],here[1]-start[1],here,travel,p.motion);
   if(mix)rubSound(mix.chips,travel,mix.embedded);
  }
  if(gesture==="orbit")scene.turn(dx*.009,dy*.005);
 }
 requestDraw();
};
function joinedCore(){progress.joins++;progress.bestFold=Math.max(progress.bestFold,++toyFolds);save();flash("夹心黏住了");coreSound();}
function release(e){
 if(!contacts.has(e.pointerId))return;
 if(e.type==="pointerup")countPlay(performance.now());
 if(gesture==="stretch" && e.type==="pointerup"){
  const p=contacts.get(e.pointerId);liftSound(Math.hypot(p.x-p.startX,p.y-p.startY)*2.92/canvas.clientHeight);
 }
 const stuck=scene?.releasePull(e.type==="pointerup" && gesture==="stretch");
 if(stuck)joinedCore();
 delete canvas.dataset.cursor;contacts.delete(e.pointerId);
 if(gesture==="pinch" && contacts.size){
  const p=contacts.values().next().value;p.cell=scene.hit(scene.point(p.x,p.y));startTouch(p,false);
 }else{gesture="idle";target=0;touched=[];requestDraw();}
}
canvas.oncontextmenu=e=>e.preventDefault();
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=release;
for(const event of ["pointerup","touchend"]){
 canvas.addEventListener(event,armSound,{capture:true,passive:true});
}
document.addEventListener("visibilitychange",()=>{
 if(!document.hidden && audio && !muted)armSound();
});
canvas.onkeydown=e=>{
 if(!scene)return;
 if(e.code==="Space" || e.key.startsWith("Arrow"))countPlay(performance.now());
 if(e.code==="Space"){e.preventDefault();if(!e.repeat){armSound();angle=0;begin("key",[scene.hit([0,.08])]);}}
 else if(e.key.startsWith("Arrow")){e.preventDefault();scene.turn(({ArrowLeft:-.16,ArrowRight:.16})[e.key]||0,({ArrowUp:.07,ArrowDown:-.07})[e.key]||0);requestDraw();}
};
canvas.onkeyup=e=>{if(e.code==="Space"){countPlay(performance.now());stopGesture();}};canvas.onblur=()=>{if(gesture==="key")stopGesture();};
window.addEventListener("blur",()=>{finishPlay();stopGesture();});
document.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>navigate(b.dataset.tab));
$("sound").onclick=()=>{
 muted=!muted && audio?.state==="running";if(!muted)armSound();if(master)master.gain.value=muted?0:.68;
 updateSoundLabel();
};
function updateSoundLabel(){
 $("sound").setAttribute("aria-pressed",String(!muted));const label=tr(muted?"打开声音":"关闭声音");
 $("sound").setAttribute("aria-label",label);$("sound").title=label;
}
$("restore").onclick=()=>{choose(current);flash("已重捏");};
const workshopViews=document.querySelectorAll(".workshop-views button");
for(const button of workshopViews)button.onclick=()=>{
 for(const tab of workshopViews){
  const selected=tab===button;
  tab.setAttribute("aria-pressed",String(selected));$(tab.dataset.view).hidden=!selected;
 }
};
$("help").onclick=()=>$("helpPanel").showModal();
const options={
 shape:{auto:"随配",...Object.fromEntries(customShapes.map(key=>[key,varieties[key].fruit]))},
 shell:{auto:"随配",...shells},fill:{auto:"随配",...Object.fromEntries(Object.entries(materials).map(([key,v])=>[key,v.name]))}
};
const defaultPart={shape:"auto",shell:"auto",fill:"clay"};
for(const field of document.querySelectorAll("[data-part]")){
 const part=field.dataset.part,group=document.createElement("div");group.className="options";
 for(const [value,name] of Object.entries(options[part])){
  const label=document.createElement("label"),input=document.createElement("input"),text=document.createElement("span");
  input.type="radio";input.name=part;input.value=value;input.checked=defaultPart[part]===value;
  text.textContent=name;label.append(input,text);group.append(label);
 }
 field.append(group);
}
const colorControls={};
function colorLabel(value){
 return tr(value==="auto"?"本色":pigments.find(([,hex])=>hex===value)?.[0]||value.toUpperCase());
}
for(const field of document.querySelectorAll("[data-color]")){
 const name=field.dataset.color,group=document.createElement("div");group.className="pigments";
 const picker=document.createElement("input");picker.type="color";picker.value="#87becc";
 const custom=document.createElement("label");custom.className="custom-tint";custom.title="自定义颜色";custom.textContent="+";
 picker.setAttribute("aria-label",name==="shellColor"?"自定义外壳色":"自定义内芯色");custom.append(picker);
 const control={value:"auto",set(value){
  this.value=value;
  if(value!=="auto")picker.value=value;
  for(const button of group.querySelectorAll("input[type=radio]"))button.checked=button.value===value;
  custom.classList.toggle("active",!group.querySelector("input[type=radio]:checked"));
  field.querySelector("small").textContent=colorLabel(value);
 }};
 colorControls[name]=control;
 for(const [label,value] of [["本色","auto"],...pigments]){
  const wrap=document.createElement("label"),radio=document.createElement("input"),swatch=document.createElement("i");
  radio.type="radio";radio.name=name;radio.value=value;radio.setAttribute("aria-label",label);wrap.title=label;
  swatch.style.setProperty("--pigment",value==="auto"?"linear-gradient(135deg,#eee6d6 48%,#aa9980 50%,#fffaf0 54%)":value);
  radio.onchange=()=>control.set(value);wrap.append(radio,swatch);group.append(wrap);
 }
 picker.oninput=picker.onchange=()=>control.set(picker.value.toLowerCase());
 group.append(custom);field.append(group);control.set("auto");
}
function randomPart(part){
 const keys=Object.keys(options[part]).filter(key=>key!=="auto");
 return keys[Math.floor(Math.random()*keys.length)];
}
function randomColor(){return pigments[Math.floor(Math.random()*pigments.length)][1];}
function generateToy({shape,shell,fill},shellColor,coreColor){
 const parts=[["shape",shape],["shell",shell],["fill",fill]].map(([part,key])=>
  key && key!=="auto" && Object.hasOwn(options[part],key)?key:randomPart(part));
 return recipe(...parts,crypto.getRandomValues(new Uint32Array(1))[0],shellColor,coreColor);
}
function claimPrism(){
 syncPrismCount();
 if(progress.prisms>=prismLimit)return null;
 progress.prisms++;
 try{localStorage.setItem(prismCounterKey,String(progress.prisms));}catch{}
 save();
 return recipe("prism","thin","clay",crypto.getRandomValues(new Uint32Array(1))[0]);
}
async function nextRandomToy(){
 if(seenToys.size>=100 && progress.prisms<prismLimit && Math.random()<.05){
  const rare=navigator.locks?await navigator.locks.request(prismCounterKey,claimPrism):claimPrism();
  if(rare)return rare;
 }
 const pool=shapeKeys.filter(key=>key!=="prism"),shape=pool[Math.floor(Math.random()*pool.length)];
 return recipe(shape,randomPart("shell"),randomPart("fill"),crypto.getRandomValues(new Uint32Array(1))[0],randomColor(),randomColor());
}
$("nextToy").onclick=async()=>{
 const button=$("nextToy");button.disabled=true;
 try{choose(await nextRandomToy());}finally{button.disabled=false;}
};
$("random").onclick=()=>{
 for(const part of Object.keys(options))$("recipeForm").elements.namedItem(part).value=randomPart(part);
 for(const control of Object.values(colorControls))control.set(randomColor());
};
function remember(r){
 if(r.shape==="prism")return r;
 const item=recipes.find(v=>v.seed===r.seed && v.shape===r.shape && v.shell===r.shell && v.fill===r.fill && v.shellColor===r.shellColor && v.coreColor===r.coreColor);
 if(item)return item;
 recipes=[...samples,r,...recipes.slice(samples.length).slice(0,3)];return r;
}
$("recipeForm").onsubmit=e=>{
 e.preventDefault();const form=Object.fromEntries(new FormData($("recipeForm")));
 const r=remember(generateToy(form,colorControls.shellColor.value,colorControls.coreColor.value));
 progress.made++;save();choose(r);
};
function seedCode(r){return [r.shape,r.shell,r.fill,r.seed.toString(36),...[r.shellColor,r.coreColor].map(v=>v.replace("#",""))].join("-");}
$("openSeed").onclick=()=>{$("seedInput").value=seedCode(current);localizedStatus($("seedMessage"),"");$("seedPanel").showModal();};
$("seedForm").onsubmit=e=>{
 e.preventDefault();const code=$("seedInput").value.trim().toLowerCase();
 const m=/^([a-z]+)-([a-z]+)-([a-z]+)-([a-z0-9]{1,7})(?:-(auto|[0-9a-f]{6})-(auto|[0-9a-f]{6}))?$/.exec(code);
 if(!m || !Object.hasOwn(varieties,m[1]) || (m[1]==="prism" && (seenToys.size<100 || !progress.prisms)) || !Object.hasOwn(shells,m[2]) ||
    !(Object.hasOwn(materials,m[3]) || retiredFills.has(m[3])) || parseInt(m[4],36)>0xffffffff){
  localizedStatus($("seedMessage"),"请输入完整的配方种子。");return;
 }
 $("seedPanel").close();choose(remember(recipe(m[1],m[2],m[3],parseInt(m[4],36),...[m[5],m[6]].map(v=>!v||v==="auto"?"auto":"#"+v))));
 if(retiredFills.has(m[3]))flash("已用黏性橡皮泥重建旧配方");
};
function init(){
 try{
  scene=createScene(canvas);scene.resize();choose(current);$("loading").hidden=true;$("nextLot").hidden=false;
 }catch(error){scene=null;$("loading").hidden=false;localizedStatus($("loading"),"无法载入 3D 场景。请用支持 WebGL 2 的浏览器，并启用硬件加速。");console.error(error);}
}
canvas.addEventListener("webglcontextlost",e=>{e.preventDefault();stopGesture();scene=null;localizedStatus($("loading"),"正在恢复 3D 场景…");$("loading").hidden=false;});
canvas.addEventListener("webglcontextrestored",init);
new ResizeObserver(()=>{if(scene){scene.resize();requestDraw();}}).observe(canvas);
// Bind the original text nodes so changing a label preserves its icon, control and focus.
const interfaceText=[],interfaceAttributes=[];
const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
while(walker.nextNode()){
 const node=walker.currentNode,key=node.textContent.trim();
 if(messages.has(key))interfaceText.push([node,key]);
}
for(const node of document.querySelectorAll("[aria-label],[title]")){
 for(const attribute of ["aria-label","title"]){
  const key=node.getAttribute(attribute);if(messages.has(key))interfaceAttributes.push([node,attribute,key]);
 }
}
function applyLanguage(){
 document.documentElement.lang=language;
 for(const [node,key] of interfaceText)node.textContent=tr(key);
 for(const [node,attribute,key] of interfaceAttributes)node.setAttribute(attribute,tr(key));
 document.title=language==="zh-CN"?"脆皮捏捏 · Crispy Squishy":tr("脆皮")+tr("捏捏");
 for(const button of document.querySelectorAll("[data-language]")){
  const selected=button.dataset.language===language;
  button.setAttribute("aria-pressed",String(selected));if(selected)$("currentLanguage").textContent=button.textContent;
 }
 for(const control of Object.values(colorControls))control.set(control.value);
 if(activeAward){
  $("awardToastName").textContent=awardText(activeAward,"title");$("awardToastInfo").textContent=awardText(activeAward,"description");
 }
 for(const node of document.querySelectorAll("[data-message]"))node.textContent=tr(node.dataset.message);
 $("sceneName").textContent=toyName(current);updateSoundLabel();hud();
 if(page==="award")awards();if(page==="shop")shelf();
}
$("openLanguage").onclick=()=>$("languagePanel").showModal();
for(const button of document.querySelectorAll("[data-language]"))button.onclick=()=>{
 language=button.dataset.language;
 try{localStorage.setItem("yard-language",language);}catch{}
 applyLanguage();$("languagePanel").close();
};
applyLanguage();showNextAward();requestAnimationFrame(init);
