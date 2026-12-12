/* La foto del auto define la cámara. La tapa se levanta sobre un eje transversal
   y la textura cambia de cara al pasar de canto. No se estira la carrocería. */
window.CHBonnet = (() => {
  const cache=new Map();
  const src=window.CH_SRC;
  function preload(file) {
    if(!cache.has(file)){
      const img=new Image(); img.src=src(file);
      cache.set(file,img);
    }
    return cache.get(file);
  }
  const mix=(a,b,t)=>a+(b-a)*t;
  const between=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)];
  function curve(list,u){
    const x=u*(list.length-1),i=Math.min(list.length-2,Math.floor(x));
    return between(list[i],list[i+1],x-i);
  }
  function mapTriangle(ctx,tex,src,dst){
    const [[x,y],[X,Y],[U,V]]=src, [[a,b],[A,B],[C,D]]=dst;
    const p=X-x,q=Y-y,r=U-x,s=V-y;
    const det=p*s-r*q;
    if(Math.abs(det)<.001 || Math.abs((A-a)*(D-b)-(C-a)*(B-b))<.008) return;
    const m=((A-a)*s-(C-a)*q)/det,n=((B-b)*s-(D-b)*q)/det;
    const j=((C-a)*p-(A-a)*r)/det,k=((D-b)*p-(B-b)*r)/det;
    // Medio píxel extra entre triángulos contiguos para evitar costuras.
    const cx=(a+A+C)/3,cy=(b+B+D)/3;
    ctx.save();
    ctx.beginPath();
    dst.forEach(([lx,ly])=>{
      const vx=lx-cx,vy=ly-cy, inv=.87/(Math.hypot(vx,vy)||1);
      ctx.lineTo(lx+vx*inv,ly+vy*inv);
    });
    ctx.closePath(); ctx.clip();
    ctx.transform(m,n,j,k,a-m*x-j*y,b-n*x-k*y);
    ctx.drawImage(tex,0,0);
    ctx.restore();
  }
  function mesh(ctx,img,layout,uv,n=8,m=3) {
    if(!img?.naturalWidth) return;
    const grid=[];
    for(let y=0;y<=m;y++){
      const line=[];grid.push(line);
      for(let x=0;x<=n;x++){
        const px=x/n,py=y/m;
        const item=[uv(px,py),layout(px,py)];
        line.push(item);
        if(!x||!y)continue;
        const a=grid[y-1][x-1],b=grid[y-1][x],c=line[x-1],d=item;
        mapTriangle(ctx,img,[a[0],b[0],c[0]],[a[1],b[1],c[1]]);
        mapTriangle(ctx,img,[b[0],d[0],c[0]],[b[1],d[1],c[1]]);
      }
    }
  }
  function outline(fn,x1=0,y1=0,x2=1,y2=1) {
    const p=new Path2D();
    for(let i=0;i<=16;i++) p.lineTo(...fn(mix(x1,x2,i/16),y1));
    for(let i=1;i<=16;i++) p.lineTo(...fn(x2,mix(y1,y2,i/16)));
    for(let i=1;i<=16;i++) p.lineTo(...fn(mix(x2,x1,i/16),y2));
    for(let i=1;i<16;i++) p.lineTo(...fn(x1,mix(y2,y1,i/16)));
    p.closePath();return p;
  }
  const stroke=(ctx,path,color,size)=>{ctx.strokeStyle=color;ctx.lineWidth=size;ctx.stroke(path)};
  const fill=(ctx,path,color)=>{ctx.fillStyle=color;ctx.fill(path)};
  const line=(ctx,a,b,c,w)=>{const p=new Path2D();p.moveTo(...a);p.lineTo(...b);stroke(ctx,p,c,w)};
  function screw(ctx,[x,y],r=3){
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle='#0c1019';ctx.fill();
    ctx.strokeStyle='#69707e';ctx.lineWidth=.85;ctx.stroke();
    line(ctx,[x-r*.52,y-r*.34],[x+r*.35,y+r*.27],'#bec6d0',1.35);
  }
  function attach(body,car) {
    const photo=body.querySelector('.car-img'), canvas=body.querySelector('.mechanism'), pin=body.querySelector('.pin');
    const ctx=canvas.getContext('2d');
    const top=318, left=32, {w,h,key}=car;
    const cov=key==='corvette', g=key==='g63';
    const sx=Math.min(1.5,Math.max(1,window.devicePixelRatio||1));
    const tex=preload(car.album[car.plate].file);
    let fraction=0, frame=0, goal=false, well=null;
    const hinge=(u)=>curve(car.hinge,u);
    function closed(u,t){
      const a=between(hinge(u),curve(car.edge,u),t);
      const bow=4*t*(1-t);
      a[0]+=car.bend[0]*bow*(1-.42*u);
      a[1]+=car.bend[1]*bow*(1-.2*u) - (g?2:4)*Math.sin(u*Math.PI)*(1-t);
      return a;
    }
    function sample(coords,u,t){
      const [x,y]=between(curve(coords[0],u),curve(coords[1],u),t);
      return [x*tex.naturalWidth/car.uvScale[0],y*tex.naturalHeight/car.uvScale[1]];
    }
    function surface(progress) {
      // Rotación de cada vértice en el plano longitudinal/vertical, con profundidad.
      const a=progress*car.angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
      const middle=hinge(.5);
      return (u,t)=>{
        const [x,y]=closed(u,t), [px,py]=hinge(u);
        const dist=car.rise*t*(.945+.105*u) + (cov?Math.sin(Math.PI*u)*t*t*23:0);
        const z=y-py;
        const rotatedZ=z*c-dist*s;
        const shrink=1/(1+.118*(1-c)*t);
        const taper=cov?.45:g?.94:.78;
        const depth=(px-x)*taper + car.sweep*(1-taper)*t;
        const sideways=depth*(1-c) - z*(cov?.29:.19)*s;
        const frontArc=cov?curve([[0,26],[0,10],[0,2],[0,7],[0,-3],[0,7],[0,2],[0,10],[0,26]],u)[1]*s*t*t:0;
        const gap=car.lift*Math.sin(Math.PI*progress/2);
        const camber=(cov?32:17)*s*(1-t)*Math.sin(Math.PI*u);
        return [middle[0]+(x+sideways-middle[0])*shrink+progress*5,py+rotatedZ*shrink-gap-camber+frontArc];
      };
    }
    function sizeCanvas(){
      if(canvas.width!==Math.round((w+left*2)*sx)){
        canvas.width=Math.round((w+left*2)*sx);canvas.height=Math.round((h+top)*sx);
        canvas.style.cssText='width:'+((w+left*2)/w*100)+'%;height:'+((h+top)/h*100)+'%;bottom:0;left:'+(-left/w*100)+'%';
        ctx.setTransform(sx,0,0,sx,left*sx,top*sx);
        ctx.lineJoin=ctx.lineCap='round';
      }
    }
    function wellImage(){
      if(well)return well;
      const flat=document.createElement('canvas');
      flat.width=canvas.width;flat.height=canvas.height;
      const cc=flat.getContext('2d');cc.setTransform(sx,0,0,sx,left*sx,top*sx);cc.lineJoin='round';
      const wall=outline(closed);
      fill(cc,wall,'#12121a');stroke(cc,wall,'#242630',2.1);
      cc.save();cc.clip(wall);
      mesh(cc,tex,closed,(u,t)=>sample(car.bayUV,u,t),10,6);
      const shade=cc.createLinearGradient(...hinge(.5),...closed(.5,1));
      shade.addColorStop(0,'rgba(0,0,12,.74)'); shade.addColorStop(.54,'rgba(0,0,20,.08)');shade.addColorStop(1,'rgba(0,0,16,.29)');
      fill(cc,wall,shade);stroke(cc,wall,'rgba(3,5,11,.69)',7);cc.restore();
      stroke(cc,wall,'#11131bee',1.5);
      if(tex.naturalWidth) well=flat;
      return flat;
    }
    function struts(plate,p){
      for(const u of [.032,.965]){
        const start=closed(u,g?.56:cov?.34:.39),end=plate(u,g?.65:cov?.34:.53);
        const join=between(start,end,.49);
        line(ctx,start,end,'#0b0f15',4.4);
        line(ctx,start,join,'#b5bec8',2.3);line(ctx,join,end,'#171a20',6);
        line(ctx,[join[0]+1.5,join[1]],[end[0]+1.5,end[1]],'#464c51',1.1);
        const foot=closed(u,.025),head=plate(u,.04);
        line(ctx,foot,head,'#070912',10);screw(ctx,foot,4);
        line(ctx,[foot[0]+2,foot[1]],[head[0]+2,head[1]],'#565861',2);
        if(p>.15){screw(ctx,start);screw(ctx,head,3.6)}
      }
    }
    function render(v){
      fraction=Math.min(1.022,Math.max(0,v));
      const p=fraction;
      canvas.hidden=p===0;
      if(!p){pin.style.left=car.spot[0]*100+'%';pin.style.top=car.spot[1]*100+'%';return}
      sizeCanvas();
      ctx.clearRect(-left,-top,w+2*left,h+top);
      const plate=surface(p),path=outline(plate);
      const hand=plate(.48,.57);
      pin.style.left=(hand[0]/w*100)+'%';pin.style.top=(hand[1]/h*100)+'%';
      ctx.drawImage(wellImage(),-left,-top,w+2*left,h+top);
      fill(ctx,outline(closed),'rgba(0,2,14,'+ Math.max(0,.91-p*1.12)+')');
      struts(plate,p);
      const front=plate(.5,1),back=plate(.5,0);
      const inside=front[1]<back[1];
      stroke(ctx,path,'#171a24',6);
      stroke(ctx,path,car.rim,4.5);
      ctx.save();ctx.clip(path);
      if(!inside){
        fill(ctx,path,car.rim);mesh(ctx,photo,plate,closed,8,3);
      } else {
        const finish=ctx.createLinearGradient(...back,...front);
        finish.addColorStop(0,'#14151b');finish.addColorStop(.58,'#252630');finish.addColorStop(1,'#0b0d13');
        fill(ctx,path,finish);
        if(cov){
          mesh(ctx,tex,plate,(u,t)=>sample(car.lidUV,u,t),8,4);
        } else {
          const q=g?.84:.39;
          const base=(u,t)=>plate(u,t*q);
          mesh(ctx,tex,base,(u,t)=>sample(car.lidUV,u,t),8,3);
          const pad=outline(plate,.058,q-.04,.944,.94);
          fill(ctx,pad,finish);stroke(ctx,pad,'#0f111a',2.3);
          stroke(ctx,outline(plate,.048,.023,.951,.954),'#04060c',4);
          stroke(ctx,outline(plate,.055,.026,.945,.942),'#ffffff24',1.1);
          if(!g) {
            for(const u of [.12,.88]){
              const a=plate(u,.86),b=plate(mix(u,.5,.37),.44);
              line(ctx,a,b,'#0c0e12',9);line(ctx,[a[0]+2,a[1]],[b[0]+2,b[1]],'#32353f',6)
            }
          }
          stroke(ctx,path,g?'#70757e':'#921321',15);
          stroke(ctx,path,g?'#17191f':'#550915',8);
          for(const u of [.096,.5,.91])screw(ctx,plate(u,.88),2.35);
        }
        const shadow=ctx.createLinearGradient(...back,...front);
        shadow.addColorStop(0,'#070a1f4d');shadow.addColorStop(.55,'#15171c05');shadow.addColorStop(1,'#00000044');
        fill(ctx,path,shadow);
      }
      ctx.restore();
      stroke(ctx,path,inside?'#0e101ada':'#50515b',1.4);
      if(inside&&p>.25){
        const [x,y]=plate(.5,.988);
        const latch=new Path2D();
        latch.moveTo(x-6,y+2);latch.lineTo(x-5,y-7*p);latch.lineTo(x+5,y-7*p);latch.lineTo(x+6,y+1);
        stroke(ctx,latch,'#070812',3.2);stroke(ctx,latch,'#b5b8bd',1.25);
      }
    }
    tex.addEventListener('load',()=>{if(fraction)render(fraction)},{once:true});
    function animate(open,instant=false){
      cancelAnimationFrame(frame);goal=open;
      const to=open?1:0,from=fraction;
      if(instant||Math.abs(from-to)<.001){render(to);return}
      const duration=(open?1130:780)*Math.sqrt(Math.abs(to-from)),start=performance.now();
      function tick(now){
        const elapsed=Math.min(1,Math.max(0,(now-start)/duration));
        let ease=elapsed*elapsed*(3-2*elapsed);
        if(open && from<.1) ease=elapsed<.15?.04*(1-Math.pow(1-elapsed/.15,3)):.04+.96*(1-Math.cos((elapsed-.15)/.85*Math.PI))/2;
        if(!open && elapsed>.88) ease=1-.024*Math.abs(Math.sin((elapsed-.88)/.12*Math.PI));
        render(mix(from,to,ease));
        if(elapsed<1)frame=requestAnimationFrame(tick);
      }
      frame=requestAnimationFrame(tick);
    }
    render(0);
    return {animate,get value(){return fraction},get open(){return goal},set(x){cancelAnimationFrame(frame);render(Math.max(0,Math.min(1,x)))},stop(){cancelAnimationFrame(frame)}};
  }
  return {attach,preload};
})();

// Portón de la coupé. La bisagra queda detrás de la cabina, con el vidrio y
// las salidas de aire montados sobre la tapa. Usamos el techo real como oclusor.
window.CHBonnet.hatch=function(el,car) {
  if(car.key!=='corvette')return null;
  const cv=document.createElement("canvas"),p=el.querySelector('.rear-pin');
  cv.className='hatch-glass';cv.setAttribute('aria-hidden','true');cv.hidden=true;
  el.querySelector('.car-body').insertBefore(cv,el.querySelector('.car-img'));
  const c=cv.getContext('2d'),left=415,high=330,wide=690,height=517;
  cv.width=wide;cv.height=height;
  cv.style.cssText='left:'+(left/car.w*100)+'%;top:'+(-high/car.h*100)+'%;width:'+(wide/car.w*100)+'%;height:'+(height/car.h*100)+'%';
  c.setTransform(1,0,0,1,-left,high);
  c.lineJoin='round';c.lineCap='round';
  let frame=0,goal=false,fraction=0;
  function draw(f){
    fraction=f;cv.hidden=f<.001;
    if(cv.hidden){p.style.left='90.7%';p.style.top='24.5%';return}
    c.clearRect(left,-high,wide,height);
    const a=(-22+71*f)*Math.PI/180,s=Math.sin(a),co=Math.cos(a);
    // Coordenadas locales en metros según el ancho aparente del C8.
    function P(u,t,dh=0){
      const x=u*(.52+.24*t);
      const z=1.29*t-.069*u*u*t*t;
      const d=z*co-dh*s;
      const h=z*s+dh*co;
      const k=1+(d*.78-x*.625)/4.95;
      return [525+(110+304*(.78*x+d*.625))/k,58+(-24-304*h+33*t*t+7*u*u-6*Math.sin(t*Math.PI))/k];
    }
    const poly=(points,bg,color,w=1)=>{
      const path=new Path2D();points.forEach(v=>path.lineTo(...P(...v)));path.closePath();
      if(bg){c.fillStyle=bg;c.fill(path)}
      if(color){c.strokeStyle=color;c.lineWidth=w;c.stroke(path)}
    };
    function grad(v,colors){
      const g=c.createLinearGradient(...P(-.75,v),...P(.85,.98));
      colors.forEach(([at,color])=>g.addColorStop(at,color));
      return g;
    }
    const rail=(t,n=12,u=.99,offset=0,rev=false)=>Array.from({length:n+1},(_,i)=>[(rev?-1:1)*u*(2*i/n-1),t,offset]);
    const body=[...rail(.01,12,.932),[.96,.05],[.963,.32],[.966,.58],[.969,.66],[1,.795],[1,.960],[.99,.995],...rail(1,16,.958,0,true),[-.99,.995],[-1,.96],[-1,.795],[-.969,.66],[-.966,.58],[-.963,.32],[-.96,.05]];
    const base=body.map(([u,t])=>[u,t,-.029]);
    const paint=grad(.13,[[0,'#777e88'],[.16,'#f0f4fb'],[.48,'#fff'],[.66,'#dbe3ea'],[.73,'#f8f9fb'],[.95,'#bfc6cf'],[1,'#fbfdff']]);
    poly(base,'#14171e','#121622',2.3);
    for(const sign of [-1,1]){
      const wall=body.filter(([u])=>u*sign>.927);
      poly([...wall,...wall.slice().reverse().map(([u,t])=>[u,t,-.023])],sign>0?'#9ca4af':'#f6f9ff','#515868',1.7);
      // Amortiguadores a gas. El pie permanece fijo en el marco del motor.
      if (a>.04) {
        const [tx,ty]=P(.932*sign,.53,-.017),bx=sign>0?869:575,by=103;
        const rod=(f,t,w,color)=>{
          c.beginPath();c.moveTo(tx+(bx-tx)*f,ty+(by-ty)*f);c.lineTo(tx+(bx-tx)*t,ty+(by-ty)*t);
          c.lineWidth=w;c.strokeStyle=color;c.stroke();
        };
        rod(0,1,4.6,'#0d131e');rod(.45,1,2.25,'#989eaa');rod(0,.47,7.2,'#15171b');rod(0,.46,1.7,'#3d4757');
      }
    }
    poly(body,paint,'#727d88',1.8);
    const h=P(.06,.525,.02);
    const shift=f*f*(3-2*f);
    p.style.left=(90.7+(h[0]/car.w*100-90.7)*shift)+'%';
    p.style.top=(24.5+(h[1]/car.h*100-24.5)*shift)+'%';
    if(a<.014)return;
    const shade=grad(.28,[[0,'#171c28'],[.5,'#222834'],[.94,'#070a13'],[1,'#192534']]);
    poly([...rail(.059,12,.87),[.907,.077],[.885,.608],[.825,.664],...rail(.672,10,.78,0,true),[-.825,.664],[-.885,.608],[-.907,.077]],shade,'#545965',2);
    const glass=[...rail(.082,12,.595),[.62,.115],[.558,.581],[.535,.603],...rail(.616,12,.469,0,true),[-.535,.603],[-.558,.581],[-.62,.115]];
    const tint=grad(.075,[[0,'#080d18'],[.17,'#182535'],[.39,'#334151'],[.53,'#162234'],[.72,'#18212d'],[1,'#111622']]);
    poly(glass,tint,'#060913',7);
    poly(glass,null,'#a8bfd552',1.8);
    poly([[-.554,.60],[-.07,.612],[.607,.18],[.593,.086],[.491,.086]],'#a1b2c21c');
    poly([[-.023,.608],[.006,.608],[.579,.24],[.58,.214]],'#dbeaf62b');
    for(let i=0;i<11;i++)poly(rail(.152+.039*i,13,.578-.0038*i),null,'#a3acbd26',.53);
    for(const k of [-1,1]){
      for(let j=0;j<3;j++){
        const end=.596-j*.171,start=end-.109;
        const v=.601+.026*j;
        poly([[k*v,start],[k*.858,start+.011],[k*.83,end-.007],[k*(v-.019),end]],'#080a0e','#676d77',2);
        poly([[k*v,start],[k*.858,start+.011],[k*.83,start+.044],[k*(v-.003),start+.031]],'#444c57','#0e141b',1);
      }
      poly([[k*.908,.078],[k*.92,.076],[k*.932,.71],[k*.74,.976],[k*.626,.995],[k*.90,.689]],k===1?'#b4bbc4':'#fff','#cdd3dc',.8);
      poly([[k*.848,.657],[k*.888,.644],[k*.629,.998],[k*.368,.998]],'#7583932c');
      poly([[k*.95,.737],[k*.978,.798],[k*.96,.964],[k*.682,.975]],'#ffffff75');
    }
    poly([...rail(.715,10,.68),...rail(.726,10,.69,0,true)],'#4a526055');
    poly([...rail(.729,10,.68),...rail(.741,10,.69,0,true)],'#ffffffdb');
  }
  const set=v=>{cancelAnimationFrame(frame);draw(Math.max(0,Math.min(1,v)))};
  function animate(open,instant){
    cancelAnimationFrame(frame);goal=open;
    const t0=performance.now(),to=open?1:0,from=fraction;
    if(instant||Math.abs(from-to)<.001){draw(to);return}
    const duration=(open?1180:910)*Math.sqrt(Math.abs(to-from));
    const update=now=>{
      const t=Math.min(1,Math.max(0,(now-t0)/duration));
      const move=t*t*(3-2*t);
      draw(from+(to-from)*move);
      if(t<1)frame=requestAnimationFrame(update);
    };
    frame=requestAnimationFrame(update);
  }
  draw(0);
  return {animate,set,get value(){return fraction},get open(){return goal},stop(){cancelAnimationFrame(frame)}};
};
