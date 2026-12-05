// Stable IDs keep earned milestones and pending notifications across releases.
const achievementBook=[];
function milestones(group,stat,goals,description,title,subject="",legacy={}){
 for(const goal of goals){
  const old=legacy[goal];
  achievementBook.push({id:stat+"."+goal,group,stat,goal,subject,title:old?.[0]||title,description:old?.[1]||description});
 }
}
milestones("破壳记录","xp",[1,10,50,100,250,500,1000,2500,5000,10000,25000,50000,100000,250000],
 "累计捏出 {n} 道新裂纹","裂纹手记 · {n}","",{1:["初次破壳","捏裂一块脆壳"],100:["百裂纹"],5000:["裂纹收藏家"],100000:["十万声脆响"]});
milestones("破壳记录","splits",[3,20,100,500,2000,10000,50000],"彻底捏裂 {n} 块蜡壳","碎壳匣 · {n}");
milestones("内芯手感","flows",[1,10,50,250,1000,5000,25000],"让内芯从 {n} 处裂口露出","内芯探险 · {n}","",{1:["夹心冒头","挤出一次夹心"]});
milestones("内芯手感","joins",[1,5,15,50,100,250,500,1500,5000],"让两处破口黏合 {n} 次","黏合手记 · {n}","",{1:["合在一起"],500:["黏合高手"]});
milestones("工坊","made",[3,10,25,50,100,250,500,1000,2500],"在工坊累计制作 {n} 份配方","配方集 · {n}","",{3:["配方师","生成三份配方"],50:["小小调配台"],1000:["千份手作"]});
milestones("捏捏收藏","toys",[1,5,10,25,50,100,250,500,1000,2500,10000],"亲手捏裂 {n} 个不同的捏捏","指尖收藏 · {n}");
milestones("捏捏收藏","shapeCount",[3,6,12,15,19],"亲手捏过 {n} 种造型","造型图鉴 · {n}","",{12:["指尖图鉴"]});
milestones("游玩时光","minutes",[1,5,15,30],"累计动手玩 {n} 分钟","指尖小憩 · {n}");
milestones("游玩时光","hours",[1,3,10,25,50,100,250,500],"累计动手玩 {n} 小时","相伴时光 · {n}","",{1:["不知不觉一小时"],25:["指尖老友"],100:["百小时的陪伴"]});
milestones("内芯手感","bestFold",[3,6],"在同一颗捏捏上黏合 {n} 处破口","折叠练习 · {n}");
milestones("破壳记录","bestCrack",[5,12,20],"一次连续捏压产生 {n} 道新裂纹","一捏连响 · {n}");
milestones("捏捏收藏","snackTour",[4],"捏过饭团、马卡龙、虾饺和华夫饼","点心试吃会");
milestones("捏捏收藏","prisms",[1],"在随机生成中遇见隐藏款","意外来客");
for(const shape of shapeKeys.filter(s=>s!=="prism")){
 milestones("造型手册","shape_"+shape,[1,5,25,100],"捏裂 {n} 个不同的「{s}」","{s} · {n}",varieties[shape].fruit);
}
for(const [id,label] of Object.entries(shells)){
 milestones("破壳记录","shell_"+id,[3,10,50,250,1000],"捏裂 {n} 个不同的「{s}」","{s} · {n}",label);
}
for(const [id,material] of Object.entries(materials)){
 milestones("内芯手感","fill_"+id,[3,10,50,250,1000],"捏裂 {n} 个不同的「{s}」","{s} · {n}",material.name);
}
function awardValue(a){
 if(a.stat==="toys")return seenToys.size;
 if(a.stat==="minutes")return progress.playMs/60000;
 if(a.stat==="hours")return progress.playMs/3600000;
 if(a.stat==="snackTour")return ["onigiri","macaron","dumpling","waffle"].filter(s=>progress.shapes&(1<<shapeKeys.indexOf(s))).length;
 if(a.stat==="shapeCount")return shapeKeys.filter((_,i)=>progress.shapes&(1<<i)).length;
 return progress[a.stat]||0;
}
function awardText(a,key){
 return tr(a[key],{n:new Intl.NumberFormat(language).format(a.goal),s:tr(a.subject)});
}
const awardById=new Map(achievementBook.map(a=>[a.id,a]));
