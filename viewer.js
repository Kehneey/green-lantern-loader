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
  const dock = document.createElement("div");
  dock.className = "ring-controls";
  dock.innerHTML = '<button data-dir="-1" aria-label="Turn ring left">↶</button><button data-charge>Charge ring</button><button data-dir="1" aria-label="Turn ring right">↷</button><button data-reset>Reset</button><output>0%</output>';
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
  const lamp = new THREE.MeshStandardMaterial({metalness:.73,roughness:.28});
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
    lamp.color.copy(enamel.color);
    lamp.emissive.copy(enamel.emissive);
    const portrait=current.panel.querySelector(".portrait");
    renderer.domElement.setAttribute("aria-label",current.name+" ring. Drag to rotate.");
    portrait.append(renderer.domElement);
    portrait.classList.add("ready");
    request();
  }
  function resetView(){yaw=turn=0;pitch=.84;request()}
  function select(i) {
    chargingRequest++; index=i; start=0; drag=null;
    rings.forEach(r=>r.panel.querySelector(".portrait").classList.remove("ready"));
    const r=rings[i];
    r.panel.querySelector(".entry").append(dock);
    level.textContent=levels[i]+"%";
    charge.textContent=levels[i]===100?"Charge again":"Charge ring";
    charge.disabled=false;
    resetView();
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
      if(!battery) {
        const asset=await loader.loadAsync("assets/green_lantern.glb");
        if(requestId!==chargingRequest || !visible) return;
        battery=asset.scene;
        battery.traverse(o=>{if(o.isMesh)o.material=lamp});
        const box=new THREE.Box3().setFromObject(battery);
        const scale=23/box.getSize(new THREE.Vector3()).y;
        battery.scale.multiplyScalar(scale);
        battery.position.copy(box.getCenter(new THREE.Vector3())).multiplyScalar(-scale).add(new THREE.Vector3(-7,0,0));
        scene.add(battery);
      }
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
        start=0;charge.disabled=false;charge.textContent="Charge again";audio.construct(true);
      }
    }
    const intensity=levels[index]/100;
    const pulse=start?(reduced?1:Math.sin(intensity*Math.PI)):0;
    if(battery)battery.visible=!!start;
    lamp.emissiveIntensity=.22+pulse*.7;
    body.position.set(7.4*pulse,-1.1+Math.sin(turn)*.48,2*pulse);
    body.scale.setScalar(1-.44*pulse);
    body.rotation.set(pitch,yaw+Math.sin(turn*.69)*.36,0,"YXZ");
    enamel.emissiveIntensity=.035+.65*intensity+.55*pulse;
    renderer.render(scene,camera);
    if(start||!reduced)request();
  }
  document.addEventListener("ring-selected",e=>select(e.detail));
  document.addEventListener("oath-state",e=>{reciting=e.detail;request()});
  document.addEventListener("corps-reset",()=>{start=0;levels.fill(0)});
  new IntersectionObserver(([e])=>{
    visible=e.isIntersecting;
    if(!visible){chargingRequest++;start=0;charge.disabled=false;return}
    pending??=loaderReady().catch(()=>{dock.textContent="3D view unavailable. Showing ring portrait."});
    request();
  },{rootMargin:"80px"}).observe(host);
}
