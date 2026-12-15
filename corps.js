import {makeViewer} from "./viewer.js";
import {initAtlas} from "./worlds.js";

const $ = id => document.getElementById(id);
const questions = [
  ["A distress signal breaks up. What do you do first?", ["Go in and find the source.",3,0],["Keep a line open. Someone may still be listening.",4,6],["Map the danger before anyone else gets hurt.",2,8]],
  ["What do you notice first in a crowded room?",["The person standing alone.",5,7],["The person everyone listens to.",1,2],["The face you came to see.",6,4]],
  ["A rival asks for help. What matters most?",["They need a second chance.",7,5],["They have something I need.",1,3],["They must answer for what they did.",0,8]],
  ["Your crew has lost its way. What can you offer?",["A reason to keep going.",4,7],["A plan I’ll see through.",3,1],["The truth about what we’ve lost.",8,5]],
  ["What’s hardest for you to let go of?",["An injustice nobody put right.",0,2],["The people I’ve promised to protect.",6,3],["A life I can’t bring back.",8,1]],
  ["You have one last charge. How do you use it?",["Give a dying world another spring.",7,4],["Make the danger clear enough that everyone retreats.",2,0],["Carry someone else’s pain for a while.",5,6]]
];

function makeCard(r, label) {
  const canvas = document.createElement("canvas");
  canvas.width=1440; canvas.height=900;
  const g=canvas.getContext("2d");
  const tone=g.createRadialGradient(1090,420,30,1090,420,950);
  tone.addColorStop(0,r.color);tone.addColorStop(.57,"#0c1d21");tone.addColorStop(1,"#040907");
  g.fillStyle=tone;g.fillRect(0,0,1440,900);
  g.strokeStyle=r.color+"77";
  for(let radius=280;radius<800;radius+=64){g.beginPath();g.arc(1080,420,radius,0,7);g.stroke()}
  g.fillStyle="#030806aa";g.fillRect(0,0,1440,900);
  g.fillStyle=r.color;g.fillRect(76,80,100,8);
  function line(s,y,size,font,color="#f5fff9",w=690){
    g.font=size+"px "+font;g.fillStyle=color;g.fillText(s.toUpperCase(),76,y,w);
  }
  line("Sector 2814   /   "+label,150,29,"Syncopate",r.color);
  line($("callsign").textContent,363,137,"'Bebas Neue', Impact");
  line(r.corp,445,38,"Syncopate");
  line(r.name,578,94,"'Bebas Neue', Impact",r.color);
  line($("lanternId").textContent,765,40,"monospace");
  line("Unofficial fan edition",825,20,"Syncopate","#b7c9bd");
  g.drawImage(r.panel.querySelector("img"),730,90,660,660);
  return canvas;
}

function selection(rings,site,audio) {
  const title=$("questionTitle"), box=$("answers"), art=$("chosenRing");
  let step=0, history=[], choice=3;
  async function save(i,label,share=false){
    const ring=rings[i],img=ring.panel.querySelector("img");
    img.loading="eager";
    try {
      await img.decode();
      const canvas=makeCard(ring,label);
      const blob=await new Promise(done=>canvas.toBlob(done,"image/png"));
      const file=new File([blob],"Sector-2814-"+ring.name+".png",{type:"image/png"});
      if(share && navigator.canShare?.({files:[file]})){
        await navigator.share({files:[file],title:ring.corp});return;
      }
      const link=document.createElement("a");
      link.href=URL.createObjectURL(blob); link.download=file.name;link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    }catch(e){if(e.name!=="AbortError") alert("Could not save the card. Please retry.");}
  }
  $("card").onclick=()=>save(3,"Corps ID");
  function button(label,action){
    const b=document.createElement("button");b.textContent=label;
    b.onclick=()=>{audio.ui();action()};box.append(b);
  }
  function show(focus=true){
    box.replaceChildren();
    $("choose").style.setProperty("--tone","#42ff91");
    art.src=rings[3].panel.querySelector("img").src;
    if(!step){
      title.textContent="Which ring will choose you?";
      box.innerHTML="<p>Six decisions. Nine possible rings. Follow your first instinct.</p>";
      button("Find my ring",()=>{step=1;history=[];show()});
    }else if(step<=questions.length){
      const [prompt,...options]=questions[step-1];
      title.textContent=prompt;
      box.innerHTML='<p class="eyebrow">Decision '+step+' / '+questions.length+'</p>';
      for(const [text,i,j] of options)button(text,()=>{history.push([i,j]);step++;show()});
      button("Back",()=>{step--;history.pop();show()});
    }else{
      const scores=rings.map(()=>0);
      history.forEach(([i,j])=>{scores[i]+=3;scores[j]++});
      const high=Math.max(...scores);
      choice=history.flat().reverse().find(i=>scores[i]===high);
      const r=rings[choice];
      title.textContent=r.name+" chose you.";
      $("choose").style.setProperty("--tone",r.color);
      art.src=r.panel.querySelector("img").src;
      art.animate?.(matchMedia("(prefers-reduced-motion: reduce)").matches ? [] :
        [{transform:"scale(.28) rotate(-24deg)",opacity:0},{transform:"none",opacity:1}],{duration:750,easing:"ease-out"});
      box.innerHTML="<p>"+r.corp+" · "+r.panel.querySelector(".lore").textContent+"</p>";
      button("Explore my ring",()=>{site.selectRing(choice);$("spectrum").scrollIntoView();$("tab-"+r.name.toLowerCase()).focus({preventScroll:true})});
      button("Save result",()=>save(choice,"Ring selection"));
      if(navigator.canShare?.({files:[new File(["test"],"test.png",{type:"image/png"})]}))button("Share result",()=>save(choice,"Ring selection",true));
      button("Try again",()=>{step=0;show()});
    }
    if(focus){
      title.focus({preventScroll:true});
      if (title.getBoundingClientRect().top < 86 || box.getBoundingClientRect().bottom > innerHeight)
        title.scrollIntoView({block:"start"});
    }
  }
  show(false);
  document.addEventListener("corps-reset",()=>{step=0;history=[];show(false)});
}

function playground({constructs,project}) {
  const select=$("patterns"),stage=$("heroStage"),pad=$("pad"),ctx=pad.getContext("2d");
  constructs.names.forEach((name,i)=>select.add(new Option(name,i)));
  let current=0, start, strokes=[];
  function build(i){
    current=i;select.value=String(i);project(i);
  }
  select.onchange=()=>build(Number(select.value));
  $("buildBtn").onclick=()=>build((current+1)%constructs.names.length);
  document.addEventListener("corps-reset",()=>{current=0;select.value="0"});
  stage.onpointerdown=e=>{
    if(e.target.closest("button"))return;
    stage.setPointerCapture(e.pointerId);start=[e.clientX,e.clientY,0];
  };
  stage.onpointermove=e=>{
    if(!start)return;
    const x=e.clientX-start[0],y=e.clientY-start[1];
    start=[e.clientX,e.clientY,start[2]+Math.hypot(x,y)];
    constructs.inspect(x*.013,y*.013);
  };
  stage.onpointerup=()=>{if(start && start[2]<5) $("buildBtn").click();start=null};
  stage.onlostpointercapture=()=>start=null;
  stage.querySelectorAll("[data-view]").forEach(b=>b.onclick=()=>{
    const key=b.dataset.view;
    if(key==="reset")constructs.resetView();
    else constructs.inspect(key==="left"?-.5:key==="right"?.5:0,0,key==="out"?.86:key==="in"?1.16:1);
  });
  const clear=()=>{strokes=[];ctx.clearRect(0,0,640,640);$("project").disabled=true};
  $("draw").onclick=()=>{clear();$("sketch").showModal()};
  $("erase").onclick=clear;
  function point(event){
    const bounds=pad.getBoundingClientRect();
    const x=Math.max(0,Math.min(640,(event.clientX-bounds.left)*640/bounds.width));
    const y=Math.max(0,Math.min(640,(event.clientY-bounds.top)*640/bounds.height));
    const path=strokes.at(-1),prev=path.at(-1);
    if(path.length>=300 || (prev && Math.hypot(x-prev[0],y-prev[1])<6))return;
    path.push([x,y]);
    if(!prev)return;
    ctx.strokeStyle="#49ff97";ctx.lineWidth=10;ctx.lineCap="round";
    ctx.beginPath();ctx.moveTo(...prev);ctx.lineTo(x,y);ctx.stroke();
    $("project").disabled=false;
  }
  pad.onpointerdown=e=>{
    if(!e.isPrimary||strokes.length>=16)return;
    pad.setPointerCapture(e.pointerId);strokes.push([]);point(e);
  };
  pad.onpointermove=e=>{if(pad.hasPointerCapture(e.pointerId))point(e)};
  $("project").onclick=()=>{
    $("sketch").close();
    const paths=strokes.filter(p=>p.length>1).map(p=>p.map(([x,y])=>[(x-320)/258,(320-y)/258]));
    select.selectedIndex=-1;project(undefined,paths);
  };
}

export function initCorps(options){
  const rings=[...document.querySelectorAll(".ring-tabs button")].map(tab=>{
    const panel=$(tab.getAttribute("aria-controls"));
    return {panel,name:tab.textContent,color:tab.style.getPropertyValue("--light"),corp:panel.querySelector(".corps").textContent};
  });
  const toggle=$("menuToggle");
  const close=()=>toggle.setAttribute("aria-expanded","false");
  toggle.onclick=()=>toggle.setAttribute("aria-expanded",String(toggle.getAttribute("aria-expanded")!=="true"));
  document.addEventListener("click",e=>{if(!toggle.contains(e.target))close()});
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&toggle.getAttribute("aria-expanded")==="true"){close();toggle.focus()}});
  playground(options);
  selection(rings,options.site,options.audio);
  makeViewer(options,rings);
  initAtlas(options);
}
