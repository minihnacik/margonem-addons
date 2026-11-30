require('./testy_mock.js');
Engine.map.d.id=33; Engine.hero.d.x=43;Engine.hero.d.y=92; Engine.hero.d.lvl=55;
console.log(HHX.pen('Gościniec Bardów',40));
const nm=id=>HHX.db().maps[id].name;
HHX.plan('Złodziej').forEach(p=>console.log(p.label,Math.round(p.total),p.order.map(o=>nm(o.map).slice(0,14)).join('>').slice(0,330)));
