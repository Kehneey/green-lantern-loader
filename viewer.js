import {batteryFor,designs} from "./battery.js";
import * as THREE from "three";
import {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";
import {MeshoptDecoder} from "three/addons/libs/meshopt_decoder.module.js";
import {RoomEnvironment} from "three/addons/environments/RoomEnvironment.js";

const details = [
  ["Atrocitus","Red plasma","Rage can drown out judgment."],
  ["Larfleeze","Copies of fallen rivals","Possession makes cooperation difficult."],
  ["Sinestro","Fear constructs","Courage weakens fear’s grip."],
  ["John Stewart","Hard-light constructs","A lapse in focus can break a construct."],
  ["Saint Walker","Healing and amplification","Its full potential needs nearby willpower."],
  ["Indigo-1","Teleportation and borrowed light","Channeling another colour requires a nearby source."],
  ["Carol Ferris","Protective crystal","Devotion can become obsession."],
  ["Kyle Rayner","Restoring life","Balancing the seven lights takes discipline."],
  ["Black Hand","Reanimation","White light can break its hold."]
];

export function makeViewer({audio, reduced, low}, rings) {
  const host = document.getElementById("spectrum");
  const field = spectrumField(low);
  const dock = document.createElement("div");
  dock.className = "ring-controls";
  dock.innerHTML = '<button data-dir="-1" aria-label="Turn ring left">↶</button><button data-charge>Charge ring</button><button data-dir="1" aria-label="Turn ring right">↷</button><button data-reset>Reset</button><output>0%</output><button data-battery aria-pressed="false">View battery</button>';
  const level = dock.querySelector("output"), charge = dock.querySelector("[data-charge]");
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32,1,.05,300);
  camera.position.z = 56;
  const body = new THREE.Group();
  scene.add(body);
  const light = new THREE.DirectionalLight(0xffffff, 1.35);
  light.position.set(6,8,9);
  scene.add(light, new THREE.HemisphereLight(0xeaffff,0x405472,.65));
  let renderer, model, battery, index=3, visible=false, pending, frame=0, reciting=false;
  let yaw=0, pitch=.84, drag, start=0, last=0, turn=0;
  const levels = rings.map(()=>0);
  let chargingRequest = 0;
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const metal = new THREE.MeshStandardMaterial({color:0xbdc6d0,metalness:.89,roughness:.29,envMapIntensity:.5});
  const dark = new THREE.MeshStandardMaterial({color:0x22202d,metalness:.75,roughness:.34});
  const enamel = new THREE.MeshStandardMaterial({metalness:.17,roughness:.45,envMapIntensity:.09});
  const batteries = new Map();
  const toggle = dock.querySelector("[data-battery]");
  let inspecting=false;
  function inspect(value){
    inspecting=value;
    toggle.setAttribute("aria-pressed",String(value));
    toggle.textContent=value?"View ring":"View battery · "+designs[index];
    if(renderer) renderer.domElement.setAttribute("aria-label",rings[index].name+" "+(value?designs[index]+" battery":"ring"));
    resetView();
  }
  function mountBattery(){
    if(!batteries.has(index))batteries.set(index,batteryFor(index,rings[index].color));
    battery=batteries.get(index);scene.add(battery);
  }
  toggle.onclick=()=>{if(!battery)mountBattery();inspect(!inspecting);audio.ui()};
  const relief = new THREE.MeshStandardMaterial({color:0xf7fbf9,metalness:.38,roughness:.32,envMapIntensity:.42});
  const loaderReady = async () => {
    const asset = await loader.loadAsync("assets/rings.glb");
    renderer = new THREE.WebGLRenderer({alpha:true,antialias:!low});
    renderer.setSize(low ? 420 : 800,low ? 420 : 800,false);
    const env = new RoomEnvironment();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(env,.04).texture;
    pmrem.dispose(); env.dispose?.();
    model = asset.scene;
    const canvas=renderer.domElement;
    canvas.className="ring-live";
    canvas.onpointerdown=e=>{
      // On touch screens a sideways swipe changes ring; the turn buttons rotate.
      if(e.pointerType==="touch") return;
      canvas.setPointerCapture(e.pointerId);
      drag=[e.clientX,e.clientY];
    };
    canvas.onpointermove=e=>{
      if(!drag) return;
      yaw+=(e.clientX-drag[0])*.017;
      pitch+=(e.clientY-drag[1])*.017;
      drag=[e.clientX,e.clientY]; request();
    };
    canvas.onlostpointercapture=()=>drag=null;
    paint();
  };

  function paint() {
    if(!model) return;
    const current=rings[index];
    body.clear();
    const add = source => {
      const obj=source.clone();
      const badge=obj.name.startsWith("Emblem");
      obj.material=badge ? ([1,2,7].includes(index) ? dark : relief) :
        obj.name.startsWith("Enamel") ? enamel : index===8 ? dark : metal;
      body.add(obj);
    };
    model.getObjectByName("Willpower").children.filter(o=>!o.name.startsWith("Emblem")).forEach(add);
    model.getObjectByName(current.name).children.filter(o=>o.name.startsWith("Emblem")).forEach(add);
    enamel.color.set(["#d11020","#ff6d11","#fecc06","#00a75a","#00a2ee","#4330be","#c21385","#f5fff8","#10101e"][index]);
    enamel.emissive.set(current.color);
    const portrait=current.panel.querySelector(".portrait");
    renderer.domElement.setAttribute("aria-label",current.name+" ring. Drag to rotate.");
    portrait.append(field.canvas);
    portrait.append(renderer.domElement);
    portrait.classList.add("ready");
    request();
  }
  function resetView(){yaw=turn=0;pitch=.84;request()}
  function select(i) {
    if(battery)scene.remove(battery);
    battery=null;
    chargingRequest++; index=i; start=0; drag=null;
    rings.forEach(r=>r.panel.querySelector(".portrait").classList.remove("ready"));
    const r=rings[i];
    r.panel.querySelector(".entry").append(dock);
    level.textContent=levels[i]+"%";
    charge.textContent=levels[i]===100?"Charge again":"Charge ring";
    charge.disabled=false;toggle.disabled=false;
    inspect(false);
    paint();
  }
  rings.forEach(({panel},i)=>{
    const [who,gift,limit]=details[i];
    const info=document.createElement("details");
    info.innerHTML="<summary>Bearer and abilities</summary><p><b>"+who+"</b> · "+gift+". "+limit+"</p>";
    panel.querySelector(".lore").after(info);
  });
  dock.querySelectorAll("[data-dir]").forEach(b=>b.onclick=()=>{yaw+=Number(b.dataset.dir)*.55;request()});
  dock.querySelector("[data-reset]").onclick=resetView;
  charge.onclick=async()=>{
    // A tap can arrive before the first intersection notification.
    const rect=host.getBoundingClientRect();
    visible=rect.bottom>0 && rect.top<window.innerHeight;
    if(!visible) return;
    const requestId=++chargingRequest;
    charge.disabled=true;
    try {
      pending??=loaderReady();
      await pending;
      if(requestId!==chargingRequest) return;
      if(!model) throw new Error("Unable to load ring");
      if(!battery)mountBattery();
      inspect(false);toggle.disabled=true;
      start=performance.now();audio.ui();request();
    } catch {if(requestId===chargingRequest){charge.textContent="Retry charge";charge.disabled=false}}
  };
  // While an oath recites, the ring sits dimmed behind the captions: no need to draw it.
  function request(){if(visible && model && !reciting && !frame)frame=requestAnimationFrame(draw)}
  function draw(time){
    frame=0;
    if(!visible) return;
    if(!reduced && !drag) turn+=Math.min(50,time-last)*.001;
    last=time;
    if(start){
      levels[index]=Math.max(0,Math.min(100,Math.floor((time-start)/28)));
      level.textContent=levels[index]+"%";
      if(levels[index]===100){
        start=0;charge.disabled=false;toggle.disabled=false;charge.textContent="Charge again";audio.construct(true);
      }
    }
    const intensity=levels[index]/100;
    const pulse=start?(reduced?1:Math.min(1,Math.sin(intensity*Math.PI)*4)):0;
    body.visible=!inspecting;
    if(battery){
      battery.visible=inspecting||!!start;
      battery.position.set(inspecting?0:-7,index===3?-1.4:0,0);
      battery.scale.setScalar(inspecting?1.28:.83*pulse);
      battery.rotation.set(inspecting?pitch-.84:0,inspecting?yaw+.27*Math.sin(turn):.31,0,"YXZ");
      battery.userData.lens.emissiveIntensity=.55+pulse*1.5;
    }
    body.position.set(7.4*pulse,-3.55+1.8*pulse+Math.sin(turn)*.32,2*pulse);
    body.scale.setScalar(.78-.24*pulse);
    body.rotation.set(pitch,yaw+Math.sin(turn*.69)*.36,0,"YXZ");
    enamel.emissiveIntensity=.035+.65*intensity+.55*pulse;
    field.paint(index,turn,intensity,pulse,rings[index].color);
    renderer.render(scene,camera);
    if(start||!reduced)request();
  }
  document.addEventListener("ring-selected",e=>select(e.detail));
  document.addEventListener("oath-state",e=>{reciting=e.detail;request()});
  document.addEventListener("corps-reset",()=>{levels.fill(0);select(index)});
  new IntersectionObserver(([e])=>{
    visible=e.isIntersecting;
    if(!visible){chargingRequest++;start=0;charge.disabled=false;toggle.disabled=false;return}
    pending??=loaderReady().catch(()=>{dock.textContent="3D view unavailable. Showing ring portrait."});
    request();
  },{rootMargin:"80px"}).observe(host);
}


// One transparent layer shared by the nine portraits. Use the viewer clock so
// visibility, narration and reduced motion stop both layers together.
function spectrumField(low) {
  const canvas=document.createElement('canvas');
  canvas.setAttribute('aria-hidden','true');
  canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
  const size=canvas.width=canvas.height=low?360:640;
  const g=canvas.getContext('2d');
  const tau=Math.PI*2, sin=Math.sin, cos=Math.cos;
  const polar=(a,r)=>[r*cos(a),r*sin(a)];
  function path(points,color,alpha,width=1,fill=false){
    g.globalAlpha=alpha;
    g.beginPath();
    g.moveTo(...points[0]);
    for(let j=1;j<points.length;j++) g.lineTo(...points[j]);
    if(fill){g.fillStyle=color;g.fill()}
    else {g.strokeStyle=color;g.lineWidth=width;g.stroke()}
  }
  function arc(r,a,b,color,alpha,width=1){
    g.beginPath();g.arc(0,0,r,a,b);g.lineWidth=width;
    g.strokeStyle=color;g.globalAlpha=alpha;g.stroke();
  }
  let stamp=-1,previous=-1;
  function paint(i,t,charge,flare,hue){
    const tick=Math.floor(t*(low?20:30));
    if(i===previous && stamp===tick && !flare && charge===paint.charge)return;
    previous=i;stamp=tick;paint.charge=charge;
    g.setTransform(size/500,0,0,size/500,size/2,size/2);
    g.clearRect(-250,-250,500,500);
    g.globalCompositeOperation='source-over';
    const aura=g.createRadialGradient(0,0,46,0,0,249);
    aura.addColorStop(0,i===8?'#010109':hue);
    aura.addColorStop(.56,i===8?'#04040a':hue);
    aura.addColorStop(1,'transparent');
    g.globalAlpha=i===8?.98:.11+.1*charge+.17*flare;
    g.fillStyle=aura;g.fillRect(-250,-250,500,500);
    g.globalCompositeOperation='lighter';
    const radius=173+charge*9+flare*13;
    for(let j=0;j< (low?64:112);j++){
      const seed=(j*.618034)%1, a=j*2.4+t*.05;
      const phase=(seed+t*(i===0?.34:i===8?.23:.09))%1;
      const r=i===8?230-phase*120:109+phase*126;
      const drift=i===0?.14*sin(phase*8+j):i===1?phase*1.9:0;
      const [x,y]=polar(a+drift,r);
      const len=i===0?8+seed*15:i===8?-13:1+seed;
      path([[x,y],polar(a+drift,r+len)],j%5?hue:'#fff',sin(phase*Math.PI)*(.28+seed*.48),1+seed);
    }
    switch(i){
      case 0: // branching fissures and incandescent ejecta
        for(let j=0;j<17;j++){
          const a=j*tau/17;
          const line=Array.from({length:13},(_,k)=>polar(a+.05*sin(k*13+j*5+t*2)+.08*sin(k*.5+j+t),98+k*(9+2*sin(j))));
          path(line,hue,.09,9);path(line,j%3?hue:'#ff8c42',.52+.23*sin(j+t*2),1.5);
          path([line[7],polar(a+.14,183),polar(a+.11,192)],'#ff4d19',.4);
        } break;
      case 1: // tightly coiled amber filaments
        for(let j=0;j<8;j++){
          const a=j*tau/8+t*.38;
          const line=Array.from({length:62},(_,k)=>polar(a+k*.035,207-k*1.55+7*sin(t+j)));
          path(line,hue,.06,10);path(line,j%2?hue:'#ffbf52',.68,1.4);
          arc(207+7*sin(t+j),a,a+.12,'#ffe2ad',.95,3);
        } break;
      case 2:
        for(let j=0;j<32;j++){
          const a=j*tau/32,tip=194+36*sin(j*43+t*3);
          const shard=[polar(a-.08,128),polar(a+.09,tip),polar(a+.05,161),polar(a+.12,151)];
          path(shard,hue,.18,1,true);path(shard,hue,.7,1.3);
        } break;
      case 3:
        for(const r of [radius-16,radius+15,radius+29])arc(r,0,tau,hue,.46);
        for(let j=0;j<12;j++){
          const a=j*tau/12+t*.055;
          path([polar(a,radius),polar(a+tau/12,radius)],hue,.75,1.4);
          arc(radius+22,a+.04,a+.42,hue,.55,3);
          for(let k=0;k<5;k++)path([polar(a+k*tau/60,208),polar(a+k*tau/60,k?212:220)],hue,.7);
        } break;
      case 4:
        for(let j=0;j<18;j++){
          const a=j*.35+.23*sin(t*.28+j);
          arc(radius+15*sin(j+t*.55),a,a+.9,j%4?hue:'#c0f5ff',.035,32);
          arc(radius+29*cos(j+t*.34),a,a+.42,'#adf2ff',.2);
        } break;
      case 5:
        for(let j=0;j<20;j++){
          path(Array.from({length:129},(_,k)=>{
            const a=k*tau/128;
            return polar(a,radius+20*sin(3*a+t*.7+j*.13)+18*cos(5*a-t*.6)+j*1.45-14);
          }),j%5?hue:'#dbbdff',.26);
        } break;
      case 6:
        for(let j=0;j<14;j++){
          const a=j*tau/14+.045*sin(t+j);
          const tip=polar(a,205+22*sin(j*8+t)),root=polar(a,119),mid=polar(a,169);
          for(const side of [-1,1]){
            const facet=[tip,polar(a+side*.13,165),root,mid,tip];
            path(facet,hue,side<0?.26:.09,1,true);path(facet,'#ff89dc',.55);
          }
        } break;
      case 7:
        for(let j=0;j<72;j++){
          const a=j*tau/72+t*.08,color='hsl('+j*5+' 92% 70%)';
          const outer=181+43*Math.pow(cos(a*4-t*.5),8);
          path([polar(a,105),polar(a,outer),polar(a+.065,166)],color,.19,1,true);
          arc(radius,a,a+.09,color,.95,3);
          if(j%9===0)path([polar(a,117),polar(a,231)],'#fff',.75);
        } break;
      case 8:
        for(let j=0;j<32;j++){
          const a=j*2.4-t*.19;
          path(Array.from({length:42},(_,k)=>polar(a+k*.026,221-k*2.55+8*sin(j))),hue,.27);
        }
        arc(radius,0,tau,'#b9c3ff',.46,1.2);
        arc(radius,t*.4,t*.4+.68,'#e2e8ff',.95,2);
    }
  }
  return {canvas,paint};
}
