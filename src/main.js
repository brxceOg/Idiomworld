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
 const buildings=types.map((type,i)=>{const a=ARCH[type],damage=clamp(a.base+int(r,-19,15),35,91),contents=[...a.contents].sort(()=>r()-.5).slice(0,int(r,3,5));return{id:type.toLowerCase(),type,name:type==='Farmhouse'?'Willow Farm':type==='Warehouse'?'Northline Storage':'Pine Rest Motel',x:Math.round(spots[i][0]+int(r,-2,2)),y:Math.round(spots[i][1]+int(r,-2,2)),w:type==='Warehouse'?5:type==='Motel'?5:4,h:type==='Warehouse'?3:type==='Motel'?2:4,condition:damage,contents,rooms:a.rooms,risks:[...a.risks],potential:a.potential,desc:a.desc,selected:false,claimed:false,seed:int(r,1,9999),layout:Array.from({length:a.rooms.length},(_,j)=>({name:a.rooms[j],condition:int(r,40,95)})),repair:int(r,8,24),formerOccupants:pick(r,['A family left in a hurry.','The last residents tried to make this place hold.','Someone kept this place running long after the roads emptied.'])}})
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
function project(x,y){return{x:(x-y)*28,y:(x+y)*14}}
function screenPoint(x,y){const p=project(x,y);return{x:view.w/2+cam.x+p.x*cam.z,y:view.h*.46+cam.y+p.y*cam.z}}
function resize(){const d=Math.min(devicePixelRatio||1,2);view={w:innerWidth,h:innerHeight,dpr:d};canvas.width=Math.round(view.w*d);canvas.height=Math.round(view.h*d);ctx.setTransform(d,0,0,d,0,0);draw()}
function poly(points,fill,stroke=null,width=1){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}}
function diamond(x,y,w,h,color){poly([{x,y:y-h/2},{x:x+w/2,y},{x,y:y+h/2},{x:x-w/2,y}],color)}
function iso(x,y,z=0){const p=screenPoint(x,y);return{x:p.x,y:p.y-z*cam.z}}
function drawTile(t){const p=iso(t.x,t.y),w=28*cam.z,h=14*cam.z;diamond(p.x,p.y,w+.7,h+.7,t.ground);if(t.detail==='tuft'){ctx.strokeStyle='rgba(30,50,32,.32)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x-2*cam.z,p.y-5*cam.z);ctx.moveTo(p.x,p.y);ctx.lineTo(p.x+3*cam.z,p.y-4*cam.z);ctx.stroke()}if(t.detail==='stone'){ctx.fillStyle='#777b69';ctx.beginPath();ctx.ellipse(p.x,p.y-2*cam.z,3*cam.z,2*cam.z,0,0,TAU);ctx.fill()}}
function drawWater(){const w=world.water;for(let y=0;y<world.size;y++)for(let x=0;x<world.size;x++){const dx=(x-w.x)/w.rx,dy=(y-w.y)/w.ry;if(dx*dx+dy*dy<1){const p=iso(x,y);diamond(p.x,p.y,28*cam.z,14*cam.z,world.biome.water);if((x+y)%4===0){ctx.strokeStyle='rgba(206,213,180,.19)';ctx.beginPath();ctx.moveTo(p.x-4*cam.z,p.y);ctx.lineTo(p.x+3*cam.z,p.y);ctx.stroke()}}}}
function drawTree(t){const p=iso(t.x,t.y),s=t.s*cam.z;ctx.fillStyle='rgba(15,23,17,.25)';ctx.beginPath();ctx.ellipse(p.x+4*s/10,p.y, s*.7,s*.28,0,0,TAU);ctx.fill();ctx.fillStyle='#554b39';ctx.fillRect(p.x-s*.12,p.y-s*.9,s*.24,s*.95);for(let k=0;k<3;k++){ctx.fillStyle=t.tone;ctx.beginPath();ctx.arc(p.x+(k-1)*s*.18,p.y-s*(.75+k*.12),s*(.42-k*.055),0,TAU);ctx.fill()}ctx.fillStyle='rgba(210,204,158,.12)';ctx.beginPath();ctx.arc(p.x-s*.14,p.y-s*.83,s*.19,0,TAU);ctx.fill()}
function drawRock(t){const p=iso(t.x,t.y),s=t.s*cam.z;poly([{x:p.x-s,y:p.y},{x:p.x-s*.55,y:p.y-s*.6},{x:p.x+s*.3,y:p.y-s*.72},{x:p.x+s,y:p.y-s*.12},{x:p.x+s*.7,y:p.y+s*.15}], '#77796a','#4d594d',.7)}
function footprintCorners(b){return [iso(b.x-.5,b.y-.5),iso(b.x+b.w-.5,b.y-.5),iso(b.x+b.w-.5,b.y+b.h-.5),iso(b.x-.5,b.y+b.h-.5)]}
function drawBuilding(b){
 const c=footprintCorners(b),lift=(b.type==='Warehouse'?30:b.type==='Motel'?22:26)*cam.z;
 const roof=c.map(p=>({x:p.x,y:p.y-lift}));
 // ground contact is the exact logical tile footprint; walls rise from those snapped corners.
 poly([{x:c[0].x,y:c[0].y+2},{x:c[1].x,y:c[1].y+2},{x:c[2].x,y:c[2].y+2},{x:c[3].x,y:c[3].y+2}],'rgba(10,16,12,.32)');
 poly([c[1],c[2],{x:c[2].x,y:c[2].y-lift},{x:c[1].x,y:c[1].y-lift}],b.type==='Motel'?'#756b58':'#625f51','#3b493d');
 poly([c[2],c[3],{x:c[3].x,y:c[3].y-lift},{x:c[2].x,y:c[2].y-lift}],b.type==='Warehouse'?'#77776a':'#887d68','#3b493d');
 const roofColor=b.type==='Warehouse'?'#59665c':b.type==='Farmhouse'?'#705d4b':'#6d5f50';
 poly(roof,roofColor,'#344238',1);
 // A broken roof reveals a small portion of the floor, while inspection switches to a full cutaway.
 if(b.condition<58){poly([roof[0],{x:roof[0].x+(roof[1].x-roof[0].x)*.35,y:roof[0].y+(roof[1].y-roof[0].y)*.35},{x:roof[0].x+(roof[3].x-roof[0].x)*.35,y:roof[0].y+(roof[3].y-roof[0].y)*.35}], '#827b66','rgba(35,42,34,.5)',.7)}
 ctx.fillStyle='#303c37';const mid={x:(c[1].x+c[2].x)/2,y:(c[1].y+c[2].y)/2-lift*.55};ctx.fillRect(mid.x-3*cam.z,mid.y-5*cam.z,6*cam.z,10*cam.z);
 // Footprint edge follows the same tile-boundary coordinates used by placement.
 ctx.strokeStyle=world.headquarters===b.id?'#d7b57d':selected?.id===b.id?'#e4c38e':'rgba(20,29,22,.8)';
 ctx.lineWidth=world.headquarters===b.id?2.2:1;ctx.setLineDash(selected?.id===b.id?[4,3]:[]);
 ctx.beginPath();c.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.stroke();ctx.setLineDash([]);
 if(world.headquarters===b.id){ctx.fillStyle='#e0c08a';ctx.font=`bold ${9*cam.z+3}px Manrope`;ctx.textAlign='center';const center=iso(b.x+b.w/2-.5,b.y+b.h/2-.5);ctx.fillText('HEADQUARTERS',center.x,center.y-lift-8)}
 const label=iso(b.x+b.w/2-.5,b.y+b.h-.5);ctx.fillStyle='#eee4ce';ctx.font=`600 ${Math.max(8,10*cam.z)}px Manrope`;ctx.textAlign='center';ctx.fillText(b.name,label.x,label.y+12*cam.z);
}
function drawBlueprints(){
 if(!world.blueprints)return;
 for(const bp of world.blueprints){const fake={x:bp.x,y:bp.y,w:bp.w,h:bp.h},c=footprintCorners(fake);poly(c,'rgba(111,173,196,.16)','#8fc4d8',1.5);ctx.save();ctx.setLineDash([5,4]);ctx.strokeStyle='#a6d7e6';ctx.lineWidth=1.2;ctx.beginPath();c.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.stroke();ctx.restore();const p=iso(bp.x+bp.w/2-.5,bp.y+bp.h/2-.5);ctx.fillStyle='#c5e5ee';ctx.font='9px DM Mono';ctx.textAlign='center';ctx.fillText('PLANNED',p.x,p.y)}}
function drawInterior(){
 const b=selected;if(!b)return;
 ctx.fillStyle='#202923';ctx.fillRect(0,0,view.w,view.h);
 const scale=Math.min((view.w-50)/(b.w+2),(view.h-210)/(b.h+2),54),tw=scale,th=scale*.72;
 const ox=(view.w-b.w*tw)/2,oy=Math.max(100,(view.h-b.h*th)/2-10);
 const roomCount=b.layout?.length||b.rooms.length,cols=Math.min(b.w,Math.ceil(Math.sqrt(roomCount*b.w/Math.max(1,b.h)))),rows=Math.ceil(roomCount/cols);
 for(let y=0;y<b.h;y++)for(let x=0;x<b.w;x++){const px=ox+x*tw,py=oy+y*th;ctx.fillStyle=(x+y)%2?'#777765':'#817e6c';ctx.fillRect(px,py,tw,th);ctx.strokeStyle='rgba(37,43,35,.22)';ctx.strokeRect(px,py,tw,th)}
 const gap=.12,roomW=b.w/cols,roomH=b.h/rows;
 for(let i=0;i<roomCount;i++){const rx=i%cols,ry=Math.floor(i/cols),x=ox+rx*roomW*tw,y=oy+ry*roomH*th,w=roomW*tw,h=roomH*th;
   ctx.fillStyle='rgba(47,57,47,.16)';ctx.fillRect(x+2,y+2,w-4,h-4);
   ctx.strokeStyle='#d2c5a5';ctx.lineWidth=3;ctx.strokeRect(x,y,w,h);
   ctx.fillStyle='#eee1c5';ctx.font='600 11px Manrope';ctx.textAlign='left';ctx.fillText((b.layout?.[i]?.name||b.rooms[i]||'ROOM').toUpperCase(),x+8,y+17);
   const furniture=(b.contents||[]).slice(i%Math.max(1,b.contents.length),i%Math.max(1,b.contents.length)+1)[0]||'Debris';
   ctx.fillStyle='#554b3b';ctx.fillRect(x+w*.2,y+h*.38,Math.max(12,w*.42),Math.max(9,h*.23));ctx.strokeStyle='#b39b75';ctx.lineWidth=1;ctx.strokeRect(x+w*.2,y+h*.38,Math.max(12,w*.42),Math.max(9,h*.23));
   ctx.fillStyle='#d4c5a6';ctx.font='9px DM Mono';ctx.fillText(furniture,x+8,y+h-9);
   if(b.layout?.[i]?.condition<60){ctx.fillStyle='rgba(177,102,75,.2)';ctx.fillRect(x,y,w,h);ctx.fillStyle='#e1a18a';ctx.font='9px DM Mono';ctx.fillText('DAMAGE',x+w-55,y+17)}
 }
 // Door threshold and room label; the building remains damaged, not magically restored.
 ctx.fillStyle='#c7a879';ctx.fillRect(ox+b.w*tw*.46,oy+b.h*th-3,tw*.18,7);
 ctx.fillStyle='#e8dec9';ctx.textAlign='center';ctx.font='11px DM Mono';ctx.fillText(b.name.toUpperCase()+' · INTERIOR CUTAWAY',view.w/2,oy-18);
 ctx.fillStyle='#a9b39f';ctx.font='10px Manrope';ctx.fillText('ROOF HIDDEN · ROOMS, FIXTURES & DAMAGE VISIBLE',view.w/2,oy+b.h*th+28);
}
function drawPerson(person){const p=iso(person.x,person.y),s=cam.z;ctx.fillStyle='rgba(12,18,14,.35)';ctx.beginPath();ctx.ellipse(p.x,p.y+3*s,4*s,2*s,0,0,TAU);ctx.fill();ctx.fillStyle=['#c08e64','#8a9c7d','#b8aa8a','#778c9b','#b47c6d','#c5b58b','#8d9d9b','#a18baf'][person.id];ctx.beginPath();ctx.ellipse(p.x,p.y-7*s,3.5*s,5.5*s,0,0,TAU);ctx.fill();ctx.fillStyle='#d6b58b';ctx.beginPath();ctx.arc(p.x,p.y-13*s,3*s,0,TAU);ctx.fill();if(person.arrived){ctx.fillStyle='#d8c69d';ctx.font=` ${8*cam.z+3}px Manrope`;ctx.textAlign='center';ctx.fillText(person.name.split(' ')[0],p.x,p.y-20*s)}}
function draw(){
 if(!world||!view.w)return;
 if(viewMode==='interior'){drawInterior();return}
 ctx.clearRect(0,0,view.w,view.h);const grad=ctx.createLinearGradient(0,0,0,view.h);grad.addColorStop(0,'#354439');grad.addColorStop(1,'#26362d');ctx.fillStyle=grad;ctx.fillRect(0,0,view.w,view.h);
 for(const row of world.tiles)for(const t of row)drawTile(t);drawWater();
 const objects=[...world.trees.map(o=>({y:o.y+.4,kind:'tree',o})),...world.rocks.map(o=>({y:o.y+.3,kind:'rock',o})),...world.buildings.map(o=>({y:o.y+o.h,kind:'building',o})),...world.people.map(o=>({y:o.y+.5,kind:'person',o}))].sort((a,b)=>a.y-b.y);
 for(const item of objects){if(item.kind==='tree')drawTree(item.o);else if(item.kind==='rock')drawRock(item.o);else if(item.kind==='building')drawBuilding(item.o);else drawPerson(item.o)}
 drawBlueprints();
 if(planMode){const p=toWorld(view.w/2,view.h*.48),gx=Math.round(p.x),gy=Math.round(p.y),fake={x:gx,y:gy,w:3,h:3},c=footprintCorners(fake);poly(c,'rgba(126,188,210,.18)','#a6d7e6',1.5)}
 ctx.fillStyle='rgba(235,224,193,.65)';ctx.font='10px DM Mono';ctx.textAlign='right';ctx.fillText('N ↑',view.w-22,view.h*.46+20);
}
function updateMeta(){$('biome-label').textContent=world.biome.name;$('seed-label').textContent='SEED '+world.seed;$('phase-label').textContent=world.headquarters?'COLONY · DAY 01':'THE RUINS · DAY 01';$('save-state').textContent='READY'}
function renderSurvivors(){$('survivor-strip').innerHTML=world.people.map(p=>`<span class="survivor-token" title="${p.name} · ${p.role}">${p.name.split(' ')[0].slice(0,1)}<small style="font-size:7px;position:absolute;bottom:2px;right:3px;opacity:.7">${p.id+1}</small></span>`).join('')}
function inspect(b){selected=b;viewMode='world';syncModeUI(); $('empty-state').hidden=true;$('building-state').hidden=false;$('claimed-state').hidden=true;$('inspect-kicker').textContent='BUILDING ASSESSMENT';$('building-type').textContent='ABANDONED '+b.type.toUpperCase();$('building-name').textContent=b.name;$('building-desc').textContent=b.desc;$('condition-chip').textContent=b.condition>78?'WORN BUT SOUND':b.condition>58?'DAMAGED':'SEVERELY DAMAGED';$('condition-chip').style.borderColor=b.condition<55?'#bd7768':'#a47c59';$('stats-grid').innerHTML=`<div class="stat"><strong>${b.condition}%</strong><span>STRUCTURE</span></div><div class="stat"><strong>${b.rooms.length}</strong><span>ROOMS / AREAS</span></div><div class="stat"><strong>${b.repair}d</strong><span>REPAIR EST.</span></div>`;$('contents-list').innerHTML=b.contents.map(x=>`<span class="tag">${x}</span>`).join('');$('hazard-list').innerHTML=b.risks.map(x=>`<div class="concern">${x}</div>`).join('');$('potential-text').textContent=b.potential;$('claim-btn').hidden=!!world.headquarters;$('claim-btn').textContent='MAKE THIS OUR HEADQUARTERS ↗';draw()}
function showIntro(){selected=null;viewMode='world';planMode=false;syncModeUI();$('empty-state').hidden=false;$('building-state').hidden=true;$('claimed-state').hidden=true;$('inspect-kicker').textContent='SETTLEMENT SCOUTING';renderSurvivors();draw()}
function chooseHQ(){if(!selected||world.headquarters)return;viewMode='world';planMode=false;syncModeUI();world.headquarters=selected.id;selected.claimed=true;world.people.forEach((p,i)=>{const angle=i/8*TAU;p.tx=selected.x+selected.w/2+Math.cos(angle)*2.1;p.ty=selected.y+selected.h/2+Math.sin(angle)*1.7;p.arriving=true;p.progress=0});$('empty-state').hidden=true;$('building-state').hidden=true;$('claimed-state').hidden=false;$('inspect-kicker').textContent='THE FIRST NIGHT';$('claimed-name').textContent=selected.name;$('arrival-copy').textContent='The group has chosen this place. One by one, they are making their way toward the building.';drawArrival();showToast('Headquarters selected. The group is on its way.');saveWorld();draw()}
function drawArrival(){$('arrival-list').innerHTML=world.people.map(p=>`<div class="arrival-person"><i></i><span>${p.name}</span><small style="margin-left:auto;color:#a9b88a">${p.arrived?'ARRIVED':'TRAVELLING'}</small></div>`).join('')}
function update(dt){if(!world.headquarters)return;let changed=false;for(const p of world.people){if(!p.arriving||p.arrived)continue;p.progress=Math.min(1,p.progress+dt*(.07+(p.id%3)*.008));const t=p.progress;p.x=p.x+(p.tx-p.x)*Math.min(1,dt*.8);p.y=p.y+(p.ty-p.y)*Math.min(1,dt*.8);if(t>=1&&Math.hypot(p.tx-p.x,p.ty-p.y)<.13){p.x=p.tx;p.y=p.ty;p.arrived=true;p.arriving=false;changed=true}}if(changed){drawArrival();if(world.people.every(p=>p.arrived)){$('arrival-copy').textContent='All eight survivors have reached their new headquarters. The building is still damaged, but it is theirs.';saveWorld()}}}
function loop(ts){const dt=Math.min(.05,(ts-lastFrame)/1000||0);lastFrame=ts;update(dt);draw();requestAnimationFrame(loop)}
function toWorld(sx,sy){const px=(sx-view.w/2-cam.x)/cam.z,py=(sy-view.h*.46-cam.y)/cam.z;return{x:(px/28+py/14)/2,y:(py/14-px/28)/2}}
function hitTest(x,y){for(const b of [...world.buildings].reverse()){if(x>=b.x-.5&&x<=b.x+b.w-.5&&y>=b.y-.5&&y<=b.y+b.h-.5)return b}return null}
function syncModeUI(){
 $('world-view-btn').classList.toggle('active',viewMode==='world'&&!planMode);
 $('interior-btn').classList.toggle('active',viewMode==='interior');
 $('plan-btn').classList.toggle('active',planMode);
 $('interior-btn').disabled=!selected;
 $('plan-btn').textContent=planMode?'CANCEL PLAN':'＋ PLAN BUILD';
 $('map-hint').classList.toggle('plan-mode',planMode);$('map-hint').classList.toggle('interior-mode',viewMode==='interior');
 $('map-hint').textContent=viewMode==='interior'?'INTERIOR INSPECTION · ROOF HIDDEN':planMode?'PLANNING MODE · TAP A GRID TILE TO PLACE A 3×3 BLUEPRINT':'DRAG TO EXPLORE · TAP A BUILDING TO INSPECT';
}
function enterInterior(){if(!selected)return;viewMode='interior';planMode=false;syncModeUI();draw()}
function enterWorld(){viewMode='world';planMode=false;syncModeUI();draw()}
function togglePlan(){if(viewMode==='interior')enterWorld();planMode=!planMode;syncModeUI();draw()}
function placeBlueprintAt(wx,wy){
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
function center(){cam.z=.55;cam.x=0;cam.y=-project(world.size/2,world.size/2).y*cam.z;draw()}
function showToast(s){const t=$('toast');t.textContent=s;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),2100)}
function openDB(){return new Promise((resolve,reject)=>{const req=indexedDB.open('aftermath-worlds',1);req.onupgradeneeded=()=>req.result.createObjectStore('saves');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
async function saveWorld(){try{const db=await openDB();await new Promise((resolve,reject)=>{const tx=db.transaction('saves','readwrite');tx.objectStore('saves').put(world,'current');tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)});db.close();$('save-state').textContent='SAVED';showToast('World saved on this device.')}catch(e){try{localStorage.setItem('aftermath-save',JSON.stringify(world));$('save-state').textContent='SAVED';showToast('World saved locally.')}catch{showToast('Could not save this world.')}}}
async function loadWorld(){try{const db=await openDB();const data=await new Promise((resolve,reject)=>{const tx=db.transaction('saves','readonly'),req=tx.objectStore('saves').get('current');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)});db.close();if(data)return data}catch{}try{return JSON.parse(localStorage.getItem('aftermath-save'))}catch{return null}}
async function boot(){let saved=await loadWorld();world=saved||generate();world.blueprints=world.blueprints||[];world.buildings.forEach(b=>{b.x=Math.round(b.x);b.y=Math.round(b.y)});if(world.headquarters){selected=world.buildings.find(b=>b.id===world.headquarters);$('empty-state').hidden=true;$('building-state').hidden=true;$('claimed-state').hidden=false;$('inspect-kicker').textContent='THE FIRST NIGHT';$('claimed-name').textContent=selected?.name||'Headquarters';$('arrival-copy').textContent=world.people.every(p=>p.arrived)?'All eight survivors have reached their new headquarters.':'Your group is still making its way to the building.';drawArrival()}else showIntro();syncModeUI();updateMeta();resize();center();if(saved)showToast('Your saved settlement has been restored.')}
canvas.addEventListener('pointerdown',pointerDown);canvas.addEventListener('pointermove',pointerMove);canvas.addEventListener('pointerup',pointerUp);canvas.addEventListener('pointercancel',pointerUp);
$('claim-btn').addEventListener('click',chooseHQ);$('inspect-interior-btn').addEventListener('click',enterInterior);$('world-view-btn').addEventListener('click',enterWorld);$('interior-btn').addEventListener('click',enterInterior);$('plan-btn').addEventListener('click',togglePlan);$('close-inspector').addEventListener('click',showIntro);$('zoom-in').addEventListener('click',()=>zoom(1.18));$('zoom-out').addEventListener('click',()=>zoom(.85));$('recenter-btn').addEventListener('click',center);$('save-btn').addEventListener('click',saveWorld);$('new-world-btn').addEventListener('click',()=>{if(!confirm('Generate a new settlement? Your current world will be replaced on this device.'))return;world=generate();selected=null;showIntro();updateMeta();center();saveWorld();showToast('A new region has been generated.')});
addEventListener('resize',resize);document.addEventListener('contextmenu',e=>e.preventDefault());boot().then(()=>requestAnimationFrame(loop));