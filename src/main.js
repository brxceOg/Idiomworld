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
let world=null,selected=null,cam={x:0,y:0,z:.78},view={w:0,h:0,dpr:1},pointers=new Map(),gesture=null,lastTap=0,anim=0,lastFrame=0,toastTimer,viewMode="world",planMode=false;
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
 return{version:2,seed,biome,tiles,size,water,buildings,people,trees,rocks,blueprints:[],headquarters:null,created:Date.now(),day:1,worldTime:0};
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
function drawTile(t){
 const p=iso(t.x,t.y),s=26*cam.z;
 ctx.fillStyle=t.wet?'rgba(55,83,69,.38)':t.ground;ctx.fillRect(p.x-s/2,p.y-s/2,s+.5,s+.5);
 ctx.strokeStyle='rgba(27,38,29,.13)';ctx.lineWidth=.55;ctx.strokeRect(p.x-s/2,p.y-s/2,s,s);
 if(t.detail==='tuft'){ctx.strokeStyle='rgba(35,53,34,.5)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(p.x-3*cam.z,p.y+2*cam.z);ctx.lineTo(p.x,p.y-4*cam.z);ctx.lineTo(p.x+4*cam.z,p.y+2*cam.z);ctx.stroke()}
 if(t.detail==='stone'){ctx.fillStyle='#777b69';ctx.beginPath();ctx.ellipse(p.x,p.y,4*cam.z,3*cam.z,-.3,0,TAU);ctx.fill()}
}
function drawWater(){const w=world.water;for(let y=0;y<world.size;y++)for(let x=0;x<world.size;x++){const dx=(x-w.x)/w.rx,dy=(y-w.y)/w.ry;if(dx*dx+dy*dy<1){const p=iso(x,y),s=26*cam.z;ctx.fillStyle=world.biome.water;ctx.fillRect(p.x-s/2,p.y-s/2,s+.5,s+.5);if((x+y)%4===0){ctx.strokeStyle='rgba(206,213,180,.2)';ctx.beginPath();ctx.moveTo(p.x-5*cam.z,p.y);ctx.lineTo(p.x+5*cam.z,p.y);ctx.stroke()}}}}
function drawTree(t){const p=iso(t.x,t.y),s=t.s*cam.z;ctx.fillStyle='rgba(15,23,17,.25)';ctx.beginPath();ctx.ellipse(p.x+4*s/10,p.y, s*.7,s*.28,0,0,TAU);ctx.fill();ctx.fillStyle='#554b39';ctx.fillRect(p.x-s*.12,p.y-s*.9,s*.24,s*.95);for(let k=0;k<3;k++){ctx.fillStyle=t.tone;ctx.beginPath();ctx.arc(p.x+(k-1)*s*.18,p.y-s*(.75+k*.12),s*(.42-k*.055),0,TAU);ctx.fill()}ctx.fillStyle='rgba(210,204,158,.12)';ctx.beginPath();ctx.arc(p.x-s*.14,p.y-s*.83,s*.19,0,TAU);ctx.fill()}
function drawRock(t){const p=iso(t.x,t.y),s=t.s*cam.z;poly([{x:p.x-s,y:p.y},{x:p.x-s*.55,y:p.y-s*.6},{x:p.x+s*.3,y:p.y-s*.72},{x:p.x+s,y:p.y-s*.12},{x:p.x+s*.7,y:p.y+s*.15}], '#77796a','#4d594d',.7)}
function footprintCorners(b){return [iso(b.x-.5,b.y-.5),iso(b.x+b.w-.5,b.y-.5),iso(b.x+b.w-.5,b.y+b.h-.5),iso(b.x-.5,b.y+b.h-.5)]}
function drawBlueprints(){
 for(const bp of world.blueprints||[]){const c=footprintCorners(bp);poly(c,'rgba(111,173,196,.18)','#a6d7e6',1.5);ctx.save();ctx.setLineDash([5,4]);ctx.strokeStyle='#a6d7e6';ctx.lineWidth=1.2;ctx.beginPath();c.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.stroke();ctx.restore();const p=iso(bp.x+bp.w/2-.5,bp.y+bp.h/2-.5);ctx.fillStyle='#d2edf5';ctx.font='9px DM Mono';ctx.textAlign='center';ctx.fillText('PLANNED',p.x,p.y)}
}
function drawBuilding(b){
 const s=26*cam.z,x0=b.x,y0=b.y,w=b.w,h=b.h;
 const selectedHere=selected?.id===b.id||world.headquarters===b.id;
 const wall='#3e4339',wallTop='#777361',floorA='#918a75',floorB='#817b69';
 // Opaque floor tiles: there is no transparent overlay or floating building sprite.
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const p=iso(x0+x,y0+y);ctx.fillStyle=(x+y)%2?floorA:floorB;
  ctx.fillRect(p.x-s/2,p.y-s/2,s+.4,s+.4);
  ctx.strokeStyle='rgba(44,43,34,.28)';ctx.lineWidth=.65;ctx.strokeRect(p.x-s/2,p.y-s/2,s,s);
 }
 // Interior room divisions are actual wall segments aligned to tile edges.
 const roomCount=b.layout?.length||b.rooms.length,cols=Math.min(w,Math.ceil(Math.sqrt(roomCount*w/Math.max(1,h)))),rows=Math.ceil(roomCount/cols);
 if(roomCount>1){
  for(let k=1;k<cols;k++){const gx=x0+Math.round(k*w/cols);for(let y=0;y<h;y++){if(y===Math.floor(h/2)&&k===1)continue;const p=iso(gx-.5,y0+y);ctx.fillStyle=wall;ctx.fillRect(p.x-s*.055,p.y-s/2,s*.11,s)}}
  for(let k=1;k<rows;k++){const gy=y0+Math.round(k*h/rows);for(let x=0;x<w;x++){if(x===Math.floor(w/2)&&k===1)continue;const p=iso(x0+x,gy-.5);ctx.fillStyle=wall;ctx.fillRect(p.x-s/2,p.y-s*.055,s,s*.11)}}
 }
 // Perimeter walls: thick, opaque, with a visible entrance opening.
 for(let x=0;x<w;x++){for(const y of [0,h-1]){if(y===h-1&&x===Math.floor(w/2))continue;const p=iso(x0+x,y0+y);ctx.fillStyle=wallTop;ctx.fillRect(p.x-s/2,y===0?p.y-s/2:p.y+s/2-s*.16,s,s*.16);ctx.fillStyle=wall;ctx.fillRect(p.x-s/2,y===0?p.y-s*.34:p.y+s*.16,s,s*.18)}}
 for(let y=1;y<h-1;y++){for(const x of [0,w-1]){const p=iso(x0+x,y0+y);ctx.fillStyle=wallTop;ctx.fillRect(x===0?p.x-s/2:p.x+s/2-s*.16,p.y-s/2,s*.16,s);ctx.fillStyle=wall;ctx.fillRect(x===0?p.x-s*.34:p.x+s*.16,p.y-s/2,s*.18,s)}}
 // Door threshold is a real gap in the south wall.
 const door=iso(x0+Math.floor(w/2),y0+h-1);ctx.fillStyle='#b58c5d';ctx.fillRect(door.x-s*.34,door.y-s*.12,s*.68,s*.24);
 // Furniture occupies visible floor tiles, rather than being listed as labels on a fake room card.
 const items=b.contents||[];
 for(let i=0;i<Math.min(items.length,w*h-1);i++){
  const fx=x0+(i%w),fy=y0+Math.floor(i/w),p=iso(fx,fy),kind=items[i].toLowerCase();
  let color=kind.includes('bed')?'#8a6d59':kind.includes('shelf')?'#655847':kind.includes('kitchen')||kind.includes('range')?'#555a50':kind.includes('bench')?'#806c50':'#75624d';
  const fw=s*(kind.includes('shelf')?.68:.58),fh=s*(kind.includes('bed')?.58:.46);
  ctx.fillStyle='rgba(26,29,23,.25)';ctx.fillRect(p.x-fw/2+2,p.y-fh/2+3,fw,fh);
  ctx.fillStyle=color;ctx.fillRect(p.x-fw/2,p.y-fh/2,fw,fh);
  ctx.strokeStyle='#b09a75';ctx.lineWidth=Math.max(.7,cam.z);ctx.strokeRect(p.x-fw/2,p.y-fh/2,fw,fh);
  if(kind.includes('bed')){ctx.fillStyle='#c7b99c';ctx.fillRect(p.x-fw*.38,p.y-fh*.34,fw*.76,fh*.28)}
 }
 // Structural damage is attached to a few wall segments, not a global transparent wash.
 if(b.condition<62){const p=iso(x0+w-1,y0+Math.floor(h/2));ctx.strokeStyle='#b77d63';ctx.lineWidth=2*cam.z;ctx.beginPath();ctx.moveTo(p.x-s*.42,p.y-s*.25);ctx.lineTo(p.x-s*.12,p.y+s*.2);ctx.lineTo(p.x+s*.22,p.y-s*.1);ctx.stroke()}
 // Unselected ruins keep their roof shown. The focused building uses a true roof-off cutaway.
 if(!selectedHere){
  ctx.fillStyle=b.type==='Warehouse'?'#5b6258':b.type==='Farmhouse'?'#705b48':'#66584a';
  ctx.fillRect(iso(x0,y0).x-s/2,iso(x0,y0).y-s/2,w*s,h*s);
  ctx.strokeStyle='#343c34';ctx.lineWidth=2*cam.z;ctx.strokeRect(iso(x0,y0).x-s/2,iso(x0,y0).y-s/2,w*s,h*s);
  // Roof damage openings are opaque holes exposing the same floor beneath.
  if(b.condition<58){const hole=iso(x0+Math.floor(w*.55),y0+Math.floor(h*.35));ctx.fillStyle='#8d856f';ctx.fillRect(hole.x-s*.35,hole.y-s*.35,s*.7,s*.7);ctx.strokeStyle='#574f43';ctx.lineWidth=1;ctx.strokeRect(hole.x-s*.35,hole.y-s*.35,s*.7,s*.7)}
 }else{
  ctx.strokeStyle=world.headquarters===b.id?'#e3c28a':'#e7d1a5';ctx.lineWidth=2.2*cam.z;ctx.strokeRect(iso(x0,y0).x-s/2,iso(x0,y0).y-s/2,w*s,h*s);
 }
 const label=iso(x0+w/2-.5,y0-.35);ctx.fillStyle='#f0e7d2';ctx.font=`600 ${Math.max(8,10*cam.z)}px Manrope`;ctx.textAlign='center';ctx.fillText(b.name,label.x,label.y);
}
function drawPerson(person){
 const p=iso(person.x,person.y),s=cam.z;
 ctx.fillStyle='rgba(12,18,14,.42)';ctx.beginPath();ctx.ellipse(p.x+1*s,p.y+4*s,5*s,2.5*s,0,0,TAU);ctx.fill();
 ctx.fillStyle=['#c08e64','#8a9c7d','#b8aa8a','#778c9b','#b47c6d','#c5b58b','#8d9d9b','#a18baf'][person.id];
 ctx.fillRect(p.x-3.2*s,p.y-4*s,6.4*s,8*s);
 ctx.fillStyle='#d6b58b';ctx.beginPath();ctx.arc(p.x,p.y-6*s,3.2*s,0,TAU);ctx.fill();
 if(person.arrived){ctx.fillStyle='#f0dfb8';ctx.font=`bold ${Math.max(7,8*cam.z)}px Manrope`;ctx.textAlign='center';ctx.fillText(person.name.split(' ')[0],p.x,p.y-11*s)}
}
function draw(){
 if(!world||!view.w)return;
 ctx.clearRect(0,0,view.w,view.h);const grad=ctx.createLinearGradient(0,0,0,view.h);grad.addColorStop(0,'#354439');grad.addColorStop(1,'#26362d');ctx.fillStyle=grad;ctx.fillRect(0,0,view.w,view.h);
 for(const row of world.tiles)for(const t of row)drawTile(t);drawWater();
 const objects=[...world.trees.map(o=>({y:o.y+.4,kind:'tree',o})),...world.rocks.map(o=>({y:o.y+.3,kind:'rock',o})),...world.buildings.map(o=>({y:o.y+o.h,kind:'building',o}))].sort((a,b)=>a.y-b.y);
 for(const item of objects){if(item.kind==='tree')drawTree(item.o);else if(item.kind==='rock')drawRock(item.o);else drawBuilding(item.o)}
 // Draw people after building floors so residents remain visible inside roof-hidden structures.
 for(const person of [...world.people].sort((a,b)=>a.y-b.y))drawPerson(person);
 drawBlueprints();
 if(planMode){const p=toWorld(view.w/2,view.h*.48),gx=Math.round(p.x),gy=Math.round(p.y),fake={x:gx,y:gy,w:3,h:3},c=footprintCorners(fake);poly(c,'rgba(126,188,210,.18)','#a6d7e6',1.5)}
 ctx.fillStyle='rgba(235,224,193,.65)';ctx.font='10px DM Mono';ctx.textAlign='right';ctx.fillText('N ↑',view.w-22,view.h*.46+20);
}
function updateMeta(){$('biome-label').textContent=world.biome.name;$('seed-label').textContent='SEED '+world.seed;$('phase-label').textContent=world.headquarters?'COLONY · DAY 01':'THE RUINS · DAY 01';$('save-state').textContent='READY'}
function renderSurvivors(){$('survivor-strip').innerHTML=world.people.map(p=>`<span class="survivor-token" title="${p.name} · ${p.role}">${p.name.split(' ')[0].slice(0,1)}<small style="font-size:7px;position:absolute;bottom:2px;right:3px;opacity:.7">${p.id+1}</small></span>`).join('')}
function inspect(b){selected=b;viewMode='world';syncModeUI(); $('empty-state').hidden=true;$('building-state').hidden=false;$('claimed-state').hidden=true;$('inspect-kicker').textContent='BUILDING ASSESSMENT';$('building-type').textContent='ABANDONED '+b.type.toUpperCase();$('building-name').textContent=b.name;$('building-desc').textContent=b.desc;$('condition-chip').textContent=b.condition>78?'WORN BUT SOUND':b.condition>58?'DAMAGED':'SEVERELY DAMAGED';$('condition-chip').style.borderColor=b.condition<55?'#bd7768':'#a47c59';$('stats-grid').innerHTML=`<div class="stat"><strong>${b.condition}%</strong><span>STRUCTURE</span></div><div class="stat"><strong>${b.rooms.length}</strong><span>ROOMS / AREAS</span></div><div class="stat"><strong>${b.repair}d</strong><span>REPAIR EST.</span></div>`;$('contents-list').innerHTML=b.contents.map(x=>`<span class="tag">${x}</span>`).join('');$('hazard-list').innerHTML=b.risks.map(x=>`<div class="concern">${x}</div>`).join('');$('potential-text').textContent=b.potential;$('claim-btn').hidden=!!world.headquarters;$('claim-btn').textContent='MAKE THIS OUR HEADQUARTERS ↗';draw()}
function showIntro(){selected=null;viewMode='world';planMode=false;syncModeUI();$('empty-state').hidden=false;$('building-state').hidden=true;$('claimed-state').hidden=true;$('inspect-kicker').textContent='SETTLEMENT SCOUTING';renderSurvivors();draw()}
function chooseHQ(){if(!selected||world.headquarters)return;viewMode='world';planMode=false;syncModeUI();world.headquarters=selected.id;selected.claimed=true;world.people.forEach((p,i)=>{p.sx=p.x;p.sy=p.y;p.tx=selected.x+.7+((i*1.37)%(Math.max(.6,selected.w-1.4)));p.ty=selected.y+.7+((i*2.11)%(Math.max(.6,selected.h-1.4)));p.arriving=true;p.arrived=false;p.progress=0});$('empty-state').hidden=true;$('building-state').hidden=true;$('claimed-state').hidden=false;$('inspect-kicker').textContent='THE FIRST NIGHT';$('claimed-name').textContent=selected.name;$('arrival-copy').textContent='The group has chosen this place. One by one, they are making their way toward the building.';drawArrival();showToast('Headquarters selected. The group is on its way.');saveWorld();draw()}
function drawArrival(){$('arrival-list').innerHTML=world.people.map(p=>`<div class="arrival-person"><i></i><span>${p.name}</span><small style="margin-left:auto;color:#a9b88a">${p.arrived?'ARRIVED':'TRAVELLING'}</small></div>`).join('')}
function update(dt){if(!world.headquarters)return;let changed=false;for(const p of world.people){if(!p.arriving||p.arrived)continue;p.progress=Math.min(1,p.progress+dt*.18);const t=p.progress;p.x=p.sx+(p.tx-p.sx)*t;p.y=p.sy+(p.ty-p.sy)*t;if(t>=1){p.x=p.tx;p.y=p.ty;p.arrived=true;p.arriving=false;p.home=true;changed=true}}if(changed){drawArrival();if(world.people.every(p=>p.arrived)){$('arrival-copy').textContent='All eight survivors have moved inside. The building remains damaged, but it is now your living headquarters.';syncModeUI();saveWorld()}}}
function loop(ts){const dt=Math.min(.05,(ts-lastFrame)/1000||0);lastFrame=ts;update(dt);draw();requestAnimationFrame(loop)}
function toWorld(sx,sy){return{x:(sx-view.w/2-cam.x)/(26*cam.z),y:(sy-view.h*.46-cam.y)/(26*cam.z)}}
function hitTest(x,y){for(const b of [...world.buildings].reverse()){if(x>=b.x-.5&&x<=b.x+b.w-.5&&y>=b.y-.5&&y<=b.y+b.h-.5)return b}return null}
function syncModeUI(){
 $('world-view-btn').classList.toggle('active',viewMode==='world'&&!planMode);
 $('plan-btn').classList.toggle('active',planMode);
 $('plan-btn').disabled=!(world.headquarters&&world.people.every(p=>p.arrived));
 $('plan-btn').textContent=planMode?'CANCEL PLAN':'＋ PLAN BUILD';
 $('map-hint').classList.toggle('plan-mode',planMode);$('map-hint').classList.toggle('interior-mode',viewMode==='interior');
 $('map-hint').textContent=!world.headquarters?'SCOUT THE RUINS · SELECT A HEADQUARTERS TO BEGIN':planMode?'COLONY PLANNING · TAP A TILE TO PLACE A BLUEPRINT':'COLONY MAP · ROOFS HIDDEN ON SELECTED STRUCTURE';
}
function enterInterior(){if(!selected)return;viewMode='world';planMode=false;cam.x=-(selected.x+selected.w/2)*26*cam.z;cam.y=-(selected.y+selected.h/2)*26*cam.z+view.h*.04;syncModeUI();draw()}
function enterWorld(){viewMode='world';planMode=false;syncModeUI();draw()}
function togglePlan(){if(!world.headquarters||!world.people.every(p=>p.arrived)){showToast('Construction unlocks once all eight survivors have settled into the headquarters.');return}planMode=!planMode;syncModeUI();draw()}
function placeBlueprintAt(wx,wy){
 if(!world.headquarters||!world.people.every(p=>p.arrived)){showToast('Construction unlocks after the survivors have settled into the headquarters.');planMode=false;syncModeUI();return}
 const x=Math.round(wx),y=Math.round(wy),w=3,h=3;
 const overlaps=world.buildings.some(b=>x<b.x+b.w&&x+w>b.x&&y<b.y+b.h&&y+h>b.y)||world.blueprints.some(b=>x<b.x+b.w&&x+w>b.x&&y<b.y+b.h&&y+h>b.y);
 if(overlaps){showToast('That footprint overlaps an existing structure or plan.');return}
 if(x<0||y<0||x+w>world.size||y+h>world.size){showToast('Blueprint must fit inside the map.');return}
 world.blueprints.push({id:'plan-'+Date.now(),x,y,w,h,type:'Shelter',status:'planned',created:Date.now()});saveWorld();showToast('3×3 shelter blueprint placed on the grid.');draw()
}
function pointerDown(e){canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size===1)gesture={x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,moved:0,mode:'pan'};else if(pointers.size===2){const a=[...pointers.values()];gesture={mode:'pinch',dist:Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y),zoom:cam.z,mid:{x:(a[0].x+a[1].x)/2,y:(a[0].y+a[1].y)/2}}}}
function pointerMove(e){if(!pointers.has(e.pointerId)||!gesture)return;const prev=pointers.get(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size===1&&gesture.mode==='pan'){const dx=e.clientX-prev.x,dy=e.clientY-prev.y;gesture.moved+=Math.abs(dx)+Math.abs(dy);cam.x+=dx;cam.y+=dy}else if(pointers.size===2){const a=[...pointers.values()],d=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);if(gesture.mode!=='pinch'){gesture.mode='pinch';gesture.dist=d;gesture.zoom=cam.z}cam.z=clamp(gesture.zoom*d/Math.max(gesture.dist,1),.42,1.65)}}
function pointerUp(e){if(!pointers.has(e.pointerId))return;const wasTap=gesture&&gesture.mode==='pan'&&gesture.moved<12&&pointers.size===1;pointers.delete(e.pointerId);if(wasTap&&viewMode==='world'){const w=toWorld(e.clientX,e.clientY);if(planMode)placeBlueprintAt(w.x,w.y);else{const b=hitTest(w.x,w.y);if(b)inspect(b);else if(!world.headquarters)showIntro()}}if(!pointers.size)gesture=null;else if(pointers.size===1){const p=[...pointers.values()][0];gesture={mode:'pan',x:p.x,y:p.y,lastX:p.x,lastY:p.y,moved:20}}}
function zoom(f){cam.z=clamp(cam.z*f,.42,1.65);draw()}
function center(){cam.z=clamp(Math.min((view.w-36)/(world.size*26),(view.h-150)/(world.size*26)),.42,.9);cam.x=-(world.size*13)*cam.z;cam.y=-(world.size*13)*cam.z+30;draw()}
function showToast(s){const t=$('toast');t.textContent=s;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),2100)}
function openDB(){return new Promise((resolve,reject)=>{const req=indexedDB.open('aftermath-worlds',1);req.onupgradeneeded=()=>req.result.createObjectStore('saves');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
async function saveWorld(){try{const db=await openDB();await new Promise((resolve,reject)=>{const tx=db.transaction('saves','readwrite');tx.objectStore('saves').put(world,'current');tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)});db.close();$('save-state').textContent='SAVED';showToast('World saved on this device.')}catch(e){try{localStorage.setItem('aftermath-save',JSON.stringify(world));$('save-state').textContent='SAVED';showToast('World saved locally.')}catch{showToast('Could not save this world.')}}}
async function loadWorld(){try{const db=await openDB();const data=await new Promise((resolve,reject)=>{const tx=db.transaction('saves','readonly'),req=tx.objectStore('saves').get('current');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)});db.close();if(data)return data}catch{}try{return JSON.parse(localStorage.getItem('aftermath-save'))}catch{return null}}
async function boot(){let saved=await loadWorld();world=saved||generate();world.blueprints=world.blueprints||[];world.buildings.forEach(b=>{b.x=Math.round(b.x);b.y=Math.round(b.y);if(b.type==='Motel'&&b.h<4)b.h=4});if(world.headquarters){selected=world.buildings.find(b=>b.id===world.headquarters);if(selected&&world.people.every(p=>!p.home)){world.people.forEach((p,i)=>{p.x=selected.x+.7+((i*1.37)%(Math.max(.6,selected.w-1.4)));p.y=selected.y+.7+((i*2.11)%(Math.max(.6,selected.h-1.4)));p.arrived=true;p.arriving=false;p.home=true})}$('empty-state').hidden=true;$('building-state').hidden=true;$('claimed-state').hidden=false;$('inspect-kicker').textContent='THE FIRST NIGHT';$('claimed-name').textContent=selected?.name||'Headquarters';$('arrival-copy').textContent=world.people.every(p=>p.arrived)?'All eight survivors have reached their new headquarters.':'Your group is still making its way to the building.';drawArrival()}else showIntro();syncModeUI();updateMeta();resize();center();if(saved)showToast('Your saved settlement has been restored.')}
canvas.addEventListener('pointerdown',pointerDown);canvas.addEventListener('pointermove',pointerMove);canvas.addEventListener('pointerup',pointerUp);canvas.addEventListener('pointercancel',pointerUp);
$('claim-btn').addEventListener('click',chooseHQ);$('inspect-interior-btn').addEventListener('click',enterInterior);$('world-view-btn').addEventListener('click',enterWorld);$('plan-btn').addEventListener('click',togglePlan);$('close-inspector').addEventListener('click',showIntro);$('zoom-in').addEventListener('click',()=>zoom(1.18));$('zoom-out').addEventListener('click',()=>zoom(.85));$('recenter-btn').addEventListener('click',center);$('save-btn').addEventListener('click',saveWorld);$('new-world-btn').addEventListener('click',()=>{if(!confirm('Generate a new settlement? Your current world will be replaced on this device.'))return;world=generate();selected=null;showIntro();updateMeta();center();saveWorld();showToast('A new region has been generated.')});
addEventListener('resize',resize);document.addEventListener('contextmenu',e=>e.preventDefault());boot().then(()=>requestAnimationFrame(loop));