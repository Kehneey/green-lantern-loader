// name, colour, tag, text, x, y, z, linked ring (index into the spectrum, or "lanterns")
const worlds=[
  ["Oa","#45ff93","Green Lantern Corps","The Guardians built their citadel here. The Central Power Battery supplies the green light that connects the Corps.",0,0,0,3],
  ["Earth","#56bcff","Sector 2814","An unusual number of Green Lanterns come from this small blue world, including Hal Jordan, John Stewart and Jessica Cruz.",-.68,.35,.36,"lanterns"],
  ["Mogo","#99d65c","Living planet","Mogo is a sentient world and a Green Lantern. Forests form a vast insignia across its surface.",.65,-.36,.31,3],
  ["Qward","#ffca45","Antimatter universe","Across the boundary between universes lies Qward, the birthplace of Sinestro’s yellow power ring.",.75,.45,-.17,2],
  ["Zamaron","#ff7cc9","Star Sapphires","Violet crystals fill the heart of this world, home of the Zamarons and the Star Sapphires.",-.6,-.48,-.39,6],
  ["Odym","#649fff","Blue Lantern Corps","Ganthet and Sayd chose this lush, secluded world as the first home of the Blue Lantern Corps.",.1,-.76,.53,4],
  ["Ysmault","#fe583a","Red Lantern Corps","The ruins of the Empire of Tears became the birthplace of the Red Lanterns under Atrocitus.",.03,.78,-.33,0],
  ["Okaara","#ff9a3c","Agent Orange","In the Vega system, long closed to the Green Lantern Corps, Larfleeze hoarded the orange light on Okaara.",-.9,-.06,-.12,1],
  ["Nok","#8f86ff","Indigo Tribe","The Indigo Tribe keeps its home far from the other Corps, on a hidden world few outsiders ever see.",.44,.1,.78,5],
  ["Ryut","#a8b3c5","Black Lantern Corps","In Sector 666, this dead world held the Black Central Power Battery when Blackest Night began.",.42,.8,.46,8]
];

// Archive stories: title, body, ring artwork, pull line.
const stories=[
  ["The Guardians of the Universe","Long before Earth had a Green Lantern, the Guardians of Oa entrusted order to a mechanical force called the Manhunters. After catastrophe struck, they turned to living recruits who could exercise judgment.","willpower","Machines kept order until they failed. Living will took over."],
  ["How a ring finds its bearer","When a Green Lantern falls, a ring can search for a successor. Abin Sur’s search led him to test pilot Hal Jordan. The ring looked for the ability to overcome great fear.","willpower","A ring looks for one thing: the will to overcome great fear."],
  ["The Sinestro Corps War","Sinestro built an army armed with yellow rings and turned it on the Green Lantern Corps. To fight back, the Guardians rewrote the Book of Oa and allowed their Lanterns to use lethal force.","fear","When fear raised an army, the Guardians rewrote their own law."],
  ["The emotional entities","The Butcher embodies rage, Ophidian avarice, Parallax fear and Ion willpower. Adara carries hope, Proselyte compassion and the Predator love. A bond with one of these beings can transform a Lantern.","hope","Every colour of the spectrum has a living heart."],
  ["Blackest Night","Black rings swept across the universe and raised the fallen. Facing Nekron, bearers of rival colours discovered that only by combining their lights could they confront the threat.","death","Only together could the colours hold back the dark."],
  ["Brightest Day","Twelve figures returned to life in the wake of Blackest Night. As the white light revealed a purpose for each of them, their separate paths converged on the fate of Earth.","life","Twelve came back. Each one was given a purpose."]
];

function stars(canvas, count) {
  const g=canvas.getContext("2d");
  let seed=2814;
  const random=()=>{seed=seed*16807%2147483647;return seed/2147483647};
  canvas.width=1600;canvas.height=980;
  for(let i=0;i<count;i++){
    const x=random()*1600,y=random()*980,r=.34+random()**6*1.5;
    g.fillStyle="rgba(205,255,238,"+(.13+random()*.73)+")";
    g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
  }
}

// A clean glowing sphere in line art: soft halo, shaded body, a few
// latitude and longitude lines, and a bright rim on the lit side.
function globe(i){
  const c=document.createElement("canvas");c.width=c.height=420;
  const g=c.getContext("2d"), tint=worlds[i][1], R=132, C=210;
  const halo=g.createRadialGradient(C,C,R*.9,C,C,C);
  halo.addColorStop(0,tint+"55");halo.addColorStop(1,tint+"00");
  g.fillStyle=halo;g.fillRect(0,0,420,420);
  g.save();
  g.beginPath();g.arc(C,C,R,0,Math.PI*2);g.clip();
  const body=g.createRadialGradient(C-R*.45,C-R*.5,R*.05,C-R*.1,C-R*.1,R*1.35);
  body.addColorStop(0,tint+"f0");body.addColorStop(.42,tint+"70");body.addColorStop(.85,"#04110dee");body.addColorStop(1,"#020806");
  g.fillStyle="#020806";g.fillRect(0,0,420,420);
  g.fillStyle=body;g.fillRect(0,0,420,420);
  g.strokeStyle="#ffffff2e";g.lineWidth=1.4;
  for(const k of [-.66,-.33,0,.33,.66]){
    const rx=R*Math.sqrt(1-k*k);
    g.beginPath();g.ellipse(C,C+k*R,rx,rx*.2,0,0,Math.PI*2);g.stroke();
  }
  for(const a of [.3,.75,1.2]){
    g.beginPath();g.ellipse(C,C,R*Math.cos(a),R,0,0,Math.PI*2);g.stroke();
  }
  if(i===2){
    g.strokeStyle="#eaffd8cc";g.lineWidth=7;g.beginPath();g.arc(C,C,40,0,Math.PI*2);g.stroke();
    g.lineWidth=10;for(const y of [C-62,C+62]){g.beginPath();g.moveTo(C-52,y);g.lineTo(C+52,y);g.stroke()}
  }
  g.restore();
  g.beginPath();g.arc(C,C,R,Math.PI*.75,Math.PI*1.75);
  g.lineWidth=3;g.strokeStyle="#ffffffaa";g.shadowColor=tint;g.shadowBlur=14;g.stroke();
  g.shadowBlur=0;
  g.beginPath();g.arc(C,C,R,0,Math.PI*2);g.lineWidth=1.5;g.strokeStyle=tint+"cc";g.stroke();
  return c;
}

// Generate a seamless longitude / latitude texture only when a world is explored.
const surveys = [
  ["Central Power Battery","The great lantern at the heart of the citadel stores the Corps’ collective will. When its light fails, thousands of rings across distant sectors can lose their power together."],
  ["Coast City","Hal Jordan’s hometown was rebuilt after its destruction. When the Sinestro Corps returned, residents lit their windows green in support of their Lantern."],
  ["The living insignia","Those forest belts belong to a single mind. Mogo helps guide rings to new bearers and gives exhausted Lanterns a place to recover."],
  ["The yellow forge","The Weaponers of Qward made Sinestro a ring that could exploit the old weakness of green light. Its yellow glow later became the colour of his entire Corps."],
  ["The violet crystal","The Zamarons once entrusted a single crystal to a champion. Dividing its power into rings gave the Star Sapphires a way to wield love across many worlds."],
  ["A sanctuary for hope","Saint Walker was the first Blue Lantern. Here, each new recruit helped choose the next, building the Corps one invitation at a time."],
  ["The red lake","Atrocitus emerged from the Five Inversions to form the Red Lantern Corps. The red light binds so closely to its bearer that removing a ring can be fatal."],
  ["The hidden battery","Larfleeze guards the orange battery so fiercely that most of his Corps are projections of those who tried to take it. One bearer commands a crowd of stolen identities."],
  ["The indigo light","Abin Sur and Natromo discovered a way to awaken compassion in people who had long ignored it. The Tribe’s first bearer was Iroque, later known as Indigo-1."],
  ["The lost sector","Ryut was once home to Atrocitus. The destruction of Sector 666 by the Manhunters connects this silent world to the origins of both the red and black lights."]
];
function surface(index,hex){
  const W=768,H=384, pixels=new Uint8ClampedArray(W*H*3);
  const rgb=[1,3,5].map(k=>parseInt(hex.slice(k,k+2),16));
  const noise=new Float32Array(256*256);
  let seed=193+index;
  for(let k=0;k<noise.length;k++){seed=(Math.imul(1664525,seed)+1013904223)>>>0;noise[k]=seed/4294967296}
  function sample(x,y,n){
    const a=x*n,b=y*n,u=Math.floor(a),v=Math.floor(b);
    const at=(i,j)=>noise[(i%n)+256*(j%256)];
    const dx=a-u,dy=b-v;
    return (at(u,v)*(1-dx)+at(u+1,v)*dx)*(1-dy)+(at(u,v+1)*(1-dx)+at(u+1,v+1)*dx)*dy;
  }
  // A simplified geographic mask keeps Earth recognisable under the clouds.
  let continents;
  if(index===1){
    const map=document.createElement("canvas");map.width=W;map.height=H;
    const m=map.getContext("2d");
    for(const outline of [
      [[-168,67],[-139,71],[-119,69],[-91,73],[-80,53],[-60,56],[-53,47],[-76,39],[-81,24],[-93,30],[-87,17],[-78,8],[-92,14],[-107,21],[-124,43],[-126,54],[-147,60],[-165,54]],
      [[-81,9],[-67,12],[-50,3],[-35,-6],[-43,-22],[-54,-34],[-68,-55],[-75,-42],[-71,-19],[-81,-5]],
      [[-73,77],[-46,84],[-17,77],[-42,59],[-55,65]],
      [[-17,15],[-8,32],[10,37],[31,31],[43,12],[51,11],[42,-2],[36,-19],[25,-35],[17,-33],[10,-5],[-7,5]],
      [[-10,36],[-9,44],[6,51],[25,71],[42,65],[72,73],[102,76],[138,70],[178,65],[159,54],[144,59],[131,42],[118,23],[106,12],[102,2],[91,22],[79,7],[66,25],[53,28],[48,14],[37,32],[22,41],[11,44]],
      [[112,-22],[124,-14],[139,-16],[145,-10],[154,-26],[143,-39],[130,-32],[114,-35]],
      [[-8,51],[-5,59],[2,52]],[[43,-24],[50,-13],[49,-24]],[[130,32],[144,44],[140,34]],
      [[96,5],[114,-9],[104,-6]],[[108,5],[119,6],[116,-4],[109,-3]],[[130,-3],[150,-6],[144,-11]]
    ]){
      m.beginPath();outline.forEach(([lon,lat])=>m.lineTo((lon+180)*W/360,(90-lat)*H/180));m.fill();
    }
    continents=m.getImageData(0,0,W,H).data;
  }
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const u=x/W,v=y/H;
    let f=0,cloud=0;
    for(let n=4;n<=128;n*=2){
      f+=sample(u,v,n)*2/n;
      cloud+=sample(u,v*2+.32,n)*2/n;
    }
    const bands=Math.sin(v*76+f*19);
    const earthLand=continents?.[4*(y*W+x)+3]>120;
    let tone=.21+.78*f,white=0;
    if([1,2,5].includes(index)){
      const land=f>.51;
      tone=land?.58:.34;
      white=Math.max(0,(cloud-.545)*2.7,Math.abs(v-.5)*8-2.83);
      if(index===1)tone=.34+f*.53;
    }else if(index===0){
      tone+=.12*bands;
      if((x%22===0||y%13===0)&&cloud>.5) white=.72;
    }else if(index===4 || index===8){
      tone=Math.floor(f*11)/9+.13*Math.cos(Math.floor(u*42)+Math.floor(v*38));
    }else if(index===6||index===9){
      tone*=.44;if(Math.abs(f-.51)<.014)tone=1.8;
    }else tone+=.22*bands+.13*Math.cos(139*v+cloud*12);
    for(let channel=0;channel<3;channel++){
      const base=earthLand?[78+f*92,136+f*72,83+f*25][channel]:rgb[channel]*tone;
      pixels[3*(x+W*y)+channel]=base+(255-base)*Math.min(1,white);
    }
  }
  const size=360,half=size/2;
  const positions=new Float32Array(size*size*5);
  let cached=false;

  const globe=document.createElement("canvas");globe.width=globe.height=size;
  const ctx=globe.getContext("2d"),img=ctx.createImageData(size,size);
  return function render(g,x,y,r,angle){
    for(let j=0;j<size;j++)for(let i=0;i<size;i++){
      const p=5*(i+j*size);
      if(!cached){
        const a=(i-half)/half,b=(j-half)/half,z2=1-a*a-b*b;
        if(z2<=0)continue;
        const z=Math.sqrt(z2);
        positions[p]=Math.atan2(a,z);
        positions[p+1]=Math.asin(b);
        positions[p+2]=.13+1.26*Math.max(0,-a*.64-b*.43+z*.62);
        positions[p+3]=(1-z)**3;
        positions[p+4]=W*Math.min(H-1,Math.floor((positions[p+1]/Math.PI+.5)*H));
      }
      const light=positions[p+2],edge=positions[p+3];
      if(!light)continue;
      const lon=positions[p]+angle,lat=positions[p+1];
      const k=3*(Math.floor(((lon/Math.PI/2+.5)%1+1)%1*W)+positions[p+4]);
      const stamp=index===2 && (Math.abs(Math.hypot(Math.sin(lon),lat)-.26)<.037 || (Math.abs(Math.abs(lat)-.355)<.039&&Math.abs(Math.sin(lon))<.34)) && Math.cos(lon)>0;
      const offset=4*(i+j*size);
      for(let n=0;n<3;n++)img.data[offset+n]=(stamp?235:pixels[k+n])*light+edge*rgb[n]*1.17;
      img.data[offset+3]=255;
    }
    cached=true;
    ctx.putImageData(img,0,0);
    g.save();g.shadowColor=hex;g.shadowBlur=26;g.drawImage(globe,x-r,y-r,2*r,2*r);g.restore();
  };
}

export function initAtlas({audio,reduced,site,rings=[]}) {
  const get=id=>document.getElementById(id);
  stars(get("stars"),850);
  const plate=get("recordArt"), side=get("archives");
  const tones={willpower:"#42ff91",fear:"#ffd650",hope:"#58c6ff",death:"#a8b3c5",life:"#f5fff8"};
  function feature(i){
    const [, , ring, line]=stories[i];
    get("recordNum").textContent="0"+(i+1);
    get("recordLine").textContent=line;
    side.style.setProperty("--plate",tones[ring]);
    if(!plate.src.endsWith(ring+".webp")){
      plate.src="assets/rings/"+ring+".webp";
      plate.animate?.(reduced?[]:[{opacity:0,transform:"scale(.92) rotate(-8deg)"},{opacity:1,transform:"none"}],{duration:600,easing:"cubic-bezier(.16,1,.3,1)"});
    }
  }
  stories.forEach(([title,body],i)=>{
    const row=document.createElement("details");
    row.name="records";
    row.innerHTML='<summary><span>0'+(i+1)+'</span>'+title+'</summary><p>'+body+'</p>';
    if(!i)row.open=true;
    row.addEventListener("toggle",()=>{if(row.open)feature(i)});
    get("records").append(row);
  });
  feature(0);
  const c=get("orbit"),g=c.getContext("2d"), sky=c.parentNode;
  const backdrop=document.createElement("canvas");stars(backdrop,1100);
  const labels=[],buttons=[],textures=[];
  let index=0,angle=0,zoom=1,target=1,drag=null,visible=false,frame=0,prev=0;
  let exploring=false,longitude=0,paintSurface;
  const tools=sky.querySelector(".map-tools");
  function tool(text,label,fn){
    const b=document.createElement("button");b.textContent=text;
    b.setAttribute("aria-label",label);b.onclick=fn;tools.append(b);return b;
  }
  const left=tool("↶","Rotate world left",()=>{longitude-=.45;schedule()});
  const right=tool("↷","Rotate world right",()=>{longitude+=.45;schedule()});
  function select(i,focus=true,detail=false){
    exploring=detail;
    if(i!==index){longitude=0;paintSurface=null}
    left.hidden=right.hidden=!detail;
    get("near").hidden=get("far").hidden=detail;
    get("markers").hidden=detail;
    sky.classList.toggle("survey",detail);
    c.setAttribute("aria-label",detail?worlds[i][0]+". Drag to rotate the planet.":"Star chart. Drag to rotate or select a world below.");
    index=i;
    const [name,color,tag,text]=worlds[i];
    get("worlds").style.setProperty("--tone",color);
    get("planetInfo").innerHTML='<p class="eyebrow">'+tag+'</p><h3>'+name+'</h3><p>'+text+'</p>';
    const explore=document.createElement("button");
    explore.className="world-link survey-button";
    explore.textContent=detail?"Back to chart":"Explore "+name;
    explore.setAttribute("aria-expanded",String(detail));
    explore.onclick=()=>{select(i,true,!detail);get("planetInfo").querySelector(".survey-button").focus({preventScroll:true});
      if(innerWidth<900)sky.scrollIntoView({block:"center",behavior:reduced?"instant":"smooth"})};
    get("planetInfo").append(explore);
    if(detail){
      const [place,story]=surveys[i];
      const article=document.createElement("article");
      article.innerHTML="<h4>"+place+"</h4><p>"+story+"</p>";
      get("planetInfo").append(article);
    }
    const link=worlds[i][7], ring=typeof link==="number"?rings[link]:null;
    if(link!==undefined){
      const go=document.createElement("button");go.type="button";go.className="world-link";
      go.style.setProperty("--to",ring?ring.color:"#45ff93");
      go.innerHTML=ring?"<span>Hear the "+ring.name+" oath</span><i aria-hidden=\"true\">→</i>":"<span>Meet the Lanterns of Earth</span><i aria-hidden=\"true\">→</i>";
      go.onclick=()=>{
        audio.ui();
        const smooth=reduced?"auto":"smooth";
        if(ring){
          site.selectRing(link);
          ring.panel.querySelector(".oath-play:not(:disabled)")?.click();
          get("spectrum").scrollIntoView({behavior:smooth});
          get("tab-"+ring.name.toLowerCase()).focus({preventScroll:true});
        }else{
          get("lanterns").scrollIntoView({behavior:smooth});
          get("rosterList").querySelector("[aria-selected=true]")?.focus({preventScroll:true});
        }
      };
      get("planetInfo").append(go);
    }
    buttons.forEach((b,j)=>b.setAttribute("aria-pressed",String(j===i)));
    target=focus?2.7:1;
    if(focus)audio.ui();
    schedule();
  }
  worlds.forEach(([name],i)=>{
    for(const [id,items] of [["destinations",buttons],["markers",labels]]){
      const b=document.createElement("button");b.textContent=name;
      if(id==="markers")b.tabIndex=-1;
      b.onclick=()=>select(i,true,exploring);
      get(id).append(b);items.push(b);
    }
  });
  get("wide").onclick=()=>{angle=0;select(index,false)};
  get("near").onclick=()=>{target=Math.min(4,target+.7);schedule()};
  get("far").onclick=()=>{target=Math.max(1,target-.7);schedule()};
  c.onpointerdown=e=>{drag=e.clientX;c.setPointerCapture(e.pointerId)};
  c.onpointermove=e=>{
    if(drag===null)return;
    if(exploring)longitude-=(e.clientX-drag)*.012;else angle+=(e.clientX-drag)*.01;drag=e.clientX;schedule();
  };
  c.onlostpointercapture=()=>drag=null;
  function schedule(){if(visible&&!frame)frame=requestAnimationFrame(draw)}
  function draw(now){
    frame=0;
    if(!visible)return;
    const w=c.clientWidth,h=c.clientHeight,dpr=Math.min(2,devicePixelRatio);
    if(!w||!h)return;
    if(c.width!==Math.round(w*dpr)||c.height!==Math.round(h*dpr)){
      c.width=Math.round(w*dpr);c.height=Math.round(h*dpr);
    }
    g.setTransform(dpr,0,0,dpr,0,0);
    g.fillStyle="#020609";g.fillRect(0,0,w,h);g.drawImage(backdrop,0,0,w,h);
    if(exploring){
      const [name,color]=worlds[index],r=Math.min(w*.39,(h-116)*.46);
      paintSurface??=surface(index,color);
      paintSurface(g,w/2,h/2-20,r,longitude);
      g.fillStyle=color;g.textAlign="center";g.font="600 12px Inter, sans-serif";
      g.fillText(name.toUpperCase()+"    /    DRAG TO ROTATE",w/2,30);
      return;
    }
    const dt=Math.min(.06,(now-prev)/1000);prev=now;
    zoom+=reduced?target-zoom:(target-zoom)*(1-Math.exp(-6*dt));
    if(Math.abs(target-zoom)<.01)zoom=target;
    const points=worlds.map(([,,,,x,y,z],i)=>{
      const depth=z*Math.cos(angle)-x*Math.sin(angle),k=3/(3-depth);
      return {i,x:(x*Math.cos(angle)+z*Math.sin(angle))*k*w*.42,y:y*k*(h-85)*.43,z:depth,k};
    });
    const focus=points[index],mix=Math.min(1,(zoom-1)/1.4);
    for(const p of points){
      p.x=w/2+(p.x-focus.x*mix)*zoom;p.y=(h-55)/2+(p.y-focus.y*mix)*zoom;
    }
    g.strokeStyle="#96d4c642";g.setLineDash([3,7]);
    for(const p of points.slice(1)){
      g.beginPath();g.moveTo(points[0].x,points[0].y);g.lineTo(p.x,p.y);g.stroke();
    }
    g.setLineDash([]);
    for(const {i,x,y,k} of points.sort((a,b)=>a.z-b.z)){
      const selected=i===index, r=Math.min(w,h-72)*.069*k*(selected?1.5:1)*zoom;
      const b=labels[i];
      b.hidden=x<22||x>w-22||y<0||y>h-54;
      if(b.hidden)continue;
      textures[i]??=globe(i);
      g.drawImage(textures[i],x-r*1.5,y-r*1.5,r*3,r*3);
      if(selected){g.strokeStyle=worlds[i][1];g.beginPath();g.arc(x,y,r*1.18,0,7);g.stroke()}
      b.style.left=Math.max(35,Math.min(w-35,x))+"px";
      b.style.top=Math.min(h-82,y+r+3)+"px";
      b.style.color=selected?worlds[i][1]:"#dde8ed";
      b.style.setProperty("--reach",r*2+"px");
    }
    sky.classList.add("mapped");
    if(zoom!==target)schedule();
  }
  new ResizeObserver(()=>{
    if(!visible) sky.classList.remove("mapped");
    schedule();
  }).observe(sky);
  new IntersectionObserver(([e])=>{visible=e.isIntersecting;schedule()}).observe(sky);
  select(0,false);
  document.addEventListener("corps-reset",()=>{angle=0;zoom=1;select(0,false)});
}
