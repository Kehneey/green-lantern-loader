import {makeViewer} from "./viewer.js";
import {initAtlas} from "./worlds.js";
import {initRoster} from "./roster.js";
import {CAPTIONS} from "./oath-captions.js";

const $ = id => document.getElementById(id);
const questions = [
  ["A distress signal breaks up. What do you do first?", ["Go in and find the source.",3,0],["Keep a line open. Someone may still be listening.",4,6],["Map the danger before anyone else gets hurt.",2,8]],
  ["What do you notice first in a crowded room?",["The person standing alone.",5,7],["The person everyone listens to.",1,2],["The face you came to see.",6,4]],
  ["A rival asks for help. What matters most?",["They need a second chance.",7,5],["They have something I need.",1,3],["They must answer for what they did.",0,8]],
  ["Your crew has lost its way. What can you offer?",["A reason to keep going.",4,7],["A plan I’ll see through.",3,1],["The truth about what we’ve lost.",8,5]],
  ["What’s hardest for you to let go of?",["An injustice nobody put right.",0,2],["The people I’ve promised to protect.",6,3],["A life I can’t bring back.",8,1]],
  ["You have one last charge. How do you use it?",["Give a dying world another spring.",7,4],["Make the danger clear enough that everyone retreats.",2,0],["Carry someone else’s pain for a while.",5,6]]
];

// Each phrase corresponds to one decision, in display order.
const motives = [
  ["follow the signal into danger", "keep listening for a survivor", "spot hazards before anyone gets hurt"],
  ["notice the person on their own", "read who holds influence", "look for someone you care about"],
  ["offer a rival another chance", "recognise a useful alliance", "demand accountability"],
  ["give your crew a reason to go on", "commit to a plan", "acknowledge what your crew lost"],
  ["remember an injustice", "honour a promise to protect someone", "keep a lost life in mind"],
  ["restore a dying world", "make the danger impossible to ignore", "share another person’s pain"]
];
const insights = [
  "Your anger has a direction. You want the harm to stop and someone to answer for it.",
  "You look for leverage. Even under pressure, you notice who holds something you need.",
  "You see danger early and know how to make others take it seriously.",
  "You choose a course of action before you know whether it will work.",
  "You leave a way forward open for people who might have given up.",
  "You notice whose burden is heaviest and make room for it.",
  "The people you care about give you a reason to act.",
  "You look for what can still grow after a loss.",
  "You can face an ending and name what others would rather leave unsaid."
];

function explain(box,rings,history,winner){
  const reasons=history.flatMap(([primary,secondary],q)=>{
    if(primary!==winner && secondary!==winner)return [];
    const answer=questions[q].slice(1).findIndex(([,i])=>i===primary);
    return [{weight:primary===winner?3:1,text:motives[q][answer]}];
  }).sort((a,b)=>b.weight-a.weight);
  const reason=document.createElement("p");
  reason.className="decision-reason";
  reason.textContent="You chose to "+reasons.slice(0,2).map(r=>r.text).join(" and to ")+". "+insights[winner];
  box.append(reason);
  const breakdown=document.createElement("details");
  breakdown.className="decision-scores";
  const summary=document.createElement("summary");
  summary.textContent="How your answers scored";
  breakdown.append(summary);
  const note=document.createElement("p");
  note.textContent="Each decision gives three points to one ring and one to another. The latest matching answer breaks a tie, with its secondary point counted last.";
  breakdown.append(note);
  const scores=rings.map((r,i)=>({r,i,score:history.reduce((sum,[a,b])=>sum+(a===i?3:b===i?1:0),0)}));
  const high=scores[winner].score;
  for(const {r,i,score} of scores.sort((a,b)=>b.score-a.score||Number(b.i===winner)-Number(a.i===winner))){
    const row=document.createElement("div");
    row.style.setProperty("--fill",score/high*100+"%");
    row.style.setProperty("--light",r.color);
    row.innerHTML="<span>"+r.name+"</span><i></i><strong>"+score+"</strong>";
    breakdown.append(row);
  }
  box.append(breakdown);
}

// A portrait ID card (1080 × 1350, the shape social feeds show whole):
// the ring, its name, the bearer's callsign, Lantern ID, charge time and the
// first line of that ring's oath.
async function makeCard(r, label) {
  await Promise.all([
    document.fonts.load('400 120px "Bebas Neue"'),
    document.fonts.load('600 30px Inter'),
    document.fonts.load('400 30px Inter')
  ]).catch(()=>{});
  const W=1080,H=1350,canvas=document.createElement("canvas");
  canvas.width=W;canvas.height=H;
  const g=canvas.getContext("2d");
  g.fillStyle="#020605";g.fillRect(0,0,W,H);
  const glow=g.createRadialGradient(W/2,470,40,W/2,470,720);
  glow.addColorStop(0,r.color+"66");glow.addColorStop(.45,r.color+"18");glow.addColorStop(1,"#02060500");
  g.fillStyle=glow;g.fillRect(0,0,W,H);
  g.strokeStyle=r.color+"40";g.lineWidth=2;
  for(const [rad,dash] of [[350,[]],[392,[6,14]],[300,[]]]){g.setLineDash(dash);g.beginPath();g.arc(W/2,470,rad,0,Math.PI*2);g.stroke()}
  g.setLineDash([]);
  g.drawImage(r.panel.querySelector("img"),W/2-300,170,600,600);
  const text=(s,x,y,font,color,align="left",spacing=0)=>{
    g.font=font;g.fillStyle=color;g.textAlign=align;
    if("letterSpacing" in g)g.letterSpacing=spacing+"px";
    g.fillText(s,x,y);
    if("letterSpacing" in g)g.letterSpacing="0px";
  };
  text("SECTOR 2814",72,96,"600 24px Inter","#cfe9dc","left",7);
  text(label.toUpperCase(),W-72,96,"600 24px Inter",r.color,"right",7);
  g.fillStyle=r.color;g.fillRect(72,118,72,5);
  text(r.corp.toUpperCase(),W/2,860,"600 26px Inter","#cfe9dc","center",9);
  g.shadowColor=r.color;g.shadowBlur=40;
  text(r.name.toUpperCase(),W/2,1000,"400 168px 'Bebas Neue', Impact, sans-serif",r.color,"center",4);
  g.shadowBlur=0;
  if(r.line) text("“"+r.line+"”",W/2,1062,"400 30px Inter","#e6f3ec","center");
  g.fillStyle="#ffffff22";g.fillRect(72,1110,W-144,1);
  const rows=[["Callsign",$("callsign").textContent],["Lantern ID",$("lanternId").textContent],["Charge",$("chargeTime").textContent]];
  rows.forEach(([k,v],i)=>{
    const x=72+i*(W-144)/3;
    text(k.toUpperCase(),x,1162,"600 20px Inter","#8fb3a2","left",4);
    text(v||"—",x,1206,"400 44px 'Bebas Neue', Impact, sans-serif","#f5fff9","left",1.5);
  });
  text("KEHNEEY.GITHUB.IO/GREEN-LANTERN-LOADER",W/2,1290,"600 18px Inter","#6f9483","center",5);
  return canvas;
}

function firstLine(ring){
  const data=CAPTIONS[ring.track];
  if(!data) return "";
  return data.lines[0].map(([w])=>w).join(" ").replace(/[,;.—-]+$/,"");
}

function selection(rings,site,audio) {
  const title=$("questionTitle"), box=$("answers"), art=$("chosenRing"), stage=$("choose");
  const artBox=art.parentElement, siteEl=$("site");
  let step=0, history=[], choice=3;
  async function save(i,label,share=false){
    const ring=rings[i],img=ring.panel.querySelector("img");
    img.loading="eager";
    try {
      await img.decode();
      const canvas=await makeCard({...ring,line:firstLine(ring)},label);
      const blob=await new Promise(done=>canvas.toBlob(done,"image/png"));
      const file=new File([blob],"Sector-2814-"+ring.name+".png",{type:"image/png"});
      if(share && navigator.canShare?.({files:[file]})){
        await navigator.share({files:[file],title:ring.corp,text:"The "+ring.name+" ring chose me. Sector 2814."});return;
      }
      const link=document.createElement("a");
      link.href=URL.createObjectURL(blob); link.download=file.name;link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    }catch(e){if(e.name!=="AbortError") alert("Could not save the card. Please retry.");}
  }
  $("card").onclick=()=>save(3,"Corps ID");
  function button(label,action,cls){
    const b=document.createElement("button");b.type="button";
    b.innerHTML="<span>"+label+"</span>";
    if(cls)b.className=cls;
    b.onclick=()=>{audio.ui();action(b)};box.append(b);return b;
  }
  function tint(color){
    stage.style.setProperty("--tone",color);
    if(color) siteEl.style.setProperty("--tone",color); else siteEl.style.removeProperty("--tone");
    siteEl.classList.toggle("is-chosen",!!color);
  }
  function show(focus=true){
    site.stopOath();
    box.replaceChildren();
    box.classList.remove("is-locked");
    tint("");
    stage.style.setProperty("--tone","#42ff91");
    art.src=rings[3].panel.querySelector("img").src;
    if(!step){
      title.textContent="Which ring will choose you?";
      box.innerHTML="<p>Six decisions. Nine possible rings. Follow your first instinct.</p>";
      button("Find my ring",()=>{step=1;history=[];show()},"lead");
    }else if(step<=questions.length){
      const [prompt,...options]=questions[step-1];
      title.textContent=prompt;
      box.innerHTML='<p class="eyebrow">Decision '+step+' / '+questions.length+'</p>';
      box.insertAdjacentHTML("beforeend",'<div class="quiz-progress" aria-hidden="true"><i style="width:'+((step-1)/questions.length*100)+'%"></i></div>');
      for(const [text,i,j] of options){
        const b=button(text,()=>{
          if(box.classList.contains("is-locked"))return;
          box.classList.add("is-locked");
          b.classList.add("is-picked");b.setAttribute("aria-pressed","true");
          box.querySelectorAll("button").forEach(o=>{if(o!==b)o.setAttribute("aria-disabled","true")});
          const bar=box.querySelector(".quiz-progress i");if(bar)bar.style.width=(step/questions.length*100)+"%";
          setTimeout(()=>{history.push([i,j]);step++;show()},matchMedia("(prefers-reduced-motion: reduce)").matches?200:520);
        },"answer");
      }
      button("Back",()=>{step--;history.pop();show()},"quiet");
    }else{
      const scores=rings.map(()=>0);
      history.forEach(([i,j])=>{scores[i]+=3;scores[j]++});
      const high=Math.max(...scores);
      choice=history.flat().reverse().find(i=>scores[i]===high);
      reveal(choice);
    }
    if(focus){
      title.focus({preventScroll:true});
      if (title.getBoundingClientRect().top < 86 || box.getBoundingClientRect().bottom > innerHeight)
        title.scrollIntoView({block:"start"});
    }
  }
  // The reveal is a moment: the page takes the ring's colour, the spectrum
  // turns to it, and its oath plays over the ring with captions.
  function reveal(i){
    const r=rings[i];
    title.textContent=r.name+" chose you.";
    tint(r.color);
    site.selectRing(i);
    art.src=r.panel.querySelector("img").src;
    art.animate?.(matchMedia("(prefers-reduced-motion: reduce)").matches ? [] :
      [{transform:"scale(.28) rotate(-24deg)",opacity:0},{transform:"none",opacity:1}],{duration:750,easing:"ease-out"});
    box.innerHTML='<p class="eyebrow">'+r.corp+'</p>';
    explain(box,rings,history,i);
    const note=document.createElement("small");note.setAttribute("role","status");note.className="choice-note";
    const play=()=>site.playOath({track:r.track,label:r.name,host:artBox,stage,button:hear,note,section:stage});
    const hear=button("Hear its oath",()=>hear.classList.contains("playing")?site.stopOath():play(),"lead oath-play");
    hear.dataset.idle="Hear its oath";
    box.append(note);
    const row=document.createElement("div");row.className="choice-actions";box.append(row);
    const add=(label,fn)=>{const b=button(label,fn,"quiet");row.append(b)};
    add("Explore my ring",()=>{site.stopOath();site.selectRing(i);$("spectrum").scrollIntoView();$("tab-"+r.name.toLowerCase()).focus({preventScroll:true})});
    add("Save ID card",()=>save(i,"Ring selection"));
    if(navigator.canShare?.({files:[new File(["test"],"test.png",{type:"image/png"})]}))add("Share",()=>save(i,"Ring selection",true));
    add("Try again",()=>{step=0;show()});
    if(audio.isUnlocked() && !audio.isMuted()) play();
  }
  show(false);
  document.addEventListener("corps-reset",()=>{step=0;history=[];show(false)});
}

function record(){
  const toggle=$("recordToggle"),card=$("recordCard");
  const set=open=>{toggle.setAttribute("aria-expanded",String(open));card.hidden=!open};
  toggle.onclick=()=>set(card.hidden);
  document.addEventListener("click",e=>{if(!card.hidden&&!e.target.closest(".record"))set(false)});
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!card.hidden){set(false);toggle.focus()}});
  document.addEventListener("corps-reset",()=>set(false));
}

function playground({constructs,project}) {
  const select=$("patterns"),stage=$("heroStage"),pad=$("pad"),ctx=pad.getContext("2d");
  constructs.names.forEach((name,i)=>select.add(new Option(name,i)));
  let current=-1, start, strokes=[];
  function build(i){
    current=i;select.value=String(i);project(i);
  }
  select.onchange=()=>build(Number(select.value));
  $("buildBtn").onclick=()=>build(stage.closest(".has-construct")?(Math.max(current,0)+1)%constructs.names.length:0);
  document.addEventListener("corps-reset",()=>{current=-1;select.value="0"});
  stage.onpointerdown=e=>{
    if(e.target.closest("button,select"))return;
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
  const undo=document.createElement("button");
  undo.type="button";undo.textContent="Undo";
  $("erase").before(undo);
  undo.onclick=()=>{
    strokes.pop();
    ctx.clearRect(0,0,640,640);
    for(const path of strokes){
      ctx.beginPath();
      path.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
      ctx.stroke();
    }
    undo.disabled=!strokes.length;
    $("project").disabled=!strokes.some(p=>p.length>1);
  };
  const clear=()=>{undo.disabled=true;strokes=[];ctx.clearRect(0,0,640,640);$("project").disabled=true};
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
    pad.setPointerCapture(e.pointerId);strokes.push([]);undo.disabled=false;point(e);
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
    return {panel,name:tab.textContent,color:tab.style.getPropertyValue("--light"),corp:panel.querySelector(".corps").textContent,track:panel.querySelector(".oath-play").dataset.track};
  });
  const toggle=$("menuToggle");
  const close=()=>toggle.setAttribute("aria-expanded","false");
  toggle.onclick=()=>toggle.setAttribute("aria-expanded",String(toggle.getAttribute("aria-expanded")!=="true"));
  document.addEventListener("click",e=>{if(!toggle.contains(e.target))close()});
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&toggle.getAttribute("aria-expanded")==="true"){close();toggle.focus()}});
  record();
  playground(options);
  selection(rings,options.site,options.audio);
  makeViewer(options,rings);
  initAtlas({...options,rings});
  initRoster(options);
}
