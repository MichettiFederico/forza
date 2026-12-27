// Local rendering only. The road and suspension both retain their DEM heights.
export function shoreline(poly,x0,s0,size) {
  const segments=[];
  for(let i=1;i<poly.length;i+=2) {
    const j=i+2<poly.length?i+2:1;
    const x=poly[i],s=poly[i+1],u=poly[j],v=poly[j+1];
    if(Math.max(x,u)<x0-14||Math.min(x,u)>x0+size+14||
       Math.max(s,v)<s0-14||Math.min(s,v)>s0+size+14) continue;
    const dx=u-x,ds=v-s,d2=dx*dx+ds*ds;
    if(d2>0) segments.push({x,s,dx,ds,inv:1/d2});
  }
  function distance(x,s) {
    let min=196;
    for(const edge of segments) {
      const a=x-edge.x,b=s-edge.s;
      const t=Math.min(1,Math.max(0,(a*edge.dx+b*edge.ds)*edge.inv));
      const u=a-t*edge.dx,v=b-t*edge.ds;
      min=Math.min(min,u*u+v*v);
    }
    return Math.sqrt(min);
  }
  return (x,s,y,clearance)=>{
    const d=distance(x,s);
    if(d>=12)return y;
    const free=clearance(x,s);
    if(free<=4.5)return y;
    const t=Math.max(0,Math.min(1,(d-1)/11));
    const influence=Math.min(1,(free-4.5)/5)*(1-t*t*(3-2*t));
    const rough=.16*Math.sin(x*2.44+s*.97)+.09*Math.cos(x*.94-s*1.13);
    const slope=-3.58+Math.min(d,3)*.33+rough;
    return y+(slope-y)*influence;
  };
}
