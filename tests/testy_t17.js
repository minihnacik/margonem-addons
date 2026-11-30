require('./testy_mock.js');
const [,, hero, start, lvl]=process.argv;
Engine.map.d.id=+start; Engine.hero.d.x=+(process.argv[5]||20);Engine.hero.d.y=+(process.argv[6]||20); Engine.hero.d.lvl=+lvl;
const names=id=>HHX.db().maps[id]?HHX.db().maps[id].name:id;
const p=HHX.plan(hero)[0];
console.log('total',Math.round(p.total),'bad',p.bad.map(names));
p.order.forEach((o,i)=>console.log(i+1,names(o.map)+(o.grp?'['+o.grp+']':''),'via:',(o.via||[]).map(names).join('>'),JSON.stringify(o.pts)));
