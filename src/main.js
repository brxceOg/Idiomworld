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
 return names.map((name,i)=>({id:i,name,age:int(r,21, sixty()),role:roles[i][0],skill:roles[i][1],trait:roles[i][2],mood:pick(r,['Wary','Determined','Exhausted','Hopeful','Quiet']),relation:i===0?'Knows everyone':links.find(x=>x[0]===i)?.[1]||'Part of the group',x:17+(i%4)*.5,y:33+Math.floor(i/4)*.6,tx:0,ty:0,progress:0,arrived:false,arriving:false,home:false,homeBuildingId:null,sleepNeed:int(r,45,70),sleeping:false,sleepTask:null,sleepShift:i%3,seed:int(r,0,999)}));
}
function sixty(){return 60}
function makeWallScar(seed,index){
 const salt=Math.floor(visualHash(seed||1,index,131)*0x7fffffff),r=rng(salt||1);
 const type=Math.floor(r()*6),rough=.72+r()*.62;
 const poly=(n,rx,ry)=>Array.from({length:n},(_,i)=>{const a=-Math.PI/2+i/n*Math.PI*2+(r()-.5)*.34,k=.62+r()*.55;return[Math.cos(a)*rx*k,Math.sin(a)*ry*k]});
 const paths=[],chips=[];
 if(type===0){ // Long, thin wandering fracture with several short side branches.
  const drift=(r()-.5)*.38;
  paths.push([[-.55,-.34],[ -.25,-.12],[.02,drift],[.24,.22],[.52,.4]]);
  for(let i=0;i<3;i++){const x=-.28+i*.27;paths.push([[x,drift+x*.45],[x-.12,drift+x*.45-(r()-.5)*.5]])}
 }else if(type===1){ // Starburst: several cracks radiate from one impact point.
  const cx=(r()-.5)*.2,cy=(r()-.5)*.2;
  for(let i=0;i<7;i++){const a=i/7*Math.PI*2+(r()-.5)*.28,len=.32+r()*.32;paths.push([[cx,cy],[cx+Math.cos(a)*len*.55,cy+Math.sin(a)*len*.55],[cx+Math.cos(a)*len,cy+Math.sin(a)*len]])}
 }else if(type===2){ // Broad, jagged plaster loss.
  poly(11,.56,.48).forEach(p=>{}); 
 }else if(type===3){ // Tall narrow split with offset branches.
  paths.push([[-.08,-.58],[.06,-.28],[-.04,.02],[.12,.31],[.02,.58]]);
  for(let i=0;i<4;i++){const y=-.38+i*.24;paths.push([[.02,y],[.25+(r()*.2),y+(r()-.5)*.15]])}
 }else if(type===4){ // Cluster of separate impact pits, not one continuous scar.
  for(let i=0;i<4;i++)chips.push([(r()-.5)*.82,(r()-.5)*.78,.06+r()*.08]);
  paths.push([[-.4,.15],[-.25,.05],[-.1,.1]]);
 }else{ // Large corner spall with a broken diagonal edge.
  paths.push([[-.56,-.5],[-.18,-.34],[.02,-.06],[.3,.12],[.55,.42]]);
  paths.push([[-.18,-.34],[-.34,-.04],[-.42,.22]]);
  chips.push([.34,-.34,.09],[-.34,.34,.07]);
 }
 const outline=type===2?poly(12,.58,.48):type===5?[[-.6,-.58],[-.12,-.48],[.18,-.22],[.58,.12],[.42,.58],[-.12,.42],[-.5,.18]]:type===4?[]:poly(8,.44,.38);
 if(type===2)for(let i=0;i<3;i++)chips.push([(r()-.5)*.8,(r()-.5)*.7,.035+r()*.04]);
 return{type,rough,outline,paths,chips,rotation:(r()-.5)*.8,shade:Math.floor(r()*3)};
}
function ensureBuildingLayers(b){
 const fixtures=[],add=(id,name,x,y,w,h,kind)=>fixtures.push({id,name,x,y,w,h,kind});
 const existing=b.layers?.fixtures;
 if(!existing){
  if(b.type==='Farmhouse'){
   add('range','Enamel range',.57,.47,.38,.34,'stove');add('sink','Sink counter',1.44,.43,.42,.24,'sink');add('dining-table','Dining table',1.2,1,.55,.34,'table');add('pantry-shelf','Pantry shelving',3.24,.6,.28,.82,'shelf');add('provision-crate','Provision crate',3.04,1.14,.38,.28,'crate');add('sofa','Sofa',1.02,2.6,.82,.3,'sofa');add('coffee-table','Coffee table',1.1,3.4,.38,.24,'table');add('bed','Bed',2.88,2.72,.68,.92,'bed');add('bedside-chest','Bedside chest',3.52,2.34,.3,.34,'cabinet');
  }else{
   const gone=new Set(b.removedContents||[]),items=b.contents||[];
   for(let i=0;i<Math.min(items.length,b.w*b.h-1);i++){if(gone.has(i))continue;const name=items[i],kind=/bed/i.test(name)?'bed':/shelf/i.test(name)?'shelf':/bench/i.test(name)?'bench':/crate|trolley/i.test(name)?'crate':/bath|fixture/i.test(name)?'bath':/kitchen|range/i.test(name)?'stove':/cabinet|tool/i.test(name)?'cabinet':'table';add('contents-'+i,name,i%b.w,Math.floor(i/b.w),kind==='bed'?.72:.62,kind==='bed'?.78:.55,kind)}
  }
 }
 const gone=new Set(b.removedFixtures||[]),kept=existing||fixtures.filter(v=>!gone.has(v.name));
 const walls=[],doorways=[];
 const wall=(id,axis,at,start,end)=>walls.push({id,axis,at,start,end});
 const door=(id,wallId,axis,x,y,exterior=false)=>doorways.push({id,wallId,axis,x,y,orientation:axis,exterior,hasDoor:true});
 wall('outer-north','horizontal',0,0,b.w);wall('outer-south','horizontal',b.h,0,b.w);
 wall('outer-west','vertical',0,0,b.h);wall('outer-east','vertical',b.w,0,b.h);
 // Keep the south entrance left of the central partition junction, with a clear corner margin.
  door('entry','outer-south','horizontal',Math.min(1,b.w*.28),b.h,true);
 if(b.type==='Farmhouse'){
  wall('partition-v-upper','vertical',2,0,2);door('upper-west-east','partition-v-upper','vertical',2,1);
  wall('partition-v-lower','vertical',2,2,4);door('lower-west-east','partition-v-lower','vertical',2,3);
  wall('partition-h-left','horizontal',2,0,2);door('west-north-south','partition-h-left','horizontal',1,2);
  wall('partition-h-right','horizontal',2,2,4);door('east-north-south','partition-h-right','horizontal',3,2);
 }else{
  const roomCount=b.layout?.length||b.rooms?.length||1;
  const cols=Math.max(1,Math.min(b.w,Math.ceil(Math.sqrt(roomCount))));
  const rows=Math.max(1,Math.min(b.h,Math.ceil(roomCount/cols)));
  const xb=Array.from({length:cols+1},(_,i)=>Math.round(i*b.w/cols));
  const yb=Array.from({length:rows+1},(_,i)=>Math.round(i*b.h/rows));
  for(let c=1;c<cols;c++)for(let r=0;r<rows;r++){const id='partition-v-'+c+'-'+r,at=xb[c],mid=(yb[r]+yb[r+1])/2;wall(id,'vertical',at,yb[r],yb[r+1]);door(id+'-door',id,'vertical',at,mid)}
  for(let r=1;r<rows;r++)for(let c=0;c<cols;c++){const id='partition-h-'+r+'-'+c,at=yb[r],mid=(xb[c]+xb[c+1])/2;wall(id,'horizontal',at,xb[c],xb[c+1]);door(id+'-door',id,'horizontal',mid,at)}
 }
 b.layers={...(b.layers||{}),floor:{material:b.type==='Warehouse'?'concrete':'wood'},walls,doorways,doors:doorways.map(d=>({...d})),fixtures:kept};
 // Persist deterministic wear on EVERY wall run. Door openings are excluded,
 // but each remaining wall interval receives its own damage indicator.
 // Lower condition increases both the number of scars per interval and severity.
 if(!Array.isArray(b.layers.wallDamage)||b.layers.wallDamageCondition!==b.condition||b.layers.wallDamageVersion!==5){
  const condition=clamp(Number(b.condition)||0,0,100),damage=clamp((92-condition)/62,0,1);
  const marks=[];
  if(condition<92){
   for(let wi=0;wi<walls.length;wi++){
    const run=walls[wi],horizontal=run.axis==='horizontal';
    const cuts=doorways.filter(d=>d.wallId===run.id)
     .map(d=>({center:horizontal?d.x:d.y,half:.55})).sort((a,z)=>a.center-z.center);
    const intervals=[];let cursor=run.start;
    for(const cut of cuts){
     const a=Math.max(run.start,cut.center-cut.half),z=Math.min(run.end,cut.center+cut.half);
     if(a>cursor)intervals.push([cursor,a]);
     cursor=Math.max(cursor,z);
    }
    if(cursor<run.end)intervals.push([cursor,run.end]);
    for(let ii=0;ii<intervals.length;ii++){
     const [a,z]=intervals[ii],length=z-a;
     if(length<.58)continue;
     const count=Math.min(3,Math.max(1,Math.ceil((92-condition)/24)));
     for(let mi=0;mi<count;mi++){
      const base=(mi+1)/(count+1);
      const jitter=(visualHash(b.seed||1,wi*31+ii*7+mi,43)-.5)*.18/count;
      const position=a+length*clamp(base+jitter,.18,.82);
      const severity=clamp(damage*(.72+visualHash(b.seed||1,wi*17+ii*5+mi,59)*.48),.14,1);
      marks.push({wallId:run.id,along:(position-run.start)/Math.max(.001,run.end-run.start),severity,
       style:Math.floor(visualHash(b.seed||1,wi*37+ii*11+mi,71)*5),
       scale:.72+visualHash(b.seed||1,wi*23+ii*13+mi,83)*.56,
       lean:visualHash(b.seed||1,wi*29+ii*17+mi,97)>.5?1:-1,geometry:makeWallScar(b.seed||1,wi*1009+ii*97+mi)});
     }
    }
   }
  }
  b.layers.wallDamage=marks;
  b.layers.wallDamageCondition=b.condition;
  b.layers.wallDamageVersion=5;
 }
 // Retire the previous single-wall marker from older saves.
 delete b.layers.structuralDamage;
}
function fixtureWorldBounds(b,f){return{x:b.x-.5+f.x,y:b.y-.5+f.y,w:f.w,h:f.h}}
function placedAssetWorldBounds(a){return a.kind==='Plant'?{x:a.x,y:a.y-.115,w:.64,h:.67}:{x:a.x,y:a.y-.04,w:.64,h:.52}}
function drawBuildingFixtures(b,left,top,s){
 if(b.type==='Farmhouse'){ctx.fillStyle='#8c7961';ctx.fillRect(left+s*.30,top+s*2.32,s*1.38,s*.92);ctx.strokeStyle='rgba(220,198,158,.55)';ctx.lineWidth=Math.max(.7,cam.z);ctx.strokeRect(left+s*.35,top+s*2.37,s*1.28,s*.82)}
 for(const f of b.layers?.fixtures||[]){
  // Use the same world-space center and dimensions for rendering, hit-testing and selection.
  const bounds=fixtureWorldBounds(b,f),p=iso(bounds.x,bounds.y),w=s*bounds.w,h=s*bounds.h,x=p.x,y=p.y;
  ctx.fillStyle='rgba(24,27,22,.27)';ctx.beginPath();ctx.ellipse(x+2*cam.z,y+h*.48,w*.58,h*.25,0,0,TAU);ctx.fill();
  const colors={bed:'#624c3d',stove:'#343b37',sink:'#b8c1b7',table:'#8b6b49',shelf:'#594b39',crate:'#9b7950',sofa:'#6b5949',cabinet:'#71583f',bench:'#80694e',bath:'#777f78'};
  ctx.fillStyle=colors[f.kind]||'#806c51';ctx.fillRect(x-w/2,y-h/2,w,h);ctx.strokeStyle='#3f4037';ctx.lineWidth=Math.max(.65,.9*cam.z);ctx.strokeRect(x-w/2,y-h/2,w,h);ctx.fillStyle='rgba(225,199,154,.32)';ctx.fillRect(x-w/2,y-h/2,w,Math.max(1,h*.12));
  if(f.kind==='bed'){ctx.fillStyle='#c9b99b';ctx.fillRect(x-w*.42,y-h*.38,w*.84,h*.28);ctx.fillStyle='#8f7660';ctx.fillRect(x-w*.42,y-h*.03,w*.84,h*.38);ctx.fillStyle='#e0d2b4';ctx.fillRect(x-w*.35,y-h*.34,w*.25,h*.19)}
  else if(f.kind==='stove'){ctx.fillStyle='#202925';for(const [dx,dy] of [[-.23,-.2],[.23,-.2],[-.23,.2],[.23,.2]]){ctx.beginPath();ctx.arc(x+dx*w,y+dy*h,Math.max(.8,s*.045),0,TAU);ctx.fill()}}
  else if(f.kind==='sink'){ctx.fillStyle='#60716b';ctx.beginPath();ctx.ellipse(x,y,w*.23,h*.24,0,0,TAU);ctx.fill()}
  else if(f.kind==='shelf'||f.kind==='bench'){for(let q=1;q<=2;q++){ctx.strokeStyle='#b39a71';ctx.beginPath();ctx.moveTo(x-w*.44,y-h*.5+q*h/3);ctx.lineTo(x+w*.44,y-h*.5+q*h/3);ctx.stroke()}}
  else if(f.kind==='sofa'){ctx.fillStyle='#b5a184';ctx.fillRect(x-w*.34,y-h*.30,w*.22,h*.28);ctx.fillRect(x+w*.12,y-h*.30,w*.22,h*.28)}
  else if(f.kind==='crate'||f.kind==='cabinet'){ctx.strokeStyle='rgba(226,199,151,.55)';ctx.beginPath();ctx.moveTo(x,y-h*.38);ctx.lineTo(x,y+h*.38);ctx.stroke()}
  else if(f.kind==='bath'){ctx.fillStyle='#b7c1b5';ctx.beginPath();ctx.ellipse(x,y,w*.25,h*.28,0,0,TAU);ctx.fill()}
 }
}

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
function drawPlacedAssets(structuralLayer=false){
 const assets=[...(world.placedAssets||[]),...world.buildings.flatMap(b=>b.placedAssets||[])];
 for(const a of assets){
  const isStructural=a.category==="Walls"||a.category==="Doors";
  if(isStructural!==structuralLayer)continue;
  const p=iso(a.x,a.y),s=26*cam.z;
  if(a.category==="Floors"){ctx.fillStyle=a.kind==="Wood floor"?"rgba(177,143,99,.42)":"rgba(116,126,119,.42)";ctx.fillRect(p.x-s*.49,p.y-s*.49,s*.98,s*.98);}
  else if(isStructural){ctx.fillStyle=a.category==="Doors"?"#76563d":"#625e50";ctx.fillRect(p.x-s*.46,p.y-s*.12,s*.92,s*.24);ctx.fillStyle="#b49b73";ctx.fillRect(p.x-s*.43,p.y-s*.12,s*.86,s*.045);}
  else {const colors={"Bed":"#80634f","Table":"#92734f","Chair":"#766044","Storage crate":"#9a784d","Workbench":"#6e634e","Stove":"#59625b","Lamp":"#d0ad69","Plant":"#657b50"};ctx.fillStyle="rgba(18,22,17,.3)";ctx.beginPath();ctx.ellipse(p.x+1*cam.z,p.y+5*cam.z,s*.34,s*.15,0,0,TAU);ctx.fill();ctx.fillStyle=colors[a.kind]||"#806c51";ctx.fillRect(p.x-s*.32,p.y-s*.3,s*.64,s*.52);ctx.strokeStyle="rgba(230,207,164,.65)";ctx.strokeRect(p.x-s*.32,p.y-s*.3,s*.64,s*.52);if(a.kind==="Plant"){ctx.strokeStyle="#b1c18b";ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x-s*.12,p.y-s*.45);ctx.moveTo(p.x,p.y);ctx.lineTo(p.x+s*.17,p.y-s*.38);ctx.stroke();}}
 }
}
function drawBlueprints(){
 for(const bp of world.blueprints||[]){
  const c=footprintCorners(bp),chosen=selectedPlan===bp.id;
  poly(c,'rgba(111,173,196,.18)',chosen?'#e7d09a':'#a6d7e6',chosen?2.2:1.5);
  ctx.save();ctx.setLineDash([5,4]);ctx.strokeStyle=chosen?'#e7d09a':'#a6d7e6';ctx.lineWidth=1.2;ctx.beginPath();c.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.stroke();ctx.restore();
  const p=iso(bp.x+bp.w/2-.5,bp.y+bp.h/2-.5);
  const label=bp.type==='Room'?'ROOM FOUNDATION':bp.kind.toUpperCase();
  const requirements=`WOOD ${bp.wood||0}/${bp.needWood||0} · STONE ${bp.stone||0}/${bp.needStone||0}`;
  ctx.save();ctx.textAlign='center';ctx.lineJoin='round';
  ctx.font=`500 ${Math.max(6,7*cam.z)}px DM Mono`;
  ctx.lineWidth=Math.max(2,2.5*cam.z);ctx.strokeStyle='rgba(24,30,25,.88)';
  ctx.fillStyle=chosen?'#f5dfb8':'#e2e9df';
  ctx.strokeText(label,p.x,p.y-4*cam.z);ctx.fillText(label,p.x,p.y-4*cam.z);
  ctx.font=`${Math.max(5.5,6.2*cam.z)}px DM Mono`;
  ctx.fillStyle='#f0d8a8';ctx.strokeText(requirements,p.x,p.y+5*cam.z);ctx.fillText(requirements,p.x,p.y+5*cam.z);
  if((bp.wood||0)>=bp.needWood&&(bp.stone||0)>=bp.needStone){
   const status=bp.status==='complete'?(bp.type==='Room'?'FOUNDATION BUILT':'COMPLETE'):`BUILDING ${Math.min(100,Math.floor((bp.work||0)/Math.max(1,bp.workRequired||bp.w*bp.h*1.5)*100))}%`;
   ctx.fillStyle='#d7e6c4';ctx.strokeText(status,p.x,p.y+13*cam.z);ctx.fillText(status,p.x,p.y+13*cam.z);
  }
  ctx.restore();}
}
function drawBuildingStructure(b){
 const s=26*cam.z,left=iso(b.x,b.y).x-s/2,top=iso(b.x,b.y).y-s/2;
 const showInterior=selected?.id===b.id||world.headquarters===b.id;
 const wallRuns=(b.layers?.walls||[]).filter(run=>showInterior||run.id.startsWith('outer-'));
 for(const run of wallRuns){
  const openings=(b.layers?.doorways||[]).filter(d=>d.wallId===run.id);
  const horizontal=run.axis==='horizontal',fixed=horizontal?top+run.at*s:left+run.at*s;
  const intervals=[];let cursor=run.start;
  const cuts=openings.map(d=>({center:horizontal?d.x:d.y,half:.55})).sort((a,b)=>a.center-b.center);
  for(const cut of cuts){const a=Math.max(run.start,cut.center-cut.half),z=Math.min(run.end,cut.center+cut.half);if(a>cursor)intervals.push([cursor,a]);cursor=Math.max(cursor,z)}
  if(cursor<run.end)intervals.push([cursor,run.end]);
  for(const [a,z] of intervals){
   const px=horizontal?left+a*s:fixed-s*.08,py=horizontal?fixed-s*.08:top+a*s,w    const g=mark.geometry||makeWallScar(b.seed||1,Math.round(mark.along*10000));
    const lean=mark.lean||1;
    ctx.save();ctx.beginPath();ctx.rect(px,py,ww,hh);ctx.clip();
    const local=(u,v)=>point(u*scarLength*lean,v*scarWidth);
    const fillPatch=(points,color)=>{if(!points.length)return;ctx.beginPath();points.forEach(([u,v],i)=>{const p=local(u*g.rough,v*g.rough);i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y)});ctx.closePath();ctx.fillStyle=color;ctx.fill()};
    if(g.type===0){ // Hairline branching crack only.
     ctx.strokeStyle='#292820';ctx.lineWidth=Math.max(.8,1.15*cam.z);ctx.lineCap='round';
     for(const path of g.paths){ctx.beginPath();path.forEach(([u,v],i)=>{const p=local(u,v);i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y)});ctx.stroke()}
    }else if(g.type===1){ // Radial fracture with a dark impact center.
     ctx.strokeStyle='#302d25';ctx.lineWidth=Math.max(.8,1.35*cam.z);ctx.lineCap='round';
     for(const path of g.paths){ctx.beginPath();path.forEach(([u,v],i)=>{const p=local(u,v);i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y)});ctx.stroke()}
     const p=local(0,0);ctx.fillStyle='#373329';ctx.beginPath();ctx.arc(p.x,p.y,Math.max(1.2,2.1*cam.z),0,TAU);ctx.fill();
    }else if(g.type===2){ // Exposed plaster: wide chipped island with a pale broken rim.
     fillPatch(g.outline,'#514a3c');ctx.strokeStyle='#c1ad88';ctx.lineWidth=Math.max(.8,1.1*cam.z);
     ctx.beginPath();g.outline.forEach(([u,v],i)=>{const p=local(u,v);i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y)});ctx.closePath();ctx.stroke();
    }else if(g.type===3){ // Long vertical split, visibly unlike a branching or chipped patch.
     ctx.strokeStyle='#272820';ctx.lineWidth=Math.max(1,1.6*cam.z);ctx.lineCap='square';
     for(const path of g.paths){ctx.beginPath();path.forEach(([u,v],i)=>{const p=local(u,v);i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y)});ctx.stroke()}
     ctx.strokeStyle='#b5a17d';ctx.lineWidth=Math.max(.6,.8*cam.z);const p=local(-.04,-.02),q=local(.12,.31);ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.stroke();
    }else if(g.type===4){ // Multiple separated round pockmarks.
     for(const [u,v,radius] of g.chips){const p=local(u,v);ctx.fillStyle='#373329';ctx.beginPath();ctx.ellipse(p.x,p.y,Math.max(1,radius*scarLength),Math.max(1,radius*scarWidth),g.rotation,0,TAU);ctx.fill();ctx.strokeStyle='#b9a583';ctx.lineWidth=Math.max(.55,.75*cam.z);ctx.stroke()}
     ctx.strokeStyle='#302d25';ctx.lineWidth=Math.max(.6,.85*cam.z);for(const path of g.paths){ctx.beginPath();path.forEach(([u,v],i)=>{const p=local(u,v);i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y)});ctx.stroke()}
    }else{ // Missing corner / diagonal plaster spall.
     fillPatch(g.outline,'#484236');ctx.strokeStyle='#c1aa82';ctx.lineWidth=Math.max(.8,1.15*cam.z);
     ctx.beginPath();g.outline.forEach(([u,v],i)=>{const p=local(u,v);i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y)});ctx.closePath();ctx.stroke();
     ctx.strokeStyle='#2c2922';ctx.lineWidth=Math.max(.8,1.2*cam.z);for(const path of g.paths){ctx.beginPath();path.forEach(([u,v],i)=>{const p=local(u,v);i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y)});ctx.stroke()}
    }
    for(const [u,v,radius] of g.chips){const p=local(u,v);ctx.fillStyle='#c0ad8d';ctx.beginPath();ctx.ellipse(p.x,p.y,Math.max(.7,radius*scarLength),Math.max(.7,radius*scarWidth),g.rotation,0,TAU);ctx.fill()}
    ctx.restore();s,y:cy+along};
    const geometry=mark.geometry||makeWallScar(b.seed||1,Math.round(mark.along*10000));
    const lean=mark.lean||1;
    ctx.save();ctx.beginPath();ctx.rect(px,py,ww,hh);ctx.clip();
    const local=(u,v)=>point(u*scarLength*lean,v*scarWidth);
    const patch=geometry.points.map(([u,v])=>local(u*geometry.roughness,v*geometry.roughness));
    ctx.fillStyle=geometry.kind==='fracture'?'#514b3e':'#625744';
    ctx.beginPath();patch.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.fill();
    ctx.strokeStyle=geometry.light?'rgba(205,185,148,.82)':'rgba(43,38,31,.88)';
    ctx.lineWidth=Math.max(.5,.85*cam.z);ctx.stroke();
    ctx.strokeStyle='rgba(35,31,26,.96)';ctx.lineWidth=Math.max(.65,(.75+geometry.roughness*.48)*cam.z);
    for(const path of geometry.cracks){ctx.beginPath();path.forEach(([u,v],i)=>{const p=local(u*geometry.roughness,v*geometry.roughness);i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y)});ctx.stroke()}
    ctx.fillStyle='rgba(190,174,143,.9)';
    for(const [u,v,radius] of geometry.chips){const p=local(u,v);ctx.beginPath();ctx.ellipse(p.x,p.y,Math.max(.45,radius*scarLength),Math.max(.4,radius*scarWidth),geometry.rotation,0,TAU);ctx.fill()}
    ctx.restore();
   }
  }
 }
  for(const d of b.layers?.doors||[]){
  if(!showInterior&&!d.exterior)continue;
  const dx=left+d.x*s,dy=top+d.y*s,half=s*.55,open=clamp(d.openAmount||0,0,1),angle=open*Math.PI*.49;
  ctx.lineWidth=Math.max(1.1,cam.z*2.2);ctx.lineCap='round';
  ctx.fillStyle='#332f27';ctx.strokeStyle='#332f27';
  if(d.orientation==='horizontal'){
   ctx.fillRect(dx-half-s*.025,dy-s*.105,s*.05,s*.21);ctx.fillRect(dx+half-s*.025,dy-s*.105,s*.05,s*.21);
   const hingeX=dx-half,hingeY=dy;
   ctx.strokeStyle=d.exterior?'#b18d5e':'#96734f';ctx.lineWidth=Math.max(2,cam.z*5);
   ctx.beginPath();ctx.moveTo(hingeX,hingeY);ctx.lineTo(hingeX+Math.cos(angle)*s*.96,hingeY+Math.sin(angle)*s*.96);ctx.stroke();
   ctx.strokeStyle='rgba(231,207,165,.8)';ctx.lineWidth=Math.max(.7,cam.z);
   ctx.beginPath();ctx.moveTo(hingeX+Math.cos(angle)*s*.12,hingeY+Math.sin(angle)*s*.12);ctx.lineTo(hingeX+Math.cos(angle)*s*.84,hingeY+Math.sin(angle)*s*.84);ctx.stroke();
   ctx.fillStyle='#e0c18a';ctx.beginPath();ctx.arc(hingeX,hingeY,Math.max(1,s*.045),0,TAU);ctx.fill();
  }else{
   ctx.fillRect(dx-s*.105,dy-half-s*.025,s*.21,s*.05);ctx.fillRect(dx-s*.105,dy+half-s*.025,s*.21,s*.05);
   const hingeX=dx,hingeY=dy-half;
   ctx.strokeStyle=d.exterior?'#b18d5e':'#96734f';ctx.lineWidth=Math.max(2,cam.z*5);
   ctx.beginPath();ctx.moveTo(hingeX,hingeY);ctx.lineTo(hingeX+Math.sin(angle)*s*.96,hingeY+Math.cos(angle)*s*.96);ctx.stroke();
   ctx.strokeStyle='rgba(231,207,165,.8)';ctx.lineWidth=Math.max(.7,cam.z);
   ctx.beginPath();ctx.moveTo(hingeX+Math.sin(angle)*s*.12,hingeY+Math.cos(angle)*s*.12);ctx.lineTo(hingeX+Math.sin(angle)*s*.84,hingeY+Math.cos(angle)*s*.84);ctx.stroke();
   ctx.fillStyle='#e0c18a';ctx.beginPath();ctx.arc(hingeX,hingeY,Math.max(1,s*.045),0,TAU);ctx.fill();
  }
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
 // Structural walls and animated doors are drawn above survivors in drawBuildingStructure().
 drawBuildingFixtures(b,left,top,s);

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
 if(person.arrived){ctx.fillStyle='#f0dfb8';ctx.font=`600 ${Math.max(7,8*cam.z)}px Manrope`;ctx.textAlign='center';ctx.shadowColor='rgba(15,20,15,.8)';ctx.shadowBlur=3;ctx.fillText(person.sleeping?'z z':person.name.split(' ')[0],p.x,p.y-12*s);ctx.shadowBlur=0}
}
function draw(){
 if(!world||!view.w)return;
 ctx.clearRect(0,0,view.w,view.h);const grad=ctx.createLinearGradient(0,0,0,view.h);grad.addColorStop(0,'#354439');grad.addColorStop(1,'#26362d');ctx.fillStyle=grad;ctx.fillRect(0,0,view.w,view.h);
 for(const row of world.tiles)for(const t of row)drawTile(t);drawWater();drawCompletedRooms();
 const objects=[...world.trees.map(o=>({y:o.y+.4,kind:'tree',o})),...world.rocks.map(o=>({y:o.y+.3,kind:'rock',o})),...world.buildings.map(o=>({y:o.y+o.h,kind:'building',o}))].sort((a,b)=>a.y-b.y);
 for(const item of objects){if(item.kind==='tree')drawTree(item.o);else if(item.kind==='rock')drawRock(item.o);else drawBuilding(item.o)}
 // Floors, furniture, utilities, and other non-structural placed objects sit beneath
 // survivors so characters remain fully visible while walking across or beside them.
 drawPlacedAssets(false);
 for(const person of [...world.people].sort((a,b)=>a.y-b.y))drawPerson(person);
 // Solid building walls and animated door leaves occlude survivors at the boundary.
 for(const b of world.buildings)drawBuildingStructure(b);
 drawPlacedAssets(true);
 drawFixtureSelection();drawBlueprints();
 if(planMode&&planDrag){const x=Math.min(planDrag.start.x,planDrag.end.x),y=Math.min(planDrag.start.y,planDrag.end.y),fake={x,y,w:Math.abs(planDrag.end.x-planDrag.start.x)+1,h:Math.abs(planDrag.end.y-planDrag.start.y)+1},c=footprintCorners(fake);poly(c,'rgba(126,188,210,.22)','#c4e5ee',1.8)}
 ctx.fillStyle='rgba(235,224,193,.65)';ctx.font='10px DM Mono';ctx.textAlign='right';ctx.fillText('N ↑',view.w-22,view.h*.46+20);
}
function updateMeta(){$('biome-label').textContent=world.biome.name;$('seed-label').textContent='SEED '+world.seed;$('phase-label').textContent=world.headquarters?'COLONY · DAY 01':'THE RUINS · DAY 01';$('save-state').textContent='READY'}
function renderSurvivors(){$('survivor-strip').innerHTML=world.people.map(p=>`<span class="survivor-token" title="${p.name} · ${p.role}">${p.name.split(' ')[0].slice(0,1)}<small style="font-size:7px;position:absolute;bottom:2px;right:3px;opacity:.7">${p.id+1}</small></span>`).join('')}
function inspect(b){selected=b;viewMode='world';syncModeUI(); $('empty-state').hidden=true;$('building-state').hidden=false;$('claimed-state').hidden=true;$('inspect-kicker').textContent='BUILDING ASSESSMENT';$('building-type').textContent='ABANDONED '+b.type.toUpperCase();$('building-name').textContent=b.name;$('building-desc').textContent=b.desc;$('condition-chip').textContent=b.condition>78?'WORN BUT SOUND':b.condition>58?'DAMAGED':'SEVERELY DAMAGED';$('condition-chip').style.borderColor=b.condition<55?'#bd7768':'#a47c59';$('stats-grid').innerHTML=`<div class="stat"><strong>${b.condition}%</strong><span>STRUCTURE</span></div><div class="stat"><strong>${b.rooms.length}</strong><span>ROOMS / AREAS</span></div><div class="stat"><strong>${b.repair}d</strong><span>REPAIR EST.</span></div>`;$('contents-list').innerHTML=b.contents.map(x=>`<span class="tag">${x}</span>`).join('');$('hazard-list').innerHTML=b.risks.map(x=>`<div class="concern">${x}</div>`).join('');$('potential-text').textContent=b.potential;$('claim-btn').hidden=!!world.headquarters;$('claim-btn').textContent='MAKE THIS OUR HEADQUARTERS ↗';draw()}
function showIntro(){selected=null;viewMode='world';planMode=false;syncModeUI();$('empty-state').hidden=false;$('building-state').hidden=true;$('claimed-state').hidden=true;$('inspect-kicker').textContent='SETTLEMENT SCOUTING';renderSurvivors();draw()}
function arrivalSpots(b){if(b.type==='Farmhouse')return[[.55,1.42],[1.52,1.48],[2.48,1.38],[3.58,1.43],[.55,3.48],[1.62,3.48],[2.38,3.52],[3.58,3.48]].map(([x,y])=>({x:b.x+x,y:b.y+y}));const cols=4,rows=2;return Array.from({length:8},(_,i)=>({x:b.x+.62+(i%cols)*((b.w-1.24)/(cols-1)),y:b.y+.68+Math.floor(i/cols)*(Math.max(.55,b.h-1.36))}))}
function chooseHQ(){if(!selected||world.headquarters)return;viewMode='world';planMode=false;syncModeUI();world.headquarters=selected.id;selected.claimed=true;const spots=arrivalSpots(selected);world.people.forEach((p,i)=>{p.sx=p.x;p.sy=p.y;p.tx=spots[i].x;p.ty=spots[i].y;p.arriving=true;p.arrived=false;p.homeBuildingId=selected.id;p.progress=0});$('empty-state').hidden=true;$('building-state').hidden=true;$('claimed-state').hidden=false;$('inspect-kicker').textContent='THE FIRST NIGHT';$('claimed-name').textContent=selected.name;const missingDoors=(selected.layers?.doorways||[]).filter(d=>!d.hasDoor&&!d.exterior).length;$('arrival-copy').textContent='The group has chosen this place. One by one, they are making their way toward the building.'+(missingDoors?' '+missingDoors+' interior doorway'+(missingDoors===1?' is':'s are')+' missing a door. Once everyone arrives, use Build > Doors to secure those rooms.':'');drawArrival();showToast(missingDoors?'Headquarters selected. '+missingDoors+' interior doorway'+(missingDoors===1?' needs':'s need')+' a door; you can add them in Build > Doors.':'Headquarters selected. The group is on its way.');saveWorld();draw()}
function drawArrival(){$('arrival-list').innerHTML=world.people.map(p=>`<div class="arrival-person"><i></i><span>${p.name}</span><small style="margin-left:auto;color:#a9b88a">${p.arrived?'ARRIVED':'TRAVELLING'}</small></div>`).join('')}
const ROAM_STEP=.25;
function survivorWalkable(b,x,y){
 // Building-local coordinates share the exact rendered footprint origin (north-west outer edge).
 const lx=x-(b.x-.5),ly=y-(b.y-.5);
 if(lx<.28||ly<.28||lx>b.w-.28||ly>b.h-.28)return false;
 for(const wall of b.layers?.walls||[]){
  const horizontal=wall.axis==='horizontal',distance=horizontal?Math.abs(ly-wall.at):Math.abs(lx-wall.at);
  if(distance>=.10)continue;
  const along=horizontal?lx:ly;if(along<wall.start||along>wall.end)continue;
  const opening=(b.layers?.doorways||[]).some(d=>d.wallId===wall.id&&Math.abs(along-(horizontal?d.x:d.y))<=.43);
  if(!opening)return false;
 }
 if(b.type==='Farmhouse'){
  const blocked=[[.38,.30,.76,.64],[1.23,.31,1.65,.55],[.925,.83,1.475,1.17],[3.10,.19,3.38,1.01],[2.85,1.00,3.23,1.28],[.61,2.45,1.43,2.75],[.91,3.28,1.29,3.52],[2.54,2.26,3.22,3.18],[3.37,2.17,3.67,2.51]];
  if(blocked.some(([x1,y1,x2,y2])=>lx>x1&&lx<x2&&ly>y1&&ly<y2))return false;
 }else{
  const items=b.contents||[];
  for(let i=0;i<Math.min(items.length,b.w*b.h-1);i++){if((b.removedContents||[]).includes(i))continue;const fx=i%b.w,fy=Math.floor(i/b.w);if(Math.abs(lx-fx)<.34&&Math.abs(ly-fy)<.34)return false}
 }
 return true;
}
function roamNodeKey(ix,iy){return ix+','+iy}
function nearestRoamNode(b,x,y){
 const maxX=Math.floor((b.w-.56)/ROAM_STEP),maxY=Math.floor((b.h-.56)/ROAM_STEP);
 let best=null,dist=Infinity;
 for(let iy=0;iy<=maxY;iy++)for(let ix=0;ix<=maxX;ix++){
  const px=b.x-.5+.28+ix*ROAM_STEP,py=b.y-.5+.28+iy*ROAM_STEP;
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
   const x=b.x-.5+.28+ix*ROAM_STEP,y=b.y-.5+.28+iy*ROAM_STEP;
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
  const x=b.x-.5+.28+ix*ROAM_STEP,y=b.y-.5+.28+iy*ROAM_STEP;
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
function doorCrossingForStep(from,to){
 for(const b of world.buildings){
  for(const d of b.layers?.doors||[]){
   const line=d.orientation==='vertical'?b.x-.5+d.x:b.y-.5+d.y;
   const a=d.orientation==='vertical'?from.x:from.y,z=d.orientation==='vertical'?to.x:to.y;
   if((a-line)*(z-line)>0||Math.abs(z-a)<1e-8)continue;
   const along=d.orientation==='vertical'?(from.y+to.y)/2-(b.y-.5):(from.x+to.x)/2-(b.x-.5);
   const center=d.orientation==='vertical'?d.y:d.x;
   if(Math.abs(along-center)<=.58)return{building:b,door:d,line,axis:d.orientation};
  }
 }
 return null;
}
function findDoorById(buildingId,doorId){
 const b=world.buildings.find(v=>v.id===buildingId);
 return b?.layers?.doors?.find(d=>d.id===doorId)||null;
}
function updateDoorAnimations(dt){
 for(const b of world.buildings)for(const d of b.layers?.doors||[]){
  d.openAmount=clamp(d.openAmount||0,0,1);
  const target=d.targetOpen?1:0,rate=d.targetOpen?4.2:3.2;
  d.openAmount+=Math.sign(target-d.openAmount)*Math.min(Math.abs(target-d.openAmount),dt*rate);
 }
}
function settleDoorPassage(p){
 if(!p.doorPassage)return;
 const d=findDoorById(p.doorPassage.buildingId,p.doorPassage.doorId);if(!d){p.doorPassage=null;return}
 const coord=d.orientation==='vertical'?p.x:p.y,side=Math.sign(coord-p.doorPassage.line);
 if(side&&side!==p.doorPassage.startSide&&(!p.walking||Math.abs(coord-p.doorPassage.line)>.28)){d.targetOpen=false;p.doorPassage=null}
}
function advanceSurvivor(p,next,dt,speed){
 if(p.doorPassage){
  const active=findDoorById(p.doorPassage.buildingId,p.doorPassage.doorId);
  if(active){
   active.targetOpen=true;
   const coord=active.orientation==='vertical'?p.x:p.y,side=Math.sign(coord-p.doorPassage.line);
   if(side&&side!==p.doorPassage.startSide&&Math.abs(coord-p.doorPassage.line)>.28){
    active.targetOpen=false;p.doorPassage=null;
   }
  }else p.doorPassage=null;
 }
 const crossing=doorCrossingForStep(p,next);
 if(crossing){
  const same=p.doorPassage&&p.doorPassage.doorId===crossing.door.id&&p.doorPassage.buildingId===crossing.building.id;
  if(!same){
   p.doorPassage={buildingId:crossing.building.id,doorId:crossing.door.id,line:crossing.line,axis:crossing.axis,startSide:Math.sign((crossing.axis==='vertical'?p.x:p.y)-crossing.line)||-1};
   crossing.door.targetOpen=true;p.walking=false;return false;
  }
  crossing.door.targetOpen=true;
  if((crossing.door.openAmount||0)<.96){p.walking=false;return false}
 }
 const dx=next.x-p.x,dy=next.y-p.y,dist=Math.hypot(dx,dy);
 if(dist<.035){p.x=next.x;p.y=next.y;return true}
 const step=Math.min(dist,dt*speed);p.x+=dx/dist*step;p.y+=dy/dist*step;p.walking=true;p.walkPhase=(p.walkPhase||0)+dt*11;
 return false;
}
function worldEdgeWalkable(from,to){
 for(const b of world.buildings){
  for(const wall of b.layers?.walls||[]){
   const horizontal=wall.axis==='horizontal',line=horizontal?b.y-.5+wall.at:b.x-.5+wall.at;
   const a=horizontal?from.y:from.x,z=horizontal?to.y:to.x;
   if((a-line)*(z-line)>0||Math.abs(z-a)<1e-8)continue;
   const along=horizontal?(from.x+to.x)/2-(b.x-.5):(from.y+to.y)/2-(b.y-.5);
   if(along<wall.start-.05||along>wall.end+.05)continue;
   const door=(b.layers?.doorways||[]).find(d=>d.wallId===wall.id&&Math.abs(along-(horizontal?d.x:d.y))<=.58);
   if(!door)return false;
  }
 }
 return true;
}
function worldPath(from,to){
 const sx=Math.max(0,Math.min(world.size-1,Math.round(from.x))),sy=Math.max(0,Math.min(world.size-1,Math.round(from.y)));
 const gx=Math.max(0,Math.min(world.size-1,Math.round(to.x))),gy=Math.max(0,Math.min(world.size-1,Math.round(to.y)));
 const key=(x,y)=>x+','+y,goal=key(gx,gy),queue=[],came=new Map();
 // Seed the search only from nearby tile centers that can be reached without crossing a wall.
 const starts=[[sx,sy],[sx+1,sy],[sx-1,sy],[sx,sy+1],[sx,sy-1]]
  .filter(([x,y])=>x>=0&&y>=0&&x<world.size&&y<world.size)
  .sort((a,b)=>Math.hypot(a[0]-from.x,a[1]-from.y)-Math.hypot(b[0]-from.x,b[1]-from.y));
 for(const [x,y] of starts){const k=key(x,y);if(came.has(k)||!worldEdgeWalkable(from,{x,y}))continue;came.set(k,null);queue.push([x,y])}
 if(!queue.length)return[];
 for(let i=0;i<queue.length;i++){const [x,y]=queue[i],k=key(x,y);if(k===goal)break;
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy,nk=key(nx,ny);if(nx<0||ny<0||nx>=world.size||ny>=world.size||came.has(nk))continue;if(!worldEdgeWalkable({x,y},{x:nx,y:ny}))continue;came.set(nk,k);queue.push([nx,ny])}
 }
 if(!came.has(goal))return[];
 const path=[];let k=goal;while(k&&came.get(k)!==null){const [x,y]=k.split(',').map(Number);path.push({x,y});k=came.get(k)}
 if(k){const [x,y]=k.split(',').map(Number);path.push({x,y})}
 path.reverse();return path;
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
  if(!world.placedAssets.some(a=>a.id===bp.id))world.placedAssets.push({id:bp.id,x:bp.x,y:bp.y,category:bp.category,kind:bp.kind});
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
 if(d<.035){advanceSurvivor(p,next,dt,.72);task.index++;return true}
 advanceSurvivor(p,next,dt,.72);return true;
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
function getBuildingBeds(b){const beds=[];for(const f of b.layers?.fixtures||[])if(f.kind==='bed')beds.push({id:'fixture:'+f.id,x:b.x-.5+f.x,y:b.y-.5+f.y});const assets=[...(b.placedAssets||[]),...(world.placedAssets||[]).filter(v=>v.x>=b.x-.5&&v.x<b.x+b.w-.5&&v.y>=b.y-.5&&v.y<b.y+b.h-.5)];for(const a of assets)if(a.category==='Furniture'&&a.kind==='Bed'&&!beds.some(v=>v.id==='asset:'+a.id))beds.push({id:'asset:'+a.id,x:a.x,y:a.y});return beds}
function getBuildingResidents(b){return world.people.filter(p=>p.arrived&&(p.homeBuildingId||(p.home?world.headquarters:null))===b.id)}
function getSleepPlan(b){const beds=getBuildingBeds(b),residents=getBuildingResidents(b).slice().sort((a,b)=>a.id-b.id);return{beds,residents,capacity:beds.length*3,assignments:residents.map((p,index)=>({person:p,bed:beds[Math.floor(index/3)]||null,shift:index%3}))}}
function sleepShiftOpen(shift,hour){return Math.floor(hour/8)%3===shift}
function sleepBedOccupied(bedId,except){return world.people.some(p=>p!==except&&p.sleeping&&p.sleepTask?.bedId===bedId)}
function findBedApproach(b,p,bed){const candidates=[[.62,0],[-.62,0],[0,.62],[0,-.62],[.62,.62],[-.62,-.62]].map(([dx,dy])=>({x:bed.x+dx,y:bed.y+dy}));let best=null;for(const target of candidates){const path=findSurvivorPath(b,p,target);if(!path.length&&Math.hypot(p.x-target.x,p.y-target.y)>.18)continue;if(!best||path.length<best.path.length)best={target,path}}return best}
function updateSurvivorSleep(p,b,dt,hour,assignment){const gameHours=dt*.12;if(p.sleeping){p.sleepNeed=clamp((p.sleepNeed??100)-gameHours*12.5,0,100);p.walking=false;if(!sleepShiftOpen(assignment.shift,hour)||p.sleepNeed<=0){p.sleeping=false;p.sleepTask=null;p.roamPath=null;p.roamIndex=0;p.roamWait=.8}return true}p.sleepNeed=clamp((p.sleepNeed??100)+gameHours*6.25,0,100);if(!assignment.bed||!sleepShiftOpen(assignment.shift,hour)||p.sleepNeed>78)return false;if(!p.sleepTask){if(sleepBedOccupied(assignment.bed.id,p))return true;const approach=findBedApproach(b,p,assignment.bed);if(!approach)return true;p.sleepTask={buildingId:b.id,bedId:assignment.bed.id,target:approach.target,path:approach.path,index:0};p.roamPath=null}if(p.sleepTask.bedId!==assignment.bed.id)return true;if(sleepBedOccupied(assignment.bed.id,p))return true;const task=p.sleepTask,next=task.path[task.index];if(next){const dx=next.x-p.x,dy=next.y-p.y;if(Math.hypot(dx,dy)<.035){advanceSurvivor(p,next,dt,.62);task.index++}else advanceSurvivor(p,next,dt,.62);return true}if(Math.hypot(p.x-task.target.x,p.y-task.target.y)<.24){p.sleeping=true;p.walking=false;p.roamPath=null;return true}p.sleepTask=null;return true}
let needsUiClock=0;
function renderNeedsDashboard(){const b=world?.buildings?.find(v=>v.id===world.headquarters);if(!b){$('needs-content').innerHTML='<p class="needs-empty">Choose a headquarters to begin tracking survivor needs.</p>';return}const plan=getSleepPlan(b),hour=(world.worldTime||0)%24,average=plan.residents.length?plan.residents.reduce((n,p)=>n+(p.sleepNeed??100),0)/plan.residents.length:0,unassigned=plan.assignments.filter(a=>!a.bed).length,status=unassigned?'OVER CAPACITY':plan.beds.length?'ADEQUATE':'NO BEDS';$('needs-content').innerHTML=`<div class="needs-overview"><div><span class="needs-label">RESIDENTS</span><strong>${plan.residents.length}</strong></div><div><span class="needs-label">SLEEP CAPACITY</span><strong>${plan.capacity}</strong></div><div><span class="needs-label">SLEEP PRESSURE</span><strong>${Math.round(average)}%</strong></div></div><div class="needs-section"><div class="needs-section-head"><b>SLEEPING</b><span class="needs-status ${unassigned?'warning':''}">${status}</span></div><div class="needs-meter"><i style="width:${plan.residents.length?Math.min(100,plan.capacity/plan.residents.length*100):0}%"></i></div><p>${plan.beds.length} bed${plan.beds.length===1?'':'s'} provide ${plan.capacity} scheduled sleeping places for ${plan.residents.length} resident${plan.residents.length===1?'':'s'}. Each bed supports up to three staggered 8-hour shifts.</p>${unassigned?`<p class="needs-warning">${unassigned} resident${unassigned===1?' has':'s have'} no assigned sleeping place. Build ${Math.ceil(unassigned/3)} more bed${Math.ceil(unassigned/3)===1?'':'s'} to cover everyone.</p>`:''}</div><div class="needs-section"><div class="needs-section-head"><b>RESIDENTS</b><span>${Math.floor(hour).toString().padStart(2,'0')}:00</span></div>${plan.assignments.map(a=>`<div class="needs-person"><span class="needs-person-name">${a.person.name}</span><span class="needs-person-state">${a.person.sleeping?'SLEEPING':a.bed?'BED '+(plan.beds.indexOf(a.bed)+1)+' · SHIFT '+(a.shift+1):'NO BED'}</span><div class="needs-person-meter"><i style="width:${a.person.sleepNeed??100}%"></i></div></div>`).join('')}</div><div class="needs-section upcoming"><b>OTHER NECESSITIES</b><p>Food, drinking water, and sanitation will be added as connected physical-facility systems in upcoming needs milestones.</p></div>`}
function update(dt){
 if(!world.headquarters)return;
 world.worldTime=(world.worldTime||0)+dt*.12;world.day=Math.floor(world.worldTime/24)+1;
 if(!$('needs-panel').hidden){needsUiClock+=dt;if(needsUiClock>=.5){needsUiClock=0;renderNeedsDashboard()}}
 updateDoorAnimations(dt);
 let changed=false;
 for(const p of world.people){
  settleDoorPassage(p);
  if(p.arriving&&!p.arrived){
   const path=p.arrivalPath||[];
   if(p.arrivalIndex>=path.length){p.arrived=true;p.arriving=false;p.home=true;changed=true;continue}
   const next=path[p.arrivalIndex],before=p.arrivalIndex;
   if(advanceSurvivor(p,next,dt,.72)&&p.arrivalIndex===before)p.arrivalIndex++;
   if(p.arrivalIndex>=path.length){p.arrived=true;p.arriving=false;p.home=true;changed=true}
   continue;
  }
 }
 if(changed){drawArrival();if(world.people.every(p=>p.arrived)){$('arrival-copy').textContent='All eight survivors have moved inside. The building remains damaged, but it is now your living headquarters.';syncModeUI();saveWorld()}}
 if(!world.people.every(p=>p.arrived))return;
 
 const hq=world.buildings.find(b=>b.id===world.headquarters);if(!hq)return;
 const sleepPlan=getSleepPlan(hq),hour=(world.worldTime||0)%24,assignments=new Map(sleepPlan.assignments.map(a=>[a.person.id,a]));
 for(const p of world.people){if(!p.arrived)continue;const sleepAssignment=assignments.get(p.id);if(sleepAssignment&&updateSurvivorSleep(p,hq,dt,hour,sleepAssignment))continue;if(p.buildTask){moveBuildTask(p,dt);continue}const needsBuild=(world.blueprints||[]).some(bp=>bp.status!=='complete'&&((bp.wood||0)<bp.needWood||(bp.stone||0)<bp.needStone));if(needsBuild){assignBuildTask(p);if(p.buildTask){moveBuildTask(p,dt);continue}}
  if(!p.roamPath||p.roamIndex>=p.roamPath.length){
   p.walking=false;p.roamWait=(p.roamWait||0)-dt;
   if(p.roamWait<=0)chooseRoamPath(p,hq);
   continue;
  }
  const next=p.roamPath[p.roamIndex],dx=next.x-p.x,dy=next.y-p.y,dist=Math.hypot(dx,dy);
  if(dist<.035){advanceSurvivor(p,next,dt,.62);p.roamIndex++;continue}
  advanceSurvivor(p,next,dt,.62);
 }
}
function loop(ts){const dt=Math.min(.05,(ts-lastFrame)/1000||0);lastFrame=ts;update(dt);draw();requestAnimationFrame(loop)}
function toWorld(clientX,clientY){const r=canvas.getBoundingClientRect(),sx=clientX-r.left,sy=clientY-r.top;return{x:(sx-view.w/2-cam.x)/(26*cam.z),y:(sy-view.h*.46-cam.y)/(26*cam.z)}}
function hitTest(x,y){for(const b of [...world.buildings].reverse()){if(x>=b.x-.5&&x<=b.x+b.w-.5&&y>=b.y-.5&&y<=b.y+b.h-.5)return b}return null}
function toggleNeeds(){if(!world.headquarters){showToast('Choose a headquarters before viewing survivor needs.');return}const panel=$('needs-panel');panel.hidden=!panel.hidden;if(!panel.hidden){planMode=false;buildMode=false;buildAsset=null;$('inspector').hidden=true;renderNeedsDashboard()}syncModeUI()}
function syncModeUI(){
 $('world-view-btn').classList.toggle('active',viewMode==='world'&&!planMode&&!buildMode);
 $('plan-btn').classList.toggle('active',planMode);$('build-btn').classList.toggle('active',buildMode);
 const unlocked=!!world.headquarters;$('plan-btn').disabled=!unlocked;$('build-btn').disabled=!unlocked;
 $('plan-btn').textContent=planMode?'CANCEL PLAN':'＋ PLAN BUILD';$('build-btn').textContent=buildMode?'CLOSE BUILD':'BUILD';
 $('build-drawer').hidden=!buildMode;
 $('map-hint').classList.toggle('plan-mode',planMode);$('map-hint').classList.toggle('build-mode',buildMode);
 $('map-hint').textContent=!world.headquarters?'SCOUT THE RUINS · SELECT A HEADQUARTERS TO BEGIN':planMode?'PLAN BUILD · DRAG ROOMS · TAP FIXTURES TO SELECT / DISMANTLE':buildMode?'BUILD MODE · TAP INTERIOR OBJECTS TO SELECT / DISMANTLE · TAP AN OPEN TILE TO PLACE':'COLONY MAP · ROOFS HIDDEN ON SELECTED STRUCTURE';$('needs-btn').disabled=!unlocked;$('needs-btn').classList.toggle('active',!$('needs-panel').hidden);
}
function enterInterior(){if(!selected)return;viewMode='world';planMode=false;cam.x=-(selected.x+selected.w/2)*26*cam.z;cam.y=-(selected.y+selected.h/2)*26*cam.z+view.h*.04;syncModeUI();draw()}
function enterWorld(){viewMode='world';planMode=false;syncModeUI();draw()}
function togglePlan(){if(!world.headquarters){showToast('Choose a headquarters before planning construction. Your current world will be kept.');return}planMode=!planMode;buildMode=false;buildAsset=null;syncModeUI();draw()}
function toggleBuild(){if(!world.headquarters){showToast('Choose a headquarters before starting construction. Your current world will be kept.');return}buildMode=!buildMode;planMode=false;planDrag=null;buildAsset=null;if(buildMode)renderBuildCatalog();syncModeUI();draw()}
const BUILD_CATALOG={Floors:['Wood floor','Concrete floor'],Walls:['Wall segment'],Doors:['Door'],Furniture:['Bed','Table','Chair','Storage crate','Workbench','Stove','Lamp','Plant'],Utilities:['Water barrel','Generator']};
function renderBuildCatalog(){const tabs=$('build-categories');tabs.innerHTML=Object.keys(BUILD_CATALOG).map(k=>'<button class="build-tab '+(k===buildCategory?'active':'')+'" data-category="'+k+'">'+k+'</button>').join('');$('build-assets').innerHTML=BUILD_CATALOG[buildCategory].map((name,i)=>'<button class="asset-card '+(buildAsset?.kind===name?'selected':'')+'" data-asset="'+name+'"><span class="asset-swatch asset-'+buildCategory.toLowerCase()+'">'+(name==='Bed'?'▰':name==='Plant'?'♣':name==='Lamp'?'◉':name==='Door'?'▯':name==='Wall segment'?'━':name==='Stove'?'▦':name==='Chair'?'▣':name==='Table'?'▤':name==='Workbench'?'⚒':name==='Generator'?'ϟ':name==='Water barrel'?'◍':'▧')+'</span><span>'+name+'</span></button>').join('');}
function chooseBuildCategory(category){buildCategory=category;buildAsset=null;renderBuildCatalog()}
function chooseBuildAsset(kind){if(buildAsset?.kind===kind&&buildAsset?.category===buildCategory){buildAsset=null;renderBuildCatalog();showToast('Placement cancelled. Tap an interior object to select or dismantle it.');return}buildAsset={category:buildCategory,kind};renderBuildCatalog();showToast(kind+' selected. Tap an open map tile to place its construction blueprint.')}
function placeBuildAsset(wx,wy){
 if(!buildAsset)return false;
 const x=Math.round(wx),y=Math.round(wy);
 if(x<0||y<0||x>=world.size||y>=world.size){showToast('Choose a tile inside the map.');return true}
 if(world.blueprints.some(bp=>bp.type==='Asset'&&bp.x===x&&bp.y===y&&bp.status!=='complete')){showToast('A construction blueprint already occupies that tile.');return true}
 const placed=[...(world.placedAssets||[]),...world.buildings.flatMap(b=>b.placedAssets||[])];
 if(buildAsset.category!=='Floors'&&placed.some(a=>Math.round(a.x)===x&&Math.round(a.y)===y)){showToast('That tile is already occupied.');return true}
 const inside=world.buildings.some(b=>x>=b.x-.5&&x<b.x+b.w-.5&&y>=b.y-.5&&y<b.y+b.h-.5);
 const structural=['Floors','Walls','Doors'].includes(buildAsset.category);
 if(!inside&&!structural){showToast('Furniture and utilities must be placed inside a building.');return true}
 if(buildAsset.category!=='Floors'){const occupiedFixture=world.buildings.some(b=>(b.layers?.fixtures||[]).some(f=>{const cx=b.x-.5+f.x,cy=b.y-.5+f.y;return Math.abs(x-cx)<(.5+f.w*.5)&&Math.abs(y-cy)<(.5+f.h*.5)}));if(occupiedFixture){showToast('That tile is occupied by existing furniture. Dismantle it or choose an open tile.');return true}}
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
  if(wx<b.x-.5||wx>=b.x+b.w-.5||wy<b.y-.5||wy>=b.y+b.h-.5)continue;
  for(const f of [...(b.layers?.fixtures||[])].reverse()){
   const bounds=fixtureWorldBounds(b,f);
   if(Math.abs(wx-bounds.x)<=bounds.w/2&&Math.abs(wy-bounds.y)<=bounds.h/2)return{key:b.id+':fixture:'+f.id,name:f.name,building:b,type:'layer-fixture',fixture:f,bounds};
  }
 }
 const assets=[...(world.placedAssets||[]),...world.buildings.flatMap(b=>b.placedAssets||[])];
 for(const a of assets){
  if(a.category==='Floors')continue;
  const bounds=placedAssetWorldBounds(a);
  if(Math.abs(wx-bounds.x)<=bounds.w/2&&Math.abs(wy-bounds.y)<=bounds.h/2)return{key:'asset:'+a.id,name:a.kind,asset:a,type:'asset',bounds};
 }
 return null;
}
function drawFixtureSelection(){
 if(!selectedFixtureInfo)return;
 const r=selectedFixtureInfo.bounds,z=26*cam.z,p=iso(r.x,r.y),w=r.w*z,h=r.h*z;
 // The outline uses the exact same unpadded rectangle as the object's rendered footprint.
 // Inset each stroke by half its width so its outside edge lands on the visible object edge.
 ctx.save();
 const dark=Math.max(1.4,2.2*cam.z),light=Math.max(.8,1.15*cam.z);
 ctx.strokeStyle='rgba(25,24,20,.9)';ctx.lineWidth=dark;
 ctx.strokeRect(p.x-w/2+dark/2,p.y-h/2+dark/2,Math.max(0,w-dark),Math.max(0,h-dark));
 ctx.strokeStyle='#f0d59a';ctx.lineWidth=light;
 ctx.strokeRect(p.x-w/2+light/2,p.y-h/2+light/2,Math.max(0,w-light),Math.max(0,h-light));
 ctx.restore();
}
function selectInteriorFixture(wx,wy){
 const hit=fixtureAt(wx,wy);
 if(!hit){selectedFixture=null;selectedFixtureInfo=null;return false}
 if(selectedFixture===hit.key){
  if(!confirm('Dismantle '+hit.name+'?\n\nThis will permanently remove this object from the settlement.'))return true;
  if(hit.type==='layer-fixture')hit.building.layers.fixtures=hit.building.layers.fixtures.filter(f=>f.id!==hit.fixture.id);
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
function pointerDown(e){canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size===1){const w=toWorld(e.clientX,e.clientY);gesture={x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,moved:0,mode:planMode?'plan-draw':buildMode?'build-place':'pan'};if(planMode)planDrag={start:{x:Math.round(w.x),y:Math.round(w.y)},end:{x:Math.round(w.x),y:Math.round(w.y)}}}else if(pointers.size===2){planDrag=null;const a=[...pointers.values()];gesture={mode:'pinch',dist:Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y),zoom:cam.z,mid:{x:(a[0].x+a[1].x)/2,y:(a[0].y+a[1].y)/2}}}}
function pointerMove(e){if(!pointers.has(e.pointerId)||!gesture)return;const prev=pointers.get(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size===1&&(gesture.mode==='pan'||gesture.mode==='build-place')){const dx=e.clientX-prev.x,dy=e.clientY-prev.y;gesture.moved+=Math.abs(dx)+Math.abs(dy);cam.x+=dx;cam.y+=dy}else if(pointers.size===1&&gesture.mode==='plan-draw'){gesture.moved+=Math.abs(e.clientX-prev.x)+Math.abs(e.clientY-prev.y);const w=toWorld(e.clientX,e.clientY);planDrag.end={x:Math.round(w.x),y:Math.round(w.y)}}else if(pointers.size===2){const a=[...pointers.values()],d=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);if(gesture.mode!=='pinch'){gesture.mode='pinch';gesture.dist=d;gesture.zoom=cam.z}cam.z=clamp(gesture.zoom*d/Math.max(gesture.dist,1),.42,1.65)}}
function pointerUp(e){if(!pointers.has(e.pointerId))return;const wasTap=gesture&&(gesture.mode==='pan'||gesture.mode==='build-place')&&gesture.moved<12&&pointers.size===1;const wasPlan=gesture?.mode==='plan-draw'&&pointers.size===1;const drag=planDrag;pointers.delete(e.pointerId);if(wasPlan&&drag){const w=toWorld(e.clientX,e.clientY);drag.end={x:Math.round(w.x),y:Math.round(w.y)};if(Math.abs(drag.end.x-drag.start.x)+Math.abs(drag.end.y-drag.start.y)>0)placeBlueprintAt(drag.start,drag.end);else planObjectAt(w.x,w.y);planDrag=null}else if(wasTap&&viewMode==='world'){const w=toWorld(e.clientX,e.clientY);if(planMode)planObjectAt(w.x,w.y);else if(buildMode){if(buildAsset)placeBuildAsset(w.x,w.y);else selectInteriorFixture(w.x,w.y)}else{const b=hitTest(w.x,w.y);if(b)inspect(b);else if(!world.headquarters)showIntro()}}if(!pointers.size)gesture=null;else if(pointers.size===1){const p=[...pointers.values()][0];gesture={mode:'pan',x:p.x,y:p.y,lastX:p.x,lastY:p.y,moved:20}}}
function zoom(f){cam.z=clamp(cam.z*f,.42,1.65);draw()}
function center(){cam.z=clamp(Math.min((view.w-36)/(world.size*26),(view.h-150)/(world.size*26)),.42,.9);cam.x=-(world.size*13)*cam.z;cam.y=-(world.size*13)*cam.z+30;draw()}
function showToast(s){const t=$('toast');t.textContent=s;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),2100)}
function openDB(){return new Promise((resolve,reject)=>{const req=indexedDB.open('aftermath-worlds',1);req.onupgradeneeded=()=>req.result.createObjectStore('saves');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
async function saveWorld(){try{const db=await openDB();await new Promise((resolve,reject)=>{const tx=db.transaction('saves','readwrite');tx.objectStore('saves').put(world,'current');tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)});db.close();$('save-state').textContent='SAVED';showToast('World saved on this device.')}catch(e){try{localStorage.setItem('aftermath-save',JSON.stringify(world));$('save-state').textContent='SAVED';showToast('World saved locally.')}catch{showToast('Could not save this world.')}}}
async function loadWorld(){try{const db=await openDB();const data=await new Promise((resolve,reject)=>{const tx=db.transaction('saves','readonly'),req=tx.objectStore('saves').get('current');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)});db.close();if(data)return data}catch{}try{return JSON.parse(localStorage.getItem('aftermath-save'))}catch{return null}}
async function boot(){let saved=await loadWorld();world=saved||generate();world.blueprints=world.blueprints||[];world.placedAssets=world.placedAssets||[];world.completedRooms=world.completedRooms||[];for(const bp of world.blueprints.filter(v=>v.status==='complete')){if(bp.type==='Room'&&!world.completedRooms.some(r=>r.id===bp.id))world.completedRooms.push({id:bp.id,x:bp.x,y:bp.y,w:bp.w,h:bp.h,material:'stone'});else if(bp.type==='Asset'&&!world.placedAssets.some(a=>a.id===bp.id))world.placedAssets.push({id:bp.id,x:bp.x,y:bp.y,category:bp.category,kind:bp.kind})}world.blueprints=world.blueprints.filter(v=>v.status!=='complete');for(const a of world.placedAssets){if(Number.isInteger(a.x-.5)&&Number.isInteger(a.y-.5)){a.x-=.5;a.y-=.5}}world.buildings.forEach(b=>{b.placedAssets=b.placedAssets||[];b.removedContents=b.removedContents||[];ensureBuildingLayers(b)});world.buildings.forEach(b=>{b.x=Math.round(b.x);b.y=Math.round(b.y);if(b.type==='Motel'&&b.h<4)b.h=4});if(world.headquarters){selected=world.buildings.find(b=>b.id===world.headquarters);if(selected&&world.people.every(p=>!p.home)){const spots=arrivalSpots(selected);world.people.forEach((p,i)=>{p.x=spots[i].x;p.y=spots[i].y;p.arrived=true;p.arriving=false;p.home=true;p.homeBuildingId=selected.id;p.sleepNeed=clamp(Number.isFinite(p.sleepNeed)?p.sleepNeed:65,0,100);p.sleepShift=i%3;p.roamPath=null;p.roamWait=i*.45})}else if(selected){world.people.forEach((p,i)=>{p.homeBuildingId=p.homeBuildingId||selected.id;p.sleepNeed=clamp(Number.isFinite(p.sleepNeed)?p.sleepNeed:65,0,100);p.sleepShift=Number.isInteger(p.sleepShift)?p.sleepShift:i%3;p.roamPath=null;p.roamWait=(p.roamWait||i*.5)})}$('empty-state').hidden=true;$('building-state').hidden=true;$('claimed-state').hidden=false;$('inspect-kicker').textContent='THE FIRST NIGHT';$('claimed-name').textContent=selected?.name||'Headquarters';$('arrival-copy').textContent=world.people.every(p=>p.arrived)?'All eight survivors have reached their new headquarters.':'Your group is still making its way to the building.';drawArrival()}else showIntro();world.worldTime=Number.isFinite(world.worldTime)?world.worldTime:0;world.day=Math.floor(world.worldTime/24)+1;syncModeUI();updateMeta();resize();center();if(saved)showToast('Your saved settlement has been restored.')}
canvas.addEventListener('pointerdown',pointerDown);canvas.addEventListener('pointermove',pointerMove);canvas.addEventListener('pointerup',pointerUp);canvas.addEventListener('pointercancel',pointerUp);
$('claim-btn').addEventListener('click',chooseHQ);$('inspect-interior-btn').addEventListener('click',enterInterior);$('world-view-btn').addEventListener('click',enterWorld);$('needs-btn').addEventListener('click',toggleNeeds);$('close-needs').addEventListener('click',()=>{$('needs-panel').hidden=true;syncModeUI()});$('plan-btn').addEventListener('click',togglePlan);$('build-btn').addEventListener('click',toggleBuild);$('close-build').addEventListener('click',toggleBuild);$('build-categories').addEventListener('click',e=>{const b=e.target.closest('[data-category]');if(b)chooseBuildCategory(b.dataset.category)});$('build-assets').addEventListener('click',e=>{const b=e.target.closest('[data-asset]');if(b)chooseBuildAsset(b.dataset.asset)});$('close-inspector').addEventListener('click',()=>{$('inspector').hidden=true});$('inspect-toggle').addEventListener('click',()=>{$('inspector').hidden=!$('inspector').hidden});$('zoom-in').addEventListener('click',()=>zoom(1.18));$('zoom-out').addEventListener('click',()=>zoom(.85));$('recenter-btn').addEventListener('click',center);$('save-btn').addEventListener('click',saveWorld);$('new-world-btn').addEventListener('click',()=>{if(!confirm('Generate a new settlement? Your current world will be replaced on this device.'))return;world=generate();world.buildings.forEach(b=>{b.placedAssets=[];b.removedContents=[];ensureBuildingLayers(b)});selected=null;showIntro();updateMeta();center();saveWorld();showToast('A new region has been generated.')});
addEventListener('resize',resize);document.addEventListener('contextmenu',e=>e.preventDefault());boot().then(()=>requestAnimationFrame(loop));