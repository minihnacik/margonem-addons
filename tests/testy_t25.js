require('./testy_mock.js');
Engine.map.size={x:70,y:100}; Engine.hero.d.y=60;
function at(id,x){Engine.map.d.id=id;Engine.hero.d.x=x; try{HHX.walk(x+1,61)}catch(e){}}
at(4151,40); Engine.map.col.check=(x,y)=> (x===30 && y<=70)?1:0;
console.log('learn',HHX.geoLearn(), HHX.geo());
HHX.geoDrop(4151); at(1,40); at(4151,40); Engine.map.col.check=(x,y)=> (x===30)?1:0;
console.log('learn2',HHX.geoLearn(), HHX.geo());
console.log(JSON.stringify(HHX.db().maps[4151].cg));
