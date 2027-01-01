import type { Batch, Tile } from './renderer'

// Indexed meshes stay on the GPU. An instance sends only three vec4s per frame.
// Coordinates in model space are right-handed, +Y up, +Z towards the viewer.
export type Mesh = { first: number; count: number }
export type Vec3 = [number, number, number]
const LIMIT = 64
export class Models {
  vertices: number[] = []
  indices: number[] = []
  transforms = new Float32Array(LIMIT * 12)
  draws: Mesh[] = []
  split = 0
  private w = 1
  private h = 1

  mesh(build: () => void): Mesh {
    const first = this.indices.length
    build()
    return { first, count: this.indices.length - first }
  }
  surface(
    tile: Tile,
    cols: number,
    rows: number,
    sample: (
      s: number,
      t: number,
    ) => {
      p: Vec3
      n: Vec3
      uv: [number, number]
      flex?: number
      gloss?: number
    },
  ) {
    for (let y = 0; y <= rows; y++) {
      for (let x = 0; x <= cols; x++) {
        const { p, n, uv, flex = 0, gloss = 0.35 } = sample(x / cols, y / rows)
        const i = this.vertices.length / 10
        this.vertices.push(
          ...p,
          ...n,
          (tile.x + tile.w * uv[0]) / 2048,
          (tile.y + tile.h * uv[1]) / 2048,
          flex,
          gloss,
        )
        if (x && y) this.indices.push(i - cols - 2, i - cols - 1, i, i, i - 1, i - cols - 2)
      }
    }
  }
  begin(batch: Batch) {
    this.w = batch.w
    this.h = batch.h
    this.split = batch.used
    this.draws.length = 0
  }
  place(
    model: Mesh,
    x: number,
    y: number,
    size: number,
    yaw: number,
    tilt: number,
    z: number,
    phase = 0,
    fog = 0,
    flash = 0,
  ) {
    const i = this.draws.length
    if (i >= LIMIT) return
    this.draws.push(model)
    this.transforms.set(
      [
        (2 * x) / this.w - 1,
        1 - (2 * y) / this.h,
        (2 * size) / this.w,
        (2 * size) / this.h,
        Math.cos(yaw),
        Math.sin(yaw),
        Math.cos(tilt),
        Math.sin(tilt),
        z,
        phase,
        fog,
        flash,
      ],
      i * 12,
    )
  }
}

// Flex drives the joint chain from the spine to the tail. Projection happens
// after the bend, yaw and in-plane tilt so even the fins occlude correctly.
export const modelShader = `
struct Vary {
 @builtin(position) pos: vec4f,
 @location(0) uv:vec2f,
 @location(1) normal:vec3f,
 @location(2) mat:vec3f,
}
@vertex fn vert(@location(0) p:vec3f, @location(1) n:vec3f, @location(2) skin:vec4f,
 @location(3) screen:vec4f, @location(4) rot:vec4f, @location(5) params:vec4f) -> Vary {
 let bend=skin.z*sin(params.y+skin.z*2.);
 let a=vec3f(p.x,p.y,p.z+0.32*bend);
 let m=normalize(n+vec3f(bend*n.z*0.62,0.,-bend*n.x*0.62));
 let yaw=mat3x3f(vec3f(rot.x,0.,rot.y),vec3f(0.,1.,0.),vec3f(-rot.y,0.,rot.x));
 let tilt=mat3x3f(vec3f(rot.z,rot.w,0.),vec3f(-rot.w,rot.z,0.),vec3f(0.,0.,1.));
 let q=tilt*yaw*a;
 let w=1.-q.z*0.23;
 return Vary(vec4f(screen.xy*w+screen.zw*q.xy,params.x*w-q.z*0.025,w),skin.xy,tilt*yaw*m,vec3f(skin.w,params.zw));
}
@group(0) @binding(0) var image:texture_2d<f32>;
@group(0) @binding(1) var filtering:sampler;
@fragment fn frag(v:Vary) -> @location(0) vec4f {
 let base=textureSample(image,filtering,v.uv).rgb;
 let n=normalize(v.normal);
 let d=dot(n,vec3f(-0.36,0.79,0.49));
 let rim=pow(1.-abs(n.z),2.);
 let spec=max(dot(n,vec3f(-0.24,0.48,0.844)),0.);
 let light=vec3f(0.66,0.74,0.88)+vec3f(0.5,0.39,0.26)*d;
 let bounce=vec3f(0.06,0.22,0.31)*max(-n.y,0.)*max(-n.y,0.);
 let rgb=base*light+bounce+vec3f(0.58,0.94,1.)*rim*(0.39+0.24*n.y)
  +v.mat.x*(pow(spec,62.)+0.23*pow(spec,10.))+v.mat.z;
 return vec4f(mix(rgb,vec3f(0.04,0.56,0.84),v.mat.y),1.);
}`

export const modelVertexGL = `
layout(location=0) in vec3 p;
layout(location=1) in vec3 n;
layout(location=2) in vec4 skin;
layout(location=3) in vec4 screen;
layout(location=4) in vec4 rot;
layout(location=5) in vec4 params;
out vec2 uv; out vec3 normal; out vec3 mat;
void main(){
 float bend=skin.z*sin(params.y+skin.z*2.);
 vec3 a=vec3(p.x,p.y,p.z+0.32*bend);
 vec3 m=normalize(n+vec3(bend*n.z*0.62,0.,-bend*n.x*0.62));
 mat3 yaw=mat3(rot.x,0.,rot.y,0.,1.,0.,-rot.y,0.,rot.x);
 mat3 tilt=mat3(rot.z,rot.w,0.,-rot.w,rot.z,0.,0.,0.,1.);
 vec3 q=tilt*yaw*a;
 float w=1.-q.z*0.23;
 gl_Position=vec4(screen.xy*w+screen.zw*q.xy,(2.*params.x-1.)*w-q.z*0.05,w);
 uv=skin.xy; normal=tilt*yaw*m; mat=vec3(skin.w,params.zw);
}`
export const modelFragmentGL = `
in vec2 uv; in vec3 normal; in vec3 mat;
uniform sampler2D tex; out vec4 color;
void main(){
 vec3 base=texture(tex,uv).rgb;
 vec3 n=normalize(normal);
 float d=dot(n,vec3(-0.36,0.79,0.49));
 float rim=pow(max(1.-abs(n.z),0.),2.);
 float spec=max(dot(n,vec3(-0.24,0.48,0.844)),0.);
 vec3 light=vec3(0.66,0.74,0.88)+vec3(0.5,0.39,0.26)*d;
 vec3 bounce=vec3(0.06,0.22,0.31)*max(-n.y,0.)*max(-n.y,0.);
 vec3 rgb=base*light+bounce+vec3(0.58,0.94,1.)*rim*(0.39+0.24*n.y)
  +mat.x*(pow(spec,62.)+0.23*pow(spec,10.))+mat.z;
 color=vec4(mix(rgb,vec3(0.04,0.56,0.84),mat.y),1.);
}`
