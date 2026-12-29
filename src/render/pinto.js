// Local metres from the mapped crossing. u runs up Pinto, v up Rodríguez.
const angle=Math.atan2(62,130), C=Math.cos(angle), S=Math.sin(angle);
const lots=[
  {bank:true, side:1, end:43.2, back:43.1, cut:5.1, h:13.85, bays:7},
  {bank:false, side:-1, end:28.8, back:30.9, cut:3.4, h:7.3, bays:4},
];
const setback=7.85;
export function cornerPoint(u,v) {
  return [88+u*C-v*S,54+u*S+v*C];
}
export function pintoLot(x,s) {
  const u=(x-88)*C+(s-54)*S, v=(s-54)*C-(x-88)*S;
  return lots.some(l=>u>5 && u<l.end+.4 && v*l.side>5 && v*l.side<l.back+.4);
}

// Original masonry and shop glazing, baked at startup. No network requests.
function paint(c,l,w,door) {
  const {bank,h}=l, n=door?1:l.bays;
  const scale=c.canvas.height/(h+1);
  c.setTransform(c.canvas.width/w,0,0,scale,c.canvas.width/2,0);
  const box=(x,y,a,b,color)=>{c.fillStyle=color;c.fillRect(x-a/2,h-y-b,a,b);};
  const gradient=(x,y,u,v,...colors)=>{
    const g=c.createLinearGradient(x,h-y,u,h-v);
    colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));
    return g;
  };
  let state=bank?602:499;
  const rand=()=> (state=Math.imul(1664525,state)+1013904223>>>0)/4294967296;
  const stone=bank?'#e5e2d7':'#ddc9a8';
  box(0,-1,w,h+1,gradient(0,0,0,h,'#a69783',stone,stone,'#aaa093'));
  for(let j=0;j<h/.46;j++){
    const y=j*.46;
    for(let x=-w/2+j%2*.63;x<w/2+.7;x+=1.26){
      box(x,y,1.23,.45,'rgba(84,59,38,'+rand()*.085+')');
      box(x,y,.013,.46,'#654d3626');
    }
    box(0,y,w,.029,'#39271750');box(0,y-.034,w,.023,'#fff9eab0');
  }
  for(let j=0;j<1200*w;j++)box((rand()-.5)*w,rand()*h,.042,.026,rand()>.5?'#fff2':'#29170320');
  box(0,-1,w,bank?2.57:1.69,gradient(0,0,0,1.57,'#49423c','#897b6e','#514941'));
  function ledge(x,y,a){
    box(x,y-.42,a,.42,gradient(0,y-.42,0,y,'#36251500','#382817a8'));
    box(x,y,a,.15,'#eedfc7');
    box(x,y+.15,a,.033,'#fffbec');
  }
  function opening(x,y,a,b,arched) {
    const r=a/2,top=h-y-b+(arched?r:0);
    function outline(p) {
      c.beginPath();c.moveTo(x-r-p,h-y);c.lineTo(x-r-p,top);
      if(arched)c.arc(x,top,r+p,Math.PI,0);
      else c.lineTo(x+r+p,top);
      c.lineTo(x+r+p,h-y);c.closePath();
    }
    for(const [p,color] of [[.29,'#8b8072'],[.25,stone],[.16,'#b1a592'],[.09,'#43362c']]){
      outline(p);c.fillStyle=color;c.fill();
    }
    c.save();outline(0);c.clip();
    box(x,y,a,b,gradient(x-r,y,x+r,y+b,'#29241e','#625345','#26231f','#161917'));
    if(!bank){
      // Warm pools of light, back bar, table silhouettes and reflected trees.
      for(let k=0;k<4;k++){
        const v=x+(rand()-.5)*a,t=y+1.48+rand()*1.2;
        const glow=c.createRadialGradient(v,h-t,.03,v,h-t,1.17);
        glow.addColorStop(0,'#ffd98db0');glow.addColorStop(1,'#d3832700');
        box(v,t-1.2,2.4,2.4,glow);
        box(v,t,.026,y+b-t,'#211f1b');
        c.beginPath();c.arc(v,h-t,.072,0,7);c.fillStyle='#fff4bd';c.fill();
      }
      for(let i=0;i<3;i++){
        const t=y+.7+.36*i;
        box(x,t,a,.06,'#26170e');
        for(let j=0;j<11;j++)box(x+(rand()-.5)*a,t+.06,.052,.1+.16*rand(),rand()>.5?'#541e0f':'#354024');
      }
      if(!door)for(let k=-1;k<=1;k++){
        box(x+k*.77,.98,.68,.08,'#130f0c');box(x+k*.77,.37,.07,.61,'#181311');
        box(x+k*.77+.25,.45,.25,.39,'#33251c');
      }
    }
    box(x,y,a,b,gradient(0,y,0,y+b,'#181e2322','#a0afbc4a','#28374299','#141d2066'));
    for(let i=0;i<30;i++)box(x+(rand()-.5)*a,y,.03+rand()*.16,rand()*b,'#111b242a');
    if(!bank){
      for(let i=0;i<3;i++){
        const px=x+(i-1)*a*.29, py=y+2.15+(i%2)*.25;
        const light=c.createRadialGradient(px,h-py,.045,px,h-py,.77);
        light.addColorStop(0,'#fffcde');light.addColorStop(.18,'#ffbb5291');light.addColorStop(1,'#e7921e00');
        box(px,py-.77,1.54,1.54,light);
        box(px,py,.022,y+b-py,'#251912');
        c.fillStyle='#fffbd1';c.beginPath();c.arc(px,h-py,.083,0,7);c.fill();
      }
    }
    if(door)for(const side of [-1,1]){
      const px=x+side*a*.25;
      box(px,y+.31,a*.42,.62,'#60391f');box(px,y+.4,a*.33,.42,'#402618');
      box(px,y+.42,a*.29,.37,'#805633');
    }
    const frame=bank?'#211e1b':'#52301c';
    for(const d of [-1,0,1]){
      box(x+d*(r-.09),y,.117,b,frame);
      box(x+d*(r-.09)+.05,y,.012,b,'#f2c996');
    }
    for(const t of [.18,.73])box(x,y+b*t,a,.07,frame);
    if(arched){
      for(let i=1;i<9;i++){
        c.beginPath();c.moveTo(x,top);c.lineTo(x+r*Math.cos(i*Math.PI/9),top-r*Math.sin(i*Math.PI/9));
        c.lineWidth=.04;c.strokeStyle='#151516';c.stroke();
      }
      for(let k=-4;k<=4;k++)box(x+k*.21,y,.035,b-r,'#121e21');
    }
    if(door)for(const k of [-1,1])box(k*.18,1.04,.037,.64,'#deb26f');
    c.restore();
    if(!door)ledge(x,y-.17,a+.56);
  }
  for(let i=0;i<n;i++){
    const x=w*((i+.5)/n-.5);
    if(door)opening(0,.12,bank?3.45:2.72,bank?5.59:3.75,false);
    else if(bank){
      opening(x,1.73,2.21,4.46,true);
      opening(x,8.23,1.94,3.28,false);
      ledge(x,11.77,2.65);
      box(x,6.03,.42,.61,'#e7e0ce');
    }else opening(x,.73,w/n-.81,3.44,false);
  }
  ledge(0,h-.74,w);
  if(door){
    const y=bank?6.56:4.85;
    box(0,y-.5,w-.24,1.11,bank?'#504839':'#e3cfb3');
    c.textAlign='center';c.textBaseline='middle';
    c.save();c.translate(0,h-y);c.scale(.01,.01);
    c.font=bank?'bold 43px serif':'bold 86px serif';
    c.fillStyle='#36261c';c.fillText(bank?'BANCO COMERCIAL':'Ideal',3,5,w*88);
    c.fillStyle=bank?'#f3db98':'#806345';c.fillText(bank?'BANCO COMERCIAL':'Ideal',0,0,w*88);
    c.restore();
  }
}

export function pintoCorner({w,site,unit,height}) {
  const T=THREE, pi=Math.PI;
  streetPost(w,site,unit);
  for(const lot of lots){
    const {bank,side,end,back,cut,h,bays}=lot;
    const lo=setback, hi=lo+cut, middle=lo+cut/2;
    const base=height(...cornerPoint(middle,side*middle));
    const stone=bank?0xd7d2c5:0xdac7a8, trim=bank?0xf2ead7:0xe4ccac;
    function section(u,v,a){
      const add=site(...cornerPoint(u,side*v),angle+a);
      add.root.position.y=base;
      return add;
    }
    // Two returns and a diagonal entrance span the actual clipped corner.
    const body=section(0,0,0);
    body((hi+end)/2,h/2-.65,-side*(lo+back)/2,end-hi,h+1.3,back-lo,stone);
    body(middle,h/2-.65,-side*(hi+back)/2,cut,h+1.3,back-hi,stone);
    body.finish();
    function front(add,width,door){
      const n=door?1:bays, step=width/n;
      if(door)add(0,h/2-.65,-cut*.365,width,h+1.3,cut*.73,stone);
      const map=w.texture(door?512:1536,bank?768:512,c=>paint(c,lot,width,door));
      map.anisotropy=4;
      const material=new T.MeshLambertMaterial({map});
      if(!bank){
        material.emissiveMap=map;
        material.emissive.setHex(0xffc383);
        material.emissiveIntensity=.52;
      }
      w.mesh(add.root,new T.PlaneGeometry(width,h+1),material,
        0,(h-1)/2,.033);
      for(const [y,t,d,color] of [[h-.75,.13,.27,0x877766],[h-.56,.24,.52,trim],[h,.24,.32,stone],
        [bank?7.48:5.72,.14,.24,trim]])add(0,y,.09,width+.11,t,d,color);
      if(bank){
        for(let i=0;i<Math.floor(width/.36);i++)
          add(-width/2+.16+i*.36,h-.91,.19,.19,.24,.24,trim);
        for(let i=0;i<n;i++){
          const x=step*(i+.5)-width/2;
          if(!door){
            add(x,11.94,.16,2.83,.18,.42,trim);
            add(x,8.07,.15,2.56,.19,.35,trim);
            for(let j=0;j<13;j++){
              const a=(j+.5)*pi/13;
              add(x+1.25*Math.cos(a),5.09+1.25*Math.sin(a),.13,.29,.29,.24,trim,undefined,a);
            }
          }
          add(x,h+.41,0,step,.86,.31,stone);
          add(x,h+.87,0,step,.13,.41,trim);
        }
      }else if(!door){
        for(let i=0;i<=n;i++)
          add(i*step-width/2,2.49,.12,.34,4.96,.25,stone);
        add(0,3.21,.42,width,.12,.89,0x493528);
        add(0,3.08,.85,width,.22,.1,0x583326);
        for(let i=0;i<n;i++)add((i+.5)*step-width/2,3.09,.91,step*.82,.032,.04,0xdac08e);
      }
      if(door){
        add(0,-.14,.27,width,.48,.58,0x908679);
        for(const k of [-1,1]){
          const x=k*(bank?1.84:1.43);
          add(x,bank?2.91:2,.14,.14,bank?5.7:3.93,.24,0x513621);
          add(k*.16,1.28,.14,.041,.67,.09,0xb1864f);
        }
      }
      if(door && bank){
        for(const sign of [-1,1]){
          for(const x of [2.22,3.04]){
            add(sign*x,3.42,.52,.55,6.45,.55,trim,unit);
            for(const y of [.44,6.32,6.59])add(sign*x,y,.52,.71,.26,.71,stone);
          }
          add(sign*1.74,10.04,.38,3.91,.34,.69,trim,undefined,-sign*.39);
          add(sign*2.06,14.78,0,1.48,1.16,.65,trim,undefined,-sign*.35);
        }
        add(0,7.24,.43,width+.25,.34,1.06,trim);
        for(let k=-9;k<=9;k++){
          add(k*.344,8.18,.24,.058,1.18,.11,0x292d32);
          add(k*.344,8.77,.24,.11,.11,.11,0x62563e);
        }
        add(0,8.71,.25,6.42,.064,.14,0x252625);
        add(0,14.78,.17,2.59,2.47,.85,stone);
        add(0,16.05,.17,2.84,.26,.97,trim);
        const face=w.mesh(add.root,new T.CircleGeometry(.71,32),new T.MeshBasicMaterial({color:0x293033}),0,14.92,.61);
        face.name='Óculo de la ochava';
        for(let j=0;j<24;j++){
          const a=j*pi/12;
          add(.81*Math.cos(a),14.92+.81*Math.sin(a),.62,.21,.23,.16,trim,undefined,a);
        }
      }
      add.finish();
    }
    front(section((hi+end)/2,lo,bank?0:pi),end-hi,false);
    front(section(lo,(hi+back)/2,-pi/2),back-hi,false);
    front(section(middle,middle,bank?-pi/4:-3*pi/4),cut*Math.SQRT2,true);
  }
}

// Project the street walls and the clipped corner, keeping the crossing open.
export function cornerShadows(casters) {
  function wall(u,v,x,s,h){
    const [a,b]=cornerPoint(u,v), [e,n]=cornerPoint(x,s);
    casters.push(['wall',(a+e)/2,(b+n)/2,h,(a-e)/2,(b-n)/2]);
  }
  for(const {side,back,end,h,cut} of lots){
    const a=setback,b=a+cut;
    wall(a,side*b,a,side*back,h);
    wall(a,side*b,b,side*a,h);
    if(side>0) wall(b,a,end,a,h);
  }
}

// Two faces per blade, with the arrow reversed when read from behind.
function streetPost(w,site,unit) {
  const T=THREE, [x,s]=cornerPoint(-6.5,-6.4);
  const post=site(x,s,angle);
  post(0,1.92,0,.091,3.9,.091,0x353739,unit);
  post(0,.25,0,.17,.54,.17,0x27292b,unit);
  post(0,3.94,0,.56,.055,.44,0x1e2739,undefined,.26);
  for(const [i,name] of ['Gral. Pinto','Gral. Rodríguez'].entries()){
    const a=i?-Math.PI/2:0;
    for(const side of [1,-1]){
      const sign=w.texture(512,128,c=>{
        c.fillStyle='#151823';
        c.beginPath();c.roundRect(1,1,510,126,19);c.fill();
        c.lineWidth=2;c.strokeStyle='#656779';c.stroke();
        c.fillStyle='#f1f1e9';c.textAlign='center';c.font='bold 45px Arial';
        c.fillText(name,side>0?204:308,61,351);
        c.font='bold 29px Arial';
        c.fillText(i?'500':'600',side>0?63:451,105);
        c.fillText(i?'400':'700',side>0?350:162,105);
        if(side<0){c.translate(512,0);c.scale(-1,1);}
        c.fillRect(395,55,82,17);
        c.beginPath();c.moveTo(447,31);c.lineTo(480,63);c.lineTo(447,97);
        c.strokeStyle='#f1f1e9';c.lineWidth=15;c.stroke();
      });
      const plane=w.mesh(post.root,new T.PlaneGeometry(1.78,.445),
        new T.MeshBasicMaterial({map:sign,alphaTest:.4}),
        Math.sin(a)*side*.069,2.72+i*.50,Math.cos(a)*side*.069);
      plane.rotation.y=a+(side<0?Math.PI:0);
    }
  }
  post.finish();
}
