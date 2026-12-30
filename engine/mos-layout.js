'use strict';
function mosLayout({scale=2.2,halfWidth=1.90,display={},width=3,length=1.2}={}){
  // One finger with full source and drain coverage and a top gate contact.
  // Use micrometers from the lower left corner of the channel.
  const W=width,L=length,round=v=>Math.round(v*1000)/1000;
  // Top-contact, one-finger plan. Both polarities use the same 5 nm grid.
  const rows={2:[.21,.74,1.265,1.79],3:[.21,.73,1.245,1.76,2.275,2.79],
    4:[.21,.725,1.24,1.75,2.26,2.77,3.28,3.79]};
  if(!Object.hasOwn(rows,W)||![.18,.24,.36,.60,1.20].includes(L))throw RangeError('Unsupported MOS dimensions');
  const left=round(Math.min(0,(L-.42)/2)),right=round(L-left);
  const layout={
    gate:[0,0,L,W],diff:[-.48,0,round(L+.48),W],poly:[0,-.22,L,round(W+.52)],
    landing:[left,round(W+.10),right,round(W+.52)],
    metal:{S:[-.385,.04,-.155,W-.04],G:[left,round(W+.195),right,round(W+.425)],
      D:[round(L+.155),.04,round(L+.385),W-.04]},
    sdX:[-.27,round(L+.27)],sdY:rows[W],gateX:L===1.2?[.21,.99]:[Math.min(.21,L/2)],gateY:round(W+.31),cut:.22
  };
  // The vertical origin is the active surface.
  // The thin gate oxide is magnified. The junction curve and spacer are illustrative.
  const stack={poly:.2,field:.35,m1Bottom:.75,m1:.53,gateOxDrawn:.032,junction:.205,
    spacer:.089,extension:.042,body:.83,...display};

  const X=x=>(x-L/2)*scale, Z=y=>(W/2-y)*scale;
  const dieX=halfWidth*scale, dieZ=(W/2+.88)*scale;
  const base=-stack.body*scale,metalTop=(stack.m1Bottom+stack.m1)*scale;
  const spec={
    title:'NMOS',subtitle:'W '+W.toFixed(2)+' µm   ·   L '+L.toFixed(2)+' µm',
    technology:'', device:'Single finger',
    width:2*dieX,depth:2*dieZ,base,top:metalTop,cut:50,fullPlan:true,baseLayer:'body',gridStep:scale*.5,
    layers:[
      ['metal','Metal 1','#00cddd','METAL1 · Source, gate and drain conductors'],
      ['via','Contacts','#ffca18','CONT · Diffusion and gate contacts'],
      ['gate','Polysilicon','#395cff','POLY1 · Gate with an extension over isolation'],
      ['spacer','Sidewall spacers','#a8c4e0','Insulating strips along the edges of the gate'],
      ['gateOx','Gate oxide','#ffe67c','Thin dielectric under the gate · Thickness enlarged'],
      ['sd','N⁺ source / drain','#ff4b48','DIFF with NIMP · Doped silicon on either side of the gate'],
      ['sti','STI','#dfebed','Shallow trench isolation around active silicon'],
      ['body','P-type substrate','#9886d6','Silicon body beneath the channel']
    ],
    // Plan colors for active silicon, polysilicon, contacts and Metal 1.
    plan:{
      metal:['METAL1','#00e6e6',3,3,'First metal · Cyan dots'],
      via:['CONT','#00cc66',2,4,'Contact openings · Green crosshatch'],
      gate:['POLY1','#0000ff',2,2,'Polysilicon · Blue crosshatch'],
      sd:['DIFF','#ff0000',1,1,'Active silicon, including the channel · Red diagonal hatch']
    },
    build({materials:m,box,pad,profile,mark,footprint},front){
      const x=dieX, r=dieZ, l=-r, a=Z(0);
      const g=X(L), back=Z(layout.poly[3]), end=Z(layout.poly[1]), outer=X(layout.diff[2]);
      const edge=outer+.035*scale, d=stack.field*scale, tox=stack.gateOxDrawn*scale, gateTop=tox+stack.poly*scale;
      const dep=stack.junction*scale, foot=g+.155*scale, tip=g-.016*scale, sw=stack.spacer*scale;
      const metalBase=stack.m1Bottom*scale, trim=.012*scale;
      const junction=(s,k,reverse=false)=>{
        const near=g+.078*scale,far=g+.13*scale,shallow=stack.extension*scale;
        if(reverse){
          s.lineTo(k*tip,-shallow);
          s.bezierCurveTo(k*far,-shallow,k*near,-dep,k*foot,-dep);
        }else{
          s.bezierCurveTo(k*near,-dep,k*far,-shallow,k*tip,-shallow);
          s.lineTo(k*tip,0);
        }
      };
      box('body',m.body,-x,x,base,-d,l,r);
      profile('body',m.body,s=>{
        s.moveTo(-edge,-d);s.lineTo(-outer,-dep);
        s.lineTo(-foot,-dep);junction(s,-1);s.lineTo(tip,0);junction(s,1,true);
        s.lineTo(outer,-dep);s.lineTo(edge,-d);
      },-a,a);
      for(const side of [-1,1]){
        const sideX=n=>side*n;
        profile('sd',m.sd,s=>{
          s.moveTo(sideX(foot),-dep);junction(s,side);s.lineTo(sideX(outer),0);s.lineTo(sideX(outer),-dep);
        },-a,a);
        profile('sti',m.oxide,[[sideX(outer),0],[sideX(x),0],[sideX(x),-d],[sideX(edge),-d],[sideX(outer),-dep]],-a,a);
        if(front>-a+.005&&front<=a)mark('sd','N⁺','#fffefb',sideX(g+.306*scale),-.106*scale,front+.006,.52,.275,'front');
        profile('spacer',m.spacer,s=>{
          s.moveTo(sideX(g),0);s.lineTo(sideX(g+sw),0);
          s.quadraticCurveTo(sideX(g+sw*.82),gateTop*.14,sideX(g+sw*.72),gateTop*.6);
          s.quadraticCurveTo(sideX(g+sw*.48),gateTop-.012,sideX(g),gateTop-.012);
        },left<0?Z(layout.landing[1]):back,end);
      }
      box('sti',m.oxide,-x,x,-d,0,l,-a);
      box('sti',m.oxide,-x,x,-d,0,a,r);
      box('gateOx',m.gateOx,-g,g,0,tox,-a,a);
      box('sti',m.oxide,-g,g,0,tox,back,-a);
      box('sti',m.oxide,-g,g,0,tox,a,end);
      const neck=left<0?Z(layout.landing[1]):back;
      pad('gate',m.gate,-g,g,tox,gateTop,neck,end,.027);
      if(left<0){
        box('sti',m.oxide,X(left),-g,0,tox,back,neck);
        box('sti',m.oxide,g,X(right),0,tox,back,neck);
        pad('gate',m.gate,X(left),X(right),tox,gateTop,back,neck,.018);
        footprint('gate',X(left),X(right),back,neck,gateTop);
      }
      mark('body','P-Si','#f9f8ff',0,-.526*scale,front+.01,1.03,.44,'front');
      footprint('sd',-outer,outer,-a,a,.0001);
      footprint('gate',-g,g,neck,end,gateTop);
      function contact(x,y,start){
        const cx=X(x),cz=Z(y),h=layout.cut*scale/2;
        footprint('via',cx-h,cx+h,cz-h,cz+h,metalBase);
        pad('via',m.plug,cx-h,cx+h,start,metalBase,cz-h,cz+h,.017);
      }
      for(const sx of layout.sdX)for(const sy of layout.sdY)contact(sx,sy,0);
      for(const gx of layout.gateX)contact(gx,layout.gateY,gateTop);
      for(const [letter,[x0,y0,x1,y1]] of Object.entries(layout.metal)){
        const xa=X(x0),xb=X(x1),za=Z(y1),zb=Z(y0);
        footprint('metal',xa,xb,za,zb,metalTop);
        pad('metal',m.liner,xa,xb,metalBase,metalBase+trim,za,zb,.006);
        pad('metal',m.metal,xa,xb,metalBase+trim,metalTop,za,zb,.025);
        const midZ=(Math.min(zb,front)+za)/2,center=(xa+xb)/2;
        if(front>za+.025)mark('metal',letter,'#ffffff',center,metalTop+.009,midZ,.42,.44);
        mark('metal',letter,'#ffffff',center,metalTop+.012,(zb+za)/2,.42,.44,'plan');
        if(front>za+.025)mark('metal',letter,'#fff',center,(metalTop+metalBase)/2,Math.min(front,zb)+.006,.455,.46,'end');
      }
    }
  };
  return {spec,layout,stack,X,Z,W,L,scale,dieX,dieZ,base,metalTop};
}
