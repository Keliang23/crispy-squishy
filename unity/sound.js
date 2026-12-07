let muted=false,audio,master,inside;
const voices={},clipBags={};
let crackSources=[];
const between=(lo,hi)=>lo+Math.random()*(hi-lo);
let lastTickSound=-1,lastBreak=-1,lastFlake=-1,lastCrumb=-1,lastDrop=-1,quietUntil=-1;
function armSound(context){
  if(muted)return;
  const AC=window.AudioContext||window.webkitAudioContext;
  if(!AC)return;
  if(navigator.maxTouchPoints && navigator.audioSession){
    try{if(navigator.audioSession.type!=="playback")navigator.audioSession.type="playback";}catch{}
  }
  if(audio?.state==="closed")audio=null;
  if(!audio){
    audio=context;
    master=audio.createGain();master.gain.value=.76;
    inside=audio.createGain();inside.connect(master);
    const compressor=audio.createDynamicsCompressor();
    compressor.threshold.value=-12;compressor.knee.value=8;compressor.ratio.value=3;
    compressor.attack.value=.003;compressor.release.value=.085;
    master.connect(compressor);compressor.connect(audio.destination);
    for(const [name,clips] of Object.entries(foleyPCM)){
      voices[name]=clips.map(encoded=>{
        const bytes=atob(encoded),buf=audio.createBuffer(1,bytes.length/2,24000),out=buf.getChannelData(0);
        let power=0,peak=0;
        for(let i=0;i<out.length;i++){
          const sample=bytes.charCodeAt(i*2)|(bytes.charCodeAt(i*2+1)<<8);
          out[i]=(sample>=32768?sample-65536:sample)/32768;
          power+=out[i]*out[i];peak=Math.max(peak,Math.abs(out[i]));
        }
        return {buf,gain:Math.min(.96/Math.max(.01,peak),.105/Math.sqrt(power/out.length))};
      });
    }
    let offset=0;
    crackSources=waxBreakSourceCounts.map(count=>{
      const clips=voices.waxBreak.slice(offset,offset+count);
      offset+=count;return clips;
    });
  }
  if(audio.state==="suspended" || audio.state==="interrupted")audio.resume().catch(()=>{});
}
function drawIndex(key,count){
  const bag=clipBags[key]??={order:[],last:-1};
  if(!bag.order.length){
    bag.order=Array.from({length:count},(_,i)=>i);
    for(let i=count-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [bag.order[i],bag.order[j]]=[bag.order[j],bag.order[i]];
    }
    const end=bag.order.length-1;
    if(end>0 && bag.order[end]===bag.last)[bag.order[end],bag.order[0]]=[bag.order[0],bag.order[end]];
  }
  bag.last=bag.order.pop();return bag.last;
}
function nextClip(group){
  if(group==="waxBreak"){
    const source=drawIndex("crackSource",crackSources.length),clips=crackSources[source];
    return clips[drawIndex("crackTake"+source,clips.length)];
  }
  return voices[group][drawIndex(group,voices[group].length)];
}
function recording(group,level,rate,cutoff,delay=0,portion=1){
  if(muted||!audio||audio.state==="closed")return;
  const clip=nextClip(group),source=audio.createBufferSource(),g=audio.createGain(),lp=audio.createBiquadFilter();
  const speed=rate*between(.91,1.09),when=audio.currentTime+delay;
  const length=clip.buf.duration*portion,start=between(0,clip.buf.duration-length);
  const end=when+length/speed,volume=level*clip.gain*between(.87,1.05);
  source.buffer=clip.buf;source.playbackRate.value=speed;
  lp.type="lowpass";lp.frequency.value=Math.min(audio.sampleRate*.47,cutoff*between(.84,1.16));lp.Q.value=.55;
  g.gain.setValueAtTime(0,when);g.gain.linearRampToValueAtTime(volume,when+.001);
  g.gain.setValueAtTime(volume,end-Math.min(.009,length/speed*.32));g.gain.linearRampToValueAtTime(0,end);
  source.connect(lp);lp.connect(g);g.connect(group==="waxRub"?inside:master);source.start(when,start,length);
  source.onended=()=>{source.disconnect();lp.disconnect();g.disconnect();};
}
const shellVoices={
  thin:{rate:1.13,cutoff:7900,spacing:.80},
  medium:{rate:1,cutoff:6200,spacing:1},
  thick:{rate:.84,cutoff:4600,spacing:1.28}
};
function snapSound(force,small,split,loose,loadingRate=1){
  if(!audio||muted)return;
  const t=audio.currentTime,voice=shellVoices[current.shell];
  const grain=(Math.imul(current.seed,2654435761)>>>0)/4294967296;
  const rate=voice.rate*(.95+.10*grain),cutoff=voice.cutoff*(.94+.12*grain);
  if(split || small){
    const hold=split?.16:.085;
    quietUntil=Math.max(quietUntil,t+hold);
    inside.gain.cancelScheduledValues(t);
    inside.gain.setTargetAtTime(.12,t,.003);
    inside.gain.setTargetAtTime(1,quietUntil,.032);
  }
  if(split && t-lastBreak>.135){
    lastBreak=t;
    const drive=clamp(loadingRate/3,.12,1),count=Math.min(2,Math.max(0,split-1)+Math.floor(small*.22));
    recording("waxBreak",.94+.17*force,rate*(.97+.06*drive),cutoff*(.90+.10*drive));
    let delay=0;
    for(let i=0;i<count;i++){
      delay+=between(.019,.045)*(1.13-.26*drive)*voice.spacing;
      recording("waxCrumb",between(.23,.40)/(1+i*.55),rate*between(.90,1.06),cutoff*between(.58,.74),delay);
    }
    navigator.vibrate?.(current.shell==="thick"?15:8);
  }else if(small && t-lastTickSound>.065 && t-lastBreak>.10){
    lastTickSound=t;
    recording(small>=2?"waxBreak":"waxCrumb",small>=2?.63+.10*force:.37,rate,cutoff);
  }
  if(loose && t-lastFlake>.085){
    lastFlake=t;
    recording("waxCrumb",.18+.07*force,rate*.96,4050,t<quietUntil?.084:0);
  }
}
let lastCore=-1;
function coreSound(){
  if(!audio || muted || audio.currentTime<quietUntil || audio.currentTime-lastCore<.18)return;
  lastCore=audio.currentTime;
  recording("waxRub",current.fill==="foam"?.06:.11,between(.97,1.06),4700,0,.85);
}
let nextRub=-1,rubTravel=0;
function rubSound(chips,travel=.04,embedded=0){
  if(!audio||muted)return;
  rubTravel=Math.min(.32,rubTravel+travel);
  if(audio.currentTime<Math.max(quietUntil,nextRub,lastCore+.12) || rubTravel<.075)return;
  const drag=clamp(rubTravel*4);rubTravel=0;
  nextRub=audio.currentTime+between(.13,.24);
  const grit=clamp(chips*2.8+embedded);
  if(grit<.025){
    recording("waxRub",.045+.045*drag,between(.96,1.06),4300,0,between(.66,.95));
    return;
  }
  // Each stroke contains several flake contacts.
  // As they become embedded, both the level and the brightness of that stroke fall.
  recording("waxRub",.075+.09*grit+.035*drag,between(.95,1.07),4200+850*grit,0,between(.82,1));
  if(chips>.075 && drag>.32){
    recording("waxCrumb",.07+.10*grit,between(.84,1.01),3600,between(.019,.043));
  }
}
function liftSound(stretch){
  rubTravel=0;
  if(!audio || muted || audio.currentTime<quietUntil || stretch<.18 || !scene?.body.tacky)return;
  recording("waxRub",.055+.05*clamp(stretch),between(.96,1.06),4000,0,.68);
}
function impactSound(kind,strength){
  if(muted||!audio||audio.state!=="running")return;
  const t=audio.currentTime;
  if(kind==="flake"){
    if(t-lastCrumb<.073 || t<quietUntil)return;lastCrumb=t;
    recording("waxCrumb",.10+.10*strength,1.06,3700);
  }else{
    if(t<quietUntil || t-lastDrop<(current.fill==="juice"?.11:.19))return;lastDrop=t;
    recording("waxRub",.06+.06*strength,1.04,3200);
  }
}
