const $=id=>document.getElementById(id), canvas=$("game");
let player,state,recipes=[...samples],page="site",earnedIds=new Set(),values={},lastLanguage,toastKey;
const send=(action,data={})=>player?.SendMessage("Crispy Squishy","DeskAction",JSON.stringify({action,...data}));
const seedCode=r=>[r.shape,r.shell,r.fill,r.seed.toString(36),r.shellColor.replace("#",""),r.coreColor.replace("#","")].join("-");
const liquidName=()=>["融蜡实验","Molten wax","融蠟實驗","溶けたワックス","Cera fundida","Flüssigwachs","Cire fondue"][gameLanguages.indexOf(language)];
const workshopViews=document.querySelectorAll(".workshop-views button");
for(const button of workshopViews)button.onclick=()=>{
 for(const tab of workshopViews){
  const selected=tab===button;
  tab.setAttribute("aria-pressed",String(selected));$(tab.dataset.view).hidden=!selected;
 }
};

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
$("random").onclick=()=>{
 for(const part of Object.keys(options))$("recipeForm").elements.namedItem(part).value=randomPart(part);
 for(const control of Object.values(colorControls))control.set(randomColor());
};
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
   tally.textContent=fmt.format(Math.floor(Math.min((values[a.stat]||0),a.goal)*100)/100)+" / "+fmt.format(a.goal);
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
  copy.append(title,sub);btn.append(mark,copy,action);btn.onclick=()=>send("seed",{code:seedCode(r)});return btn;
 }));
 const trial=$("cards").firstElementChild.cloneNode(true);
 trial.querySelector("strong").textContent=liquidName();
 trial.querySelector("small").textContent=toyName(samples[0]);
 trial.onclick=()=>send("liquid");$("cards").prepend(trial);
}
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

function setLanguage(index){
 language=gameLanguages[index];document.documentElement.lang=language;
 for(const [node,key] of interfaceText)node.textContent=tr(key);
 for(const [node,attr,key] of interfaceAttributes)node.setAttribute(attr,tr(key));
 for(const b of document.querySelectorAll("[data-language]")){
  b.setAttribute("aria-pressed",String(b.lang===language));if(b.lang===language)$("currentLanguage").textContent=b.textContent;
 }
 for(const control of Object.values(colorControls))control.set(control.value);
 document.title=tr("脆皮")+tr("捏捏")+" · Unity";
}
let gameAudio;
// Recipe and contact data consumed by the original web edition's sound mixer.
let current=samples[0],scene={body:{tacky:current.fill!=="foam"}},pendingSnap;
const clamp=(value,min=0,max=1)=>Math.max(min,Math.min(max,value));
function flushSnap(){
 if(!pendingSnap || gameAudio?.state!=="running")return;
 const queued=pendingSnap;pendingSnap=null;
 if(!muted && !document.hidden && page==="site" && performance.now()<queued.until)snapSound(...queued.args);
}
window.squishySnap=(...args)=>{
 if(!state || muted || document.hidden)return;
 if(!audio || gameAudio?.state!=="running"){
  pendingSnap={args,until:performance.now()+1500};return;
 }
 snapSound(...args);
};
function resumeGameAudio(){
 if(!gameAudio || gameAudio.state==="closed")return;
 armSound(gameAudio);
 flushSnap();
}
function resumeIfEnabled(){if(state && !state.muted)resumeGameAudio();}
// Touch-end covers browsers that grant activation only on release.
for(const event of ["pointerdown","pointerup","touchstart","touchend","keydown"]){
 canvas.addEventListener(event,resumeIfEnabled,{capture:true,passive:true});
}
document.addEventListener("visibilitychange",()=>{if(!document.hidden)resumeIfEnabled();});
window.addEventListener("pageshow",resumeIfEnabled);
window.receiveDesk=(s,context)=>{
 if(context!==gameAudio){
  gameAudio?.removeEventListener("statechange",flushSnap);
  gameAudio=context;gameAudio?.addEventListener("statechange",flushSnap);
 }
 if(state?.code!==s.code){
  const [,shell,fill,seed]=s.code.split("-");
  current={shell,fill,seed:parseInt(seed,36)};scene.body.tacky=fill!=="foam";
  pendingSnap=null;rubTravel=0;
 }
 if(muted!==s.muted){
  muted=s.muted;if(master)master.gain.value=muted?0:.68;
 }
 if(s.muted || s.page!==0)pendingSnap=null;
 state=s;page=["site","shop","award"][s.page];document.body.dataset.page=page;
 if(lastLanguage!==s.language){setLanguage(s.language);lastLanguage=s.language;}
 $("shopPage").hidden=page!=="shop";$("awardPage").hidden=page!=="award";
 for(const b of document.querySelectorAll("[data-tab]")){
  if(b.dataset.tab===page)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current");
 }
 $("sceneName").textContent=s.name+(s.liquid?" · "+liquidName():"");
 $("level").textContent=tr("{n} 级",{n:1+Math.floor(s.xp/14)});$("xp").value=s.xp%14;
 $("stats").textContent=(s.xp%14)+" / 14";$("progress").value=100*s.completion;
 $("sound").setAttribute("aria-pressed",String(!s.muted));$("sound").title=tr(s.muted?"打开声音":"关闭声音");$("sound").setAttribute("aria-label",$("sound").title);
 if(page==="award"){earnedIds=new Set(s.earned||[]);values=Object.fromEntries((s.values||[]).map(c=>[c.key,c.value]));awards();}
 if(page==="shop"){recipes=[...samples,...(s.recent||[]).map(r=>recipe(r.shape,r.shell,r.fill,r.seed,r.shellColor,r.coreColor))];shelf();}
 const award=awardById.get(s.toastId);$("awardToast").hidden=!award;
 if(award){$("awardToastName").textContent=awardText(award,"title");$("awardToastInfo").textContent=awardText(award,"description");}
 if($("seedPanel").open && s.error)$("seedMessage").textContent=s.error;
 if($("seedPanel").open && pendingSeed && !s.error){pendingSeed=false;$("seedPanel").close();}
 pendingSeed=false;
};
let pendingSeed=false;
for(const [i,b] of [...document.querySelectorAll("[data-tab]")].entries())b.onclick=()=>send("tab",{index:i});
$("nextToy").onclick=()=>send("next");$("restore").onclick=()=>send("reset");
$("sound").onclick=()=>{if(state?.muted && gameAudio)gameAudio.resume().catch(()=>{});send("sound");};
$("dismissAward").onclick=()=>send("dismiss");
for(const [btn,id] of [["help","helpPanel"],["openLanguage","languagePanel"],["openSeed","seedPanel"]]){
 const dialog=$(id);$(btn).onclick=()=>{if(id==="seedPanel"){$("seedInput").value=state.code;$("seedMessage").textContent="";}dialog.showModal();send("modal",{index:1});};
 dialog.addEventListener("close",()=>send("modal",{index:0}));
}
for(const b of document.querySelectorAll("[data-language]"))b.onclick=()=>{send("language",{index:gameLanguages.indexOf(b.lang)});$("languagePanel").close();};
$("seedForm").onsubmit=e=>{e.preventDefault();pendingSeed=true;send("seed",{code:$("seedInput").value});};
$("recipeForm").onsubmit=e=>{e.preventDefault();const r=generateToy(Object.fromEntries(new FormData(e.target)),colorControls.shellColor.value,colorControls.coreColor.value);send("make",{code:seedCode(r)});};
canvas.oncontextmenu=e=>e.preventDefault();
window.startDesk=unity=>{
 player=unity;
 function bind(){send("ready");if(!state){setTimeout(bind,150);return;}
  $("loading").remove();$("nextLot").hidden=false;canvas.focus();}
 bind();
};
