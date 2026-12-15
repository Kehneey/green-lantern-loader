const worlds=[
  ["Oa","#45ff93","Green Lantern Corps","The Guardians built their citadel here. The Central Power Battery supplies the green light that connects the Corps.",0,0,0],
  ["Earth","#56bcff","Sector 2814","An unusual number of Green Lanterns come from this small blue world, including Hal Jordan, John Stewart and Jessica Cruz.",-.68,.35,.36],
  ["Mogo","#99d65c","Living planet","Mogo is a sentient world and a Green Lantern. Forests form a vast insignia across its surface.",.65,-.36,.31],
  ["Qward","#ffca45","Antimatter universe","Across the boundary between universes lies Qward, the birthplace of Sinestro’s yellow power ring.",.75,.45,-.17],
  ["Zamaron","#ff7cc9","Star Sapphires","Violet crystals fill the heart of this world, home of the Zamarons and the Star Sapphires.",-.6,-.48,-.39],
  ["Odym","#649fff","Blue Lantern Corps","Ganthet and Sayd chose this lush, secluded world as the first home of the Blue Lantern Corps.",.1,-.76,.53],
  ["Ysmault","#fe583a","Red Lantern Corps","The ruins of the Empire of Tears became the birthplace of the Red Lanterns under Atrocitus.",.03,.78,-.33]
];

const stories=[
  ["The Guardians of the Universe","Long before Earth had a Green Lantern, the Guardians of Oa entrusted order to a mechanical force called the Manhunters. After catastrophe struck, they turned to living recruits who could exercise judgment."],
  ["How a ring finds its bearer","When a Green Lantern falls, a ring can search for a successor. Abin Sur’s search led him to test pilot Hal Jordan. The ring looked for the ability to overcome great fear."],
  ["Lanterns of Earth","John Stewart draws on his training as an architect to build intricate constructs. Kyle Rayner approaches them as an artist. Jessica Cruz earned her place by confronting fear that stayed with her long after the danger passed."],
  ["The emotional entities","The Butcher embodies rage, Ophidian avarice, Parallax fear and Ion willpower. Adara carries hope, Proselyte compassion and the Predator love. A bond with one of these beings can transform a Lantern."],
  ["Blackest Night","Black rings swept across the universe and raised the fallen. Facing Nekron, bearers of rival colours discovered that only by combining their lights could they confront the threat."],
  ["Brightest Day","Twelve figures returned to life in the wake of Blackest Night. As the white light revealed a purpose for each of them, their separate paths converged on the fate of Earth."]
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

function globe(i){
  const c=document.createElement("canvas");c.width=c.height=420;
  const g=c.getContext("2d"), tint=worlds[i][1];
  const halo=g.createRadialGradient(210,210,128,210,210,210);
  halo.addColorStop(0,tint+"85");halo.addColorStop(1,tint+"00");
  g.fillStyle=halo;g.fillRect(0,0,420,420);
  g.beginPath();g.arc(210,210,139,0,7);g.clip();
  g.fillStyle=tint;g.fillRect(0,0,420,420);
  for(let y=-139;y<=139;y+=2){
    const span=Math.sqrt(139*139-y*y);
    for(let x=-span;x<span;x+=2){
      const u=Math.asin(x/span)*9+i*5,v=Math.asin(y/139)*12;
      const n=Math.sin(u*.7+Math.cos(v))+Math.sin(v+Math.cos(u*2))+.38*Math.sin(u*4+v*3)+.19*Math.sin(11*v+u*3);
      g.fillStyle=i===1&&n>.3?"#478862":n>1?"#ffffff55":n<-.6?"#00191f50":"#07281d22";
      g.fillRect(210+x,210+y,2.2,2.2);
    }
  }
  if(i===2){
    g.strokeStyle="#115830";g.lineWidth=14;g.beginPath();g.arc(210,210,47,0,7);g.stroke();
    g.fillStyle="#115830";for(const y of [143,260])g.fillRect(153,y,114,16);
  }
  const shade=g.createRadialGradient(122,136,6,115,118,255);
  shade.addColorStop(0,"#ffffff75");shade.addColorStop(.34,"#ffffff00");shade.addColorStop(.76,"#010611c5");shade.addColorStop(1,"#01050b");
  g.fillStyle=shade;g.fillRect(0,0,420,420);
  g.beginPath();g.arc(210,210,138,0,7);g.lineWidth=2;g.strokeStyle=tint+"b0";g.stroke();
  return c;
}

export function initAtlas({audio,reduced}) {
  const get=id=>document.getElementById(id);
  stars(get("stars"),850);
  stories.forEach(([title,body],i)=>{
    const row=document.createElement("details");
    row.innerHTML='<summary><span>0'+(i+1)+'</span>'+title+'</summary><p>'+body+'</p>';
    get("records").append(row);
  });
  const c=get("orbit"),g=c.getContext("2d"), sky=c.parentNode;
  const backdrop=document.createElement("canvas");stars(backdrop,1100);
  const labels=[],buttons=[],textures=[];
  let index=0,angle=0,zoom=1,target=1,drag=null,visible=false,frame=0,prev=0;
  function select(i,focus=true){
    index=i;
    const [name,color,tag,text]=worlds[i];
    get("worlds").style.setProperty("--tone",color);
    get("planetInfo").innerHTML='<p class="eyebrow">'+tag+'</p><h3>'+name+'</h3><p>'+text+'</p>';
    buttons.forEach((b,j)=>b.setAttribute("aria-pressed",String(j===i)));
    target=focus?2.7:1;
    if(focus)audio.ui();
    schedule();
  }
  worlds.forEach(([name],i)=>{
    for(const [id,items] of [["destinations",buttons],["markers",labels]]){
      const b=document.createElement("button");b.textContent=name;
      if(id==="markers")b.tabIndex=-1;
      b.onclick=()=>select(i);
      get(id).append(b);items.push(b);
    }
  });
  get("wide").onclick=()=>{target=1;angle=0;schedule()};
  get("near").onclick=()=>{target=Math.min(4,target+.7);schedule()};
  get("far").onclick=()=>{target=Math.max(1,target-.7);schedule()};
  c.onpointerdown=e=>{drag=e.clientX;c.setPointerCapture(e.pointerId)};
  c.onpointermove=e=>{
    if(drag===null)return;
    angle+=(e.clientX-drag)*.01;drag=e.clientX;schedule();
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
