const st={}; global.window=global; global.addEventListener=()=>{}; global.innerWidth=1200; global.innerHeight=800; global.localStorage={getItem:k=>st[k]||null,setItem(k,v){st[k]=v}};
const els=[]; global.document={head:{appendChild(){}},createElement:t=>({style:{},addEventListener(){},setPointerCapture(){},classList:{add(){},remove(){},toggle(){}},querySelector(){return null},appendChild(){},append(){},set onclick(f){this._f=f},get onclick(){return this._f}}),body:{appendChild(){}, contains(){return true}},addEventListener(){}};
global.ticks=null; global.clearInterval=()=>{}; global.setInterval=(f)=>{global.ticks=global.ticks||f;return 0};
global.moves=[];
global.Engine={hero:{d:{x:5,y:5,lvl:402},autoGoTo:({x,y})=>{moves.push([x,y]);Engine.hero.d.x=x;Engine.hero.d.y=y;}},map:{d:{id:138,name:'T'},size:{x:64,y:64},col:{check:()=>0},gateways:{getList:()=>[]}},npcs:{getDrawableList:()=>({})},items:{test:()=>({items:{}})}};
eval(require('fs').readFileSync(__dirname + '/../mods/herohunt/herohunt.user.js','utf8'));
setTimeout(()=>{},0);
