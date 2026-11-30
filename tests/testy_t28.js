require('./testy_mock.js');
const H=HHX.db().heroes['Viviana Nandin'];
const rem=process.argv[2]?JSON.parse(process.argv[2]):[[24,93],[32,73],[50,62],[57,91],[60,78]];
Object.keys(H.spots).forEach(m=>H.spots[m].forEach(q=>{ if(!(m==5984&&rem.some(r=>r[0]==q[0]&&r[1]==q[1]))) HHX.db().checked['Viviana Nandin|'+m+'|'+q[0]+','+q[1]]=Date.now(); }));
Engine.hero.d.lvl=185;
const nm=id=>HHX.db().maps[id].name;
for(const [mid,x,y] of [[5984,10,12],[5983,20,20],[5985,30,40],[5984,0,79]]){
 Engine.map.d.id=mid;Engine.hero.d.x=x;Engine.hero.d.y=y;
 const P=HHX.plan('Viviana Nandin');
 console.log('from',nm(mid),P.map(p=>p.label+' '+Math.round(p.total)+' bad'+p.bad.length).join(' | '));
 const p=P[0]; console.log('  ',p.order.map(o=>nm(o.map)+JSON.stringify(o.pts)+(o.grp?'['+o.grp+']':'')).join(' > '));
}
