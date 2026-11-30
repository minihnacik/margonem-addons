require('./testy_mock.js');
Engine.map.d.id=1; Engine.hero.d.x=40;Engine.hero.d.y=60; Engine.hero.d.lvl=402;
ticks();
const maps=HHX.db().maps;
Engine.hero.autoGoTo=({x,y})=>{ if(Engine.hero.d.x===x&&Engine.hero.d.y===y) return; const cur=String(Engine.map.d.id); const g=(maps[cur].gw||[]).find(g=>g.x===x&&g.y===y);
  if(g){ Engine.hero.d.x=x; Engine.hero.d.y=y; log.push('G'+x+','+y); pending={g,cur,at:global.__t+1500}; return; if(0){ Engine.map.d.id=g.to; const a=HHX.db().arr[cur+'>'+g.to]; const mm=maps[g.to]; const back=mm&&mm.gw.find(q=>q.to==cur); const pos=back?[back.x,back.y]:[5,5]; Engine.hero.d.x=pos[0]; Engine.hero.d.y=pos[1]; log.push('-> '+g.to); }
  } else { Engine.hero.d.x=x; Engine.hero.d.y=y; log.push(`(${x},${y})`);} };
global.log=[]; let pending=null;
console.log(HHX.start('Czarująca Atalia'));
HHX.auto(true);
let n=0; global.__t=1e12; Date.now=()=>global.__t; for(;n<900;n++){ global.__t+=400; if(pending&&global.__t>=pending.at){ const {g,cur}=pending; pending=null; Engine.map.d.id=g.to; const mm=maps[g.to]; const back=mm&&mm.gw.find(q=>q.to==cur); const pos=back?[back.x,back.y]:[5,5]; Engine.hero.d.x=pos[0]; Engine.hero.d.y=pos[1]; log.push('-> '+g.to);} HHX.tick(); }
console.log('kroków ruchu:',log.length, 'sprawdzone:',Object.keys(HHX.checked()).length);
console.log(log.slice(0,40).join(' '));
