const varieties = {
  peach: {fruit:"白桃", jam:"蜜桃稠蜡", juice:"白桃熔蜡", wax:["#fff2c9","#ffd4a3","#f29689","#bf6060"], filling:"#e67155"},
  berry: {fruit:"草莓", jam:"草莓稠蜡", juice:"草莓熔蜡", wax:["#ffd0ad","#fc8e79","#cf4851","#892d45"], filling:"#bd3049"},
  cocoa: {fruit:"可可球", jam:"可可稠蜡", juice:"琥珀熔蜡", wax:["#efd0a6","#c19574","#88604d","#50362e"], filling:"#704333"}
};
varieties.brick={fruit:"软心砖",jam:"莓紫稠蜡",juice:"葡萄熔蜡"};
varieties.seal={fruit:"奶团",jam:"奶油稠蜡",juice:"奶油熔蜡"};
varieties.watermelon={fruit:"小西瓜",shellTint:"#a3c96c",coreTint:"#ef797a"};
varieties.milkcandy={fruit:"卷纹奶糖",shellTint:"#ffebc8",coreTint:"#f0c998"};
varieties.star={fruit:"星星糖",shellTint:"#f6cb6e",coreTint:"#f4b5a1"};
varieties.flower={fruit:"梅花糕",shellTint:"#e6a6b8",coreTint:"#f7d799"};
varieties.pudding={fruit:"焦糖布丁",shellTint:"#f5ce88",coreTint:"#ffe6aa"};
varieties.scallop={fruit:"扇贝糖",shellTint:"#eda7a1",coreTint:"#ffe2d6"};
varieties.lemon={fruit:"小柠檬",shellTint:"#f3d359",coreTint:"#fff0bc"};
varieties.express={fruit:"列车",shellTint:"#343248",coreTint:"#adb9e8",special:true};
varieties.duckegg={fruit:"咸鸭蛋",shellTint:"#d4dfcb",coreTint:"#efa24b"};
varieties.saucer={fruit:"星环飞碟",shellTint:"#9bbdd3",coreTint:"#dbb6e2",special:true};
varieties.onigiri={fruit:"海苔饭团",shellTint:"#faf0d3",coreTint:"#eea095"};
varieties.macaron={fruit:"覆盆子马卡龙",shellTint:"#e89bab",coreTint:"#fce3be"};
varieties.dumpling={fruit:"水晶虾饺",shellTint:"#ffe1c8",coreTint:"#f39979"};
varieties.waffle={fruit:"蜂蜜华夫饼",shellTint:"#e0a760",coreTint:"#ffe69f"};
varieties.prism={fruit:"极光螺旋糖",shellTint:"#ba9eff",coreTint:"#aef0dd",special:true};
varieties.pumpkin={fruit:"小南瓜",shellTint:"#ea964e",coreTint:"#ffe2a0"};
varieties.toast={fruit:"厚切吐司",shellTint:"#e9bb80",coreTint:"#fff1cc"};
varieties.heart={fruit:"爱心巧克力",shellTint:"#a96863",coreTint:"#efb2bd"};
varieties.madeleine={fruit:"玛德琳",shellTint:"#e7b77e",coreTint:"#ffe4af"};
const shapeKeys=Object.keys(varieties);
const customShapes=shapeKeys.filter(key=>!varieties[key].special);
const shells = {thin:"薄脆壳",medium:"蜡脆壳",thick:"厚脆壳"};
const limits = {thin:.18,medium:.29,thick:.40};
const retiredFills=new Set(["jam","juice"]);
const materials = {
  clay:  {name:"黏性橡皮泥", suffix:"泥芯"},
  foam:  {name:"慢回弹绵芯", suffix:"软芯"},
  slime: {name:"拉伸黏芯", suffix:"拉丝"}
};
const pigments=[
 ["玫瑰","#e35d82"],["蜜桃","#ff9d89"],["柑橘","#ff9344"],["琥珀","#e9ae43"],
 ["柠檬","#f4dc60"],["青提","#a4ce78"],["薄荷","#76c8ac"],["湖蓝","#72badb"],
 ["蓝莓","#6575c6"],["葡萄","#a47fc9"],["奶白","#fff0d8"],["可可","#82503e"],
 ["樱花粉","#f6bfd3"],["莓果红","#ac3458"],["杏仁黄","#f4cf94"],["抹茶绿","#879b58"],
 ["孔雀青","#287f83"],["雾霭蓝","#a2b4cc"],["丁香紫","#cbb5e9"],["芝麻灰","#74717b"]
];
const waxColors={peach:"#ffc988",berry:"#ea4368",cocoa:"#e9ae43",brick:"#bc76c1",seal:"#ffdcc1"};
const featured=[
  {shape:"express",shell:"medium",fill:"clay",seed:71001,title:"列车"},
  {shape:"duckegg",shell:"thin",fill:"clay",seed:71002,title:"咸鸭蛋黄"},
  {shape:"pudding",shell:"thin",fill:"foam",seed:71003,title:"布丁弹弹"},
  {shape:"saucer",shell:"thick",fill:"slime",seed:71004,title:"星环飞碟"},
  {shape:"onigiri",shell:"thin",fill:"clay",seed:71005,title:"海苔饭团"},
  {shape:"macaron",shell:"medium",fill:"foam",seed:71006,title:"覆盆子马卡龙"},
  {shape:"dumpling",shell:"thin",fill:"slime",seed:71007,title:"水晶虾饺"},
  {shape:"waffle",shell:"thick",fill:"clay",seed:71008,title:"蜂蜜华夫饼"}
];
function recipe(shape,shell,fill,seed,shellColor="auto",coreColor="auto"){
  if(retiredFills.has(fill))fill="clay";
  const v=varieties[shape],m=materials[fill];
  let title=v.fruit+m.suffix;
  if(shape==="prism")title=v.fruit;
  if(shape==="seal" && fill==="clay" && shellColor==="auto" && coreColor==="auto"){
    if(shell==="thin")title="奶霜薄蜡";
    if(shell==="thick")title="蜜桃厚蜡";
  }
  if(shellColor==="auto" && coreColor==="auto"){
    const preset=featured.find(p=>p.shape===shape && p.fill===fill && p.shell===shell && p.seed===seed);
    if(preset)title=preset.title;
  }
  return {shape,shell,fill,seed,shellColor,coreColor,title,filling:v[fill]||m.name};
}
const samples=[
  recipe("seal","thin","clay",493),...featured.map(p=>recipe(p.shape,p.shell,p.fill,p.seed)),
  recipe("watermelon","thin","clay",6108),
  recipe("milkcandy","medium","slime",9031),recipe("star","thin","foam",7305),
  recipe("flower","medium","clay",5274),recipe("seal","thick","clay",500),
  recipe("peach","thin","clay",4281),recipe("brick","thin","slime",2954),recipe("cocoa","thick","foam",3160),
  recipe("pudding","medium","foam",8246),recipe("scallop","thin","clay",6249),recipe("lemon","thick","slime",7520)
];
function seeded(seed) {
  return () => {
    seed = (Math.imul(seed,1664525)+1013904223) >>> 0;
    return seed / 4294967296;
  };
}
