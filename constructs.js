import * as THREE from "three";

// Green-light constructs for the ending. Each one is built systematically: a
// drawing frame appears, each part's outline is traced in order, then the
// parts fly in one by one and lock onto their outlines, the finished construct
// flares and is named, holds, and finally breaks apart.
//
// Constructs are made from simple, low-poly parts so their edges read as hard
// light. Units: the finished object is roughly 2.4 units across.

const GREEN = 0x2dff7e;
const EDGE = 0xc6ffdc;

const cyl = (rTop, rBottom, h, seg = 10) => new THREE.CylinderGeometry(rTop, rBottom, h, seg);
const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
const ball = (r, detail = 1) => new THREE.IcosahedronGeometry(r, detail);

// Each part: geometry, position, optional rotation and scale.
const p = (geo, pos, rot = [0, 0, 0], scale = [1, 1, 1]) => ({ geo, pos, rot, scale });

const hoop = (r, thickness, arc = Math.PI * 2) => new THREE.TorusGeometry(r, thickness, 10, 64, arc);
const capsule = (r, h) => new THREE.CapsuleGeometry(r, h, 6, 18);

function feather(length) {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.quadraticCurveTo(length * .42, .03, length, .45);
  s.quadraticCurveTo(length * .77, -.06, 0, -.16);
  s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: .05, bevelSize: .018, bevelThickness: .025, bevelSegments: 3 });
}

const BLUEPRINTS = [
  {
    name: "Lantern shield",
    parts: () => [
      p(new THREE.SphereGeometry(1.19, 48, 28), [0,0,0], [0,0,0], [1,1,.16]),
      p(hoop(1.19,.065), [0,0,0]),
      p(hoop(1.06,.018), [0,0,.1]),
      ...Array.from({length: 6}, (_, i) => p(hoop(1.3,.028,.87), [0,0,-.06], [0,0,i*Math.PI/3])),
      ...Array.from({length:12},(_,i)=>{
        const a=i*Math.PI/6;
        return p(box(.125,.032,.052),[1.12*Math.cos(a),1.12*Math.sin(a),.08],[0,0,a]);
      }),
      p(hoop(.47,.122), [0,0,.27]),
      ...[-1,1].map(k => p(box(1.19,.205,.15), [0,k*.6,.24]))
    ]
  },
  {
    name: "Power gauntlet",
    parts: () => [
      p(cyl(.46,.58,.68,32),[0,-.88,0]),
      ...[-1.2,-.98,-.6].map(y => p(hoop(.52,.05),[0,y,0],[Math.PI/2,0,0])),
      p(ball(.66,3),[0,.03,0],[0,0,0],[1.05,1,.68]),
      ...[-.51,-.17,.17,.51].map(x => p(capsule(.18,.45),[x,.59-Math.abs(x)*.24,.16],[.32,0,-x*.16])),
      ...[-.51,-.17,.17,.51].map(x => p(capsule(.165,.21),[x,.45-Math.abs(x)*.24,.44],[-.3,0,0])),
      p(capsule(.21,.55),[-.34,.03,.53],[0,0,-1.08])
    ]
  },
  {
    name: "Emerald wings",
    parts: () => [
      ...[-1,1].flatMap(k=>Array.from({length:5},(_,j)=>
        p(feather(.93-.076*j),[k*.26,.18-.113*j,.09-.022*j],[0,k<0?Math.PI:0,k*(.34-.22*j)]))),
      p(hoop(.28,.075),[0,0,.18]),
      ...[-1,1].map(k=>p(box(.76,.12,.14),[0,k*.35,.18])),
      ...Array.from({length:10}, (_,i) => {
        const k = i%2 ? 1 : -1, j = Math.floor(i/2);
        return p(feather(1.27-j*.11), [k*.28,.24-.135*j,-.04*j], [0,k<0?Math.PI:0,k*(.22-.17*j)]);
      })
    ]
  },
  {
    name: "Orbital beacon",
    parts: () => [
      ...[-1,1].flatMap(k=>[.23,.4].map(y=>p(hoop(Math.sqrt(.57**2-y**2),.014),[0,k*y,0],[Math.PI/2,0,0]))),
      p(ball(.57,3),[0,0,0]),
      ...[0,1,2,3].map(i=>p(hoop(.62,.018),[0,0,0],[0,i*Math.PI/4,0])),
      ...[0,1,2].flatMap(i=>[
        p(hoop(.91+i*.17,.027),[0,0,0],[1.08,0,i*1.04]),
        p(ball(.095,2),new THREE.Vector3(.91+i*.17,0,0).applyEuler(new THREE.Euler(1.08,0,i*1.04)).toArray())
      ])
    ]
  },
  {
    name: "Aurora bridge",
    parts: () => [
      p(box(2.84,.09,.57),[0,-.45,0]),
      ...[-1,1].flatMap(k=>[
        p(hoop(1.34,.045,Math.PI),[0,-.44,k*.27],[0,0,0],[1,.76,1]),
        ...Array.from({length:9},(_,j)=>{
          const x=(j-4)*.28,h=Math.sqrt(1.34**2-x*x)*.76;
          return p(cyl(.016,.016,h),[x,h/2-.44,k*.27]);
        })
      ]),
      ...[-1,1].map(k=>p(cyl(.13,.23,.62,8),[k*1.12,-.81,0]))
    ]
  },
  {
    name: "Sledgehammer",
    parts: () => [
      p(cyl(0.1, 0.12, 0.55), [0, -1.1, 0]),
      p(cyl(0.07, 0.07, 1.8), [0, -0.05, 0]),
      p(box(1.25, 0.55, 0.55), [0, 0.95, 0]),
      p(box(0.12, 0.66, 0.66), [-0.68, 0.95, 0]),
      p(box(0.12, 0.66, 0.66), [0.68, 0.95, 0])
    ]
  },
  {
    name: "Brick wall",
    parts: () => {
      // Built row by row, bottom up, with the joints staggered like real brickwork.
      const bricks = [];
      for (let row = 0; row < 4; row++) {
        const y = -0.75 + row * 0.34;
        if (row % 2 === 0) {
          for (const x of [-0.66, 0, 0.66]) bricks.push(p(box(0.6, 0.3, 0.32), [x, y, 0]));
        } else {
          bricks.push(p(box(0.27, 0.3, 0.32), [-0.83, y, 0]));
          for (const x of [-0.33, 0.33]) bricks.push(p(box(0.6, 0.3, 0.32), [x, y, 0]));
          bricks.push(p(box(0.27, 0.3, 0.32), [0.83, y, 0]));
        }
      }
      return bricks;
    }
  },
  {
    name: "Rubber duck, 40 ft",
    parts: () => [
      p(ball(0.78), [0, -0.25, 0], [0, 0, 0], [1.25, 0.8, 0.9]),
      p(new THREE.ConeGeometry(0.22, 0.55, 6), [-1.05, 0.05, 0], [0, 0, 1.1]),
      p(ball(0.45), [0.55, 0.62, 0]),
      p(new THREE.ConeGeometry(0.17, 0.42, 6), [1.08, 0.55, 0], [0, 0, -Math.PI / 2]),
      p(ball(0.07, 0), [0.72, 0.78, 0.36])
    ]
  },
  {
    name: "Ladder to the moon",
    parts: () => {
      const parts = [p(box(0.12, 2.5, 0.12), [-0.5, 0, 0]), p(box(0.12, 2.5, 0.12), [0.5, 0, 0])];
      for (let i = 0; i < 6; i++) parts.push(p(box(1.0, 0.08, 0.08), [0, -1.0 + i * 0.4, 0]));
      return parts;
    }
  },
  {
    name: "Catapult",
    parts: () => [
      p(box(2.0, 0.22, 0.9), [0, -0.85, 0]),
      p(cyl(0.3, 0.3, 0.14, 10), [-0.7, -1.05, 0.52], [Math.PI / 2, 0, 0]),
      p(cyl(0.3, 0.3, 0.14, 10), [0.7, -1.05, 0.52], [Math.PI / 2, 0, 0]),
      p(box(0.14, 0.9, 0.14), [0.25, -0.35, 0.3]),
      p(box(0.14, 0.9, 0.14), [0.25, -0.35, -0.3]),
      p(box(1.9, 0.12, 0.12), [0, 0.05, 0], [0, 0, 0.5]),
      p(ball(0.26, 0), [-0.85, -0.42, 0])
    ]
  },
  {
    name: "Umbrella",
    parts: () => [
      p(cyl(0.04, 0.04, 2.0, 6), [0, -0.1, 0]),
      p(new THREE.TorusGeometry(0.2, 0.045, 5, 10, Math.PI), [0.2, -1.1, 0], [0, 0, Math.PI]),
      p(new THREE.ConeGeometry(1.25, 0.6, 8, 1, true), [0, 0.75, 0]),
      p(ball(0.08, 0), [0, 1.1, 0])
    ]
  }
];

const easeOutBack = t => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);
const easeIn = t => t * t;

export function createConstructs({ container, audio, reducedMotion = false, lowPower = false, onStatus = () => {} }) {
  // The construct layer is a second WebGL canvas. It is only created when the
  // first construct is built, so it costs nothing until the ending.
  let renderer = null;
  let failed = false;

  function ensureRenderer() {
    if (renderer || failed) return Boolean(renderer);

    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: !lowPower });
    } catch (error) {
      failed = true;
      return false;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, lowPower ? 1.25 : 2));
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.className = "construct-layer";
    renderer.domElement.setAttribute("aria-hidden", "true");
    container.appendChild(renderer.domElement);
    resize();
    return true;
  }

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 4000);
  camera.position.set(0, 0, 1000);

  const live = [];
  let nextBlueprint = 0;
  const view = { yaw: 0, pitch: 0, zoom: 1 };
  function inspect(dx = 0, dy = 0, factor = 1) {
    view.yaw += dx;
    view.pitch = THREE.MathUtils.clamp(view.pitch + dy, -1.5, 1.5);
    view.zoom = THREE.MathUtils.clamp(view.zoom * factor, .65, 1.26);
  }
  function resetView() { Object.assign(view, { yaw: 0, pitch: 0, zoom: 1 }); }
  const clock = { value: 0 };
  let needsClear = false;

  function resize(area = null) {

    if (!renderer) return;

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    renderer.setSize(w, h);
    camera.left = -w / 2;
    camera.right = w / 2;
    camera.top = h / 2;
    camera.bottom = -h / 2;
    camera.updateProjectionMatrix();
    if (!area) return;
    const unit = Math.min(210, w / 3.9, h / 3.9, area.size / 3.65);
    for (const c of live) {
      for (const obj of [c.root, c.frame.group]) {
        obj.position.set(area.x - w / 2, h / 2 - area.y, obj.position.z);
        obj.scale.setScalar(unit);
      }
      c.unit = unit;
      c.label.style.left = area.x + "px";
      c.label.style.top = (area.y + unit * 1.7) + "px";
    }
  }

  function makePart(spec, index, count) {
    // View-dependent rim, moving energy front and a translucent emerald interior.
    const faceMaterial = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { time: clock, power: { value: 0 } },
      vertexShader: `
        varying vec3 vN;
        varying vec3 vP;
        void main(){
          vN = normalMatrix * normal;
          vP = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
        }`,
      fragmentShader: `
        varying vec3 vN;
        varying vec3 vP;
        uniform float power;
        uniform float time;
        void main(){
          vec3 n = normalize(vN);
          float rim = pow(1.0-abs(n.z),2.2);
          float sun = max(0.,dot(n,normalize(vec3(-.4,.8,.45))));
          float wave = pow(.5+.5*cos(6.*vP.y+2.*vP.x-time*3.),14.);
          float lines = .5+.5*sin(96.*vP.y-time*5.);
          vec3 glass = vec3(.008,.78,.23)*(.48+.52*sun+.16*lines);
          float facet = pow(max(0.,dot(reflect(normalize(vec3(.48,-.73,-.44)),n),vec3(0.,0.,1.))),22.);
          float ripple = pow(.5+.5*cos(26.*length(vP.xy)-time*4.),9.);
          vec3 color = glass + vec3(.56,1.,.76)*facet + vec3(.02,.13,.05)*ripple + vec3(.42,1.,.59)*rim + vec3(.09,.36,.17)*wave;
          gl_FragColor = vec4(color,min(1.,power*(2.2+rim*2.+wave*.6)));
        }`
    });

    const edgeMaterial = new THREE.LineBasicMaterial({
      color: EDGE,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    const holder = new THREE.Group();
    const face = new THREE.Mesh(spec.geo, faceMaterial);
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(spec.geo, 20), edgeMaterial);

    for (const obj of [face, edges]) {
      obj.rotation.set(...spec.rot);
      obj.scale.set(...spec.scale);
      holder.add(obj);
    }

    // Each part flies in from outside the object, along the line from the
    // object's centre through the part.
    const home = new THREE.Vector3(...spec.pos);
    const dir = home.clone();
    if (dir.lengthSq() < 0.01) dir.set(0, 1, 0);
    dir.normalize();
    dir.x += (Math.random() - 0.5) * 0.6;
    dir.y += (Math.random() - 0.5) * 0.6;
    dir.z = 0.4 + Math.random() * 0.6;
    const from = home.clone().addScaledVector(dir.normalize(), .22 + Math.random() * .23);

    from.y = -1.6;
    from.x *= .13;
    holder.position.copy(from);
    holder.scale.setScalar(0.2);

    return { holder, faceMaterial, edgeMaterial, home, from, index, count, locked: false };
  }

  // Blueprint outlines, one per part, so they can be traced in build order.
  function makeGhosts(specs) {
    return specs.map(spec => {
      const material = new THREE.LineBasicMaterial({
        color: GREEN,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });

      const lines = new THREE.LineSegments(new THREE.EdgesGeometry(spec.geo, 20), material);
      lines.position.set(...spec.pos);
      lines.rotation.set(...spec.rot);
      lines.scale.set(...spec.scale);
      return { lines, material };
    });
  }

  // A technical drawing frame: fine grid, and corner brackets. It faces the
  // viewer and does not spin with the construct.
  function makeFrame() {
    const points = [];
    const half = 1.55;
    const step = half / 4;

    for (let i = -4; i <= 4; i++) {
      points.push(-half, i * step, 0, half, i * step, 0);
      points.push(i * step, -half, 0, i * step, half, 0);
    }

    const gridGeometry = new THREE.BufferGeometry();
    gridGeometry.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
    const gridMaterial = new THREE.LineBasicMaterial({
      color: GREEN,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    const corners = [];
    const c = half + 0.12;
    const arm = 0.3;
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      corners.push(sx * c, sy * c, 0, sx * (c - arm), sy * c, 0);
      corners.push(sx * c, sy * c, 0, sx * c, sy * (c - arm), 0);
    }

    const cornerGeometry = new THREE.BufferGeometry();
    cornerGeometry.setAttribute("position", new THREE.Float32BufferAttribute(corners, 3));
    const cornerMaterial = new THREE.LineBasicMaterial({
      color: EDGE,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    const group = new THREE.Group();
    group.add(new THREE.LineSegments(gridGeometry, gridMaterial));
    group.add(new THREE.LineSegments(cornerGeometry, cornerMaterial));

    return { group, gridMaterial, cornerMaterial };
  }

  // `maxSize` (px) caps the construct so it fits a given space.
  function spawn(x, y, labelLayer, maxSize = Infinity, index, strokes) {
    if (!ensureRenderer()) return;

    // One projection at a time. Bound GPU work even on rapid taps.
    while (live.length > 1) dispose(live.shift());
    const building = live.filter(c => c.phase !== "dissolve");
    if (building.length) {
      building[0].phase = "dissolve";
      building[0].t = 0;
    }

    resetView();
    if (index !== undefined) nextBlueprint = index;
    const blueprint = strokes ? {
      name: "Your construct",
      parts: () => strokes.map(path => {
        const points = path.map(([x, y], j) => new THREE.Vector3(x, y, .14 * Math.sin(j / path.length * Math.PI)));
        const line = new THREE.CatmullRomCurve3(points);
        return p(new THREE.TubeGeometry(line, Math.min(180, points.length * 3), .047, 10), [0,0,0]);
      })
    } : BLUEPRINTS[nextBlueprint];
    if (!strokes) nextBlueprint = (nextBlueprint + 1) % BLUEPRINTS.length;

    const specs = blueprint.parts();
    const w = container.clientWidth;
    const h = container.clientHeight;
    const unit = Math.min(210, w / 3.9, h / 3.9, maxSize / 3.65);

    const cx = x;
    const cy = y;
    const px = cx - w / 2;
    const py = h / 2 - cy;

    const root = new THREE.Group();
    root.position.set(px, py, 0);
    root.scale.setScalar(unit);
    root.rotation.set(.15, -.32, 0);

    const frame = makeFrame();
    frame.group.position.set(px, py, -200);
    frame.group.scale.setScalar(unit);
    scene.add(frame.group);

    const ghosts = makeGhosts(specs);
    ghosts.forEach(ghost => root.add(ghost.lines));

    const parts = specs.map((spec, i) => {
      const part = makePart(spec, i, specs.length);
      root.add(part.holder);
      return part;
    });

    const pulse = new THREE.Mesh(
      new THREE.RingGeometry(1.25, 1.3, 64),
      new THREE.MeshBasicMaterial({ color: EDGE, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    root.add(pulse);
    // One draw call for a rising stream of light, with a softer edge on each spark.
    let sparks;
    if(!reducedMotion){
      const g=new THREE.BufferGeometry(), n=lowPower?58:155;
      const seeds=Float32Array.from({length:n*3},()=>Math.random());
      g.setAttribute("position",new THREE.BufferAttribute(seeds,3));
      sparks=new THREE.Points(g,new THREE.ShaderMaterial({
        transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,
        uniforms:{time:clock,strength:{value:1}},
        vertexShader:`
          uniform float time;
          varying float brightness;
          void main(){
            float t=fract(position.y+time*(.28+.25*position.x));
            float a=position.z*6.283+1.8*t;
            float r=(.12+1.45*smoothstep(0.,.68,t))*(.55+.45*position.x);
            vec3 p=vec3(r*cos(a),-1.58+t*3.04,r*sin(a));
            brightness=sin(t*3.14159);
            gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
            gl_PointSize=2.+position.z*4.;
          }`,
        fragmentShader:`
          uniform float strength;
          varying float brightness;
          void main(){
            float f=max(0.,1.-length(gl_PointCoord-.5)*2.);
            gl_FragColor=vec4(.37,1.,.64,strength*brightness*f*f);
          }`
      }));
      sparks.frustumCulled=false;
      root.add(sparks);
    }

    const label = document.createElement("div");
    label.className = "construct-label";
    label.textContent = blueprint.name;
    label.style.left = `${cx}px`;
    label.style.top = `${cy + unit * 1.7}px`;
    labelLayer.appendChild(label);

    scene.add(root);

    // Timeline: draw the frame, trace each part's outline, then assemble.
    const traceGap = Math.min(.15, .82 / specs.length);
    const traceEnd = 0.6 + traceGap * specs.length + 0.3;
    const stagger = Math.min(.18, 1.5 / specs.length);
    const assembleEnd = traceEnd + stagger * specs.length + 0.5;

    live.push({
      name: blueprint.name,
      root,
      frame,
      ghosts,
      parts,
      pulse, sparks,
      label,
      phase: "build",
      t: 0,
      traceGap,
      traceEnd,
      stagger,
      assembleEnd,
      locked: 0,
      unit, age: 0
    });

    onStatus(`Blueprint · ${blueprint.name}`);
    needsClear = true;
  }

  function dispose(construct) {
    for (const group of [construct.root, construct.frame.group]) {
      group.traverse(obj => {
        obj.geometry?.dispose();
        obj.material?.dispose();
      });
      scene.remove(group);
    }
    construct.label.remove();
  }

  function update(dt) {
    if (!renderer) return;

    if (!reducedMotion) clock.value += dt;
    if (!live.length) {
      if (needsClear) {
        renderer.render(scene, camera);
        needsClear = false;
      }
      return;
    }

    for (let i = live.length - 1; i >= 0; i--) {
      const c = live[i];
      c.t += dt;
      if(c.sparks)c.sparks.material.uniforms.strength.value=c.phase==="build"?1.65:c.phase==="hold"?.68:Math.max(0,.68-c.t*2);

      if (!reducedMotion) c.age += dt;
      c.root.scale.setScalar(c.unit * view.zoom);
      c.root.rotation.y = view.yaw + .4 * Math.sin(c.age * .74 - .75);
      c.root.rotation.x = view.pitch + .13 * Math.cos(c.age * .63);

      if (c.phase === "build") {
        // 1. The drawing frame appears.
        const frameIn = Math.min(c.t / 0.5, 1);
        c.frame.gridMaterial.opacity = frameIn * 0.07;
        c.frame.cornerMaterial.opacity = frameIn * 0.7;

        // 2. Each part's outline is traced, in build order.
        c.ghosts.forEach((ghost, index) => {
          if (c.parts[index].locked) return;
          const k = Math.min(Math.max((c.t - 0.5 - index * c.traceGap) / 0.35, 0), 1);
          ghost.material.opacity = k * 0.35;
        });

        // 3. Parts fly in and lock onto their outlines, one after another.
        for (const part of c.parts) {
          const start = c.traceEnd + part.index * c.stagger;
          const k = Math.min(Math.max((c.t - start) / 0.5, 0), 1);
          if (k <= 0) continue;

          const e = reducedMotion ? 1 : easeOutBack(k);
          part.holder.position.lerpVectors(part.from, part.home, Math.min(e, 1.08));
          part.holder.scale.setScalar(0.2 + 0.8 * Math.min(e, 1.05));
          part.edgeMaterial.opacity = Math.min(1, k * 2.2);
          part.faceMaterial.uniforms.power.value = 0.14 * k;

          if (k >= 1 && !part.locked) {
            part.locked = true;
            part.lockFlash = 0.3;
            c.locked += 1;
            c.ghosts[part.index].material.opacity = 0;
            audio.construct(false);
            onStatus(`Assembling · ${c.locked} / ${c.parts.length}`);
          }

          if (part.lockFlash > 0) {
            part.lockFlash -= dt;
            part.faceMaterial.uniforms.power.value = 0.14 + Math.max(0, part.lockFlash) * 1.6;
          }
        }

        // 4. Complete: flare, name it, hold.
        if (c.t >= c.assembleEnd) {
          c.phase = "hold";
          c.t = 0;
          c.ghosts.forEach(ghost => (ghost.material.opacity = 0));
          c.label.classList.add("is-on");
          audio.construct(true);
          onStatus(`Construct complete · ${c.name}`);
        }
      } else if (c.phase === "hold") {
        const k = reducedMotion ? 1 : Math.min(c.t / 0.8, 1);
        c.pulse.material.opacity = (1 - k) * 0.9;
        c.pulse.scale.setScalar(1 + k * 0.8);
        c.pulse.quaternion.copy(c.root.quaternion).invert();

        c.frame.gridMaterial.opacity = (1 - k) * 0.07;
        c.frame.cornerMaterial.opacity = 0.7 * (1 - k * 0.6);

        const glow = .26 + (reducedMotion ? 0 : .035 * Math.sin(c.t * 3));
        for (const part of c.parts) {
          part.faceMaterial.uniforms.power.value = glow + (1 - k) * 0.35;
          part.edgeMaterial.opacity = .78;
        }

      } else {
        // 5. Break apart: the last part built goes first.
        c.label.classList.remove("is-on");
        let alive = false;

        for (const part of c.parts) {
          const start = (part.count - 1 - part.index) * 0.06;
          const k = Math.min(Math.max((c.t - start) / 0.6, 0), 1);
          if (k < 1) alive = true;

          const e = easeIn(k);
          if (part.locked && !reducedMotion) part.holder.position.lerpVectors(part.home, part.from, e * 0.5);
          part.holder.scale.setScalar(Math.min(part.holder.scale.x, Math.max(0.01, 1 - e * 0.6)));
          part.edgeMaterial.opacity = Math.min(part.edgeMaterial.opacity, 1 - k);
          part.faceMaterial.uniforms.power.value = Math.min(part.faceMaterial.uniforms.power.value, (1 - k) * .24);
        }

        c.ghosts.forEach(ghost => (ghost.material.opacity = 0));
        c.pulse.material.opacity = 0;
        c.frame.gridMaterial.opacity = 0;
        c.frame.cornerMaterial.opacity = Math.max(0, c.frame.cornerMaterial.opacity - dt * 2);

        if (!alive) {
          dispose(c);
          live.splice(i, 1);
        }
      }
    }

    needsClear = true;
    renderer.render(scene, camera);
  }

  function clear() {
    nextBlueprint = 0;
    while (live.length) dispose(live.pop());
    needsClear = true;
  }

  // Build one centred in a given open area of the screen.
  function spawnCenter(labelLayer, area = null, index, strokes) {
    if (!area) {
      spawn(container.clientWidth / 2, container.clientHeight * 0.52, labelLayer);
      return;
    }
    spawn(area.x, area.y, labelLayer, area.size, index, strokes);
  }

  return { names: BLUEPRINTS.map(b => b.name), inspect, resetView, spawn, spawnCenter, update, resize, clear };
}
