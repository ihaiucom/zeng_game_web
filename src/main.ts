import {Atlas,Batch,createRenderer} from './renderer'
import {type Game,type Touch,type PlaySound} from './common'
import {pixelRatio} from './math'
import {draw} from './draw'
import {bubbles} from './bubbles'
import {pond} from './pond'

const games=[
  {id:'draw',name:'手指涂鸦',desc:'划一划，画出彩虹',bg:'',make:draw},
  {id:'pond',name:'锦鲤池',desc:'拍一拍，小鱼游来',bg:'water',make:pond},
  {id:'bubble',name:'戳泡泡',desc:'点一点，泡泡开花',bg:'reef',make:bubbles}
]
const el=(id:string)=>document.getElementById(id)!
const panel=el('panel') as HTMLDialogElement
const audio=el('audio') as HTMLInputElement,full=el('full') as HTMLInputElement
const stage=el('stage'),surface=el('surface'),gate=el('gate')
const batch=new Batch(),points=new Map<number,Touch>()
let screen:Awaited<ReturnType<typeof createRenderer>>|undefined
let game:Game|undefined,current:typeof games[number]|undefined
let ctx:AudioContext|undefined,nextTone=0,last=0,frameId=0,sequence=0
let hold=0,hintTimer=0,locking=-1
audio.checked=full.checked=true
try {
  audio.checked=localStorage.sound!=='off'
  full.checked=localStorage.full!=='off'
} catch {}
function sync(){
  el('sound').querySelector('use')!.setAttribute('href',audio.checked?'#vol':'#mute')
  el('sound').setAttribute('aria-label',audio.checked?'关闭声音':'开启声音')
  try {localStorage.sound=audio.checked?'on':'off';localStorage.full=full.checked?'on':'off'}catch{}
}
sync()
function enable(){
  if(!audio.checked || !window.AudioContext)return
  ctx??=new AudioContext()
  void ctx.resume().catch(()=>{})
}
const play:PlaySound=(freq,type='drop')=>{
  if(!ctx||!audio.checked||ctx.currentTime<nextTone)return
  const now=ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain()
  nextTone=now+(type==='paint'?.115:.055)
  const end=type==='pop'?.13:.28
  o.frequency.value=freq
  o.frequency.exponentialRampToValueAtTime(freq*(type==='paint'?1.06:type==='pop'?2.3:1.65),now+end*.52)
  g.gain.setValueAtTime(0,now);g.gain.linearRampToValueAtTime(.065,now+.008)
  g.gain.exponentialRampToValueAtTime(.0001,now+end)
  o.connect(g).connect(ctx.destination);o.start();o.stop(now+end)
}
for(let i=0;i<133;i++){
  const s=document.createElement('i'),d=i%7?Math.random()*3+1:Math.random()*15+8
  if(i%7===0)s.className='spark'
  s.style.cssText=`top:${Math.random()*100}%;left:${Math.random()*100}%;width:${d}px;height:${d}px;opacity:${.22+.68*Math.random()}`
  el('stars').append(s)
}
for(const entry of games){
  const card=document.createElement('button')
  card.className='card'
  card.innerHTML=`<img alt="" src="./art/${entry.id}.webp"><section><div><b>${entry.name}</b><small>${entry.desc}</small></div><i><svg><use href="#play"/></svg></i></section>`
  card.onclick=()=>{enable();toggleFull(full.checked);void start(entry)}
  el('games').append(card)
}
el('fullRow').hidden=!document.fullscreenEnabled
function toggleFull(on:boolean){
  if(!document.fullscreenEnabled)return
  if(on&&!document.fullscreenElement)void document.documentElement.requestFullscreen().catch(()=>{})
  if(!on&&document.fullscreenElement)void document.exitFullscreen().catch(()=>{})
}
function resize(){
  if(!screen||!game)return
  const w=stage.clientWidth,h=stage.clientHeight
  if(!w||!h)return
  const ratio=pixelRatio(w,h,devicePixelRatio,1)
  screen.canvas.width=Math.round(w*ratio);screen.canvas.height=Math.round(h*ratio)
  batch.w=w;batch.h=h;game.resize(w,h)
}
function tick(now:number){
  if(!screen||!game||panel.open||document.hidden)return
  frameId=requestAnimationFrame(tick)
  if(now-last<15)return
  batch.used=0;game.frame(batch,Math.min(.05,(now-last)/1000));last=now
  screen.renderer.render(batch)
}
function resume(){cancelAnimationFrame(frameId);last=0;frameId=requestAnimationFrame(tick)}
async function start(entry:typeof games[number],compat=false){
  current=entry
  const token=++sequence
  document.body.className='playing'
  el('lobby').hidden=true;stage.hidden=false
  el('loading').hidden=false;el('loading').textContent='马上就好…'
  const img=new Image()
  try{
    if(entry.bg){img.src=`./art/${entry.bg}.webp`;await img.decode()}
    if(token!==sequence)return
    if(!screen){
      const display=await createRenderer(surface,()=>{
        screen=undefined
        if(current){game=undefined;void start(current,true)}
      },compat)
      if(token!==sequence){display.renderer.dispose();return}
      screen=display
    }
    const atlas=new Atlas()
    game=entry.make(atlas,play,img)
    screen.renderer.upload(atlas);resize();resume()
    el('loading').hidden=true
  }catch(err){
    console.error(err)
    el('loading').textContent='加载失败，请长按右上角小锁返回大厅后重试'
  }
}
function cancelHold(){
  clearTimeout(hold);locking=-1;gate.classList.remove('holding')
}
function releaseAll(){
  for(const id of points.keys())game?.release(id)
  points.clear();cancelHold()
}
function settings(){
  releaseAll()
  el('hint').hidden=true
  el('engine').textContent=current&&screen?`${current.name} · ${screen.renderer.name}`:''
  el('homeBtn').hidden=!current
  el('continue').textContent=current?'继续游戏':'完成'
  panel.showModal()
}
el('settings').onclick=settings
panel.onclose=()=>{if(current)resume()}
el('homeBtn').onclick=()=>{
  sequence++;releaseAll();panel.close();current=undefined;game=undefined
  cancelAnimationFrame(frameId);stage.hidden=true;el('lobby').hidden=false
  document.body.className='';toggleFull(false)
}
function toggleSound(){sync();enable();play(440)}
el('sound').onclick=()=>{audio.checked=!audio.checked;toggleSound()}
audio.onchange=toggleSound
full.onchange=()=>{sync();if(current)toggleFull(full.checked)}
gate.onpointerdown=e=>{
  if(locking!==-1||points.size)return
  gate.setPointerCapture(e.pointerId);locking=e.pointerId
  gate.classList.add('holding');el('hint').hidden=false
  clearTimeout(hintTimer);hintTimer=window.setTimeout(()=>el('hint').hidden=true,2250)
  hold=window.setTimeout(settings,2000)
}
gate.onpointermove=e=>{
  const r=gate.getBoundingClientRect()
  if(e.pointerId===locking&&Math.hypot(e.clientX-r.left-24,e.clientY-r.top-24)>36)cancelHold()
}
gate.onpointerup=gate.onpointercancel=gate.onlostpointercapture=e=>{
  if(e.pointerId===locking)cancelHold()
}
gate.onclick=e=>{if(!e.detail)settings()}
surface.onpointerdown=e=>{
  if(!game||e.button!==0||points.size>=10)return
  cancelHold()
  surface.setPointerCapture(e.pointerId)
  const p={id:e.pointerId,x:e.clientX,y:e.clientY}
  points.set(p.id,p);game.touch(p)
}
surface.onpointermove=e=>{
  const prev=points.get(e.pointerId)
  if(!prev||!game)return
  const p={id:e.pointerId,x:e.clientX,y:e.clientY}
  game.touch(p,prev);points.set(p.id,p)
}
surface.onpointerup=surface.onpointercancel=surface.onlostpointercapture=e=>{
  if(points.delete(e.pointerId))game?.release(e.pointerId)
}
stage.oncontextmenu=e=>e.preventDefault()
stage.addEventListener('wheel',e=>e.preventDefault(),{passive:false})
window.addEventListener('resize',resize)
window.addEventListener('blur',releaseAll)
document.addEventListener('visibilitychange',()=>{releaseAll();if(!document.hidden)resume()})
