import * as T from "three";

// The lens faces +Z. All nine housings share the viewer's studio lighting.
export const designs = ["Ember crown","Vault","Prism","Beacon","Twin orbits","Pilgrim’s staff","Crystal bloom","Solar halo","Eclipse"];
export function batteryFor(i, hue) {
  const group = new T.Group();
  const color = new T.Color(hue);
  const shell = new T.MeshStandardMaterial({color:color.clone().multiplyScalar(i===8?.055:.53),metalness:.74,roughness:.27});
  const trim = new T.MeshStandardMaterial({color:color.clone().lerp(new T.Color(0xffffff),.26),metalness:.68,roughness:.21});
  const glass = new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.64,roughness:.18});
  const dark = new T.MeshStandardMaterial({color:0x091317,metalness:.69,roughness:.32});
  const core = new T.MeshBasicMaterial({color: i===8 ? 0x010306 : color.clone().lerp(new T.Color(0xffffff),.64)});
  function add(geometry,material,x=0,y=0,z=0,roll=0){
    const part=new T.Mesh(geometry,material);
    part.position.set(x,y,z);part.rotation.z=roll;group.add(part);return part;
  }
  const hoop=(r,t,m,z=0,segments=64)=>add(new T.TorusGeometry(r,t,10,segments),m,0,0,z);
  const drum=(top,bottom,h,y,m,n=40)=>add(new T.CylinderGeometry(top,bottom,h,n),m,0,y);
  function fin(a,r,w,h,m,z=0){
    const f=add(new T.OctahedronGeometry(1),m,-Math.sin(a)*r,Math.cos(a)*r,z,a);
    f.scale.set(w,h,w*.8);return f;
  }
  function handle(radius,height,segments){
    add(new T.TorusGeometry(radius,.32,10,segments,Math.PI),trim,0,height);
  }
  const around=(n,fn)=>{for(let j=0;j<n;j++) fn(j*Math.PI*2/n,j)};
  add(new T.SphereGeometry(5,36,24),shell).scale.set(1,1,.83);
  switch(i){
    case 0:
      drum(3.8,2.2,2,-5,shell,6);
      for(const side of [-1,1]){
        fin(side*.49,6,1.42,4.3,shell);
        fin(side*1.15,5.9,.75,2.8,trim);
        fin(side*.3,6,.54,2.7,glass);
      }
      handle(2.5,4.3,20);break;
    case 1:
      drum(5.25,5.25,7.6,0,shell,8);
      for(const side of [-1,1]){
        drum(5.5,5.5,.58,side*3.68,trim,8);
        drum(4,4,.36,side*4.27,glass,8);
      }
      handle(3.25,4.25,4);hoop(4.3,.27,trim,4.9,8);break;
    case 2:
      hoop(7,.58,shell,0,3).rotation.z=Math.PI/2;
      hoop(7.85,.12,glass,0,3).rotation.z=Math.PI/2;
      around(3,a=>fin(a,6,1.03,2.35,trim));break;
    case 3:
      for(const side of [-1,1]){
        drum(side>0?4.8:2.4,side>0?2.4:4.8,2.6,side*5,shell);
        drum(4.91,4.91,.45,side*6.36,trim);
        drum(3.38,3.38,.24,side*4.64,glass);
      }
      handle(4.1,6.3,40);break;
    case 4:
      for(const side of [-1,1]){
        const ring=hoop(7.9,.28,trim);ring.rotation.set(.87,side*.58,side*.44);
        fin(side*.44,5.6,.94,2.8,glass);
      }
      drum(3.5,1.5,2.8,-5,shell);break;
    case 5:
      group.children[0].scale.set(.89,.92,.8);
      drum(.92,.46,7,-7,shell,10);
      for(const y of [-5,-6,-9,-10]) drum(1,1,.29,y,trim);
      for(const side of [-1,1])fin(side*.76,5.8,1.13,3.36,trim);
      fin(0,6,.85,2.6,glass);break;
    case 6:
      around(8,(a,j)=>fin(a,5.35,1.59,j%2?2.1:3.8,j%2?trim:shell));
      around(8,a=>fin(a,4.81,.55,1.94,glass,1.32));break;
    case 7:
      hoop(7.56,.16,glass);hoop(6.88,.32,trim);
      around(16,(a,j)=>fin(a,6.45,.45,j%2?1.24:2.7,j%2?shell:trim));break;
    case 8:
      hoop(7,.56,shell);hoop(6.47,.1,glass);
      around(6,a=>fin(a,6,1.12,2.65,dark));break;
  }
  const z=i===1?5.15:4.05;
  add(new T.SphereGeometry(3.38,32,20),dark,0,0,z).scale.z=.32;
  hoop(3.27,.32,trim,z+.21);
  hoop(2.82,.135,glass,z+.64);
  add(new T.SphereGeometry(2.49,32,20),glass,0,0,z+.59).scale.z=.42;
  hoop(1.89,.085,core,z+1.3);
  add(new T.SphereGeometry(1.55,24,14),core,0,0,z+1.52).scale.z=.28;
  group.userData.lens=glass;
  return group;
}
