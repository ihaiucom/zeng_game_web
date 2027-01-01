import {type Atlas, type Batch} from './renderer'
import {rand,clamp,nearSegment,tau} from './math'
import {background,Effects,soap,type Touch,type PlaySound,type Game} from './common'

type Orb={x:number;y:number;r:number;vy:number;phase:number;kind:number;age:number}
const tints=[0xffa8db,0x9dffff,0xffed95,0xc5a9ff,0xb2ffca]
export function bubbles(a:Atlas,sound:PlaySound,img:HTMLImageElement): Game {
  const sea=background(a,img)
  const bubbles=[310,178,18,242,110].map(h=>soap(a,h))
  const fx=new Effects(a), orbs:Orb[]=[]
  const rings:{x:number;y:number;r:number;age:number}[]=[]
  let w=1,h=1,unit=0,count=0,time=0,delay=0
  function spawn(x?:number,y?:number) {
    const r=unit*rand(.72,1.28)
    const x0=x??rand(r,w-r)
    orbs.push({x:x0,y:y??h+r,vy:rand(22,46),r,phase:rand(0,tau),kind:Math.floor(rand(0,5)),age:0})
  }
  function resize(width:number,height:number) {
    w=width;h=height
    unit=clamp(Math.min(w,h)*.108,34,78)
    count=clamp(Math.round(w*h/(unit*unit*13)),12,36)
    orbs.length=0; rings.length=0
    const cols=Math.max(2,Math.round(Math.sqrt(count*w/h)))
    for(let i=0;i<count;i++) {
      spawn((i%cols+rand(.34,.66))*w/cols,(Math.floor(i/cols)+rand(.3,.7))*h/Math.ceil(count/cols))
    }
  }
  function touch(p:Touch,prev?:Touch) {
    let popped=false
    for(let i=orbs.length-1;i>=0;i--){
      const v=orbs[i]
      if(!nearSegment(v,prev??p,p,v.r+15))continue
      popped=true
      orbs.splice(i,1)
      if(rings.length<28) rings.push({x:v.x,y:v.y,r:v.r,age:0})
      fx.burst(v.x,v.y,12,tints[v.kind],v.r/32)
      fx.burst(v.x,v.y,6,0xffffff,v.r/32,bubbles[v.kind])
      sound(840-5*v.r,'pop')
    }
    if(!popped && !prev){
      // Empty water is interactive too, even for a very short tap.
      if(orbs.length>=count+5) orbs.shift()
      spawn(p.x,p.y); fx.burst(p.x,p.y,10,0xffefa4);sound(390,'drop')
    } else if(!popped && prev && Math.hypot(p.x-prev.x,p.y-prev.y)>3) {
      fx.burst(p.x,p.y,2,0xbefaff,.55)
    }
  }
  function frame(b:Batch,dt:number) {
    time+=dt;delay-=dt
    b.sprite(sea,w/2,h/2,w,h)
    if(orbs.length<count && delay<=0){spawn();delay=.29}
    for(let i=0;i<45;i++) {
      const x=(i*.618%1)*w+8*Math.sin(i+time*.6),y=h-((i*.137*h+time*9)%h)
      b.sprite(fx.glow,x,y,10,10,0,.38)
      if(i%5===1)b.sprite(fx.star,x,y,14,15,0,.48+.36*Math.sin(time*1.3+i))
    }
    for(const [i,v] of orbs.entries()) {
      v.age+=dt
      v.y-=dt*v.vy
      v.x+=dt*11*Math.cos(v.phase+time*.8)
      for(let j=0;j<i;j++) {
        const o=orbs[j],dx=v.x-o.x,dy=v.y-o.y
        const d=Math.hypot(dx,dy)||1
        const push=Math.max(0,(v.r+o.r)*.94-d)*Math.min(.3,dt*3)/d
        v.x+=dx*push; v.y+=dy*push; o.x-=dx*push;o.y-=dy*push
      }
      v.x=clamp(v.x,v.r*.7,w-v.r*.7)
      if(v.y < -v.r){v.y=h+v.r;v.x=rand(v.r,w-v.r)}
      const k=1+.026*Math.sin(v.phase+time*2)
      const d=v.r*2*Math.min(1,.3+v.age*3)
      b.sprite(bubbles[v.kind],v.x,v.y,d*k,d/k,.13*Math.sin(time+v.phase))
    }
    for(let i=rings.length-1;i>=0;i--) {
      const v=rings[i],t=(v.age+=dt)/.32
      if(t>=1){rings.splice(i,1);continue}
      const d=v.r*(2+t*.9)
      b.sprite(fx.ring,v.x,v.y,d,d,0,.72*(1-t))
    }
    fx.draw(b,dt)
  }
  return {resize,touch,frame,release(){}}
}
