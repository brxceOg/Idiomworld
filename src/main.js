const canvas=document.querySelector('#world'),ctx=canvas.getContext('2d');
const $=id=>document.getElementById(id);
const TAU=Math.PI*2;
const BIOMES=[
{name:'TEMPERATE WOODLAND',ground:['#65745a','#718060','#788466','#647557'],accent:'#a1a77a',water:'#526d70',trees:['#344b3c','#435b43','#53664a'],weather:'Mild days, cool nights, seasonal rain.',resources:['Timber','Stone','Wild herbs','Fresh water']},
{name:'DRY SCRUBLAND',ground:['#9a8967','#a39470','#8d8060','#a99a76'],accent:'#c3a574',water:'#647b78',trees:['#65704b','#788052','#8b8758'],weather:'Long dry spells and sharp temperature swings.',resources:['Scrap metal','Dry timber','Stone','Forage']},
{name:'GRASSLAND',ground:['#87916a','#92966e','#7f8b64','#9b9b72'],accent:'#c3b37b',water:'#5f7f7a',trees:['#4d6246','#61714d','#778054'],weather:'Open skies, strong winds, exposed nights.',resources:['Wild grain','Timber','Stone','Forage']},
{name:'WETLAND EDGE',ground:['#687b65','#74816a','#647767','#7b846a'],accent:'#9da77a',water:'#4f7472',trees:['#3d594a','#50654e','#68734f'],weather:'High humidity, soft ground, persistent damp.',resources:['Fresh water','Reeds','Wild herbs','Timber']},
{name:'COLD FOREST',ground:['#68766b','#778174','#65736d','#818879'],accent:'#b4b9a2',water:'#607b80',trees:['#344d48','#455d52','#596c5c'],weather:'Cold nights, frost pockets, short growing season.',resources:['Timber','Stone','Game trails','Fresh water']}
];
const ARCH={
Farmhouse:{desc:'A weathered rural homestead with open land and the remnants of a working farm.',pros:'Nearby cultivable ground and domestic fixtures could make this a self-sufficient home.',contents:['Kitchen range','Pantry shelves','Rain cistern','Tool shed','Old hand tools'],risks:['Roof leaks over the east rooms','Outbuildings show signs of rot'],potential:'Good long-term food production and room to expand outdoors. Its isolation and exposed structures will demand attention.',rooms:['Kitchen','Living room','Two bedrooms','Pantry'],base:59},
Warehouse:{desc:'A broad industrial shell. The roof still stands, but the interior has not been kind to it.',pros:'Useful open floor space, storage infrastructure, and access for salvaged materials.',contents:['Steel shelving','Loading trolley','Work bench','Shipping crates','Tool cabinet'],risks:['Unstable shelving near the north wall','No reliable heat or domestic plumbing'],potential:'Excellent logistics and workshop potential. Turning a cold, open industrial space into a home will take real work.',rooms:['Main floor','Loading bay','Office','Utility closet'],base:72},
Motel:{desc:'A roadside motor lodge whose rooms still hold traces of the people who left in a hurry.',pros:'Several separate rooms, beds, bathrooms, and a communal lobby remain.',contents:['Room beds','Lobby furniture','Small refrigerator','Bathroom fixtures','Laundry cart'],risks:['Several windows are broken','Room 06 has a soft, water-damaged floor'],potential:'The easiest place to shelter a group quickly, but many small rooms and fixtures mean a steady repair burden.',rooms:['Lobby','Six guest rooms','Laundry','Manager office'],base:67}
};
let world=null,selected=null,cam={x:0,y:0,z:.78},view={w:0,h:0,dpr:1},pointers=new Map(),gesture=null,lastTap=0,anim=0,lastFrame=0,toastTimer,viewMode="world",planMode=false,buildMode=false,planDrag=null,selectedPlan=null,buildCategory="Furniture",buildAsset=null,selectedFixture=null,selectedFixtureInfo=null;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function rng(seed){let a=seed>>>0;return()=>{a+=0x6D2B79F5;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
function pick(r,a){return a[Math.floor(r()*a.length)]}function int(r,a,b){return Math.floor(r()*(b-a+1))+a}
function makeSeed(){return Math.floor(Math.random()*0x7fffffff).toString(36).toUpperCase()}
function generate(seed=makeSeed()){
 const r=rng(parseInt(seed,36)||1),biome=pick(r,BIOMES),size=38,tiles=[];
 for(let y=0;y<size;y++){let row=[];for(let x=0;x<size;x++){let n=r();row.push({x,y,ground:pick(r,biome.ground),detail:n>.93?'tuft':n<.025?'stone':null,wet:n<.09})}tiles.push(row)}
 const water={x:int(r,7,29),y:int(r,7,29),rx:int(r,3,6),ry:int(r,2,4)};
 const types=['Farmhouse','Warehouse','Motel'];let spots=[[11,12],[25,12],[18,25]];
 if(r()>.5)spots.reverse();
 const buildings=types.map((type,i)=>{const a=ARCH[type],damage=clamp(a.base+int(r,-19,15),35,91),contents=[...a.contents].sort(()=>r()-.5).slice(0,int(r,3,5));return{id:type.toLowerCase(),type,name:type==='Farmhouse'?'Willow Farm':type==='Warehouse'?'Northline Storage':'Pine Rest Motel',x:Math.round(spots[i][0]+int(r,-2,2)),y:Math.round(spots[i][1]+int(r,-2,2)),w:type==='Warehouse'?5:type==='Motel'?5:4,h:type==='Warehouse'?3:type==='Motel'?4:4,condition:damage,contents,rooms:a.rooms,risks:[...a.risks],potential:a.potential,desc:a.desc,selected:false,claimed:false,seed:int(r,1,9999),layout:Array.from({length:a.rooms.length},(_,j)=>({name:a.rooms[j],condition:int(r,40,95)})),repair:int(r,8,24),formerOccupants:pick(r,['A family left in a hurry.','The last residents tried to make this place hold.','Someone kept this place running long after the roads emptied.'])}})
 const people=makePeople(r);
 const trees=[];for(let i=0;i<95;i++){let x=int(r,1,size-2),y=int(r,1,size-2);if(!buildings.some(b=>Math.abs(x-b.x)<4&&Math.abs(y-b.y)<4))trees.push({x,y,s:int(r,7,13),tone:pick(r,biome.trees)})}
 const rocks=[];for(let i=0;i<26;i++)rocks.push({x:int(r,1,size-2),y:int(r,1,size-2),s:int(r,3,7)});
 return{version:2,seed,biome,tiles,size,water,buildings,people,trees,rocks,blueprints:[],completedRooms:[],placedAssets:[],headquarters:null,created:Date.now(),day:1,worldTime:0};
}
const firstNames=['Mara','Elias','June','Theo','Nadia','Caleb','Iris','Silas','Ruth','Jonah','Mae','Owen','Lena','Micah','Ada','Felix','Tessa','Ravi','Nell','Ezra'];
const lastNames=['Voss','Mercer','Hayes','Bell','Sato','Reed','Marlow','Kline','Ortiz','Bennett','Ward','Price'];
const backgrounds=[['Former paramedic','First aid','Steady under pressure'],['Mechanic','Repair','Practical and stubborn'],['Teacher','Planning','Patient listener'],['Farmer','Growing','Observant'],['Cook','Cooking','Warm-hearted'],['Carpenter','Building','Methodical'],['Courier','Scouting','Restless'],['Nurse','Care','Protective']];
function makePeople(r){const names=[];while(names.length<8){let n=pick(r,firstNames)+' '+pick(r,lastNames);if(!names.includes(n))names.push(n)}
 const roles=[...backgrounds].sort(()=>r()-.5);const links=[[1,'siblings'],[2,'old friends'],[3,'former colleagues'],[4,'aunt and nephew'],[5,'worked together'],[6,'neighbours'],[7,'cousins']];
 return names.map((name,i)=>({id:i,name,age:int(r,21, sixty()),role:roles[i][0],skill:roles[i][1],trait:roles[i][2],mood:pick(r,['Wary','Determined','Exhausted','Hopeful','Quiet']),relation:i===0?'Knows everyone':links.find(x=>x[0]===i)?.[1]||'Part of the group',x:17+(i%4)*.5,y:33+Math.floor(i/4)*.6,tx:0,ty:0,progress:0,arrived:false,arriving:false,home:false,seed:int(r,0,999)}));
}
function sixty(){return 60}
function project(x,y){return{x:x*26,y:y*26}}
function screenPoint(x,y){const p=project(x,y);return{x:view.w/2+cam.x+p.x*cam.z,y:view.h*.46+cam.y+p.y*cam.z}}
function resize(){const d=Math.min(devicePixelRatio||1,2);view={w:innerWidth,h:innerHeight,dpr:d};canvas.width=Math.round(view.w*d);canvas.height=Math.round(view.h*d);ctx.setTransform(d,0,0,d,0,0);draw()}
function poly(points,fill,stroke=null,width=1){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}}
function diamond(x,y,w,h,color){poly([{x,y:y-h/2},{x:x+w/2,y},{x,y:y+h/2},{x:x-w/2,y}],color)}
function iso(x,y,z=0){const p=screenPoint(x,y);return{x:p.x,y:p.y-z*cam.z}}
function visualHash(x,y,salt=0){const n=Math.sin(x*127.1+y*311.7+salt*74.7)*43758.5453;return n-Math.floor(n)}
function drawTile(t){
 const p=iso(t.x,t.y),s=26*cam.z,seed=visualHash(t.x,t.y),x=p.x-s/2,y=p.y-s/2;
 const g=ctx.createLinearGradient(x,y,x+s,y+s);
 g.addColorStop(0,t.wet?'#777f68':t.ground);g.addColorStop(1,t.wet?'#626f5d':'#766f55');
 ctx.fillStyle=g;ctx.fillRect(x,y,s+.4,s+.4);
 // Soft, irregular soil and grass variation keeps the grid legible without looking tiled.
 for(let k=0;k<5;k++){
  const q=visualHash(t.x,t.y,k+1),r=visualHash(t.x,t.y,k+9);
  ctx.fillStyle=k%2?'rgba(35,48,34,.075)':'rgba(224,207,157,.09)';
  ctx.beginPath();ctx.ellipse(x+s*q,y+s*r,s*(.09+q*.12),s*(.045+r*.05),q*2,0,TAU);ctx.fill();
 }
 if(!t.wet&&seed>.24){
  ctx.strokeStyle='rgba(42,57,37,.24)';ctx.lineWidth=Math.max(.45,.65*cam.z);
  for(let k=0;k<3;k++){const q=visualHash(t.x,t.y,k+21),r=visualHash(t.x,t.y,k+31),gx=x+s*(.18+q*.64),gy=y+s*(.25+r*.55);
   ctx.beginPath();ctx.moveTo(gx,gy+2*cam.z);ctx.quadraticCurveTo(gx-2*cam.z,gy-3*cam.z,gx-3*cam.z,gy-4*cam.z);ctx.moveTo(gx,gy+2*cam.z);ctx.quadraticCurveTo(gx+2*cam.z,gy-2*cam.z,gx+3*cam.z,gy-3*cam.z);ctx.stroke()}
 }
 if(t.detail==='tuft'){
  ctx.strokeStyle='#40583b';ctx.lineWidth=Math.max(.7,1.1*cam.z);ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(p.x,p.y+3*cam.z);ctx.quadraticCurveTo(p.x-3*cam.z,p.y-2*cam.z,p.x-4*cam.z,p.y-5*cam.z);ctx.moveTo(p.x,p.y+3*cam.z);ctx.quadraticCurveTo(p.x+2*cam.z,p.y-2*cam.z,p.x+4*cam.z,p.y-4*cam.z);ctx.moveTo(p.x,p.y+3*cam.z);ctx.lineTo(p.x,p.y-5*cam.z);ctx.stroke();ctx.lineCap='butt';
 }
 if(t.detail==='stone')drawRock({x:t.x,y:t.y,s:3.3,tiny:true});
 ctx.strokeStyle='rgba(31,40,29,.10)';ctx.lineWidth=.55;ctx.strokeRect(x,y,s,s);
 ctx.strokeStyle='rgba(230,215,171,.08)';ctx.beginPath();ctx.moveTo(x+.5,y+.5);ctx.lineTo(x+s-.5,y+.5);ctx.moveTo(x+.5,y+.5);ctx.lineTo(x+.5,y+s-.5);ctx.stroke();
}
function drawWater(){
 const w=world.water;
 for(let y=0;y<world.size;y++)for(let x=0;x<world.size;x++){
  const dx=(x-w.x)/w.rx,dy=(y-w.y)/w.ry;
  if(dx*dx+dy*dy<1){
   const p=iso(x,y),s=26*cam.z,g=ctx.createLinearGradient(p.x-s/2,p.y-s/2,p.x+s/2,p.y+s/2);
   g.addColorStop(0,'#78918a');g.addColorStop(.55,world.biome.water);g.addColorStop(1,'#4e6b69');
   ctx.fillStyle=g;ctx.fillRect(p.x-s/2,p.y-s/2,s+.5,s+.5);
   const n=visualHash(x,y,4);
   ctx.strokeStyle='rgba(205,219,194,.28)';ctx.lineWidth=Math.max(.5,.8*cam.z);
   for(let k=0;k<2;k++){const yy=p.y+(k-.5)*s*.38+(n-.5)*s*.12,xx=p.x-s*(.28+n*.12);
    ctx.beginPath();ctx.moveTo(xx,yy);ctx.quadraticCurveTo(p.x,yy-1.5*cam.z,p.x+s*(.12+n*.16),yy);ctx.stroke()}
   ctx.strokeStyle='rgba(29,51,49,.14)';ctx.beginPath();ctx.moveTo(p.x-s/2,p.y+s/2);ctx.lineTo(p.x+s/2,p.y+s/2);ctx.stroke();
  }
 }
}
function drawTree(t){
 const p=iso(t.x,t.y),s=t.s*cam.z*1.42,n=visualHash(t.x,t.y,5),tone=t.tone||'#526548';
 // Grounding shadow and exposed trunk.
 ctx.fillStyle='rgba(19,27,20,.27)';ctx.beginPath();ctx.ellipse(p.x+s*.12,p.y+s*.08,s*.76,s*.28,-.08,0,TAU);ctx.fill();
 ctx.fillStyle='#574a36';ctx.beginPath();ctx.moveTo(p.x-s*.12,p.y-s*.04);ctx.lineTo(p.x-s*.09,p.y-s*.82);ctx.lineTo(p.x+s*.11,p.y-s*.86);ctx.lineTo(p.x+s*.17,p.y+s*.03);ctx.closePath();ctx.fill();
 ctx.strokeStyle='#8b7953';ctx.lineWidth=Math.max(.7,s*.045);ctx.beginPath();ctx.moveTo(p.x-s*.015,p.y-s*.18);ctx.lineTo(p.x+s*.015,p.y-s*.68);ctx.stroke();
 // Layered, irregular foliage clusters with a consistent upper-left light.
 const lobes=[[-.36,-.79,.40],[-.02,-1.02,.48],[.34,-.82,.39],[-.22,-.52,.43],[.20,-.53,.43],[0,-.72,.49]];
 for(let i=0;i<lobes.length;i++){
  const [ox,oy,rr]=lobes[i],j=visualHash(t.x,t.y,i+12);
  ctx.fillStyle=i%2? tone : (j>.5?'#65754d':'#465c42');
  ctx.beginPath();ctx.ellipse(p.x+s*ox,p.y+s*oy,s*rr*(.9+j*.12),s*rr*.78,-.12,0,TAU);ctx.fill();
 }
 ctx.fillStyle='rgba(205,197,143,.23)';ctx.beginPath();ctx.ellipse(p.x-s*.24,p.y-s*.96,s*.24,s*.14,-.35,0,TAU);ctx.fill();
 ctx.fillStyle='rgba(22,34,24,.17)';ctx.beginPath();ctx.ellipse(p.x+s*.30,p.y-s*.58,s*.22,s*.13,.2,0,TAU);ctx.fill();
}
function drawRock(t){
 const p=iso(t.x,t.y),s=t.s*cam.z*(t.tiny?1:2.15),n=visualHash(t.x,t.y,8);
 ctx.fillStyle='rgba(17,24,20,.22)';ctx.beginPath();ctx.ellipse(p.x+s*.12,p.y+s*.13,s*.9,s*.32,-.08,0,TAU);ctx.fill();
 poly([{x:p.x-s*.88,y:p.y+s*.12},{x:p.x-s*.63,y:p.y-s*.42},{x:p.x-s*.15,y:p.y-s*.83},{x:p.x+s*.49,y:p.y-s*.72},{x:p.x+s*.9,y:p.y-s*.18},{x:p.x+s*.72,y:p.y+s*.2},{x:p.x-s*.22,y:p.y+s*.32}], '#666d62','#414c43',Math.max(.65,.9*cam.z));
 poly([{x:p.x-s*.63,y:p.y-s*.42},{x:p.x-s*.15,y:p.y-s*.83},{x:p.x+s*.49,y:p.y-s*.72},{x:p.x+s*.15,y:p.y-s*.27}], '#929487');
 poly([{x:p.x+s*.15,y:p.y-s*.27},{x:p.x+s*.49,y:p.y-s*.72},{x:p.x+s*.9,y:p.y-s*.18},{x:p.x+s*.72,y:p.y+s*.2}], '#747b70');
 ctx.strokeStyle='rgba(231,225,197,.23)';ctx.lineWidth=Math.max(.5,.8*cam.z);ctx.beginPath();ctx.moveTo(p.x-s*.47,p.y-s*.36);ctx.lineTo(p.x-s*.12,p.y-s*.68);ctx.lineTo(p.x+s*.23,p.y-s*.59);ctx.stroke();
}
function footprintCorners(b){return [iso(b.x-.5,b.y-.5),iso(b.x+b.w-.5,b.y-.5),iso(b.x+b.w-.5,b.y+b.h-.5),iso(b.x-.5,b.y+b.h-.5)]}
function drawCompletedRooms(){
 for(const r of world.completedRooms||[]){
  const z=26*cam.z,left=iso(r.x,r.y).x-z/2,top=iso(r.x,r.y).y-z/2,w=r.w*z,h=r.h*z;
  // Each completed cell becomes an opaque, individually jointed foundation tile.
  for(let ty=0;ty<r.h;ty++)for(let tx=0;tx<r.w;tx++){
   const p=iso(r.x+tx,r.y+ty),x=p.x-z/2,y=p.y-z/2;
   const tone=visualHash(r.x+tx,r.y+ty,71);
   ctx.fillStyle=tone>.5?'#928a78':'#89816f';ctx.fillRect(x,y,z+.35,z+.35);
   ctx.fillStyle='rgba(218,205,176,.13)';ctx.fillRect(x+z*.08,y+z*.08,z*.84,z*.84);
   ctx.strokeStyle='rgba(62,59,49,.27)';ctx.lineWidth=Math.max(.65,.8*cam.z);ctx.strokeRect(x,y,z,z);
   ctx.strokeStyle='rgba(236,222,191,.25)';ctx.beginPath();ctx.moveTo(x+z*.12,y+z*.14);ctx.lineTo(x+z*.82,y+z*.14);ctx.stroke();
  }
  // A continuous raised perimeter makes the completed room read as a real structure footprint.
  ctx.strokeStyle='#5f594b';ctx.lineWidth=Math.max(2.2,3*cam.z);ctx.strokeRect(left,top,w,h);
  ctx.strokeStyle='rgba(222,208,177,.72)';ctx.lineWidth=Math.max(.8,1.1*cam.z);ctx.strokeRect(left+z*.07,top+z*.07,w-z*.14,h-z*.14);
 }
}
function drawPlacedAssets(){
 const assets=[...(world.placedAssets||[]),...world.buildings.flatMap(b=>b.placedAssets||[])];
 for(const a of assets){const p=iso(a.x,a.y),s=26*cam.z;
  if(a.category==="Floors"){ctx.fillStyle=a.kind==="Wood floor"?"rgba(177,143,99,.42)":"rgba(116,126,119,.42)";ctx.fillRect(p.x-s*.49,p.y-s*.49,s*.98,s*.98);}
  else if(a.category==="Walls"||a.category==="Doors"){ctx.fillStyle=a.category==="Doors"?"#76563d":"#625e50";ctx.fillRect(p.x-s*.46,p.y-s*.12,s*.92,s*.24);ctx.fillStyle="#b49b73";ctx.fillRect(p.x-s*.43,p.y-s*.12,s*.86,s*.045);}
  else {const colors={"Bed":"#80634f","Table":"#92734f","Chair":"#766044","Storage crate":"#9a784d","Workbench":"#6e634e","Stove":"#59625b","Lamp":"#d0ad69","Plant":"#657b50"};ctx.fillStyle="rgba(18,22,17,.3)";ctx.beginPath();ctx.ellipse(p.x+1*cam.z,p.y+5*cam.z,s*.34,s*.15,0,0,TAU);ctx.fill();ctx.fillStyle=colors[a.kind]||"#806c51";ctx.fillRect(p.x-s*.32,p.y-s*.3,s*.64,s*.52);ctx.strokeStyle="rgba(230,207,164,.65)";ctx.strokeRect(p.x-s*.32,p.y-s*.3,s*.64,s*.52);if(a.kind==="Plant"){ctx.strokeStyle="#b1c18b";ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x-s*.12,p.y-s*.45);ctx.moveTo(p.x,p.y);ctx.lineTo(p.x+s*.17,p.y-s*.38);ctx.stroke();}}
 }
}
function drawBlueprints(){
 for(const bp of world.blueprints||[]){
  const c=footprintCorners(bp),chosen=selectedPlan===bp.id;
  poly(c,'rgba(111,173,196,.18)',chosen?'#e7d09a':'#a6d7e6',chosen?2.2:1.5);
  ctx.save();ctx.setLineDash([5,4]);ctx.strokeStyle=chosen?'#e7d09a':'#a6d7e6';ctx.lineWidth=1.2;ctx.beginPath();c.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.stroke();ctx.restore();
  const p=iso(bp.x+bp.w/2-.5,bp.y+bp.h/2-.5);
  ctx.fillStyle='rgba(24,35,32,.9)';ctx.fillRect(p.x-49*cam.z,p.y-17*cam.z,98*cam.z,28*cam.z);
  ctx.fillStyle='#d2edf5';ctx.font=`${Math.max(7,9*cam.z)}px DM Mono`;ctx.textAlign='center';
  ctx.fillText(bp.type==='Room'?'ROOM PLAN':bp.kind.toUpperCase()+' PLAN',p.x,p.y-5*cam.z);
  ctx.fillStyle='#e4d3aa';ctx.fillText(`WOOD ${bp.wood||0}/${bp.needWood||0} · STONE ${bp.stone||0}/${bp.needStone||0}`,p.x,p.y+7*cam.z);if((bp.wood||0)>=bp.needWood&&(bp.stone||0)>=bp.needStone){ctx.fillStyle='#d7e6c4';ctx.fillText(bp.status==='complete'?(bp.type==='Room'?'ROOM FOUNDATION BUILT':'CONSTRUCTION COMPLETE'):`BUILDING ${Math.min(100,Math.floor((bp.work||0)/Math.max(1,bp.workRequired||bp.w*bp.h*1.5)*100))}%`,p.x,p.y+17*cam.z)}
 }
}
function drawBuilding(b){
 const s=26*cam.z,x0=b.x,y0=b.y,w=b.w,h=b.h,selectedHere=selected?.id===b.id||world.headquarters===b.id;
 const wall='#45483e',wallLight='#777566';
 const roomCount=b.layout?.length||b.rooms.length,cols=Math.min(w,Math.ceil(Math.sqrt(roomCount*w/Math.max(1,h)))),rows=Math.ceil(roomCount/cols);
 // One continuous floor surface per structure: never checkerboard individual map cells.
 // The material pattern is drawn in building space, so its seams continue cleanly across tile boundaries.
 const floorPalette=b.type==='Warehouse'?['#898779','#817f72']:b.type==='Motel'?['#938875','#8d826e']:['#9b927d','#938a76'];
 const left=iso(x0,y0).x-s/2,top=iso(x0,y0).y-s/2,fw=w*s,fh=h*s;
 const floorGrad=ctx.createLinearGradient(left,top,left+fw,top+fh);
 floorGrad.addColorStop(0,floorPalette[0]);floorGrad.addColorStop(1,floorPalette[1]);
 ctx.fillStyle=floorGrad;ctx.fillRect(left,top,fw,fh);
 ctx.save();ctx.beginPath();ctx.rect(left,top,fw,fh);ctx.clip();
 if(b.type==='Warehouse'){
  // Broad, worn concrete slabs with restrained joints rather than tiny tile outlines.
  ctx.strokeStyle='rgba(48,49,43,.17)';ctx.lineWidth=Math.max(.55,.8*cam.z);
  for(let yy=1.5;yy<h;yy+=2){ctx.beginPath();ctx.moveTo(left,top+yy*s);ctx.lineTo(left+fw,top+yy*s);ctx.stroke()}
  for(let xx=2;xx<w;xx+=2){ctx.beginPath();ctx.moveTo(left+xx*s,top);ctx.lineTo(left+xx*s,top+fh);ctx.stroke()}
  ctx.strokeStyle='rgba(230,220,194,.10)';ctx.beginPath();ctx.moveTo(left+4*cam.z,top+fh*.22);ctx.lineTo(left+fw*.38,top+fh*.22);ctx.moveTo(left+fw*.58,top+fh*.76);ctx.lineTo(left+fw-5*cam.z,top+fh*.76);ctx.stroke();
 }else{
  // Long floorboards with staggered end joints; seams do not coincide with map-cell edges.
  const boardH=s*.34;
  ctx.lineWidth=Math.max(.45,.65*cam.z);
  for(let yy=boardH;yy<fh;yy+=boardH){
   ctx.strokeStyle='rgba(52,47,38,.20)';ctx.beginPath();ctx.moveTo(left,top+yy);ctx.lineTo(left+fw,top+yy);ctx.stroke();
   ctx.strokeStyle='rgba(235,221,190,.12)';ctx.beginPath();ctx.moveTo(left,top+yy+1.2*cam.z);ctx.lineTo(left+fw,top+yy+1.2*cam.z);ctx.stroke();
  }
  for(let row=0;row<Math.ceil(fh/boardH);row++){
   const yy=row*boardH,offset=(row%2)*s*.58;
   for(let xx=offset+s*1.15;xx<fw;xx+=s*1.7){
    ctx.strokeStyle='rgba(55,49,40,.16)';ctx.beginPath();ctx.moveTo(left+xx,top+yy+2*cam.z);ctx.lineTo(left+xx,top+Math.min(fh,yy+boardH)-2*cam.z);ctx.stroke();
   }
  }
  // Subtle wear marks vary by building without breaking the floor into separate patches.
  for(let i=0;i<Math.max(3,w*h);i++){
   const q=visualHash(b.seed||1,i,17),r=visualHash(b.seed||1,i,29);
   ctx.fillStyle=i%2?'rgba(50,45,37,.045)':'rgba(238,224,193,.055)';
   ctx.beginPath();ctx.ellipse(left+q*fw,top+r*fh,s*.12,s*.035,q*2,0,TAU);ctx.fill();
  }
 }
 ctx.restore();
 // Interior architecture is authored per building type; rooms are not a generic grid.
 if(b.type==='Farmhouse'){
  // Two real partition walls form kitchen, pantry, living room and bedroom.
  // Door openings are deliberately offset so the plan reads as a connected home.
  const wallH=(x,y,wid,hei)=>{
   ctx.fillStyle='rgba(24,28,23,.34)';ctx.fillRect(x+1*cam.z,y+hei*.72,wid,hei*.32);
   ctx.fillStyle='#55574b';ctx.fillRect(x,y,wid,hei*.78);
   ctx.fillStyle='#a49a7e';ctx.fillRect(x,y,wid,Math.max(1.2*cam.z,hei*.18));
   ctx.fillStyle='rgba(224,211,178,.24)';ctx.fillRect(x+2*cam.z,y+hei*.18,Math.max(0,wid-4*cam.z),Math.max(.6,.7*cam.z));
  };
  const vX=left+2*s-s*.055,hY=top+2*s-s*.055,th=s*.13;
  wallH(vX,top+s*.12,th,s*.78);
  wallH(vX,top+2*s+s*.22,th,s*.78);
  wallH(left+s*.12,hY,s*.95,th);
  wallH(left+2*s+s*.82,hY,s*.95,th);
  // Door thresholds and dark openings make circulation legible.
  ctx.fillStyle='#554b3b';ctx.fillRect(vX-s*.035,top+s*1.04,th+s*.07,s*.76);
  ctx.fillRect(left+s*1.13,hY-s*.035,s*.7,th+s*.07);
  ctx.fillStyle='rgba(205,174,123,.45)';ctx.fillRect(vX-s*.02,top+s*1.08,th+s*.04,s*.035);
  ctx.fillRect(left+s*1.16,hY-s*.02,s*.035,th+s*.04);
 }else if(roomCount>1){
  for(let k=1;k<cols;k++){const gx=x0+Math.round(k*w/cols);for(let y=0;y<h;y++){if(y===Math.floor(h/2)&&k===1)continue;const p=iso(gx-.5,y0+y);ctx.fillStyle=wall;ctx.fillRect(p.x-s*.075,p.y-s/2,s*.15,s);ctx.fillStyle='#99917a';ctx.fillRect(p.x-s*.075,p.y-s/2,s*.15,s*.12)}}
  for(let k=1;k<rows;k++){const gy=y0+Math.round(k*h/rows);for(let x=0;x<w;x++){if(x===Math.floor(w/2)&&k===1)continue;const p=iso(x0+x,gy-.5);ctx.fillStyle=wall;ctx.fillRect(p.x-s/2,p.y-s*.075,s,s*.15);ctx.fillStyle='#99917a';ctx.fillRect(p.x-s/2,p.y-s*.075,s,s*.12)}}
 }
 // Solid perimeter walls, with a clear entrance and weathered wall caps.
 for(let x=0;x<w;x++)for(const y of [0,h-1]){
  if(y===h-1&&x===Math.floor(w/2))continue;
  const p=iso(x0+x,y0+y),py=y===0?p.y-s/2:p.y+s/2-s*.2;
  ctx.fillStyle='rgba(24,29,24,.25)';ctx.fillRect(p.x-s/2+1,py+2,s,s*.22);
  ctx.fillStyle=wallLight;ctx.fillRect(p.x-s/2,py,s,s*.19);
  ctx.fillStyle=wall;ctx.fillRect(p.x-s/2,py+s*.12,s,s*.15);
  ctx.strokeStyle='rgba(215,202,166,.22)';ctx.beginPath();ctx.moveTo(p.x-s*.42,py+s*.04);ctx.lineTo(p.x+s*.4,py+s*.04);ctx.stroke();
 }
 for(let y=1;y<h-1;y++)for(const x of [0,w-1]){
  const p=iso(x0+x,y0+y),px=x===0?p.x-s/2:p.x+s/2-s*.2;
  ctx.fillStyle='rgba(24,29,24,.25)';ctx.fillRect(px+2,p.y-s/2+1,s*.22,s);
  ctx.fillStyle=wallLight;ctx.fillRect(px,p.y-s/2,s*.19,s);
  ctx.fillStyle=wall;ctx.fillRect(px+s*.12,p.y-s/2,s*.15,s);
 }
 // Distinct threshold, door leaf and worn step.
 const door=iso(x0+Math.floor(w/2),y0+h-1);ctx.fillStyle='#a98a60';ctx.fillRect(door.x-s*.36,door.y-s*.15,s*.72,s*.3);
 ctx.fillStyle='#594d3b';ctx.fillRect(door.x-s*.22,door.y-s*.1,s*.43,s*.19);ctx.fillStyle='#d2b27d';ctx.fillRect(door.x+s*.13,door.y-s*.02,s*.035,s*.035);
 // Farmhouse fixtures are placed by room and drawn as recognizable household objects.
 if(b.type==='Farmhouse'){
  const shadow=(x,y,rx,ry)=>{ctx.fillStyle='rgba(24,27,22,.27)';ctx.beginPath();ctx.ellipse(x+2*cam.z,y+ry*.55,rx,ry*.42,0,0,TAU);ctx.fill()};
  const cabinet=(x,y,ww,hh,color='#765d43')=>{
   shadow(x,y,ww*.56,hh*.45);ctx.fillStyle=color;ctx.fillRect(x-ww/2,y-hh/2,ww,hh);
   ctx.fillStyle='rgba(225,199,154,.32)';ctx.fillRect(x-ww/2,y-hh/2,ww,Math.max(1,hh*.12));
   ctx.strokeStyle='#3f4037';ctx.lineWidth=Math.max(.65,.8*cam.z);ctx.strokeRect(x-ww/2,y-hh/2,ww,hh);
   ctx.strokeStyle='#c4a477';ctx.beginPath();ctx.moveTo(x,y-hh*.35);ctx.lineTo(x,y+hh*.35);ctx.stroke();
   ctx.fillStyle='#d5b887';ctx.beginPath();ctx.arc(x-ww*.12,y,Math.max(.7,1.1*cam.z),0,TAU);ctx.arc(x+ww*.12,y,Math.max(.7,1.1*cam.z),0,TAU);ctx.fill();
  };
  const table=(x,y,ww,hh)=>{
   shadow(x,y,ww*.62,hh*.55);ctx.fillStyle='#6c5139';ctx.fillRect(x-ww/2,y-hh/2,ww,hh);
   ctx.fillStyle='#a8875d';ctx.fillRect(x-ww/2+1*cam.z,y-hh/2+1*cam.z,ww-2*cam.z,hh-2*cam.z);
   ctx.strokeStyle='#493d30';ctx.strokeRect(x-ww/2,y-hh/2,ww,hh);
  };
  const bed=(x,y,ww,hh)=>{
   shadow(x,y,ww*.6,hh*.5);ctx.fillStyle='#624c3d';ctx.fillRect(x-ww/2,y-hh/2,ww,hh);
   ctx.fillStyle='#c9b99b';ctx.fillRect(x-ww*.42,y-hh*.38,ww*.84,hh*.28);
   ctx.fillStyle='#8f7660';ctx.fillRect(x-ww*.42,y-hh*.03,ww*.84,hh*.38);
   ctx.fillStyle='#e0d2b4';ctx.fillRect(x-ww*.35,y-hh*.34,ww*.25,hh*.19);
   ctx.strokeStyle='#3d3931';ctx.strokeRect(x-ww/2,y-hh/2,ww,hh);
  };
  const jar=(x,y,r,color)=>{ctx.fillStyle='rgba(25,29,24,.24)';ctx.beginPath();ctx.ellipse(x+cam.z,y+r*.9,r*1.1,r*.45,0,0,TAU);ctx.fill();ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();ctx.fillStyle='rgba(238,220,174,.5)';ctx.fillRect(x-r*.35,y-r*.8,r*.7,Math.max(1,cam.z));};
  // Keep fixtures inset from the perimeter and leave clear circulation through each room.
  // Kitchen: compact appliances sit against the north wall; the dining table stays off the doorway.
  cabinet(left+s*.72,top+s*.48,s*.66,s*.28,'#665f50');
  ctx.fillStyle='#343b37';ctx.fillRect(left+s*.38,top+s*.30,s*.38,s*.34);
  ctx.strokeStyle='#c1b89e';ctx.lineWidth=Math.max(.7,cam.z);ctx.strokeRect(left+s*.38,top+s*.30,s*.38,s*.34);
  ctx.fillStyle='#202925';
  for(const [ox,oy] of [[.45,.38],[.68,.38],[.45,.55],[.68,.55]]){
   ctx.beginPath();ctx.arc(left+s*ox,top+s*oy,s*.045,0,TAU);ctx.fill();
   ctx.strokeStyle='#8b8d7d';ctx.stroke();
  }
  ctx.fillStyle='#b8c1b7';ctx.fillRect(left+s*1.23,top+s*.31,s*.42,s*.24);
  ctx.fillStyle='#60716b';ctx.beginPath();ctx.ellipse(left+s*1.44,top+s*.43,s*.095,s*.06,0,0,TAU);ctx.fill();
  table(left+s*1.20,top+s*1.00,s*.55,s*.34);
  // Pantry: a narrow shelf and a single provision crate, both pulled away from the walls.
  cabinet(left+s*3.24,top+s*.60,s*.28,s*.82,'#594b39');
  for(let j=0;j<3;j++){
   const yy=top+s*(.28+j*.28);
   ctx.strokeStyle='#b99a6c';ctx.lineWidth=Math.max(1,1.2*cam.z);
   ctx.beginPath();ctx.moveTo(left+s*3.08,yy);ctx.lineTo(left+s*3.40,yy);ctx.stroke();
   jar(left+s*(3.15+(j%2)*.13),yy-s*.075,s*.052,['#a9a16e','#9d7755','#b7a36d'][j]);
  }
  ctx.fillStyle='#9b7950';ctx.fillRect(left+s*2.85,top+s*1.00,s*.38,s*.28);
  ctx.strokeStyle='#d0ad78';ctx.strokeRect(left+s*2.85,top+s*1.00,s*.38,s*.28);
  // Living room: a restrained rug, sofa and low table leave an open route from the doorway.
  ctx.fillStyle='#8c7961';ctx.fillRect(left+s*.30,top+s*2.32,s*1.38,s*.92);
  ctx.strokeStyle='rgba(220,198,158,.55)';ctx.lineWidth=Math.max(.7,cam.z);
  ctx.strokeRect(left+s*.35,top+s*2.37,s*1.28,s*.82);
  cabinet(left+s*1.02,top+s*2.60,s*.82,s*.30,'#6b5949');
  ctx.fillStyle='#b5a184';
  ctx.fillRect(left+s*.63,top+s*2.48,s*.22,s*.14);
  ctx.fillRect(left+s*1.20,top+s*2.48,s*.22,s*.14);
  table(left+s*1.10,top+s*3.40,s*.38,s*.24);
  // Bedroom: bed is inset from both walls; the bedside chest is beside, not beneath, it.
  bed(left+s*2.88,top+s*2.72,s*.68,s*.92);
  cabinet(left+s*3.52,top+s*2.34,s*.30,s*.34,'#71583f');
  // Window sill and entry tray are kept shallow so neither consumes a walking tile.
  ctx.fillStyle='#668078';ctx.fillRect(left+s*.64,top+s*.035,s*.58,s*.075);
  ctx.strokeStyle='#d4c39e';ctx.lineWidth=Math.max(1,1.2*cam.z);
  ctx.strokeRect(left+s*.64,top+s*.035,s*.58,s*.075);
  ctx.beginPath();ctx.moveTo(left+s*.93,top+s*.035);ctx.lineTo(left+s*.93,top+s*.11);ctx.stroke();
  ctx.fillStyle='#8d7758';ctx.fillRect(left+s*1.76,top+s*3.54,s*.28,s*.12);
  // Dismantled fixtures leave visible floor space rather than reappearing on redraw.
  const removed=b.removedFixtures||[],patches={
   'Enamel range':[.38,.30,.38,.34],'Sink counter':[1.23,.31,.42,.24],
   'Dining table':[.925,.83,.55,.34],'Pantry shelving':[3.10,.19,.28,.82],
   'Provision crate':[2.85,1,.38,.28],'Sofa':[.61,2.45,.82,.30],
   'Coffee table':[.91,3.28,.38,.24],'Bed':[2.54,2.26,.68,.92],
   'Bedside chest':[3.37,2.17,.30,.34]
  };
  for(const name of removed){const r=patches[name];if(!r)continue;
   ctx.fillStyle='#958b77';ctx.fillRect(left+s*r[0],top+s*r[1],s*r[2],s*r[3]);
   ctx.strokeStyle='rgba(55,49,40,.16)';ctx.strokeRect(left+s*r[0],top+s*r[1],s*r[2],s*r[3]);
  }
 }else{
  // Industrial and motel fixtures retain their own existing material-specific rendering.
  const items=b.contents||[];
  for(let i=0;i<Math.min(items.length,w*h-1);i++){
   if((b.removedContents||[]).includes(i))continue;
   const fx=x0+(i%w),fy=y0+Math.floor(i/w),p=iso(fx,fy),kind=items[i].toLowerCase();
   const bed=kind.includes('bed'),shelf=kind.includes('shelf'),kitchen=kind.includes('kitchen')||kind.includes('range'),bench=kind.includes('bench'),crate=kind.includes('crate'),bath=kind.includes('bathroom')||kind.includes('fixture'),cabinet=kind.includes('cabinet')||kind.includes('tool');
   const fw=s*(bed?.72:shelf?.76:.62),fh=s*(bed?.78:.55),left=p.x-fw/2,top=p.y-fh/2;
   ctx.fillStyle='rgba(24,27,22,.3)';ctx.beginPath();ctx.ellipse(p.x+2*cam.z,p.y+fh*.34,fw*.55,fh*.22,0,0,TAU);ctx.fill();
   ctx.fillStyle=bed?'#775b49':shelf?'#584d3e':kitchen?'#555b53':bench?'#80694e':crate?'#8a704c':bath?'#777f78':cabinet?'#6b604c':'#74634e';
   ctx.fillRect(left,top,fw,fh);
   ctx.strokeStyle=bed?'#b99b7a':'#c0a77e';ctx.lineWidth=Math.max(.7,.9*cam.z);ctx.strokeRect(left,top,fw,fh);
   if(bed){
    ctx.fillStyle='#d1c3a5';ctx.fillRect(left+fw*.12,top+fh*.1,fw*.76,fh*.28);
    ctx.fillStyle='#a98c70';ctx.fillRect(left+fw*.1,top+fh*.45,fw*.8,fh*.08);
   }else if(shelf){
    for(let q=1;q<=2;q++){ctx.strokeStyle='#b39a71';ctx.beginPath();ctx.moveTo(left+2*cam.z,top+fh*q/3);ctx.lineTo(left+fw-2*cam.z,top+fh*q/3);ctx.stroke()}
    ctx.fillStyle='#c0a174';ctx.fillRect(left+fw*.12,top+fh*.12,fw*.16,fh*.12);ctx.fillRect(left+fw*.56,top+fh*.48,fw*.2,fh*.12);
   }else if(kitchen){
    ctx.fillStyle='#272e2a';ctx.beginPath();ctx.arc(left+fw*.3,top+fh*.45,fw*.12,0,TAU);ctx.arc(left+fw*.7,top+fh*.45,fw*.12,0,TAU);ctx.fill();
   }else if(bench||crate||cabinet){
    ctx.strokeStyle='rgba(226,199,151,.45)';ctx.beginPath();ctx.moveTo(left+fw*.5,top);ctx.lineTo(left+fw*.5,top+fh);ctx.stroke();
   }else if(bath){
    ctx.fillStyle='#b7c1b5';ctx.beginPath();ctx.ellipse(p.x,p.y,fw*.25,fh*.28,0,0,TAU);ctx.fill();ctx.strokeStyle='#667a78';ctx.stroke();
   }
  }
 }
 // Localized structural wear, not a blanket damage filter.
 if(b.condition<70){
  const p=iso(x0+w-1,y0+Math.floor(h/2));ctx.strokeStyle='#9b6b55';ctx.lineWidth=1.7*cam.z;ctx.beginPath();ctx.moveTo(p.x-s*.4,p.y-s*.26);ctx.lineTo(p.x-s*.12,p.y+s*.18);ctx.lineTo(p.x+s*.22,p.y-s*.08);ctx.stroke();
  ctx.fillStyle='rgba(88,70,54,.5)';ctx.fillRect(p.x-s*.24,p.y+s*.22,s*.35,s*.09);
 }
 if(!selectedHere){
  const roof=b.type==='Warehouse'?'#62675c':b.type==='Farmhouse'?'#78634d':'#6e5e50';
  const p=iso(x0,y0),rx=p.x-s/2,ry=p.y-s/2;
  ctx.fillStyle='rgba(17,22,18,.32)';ctx.fillRect(rx+2,ry+3,w*s,h*s);
  const rg=ctx.createLinearGradient(rx,ry,rx+w*s,ry+h*s);rg.addColorStop(0,'#93836a');rg.addColorStop(.18,roof);rg.addColorStop(1,'#454d44');
  ctx.fillStyle=rg;ctx.fillRect(rx,ry,w*s,h*s);
  // Roof panels, seams and age marks identify the material and scale.
  ctx.strokeStyle='rgba(28,34,29,.4)';ctx.lineWidth=Math.max(.7,cam.z);
  for(let yy=1;yy<h;yy++){ctx.beginPath();ctx.moveTo(rx,ry+yy*s);ctx.lineTo(rx+w*s,ry+yy*s);ctx.stroke()}
  for(let xx=1;xx<w;xx++){ctx.beginPath();ctx.moveTo(rx+xx*s,ry);ctx.lineTo(rx+xx*s,ry+h*s);ctx.stroke()}
  ctx.strokeStyle='rgba(222,204,164,.22)';ctx.strokeRect(rx+2*cam.z,ry+2*cam.z,w*s-4*cam.z,h*s-4*cam.z);
  if(b.condition<65){
   const hx=rx+w*s*.58,hy=ry+h*s*.34;ctx.fillStyle='#4b5148';ctx.fillRect(hx,hy,s*.82,s*.58);
   ctx.strokeStyle='#a28b68';ctx.lineWidth=1.1*cam.z;ctx.beginPath();ctx.moveTo(hx,hy);ctx.lineTo(hx+s*.82,hy+s*.58);ctx.moveTo(hx+s*.2,hy+s*.58);ctx.lineTo(hx+s*.72,hy);ctx.stroke();
  }
  // Small chimney/vent on farm and motel roofs.
  if(b.type!=='Warehouse'){ctx.fillStyle='#4a4d43';ctx.fillRect(rx+w*s*.72,ry+h*s*.12,s*.36,s*.32);ctx.fillStyle='#a18e70';ctx.fillRect(rx+w*s*.69,ry+h*s*.1,s*.42,s*.09)}
 }else{
  const p=iso(x0,y0);ctx.strokeStyle=world.headquarters===b.id?'#e3c28a':'#e7d1a5';ctx.lineWidth=2.2*cam.z;ctx.strokeRect(p.x-s/2,p.y-s/2,w*s,h*s);
 }
 const label=iso(x0+w/2-.5,y0-.55);ctx.fillStyle='#f0e7d2';ctx.font=`600 ${Math.max(8,10*cam.z)}px Manrope`;ctx.textAlign='center';ctx.shadowColor='rgba(18,23,18,.8)';ctx.shadowBlur=3;ctx.fillText(b.name,label.x,label.y);ctx.shadowBlur=0;
}
function drawPerson(person){
 const p=iso(person.x,person.y),s=cam.z,colors=['#bd805e','#819879','#b7a889','#718b9c','#b77d70','#c4ad7d','#879b92','#a28bb0'],coat=colors[person.id%colors.length];
 // Compact overhead character silhouette: feet, cast shadow, torso, arms, head and hair.
 ctx.fillStyle='rgba(12,18,14,.38)';ctx.beginPath();ctx.ellipse(p.x+1.4*s,p.y+6*s,6.4*s,3*s,0,0,TAU);ctx.fill();
 const stride=person.walking?Math.sin(person.walkPhase||0)*1.25*s:0;ctx.fillStyle='#393b32';ctx.beginPath();ctx.ellipse(p.x-2*s-stride,p.y+5*s,1.45*s,2.4*s,-.15,0,TAU);ctx.ellipse(p.x+2*s+stride,p.y+5*s,1.45*s,2.4*s,.15,0,TAU);ctx.fill();
 ctx.fillStyle=coat;ctx.beginPath();ctx.moveTo(p.x-3.5*s,p.y-3*s);ctx.quadraticCurveTo(p.x-4.5*s,p.y-1*s,p.x-3.4*s,p.y+3.6*s);ctx.quadraticCurveTo(p.x,p.y+5*s,p.x+3.4*s,p.y+3.6*s);ctx.lineTo(p.x+3.5*s,p.y-3*s);ctx.quadraticCurveTo(p.x,p.y-5*s,p.x-3.5*s,p.y-3*s);ctx.fill();
 ctx.strokeStyle='rgba(31,38,31,.48)';ctx.lineWidth=.8*s;ctx.beginPath();ctx.moveTo(p.x-3*s,p.y-1*s);ctx.lineTo(p.x-4.6*s,p.y+1.7*s);ctx.moveTo(p.x+3*s,p.y-1*s);ctx.lineTo(p.x+4.6*s,p.y+1.7*s);ctx.stroke();
 ctx.fillStyle='#d7b58c';ctx.beginPath();ctx.arc(p.x,p.y-6*s,3.7*s,0,TAU);ctx.fill();
 ctx.fillStyle=person.id%3===0?'#554538':person.id%3===1?'#75614b':'#4a4b43';ctx.beginPath();ctx.arc(p.x,p.y-7.2*s,3.7*s,Math.PI,TAU);ctx.lineTo(p.x+3.3*s,p.y-5.2*s);ctx.quadraticCurveTo(p.x,p.y-3.7*s,p.x-3.3*s,p.y-5.2*s);ctx.closePath();ctx.fill();
 ctx.fillStyle='rgba(255,232,195,.25)';ctx.beginPath();ctx.ellipse(p.x-1.1*s,p.y-7.5*s,1.3*s,.8*s,-.3,0,TAU);ctx.fill();
 if(person.arrived){ctx.fillStyle='#f0dfb8';ctx.font=`600 ${Math.max(7,8*cam.z)}px Manrope`;ctx.textAlign='center';ctx.shadowColor='rgba(15,20,15,.8)';ctx.shadowBlur=3;ctx.fillText(person.name.split(' ')[0],p.x,p.y-12*s);ctx.shadowBlur=0}
}
function draw(){
 if(!world||!view.w)return;
 ctx.clearRect(0,0,view.w,view.h);const grad=ctx.createLinearGradient(0,0,0,view.h);grad.addColorStop(0,'#354439');grad.addColorStop(1,'#26362d');ctx.fillStyle=grad;ctx.fillRect(0,0,view.w,view.h);
 for(const row of world.tiles)for(const t of row)drawTile(t);drawWater();drawCompletedRooms();
 const objects=[...world.trees.map(o=>({y:o.y+.4,kind:'tree',o})),...world.rocks.map(o=>({y:o.y+.3,kind:'rock',o})),...world.buildings.map(o=>({y:o.y+o.h,kind:'building',o}))].sort((a,b)=>a.y-b.y);
 for(const item of objects){if(item.kind==='tree')drawTree(item.o);else if(item.kind==='rock')drawRock(item.o);else drawBuilding(item.o)}
 // Draw people after building floors so residents remain visible inside roof-hidden structures.
 for(const person of [...world.people].sort((a,b)=>a.y-b.y))drawPerson(person);
 drawPlacedAssets();drawFixtureSelection();drawBlueprints();
 if(planMode&&planDrag){const x=Math.min(planDrag.start.x,planDrag.end.x),y=Math.min(planDrag.start.y,planDrag.end.y),fake={x,y,w:Math.abs(planDrag.end.x-planDrag.start.x)+1,h:Math.abs(planDrag.end.y-planDrag.start.y)+1},c=footprintCorners(fake);poly(c,'rgba(126,188,210,.22)','#c4e5ee',1.8)}
 ctx.fillStyle='rgba(235,224,193,.65)';ctx.font='10px DM Mono';ctx.textAlign='right';ctx.fillText('N ↑',view.w-22,view.h*.46+20);
}
function updateMeta(){$('biome-label').textContent=world.biome.name;$('seed-label').textContent='SEED '+world.seed;$('phase-label').textContent=world.headquarters?'COLONY · DAY 01':'THE RUINS · DAY 01';$('save-state').textContent='READY'}
function renderSurvivors(){$('survivor-strip').innerHTML=world.people.map(p=>`<span class="survivor-token" title="${p.name} · ${p.role}">${p.name.split(' ')[0].slice(0,1)}<small style="font-size:7px;position:absolute;bottom:2px;right:3px;opacity:.7">${p.id+1}</small></span>`).join('')}
function inspect(b){selected=b;viewMode='world';syncModeUI(); $('empty-state').hidden=true;$('building-state').hidden=false;$('claimed-state').hidden=true;$('inspect-kicker').textContent='BUILDING ASSESSMENT';$('building-type').textContent='ABANDONED '+b.type.toUpperCase();$('building-name').textContent=b.name;$('building-desc').textContent=b.desc;$('condition-chip').textContent=b.condition>78?'WORN BUT SOUND':b.condition>58?'DAMAGED':'SEVERELY DAMAGED';$('condition-chip').style.borderColor=b.condition<55?'#bd7768':'#a47c59';$('stats-grid').innerHTML=`<div class="stat"><strong>${b.condition}%</strong><span>STRUCTURE</span></div><div class="stat"><strong>${b.rooms.length}</strong><span>ROOMS / AREAS</span></div><div class="stat"><strong>${b.repair}d</strong><span>REPAIR EST.</span></div>`;$('contents-list').innerHTML=b.contents.map(x=>`<span class="tag">${x}</span>`).join('');$('hazard-list').innerHTML=b.risks.map(x=>`<div class="concern">${x}</div>`).join('');$('potential-text').textContent=b.potential;$('claim-btn').hidden=!!world.headquarters;$('claim-btn').textContent='MAKE THIS OUR HEADQUARTERS ↗';draw()}
function showIntro(){selected=null;viewMode='world';planMode=false;syncModeUI();$('empty-state').hidden=false;$('building-state').hidden=true;$('claimed-state').hidden=true;$('inspect-kicker').textContent='SETTLEMENT SCOUTING';renderSurvivors();draw()}
function arrivalSpots(b){if(b.type==='Farmhouse')return[[.55,1.42],[1.52,1.48],[2.48,1.38],[3.58,1.43],[.55,3.48],[1.62,3.48],[2.38,3.52],[3.58,3.48]].map(([x,y])=>({x:b.x+x,y:b.y+y}));const cols=4,rows=2;return Array.from({length:8},(_,i)=>({x:b.x+.62+(i%cols)*((b.w-1.24)/(cols-1)),y:b.y+.68+Math.floor(i/cols)*(Math.max(.55,b.h-1.36))}))}
function chooseHQ(){if(!selected||world.headquarters)return;viewMode='world';planMode=false;syncModeUI();world.headquarters=selected.id;selected.claimed=true;const spots=arrivalSpots(selected);world.people.forEach((p,i)=>{p.sx=p.x;p.sy=p.y;p.tx=spots[i].x;p.ty=spots[i].y;p.arriving=true;p.arrived=false;p.progress=0});$('empty-state').hidden=true;$('building-state').hidden=true;$('claimed-state').hidden=false;$('inspect-kicker').textContent='THE FIRST NIGHT';$('claimed-name').textContent=selected.name;$('arrival-copy').textContent='The group has chosen this place. One by one, they are making their way toward the building.';drawArrival();showToast('Headquarters selected. The group is on its way.');saveWorld();draw()}
function drawArrival(){$('arrival-list').innerHTML=world.people.map(p=>`<div class="arrival-person"><i></i><span>${p.name}</span><small style="margin-left:auto;color:#a9b88a">${p.arrived?'ARRIVED':'TRAVELLING'}</small></div>`).join('')}
const ROAM_STEP=.25;
function survivorWalkable(b,x,y){
 const lx=x-b.x,ly=y-b.y;
 if(lx<.28||ly<.28||lx>b.w-.28||ly>b.h-.28)return false;
 if(b.type==='Farmhouse'){
  // Solid partition segments; the deliberate door openings remain traversable.
  if(Math.abs(lx-2)<.115&&(ly<.91||ly>2.22&&ly<3.72))return false;
  if(Math.abs(ly-2)<.115&&(lx<1.07||lx>2.82))return false;
  const blocked=[
   [.38,.30,.76,.64],[1.23,.31,1.65,.55],[.925,.83,1.475,1.17],
   [3.10,.19,3.38,1.01],[2.85,1.00,3.23,1.28],
   [.61,2.45,1.43,2.75],[.91,3.28,1.29,3.52],
   [2.54,2.26,3.22,3.18],[3.37,2.17,3.67,2.51]
  ];
  if(blocked.some(([x1,y1,x2,y2])=>lx>x1&&lx<x2&&ly>y1&&ly<y2))return false;
 }else{
  // Keep a modest clearance around the center of generated furniture footprints.
  const items=b.contents||[];
  for(let i=0;i<Math.min(items.length,b.w*b.h-1);i++){
   if((b.removedContents||[]).includes(i))continue;
   const fx=i%b.w,fy=Math.floor(i/b.w);
   if(Math.abs(lx-fx)<.34&&Math.abs(ly-fy)<.34)return false;
  }
 }
 return true;
}
function roamNodeKey(ix,iy){return ix+','+iy}
function nearestRoamNode(b,x,y){
 const maxX=Math.floor((b.w-.56)/ROAM_STEP),maxY=Math.floor((b.h-.56)/ROAM_STEP);
 let best=null,dist=Infinity;
 for(let iy=0;iy<=maxY;iy++)for(let ix=0;ix<=maxX;ix++){
  const px=b.x+.28+ix*ROAM_STEP,py=b.y+.28+iy*ROAM_STEP;
  if(!survivorWalkable(b,px,py))continue;
  const d=(px-x)*(px-x)+(py-y)*(py-y);
  if(d<dist){dist=d;best={ix,iy,x:px,y:py}}
 }
 return best;
}
function findSurvivorPath(b,from,to){
 const start=nearestRoamNode(b,from.x,from.y),goal=nearestRoamNode(b,to.x,to.y);
 if(!start||!goal)return[];
 const key=roamNodeKey(start.ix,start.iy),goalKey=roamNodeKey(goal.ix,goal.iy);
 const queue=[start],came=new Map([[key,null]]),nodes=new Map([[key,start]]);
 for(let head=0;head<queue.length;head++){
  const cur=queue[head],ck=roamNodeKey(cur.ix,cur.iy);
  if(ck===goalKey)break;
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const ix=cur.ix+dx,iy=cur.iy+dy,nk=roamNodeKey(ix,iy);
   if(came.has(nk))continue;
   const x=b.x+.28+ix*ROAM_STEP,y=b.y+.28+iy*ROAM_STEP;
   if(ix<0||iy<0||x>b.x+b.w-.28||y>b.y+b.h-.28||!survivorWalkable(b,x,y))continue;
   const node={ix,iy,x,y};came.set(nk,ck);nodes.set(nk,node);queue.push(node);
  }
 }
 if(!came.has(goalKey))return[];
 const path=[];let k=goalKey;
 while(k&&k!==key){path.push(nodes.get(k));k=came.get(k)}
 path.reverse();return path;
}
function chooseRoamPath(p,b){
 const others=world.people.filter(q=>q!==p&&q.arrived);
 const candidates=[];
 const nx=Math.max(1,Math.floor((b.w-.56)/ROAM_STEP)),ny=Math.max(1,Math.floor((b.h-.56)/ROAM_STEP));
 for(let iy=0;iy<=ny;iy++)for(let ix=0;ix<=nx;ix++){
  const x=b.x+.28+ix*ROAM_STEP,y=b.y+.28+iy*ROAM_STEP;
  if(!survivorWalkable(b,x,y)||Math.hypot(x-p.x,y-p.y)<.8)continue;
  if(others.some(q=>Math.hypot(x-q.x,y-q.y)<.48))continue;
  candidates.push({x,y});
 }
 // Shuffle deterministically per survivor and time slice, then choose a reachable destination.
 for(let i=candidates.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[candidates[i],candidates[j]]=[candidates[j],candidates[i]]}
 for(const target of candidates.slice(0,Math.min(36,candidates.length))){
  const path=findSurvivorPath(b,p,target);
  if(path.length>2){p.roamPath=path;p.roamIndex=0;p.roamTarget=target;p.roamWait=1.2+Math.random()*3.2;return true}
 }
 p.roamWait=1+Math.random()*2;return false;
}
function worldPath(from,to){
 const sx=Math.max(0,Math.min(world.size-1,Math.round(from.x))),sy=Math.max(0,Math.min(world.size-1,Math.round(from.y)));
 const gx=Math.max(0,Math.min(world.size-1,Math.round(to.x))),gy=Math.max(0,Math.min(world.size-1,Math.round(to.y)));
 const key=(x,y)=>x+','+y,start=key(sx,sy),goal=key(gx,gy),queue=[[sx,sy]],came=new Map([[start,null]]);
 for(let i=0;i<queue.length;i++){const [x,y]=queue[i],k=key(x,y);if(k===goal)break;
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy,nk=key(nx,ny);if(nx<0||ny<0||nx>=world.size||ny>=world.size||came.has(nk))continue;came.set(nk,k);queue.push([nx,ny])}
 }
 if(!came.has(goal))return[];
 const path=[];let k=goal;while(k!==start&&k){const [x,y]=k.split(',').map(Number);path.push({x:x+.5,y:y+.5});k=came.get(k)}path.reverse();return path;
}
function finishConstruction(bp){
 if(!bp||bp.status==='complete')return;
 bp.status='complete';
 if(bp.type==='Room'){
  world.completedRooms=world.completedRooms||[];
  if(!world.completedRooms.some(r=>r.id===bp.id))world.completedRooms.push({id:bp.id,x:bp.x,y:bp.y,w:bp.w,h:bp.h,material:'stone'});
  // Clear natural blockers from the newly constructed footprint.
  world.trees=world.trees.filter(o=>o.x<bp.x||o.x>=bp.x+bp.w||o.y<bp.y||o.y>=bp.y+bp.h);
  world.rocks=world.rocks.filter(o=>o.x<bp.x||o.x>=bp.x+bp.w||o.y<bp.y||o.y>=bp.y+bp.h);
 }else if(bp.type==='Asset'){
  world.placedAssets=world.placedAssets||[];
  if(!world.placedAssets.some(a=>a.id===bp.id))world.placedAssets.push({id:bp.id,x:bp.x+.5,y:bp.y+.5,category:bp.category,kind:bp.kind});
 }
 // A completed blueprint is no longer a live construction job or map overlay.
 world.blueprints=world.blueprints.filter(v=>v.id!==bp.id);
 if(selectedPlan===bp.id)selectedPlan=null;
 showToast(bp.type==='Room'?'Room foundation completed.':bp.kind+' completed.');saveWorld();draw();
}
function moveBuildTask(p,dt){
 const task=p.buildTask;if(!task)return false;
 const bp=world.blueprints.find(v=>v.id===task.bpId);if(!bp){p.buildTask=null;return true}
 if(task.phase==='work'){
  p.walking=false;bp.work=(bp.work||0)+dt;
  if(bp.work>=(bp.workRequired||bp.w*bp.h*1.5)){finishConstruction(bp);p.buildTask=null}
  return true;
 }
 if(!task.path||task.index>=task.path.length){
  if(task.phase==='source'){
   const list=task.kind==='wood'?world.trees:world.rocks,idx=list.findIndex(o=>o===task.resource);
   if(idx>=0)list.splice(idx,1);
   task.phase='deliver';task.path=worldPath(p,{x:bp.x+bp.w/2,y:bp.y+bp.h/2});task.index=0;
  }else if(task.phase==='deliver'){
   if(task.kind==='wood')bp.wood=Math.min(bp.needWood,(bp.wood||0)+1);else bp.stone=Math.min(bp.needStone,(bp.stone||0)+1);
   if((bp.wood||0)>=bp.needWood&&(bp.stone||0)>=bp.needStone){task.phase='work';task.path=[];task.index=0;return true}
   p.buildTask=null;p.walking=false;return true;
  }
 }
 const next=task.path[task.index];if(!next){task.path=[];return true}
 const dx=next.x-p.x,dy=next.y-p.y,d=Math.hypot(dx,dy);
 if(d<.06){p.x=next.x;p.y=next.y;task.index++;return true}
 const step=Math.min(d,dt*.72);p.x+=dx/d*step;p.y+=dy/d*step;p.walking=true;p.walkPhase=(p.walkPhase||0)+dt*11;return true;
}
function assignBuildTask(p){
 if(p.buildTask)return;
 const pending=(world.blueprints||[]).filter(v=>v.status!=='complete');
 const bp=pending.find(v=>(v.wood||0)<v.needWood||(v.stone||0)<v.needStone)||pending.find(v=>(v.wood||0)>=v.needWood&&(v.stone||0)>=v.needStone&&(v.work||0)<(v.workRequired||v.w*v.h*1.5));
 if(!bp)return;
 if((bp.wood||0)>=bp.needWood&&(bp.stone||0)>=bp.needStone){p.buildTask={bpId:bp.id,phase:'work',path:worldPath(p,{x:bp.x+bp.w/2,y:bp.y+bp.h/2}),index:0};return}
 const kind=(bp.wood||0)<bp.needWood?'wood':'stone',list=kind==='wood'?world.trees:world.rocks;
 if(!list.length)return;
 let resource=list[0],best=Infinity;for(const o of list){const d=(o.x-p.x)**2+(o.y-p.y)**2;if(d<best){best=d;resource=o}}
 const path=worldPath(p,{x:resource.x,y:resource.y});if(!path.length&&Math.hypot(resource.x-p.x,resource.y-p.y)>.8)return;
 p.buildTask={bpId:bp.id,kind,resource,phase:'source',path,index:0};
}
function update(dt){
 if(!world.headquarters)return;
 let changed=false;
 for(const p of world.people){
  if(p.arriving&&!p.arrived){
   p.progress=Math.min(1,p.progress+dt*.18);const t=p.progress;
   p.x=p.sx+(p.tx-p.sx)*t;p.y=p.sy+(p.ty-p.sy)*t;
   if(t>=1){p.x=p.tx;p.y=p.ty;p.arrived=true;p.arriving=false;p.home=true;changed=true}
   continue;
  }
 }
 if(changed){drawArrival();if(world.people.every(p=>p.arrived)){$('arrival-copy').textContent='All eight survivors have moved inside. The building remains damaged, but it is now your living headquarters.';syncModeUI();saveWorld()}}
 if(!world.people.every(p=>p.arrived))return;
 
 const hq=world.buildings.find(b=>b.id===world.headquarters);if(!hq)return;
 for(const p of world.people){if(!p.arrived)continue;if(p.buildTask){moveBuildTask(p,dt);continue}const needsBuild=(world.blueprints||[]).some(bp=>bp.status!=='complete'&&((bp.wood||0)<bp.needWood||(bp.stone||0)<bp.needStone));if(needsBuild){assignBuildTask(p);if(p.buildTask){moveBuildTask(p,dt);continue}}
  if(!p.roamPath||p.roamIndex>=p.roamPath.length){
   p.walking=false;p.roamWait=(p.roamWait||0)-dt;
   if(p.roamWait<=0)chooseRoamPath(p,hq);
   continue;
  }
  const next=p.roamPath[p.roamIndex],dx=next.x-p.x,dy=next.y-p.y,dist=Math.hypot(dx,dy);
  if(dist<.035){p.x=next.x;p.y=next.y;p.roamIndex++;continue}
  const step=Math.min(dist,dt*.62);p.x+=dx/dist*step;p.y+=dy/dist*step;p.walking=true;p.walkPhase=(p.walkPhase||0)+dt*11;
 }
}
function loop(ts){const dt=Math.min(.05,(ts-lastFrame)/1000||0);lastFrame=ts;update(dt);draw();requestAnimationFrame(loop)}
function toWorld(sx,sy){return{x:(sx-view.w/2-cam.x)/(26*cam.z),y:(sy-view.h*.46-cam.y)/(26*cam.z)}}
function hitTest(x,y){for(const b of [...world.buildings].reverse()){if(x>=b.x-.5&&x<=b.x+b.w-.5&&y>=b.y-.5&&y<=b.y+b.h-.5)return b}return null}
function syncModeUI(){
 $('world-view-btn').classList.toggle('active',viewMode==='world'&&!planMode&&!buildMode);
 $('plan-btn').classList.toggle('active',planMode);$('build-btn').classList.toggle('active',buildMode);
 const unlocked=!!world.headquarters;$('plan-btn').disabled=!unlocked;$('build-btn').disabled=!unlocked;
 $('plan-btn').textContent=planMode?'CANCEL PLAN':'＋ PLAN BUILD';$('build-btn').textContent=buildMode?'CLOSE BUILD':'BUILD';
 $('build-drawer').hidden=!buildMode;
 $('map-hint').classList.toggle('plan-mode',planMode);$('map-hint').classList.toggle('build-mode',buildMode);
 $('map-hint').textContent=!world.headquarters?'SCOUT THE RUINS · SELECT A HEADQUARTERS TO BEGIN':planMode?'PLAN BUILD · DRAG ROOMS · TAP FIXTURES TO SELECT / DISMANTLE':buildMode?'BUILD MODE · TAP INTERIOR OBJECTS TO SELECT / DISMANTLE · TAP AN OPEN TILE TO PLACE':'COLONY MAP · ROOFS HIDDEN ON SELECTED STRUCTURE';
}
function enterInterior(){if(!selected)return;viewMode='world';planMode=false;cam.x=-(selected.x+selected.w/2)*26*cam.z;cam.y=-(selected.y+selected.h/2)*26*cam.z+view.h*.04;syncModeUI();draw()}
function enterWorld(){viewMode='world';planMode=false;syncModeUI();draw()}
function togglePlan(){if(!world.headquarters){showToast('Choose a headquarters before planning construction. Your current world will be kept.');return}planMode=!planMode;buildMode=false;buildAsset=null;syncModeUI();draw()}
function toggleBuild(){if(!world.headquarters){showToast('Choose a headquarters before starting construction. Your current world will be kept.');return}buildMode=!buildMode;planMode=false;planDrag=null;buildAsset=null;if(buildMode)renderBuildCatalog();syncModeUI();draw()}
const BUILD_CATALOG={Floors:['Wood floor','Concrete floor'],Walls:['Wall segment'],Doors:['Door'],Furniture:['Bed','Table','Chair','Storage crate','Workbench','Stove','Lamp','Plant'],Utilities:['Water barrel','Generator']};
function renderBuildCatalog(){const tabs=$('build-categories');tabs.innerHTML=Object.keys(BUILD_CATALOG).map(k=>'<button class="build-tab '+(k===buildCategory?'active':'')+'" data-category="'+k+'">'+k+'</button>').join('');$('build-assets').innerHTML=BUILD_CATALOG[buildCategory].map((name,i)=>'<button class="asset-card '+(buildAsset?.kind===name?'selected':'')+'" data-asset="'+name+'"><span class="asset-swatch asset-'+buildCategory.toLowerCase()+'">'+(name==='Bed'?'▰':name==='Plant'?'♣':name==='Lamp'?'◉':name==='Door'?'▯':name==='Wall segment'?'━':name==='Stove'?'▦':name==='Chair'?'▣':name==='Table'?'▤':name==='Workbench'?'⚒':name==='Generator'?'ϟ':name==='Water barrel'?'◍':'▧')+'</span><span>'+name+'</span></button>').join('');}
function chooseBuildCategory(category){buildCategory=category;buildAsset=null;renderBuildCatalog()}
function chooseBuildAsset(kind){buildAsset={category:buildCategory,kind};renderBuildCatalog();showToast(kind+' selected. Tap a map tile to place its construction blueprint.')}
function placeBuildAsset(wx,wy){
 if(!buildAsset)return false;
 const x=Math.floor(wx),y=Math.floor(wy);
 if(x<0||y<0||x>=world.size||y>=world.size){showToast('Choose a tile inside the map.');return true}
 if(world.blueprints.some(bp=>bp.type==='Asset'&&bp.x===x&&bp.y===y&&bp.status!=='complete')){showToast('A construction blueprint already occupies that tile.');return true}
 if(world.placedAssets?.some(a=>Math.floor(a.x)===x&&Math.floor(a.y)===y)){showToast('That tile is already occupied.');return true}
 const inside=world.buildings.some(b=>x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.h);
 const structural=['Floors','Walls','Doors'].includes(buildAsset.category);
 if(inside&&!structural){showToast('Furniture and utilities must be placed inside a building.');return true}
 if(!inside&&buildAsset.category==='Furniture'){showToast('Furniture must be placed inside a building.');return true}
 const needWood=buildAsset.category==='Floors'?1:buildAsset.category==='Walls'?3:buildAsset.category==='Doors'?2:2;
 const needStone=buildAsset.category==='Floors'&&buildAsset.kind==='Concrete floor'?2:buildAsset.category==='Utilities'?1:0;
 const bp={id:'asset-plan-'+Date.now(),type:'Asset',category:buildAsset.category,kind:buildAsset.kind,x,y,w:1,h:1,status:'planned',created:Date.now(),needWood,needStone,wood:0,stone:0,work:0,workRequired:buildAsset.category==='Walls'?5:buildAsset.category==='Doors'?4:3};
 world.blueprints.push(bp);selectedPlan=bp.id;saveWorld();draw();showToast(buildAsset.kind+' blueprint placed. Survivors will gather materials and build it.');return true;
}
function placeBlueprintAt(a,b){
 const x=Math.min(a.x,b.x),y=Math.min(a.y,b.y),w=Math.abs(b.x-a.x)+1,h=Math.abs(b.y-a.y)+1;
 if(w<2||h<2){showToast('Drag across at least 2×2 tiles to plan a room.');return}
 const overlaps=world.buildings.some(v=>x<v.x+v.w&&x+w>v.x&&y<v.y+v.h&&y+h>v.y)||world.blueprints.some(v=>x<v.x+v.w&&x+w>v.x&&y<v.y+v.h&&y+h>v.y);
 if(overlaps){showToast('That room overlaps an existing structure or plan.');return}
 if(x<0||y<0||x+w>world.size||y+h>world.size){showToast('Room must fit inside the map.');return}
 const area=w*h,needWood=Math.max(4,Math.ceil(area*1.5)),needStone=Math.max(3,Math.ceil(area*.8));
 const bp={id:'room-'+Date.now(),x,y,w,h,type:'Room',status:'planned',created:Date.now(),needWood,needStone,wood:0,stone:0,work:0,workRequired:w*h*1.5};
 world.blueprints.push(bp);selectedPlan=bp.id;saveWorld();showToast(`Room planned: ${needWood} timber and ${needStone} stone required.`);draw()
}
function fixtureAt(wx,wy){
 for(const b of [...world.buildings].reverse()){
  if(wx<b.x||wx>=b.x+b.w||wy<b.y||wy>=b.y+b.h)continue;
  if(b.type==='Farmhouse'){
   const items=[['Enamel range',.38,.30,.38,.34],['Sink counter',1.23,.31,.42,.24],['Dining table',.925,.83,.55,.34],['Pantry shelving',3.10,.19,.28,.82],['Provision crate',2.85,1,.38,.28],['Sofa',.61,2.45,.82,.30],['Coffee table',.91,3.28,.38,.24],['Bed',2.54,2.26,.68,.92],['Bedside chest',3.37,2.17,.30,.34]];
   for(const [name,x,y,w,h] of items){
    if((b.removedFixtures||[]).includes(name))continue;
    const hitW=Math.max(.16,w*.36),hitH=Math.max(.16,h*.36),cx=b.x+x,cy=b.y+y;
    if(Math.abs(wx-cx)<=hitW&&Math.abs(wy-cy)<=hitH)
     return{key:b.id+':'+name,name,building:b,type:'farmhouse',bounds:{x:cx-hitW,y:cy-hitH,w:hitW*2,h:hitH*2}};
   }
  }else{
   const items=b.contents||[];
   for(let i=0;i<Math.min(items.length,b.w*b.h-1);i++){
    if((b.removedContents||[]).includes(i))continue;
    const fx=b.x+(i%b.w),fy=b.y+Math.floor(i/b.w);
    if(Math.abs(wx-fx)<.39&&Math.abs(wy-fy)<.39)
     return{key:b.id+':contents:'+i,name:items[i],building:b,type:'contents',index:i,bounds:{x:fx-.32,y:fy-.32,w:.64,h:.64}};
   }
  }
 }
 const assets=[...(world.placedAssets||[]),...world.buildings.flatMap(b=>b.placedAssets||[])];
 for(const a of assets){
  if(a.category==='Floors')continue;
  if(Math.abs(wx-a.x)<.43&&Math.abs(wy-a.y)<.43)
   return{key:'asset:'+a.id,name:a.kind,asset:a,type:'asset',bounds:{x:a.x-.38,y:a.y-.38,w:.76,h:.76}};
 }
 return null;
}
function drawFixtureSelection(){
 if(!selectedFixtureInfo)return;
 const r=selectedFixtureInfo.bounds,z=26*cam.z,p=iso(r.x,r.y);
 ctx.save();ctx.strokeStyle='#f0d59a';ctx.lineWidth=Math.max(1.5,2*cam.z);ctx.setLineDash([4*cam.z,2.5*cam.z]);
 ctx.strokeRect(p.x-z*.5,p.y-z*.5,r.w*z,r.h*z);ctx.restore();
}
function selectInteriorFixture(wx,wy){
 const hit=fixtureAt(wx,wy);
 if(!hit){selectedFixture=null;selectedFixtureInfo=null;return false}
 if(selectedFixture===hit.key){
  if(hit.type==='farmhouse')hit.building.removedFixtures=[...(hit.building.removedFixtures||[]),hit.name];
  else if(hit.type==='contents')hit.building.removedContents=[...(hit.building.removedContents||[]),hit.index];
  else if(hit.type==='asset'){
   world.placedAssets=world.placedAssets.filter(a=>a.id!==hit.asset.id);
   world.buildings.forEach(b=>b.placedAssets=(b.placedAssets||[]).filter(a=>a.id!==hit.asset.id));
  }
  selectedFixture=null;selectedFixtureInfo=null;saveWorld();showToast(hit.name+' dismantled.');draw();return true;
 }
 selectedFixture=hit.key;selectedFixtureInfo=hit;showToast(hit.name+' selected · tap again to dismantle.');draw();return true;
}
function planObjectAt(wx,wy){
 for(const bp of world.blueprints||[])if(wx>=bp.x&&wx<bp.x+bp.w&&wy>=bp.y&&wy<bp.y+bp.h){selectedPlan=bp.id;selectedFixture=null;selectedFixtureInfo=null;showToast((bp.type==='Room'?'Room plan':'Construction plan')+' · '+(bp.wood||0)+'/'+bp.needWood+' timber · '+(bp.stone||0)+'/'+bp.needStone+' stone.');return true}
 return selectInteriorFixture(wx,wy);
}
function pointerDown(e){canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size===1){const w=toWorld(e.clientX,e.clientY);gesture={x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,moved:0,mode:planMode?'plan-draw':'pan'};if(planMode)planDrag={start:{x:Math.floor(w.x),y:Math.floor(w.y)},end:{x:Math.floor(w.x),y:Math.floor(w.y)}}}else if(pointers.size===2){planDrag=null;const a=[...pointers.values()];gesture={mode:'pinch',dist:Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y),zoom:cam.z,mid:{x:(a[0].x+a[1].x)/2,y:(a[0].y+a[1].y)/2}}}}
function pointerMove(e){if(!pointers.has(e.pointerId)||!gesture)return;const prev=pointers.get(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size===1&&gesture.mode==='pan'){const dx=e.clientX-prev.x,dy=e.clientY-prev.y;gesture.moved+=Math.abs(dx)+Math.abs(dy);cam.x+=dx;cam.y+=dy}else if(pointers.size===1&&gesture.mode==='plan-draw'){gesture.moved+=Math.abs(e.clientX-prev.x)+Math.abs(e.clientY-prev.y);const w=toWorld(e.clientX,e.clientY);planDrag.end={x:Math.floor(w.x),y:Math.floor(w.y)}}else if(pointers.size===2){const a=[...pointers.values()],d=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);if(gesture.mode!=='pinch'){gesture.mode='pinch';gesture.dist=d;gesture.zoom=cam.z}cam.z=clamp(gesture.zoom*d/Math.max(gesture.dist,1),.42,1.65)}}
function pointerUp(e){if(!pointers.has(e.pointerId))return;const wasTap=gesture&&(gesture.mode==='pan'||gesture.mode==='build-place')&&gesture.moved<12&&pointers.size===1;const wasPlan=gesture?.mode==='plan-draw'&&pointers.size===1;const drag=planDrag;pointers.delete(e.pointerId);if(wasPlan&&drag){const w=toWorld(e.clientX,e.clientY);drag.end={x:Math.floor(w.x),y:Math.floor(w.y)};if(Math.abs(drag.end.x-drag.start.x)+Math.abs(drag.end.y-drag.start.y)>0)placeBlueprintAt(drag.start,drag.end);else planObjectAt(w.x,w.y);planDrag=null}else if(wasTap&&viewMode==='world'){const w=toWorld(e.clientX,e.clientY);if(planMode)planObjectAt(w.x,w.y);else if(buildMode){if(!selectInteriorFixture(w.x,w.y)&&buildAsset)placeBuildAsset(w.x,w.y)}else{const b=hitTest(w.x,w.y);if(b)inspect(b);else if(!world.headquarters)showIntro()}}if(!pointers.size)gesture=null;else if(pointers.size===1){const p=[...pointers.values()][0];gesture={mode:'pan',x:p.x,y:p.y,lastX:p.x,lastY:p.y,moved:20}}}
function zoom(f){cam.z=clamp(cam.z*f,.42,1.65);draw()}
function center(){cam.z=clamp(Math.min((view.w-36)/(world.size*26),(view.h-150)/(world.size*26)),.42,.9);cam.x=-(world.size*13)*cam.z;cam.y=-(world.size*13)*cam.z+30;draw()}
function showToast(s){const t=$('toast');t.textContent=s;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),2100)}
function openDB(){return new Promise((resolve,reject)=>{const req=indexedDB.open('aftermath-worlds',1);req.onupgradeneeded=()=>req.result.createObjectStore('saves');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
async function saveWorld(){try{const db=await openDB();await new Promise((resolve,reject)=>{const tx=db.transaction('saves','readwrite');tx.objectStore('saves').put(world,'current');tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)});db.close();$('save-state').textContent='SAVED';showToast('World saved on this device.')}catch(e){try{localStorage.setItem('aftermath-save',JSON.stringify(world));$('save-state').textContent='SAVED';showToast('World saved locally.')}catch{showToast('Could not save this world.')}}}
async function loadWorld(){try{const db=await openDB();const data=await new Promise((resolve,reject)=>{const tx=db.transaction('saves','readonly'),req=tx.objectStore('saves').get('current');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)});db.close();if(data)return data}catch{}try{return JSON.parse(localStorage.getItem('aftermath-save'))}catch{return null}}
async function boot(){let saved=await loadWorld();world=saved||generate();world.blueprints=world.blueprints||[];world.placedAssets=world.placedAssets||[];world.completedRooms=world.completedRooms||[];for(const bp of world.blueprints.filter(v=>v.status==='complete')){if(bp.type==='Room'&&!world.completedRooms.some(r=>r.id===bp.id))world.completedRooms.push({id:bp.id,x:bp.x,y:bp.y,w:bp.w,h:bp.h,material:'stone'});else if(bp.type==='Asset'&&!world.placedAssets.some(a=>a.id===bp.id))world.placedAssets.push({id:bp.id,x:bp.x+.5,y:bp.y+.5,category:bp.category,kind:bp.kind})}world.blueprints=world.blueprints.filter(v=>v.status!=='complete');world.buildings.forEach(b=>{b.placedAssets=b.placedAssets||[];b.removedContents=b.removedContents||[]});world.buildings.forEach(b=>{b.x=Math.round(b.x);b.y=Math.round(b.y);if(b.type==='Motel'&&b.h<4)b.h=4});if(world.headquarters){selected=world.buildings.find(b=>b.id===world.headquarters);if(selected&&world.people.every(p=>!p.home)){const spots=arrivalSpots(selected);world.people.forEach((p,i)=>{p.x=spots[i].x;p.y=spots[i].y;p.arrived=true;p.arriving=false;p.home=true;p.roamPath=null;p.roamWait=i*.45})}else if(selected){world.people.forEach((p,i)=>{p.roamPath=null;p.roamWait=(p.roamWait||i*.5)})}$('empty-state').hidden=true;$('building-state').hidden=true;$('claimed-state').hidden=false;$('inspect-kicker').textContent='THE FIRST NIGHT';$('claimed-name').textContent=selected?.name||'Headquarters';$('arrival-copy').textContent=world.people.every(p=>p.arrived)?'All eight survivors have reached their new headquarters.':'Your group is still making its way to the building.';drawArrival()}else showIntro();syncModeUI();updateMeta();resize();center();if(saved)showToast('Your saved settlement has been restored.')}
canvas.addEventListener('pointerdown',pointerDown);canvas.addEventListener('pointermove',pointerMove);canvas.addEventListener('pointerup',pointerUp);canvas.addEventListener('pointercancel',pointerUp);
$('claim-btn').addEventListener('click',chooseHQ);$('inspect-interior-btn').addEventListener('click',enterInterior);$('world-view-btn').addEventListener('click',enterWorld);$('plan-btn').addEventListener('click',togglePlan);$('build-btn').addEventListener('click',toggleBuild);$('close-build').addEventListener('click',toggleBuild);$('build-categories').addEventListener('click',e=>{const b=e.target.closest('[data-category]');if(b)chooseBuildCategory(b.dataset.category)});$('build-assets').addEventListener('click',e=>{const b=e.target.closest('[data-asset]');if(b)chooseBuildAsset(b.dataset.asset)});$('close-inspector').addEventListener('click',()=>{$('inspector').hidden=true});$('inspect-toggle').addEventListener('click',()=>{$('inspector').hidden=!$('inspector').hidden});$('zoom-in').addEventListener('click',()=>zoom(1.18));$('zoom-out').addEventListener('click',()=>zoom(.85));$('recenter-btn').addEventListener('click',center);$('save-btn').addEventListener('click',saveWorld);$('new-world-btn').addEventListener('click',()=>{if(!confirm('Generate a new settlement? Your current world will be replaced on this device.'))return;world=generate();selected=null;showIntro();updateMeta();center();saveWorld();showToast('A new region has been generated.')});
addEventListener('resize',resize);document.addEventListener('contextmenu',e=>e.preventDefault());boot().then(()=>requestAnimationFrame(loop));