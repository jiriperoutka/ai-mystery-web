(() => {
  "use strict";
  const holder=document.querySelector(".projection");
  if(!holder||!CSS.supports("(width:1cqh) and (translate:-50% -50%) and selector(:has(:checked))"))return;
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const scene=holder.closest(".scene"), img=holder.querySelector("img");
  const pause=document.querySelector(".motion-key input"), film=document.querySelector("#cinema");
  const optics=holder.querySelector(".optics"), ctx=optics.getContext("2d");
  const head=holder.querySelector(".receptor");
  const {sin,cos,exp,sqrt,abs,PI}=Math, tau=2*PI;
  const clamp=v=>Math.max(0,Math.min(1,v));
  const ease=v=>(v=clamp(v),v*v*(3-2*v));
  const smooth=(a,b,v)=>ease((v-a)/(b-a));
  const pulse=(t,a,b,w)=>ease((t-a)/w)*ease((b-t)/w);
  // [signal returns, portrait, fade starts, movement]
  const cuts=[
    [0,0,4.42,.13], [5.22,2,7.42,.12], [8.06,3,10.50,.31],
    [11.45,0,14.45,.06], [15.22,4,18.56,.16], [19.15,5,21.10,.42],
    [21.83,6,23.58,.45], [24.14,7,26.38,.7], [27.11,8,29.62,1],
    [31.24,0,37,.11]
  ];
  function state(seconds){
    const t=seconds%35, i=cuts.reduce((j,c,n)=>t>=c[0]?n:j,0);
    const [start,frame,end,agitation]=cuts[i];
    const a=t-start, left=end-t;
    // An expression changes only while the carrier is out.
    const power=(i===0?1:smooth(.02,.42,a))*ease(left/.42);
    const stress=(i===0?0:1-smooth(.1,.76,a))+1-smooth(.12,.66,left);
    let glitch=0;
    for(const [at,len,strength] of [[.64,.19,.38],[2.82,.26,.7],[3.24,.13,.25],[6.3,.23,.48],[9.05,.39,.76],[12.1,.15,.32],[13.84,.24,.53],[16.7,.14,.41],[17.45,.31,.47],[20,.22,.56],[22.92,.4,.8],[25,.31,.68],[25.91,.16,.78],[27.91,.34,.82],[28.61,.39,.71],[32.72,.24,.56],[33.72,.14,.44]]){
      glitch+=pulse(t,at,at+len,len*.32)*strength;
    }
    const noise=clamp(stress*.85+glitch);
    const drive=power*(.947+.014*sin(7.5*seconds)+.015*sin(13*seconds)+.025*sin(2.9*seconds))*(1-.37*glitch);
    const lids=[
      pulse(t,1.10,1.56,.105)+pulse(t,3.81,4.05,.097)+pulse(t,13.07,13.55,.12)+pulse(t,31,32.13,.155),
      pulse(t,1.78,2.10,.09)+pulse(t,3.91,4.16,.095)+pulse(t,12.68,13.04,.13)+pulse(t,31,32.57,.175)
    ];
    const yaw=.064*sin(seconds*1.31)+.044*sin(seconds*.59)+agitation*.1*sin(seconds*9.81);
    const pitch=.032*cos(seconds*1.67)+agitation*.055*sin(seconds*13.1)+(frame===5?-.08:0);
    const roll=.016*sin(seconds*1.36)+.012*cos(seconds*.64)+agitation*.036*sin(seconds*7.21)+(frame===2?-.052:0);
    const dx=.0045*sin(seconds*1.56)+.002*agitation*sin(seconds*31.1);
    const dy=.0062*cos(seconds*1.81)+.003*sin(seconds*3.0)+.003*agitation*cos(seconds*24);
    return {t:seconds,a,frame,dx,dy,yaw,pitch,roll,noise,drive,lids,agitation};
  }
  const vert=`
    precision highp float;
    attribute vec3 point;
    uniform vec4 rotation;
    uniform vec4 motion;
    uniform float frame;
    varying vec2 uv;
    varying float depth;
    void main(){
      uv=point.xy;
      float time=rotation.w;
      vec3 pos=vec3(uv-.5,point.z);
      if(frame>6.5){
        float grip=smoothstep(.156,.308,abs(pos.x))*(1.-smoothstep(.12,.42,pos.y));
        pos.z+=grip*.112;
        pos.y+=grip*.011*cos(time*12.);
      }
      float yaw=rotation.x, pitch=rotation.y, roll=rotation.z;
      pos.xz=mat2(cos(yaw),-sin(yaw),sin(yaw),cos(yaw))*pos.xz;
      pos.yz=mat2(cos(pitch),-sin(pitch),sin(pitch),cos(pitch))*pos.yz;
      pos.xy=mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*pos.xy;
      depth=pos.z;
      vec2 loc=pos.xy*(.69/(1.-pos.z*.11))+vec2(.5,.42)+motion.xy;
      gl_Position=vec4(loc*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
    }`;
  const frag=`
    precision highp float;
    varying vec2 uv;
    varying float depth;
    uniform sampler2D atlas;
    uniform float frame;
    uniform vec4 rotation;
    uniform vec4 motion;
    uniform vec2 lids;
    uniform vec2 timing;
    float hash(vec2 p){
      vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
      p3+=dot(p3,p3.yzx+33.33);
      return fract((p3.x+p3.y)*p3.z);
    }
    float value(vec2 p,float f){
      vec2 tile=vec2(mod(f,3.),floor(f/3.));
      p=clamp(p,.003,.997);
      return texture2D(atlas,(p+tile)/3.).g;
    }
    void main(){
      float t=rotation.w, power=motion.z, loss=motion.w;
      float clock=floor(t*18.);
      float y=uv.y;
      float row=hash(vec2(floor(y*111.),clock));
      float wide=hash(vec2(floor(y*27.),floor(t*10.)));
      float stripe=step(.94,wide)*loss;
      float slip=(row-.5)*(.0011+step(.84,row)*loss*.05);
      slip+=stripe*(hash(vec2(wide,clock))-.5)*.17;
      float channel=.0015+loss*.011+stripe*.013;
      vec2 p=uv+vec2(slip,0.);
      float lum=value(p,frame);
      float l=value(p-vec2(channel,0.),frame),r=value(p+vec2(channel,0.),frame);
      if(frame<.5 && (lids.x+lids.y)>.001){
        float lid=p.x<.5?lids.x:lids.y;
        vec2 e=vec2(abs(p.x-.505)-.106,p.y-.47);
        float eye=1.-smoothstep(.69,1.04,length(e/vec2(.099,.066)));
        float edge=(lid-.5)*.124;
        float k=eye*(1.-smoothstep(edge-.02,edge+.02,e.y))*smoothstep(0.,.48,lid);
        float blink=value(p,1.);
        lum=mix(lum,blink,k);l=mix(l,blink,k);r=mix(r,blink,k);
      }
      float band=fract(y*.67-t*.207);
      float sweep=exp(-pow(abs(band-.37)*29.,2.));
      float trace=.5+.5*sin(6.283185*(y*timing.x+t*1.8-depth*1.62));
      float grain=hash(floor(gl_FragCoord.xy)+vec2(clock*5.7,clock));
      float scan=.73+.27*trace+.062*(grain-.5)+.10*(row-.5);
      float holes=step(row,.018+loss*.17)*(.22+.62*loss);
      float matte=smoothstep(.012,.065,min(min(p.x,1.-p.x),min(p.y,1.-p.y)));
      matte*=1.-smoothstep(.799,.958,p.y+(.04*row*loss))*(frame>7.5?.4:1.);
      float light=lum*(1.3+.20*sweep+.08*sin(t*2.-depth*26.));
      vec3 tint=mix(vec3(.16,.74,.97),vec3(.66,1.04,1.08),smoothstep(.08,.77,lum));
      vec3 colour=light*tint+vec3(.62,.94,1.)*pow(lum,3.5)*.39;
      colour+=vec3((l-lum)*(.85+loss),0.,(r-lum)*1.3);
      colour+=vec3(.03,.22,.27)*abs(r-l)*1.1;
      if(abs(frame-4.)<.1){
        float v=clamp(timing.y*.26,0.,.98);
        float a=.515+.18*v;
        float d=length((p-vec2(.416-.02*v,a))*vec2(1.,.62));
        colour+=vec3(.44,.65,.76)*exp(-d*d*31000.);
      }
      float gain=power*matte*(1.-holes);
      vec3 rgb=colour*gain*scan;
      float alpha=clamp(max(max(rgb.r,rgb.g),rgb.b)+.38*gain*smoothstep(.012,.17,lum),0.,1.);
      gl_FragColor=vec4(rgb,alpha);
    }`;
  function projector(canvas){
    const gl=canvas.getContext("webgl",{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,powerPreference:"low-power"});
    if(!gl)return null;
    const program=gl.createProgram();
    for(const [type,src] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]){
      const shader=gl.createShader(type);
      gl.shaderSource(shader,src);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const pts=[],tri=[],n=104;
    // Curved facial surface with the eye sockets, nose bridge, lips, chin and cheekbones.
    for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
      const x=i/n-.505,y=j/n,u=abs(x);
      const bump=(cx,cy,sx,sy)=>exp(-((u-cx)**2/(sx*sx)+(y-cy)**2/(sy*sy)));
      const h=1-(x/.322)**2-((y-.456)/.419)**2;
      const z=.214*sqrt(Math.max(.008,h))-.137+.075*bump(0,.586,.051,.065)+.044*bump(0,.51,.037,.116)
        -.036*bump(.106,.466,.074,.042)+.02*bump(.112,.409,.097,.043)
        +.026*bump(.134,.545,.08,.069)+.026*bump(0,.695,.106,.061)+.047*bump(0,.777,.094,.049);
      pts.push(i/n,y,z);
      if(i<n&&j<n){const a=j*(n+1)+i,b=a+n+1;tri.push(a,b,a+1,a+1,b,b+1)}
    }
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(pts),gl.STATIC_DRAW);
    const loc=gl.getAttribLocation(program,"point");
    gl.vertexAttribPointer(loc,3,gl.FLOAT,false,0,0);gl.enableVertexAttribArray(loc);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(tri),gl.STATIC_DRAW);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
    for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);
    for(const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.LINEAR);
    const u=Object.fromEntries(["frame","motion","rotation","lids","timing"].map(k=>[k,gl.getUniformLocation(program,k)]));
    return s=>{
      const w=canvas.width;
      gl.viewport(0,0,w,w);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
      if(s.drive<.005)return;
      gl.uniform4f(u.rotation,s.yaw,s.pitch,s.roll,s.t);
      gl.uniform4f(u.motion,s.dx,s.dy,s.drive,s.noise);
      gl.uniform2fv(u.lids,s.frame===0?s.lids:[0,0]);
      gl.uniform2f(u.timing,Math.min(112,.69*w/3.8),s.a);
      gl.uniform1f(u.frame,s.frame);
      gl.drawElements(gl.TRIANGLES,tri.length,gl.UNSIGNED_SHORT,0);
    };
  }

  // A dark backing for the projected light, then light scattered by dust around a short-throw emitter.
  let seed=912;
  function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const dust=Array.from({length:390},()=>[rand()*tau,rand(),rand(),rand(),rand()]);
  function halo(x,y,w,h,rgb,strength,spread=.33){
    ctx.save();ctx.translate(x,y);ctx.scale(w,h);
    const g=ctx.createRadialGradient(0,0,0,0,0,1);
    for(const [pos,a] of [[0,1],[spread,.72],[.76,.13],[1,0]])
      g.addColorStop(pos,"rgba("+rgb+","+strength*a+")");
    ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
  }
  function light(s){
    const {t,drive,noise}=s;
    const units=optics.width/600;
    ctx.setTransform(units,0,0,units,0,0);
    ctx.clearRect(0,0,600,600);
    const v=drive, shift=600*s.dx;
    halo(300+shift,248,268,286,"0,9,20",.97*v,.50);
    halo(300+shift,241,183,228,"0,14,23",.98*v,.52);
    ctx.globalCompositeOperation="lighter";
    halo(300,258,221,268,"18,158,217",.33*v,.45);
    halo(300+shift,243,168,226,"20,165,222",.16*v);
    const cone=ctx.createLinearGradient(0,180,0,504);
    cone.addColorStop(0,"rgba(55,191,247,0)");
    cone.addColorStop(.63,"rgba(3,85,104,"+(.1*v)+")");
    cone.addColorStop(1,"rgba(33,163,229,"+(.34*v)+")");
    ctx.fillStyle=cone;
    ctx.beginPath();ctx.moveTo(263,504);ctx.lineTo(135,180);ctx.lineTo(465,180);ctx.lineTo(337,504);ctx.fill();
    for(let i=0;i<33;i++){
      const x=sin(i*7.24+.11*cos(.69*t+i));
      ctx.globalAlpha=v*(.06+.17*(.5+.5*sin(t*1.92+i*4.32)));
      ctx.beginPath();ctx.moveTo(300+x*29,504);ctx.lineTo(300+x*155,180);
      ctx.lineTo(300+x*155+1+6*(i%4),180);ctx.closePath();ctx.fill();
    }
    ctx.fillStyle="#94e5ff";
    for(const [angle,h,d,seed,r] of dust){
      const z=(seed+t*(.038+r*.065))%1;
      const theta=angle+t*(.09+d*.18);
      const radius=(40+Math.min(1,z*2.8)*(151+h*23))*(.29+d*.72);
      const x=300+radius*sin(theta);
      const y=504-z*452+cos(theta)*radius*.098;
      const a=(.24+.76*(.5+.5*cos(theta)))*sin(z*PI)**.62;
      const size=.7+r*1.45;
      ctx.globalAlpha=clamp(v*(.28+noise*.38)*a*(1+sin(angle*7+t*5)*.62));
      ctx.fillRect(x,y,size,size);
    }
    // Broken horizontal sweeps along the light field.
    for(let j=0;j<20;j++){
      const z=(sin((Math.floor(t*13)+1)*34+j*735.96)*1886.6);
      const u=z-Math.floor(z),y=98+u*338;
      ctx.globalAlpha=clamp(v*(.03+noise*.5)*(1-u));
      ctx.fillRect(300+sin(31*u)*163,y,20+u*65,1+noise);
    }
    ctx.globalAlpha=1;
    halo(300,503,157,46,"35,195,255",.13+.47*v);
    halo(300,503,222,3.7,"23,154,228",.10+.7*v);
    halo(300,504,74,10,"43,211,252",.18+.73*v);
    halo(300,503,48,3.8,"215,255,255",.12+.86*v);
    halo(300,516,59,26,"37,163,200",.06+.22*v);
    ctx.strokeStyle="#85eaff";
    for(let j=0;j<4;j++){
      ctx.lineWidth=j===0?1.85:1;
      ctx.globalAlpha=.09+v*(.55-j*.11);
      ctx.beginPath();ctx.ellipse(300,504,48+11*j,5.7+1.8*j,0,0,tau);ctx.stroke();
    }
    for(let i=0;i<20;i++){
      ctx.globalAlpha=(.11+.51*v)*(.72+.27*sin(t*2+i));
      ctx.beginPath();const angle=t*.25+i*.31416;
      ctx.ellipse(300,504,90,13,0,angle,angle+.19);ctx.stroke();
    }
    ctx.globalAlpha=1;ctx.globalCompositeOperation="source-over";
  }
  // On devices without WebGL the same exposures stay aligned on an optical screen.
  function fallback(){
    const flat=document.createElement("canvas");
    head.replaceWith(flat);flat.className="receptor";flat.style.mixBlendMode="screen";
    const c=flat.getContext("2d");
    return s=>{
      const w=optics.width;
      if(flat.width!==w)flat.width=flat.height=w;
      const a=img.naturalWidth/3;
      c.setTransform(w,0,0,w,0,0);c.clearRect(0,0,1,1);
      c.save();c.translate(.5+s.dx,.42+s.dy);c.rotate(s.roll);
      c.scale(.69,.69);c.translate(-.5,-.5);
      c.drawImage(img,s.frame%3*a,Math.floor(s.frame/3)*a,a,a,0,0,1,1);
      if(s.frame===0)for(const [i,b] of s.lids.entries()){
        if(!b)continue;
        c.save();c.globalAlpha=b;c.beginPath();c.ellipse(.399+i*.212,.47,.089,.06,0,0,tau);c.clip();
        c.drawImage(img,a,0,a,a,0,0,1,1);c.restore();
      }
      c.globalCompositeOperation="multiply";c.fillStyle="#74e5ff";c.fillRect(0,0,1,1);
      c.globalCompositeOperation="source-over";c.fillStyle="#0005";
      for(let y=0;y<1;y+=.012)c.fillRect(0,y,1,.003);
      c.restore();flat.style.opacity=s.drive;
    };
  }
  let draw,frameId=0,elapsed=0,prior=0,seen=false,ready=false;
  let active=false;
  function render(t){
    const s=state(t);
    light(s);draw(s);
  }
  function resize(){
    if(!ready||reduced.matches)return;
    const w=Math.max(256,Math.min(780,Math.round(holder.clientWidth*Math.min(2,Math.max(1.25,devicePixelRatio)))));
    if(optics.width===w)return;
    optics.width=optics.height=head.width=head.height=w;
    render(elapsed);
  }
  function tick(now){
    if(!active)return;
    if(!prior||now-prior>=1000/30-1){
      elapsed+=prior?Math.min(.11,(now-prior)/1000):0;prior=now;
      render(elapsed);
    }
    frameId=requestAnimationFrame(tick);
  }
  function playback(){
    const run=ready&&seen&&!document.hidden&&!pause.checked&&!reduced.matches&&!film?.open;
    if(run===active)return;
    active=run;
    if(!run){cancelAnimationFrame(frameId);prior=0}
    else{resize();frameId=requestAnimationFrame(tick)}
  }
  new IntersectionObserver(([e])=>{seen=e.isIntersecting;playback()}).observe(scene);
  new ResizeObserver(resize).observe(holder);
  document.addEventListener("visibilitychange",playback);
  pause.addEventListener("change",playback);reduced.addEventListener("change",playback);
  if(film)new MutationObserver(playback).observe(film,{attributes:true,attributeFilter:["open"]});
  head.addEventListener("webglcontextlost",e=>{e.preventDefault();ready=false;playback();holder.hidden=true});
  head.addEventListener("webglcontextrestored",start);
  async function start(){
    await img.decode();
    try{draw=projector(head)}catch(e){console.warn("Kamila",e)}
    if(!draw)draw=fallback();
    holder.hidden=false;ready=true;resize();playback();
  }
  start().catch(()=>{holder.hidden=true});
})();
