// The owner's four 512px sprites use the same three-quarter viewing angle.
// Project each lid face about the back hinge in 3D. The body and raised TNX
// shield stay fixed. Draw the inner rim, lining and underside as new surfaces.
const tnxChestMotion=(()=>{
  // Reveal the receipt at this point. The lighting and the last falling
  // particles keep their own time after the lid and the prize have settled.
  const revealAt=2620,tau=Math.PI*2;
  const settledLayers=new WeakMap();
  const palettes={
    violet:['#bd78ff','#8745ff','#392051','#ffe8b1'],
    amber:['#ffc15c','#fc8424','#5a301b','#fff2b9'],
    blue:['#74baff','#4279fc','#162856','#fff1bc'],
    green:['#fed78a','#bd8538','#4c3427','#ffefbe']
  };
  const clamp=n=>Math.min(1,Math.max(0,n));
  const smooth=(a,b,t)=>{const n=clamp((t-a)/(b-a));return n*n*(3-2*n)};
  const ease=n=>1-Math.pow(1-clamp(n),3);
  const rgba=(hex,a)=>hex+Math.round(clamp(a)*255).toString(16).padStart(2,'0');
  const mix=(a,b,f)=>a+(b-a)*f;
  const rnd=n=>{const v=Math.sin(n*37.718+1.45)*42371.2381;return v-Math.floor(v)};
  function path(c,pts){
    c.beginPath();c.moveTo(...pts[0]);for(const p of pts.slice(1))c.lineTo(...p);c.closePath();
  }
  function face(c,pts,fill,stroke,w=1){
    path(c,pts);
    if(fill){c.fillStyle=fill;c.fill()}
    if(stroke){c.lineJoin='round';c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}
  }
  function inset(points,n){
    const center=points.reduce(([x,y],[a,b])=>[x+a/points.length,y+b/points.length],[0,0]);
    return points.map(([x,y])=>[mix(x,center[0],n),mix(y,center[1],n)]);
  }
  function halo(c,x,y,r,color,alpha,sy=1){
    if(alpha<=0||r<1)return;
    c.save();c.translate(x,y);c.scale(1,sy);
    const g=c.createRadialGradient(0,0,0,0,0,r);
    g.addColorStop(0,rgba(color,alpha));g.addColorStop(.4,rgba(color,alpha*.43));g.addColorStop(1,rgba(color,0));
    c.fillStyle=g;c.fillRect(-r,-r,r*2,r*2);c.restore();
  }
  function sparkle(c,x,y,r,color,turn=0){
    c.save();c.translate(x,y);c.rotate(turn);c.fillStyle=color;c.beginPath();
    c.moveTo(0,-r);c.quadraticCurveTo(.1*r,-.09*r,.8*r,0);c.quadraticCurveTo(.1*r,.09*r,0,r);
    c.quadraticCurveTo(-.1*r,.09*r,-.8*r,0);c.quadraticCurveTo(-.1*r,-.09*r,0,-r);c.fill();c.restore();
  }
  const slope=.139,front=x=>258+(x-425)*slope,depth=184,dx=69,dy=84,high=104;
  const rim=[[24,front(24)],[425,258],[494,front(494)-dy],[93,front(93)-dy]];
  const crown=[[136,216],[146,185],[164,171],[197,175],[216,162],[242,181],[273,185],[293,202],[292,front(292)]];
  const body=[[0,front(0)],[137,front(137)],...crown,[425,258],[523,151],[523,523],[-5,523]];
  // Surface texture mapping comes from the closed pose, so each moving face
  // lines up exactly with the artwork at zero degrees.
  function project(x,y,z,a){
    const h=front(x)+(z/depth-1)*dy-y;
    const dz=(Math.cos(a)-1)*z-Math.sin(a)*h;
    const dh=Math.sin(a)*z+(Math.cos(a)-1)*h;
    return [x-dx*dz/depth,y+(dy-slope*dx)*dz/depth-dh];
  }
  function texture(c,img,mask,z,a,shield,pal){
    const p=(x,y)=>project(x,y,z(x,y),a);
    const [ox,oy]=p(0,0),[xx,xy]=p(512,0),[yx,yy]=p(0,512);
    c.save();c.transform((xx-ox)/512,(xy-oy)/512,(yx-ox)/512,(yy-oy)/512,ox,oy);
    path(c,mask);c.clip();c.drawImage(img,0,0,512,512);
    if(shield){
      const g=c.createLinearGradient(172,168,212,258);
      g.addColorStop(0,pal[2]);g.addColorStop(1,'#110e20');
      face(c,[[138,225],[143,179],[162,164],[193,169],[215,154],[245,175],[276,178],[298,199],[298,246]],g,'#fcc665',4);
      face(c,[[155,223],[216,176],[281,237]],'#181322','#956630',3);
    }
    c.restore();
  }
  function chest(c,img,a,power,pal){
    if(a<.002){c.drawImage(img,0,0,512,512);return}
    face(c,rim,'#713817','#efb65c',8);
    face(c,inset(rim,.065),'#1b1028','#fbd487',4);
    face(c,inset(rim,.16),pal[2],pal[0],3);
    const lip=x=>[x,front(x)-high];
    const back=x=>[x,front(x)-high-dy];
    const side=x=>depth*(494-x)/dx;
    const top=(x,y)=>depth*(1+(y-front(x)+high)/dy);
    const edge=depth*Math.sin(a)-dy*Math.cos(a);
    if(edge<0)texture(c,img,[[-10,-10],[522,-10],[522,back(494)[1]],[494,back(494)[1]],[425,155],lip(-10)],top,a,false,pal);
    texture(c,img,[[424,154],[494,back(494)[1]-1],[522,44],[523,151],[425,259]],side,a,false,pal);
    texture(c,img,[lip(-4),lip(426),[426,259],[-4,front(-4)+1]],()=>depth,a,true,pal);
    if(edge>0){
      const lid=rim.map(([x,y],n)=>project(x,y,n<2?depth:0,a));
      const gild=c.createLinearGradient(180,lid[0][1],216,lid[3][1]+10);
      gild.addColorStop(0,'#fff0ad');gild.addColorStop(.08,'#bd7728');gild.addColorStop(.26,'#ffcf64');gild.addColorStop(.78,'#7e3f0d');gild.addColorStop(1,'#ffdf8d');
      face(c,lid,gild,'#5a3414',4);
      face(c,inset(lid,.07),'#160f21','#ffe7a9',2.5);
      face(c,inset(lid,.14),pal[2],'#ad7538',4);
      face(c,inset(lid,.21),'#1c1526',rgba(pal[0],.72),2);
      const m=inset(lid,.34).map(([x,y],n,q)=>[(x+q[(n+1)%4][0])/2,(y+q[(n+1)%4][1])/2]);
      face(c,m,rgba(pal[1],.2),'#be8645',3);
      face(c,inset(m,.51),gild,'#ffe3a2',2);
      face(c,inset(m,.68),pal[0],'#40192e',3);
      c.save();path(c,lid);c.clip();c.globalCompositeOperation='lighter';
      halo(c,275,154,223,pal[0],.66*power);c.restore();
    }
    c.save();path(c,body);c.clip();c.drawImage(img,0,0,512,512);c.restore();
    c.save();c.globalCompositeOperation='lighter';
    halo(c,255,187,207,pal[1],.94*power,.48);
    halo(c,255,181,173,pal[3],.94*power,.28);
    halo(c,255,180,119,'#fff9e0',power,.18);c.restore();
  }
  function ring(c,x,y,r,angle,pal,alpha){
    if(alpha<=0)return;
    c.save();c.translate(x,y);c.rotate(angle);c.globalAlpha*=alpha;
    c.lineWidth=.8;
    for(const [scale,stroke,dash] of [[1,rgba(pal[0],.42),[]],[1.09,'#ffcc773b',[1.8,6]],[1.23,rgba(pal[0],.18),[]]]){
      c.setLineDash(dash);c.strokeStyle=stroke;c.beginPath();c.arc(0,0,r*scale,0,tau);c.stroke();
    }
    c.setLineDash([]);
    for(let i=0;i<8;i++){c.rotate(tau/8);sparkle(c,r*1.09,0,i%2===0?6:3,pal[3],0)}
    c.restore();
  }
  function rays(c,x,y,t,pal,n){
    if(n<=0)return;
    c.save();c.translate(x,y);c.globalCompositeOperation='lighter';
    for(let j=1;j<=23;j++){
      const a=j*tau/23+rnd(j)*.25+t*.09,l=93+121*rnd(j+11),w=l*(.014+.103*rnd(j+63));
      c.save();c.rotate(a);
      const g=c.createLinearGradient(0,0,0,-l);
      g.addColorStop(0,rgba(j%3?pal[0]:pal[3],n*(.18+.35*rnd(j+24))));g.addColorStop(1,rgba(pal[0],0));
      face(c,[[0,0],[-w,-l],[w,-l]],g);c.restore();
    }
    c.restore();
  }
  function particles(c,t,pal){
    if(t>=3.17)return;
    c.save();c.globalCompositeOperation='lighter';
    for(let i=0;i<86;i++){
      const age=t-.76-rnd(i+10)*.49;
      if(age<=0||age>=1.92)continue;
      const f=clamp(age/1.92),z=rnd(i+37),turn=tau*rnd(i+152);
      const vx=Math.cos(turn)*(105+z*171),vy=-125+Math.sin(turn)*136-55*z;
      const x=250+vx*age*(1-f*.39),y=179+vy*age+92*age*age;
      const opacity=(1-smooth(.53,1,f))*(.78+.22*Math.cos(i+t*5));
      c.globalAlpha=opacity;const color=i%3===0?pal[0]:pal[3];
      if(i%5===0)sparkle(c,x,y,3+z*6,color,t+i);
      else{
        c.save();c.translate(x,y);c.rotate(.3*i+t*(.8+z));c.fillStyle=color;
        c.fillRect(-1,-2,1.1+z*2.5,1+z*4);c.restore();
      }
    }
    c.restore();
  }
  function drawPrize(c,prize,size,q){
    c.shadowColor='#090413cc';c.shadowBlur=18*q;c.shadowOffsetY=10*q;
    c.drawImage(prize,-size/2,-size/2,size,size);
  }
  // At rest only the angle of the rays changes. Reuse their gradients and
  // the prize's blurred shadow instead of filtering the sprite every frame.
  function layers(canvas,prize,pal,q){
    let cache=settledLayers.get(canvas);
    if(cache&&cache.prize===prize&&cache.pal===pal&&cache.q===q)return cache;
    function layer(side,draw){
      const el=canvas.ownerDocument.createElement('canvas');
      el.width=el.height=Math.round(side*q);
      const ctx=el.getContext('2d');
      ctx.translate(el.width/2,el.height/2);ctx.scale(el.width/side,el.height/side);
      draw(ctx);
      return el;
    }
    cache={prize,pal,q,light:layer(440,c=>rays(c,0,0,0,pal,.28)),
      icon:layer(268,c=>drawPrize(c,prize,190,q))};
    settledLayers.set(canvas,cache);
    return cache;
  }
  function paint(canvas,box,prize,ms,tone){
    const c=canvas.getContext('2d',{alpha:true});
    if(!c)throw Error('Canvas unavailable');
    const t=ms/1000,pal=palettes[tone]||palettes.violet;
    const q=canvas.width/500;
    c.setTransform(q,0,0,q,0,0);c.clearRect(0,0,500,340);
    const wind=smooth(.04,.63,t),strike=smooth(.63,1.02,t),exit=smooth(1.35,2.08,t);
    const bloom=smooth(.64,1.05,t)*(1-smooth(1.32,2.12,t)),win=smooth(1.03,1.88,t);
    const rest=t>=2.12?layers(canvas,prize,pal,q):null;
    const after=Math.max(0,t-1.88),settle=smooth(1.88,3.4,t);
    const breath=settle*Math.sin(after*1.48);
    const angle=-.1+t*.16-.064*(after+Math.expm1(-after));
    halo(c,250,165,237,pal[1],.28+.31*wind-.22*exit+.043*breath,.94);
    ring(c,250,168,119+8*wind-13*exit,angle,pal,.91-.44*bloom);
    for(let j=0;j<49;j++){
      const x=20+rnd(j+4)*460+settle*3*Math.sin(.65*t+j);
      const y=25+rnd(j+200)*288+settle*5*Math.cos(.51*t+2*j);
      const a=.32+.26*Math.sin(j+t*2.4);
      if(j%7===0)sparkle(c,x,y,2.4+rnd(j)*5,rgba(pal[3],a+.17));
      else {c.fillStyle=rgba(pal[3],a);c.fillRect(x,y,1.7,1.7)}
    }
    const squash=smooth(.43,.62,t)*(1-smooth(.64,.85,t));
    if(exit<1){
      const jolt=Math.sin(t*56)*wind*(1-strike);
      const scale=.475-.065*strike-.047*exit;
      halo(c,250,275+35*strike,164,'#03020c',.94*(1-exit),.15);
      c.save();c.globalAlpha=1-exit;
      c.translate(250+2*jolt-11*strike,168+9*squash+41*strike+101*exit);
      c.rotate(.015*jolt);c.scale(scale,scale*(1-.04*squash));c.translate(-256,-256);
      const d=clamp((t-.64)/.56);
      const theta=1.82*(1-Math.pow(1-d,3)*Math.cos(d*5.9));
      chest(c,box,theta,bloom,pal);
      if(t<.82){
        c.globalCompositeOperation='lighter';
        halo(c,220,211,205,pal[1],wind*.72,.24);
        halo(c,220,211,140,pal[3],wind*.83,.065);
        halo(c,340,13+t*370,46,pal[3],.42*wind);
      }
      c.restore();
    }
    if(rest){
      c.save();c.globalCompositeOperation='lighter';c.translate(250,165);c.rotate(t*.09);
      c.drawImage(rest.light,-220,-220,440,440);c.restore();
    }else rays(c,250,179-14*win,t,pal,bloom+.28*win);
    c.save();c.globalCompositeOperation='lighter';
    halo(c,250,184-19*win,135,pal[0],.83*bloom+.26*win+.035*breath);
    halo(c,250,181,91,pal[3],bloom*.67);
    halo(c,250,180,213,pal[3],bloom*.68,.044);
    c.restore();
    if(rest)c.drawImage(rest.icon,116,31,268,268);
    else if(t>=1.04){
      const r=clamp((t-1.04)/.94),u=ease(r);
      const arc=Math.sin(r*Math.PI)*(1-smooth(.7,1,r));
      const y=199-34*u-19*arc,size=190*(.14+.86*u+.09*arc);
      c.save();c.translate(250,y);c.rotate(-.17*(1-u));c.globalAlpha=smooth(1.04,1.34,t);
      drawPrize(c,prize,size,q);c.restore();
    }
    particles(c,t,pal);
    if(win>0){
      sparkle(c,147,114,(6+3*Math.sin(5*t))*win,'#ffe59d',t*.18);
      sparkle(c,352,222,10*win,'#ffdc8f',-.23*t);
      sparkle(c,303,71,5*win,'#fff3d5');
    }
  }
  return {paint,revealAt};
})();

// TNX6 coin. Project a knurled cylinder with independently textured faces.
const tnxCoinMotion=(()=>{
  const tau=2*Math.PI,revealAt=2230,cache=new WeakMap();
  const clamp=v=>Math.max(0,Math.min(1,v)),mix=(a,b,n)=>a+(b-a)*n;
  function smooth(a,b,v){const u=clamp((v-a)/(b-a));return u*u*(3-2*u)}
  function rand(k){const n=Math.sin(k*71.73+2.9)*32532.04;return n-Math.floor(n)}
  function paintStops(g,colors){colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s));return g}
  function disk(c,x,y,r,color,stroke,line=1){
    c.beginPath();c.arc(x,y,r,0,tau);
    if(color){c.fillStyle=color;c.fill()}
    if(stroke){c.lineWidth=line;c.strokeStyle=stroke;c.stroke()}
  }
  function poly(c,points,color,outline,width=1){
    c.beginPath();c.moveTo(...points[0]);
    for(let i=1;i<points.length;i++)c.lineTo(...points[i]);
    c.closePath();c.fillStyle=color;c.fill();
    if(outline){c.lineWidth=width;c.strokeStyle=outline;c.stroke()}
  }
  function gold(c){
    const colors=['#ffd25b','#fff8bd','#c87315','#652606','#f9b041','#fffed0','#e08714','#6e3009','#fb9c1a','#fffad2','#a75009','#ffd25b'];
    return paintStops(c.createConicGradient?c.createConicGradient(-2,0,0):c.createLinearGradient(-240,0,230,0),colors);
  }
  function makeSurface(size){
    const el=document.createElement('canvas');el.width=el.height=size;
    const c=el.getContext('2d');
    c.translate(size/2,size/2);c.lineJoin='round';
    c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
    return c;
  }
  function face(image,back){
    const c=makeSurface(512),foil=gold(c);
    disk(c,0,0,255,'#51200b');disk(c,0,0,252,foil);
    if(!back){
      // Undo the foreshortening of the original artwork's front ellipse.
      // The sidewall and two rims are drawn separately as the coin turns.
      c.save();disk(c,0,0,246);c.clip();
      const f=250/(186*200-29*29);
      c.transform(200*f,29*f,29*f,186*f,0,0);
      c.drawImage(image,-238,-251,512,512);c.restore();
      disk(c,0,0,246,null,foil,7);
      disk(c,0,0,240,null,'#481900a8',2.4);
    }else{
      const ruby=paintStops(c.createRadialGradient(-32,-60,10,0,0,255),['#b62234','#6d0e21','#220917','#501324']);
      const bright=paintStops(c.createLinearGradient(-36,-126,42,126),['#f48c17','#ffffca','#fbbb45','#ffdf81','#ac500b','#fff8b0','#ffb735']);
      disk(c,0,0,242,'#341115','#fffba5',3);
      disk(c,0,0,232,ruby,foil,7);
      for(let i=0;i<60;i++){
        c.save();c.rotate(i*tau/60);
        if(i%5===0)poly(c,[[-9,-206],[0,-225],[9,-206],[0,-190]],bright,'#491010',2);
        else{c.fillStyle=i%2?'#d98928':'#f6c254';c.fillRect(-1.7,-218,3.4,13)}
        c.restore();
      }
      disk(c,0,0,185,'#260918',foil,11);disk(c,0,0,173,ruby,'#fbaf3e',3);
      for(let i=0;i<24;i++){
        const a=i*tau/24;
        poly(c,[[0,0],[169*Math.cos(a),169*Math.sin(a)],[167*Math.cos(a+.105),167*Math.sin(a+.105)]],i%2?'#ff8d400e':'#24041425');
      }
      const glass=new Path2D('M -77 -92 Q -75 -38 -19 0 Q -75 38 -77 92 H 77 Q 75 38 19 0 Q 75 -38 77 -92 Z');
      c.save();c.shadowColor='#13000b';c.shadowBlur=14;c.shadowOffsetY=10;
      c.fillStyle='#290815';c.fill(glass);c.restore();
      c.strokeStyle=bright;c.lineWidth=12;c.stroke(glass);
      poly(c,[[-57,-69],[57,-69],[39,-43],[0,-9],[-39,-43]],bright);
      poly(c,[[-60,79],[-44,58],[0,30],[44,58],[60,79]],bright);
      c.fillStyle='#ffdb78';c.fillRect(-3,-20,6,49);
      for(const sign of [-1,1]){
        c.save();c.scale(1,sign);
        poly(c,[[-106,-109],[-93,-125],[93,-125],[106,-109],[94,-95],[-94,-95]],bright,'#551b0b',4);
        c.fillStyle='#fff6b8';c.fillRect(-86,-117,172,4);c.restore();
        star(c,sign*125,0,20,'#ffe6a3',0);
      }
    }
    disk(c,0,0,252,null,'#ffe592',2);
    return c.canvas;
  }
  function star(c,x,y,r,color,a){
    c.save();c.translate(x,y);c.rotate(a);
    poly(c,[[0,-r],[.18*r,-.16*r],[.8*r,0],[.18*r,.16*r],[0,r],[-.18*r,.16*r],[-.8*r,0],[-.18*r,-.16*r]],color);c.restore();
  }
  const grooves=Array.from({length:97},(_,i)=>[Math.cos(tau*i/96),Math.sin(tau*i/96)]);
  function cylinder(c,model,x,y,size,tilt,yaw,roll){
    // Orthographic camera. Project the two caps about their common spin
    // axis and shade only the forward-facing facets of the reeded edge.
    const a=Math.sin(tilt),b=Math.cos(tilt),s=Math.sin(yaw),d=Math.cos(yaw);
    const U=[d,0,-s],V=[s*a,b,d*a],N=[s*b,-a,d*b],half=.115;
    c.save();c.translate(x,y);c.rotate(roll);c.scale(size,size);
    const point=([u,v],h)=>[U[0]*u+V[0]*v+N[0]*h,V[1]*v+N[1]*h];
    for(let j=0;j<96;j++){
      const q=grooves[j],next=grooves[j+1],u=(q[0]+next[0])/2,v=(q[1]+next[1])/2;
      const nz=U[2]*u+V[2]*v;if(nz<=0)continue;
      const nx=U[0]*u+V[0]*v,ny=V[1]*v;
      const spec=Math.pow(Math.max(0,-.34*nx-.61*ny+.73*nz),9)+.78*Math.pow(Math.max(0,.65*nx+.21*ny+.72*nz),13);
      const k=Math.min(1,.15+spec*.74+.15*nz+(j%3===0?.12:0));
      const shade=`rgb(${112+143*k},${36+192*k},${6+124*Math.pow(k,3)})`;
      const A=point(q,-half),B=point(next,-half),D=point(q,half),C=point(next,half);
      poly(c,[A,B,C,D],shade,shade,.009);
      c.strokeStyle=j%4===0?'#48150ada':'#6529089e';c.lineWidth=.011;
      c.beginPath();c.moveTo(...A);c.lineTo(...D);c.stroke();
      c.strokeStyle='#ffc054';c.lineWidth=.016;c.beginPath();c.moveTo(...A);c.lineTo(...B);c.moveTo(...C);c.lineTo(...D);c.stroke();
    }
    const sign=N[2]>=0?1:-1;
    if(Math.abs(N[2])>.003){
      c.transform(U[0],U[1],sign*V[0],sign*V[1],N[0]*half*sign,N[1]*half*sign);
      c.drawImage(sign>0?model.front:model.back,-1,-1,2,2);
      disk(c,0,0,.995,null,'#ffdc78',.011);
      c.clip();
      const l=.45*Math.sin(tilt*2.1+yaw);
      const gleam=paintStops(c.createLinearGradient(l-.43,-.65,l+.25,.23),['#fff9c400','#fff1a10c','#fff7bc55','#fff5ae10','#fff5ae00']);
      c.globalAlpha=.3+.67*Math.abs(a);c.fillStyle=gleam;c.fillRect(-1,-1,2,2);
    }
    c.restore();
  }
  function glow(c,x,y,r,col,opacity,sy=1){
    if(opacity<=.002)return;
    c.save();c.translate(x,y);c.scale(1,sy);c.globalAlpha=opacity;
    const light=c.createRadialGradient(0,0,0,0,0,r);
    light.addColorStop(0,col);light.addColorStop(.5,col+'75');light.addColorStop(1,col+'00');
    c.fillStyle=light;c.fillRect(-r,-r,2*r,2*r);c.restore();
  }
  function sparks(c,age,won){
    if(age<0||age>2.1)return;
    c.save();c.globalCompositeOperation='lighter';
    for(let i=0;i<(won?76:31);i++){
      const t=age-rand(i+90)*.19;if(t<0)continue;
      const u=t/(.85+rand(i+70)*1.05);if(u>=1)continue;
      const angle=tau*rand(i+45),v=87+166*rand(i+99);
      const x=250+Math.cos(angle)*(59+v*t),y=183+Math.sin(angle)*(54+132*t)-149*t+136*t*t;
      const size=1.4+rand(i+18)*4;
      c.globalAlpha=(1-smooth(.33,1,u))*(.73+.26*Math.sin(i+8*t))*smooth(1,25,Math.min(x,y,500-x,348-y));
      if(i%4===0)star(c,x,y,1.7*size,won?'#fff4ab':'#ff8e75',i+t*2.4);
      else{c.save();c.translate(x,y);c.rotate(angle+t*4);
        c.fillStyle=won?(i%2?'#ffad2c':'#ffe096'):'#fe5343';
        c.fillRect(-size*.4,-size,.8*size*Math.cos(t*7+i),size*1.6);c.restore()}
    }
    c.restore();
  }
  function orbit(c,t,amt,hot,won){
    c.save();c.translate(250,172);c.rotate(.085*t+.14);
    for(const [r,opacity,pattern] of [[117,.29,[]],[126,.56,[1.4,6.4]],[145,.17,[]]]){
      c.setLineDash(pattern);c.globalAlpha=opacity*amt;
      disk(c,0,0,r,null,hot,1);
    }
    c.setLineDash([]);
    for(let j=0;j<8;j++){
      c.rotate(tau/8);c.globalAlpha=amt*(.68+.22*Math.sin(t*2+j));
      star(c,0,-126,j%2?3:7,won?'#fff1a4':'#ffb78b',0);
    }
    c.restore();
  }
  function paint(canvas,image,ms,won){
    const c=canvas.getContext('2d');
    let model=cache.get(canvas);
    if(!model){
      model={front:face(image,false),back:face(image,true)};
      cache.set(canvas,model);
    }
    const t=ms/1000,land=1.66,age=t-land,q=canvas.width/500;
    const wind=smooth(.01,.24,t),lift=clamp((t-.24)/(land-.24)),air=4*lift*(1-lift);
    const rest=smooth(land,2.17,t),touch=smooth(1.55,1.78,t);
    const burst=smooth(1.59,1.72,t)*(1-smooth(1.74,2.23,t));
    const hot=won||age<0?'#ffcd63':'#ff7161',ink=won?'#ff991d':'#ff2848';
    c.setTransform(q,0,0,q,0,0);c.clearRect(0,0,500,348);
    glow(c,250,178,234,'#d58114',(.4+.07*Math.sin(1.9*t))*(1-touch),.70);
    glow(c,250,175,242,ink,(.45+.065*Math.sin(1.75*t))*touch,.695);
    orbit(c,t,.88-air*.53,hot,won||age<0);
    for(let i=1;i<=51;i++){
      const x=22+455*rand(i+320)+4*Math.sin(t*.53+i),y=24+287*rand(i+45)+7*Math.cos(t*.8+i);
      c.globalAlpha=.37+.28*Math.sin(t*2.2+i*3);
      if(i%7===0)star(c,x,y,2+5*rand(i+4),hot,t*.3);
      else{c.fillStyle=hot;c.fillRect(x,y,1.7,1.7)}
    }
    c.globalAlpha=1;
    const bounce=age<0?0:Math.sin(age*17)*Math.exp(-age*6)*(1-rest);
    const y=169+15*wind+22*lift-86*air-36*rest-58*Math.abs(bounce);
    const x=250+Math.sin(lift*tau)*7;
    const r=99-8*wind-7*air+9*rest;
    const turn=won?3*tau:3.5*tau;
    const pitch=mix(.47,.68,wind)+(turn+.225-.68)*(lift+.052*Math.sin(lift*Math.PI))+.54*bounce;
    const yaw=-.29-.09*wind+.54*Math.sin(lift*Math.PI)+.1*rest;
    const roll=-.11*wind+.29*Math.sin(lift*tau)+.12*rest;
    glow(c,250,300,137,'#030108',.94-air*.48,.125);
    glow(c,250,296,156,hot,.14+.53*burst,.048);
    c.save();c.globalCompositeOperation='lighter';
    glow(c,250,190,230,hot,.47*burst,.66);
    glow(c,250,205,244,'#ffe5a3',.67*burst,.04);
    c.restore();
    if(rest===1){
      if(!model.icon||model.won!==won){
        const icon=makeSurface(480);icon.scale(2,2);cylinder(icon,model,0,0,100,.225+(won?0:Math.PI),-.28,.01);
        model.icon=icon.canvas;model.won=won;
      }
      c.drawImage(model.icon,130,50,240,240);
    }else cylinder(c,model,x,y,r,pitch,yaw,roll);
    sparks(c,age,won);
    if(rest>0){
      c.save();c.globalCompositeOperation='lighter';
      for(const [x,y,a] of [[187,98,0],[321,231,3.5],[333,117,1.7]]){
        const s=rest*(.5+.5*Math.sin(2.9*t+a))**3;
        glow(c,x,y,24,hot,s*.65);
        star(c,x,y,12*s,'#fff1bc',t*.29);
      }
      c.restore();
    }
  }
  return {paint,revealAt,glow,star,sparks,orbit};
})();

// A regular icosahedron. The room chooses the result; the mesh lands on
// the matching physical face. Every opposite pair sums to 21.
const tnxDiceMotion=(()=>{
  const PI=Math.PI,TAU=PI*2,revealAt=2370,phi=(1+Math.sqrt(5))/2;
  const dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0),unit=v=>v.map(x=>x/Math.hypot(...v));
  const plus=(a,b,f=1)=>a.map((x,i)=>x+b[i]*f);
  const cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u];
  const clamp=n=>Math.min(1,Math.max(0,n)),mix=(a,b,f)=>a+(b-a)*f;
  const smooth=(a,b,t)=>{const n=clamp((t-a)/(b-a));return n*n*(3-2*n)};
  function rnd(i){const n=Math.sin(1.43+i*35.77)*31729.31;return n-Math.floor(n)}
  // Quaternions use [w,x,y,z]. The camera looks along -z.
  function rotation(axis,angle){return [Math.cos(angle/2),...unit(axis).map(v=>v*Math.sin(angle/2))]}
  function compose([a,b,c,d],[e,f,g,h]){
    return [a*e-b*f-c*g-d*h,a*f+b*e+c*h-d*g,a*g+c*e+d*f-b*h,a*h+d*e+b*g-c*f];
  }
  function turn([w,...u],v){
    const t=cross(u,v);return plus(plus(v,t,2*w),cross(u,t),2);
  }
  function blend(a,b,v){
    let k=dot(a,b);if(k<0){b=b.map(x=>-x);k=-k}
    if(k>.9995)return unit(a.map((x,i)=>mix(x,b[i],v)));
    const angle=Math.acos(k),scale=Math.sin(angle);
    return a.map((x,i)=>(x*Math.sin((1-v)*angle)+b[i]*Math.sin(v*angle))/scale);
  }
  const X=[1,0,0],Z=[0,0,1],vertices=[],faces=[];
  for(const i of [-1,1])for(const j of [-1,1]){
    vertices.push(unit([0,i,j*phi]),unit([i,j*phi,0]),unit([j*phi,0,i]));
  }
  const neighbor=(i,j)=>dot(vertices[i],vertices[j])>.44;
  for(let i=0;i<10;i++)for(let j=i+1;j<11;j++)for(let k=j+1;k<12;k++){
    if(!neighbor(i,j)||!neighbor(i,k)||!neighbor(j,k))continue;
    const a=vertices[i],b=vertices[j],d=vertices[k];
    const center=plus(plus(a,b),d).map(v=>v/3),normal=unit(center);
    const ids=dot(cross(plus(b,a,-1),plus(d,a,-1)),normal)>0?[i,j,k]:[i,k,j];
    const up=unit(plus(a,center,-1)),across=cross(normal,up);
    const tilt=rotation(cross(normal,Z),Math.acos(normal[2]));
    const [x,y]=turn(tilt,up);
    const pose=compose(rotation(Z,-PI/2-Math.atan2(y,x)),tilt);
    faces.push({ids,center,normal,up,across,pose});
  }
  const focus=faces[0],labels=[20,2,14,8,17,6,11,5,18,12];
  const nearby=faces.filter(f=>dot(f.normal,focus.normal)>0).sort((a,b)=>dot(b.normal,focus.normal)-dot(a.normal,focus.normal));
  nearby.forEach((f,i)=>{
    f.face=labels[i];faces.find(g=>dot(g.normal,f.normal)<-.9999).face=21-f.face;
  });
  const targets=Object.fromEntries(faces.map(f=>[f.face,f.pose]));
  const initial=compose(rotation(Z,-.18),compose(rotation([1,.63,0],.41),targets[20]));
  function path(c,p){
    c.beginPath();c.moveTo(...p[0]);for(let i=1;i<p.length;i++)c.lineTo(...p[i]);c.closePath();
  }
  function poly(c,p,fill,outline,w=.7){
    path(c,p);c.fillStyle=fill;c.fill();
    if(outline){c.strokeStyle=outline;c.lineWidth=w;c.stroke()}
  }
  const tint=(r,g,b,f)=>`rgb(${Math.round(r*f)},${Math.round(g*f)},${Math.round(b*f)})`;
  function shade(c,start,end,colors){
    const g=c.createLinearGradient(...start,...end);
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g;
  }
  const halfway=(a,b,u)=>[mix(a[0],b[0],u),mix(a[1],b[1],u)];
  const metal=['#713004','#ffbd32','#fff2a2','#d98113','#fff2b7','#9b4a00'];
  const light=unit([-.39,-.68,.82]);
  function renderDie(c,q,r){
    const rotated=vertices.map(v=>turn(q,v));
    const camera=5.1,project=([x,y,z])=>[x*r*camera/(camera-z),y*r*camera/(camera-z)];
    const plane=rotated.map(project);
    const visible=faces.map(f=>({f,n:turn(q,f.normal),center:turn(q,f.center)}))
      .filter(({n,center})=>n[2]*camera>dot(n,center)+.00001).sort((a,b)=>a.n[2]-b.n[2]);
    c.save();c.lineJoin='round';c.lineCap='round';
    const trim=shade(c,[-r,-r],[r,r],metal);
    for(const {f} of visible){
      const points=f.ids.map(i=>plane[i]);poly(c,points,'#ac6415','#8a470e',1.25);
    }
    for(const {f,n,center} of visible){
      const p=f.ids.map(i=>plane[i]),o=project(center),front=n[2];
      const ring=v=>p.map(a=>halfway(a,o,v));
      const bevel=ring(.032),face=ring(.076),thin=ring(.104);
      const lit=clamp(.62+.33*dot(n,light)+.21*front);
      const glint=clamp(.46+.36*n[2]-.44*n[0]-.11*n[1]);
      poly(c,p,trim,'#562306',.92);
      for(let j=0;j<3;j++){
        const k=(j+1)%3;
        const stroke=shade(c,p[j],p[k],(j===0?metal:metal.slice().reverse()));
        poly(c,[p[j],p[k],face[k],face[j]],stroke);
      }
      poly(c,bevel,'#74370c','#fff0a7',.85);
      const special=f.face===20,colors=special?
        ['#ff6b35','#c41c21','#680820'].map((v,i)=>lit>.73?v:['#bf3418','#911020','#450a16'][i]):
        [[255,252,221],[252,230,181],[205,161,105]].map(([a,b,d],i)=>tint(a,b,d,lit+(i===0?.084:0)));
      poly(c,face,shade(c,p[0],halfway(p[1],p[2],.5),colors),'#ffda76',.9);
      path(c,thin);c.strokeStyle=special?'#ffb24886':'#97501b60';c.lineWidth=.72;c.stroke();
      for(let j=0;j<3;j++){
        const l=halfway(p[j],p[(j+2)%3],.145),h=halfway(p[j],p[(j+1)%3],.145);
        poly(c,[p[j],l,h],shade(c,l,h,['#b9640c','#fff2a3','#d6850e']),'#6c3107',.56);
      }
      if(front<.185)continue;
      // Project the local tangent axes for each engraving, so its number
      // follows its face across the edge without mirroring or changing.
      const tangent=v=>{
        const a=turn(q,v),z=camera-center[2];
        return [(a[0]+center[0]*a[2]/z)*r*camera/z,(a[1]+center[1]*a[2]/z)*r*camera/z];
      };
      const dx=tangent(f.across),dy=tangent(f.up).map(x=>-x);
      c.save();path(c,face);c.clip();
      c.transform(dx[0]/100,dx[1]/100,dy[0]/100,dy[1]/100,o[0],o[1]);
      c.textAlign='center';c.textBaseline='alphabetic';c.direction='ltr';
      const size=f.face<10?41:34;
      c.font='800 '+size+'px Rubik, Arial, sans-serif';
      c.lineWidth=1.2;c.strokeStyle=special?'#400611':'#fffae3';
      const number=String(f.face),base=size*.35+1.8;
      c.strokeText(number,0,base+.6);
      c.fillStyle=special?shade(c,[0,-16],[0,17],['#fffbe1','#ffd675','#fff4b0']):
        shade(c,[0,-14],[0,18],['#5d1117','#ab1723','#570d18']);
      c.fillText(number,0,base);
      if(f.face===6||f.face===9)c.fillRect(-6,20,12,1.65);
      if(special)poly(c,[[-10,-22],[-13,-32],[-5,-28],[0,-36],[5,-28],[13,-32],[10,-22]],'#ffe28a','#80320a',.9);
      else poly(c,[[0,-33],[3.2,-28],[0,-23],[-3.2,-28]],'#d7891f','#8f460c',.6);
      c.restore();
      c.save();c.globalAlpha=Math.max(0,glint-.72)*.7;poly(c,face,'#fff9dd');c.restore();
    }
    c.restore();
    return visible.at(-1).f.face;
  }
  const {glow,star,sparks,orbit}=tnxCoinMotion;
  const cache=new WeakMap();
  function paint(canvas,_icon,ms,face){
    const c=canvas.getContext('2d'),scale=canvas.width/500;
    const idle=face===0,t=ms/1000,settle=idle?1:smooth(1.64,2.29,t);
    const award=face>10,rare=face===20,loss=face===1,neutral=!idle&&!award&&!loss;
    const accent=loss?'#ff7772':neutral?'#b5c5f6':'#ffca63',hot=settle>.12?accent:'#ffca63';
    const light=loss?'#ef2344':neutral?'#829dee':rare?'#ff8b13':'#f6a937';
    c.setTransform(scale,0,0,scale,0,0);c.clearRect(0,0,500,348);
    glow(c,250,172,240,'#e08b26',.28*(1-settle),.70);
    glow(c,250,172,240,light,(.36+.055*Math.sin(2.24*t))*settle,.70);
    orbit(c,t,.25+.66*settle,hot,!(loss&&settle>.12));
    for(let i=0;i<44;i++){
      const x=17+465*rnd(i+207)+6*Math.sin(i+.7*t),y=19+294*rnd(i+17)+9*Math.cos(i+.8*t);
      c.globalAlpha=.38+.25*Math.sin(t*2.3+i);
      if(i%7===0)star(c,x,y,2+4*rnd(i+56),hot,t*.38);
      else{c.fillStyle=hot;c.fillRect(x,y,1.6,1.6)}
    }
    c.globalAlpha=1;
    // Three parabolic flights. Spin loses speed at each contact before
    // the camera tilts over the top facet for a face-on view.
    const a=clamp(t/.82),b=clamp((t-.82)/.53),d=clamp((t-1.35)/.31);
    const arc=u=>4*u*(1-u),height=(70*(1-a)+79*arc(a)+55*arc(b)+18*arc(d))*(1-settle);
    const x=365-171*a+48*b+8*d,y=216-height-44*settle;
    const spin=(1-(1-a)**1.22)*1.56+(1-(1-b)**1.38)*.83+(1-(1-d)**1.6)*.61;
    const tilt=(.86+.17*arc(d))*(1-settle);
    const rolling=compose(rotation([.73,-.74,.42],TAU*spin),blend(initial,targets[face]||initial,smooth(0,1.59,t)));
    const pose=idle?initial:compose(rotation(X,tilt),rolling);
    const r=72+36*settle+(idle?0:5*Math.sin(PI*settle));
    glow(c,x,292,91+45*settle,'#04010a',.9-.006*height,.14);
    glow(c,x,290,114+37*settle,hot,.16+.12*settle,.045);
    if(!idle){
      for(const [time,fx,strength] of [[.82,194,1],[1.35,242,.68],[1.66,250,.45]]){
        const age=t-time;if(age<0||age>.46)continue;
        const k=age/.46;
        c.save();c.strokeStyle='#ffca77';c.globalAlpha=(1-k)*.8*strength;
        c.beginPath();c.ellipse(fx,285,31+101*k,6+19*k,0,0,TAU);c.stroke();c.restore();
        glow(c,fx,280,135,'#ffbd57',strength*.63*(1-k),.12);
      }
      const flash=smooth(1.88,2.19,t)*(1-smooth(2.19,2.68,t));
      glow(c,250,176,242,hot,flash*(rare?.88:.47),.69);
      glow(c,250,178,238,hot,flash*.66,.05);
    }
    let top;
    if(settle===1){
      let saved=cache.get(canvas);
      if(!saved||saved.face!==face){
        const image=canvas.ownerDocument.createElement('canvas');image.width=image.height=480;
        const ctx=image.getContext('2d');ctx.setTransform(2,0,0,2,240,240);
        saved={face,image,top:renderDie(ctx,pose,r)};cache.set(canvas,saved);
      }
      c.drawImage(saved.image,130,52,240,240);top=saved.top;
    }else{
      c.save();c.translate(x,y);top=renderDie(c,pose,r);c.restore();
    }
    if(!idle&&!neutral)sparks(c,t-2.1,award);
    if(rare)sparks(c,t-2.43,true);
    if(settle>0){
      for(const [px,py,offset] of [[181,100,0],[321,222,3.6],[331,114,1.8]]){
        const n=settle*(.5+.5*Math.sin(2.3*t+offset))**3;
        glow(c,px,py,26,hot,n*.58);star(c,px,py,n*11,'#fff5d7',t*.26);
      }
    }
    return top;
  }
  return {paint,revealAt};
})();

// The approved reputation artwork stays intact. Only the level earned by
// this receipt is drawn on the enamel medallion.
const tnxXpMotion=(()=>{
  const {glow,star}=tnxCoinMotion,TAU=Math.PI*2;
  const clamp=x=>Math.min(1,Math.max(0,x));
  const smooth=(a,b,v)=>{const u=clamp((v-a)/(b-a));return u*u*(3-2*u)};
  const rand=i=>{const v=Math.sin(i*38.43+.85)*43127;return v-Math.floor(v)};
  function gradient(c,x,y,u,v,stops){
    const g=c.createLinearGradient(x,y,u,v);stops.forEach((col,i)=>g.addColorStop(i/(stops.length-1),col));return g;
  }
  function path(c,points,fill,stroke,w=1){
    c.beginPath();c.moveTo(...points[0]);for(const p of points.slice(1))c.lineTo(...p);c.closePath();
    if(fill){c.fillStyle=fill;c.fill()}
    if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke()}
  }
  function circle(c,r,fill,stroke,w=1){
    c.beginPath();c.arc(0,0,r,0,TAU);
    if(fill){c.fillStyle=fill;c.fill()}
    if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke()}
  }
  function crest(canvas,level){
    const sprite=canvas.ownerDocument.createElement('canvas');sprite.width=640;sprite.height=544;
    const c=sprite.getContext('2d');c.setTransform(2,0,0,2,320,272);c.lineJoin='round';
    const gold=['#fff6ad','#ffbc36','#ad5407','#fff3a4','#ffbf36','#773408'];
    const rim=gradient(c,-68,-75,75,87,gold),light=gradient(c,0,-46,0,46,['#fffddb','#fff0a3','#ffc743','#da810e']);
    const enamel=gradient(c,0,-96,0,88,['#4badff','#145cb6','#062f73','#061b46','#0e489b']);
    const polar=(a,r)=>[Math.cos(a)*r,Math.sin(a)*r];
    circle(c,92,'#321505','#ffc94b',2);
    circle(c,90,rim,'#733603',1.5);circle(c,84,enamel,'#fff1b0',1.8);
    for(let i=0;i<32;i++){
      const a=i*TAU/32,b=a+TAU/32;
      path(c,[polar(a,83),polar(b,83),polar((a+b)/2,71)],i%2?'#398fff99':'#08275fb0');
    }
    circle(c,73,rim,'#031633',1.4);
    const core=c.createRadialGradient(-18,-40,6,0,0,82);
    ['#206cc6','#113d83','#091e4e','#040e28'].forEach((col,j)=>core.addColorStop(j/3,col));
    circle(c,69,core,'#552703',1.2);circle(c,65,null,'#93c9ff55',1);
    c.save();c.setLineDash([1.1,4]);circle(c,61,null,'#82beff70',1.1);c.restore();
    // Gold laurel pairs, tapered towards the tips.
    for(const direction of [-1,1]){
      c.save();c.scale(direction,1);c.lineCap='round';
      c.beginPath();c.moveTo(8,101);c.bezierCurveTo(75,113,134,30,104,-46);c.strokeStyle='#7f3b09';c.lineWidth=5;c.stroke();
      c.strokeStyle='#f9bb44';c.lineWidth=2;c.stroke();
      for(let j=0;j<9;j++){
        const a=1.27-j*.19,r=106;
        const x=Math.cos(a)*r,y=Math.sin(a)*r;
        for(const side of [1,-1]){
          c.save();c.translate(x,y);c.rotate(a-.10+side*(j===8?.22:.62));
          const h=32-j*.74;
          c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-11,-12,-5,-21,1,-h);c.bezierCurveTo(8,-21,9,-11,0,0);
          c.fillStyle=gradient(c,-6,0,7,0,['#a35b0f','#fff197','#ffbf29','#894302']);c.fill();
          c.strokeStyle='#5a2a03';c.lineWidth=.95;c.stroke();
          c.beginPath();c.moveTo(0,-2);c.lineTo(1,-h+4);c.strokeStyle='#ffed9a';c.lineWidth=.8;c.stroke();
          c.restore();
        }
      }
      c.restore();
    }
    const crown=[[-30,-74],[-39,-102],[-16,-91],[0,-114],[16,-91],[39,-102],[30,-74]];
    path(c,crown,gradient(c,-30,-112,33,-76,['#ffb629','#fff9b5','#df9119','#fff194','#cd780a']),'#512500',2.5);
    path(c,[[-30,-71],[30,-71],[28,-65],[-28,-65]],rim,'#552606',1.4);
    path(c,[[0,-101],[7,-91],[0,-82],[-7,-91]],'#0a57b7','#fff7c4',1.6);
    c.save();c.textAlign='center';c.textBaseline='middle';c.direction='ltr';
    c.font='800 '+(level<10?100:level<100?75:51)+'px Rubik, Arial, sans-serif';
    c.lineWidth=6;c.strokeStyle='#301400';c.strokeText(level,0,8);
    c.fillStyle='#a55606';c.fillText(level,0,9);c.lineWidth=2;c.strokeStyle='#fff0a3';c.strokeText(level,0,4);
    c.fillStyle=light;c.fillText(level,0,4);c.restore();
    const jewel=Array.from({length:10},(_,j)=>{const [x,y]=polar(-TAU/4+j*TAU/10,j%2?12:25);return [x,y+94]});
    path(c,jewel,gradient(c,-20,76,18,114,gold),'#673006',2.5);
    for(let j=0;j<10;j++)path(c,[jewel[j],jewel[(j+1)%10],[0,94]],j%2?'#ffe88380':'#ba59065e');
    return sprite;
  }
  const cache=new WeakMap();
  function paint(canvas,art,ms,receipt){
    const c=canvas.getContext('2d'),q=canvas.width/500;
    const t=ms/1000,upgrade=!!receipt&&receipt.after.level>receipt.before.level;
    const age=t-1.22,burst=receipt?smooth(.87,1.23,t)*(1-smooth(1.23,1.86,t)):0;
    const revealed=upgrade&&age>=0,accent=revealed?'#ffcf60':'#72ccff';
    c.setTransform(q,0,0,q,0,0);c.clearRect(0,0,500,312);
    glow(c,250,158,239,'#2173ff',.4+.045*Math.sin(t*2.2),.64);
    if(revealed)glow(c,250,152,212,'#f5a820',.28,.69);
    for(let i=0;i<63;i++){
      const x=24+452*rand(i+75)+4*Math.sin(t+i),y=18+274*rand(i+27)+9*Math.cos(.85*t+i);
      c.globalAlpha=.35+.27*Math.sin(t*2+i);
      if(i%8===0)star(c,x,y,2+4*rand(i+51),i%3?accent:'#ffe9ab',t*.23);
      else{c.fillStyle=i%3?accent:'#fff1b8';c.fillRect(x,y,1.6,1.6)}
    }
    c.globalAlpha=1;
    c.save();c.translate(250,155);c.rotate(.13*t+burst*.22);
    for(const [r,opacity,pattern] of [[113,.32,[]],[124,.6,[1,6]],[140,.19,[]]]){
      c.globalAlpha=opacity;c.setLineDash(pattern);circle(c,r,null,accent);
    }
    c.setLineDash([]);
    for(let i=0;i<8;i++){
      c.rotate(TAU/8);c.globalAlpha=.72+.24*Math.sin(i+t);
      star(c,0,-124,i%2?4:7,i%2?accent:'#fff0a9',0);
    }
    c.restore();
    glow(c,250,289,153,'#040615',.93,.10);glow(c,250,286,170,accent,.19,.038);
    if(receipt&&t<1.26){
      for(let i=0;i<28;i++){
        const u=clamp((t-rand(i+22)*.46)/.77);
        const angle=TAU*rand(i+83)+u*.9,r=(1-u)*(91+rand(i+41)*96);
        const x=250+Math.cos(angle)*r,y=154+Math.sin(angle)*r*.74;
        c.globalAlpha=Math.sin(u*Math.PI);star(c,x,y,3+u*6,i%3?'#9debff':'#ffda6e',angle);
      }
      c.globalAlpha=1;
    }
    if(revealed){
      let saved=cache.get(canvas);
      if(!saved||saved.level!==receipt.after.level){
        saved={level:receipt.after.level,image:crest(canvas,receipt.after.level)};cache.set(canvas,saved);
      }
      const k=.58+.42*smooth(0,.25,age)+.12*Math.sin(Math.PI*clamp(age/.44));
      c.save();c.translate(250,158+24*(1-smooth(0,.3,age)));c.scale(k,k);
      c.drawImage(saved.image,-160,-136,320,272);c.restore();
    }else{
      const s=receipt?(upgrade?1+.09*smooth(.02,.52,t)-.69*smooth(.56,1.22,t):1+.095*Math.sin(Math.PI*clamp(t/1.75))):1;
      const size=191*s;
      c.drawImage(art,250-size/2,154-size/2,size,size);
    }
    if(receipt){
      glow(c,250,154,198,'#aeeaff',burst*.9,.74);glow(c,250,154,244,'#fff5be',burst*.93,.056);
      if(age>=0&&age<.78){
        const u=age/.78;c.save();c.translate(250,155);c.globalAlpha=(1-u)**2;
        circle(c,60+u*96,null,'#ffeeac',3*(1-u));c.restore();
      }
      if(upgrade){
        c.save();c.translate(0,-6);c.scale(1,.904);tnxCoinMotion.sparks(c,age,true);c.restore();
      }
    }
    for(const [x,y,f] of [[176,91,0],[310,216,3.5],[324,107,1.7]]){
      const s=(.5+.5*Math.sin(2.6*t+f))**3;glow(c,x,y,23,accent,.6*s);star(c,x,y,10*s,'#fff8cc',t*.31);
    }
  }
  return {paint};
})();

// Original animal crests stand in for the synthetic chat members. No profile
// photos or names from the public leaderboard are used in this preview.
const tnxHandMotion=(()=>{
  const profiles={
    sender:['سهيل','falcon','#ffae45','#72341d'],
    receiver:['فيصل','wolf','#6ecbff','#1d3d90'],
    ghaim:['غيم','cat','#c99aff','#542eaf'],
    badr:['بدر','fox','#ff9949','#933221'],
    nouf:['نوف','owl','#62edcf','#046970'],
    fahad:['فهد','tiger','#ffc34d','#9f4214'],
    reem:['ريم','rabbit','#ff92bd','#87245b']
  };
  const TAU=Math.PI*2,clamp=n=>Math.max(0,Math.min(1,n));
  const smooth=n=>{n=clamp(n);return n*n*(3-2*n)};
  const ring=(c,x,y,r)=>{c.beginPath();c.arc(x,y,r,0,TAU)};
  const crests=new Map();
  // Paint once at high resolution, then composite the moving selection strip.
  function portrait(id){
    if(crests.has(id))return crests.get(id);
    const [,animal,a,b]=profiles[id],badge=document.createElement('canvas');
    badge.width=badge.height=320;
    const c=badge.getContext('2d');
    c.scale(3.2,3.2);c.translate(50,50);
    const grad=(top,bottom)=>{const g=c.createLinearGradient(-9,-44,10,46);g.addColorStop(0,top);g.addColorStop(1,bottom);return g};
    const ink='#11121f',light='#fff3dd',deep=grad('#39334c',ink),fur=grad(a,b);
    const shape=(path,fill,stroke='',w=1.8)=>{
      const p=new Path2D(path);c.fillStyle=fill;c.fill(p);
      if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.lineJoin='round';c.stroke(p)}
    };
    ring(c,0,0,48);c.fillStyle=grad(a,b);c.fill();c.clip();
    c.fillStyle='#14132560';
    for(let i=-100;i<90;i+=11){c.beginPath();c.moveTo(i,50);c.lineTo(i+67,-50);c.lineTo(i+71,-50);c.lineTo(i+4,50);c.fill()}
    ring(c,0,0,41);c.fillStyle=grad(b,'#171126');c.fill();
    const mirror=fn=>{c.save();fn();c.scale(-1,1);fn();c.restore()};
    if(animal==='owl'||animal==='falcon'){
      const owl=animal==='owl';
      shape(owl?'M-37 -31 L-12 -23 Q0 -28 12 -23 L37 -31 L32 -6 L34 11 L23 28 L0 39 L-23 28 L-34 11 L-32 -6Z':'M0 -35 L29 -21 L38 -6 L30 -9 L39 7 L27 5 L32 19 L18 17 L15 29 L0 37 L-15 29 L-18 17 L-32 19 L-27 5 L-39 7 L-30 -9 L-38 -6 L-29 -21Z',owl?deep:light,ink,3);
      mirror(()=>{
        if(owl){
          shape('M0 3 Q-18 -15 -30 -14 Q-38 13 -17 20 L-4 17Z',light);
          ring(c,-16,3,11);c.fillStyle=ink;c.fill();ring(c,-16,3,8);c.fillStyle=a;c.fill();ring(c,-16,3,5);c.fillStyle=ink;c.fill();
          ring(c,-18,0,2);c.fillStyle='#fff';c.fill();
          shape('M-32 -24 L-4 -13 L0 -3 L-16 -12Z',a);
          shape('M-15 22 L0 31 L-3 25Z',a);
        }else{
          shape('M-31 -13 L0 -2 L-7 13 L-14 3 L-24 0Z',ink);
          shape('M-25 -8 L-6 -1 L-17 -2Z',a);
          shape('M-33 8 L-16 8 L-8 23 L-20 15Z','#a5a7bd');
        }
      });
      shape(owl?'M0 -1 L7 10 L0 19 L-7 10Z':'M0 -4 L10 6 L1 24 L-9 6Z',grad('#fff48c','#ff810d'),ink,2);
    }else{
      const rabbit=animal==='rabbit',cat=animal==='cat',tiger=animal==='tiger',wolf=animal==='wolf';
      mirror(()=>{
        if(rabbit){
          shape('M-26 -8 Q-39 -43 -19 -44 Q-9 -43 -4 -10Z',light,ink,2.6);
          shape('M-21 -10 Q-31 -40 -19 -38 L-11 -11Z',a);
        }else if(tiger){
          ring(c,-24,-20,13);c.fillStyle=ink;c.fill();ring(c,-24,-20,10);c.fillStyle=b;c.fill();
        }else{
          shape('M-33 -2 L-35 -36 L-7 -20Z',cat?deep:fur,ink,3);
          shape('M-29 -10 L-31 -29 L-15 -17Z',cat?a:ink);
        }
      });
      const head=rabbit?'M0 -16 Q-24 -21 -30 6 Q-38 29 0 35 Q38 29 30 6 Q24 -21 0 -16Z':
        cat||tiger?'M0 -26 L23 -19 L32 -6 L35 15 L19 27 L0 34 L-19 27 L-35 15 L-32 -6 L-23 -19Z':
        'M0 -26 L25 -17 L38 3 L30 2 L36 15 L20 18 L0 36 L-20 18 L-36 15 L-30 2 L-38 3 L-25 -17Z';
      shape(head,rabbit?light:cat?deep:fur,ink,3);
      mirror(()=>{
        if(rabbit){
          ring(c,-13,6,4);c.fillStyle=ink;c.fill();ring(c,-14,5,1.2);c.fillStyle='white';c.fill();
          ring(c,-21,13,4);c.fillStyle='#ff9dbd';c.fill();
          shape('M-17 -6 L-8 -3 L-14 -7Z',b);
          return;
        }
        if(!cat){
          shape('M-32 9 L-20 8 L-7 13 L0 5 L0 31 L-18 16Z',light);
          shape('M-22 -17 L-3 -21 L-8 -5Z',wolf?'#d9f7ff':'#fff1bb60');
        }else shape('M-28 -3 L-11 -16 L-17 -4Z',a);
        if(tiger){shape('M-30 -6 L-19 -4 L-30 0Z M-30 2 L-20 4 L-30 10Z M-14 -19 L-8 -8 L-8 -21Z',ink)}
        if(wolf)shape('M-13 -22 L0 -25 L0 0Z','#18356d');
        shape('M-26 -9 L-5 0 L-6 10 L-20 6Z',ink);
        shape('M-21 -3 L-9 2 L-10 5 L-17 3Z',cat?'#97ffe1':'#fff6a5');
        if(cat)shape('M-9 15 L-29 12 L-28 14Z M-11 18 L-26 20 L-26 18Z',a);
      });
      if(tiger)shape('M-4 -24 L4 -24 L0 -9Z',ink);
      if(rabbit||tiger)shape('M0 15 Q-5 10 -12 16 Q-9 28 0 23 Q9 28 12 16 Q5 10 0 15Z','#fff');
      shape('M-6 12 L6 12 L0 19Z',cat?a:ink);
      if(!rabbit&&!cat)shape('M0 18 L6 22 L0 21 L-6 22Z',ink);
    }
    ring(c,0,0,46.3);c.strokeStyle='#ffffff70';c.lineWidth=1;c.stroke();
    crests.set(id,badge);return badge;
  }
  function prepare(actor,receipt){
    const names=Object.keys(profiles).filter(id=>id!==actor);
    const target=receipt?.target||names[0],index=names.indexOf(target);
    const order=names.map((_,n)=>names[(index+n)%names.length]);
    const cards=order.map(portrait);
    return {cards,name:profiles[target][0],display:profiles[actor][0]};
  }
  function sparkle(c,x,y,r,color){
    c.save();c.translate(x,y);c.scale(r,r);c.fillStyle=color;c.beginPath();
    c.moveTo(0,-1);c.quadraticCurveTo(.08,-.12,.85,0);c.quadraticCurveTo(.08,.08,0,1);
    c.quadraticCurveTo(-.08,.08,-.85,0);c.quadraticCurveTo(-.08,-.12,0,-1);c.fill();c.restore();
  }
  function glow(c,x,y,r,colour){
    const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,colour);g.addColorStop(1,'rgba(65,26,99,0)');
    c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
  }
  function paint(canvas,hand,scene,t,receipt){
    const c=canvas.getContext('2d'),X=250,Y=151;
    c.setTransform(canvas.width/500,0,0,canvas.height/280,0,0);c.clearRect(0,0,500,280);
    const moving=!!receipt,won=receipt?.kind==='transfer',lock=moving?smooth((t-1900)/490):0;
    const pulse=Math.sin(t/740),gild=won?lock:0;
    glow(c,X,Y,200,gild>.5?'#df8d255c':'#8f4ced6b');
    c.save();c.translate(X,Y);c.rotate(.12*Math.sin(t/4600)-.18);
    c.lineWidth=.88;
    for(let i=0;i<3;i++){
      c.strokeStyle=['#dcb5ff25','#d2a2f028','#fbc9683d'][i];
      c.beginPath();c.ellipse(0,0,188+54*i,103+i*7,i*.31,0,TAU);c.stroke();
      const spin=t/4200+i*2;c.save();c.rotate(i*.31);
      sparkle(c,Math.cos(spin)*(188+54*i),Math.sin(spin)*(103+i*7),4+i,'#ffe1a2');c.restore();
    }
    c.restore();
    for(let i=1;i<=52;i++){
      const x=i*177.3%514,y=282-((i*61.5+t*(.003+i%3*.003))%271),r=1+.7*Math.sin(i+t/500);
      c.globalAlpha=.38+.24*Math.sin(i*3+t/630);
      if(i%8===0)sparkle(c,x,y,2.6*r,'#fff0c7');
      else{ring(c,x,y,r*.76);c.fillStyle=i%3?'#cfa6ff':'#ffdc8b';c.fill()}
    }
    c.globalAlpha=1;
    if(!moving||receipt.kind==='no_target'){
      c.save();c.translate(X,Y+Math.sin(t/800)*4);c.rotate(pulse*.033);
      if(hand)c.drawImage(hand,-114,-114,228,228);c.restore();return;
    }
    const slide=clamp(t/2050),rev=(1-slide)**2.08*15.2;
    const reach=smooth((t-1850)/480),radius=67+reach*13+3*Math.sin(Math.PI*lock);
    const cards=scene.cards;
    const positions=[];
    for(let k=Math.round(rev)-3;k<=Math.round(rev)+3;k++){
      const f=k-rev;
      if(Math.abs(f)>2.86)continue;
      const focus=Math.max(0,1-Math.abs(f));
      positions.push({f,focus,k});
    }
    positions.sort((a,b)=>a.focus-b.focus);
    for(const {k,f,focus} of positions){
      const x=X+f*(116+lock*31),y=Y+Math.min(16,5*f*f)-3*pulse*lock;
      const size=40+focus*(radius-40);
      c.globalAlpha=clamp(1-(Math.abs(f)-.9)/1.66)*(.55+.45*focus)*(1-lock*(1-focus));
      c.drawImage(cards[(k%cards.length+cards.length)%cards.length],x-size,y-size,size*2,size*2);
    }
    c.globalAlpha=1;
    c.save();c.translate(X,Y-3*pulse*lock);
    const line=radius+3;
    ring(c,0,0,line);c.lineWidth=2.7;c.strokeStyle=won&&lock>.55?'#ffe098':'#caa1ff';c.stroke();
    c.lineWidth=1.4;c.strokeStyle='#edd0fc70';c.setLineDash([1,5]);c.lineDashOffset=t/94;
    ring(c,0,0,line+7);c.stroke();c.setLineDash([]);
    for(const dir of [-1,1]){
      const n=dir*(line+18+Math.sin(t/240)*2);
      c.fillStyle='#ffcd70';c.beginPath();c.moveTo(-9,n+dir*10);c.lineTo(0,n);c.lineTo(9,n+dir*10);c.closePath();c.fill();
    }
    if(t>=1940&&t<2640){
      const v=(t-1940)/700;c.globalAlpha=(1-v)**2;c.lineWidth=3;c.strokeStyle='#ffefbc';ring(c,0,0,line+v*82);c.stroke();
    }
    c.restore();
    if(lock>0&&hand){
      const grab=Math.sin(Math.PI*smooth((t-2160)/500));
      c.save();c.translate(X+156-88*lock-20*grab,Y-28+80*lock-20*grab+2*pulse);
      c.globalAlpha=lock;c.rotate(-.17+.34*grab);c.drawImage(hand,-49,-49,98,98);c.restore();
    }
    if(won&&t>2180){
      for(let i=0;i<14;i++){
        const a=i*2.4+t/4700,d=99+18*Math.sin(i*19),p=.5+.5*Math.sin(i*16+t/305);
        sparkle(c,X+Math.cos(a)*d,Y+Math.sin(a)*d,p*6.5,'#ffedb4');
      }
    }
  }
  return {prepare,paint,portrait};
})();

// The authority chooses the holder. Every screen paints that same throw from
// an absolute event age; no local random rolls, timers or per-frame simulation.
const tnxPotatoMotion=(()=>{
  const places={
    sender:{x:410,y:191,name:'سهيل'},
    ghaim:{x:250,y:202,name:'غيم'},
    receiver:{x:90,y:191,name:'فيصل'}
  };
  const seats=Object.keys(places),tau=Math.PI*2;
  const {sin,cos,abs,max,min,pow}=Math;
  const unit=n=>max(0,min(1,n));
  const smooth=n=>{n=unit(n);return n*n*(3-2*n)};
  const mix=(a,b,t)=>a+(b-a)*t;
  const noise=i=>{const n=sin(i*293.4+137.1)*1842.312;return n-Math.floor(n)};
  function circle(c,x,y,r){
    c.beginPath();c.arc(x,y,r,0,tau);
  }
  function glow(c,x,y,r,rgb,alpha){
    if(alpha<=0||r<=0)return;
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,'rgba('+rgb+','+alpha+')');
    g.addColorStop(.52,'rgba('+rgb+','+(alpha*.38)+')');
    g.addColorStop(1,'rgba('+rgb+',0)');
    c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
  }
  function glint(c,x,y,r){
    c.save();c.translate(x,y);c.scale(r*.8,r);c.fillStyle='#fff4c6';c.beginPath();
    c.moveTo(0,-1);c.quadraticCurveTo(.08,-.1,1,0);c.quadraticCurveTo(.08,.08,0,1);
    c.quadraticCurveTo(-.08,.1,-1,0);c.quadraticCurveTo(-.08,-.1,0,-1);c.fill();c.restore();
  }
  function backdrop(c,ms){
    c.save();
    // Fine orbital strands and moving brass pins behind the team.
    for(let n=0;n<3;n++){
      c.save();c.translate(250,145);c.rotate((n-1)*.215);
      const rx=239+n*16,ry=87+n*9;
      c.beginPath();c.ellipse(0,0,rx,ry,0,0,tau);
      c.strokeStyle=n===1?'#ffce882a':'#ffe0ad14';c.lineWidth=.85;c.stroke();
      const a=n*3.85+(n===1?-1:1)*ms*.00014;
      glint(c,rx*cos(a),ry*sin(a),3.3);c.restore();
    }
    for(let i=0;i<34;i++){
      const v=(noise(i)+ms*(.000075+.00005*noise(i+10)))%1;
      const x=noise(i+81)*500+9*sin(v*6+i),y=244-232*v;
      c.globalAlpha=sin(v*Math.PI)*(.4+.28*cos(i*3+ms*.003));
      if(i%8===0)glint(c,x,y,3.5);
      else{c.fillStyle=i%3?'#f9bd72':'#ffa55a';circle(c,x,y,.6+noise(i+32));c.fill()}
    }
    c.restore();
  }
  function marker(c,x,y,lost){
    c.save();c.translate(x,y);c.fillStyle='#11111eea';circle(c,0,0,13);c.fill();
    c.fillStyle=lost?'#ff635a':'#73e7ba';circle(c,0,0,10.5);c.fill();
    c.strokeStyle=lost?'#480f10':'#123529';c.lineWidth=2.65;c.lineCap='round';c.lineJoin='round';
    c.beginPath();
    if(lost){c.moveTo(-4,-4);c.lineTo(4,4);c.moveTo(4,-4);c.lineTo(-4,4)}
    else{c.moveTo(-5,0);c.lineTo(-1.5,3.4);c.lineTo(5,-3.7)}
    c.stroke();c.restore();
  }
  function player(c,id,scene,t,focus,heat,impact){
    const seat=places[id],me=scene.me===id,joined=scene.joined.includes(id);
    const burned=scene.phase==='exploded'&&id===scene.holder;
    const result=scene.phase==='exploded'||scene.phase==='draw';
    const pulse=.5+.5*sin(t*(.005+heat*.009));
    const x=seat.x,y=seat.y,r=35+focus*6+impact*2;
    const brass=c.createLinearGradient(-r,-r,r,r);
    brass.addColorStop(0,'#fffbc4');brass.addColorStop(.26,'#ffb036');
    brass.addColorStop(.48,'#fff8ad');brass.addColorStop(.76,'#ed7026');brass.addColorStop(1,'#ffe299');
    if(focus>0||burned)glow(c,x,y,74,burned||heat>.65?'255,65,25':'255,151,34',burned?.35:focus*(.38+.17*pulse));
    c.save();c.translate(x,y);c.fillStyle='#0a0a14';circle(c,0,0,r+4);c.fill();
    circle(c,0,0,r+2);c.lineWidth=1.65;
    c.strokeStyle=burned?'#ff6554':joined?'#fbe2ff5c':'#c7bedd4d';
    if(!joined)c.setLineDash([4,5]);c.stroke();c.setLineDash([]);
    c.globalAlpha=burned?.57:joined?1:.52;
    c.drawImage(tnxHandMotion.portrait(id),-r,-r,2*r,2*r);c.globalAlpha=1;
    if(burned){
      circle(c,0,0,r-1);c.fillStyle='#48130d55';c.fill();
      // The cracks stay confined to the charred crest.
      c.save();c.clip();c.strokeStyle='#ff894dca';c.lineWidth=1.4;
      for(let i=0;i<4;i++){
        c.rotate(1.56);c.beginPath();c.moveTo(-7,-r);c.lineTo(-1,-r+9);c.lineTo(-6,-r+12);c.lineTo(-2,-r+21);c.stroke();
      }
      c.restore();
    }
    if(focus>0){
      c.globalAlpha=focus;c.lineWidth=3;
      c.strokeStyle=heat>.65?'#ff754a':brass;circle(c,0,0,r+2);c.stroke();
      c.lineWidth=1;c.strokeStyle=heat>.65?'#ff8665':'#ffd889a0';
      for(let k=0;k<4;k++){
        const a=k*tau/4+t*.00077;
        c.beginPath();c.arc(0,0,r+6,a,a+1.25);c.stroke();
      }
      const a=t*.0018;glint(c,(r+3)*cos(a),(r+3)*sin(a),4.2+pulse*2);
      c.globalAlpha=1;
    }
    if(joined&&(result||scene.phase==='joining'))marker(c,r*.76,r*.76,burned);
    c.restore();
    const baseline=y+66;
    c.save();c.textAlign='center';c.textBaseline='middle';c.direction='rtl';c.font='630 21px Rubik, sans-serif';
    if(me){
      const width=120;
      c.beginPath();c.moveTo(x-width/2+15,baseline-15);c.lineTo(x+width/2-15,baseline-15);
      c.arc(x+width/2-15,baseline,15,-Math.PI/2,Math.PI/2);
      c.arc(x-width/2+15,baseline,15,Math.PI/2,Math.PI*1.5);c.closePath();
      c.fillStyle='#ffca6915';c.fill();c.lineWidth=1;c.strokeStyle='#ffca693d';c.stroke();
    }
    c.fillStyle=burned?'#ffad94':me||focus>.55?'#ffda89':joined?'#fffaf5':'#bab4c7';
    c.fillText(me?seat.name+' · أنت':seat.name,x,baseline+.5,108);c.restore();
  }

  // The item follows a high parabola. A narrower throw uses less lift and
  // never clips the crown against the top at the apex.
  function flight(a,b,p){
    const f=.5-.5*cos(Math.PI*p),lift=sin(Math.PI*p);
    return {x:mix(a.x,b.x,f),y:mix(a.y,b.y,f)-lift*(31+abs(b.x-a.x)*.045)};
  }
  function trail(c,a,b,p){
    if(p<=0||p>=1||abs(b.x-a.x)<10)return;
    c.save();c.lineCap='round';c.lineJoin='round';
    c.globalAlpha=smooth(p*6)*smooth((1-p)*6);
    for(let i=0;i<3;i++){
      c.beginPath();
      for(let j=0;j<=15;j++){
        const w=j/15,at=flight(a,b,max(0,p-(1-w)*(.35-.049*i)));
        const x=at.x,y=at.y+(i-1)*(1-w)*20+4*sin(j*.35+p*13);
        if(j===0)c.moveTo(x,y);else c.lineTo(x,y);
      }
      c.lineWidth=[16,7,2][i];c.strokeStyle=['#ff501650','#ff9b26cb','#ffe091'][i];c.stroke();
    }
    for(let i=0;i<32;i++){
      const v=(noise(i)+p*2.15)%1,u=p-v*.38;
      if(u<=0)continue;
      const dot=flight(a,b,u),y=dot.y+(noise(i+42)-.5)*v*53+v*v*14;
      c.fillStyle=i%3?'#ffad4b':'#fff4a3';circle(c,dot.x,y,2.5*(1-v)+.25);c.fill();
    }
    c.restore();
  }
  function flame(c,ms,r,heat){
    // Small tapered tongues surround the existing flame art instead of
    // obscuring the face of the potato or its crown.
    c.save();c.scale(r/50,r/50);
    for(let side=-1;side<=1;side+=2){
      c.save();c.scale(side,1);
      for(let i=0;i<5;i++){
        const phase=ms*.009+i*3+side;
        const x=24+i*4,y=35-i*6;
        const tip=x+4+sin(phase)*6,h=(23+i*5+8*cos(phase))*(.74+.35*heat);
        const g=c.createLinearGradient(x,y,x,y-h);g.addColorStop(0,'#ffb527');
        g.addColorStop(.6,'#fb5217da');g.addColorStop(1,'#f7361120');
        c.fillStyle=g;c.beginPath();c.moveTo(x-11,y);
        c.bezierCurveTo(x-8,y-h*.4,tip+5,y-h*.55,tip,y-h);
        c.bezierCurveTo(tip+13,y-h*.32,x+12,y-4,x,y+4);
        c.fill();
      }
      c.restore();
    }
    c.restore();
  }
  function potato(c,img,x,y,diameter,t,tilt,heat){
    const r=diameter/2;
    glow(c,x,y,r*1.65,'255,104,22',.39+heat*.16);
    c.save();c.translate(x,y);c.rotate(tilt);flame(c,t,r,heat);
    if(img)c.drawImage(img,-r,-r,diameter,diameter);
    else{
      c.fillStyle='#db6c23';c.beginPath();c.ellipse(0,0,r*.76,r*.92,.36,0,tau);c.fill();
      c.fillStyle='#ffb955';c.beginPath();c.ellipse(-r*.2,-r*.15,r*.5,r*.66,.36,0,tau);c.fill();
    }
    c.restore();
    for(let i=0;i<15;i++){
      const v=(noise(i)+t*(.00067+noise(i+27)*.00068))%1;
      const px=x+(i%2?1:-1)*(r*(.65+noise(i+4)*.56)+6*sin(v*4+i));
      const py=y+r*.53-v*r*1.66;
      c.globalAlpha=sin(Math.PI*v)*.9;
      if(i%5===0)glint(c,px,py,3+noise(i+2)*2);
      else{circle(c,px,py,1.1+noise(i+10)*1.2);c.fillStyle=i%3?'#ff8b31':'#ffeb95';c.fill()}
    }
    c.globalAlpha=1;
  }

  function smoulder(c,x,y,ms){
    c.save();c.globalAlpha=smooth(ms/470);
    for(let i=0;i<12;i++){
      const u=(noise(i+180)+ms*(.00031+noise(i+77)*.00015))%1;
      const px=x+sin(u*6+i*2.2)*(7+u*19)+u*9;
      const py=y-36-120*u;
      glow(c,px,py,10+u*23,'176,154,156',.2*sin(Math.PI*u));
    }
    for(let i=0;i<19;i++){
      const u=(noise(i)+ms*(.00036+noise(i+51)*.00069))%1;
      const px=x+(noise(i+70)-.5)*81+9*sin(u*7+i);
      const py=y-24-118*u;
      c.fillStyle=i%3?'#ff7c34':'#ffbd5b';
      circle(c,px,py,sin(u*Math.PI)*(1.85+noise(i)));c.fill();
    }
    c.restore();
  }
  function blast(c,x,y,ms){
    if(ms<0||ms>1510)return;
    c.save();c.translate(x,y);
    const u=unit(ms/940),flash=1-unit(ms/380),rad=1-pow(1-u,3);
    glow(c,0,0,135,'255,95,23',.73*(1-u));
    // Pressure wave, then a short fireball assembled from layered lobes.
    for(let k=0;k<2;k++){
      const phase=unit((ms-k*85)/600);
      if(phase<=0||phase>=1)continue;
      c.globalAlpha=(1-phase)**2;c.lineWidth=k?3:7;
      c.strokeStyle=k?'#ff9b3d':'#ffec96';circle(c,0,0,14+135*(1-(1-phase)**3));c.stroke();
    }
    c.globalAlpha=1;
    for(let k=0;k<13;k++){
      const a=tau*k/13+noise(k)*.27,d=(30+noise(k+36)*44)*rad;
      const px=d*cos(a),py=d*sin(a)-u*u*45;
      const r=(27+14*noise(k+43))*(.68+.47*sin(Math.PI*u))*(1-smooth(u));
      if(r<.1)continue;
      c.globalAlpha=1-smooth(u);
      const g=c.createRadialGradient(px-r*.18,py+r*.2,r*.08,px,py,r);
      g.addColorStop(0,'#fff48a');g.addColorStop(.48,'#ffb328');
      g.addColorStop(.84,'#fd5317');g.addColorStop(1,'#fa351100');
      c.fillStyle=g;circle(c,px,py,r);c.fill();
    }
    if(flash>0){
      c.globalAlpha=flash;
      c.fillStyle='#fff5b6';c.beginPath();
      for(let n=0;n<26;n++){
        const angle=n*tau/26,reach=n%2===0?33:65+52*noise(n);
        const r=reach*(.68+.46*sin(flash*Math.PI));
        c.lineTo(r*cos(angle),r*sin(angle));
      }
      c.closePath();c.fill();glow(c,0,0,82,'255,248,215',flash);
    }
    c.lineCap='round';
    for(let i=0;i<74;i++){
      const span=540+noise(i+71)*960,w=ms/span;if(w>=1)continue;
      const a=noise(i+39)*tau,v=(85+noise(i+153)*146)*(1-(1-w)**2.3);
      const px=cos(a)*v,py=sin(a)*v+180*w*w-26*w;
      // Keep the captions readable, including on the smallest layout.
      c.globalAlpha=min(1,(1-w)*2.7)*unit((134-py)/24);
      if(!c.globalAlpha)continue;
      if(i%7===0){glint(c,px,py,6*(1-w));continue}
      c.strokeStyle=['#fffaa7','#ffa42a','#fc5727','#ffe879'][i%4];
      c.lineWidth=.6+(1-w)*3.3;c.beginPath();c.moveTo(px,py);
      const len=(4+noise(i)*19)*(1-w);
      c.lineTo(px-len*cos(a),py-len*(sin(a)+w*1.45));c.stroke();
    }
    c.restore();
  }
  function paint(canvas,image,scene,elapsedMs){
    const c=canvas.getContext('2d');if(!c)return;
    const t=max(0,Number(elapsedMs)||0),{phase,holder,from}=scene;
    const active=phase==='active',burn=phase==='exploded';
    const target=places[holder],source=places[from];
    const heat=active?unit(1-(scene.remainingMs||0)/10000):0;
    const p=unit(t/750),handover=smooth((p-.48)/.46);
    const impact=t<750?0:sin((t-750)/75)*Math.exp(-(t-750)/160);
    c.save();
    c.setTransform(canvas.width/500,0,0,canvas.height/292,0,0);
    c.clearRect(0,0,500,292);
    backdrop(c,t);
    if(burn&&target){
      glow(c,target.x,target.y-57,106,'235,55,27',.18+.035*sin(t*.004));
      smoulder(c,target.x,target.y,t);
    }
    if(!active&&!burn){
      const y=76+sin(t/690)*3;
      glow(c,250,y,118,'244,113,22',.14);
      c.save();c.translate(250,y);c.lineWidth=.95;
      for(let i=0;i<2;i++){
        c.strokeStyle=i?'#ffbb5550':'#ffd8923a';
        c.beginPath();c.ellipse(0,0,116+i*24,47+i*9,i?-.25:.25,0,tau);c.stroke();
        const a=t*.00067+i*Math.PI;c.save();c.rotate(i?-.25:.25);
        glint(c,(116+i*24)*cos(a),(47+i*9)*sin(a),4.8);c.restore();
      }
      c.restore();
      potato(c,image,250,y,139,t,sin(t/1050)*.055,.17);
    }
    for(const id of seats){
      const focus=active?(id===holder?handover:id===from?1-handover:0):0;
      player(c,id,scene,t,focus,heat,id===holder&&active?impact:0);
    }
    if(active&&target){
      const a=source?{x:source.x,y:source.y-104}:{x:250,y:76};
      const b={x:target.x,y:target.y-104};
      const pos=flight(a,b,p),loft=sin(p*Math.PI);
      const wiggle=heat>.72?(heat-.72)*sin(t*.048)*6:0;
      const y=pos.y+(3.5*sin(t/510)+impact*7)*handover;
      const span=mix(source?98:139,98,smooth(p*2.8))-loft*24+heat*4*handover;
      trail(c,a,b,p);
      potato(c,image,pos.x+wiggle,y,span,t,Math.sign(b.x-a.x)*loft*.53+.07*sin(t/447),heat);
    }else if(burn&&target){
      const x=target.x,y=target.y-91;
      if(t<108)potato(c,image,x,y-13+13*t/108,105-38*t/108,t,.1,1);
      blast(c,x,y,t-80);
    }
    c.restore();
  }
  return {paint};
})();

const tnxStreamEffects=(()=>{
  const smokeKey='stream.chat_clear';
  const cases={
    'stream.screen_freeze':{
      scene:'frost',modes:[['ok','بث مباشر'],['busy','تجميد شغّال'],['away','OBS مفصول']],
      prompt:'تجمّد صورة البث؟',tip:'توقف الصورة ٣ ثوانٍ، بعدها ترجع تتحرك تلقائيًا.',
      go:'تأكيد التجميد',during:'تجمّدت الصورة',done:'رجعت الحركة',detail:'تجمّدت صورة البث ٣ ثوانٍ ورجعت تلقائيًا.',ms:3000
    },
    [smokeKey]:{
      scene:'smoke',modes:[['ok','شات تجريبي'],['away','الشات مفصول']],
      prompt:'',tip:'بتنخصم قنبلة واحدة لمسح رسائل الشات التجريبي. شات تويتش ما يتغيّر.',
      go:'تأكيد الاستخدام',during:'الدخان يغطّي الشات',done:'انمسح الشات التجريبي',detail:'اختفت الرسائل الخمس. شات تويتش ما تغيّر.',ms:1700
    },
    'stream.bet_cancel':{
      scene:'cancel',modes:[['ok','رهان قائم'],['empty','ما فيه رهان']],
      prompt:'تلغي الرهان الحالي؟',tip:'ينتهي الرهان بدون فائز وترجع نقاط القناة للمشاركين.',
      go:'تأكيد الإلغاء',during:'جارٍ إلغاء الرهان',done:'انلغى الرهان',detail:'ما فيه فائز هالجولة. رصيدك في الحقيبة ما تغيّر.',ms:1300
    },
    'stream.nuke':{
      scene:'blast',modes:[['ok','بث مباشر'],['offline','البث متوقف'],['away','OBS مفصول']],
      prompt:'تنهي البث التجريبي؟',tip:'نيوك ينهي بث اليوم. هنا التأثير على المشهد التجريبي فقط.',
      go:'تأكيد إنهاء البث التجريبي',during:'انطلق نيوك!',done:'انتهى البث التجريبي',detail:'انتهى المشهد هنا فقط. بث تويتش ما تغيّر.',ms:2050
    }
  };
  const has=key=>Object.hasOwn(cases,key);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const clamp=(n,min=0,max=1)=>Math.max(min,Math.min(n,max));
  function track(canvas){
    const c=canvas.getContext('2d');
    if(!c)return ()=>{};
    const w=520,h=260,H=123;
    c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
    const strip=(a,b,x,y,tone)=>{c.fillStyle=tone;c.fillRect(a,b,x,y)};
    function shape(points,color){
      c.fillStyle=color;c.beginPath();
      for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
      c.closePath();c.fill();
    }
    function gradient(y,end,stops){
      const g=c.createLinearGradient(0,y,0,end);
      stops.forEach(([v,color])=>g.addColorStop(v,color));return g;
    }
    // Cache the skyline once; animate parallax, perspective and the ship in the foreground.
    const sky=gradient(0,H,[[0,'#121631'],[.47,'#3e2964'],[.78,'#c85a6f'],[1,'#ffb654']]);
    const road=gradient(H,h,[[0,'#624565'],[.24,'#24203f'],[1,'#070c23']]);
    const base=document.createElement('canvas');base.width=canvas.width;base.height=canvas.height;
    strip(0,0,w,H,sky);
    for(let k=0;k<84;k++)strip((k*113)%w,(k*37)%89,k%5===0?1.4:.7,.7,'#fce8ff93');
    c.save();c.beginPath();c.arc(260,92,43,0,Math.PI*2);c.clip();
    strip(210,43,100,100,gradient(43,130,[[0,'#fff7ac'],[.5,'#ffa650'],[1,'#fb4769']]));
    for(let j=76;j<H;j+=7)strip(200,j,125,1.4+(j-76)*.05,sky);
    c.restore();
    for(let side of [-1,1]){
      c.save();c.translate(w/2,0);c.scale(side,1);
      for(let layer=0;layer<3;layer++){
        let x=7;
        for(let i=0;x<260;i++){
          const seed=(i+6*side)*29+layer*17;
          const bw=6+Math.abs(Math.cos(seed*1.46))*17;
          const bh=(8+Math.abs(Math.sin(seed))*(x*.4))*(1-layer*.12);
          const color=['#8c4667','#422c53','#181834'][layer];
          strip(x,H-bh,bw,bh+1,color);
          if(i%3===0)strip(x+3,H-bh-8,1,8,color);
          if(layer===2){
            strip(x,H-bh,1,bh,'#bc557a');
            for(let m=5;m<bh-3;m+=6){
              if((m+i)%5!==0)strip(x+3,H-bh+m,bw*.42,1,i%2?'#ffb47890':'#63a2e476');
            }
          }
          x+=bw+.5;
        }
      }
      c.restore();
    }
    strip(0,H,w,h-H,road);
    base.getContext('2d').drawImage(canvas,0,0);
    return ms=>{
      const t=ms*.001;
      c.drawImage(base,0,0,w,h);
      const drift=Math.sin(t*1.45)*57;
      for(let side of [-1,1]){
        c.save();c.translate(260,0);c.scale(side,1);
        shape([5,H,11,H,425,h,389,h],'#e34989');
        shape([4,H,5,H,395,h,386,h],'#f9ade3');
        shape([3,H,4,H,148,h,145,h],'#6ba7ed73');
        for(let j=0;j<10;j++){
          const p=((j/10+t*.55)%1)**2.4,x=p*406,y=H+p*137,sz=1+p*7;
          if(x>287)continue;
          shape([x,y,x+sz,y,x+sz+8*p,y+sz*.35,x+8*p,y+sz*.35],'#ffdfcf');
          strip(x+4,y-39*p,1+p*3,39*p,'#252445');
          strip(x+4,y-39*p,1+p*3,12*p,'#50fcf0');
          strip(0,y,x,Math.max(.26,p*1.2),'#76a7da49');
        }
        c.restore();
      }
      c.save();c.translate(260+drift,194+Math.sin(t*3.9)*3);c.rotate(Math.cos(t*1.45)*.087);
      c.shadowColor='#0ce7fe';c.shadowBlur=13;
      const thrust=gradient(9,75,[[0,'#efffff'],[.3,'#13ccfb'],[1,'#076aff00']]);
      for(let side of [-1,1]){
        c.save();c.scale(side,1);
        shape([11,10,27,10,22+Math.sin(t*20),65+Math.cos(t*24)*9],thrust);
        c.shadowBlur=0;
        shape([1,-21,57,12,26,8,25,14,0,12],'#38294c');
        shape([0,-30,57,9,35,5,17,9,0,3],'#ec792f');
        shape([0,-28,56,8,16,-3,0,2],'#ffce68');
        shape([12,-12,25,-18,29,4,13,14,4,10],'#ffebae');
        shape([9,1,23,-7,21,6,9,11],'#ac5c37');
        shape([10,10,27,7,29,13,11,15],'#1f1844');
        strip(13,11,13,2,'#b2ffff');
        c.restore();
      }
      c.shadowBlur=0;shape([-13,6,0,-24,13,6,0,11],'#182340');
      shape([-7,-1,0,-22,7,-1,0,2],'#62d8ea');
      strip(-4,7,8,3,'#eb4771');c.restore();
      c.fillStyle='#fbfbff';c.font='italic 900 17px Tomorrow, sans-serif';c.textAlign='left';c.direction='ltr';
      c.fillText(String(313+Math.round(Math.sin(t*2.6)*18)),20,235);
      c.fillStyle='#9acef2';c.font='600 10px sans-serif';c.fillText('KM/H',21,248);
    };
  }
  const chat=[
    ['فيصل','باقي لفة وحدة!'],['غيم','كلنا معك يا تنكس'],['نجمة','انتبه عند المنعطف'],['راكان','السرعة 🔥'],['سهيل','هذي لك يا بطل']
  ];
  const mini=k=>k==='smoke'?
    `<div class="ef-chat"><div class="ef-caption">${icon('messages')} شات تجريبي</div>
       <div class="ef-log">${chat.map(([name,body])=>`<div><b>${name}</b> ${body}</div>`).join('')}</div>
       <div class="ef-cleared">${icon('circle-check')}<strong>ما فيه رسائل حاليًا</strong></div>
     </div>`:
    k==='cancel'?
    `<div class="ef-vote"><div class="ef-caption">${icon('brand-twitch')} <span data-fx-vote-title>رهان مفتوح</span></div>
      <div class="ef-votes"><strong>بيفوز تنكس بالجولة؟</strong>
        <div class="ef-picks"><b>إيه <bdi>64%</bdi></b><b>لا <bdi>36%</bdi></b></div>
        <div class="ef-split"><i></i><i></i></div>
        <span class="ef-fans">٢٥ مشارك</span></div>
      <div class="ef-cleared">${icon('clock-off')}<strong data-fx-vote-status>رجعت النقاط لـ٢٥ مشارك</strong></div>
    </div>`:
    `<canvas width="1040" height="520"></canvas>
     <div class="ef-stream"><span><i></i>مباشر</span><b dir="ltr">TNX<em>6</em></b></div>
     <div class="ef-off"><b dir="ltr">TNX<em>6</em></b><span>انتهى البث</span></div>
     <div class="ef-cold"><strong><i></i><span data-fx-count>٣</span> ث</strong></div>`;
  function extras(scene,src){
    const art=`<img class="ef-fly" src="${src}" width="96" height="96" alt="">`;
    if(scene==='frost')return `<div class="ef-ice">${Array.from({length:18},(_,idx)=>{
      const side=idx%2?'top':'bottom',x=~~(idx/2)*12,y=8+Math.round(18*Math.abs(Math.cos(idx*63)));
      return `<i style="left:${x-4}%;${side}:-1%;height:${y}%;transform:scaleY(${idx%2?1:-1})"></i>`;
    }).join('')}</div>`;
    if(scene==='smoke'){
      // Follow a curved drift from the canister instead of growing a uniform grid.
      const clouds=Array.from({length:27},(_,i)=>{
        const a=i*2.39996,r=Math.sqrt(i/26),x=Math.round(Math.sin(a)*r*165),y=Math.round(Math.cos(a)*r*91);
        const dt=~~(r*160+Math.sin(i)*45),shade=~~(42+15*Math.sin(i*79)),turn=~~(Math.cos(i*7)*143);
        return `<i style="--dx:${x}%;--dy:${y}%;--dt:${dt}ms;--shade:${shade}%;--turn:${turn}deg"></i>`;
      });
      return `${art}<div class="ef-fog">${clouds.join('')}</div>`;
    }
    if(scene==='blast')return `${art}<div class="ef-flare"></div><div class="ef-flash"></div>
      <div class="ef-sparks">${Array.from({length:22},(_,i)=>`<i style="--turn:${i*16.3636}deg;--leap:${60+Math.round(Math.abs(Math.sin(i))*160)}px"></i>`).join('')}</div>`;
    return `${art}<div class="ef-flare"></div>`;
  }
  function previewScene(key,file){
    const {scene,ms,during}=cases[key];
    return {kind:scene,duration:ms,during,html:mini(scene)+extras(scene,file)+'<div class="ef-progress"></div>',
      mount(stage){
        const canvas=stage.querySelector('canvas');
        if(!canvas)return;
        const draw=track(canvas),counter=stage.querySelector('[data-fx-count]');
        draw(555);
        return elapsed=>{
          if(scene==='blast')return;
          if(elapsed<ms)counter.textContent=String(Math.ceil((ms-elapsed)/1000));
          else draw(555+elapsed-ms);
        };
      }
    };
  }
  return {has,previewScene};
})();

const tnxStreamTitle=(()=>{
const duration=1580;
function animateLetters(line,mix,animations){
  const source=line.querySelector('h3');
  // Measure both strings as whole, shaped lines. Ranges respect Arabic joins,
  // ligatures, bidirectional runs and wrapping on the current screen.
  const target=document.createElement('h3'),layer=document.createElement('div');
  target.dir='auto';target.textContent=mix.title;target.style.opacity='0';
  layer.className='tt-letters';
  for(const el of [target,layer]){el.setAttribute('aria-hidden','true');line.append(el)}
  const box=line.getBoundingClientRect(),range=document.createRange();
  function point(node,start,size){
    range.setStart(node.firstChild,start);range.setEnd(node.firstChild,start+size);
    const r=range.getBoundingClientRect();
    return {x:r.left+r.width/2-box.left,y:r.top+r.height/2-box.top};
  }
  let offset=0;
  const paths=[];
  for(const row of mix.rows){
    for(const {glyph,start} of row){
      paths.push({glyph,from:point(source,start,glyph.length),to:point(target,offset,glyph.length)});
      offset+=glyph.length;
    }
    offset++;
  }
  const style=getComputedStyle(line),multi=box.height>parseFloat(style.lineHeight)*1.5;
  // A connected Arabic glyph can be much narrower than the detached letter.
  // Give the flying letters equal space while preserving their visual order.
  const gap=Math.min(parseFloat(style.fontSize)*1.18,(box.width-32)/Math.max(1,paths.length-1));
  for(const key of ['from','to']){
    const points=paths.map(path=>path[key]).sort((a,b)=>a.x-b.x);
    points.forEach((p,i)=>{p.open=multi?p.x:box.width/2+(i-(points.length-1)/2)*gap});
  }
  const animate=(el,frames,ms=duration,delay=0)=>{
    const a=el.animate(frames,{duration:ms,delay,fill:'both'});
    animations.push(a);return a;
  };
  const transform=(x,y,turn,size)=>
    `translate3d(${x}px,${y}px,0) translate(-50%,-50%) rotate(${turn}deg) scale(${size})`;
  // Lift from the real starting position, cross on different arcs, then
  // reconnect each letter at its own destination under the final shaped text.
  paths.forEach(({glyph,from:a,to:b},i)=>{
    const letter=document.createElement('span');
    letter.textContent=glyph;layer.append(letter);
    const direction=b.x===a.x?(i%2?1:-1):Math.sign(b.x-a.x);
    const lift=direction*((multi?7:12)+(i%3)*1.5),angle=direction*(9+i%5*3);
    const x1=a.open,x2=b.open,ease='cubic-bezier(.35,0,.2,1)';
    animate(letter,[
      {offset:0,opacity:0,transform:transform(a.x,a.y,0,.84)},
      {offset:.11,opacity:1,transform:transform(a.x,a.y+lift*.24,0,.87),easing:ease},
      {offset:.36,transform:transform(x1,a.y+lift*.67,angle,.97)},
      {offset:.55,transform:transform((x1+x2)/2,(a.y+b.y)/2+lift,-angle*.45,1.06)},
      {offset:.75,transform:transform(x2,b.y+lift*.44,-angle*.32,.96),easing:ease},
      {offset:.9,opacity:1,transform:transform(b.x,b.y,0,.87)},
      {offset:1,opacity:0,transform:transform(b.x,b.y,0,.83)}
    ],1350,48+Math.round(135*i/paths.length));
  });
  animate(source,[{opacity:1},{opacity:0}],180,55);
  return animate(target,[{opacity:0},{opacity:1}],170,duration-235);
}
 return {animateLetters};
})();

// Read-only examples. Only these fixtures and the visual renderers are used.
// No inventory, random draw, pending action, title lease or transport is involved.
const tnxItemPreview=(()=>{
  'use strict';
  const find=k=>catalog.find(item=>item.itemKey===k);
  const art=k=>k==='points'?'/tnx/assets/items/reward-points.webp':'/tnx/assets/items/item-'+find(k).art+'.webp';
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const examples={
    'chest.rare':['role.class_sergeant',1],
    'chest.common':['stream.chat_clear',1],
    'chest.reputation':['resource.reputation',5],
    'chest.points':['points',2500]
  };
  const canvasScene=(height,duration,images,paint)=>({
    height,duration,images,html:`<canvas width="1000" height="${2*height}"></canvas>`,
    mount(stage,assets){const canvas=stage.querySelector('canvas');return ms=>paint(canvas,assets,ms)}
  });
  function chest(item){
    const [reward,quantity]=examples[item.itemKey];
    const label=quantity===1?find(reward).name:quantity.toLocaleString('en-US')+(reward==='points'?' نقطة':' حبات سمعة');
    return {...canvasScene(340,tnxChestMotion.revealAt,[item.itemKey,reward],
      (canvas,[box,prize],ms)=>tnxChestMotion.paint(canvas,box,prize,ms,item.tone)),
      kind:'chest',during:'جارٍ فتح صندوق تجريبي…',done:label,
      detail:'هذه مكافأة تجريبية. مكافأتك تتحدد وقت فتح الصندوق.'};
  }
  function coin(index){
    const won=index%2===0;
    return {...canvasScene(348,tnxCoinMotion.revealAt,['stream.courage_coin'],
      (canvas,[img],ms)=>tnxCoinMotion.paint(canvas,img,ms,won)),
      kind:'coin',during:'العملة تدور…',done:won?'ربح 1,000 نقطة':'تايم أوت 20 ثانية',
      next:won?'شاهد الخسارة':'شاهد الربح',detail:'مثال فقط. ما يتغيّر رصيدك ولا يتفعّل التايم أوت.'};
  }
  const dieChoices=[[16,'ربح 350 نقطة'],[20,'ربح 2,500 نقطة'],[1,'تايم أوت 30 ثانية'],[7,'بدون تغيير']];
  function die(index){
    const [face,prize]=dieChoices[index%dieChoices.length];
    return {...canvasScene(348,tnxDiceMotion.revealAt,[],(canvas,_,ms)=>tnxDiceMotion.paint(canvas,null,ms,face)),
      kind:'dice',during:'النرد يتدحرج…',done:'الرمية '+face+' · '+prize,
      next:'شاهد نتيجة ثانية',detail:'مثال فقط. رميتك تتحدد وقت الاستخدام.'};
  }
  function reputation(){
    const receipt={before:{level:2},after:{level:3}};
    return {...canvasScene(312,2460,['resource.reputation'],
      (canvas,[img],ms)=>tnxXpMotion.paint(canvas,img,ms,receipt)),
      kind:'xp',during:'تجميع الخبرة…',done:'من المستوى 2 إلى 3',
      detail:'مثال لترقية المستوى بعد إضافة 250 XP. خبرتك ما تغيّرت.'};
  }
  function hand(index){
    const won=index%2===0;
    const receipt={target:'receiver',kind:won?'transfer':'zero_balance',amount:won?350:0};
    const scene=tnxHandMotion.prepare('sender',receipt);
    return {...canvasScene(280,won?3920:3000,['stream.points_steal'],
      (canvas,[img],ms)=>tnxHandMotion.paint(canvas,img,scene,ms,receipt)),
      kind:'hand',during:'نختار شخص من شات التجربة…',
      status:ms=>ms<2050?'نختار شخص من شات التجربة…':won?'فيصل · '+50*Math.floor(7*Math.min(1,(ms-2050)/1690))+' نقطة':'رصيد فيصل صفر',
      done:won?'انتقلت 350 نقطة من فيصل':'رصيد فيصل صفر',
      next:won?'جرّب رصيد صفر':'شاهد انتقال النقاط',detail:'هذي محاكاة، ما تغيّر رصيد أي شخص.'};
  }
  function potato(){
    const joined=['sender','receiver','ghaim'];
    const passes=[
      [0,'','sender','البطاطا عند سهيل'],
      [1050,'sender','receiver','سهيل كتب Pass ومرّرها لفيصل'],
      [2240,'receiver','ghaim','فيصل مرّرها لغيم'],
      [3570,'','ghaim','انفجرت عند غيم!']
    ];
    const step=ms=>passes[ms>=3570?3:ms>=2240?2:ms>=1050?1:0];
    return {...canvasScene(292,4620,['stream.hot_potato'],(canvas,[img],ms)=>{
      const [time,from,holder]=step(ms);
      tnxPotatoMotion.paint(canvas,img,{me:'sender',joined,from,holder,
        phase:ms>=3570?'exploded':'active',remainingMs:Math.max(0,3570-ms)},ms-time);
    }),kind:'potato',during:passes[0][3],status:ms=>step(ms)[3],done:'انفجرت عند غيم!',
      detail:'اكتب Pass في شات البث وقت دورك. هذي لقطة تجريبية فقط.'};
  }
  function moderator(){
    return {kind:'moderator',duration:2120,during:'تظهر علامة المشرف بجانب اسمك…',done:'عريف الفصل لمدة ١٥ دقيقة',
      detail:'مثال على شكل المحادثة. صلاحياتك في تويتش ما تغيّرت.',
      html:`<div class="ef-chat"><div class="ef-caption">${icon('messages')} شات تجريبي</div>
        <div class="ef-role"><div><b>فيصل</b> حيّاكم في البث</div>
          <div><b>${icon('check')}سهيل</b> ياهلا فيكم</div><div><b>غيم</b> نوّرت يا عريف الفصل</div>
        </div></div>`};
  }
  function titleExample(mix){
    // Deliberately use a fixed, unrelated example. Never read even a draft of the user's title.
    const original='جولة تنكس',next=mix?'لوجة كستن':'تحدّي المتابعين';
    const rows=[[2,1,0,3],[7,8,5,6]].map(row=>row.map(start=>({glyph:original[start],start})));
    return {kind:mix?'mix':'custom',duration:mix?2250:2220,
      hint:mix?'نستخدم عنوان تجريبي عشان تظل نتيجة الخلط مفاجأة.':'المعاينة تستخدم عنوان تجريبي وما تغيّر مسودّتك.',
      during:mix?'تتبدّل أماكن الحروف…':'يتغيّر عنوان البث…',
      done:mix?'انخلطت حروف المثال':'تغيّر عنوان المثال',
      detail:mix?'هذا عنوان تجريبي. خلط عنوان بثك ما يظهر إلا بعد الاستخدام.':'مثال فقط. مسودتك وعنوان البث ما تغيّروا.',
      html:`<div class="ef-title-card"><div class="tt-channel"><b dir="ltr">${icon('brand-twitch')} TNX6</b><span>عنوان تجريبي</span></div>
        <div class="tt-line"><h3 dir="auto">${original}</h3></div></div>`,
      mount(stage){
        const line=stage.querySelector('.tt-line'),h=line.querySelector('h3');
        let started=false;
        return ms=>{
          if(ms<510)return;
          if(mix){
            if(!started&&ms<2100&&line.animate){
              started=true;tnxStreamTitle.animateLetters(line,{title:next,rows},[]);
            }
          }else h.textContent=next.slice(0,Math.max(1,Math.round(next.length*Math.min(1,(ms-510)/1390))));
        };
      },
      finish(stage){stage.querySelector('.tt-line').innerHTML=`<h3 dir="auto">${next}</h3>`;}
    };
  }
  function sceneFor(item,index){
    const key=item.itemKey;
    if(Object.hasOwn(examples,key))return chest(item);
    if(tnxStreamEffects.has(key)){
      const scene=tnxStreamEffects.previewScene(key,art(key));
      const messages={
        smoke:'ما انخصم شيء من حقيبتك، وشات تويتش ما تغيّر.',
        cancel:'انلغى الرهان التجريبي ورجعت نقاط المشاركين في المثال.',
        frost:'تجمّدت الصورة ٣ ثوانٍ ورجعت تتحرّك. بثك ما تأثّر.',
        blast:'انتهى المشهد التجريبي فقط. بث تويتش ما تأثّر.'
      };
      return {...scene,done:'انتهت المعاينة',detail:messages[scene.kind],
        finish(stage){
          if(scene.kind==='cancel')stage.querySelector('[data-fx-vote-title]').textContent='الرهان ملغى';
        }};
    }
    switch(key){
      case 'stream.courage_coin':return coin(index);
      case 'stream.dice_roll':return die(index);
      case 'resource.reputation':return reputation();
      case 'stream.points_steal':return hand(index);
      case 'stream.hot_potato':return potato();
      case 'role.class_sergeant':return moderator();
      case 'stream.title_custom':return titleExample(false);
      case 'stream.title_disrupt':return titleExample(true);
    }
  }
  async function loadArt(key){
    const img=new Image();
    img.src=art(key);
    await img.decode();
    return img;
  }

  // A second native dialog leaves the item, form, selection and scroll state intact.
  function open(item,trigger,index=0){
    if(document.getElementById('item-preview'))return;
    const dialog=document.createElement('dialog');
    dialog.id='item-preview';
    dialog.className='ef-dialog';
    dialog.setAttribute('aria-labelledby','ef-preview-title');
    dialog.innerHTML=`<div class="dialog-body">
      <button type="button" class="icon-button close" aria-label="إغلاق المعاينة">${icon('x')}</button>
      <article class="ef" data-fx-key="${item.itemKey}" data-fx-intent="preview">
        <header class="ef-head"><img class="ef-art" src="${art(item.itemKey)}" alt="">
          <div><h2 tabindex="-1" id="ef-preview-title">${escapeText(item.name)}</h2>
            <span>معاينة مجانية · بدون خصم</span></div></header>
        <div class="ef-stage" aria-hidden="true"></div>
        <div class="ef-main">
          <div class="ef-info" role="status" aria-atomic="true"><h3></h3><p></p></div>
          <div class="ef-actions">
            <button type="button" class="btn secondary" data-fx-skip>تخطّي الحركة ${icon('chevron-left')}</button>
            <button type="button" class="btn primary" data-fx-replay hidden>${icon('refresh')}إعادة المعاينة</button>
            <button type="button" class="btn secondary" data-fx-back>رجوع</button>
          </div>
          <button type="button" class="ef-alternate" data-fx-alternate hidden></button>
        </div>
      </article></div>`;
    document.body.append(dialog);
    const q=selector=>dialog.querySelector(selector),root=q('.ef'),stage=q('.ef-stage');
    const headline=q('.ef-info h3'),summary=q('.ef-info p'),heading=q('h2');
    const skip=q('[data-fx-skip]'),replay=q('[data-fx-replay]'),alternate=q('[data-fx-alternate]');
    let frame=0,version=0;
    function stop(){
      version++;
      cancelAnimationFrame(frame);
    }
    function close(){
      if(!dialog.isConnected)return;
      stop();
      window.removeEventListener('hashchange',close);
      dialog.close();
      dialog.remove();
      if(trigger.isConnected)trigger.focus({preventScroll:true});
    }
    async function play(){
      stop();
      const run=version,scene=sceneFor(item,index);
      const current=()=>dialog.open&&run===version;
      root.dataset.fx=scene.kind;
      root.dataset.fxPhase='loading';
      stage.style.aspectRatio='500 / '+(scene.height||250);
      stage.replaceChildren();
      headline.textContent=scene.during;
      summary.textContent=scene.hint||'التأثير داخل المعاينة فقط. حقيبتك ورصيدك ما يتغيّرون.';
      skip.hidden=false;
      skip.disabled=true;
      replay.hidden=true;
      alternate.hidden=!scene.next;
      alternate.textContent=scene.next||'';
      alternate.disabled=true;
      heading.focus({preventScroll:true});
      dialog.scrollTop=0;
      function complete(){
        root.dataset.fxPhase='done';
        const moveFocus=document.activeElement===skip;
        skip.hidden=true;
        replay.hidden=false;
        alternate.disabled=false;
        if(moveFocus)replay.focus({preventScroll:true});
      }
      function unavailable(){
        if(!current())return;
        stop();
        stage.replaceChildren(q('.ef-art').cloneNode());
        headline.textContent='تعذّر عرض الحركة';
        summary.textContent='ما تغيّر شيء في حقيبتك. تقدر تعيد المعاينة.';
        complete();
      }
      try{
        const images=await Promise.all((scene.images||[]).map(loadArt));
        if(!current())return;
        stage.innerHTML=scene.html;
        const paint=scene.mount?.(stage,images);
        const start=performance.now();
        let done=false,last=-Infinity,offset=0;
        root.dataset.fxPhase='playing';
        skip.disabled=false;
        // Keep the idle glow moving after a reward appears. Don't run frames for static results.
        const idle=!!scene.images||scene.kind==='frost';
        function tick(now){
          if(!current())return;
          try{
            const elapsed=Math.max(0,now-start)+offset;
            const ms=reduced.matches?scene.duration+850:elapsed;
            if(!done||ms-last>=1000/30-1){
              paint?.(ms);
              last=ms;
              if(!done&&ms>=scene.duration&&(!reduced.matches||elapsed>=300)){
                done=true;
                scene.finish?.(stage);
                headline.textContent=scene.done;
                summary.textContent=scene.detail;
                complete();
              }else if(!done&&scene.status&&!reduced.matches){
                const status=scene.status(ms);
                if(status!==headline.textContent)headline.textContent=status;
              }
            }
            if(!done||(idle&&!reduced.matches))frame=requestAnimationFrame(tick);
          }catch{unavailable()}
        }
        skip.onclick=()=>{
          if(!current()||done)return;
          offset=scene.duration+850-(performance.now()-start);
          cancelAnimationFrame(frame);
          tick(performance.now());
        };
        tick(start);
      }catch{unavailable()}
    }
    q('.close').onclick=q('[data-fx-back]').onclick=close;
    replay.onclick=play;
    alternate.onclick=()=>{index++;play()};
    dialog.addEventListener('click',e=>{if(e.target===dialog)close()});
    dialog.addEventListener('cancel',e=>{e.preventDefault();close()});
    dialog.addEventListener('close',close,{once:true});
    window.addEventListener('hashchange',close);
    dialog.showModal();
    play();
  }
 return {open};
})();
export const showExample=tnxItemPreview.open;

// Receipts and read-only examples have separate inputs. A missing receipt
// detail never falls back to an example, a guessed result or a new draw.
export async function showReceipt(host,key,result,levels){
 if(!host?.isConnected||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const get=k=>catalog.find(i=>i.itemKey===k),item=get(key);
 if(!item)return;
 const load=async k=>{
  const image=new Image();
  image.src=k==='points'?'/tnx/assets/items/reward-points.webp':'/tnx/assets/items/item-'+get(k).art+'.webp';
  await image.decode();return image;
 };
 const canvas=document.createElement('canvas');
 const rng=result.rng;
 let render,height=348,duration;
 if(key==='stream.courage_coin'&&['points','timeout'].includes(rng?.kind)){
  const image=await load(key);
  duration=tnxCoinMotion.revealAt;
  render=ms=>tnxCoinMotion.paint(canvas,image,ms,rng.kind==='points');
 }else if(key==='stream.dice_roll'&&Number.isInteger(rng?.roll)&&rng.roll>=1&&rng.roll<=20){
  duration=tnxDiceMotion.revealAt;
  render=ms=>tnxDiceMotion.paint(canvas,null,ms,rng.roll);
 }else if(key.startsWith('chest.')){
  const prize=key==='chest.points'&&result.pointsAwarded>0?'points':result.reward?.quantity>0&&get(result.reward.itemKey)?result.reward.itemKey:null;
  if(!prize)return;
  const [box,picture]=await Promise.all([load(key),load(prize)]);
  duration=tnxChestMotion.revealAt;height=340;
  render=ms=>tnxChestMotion.paint(canvas,box,picture,ms,item.tone);
 }else if(key==='resource.reputation'&&result.xpAwarded>0&&levels?.after?.level&&levels?.before?.level){
  const picture=await load(key);
  duration=2460;height=312;
  render=ms=>tnxXpMotion.paint(canvas,picture,ms,levels);
 }else return;
 if(!host.isConnected)return;
 const dialog=host.closest('dialog'),label=host.querySelector('[role=status]'),fallback=host.querySelector('.cx-result');
 canvas.width=1000;canvas.height=height*2;canvas.className='cx-receipt';
 const labelText=label.textContent;
 label.textContent='اكتملت العملية، جاري عرض النتيجة…';
 fallback.replaceWith(canvas);
 const start=performance.now();
 let seen=false;
 function reveal(){if(seen)return;seen=true;label.textContent=labelText}
 function tick(now){
  if(!host.isConnected||!dialog?.open)return;
  try{
   const ms=Math.max(0,now-start);
   render(ms);if(ms>=duration)reveal();
   if(ms<duration+1700)requestAnimationFrame(tick);
  }catch{canvas.replaceWith(fallback);reveal()}
 }
 requestAnimationFrame(tick);
}
