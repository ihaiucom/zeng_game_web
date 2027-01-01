// All scenery, animated meshes and particles share one premultiplied atlas.
// The same stream of textured triangles feeds WebGPU and the WebGL 2 fallback.
export type Tile = { x: number; y: number; w: number; h: number }
export type Paint = CanvasRenderingContext2D
const SIDE = 2048
const FLOATS = 8
const CAPACITY = 6 * 16384 * FLOATS
const STRIDE = FLOATS * 4

export class Atlas {
  canvas = document.createElement('canvas')
  private ctx: Paint
  private x = 2
  private y = 2
  private row = 0
  constructor() {
    this.canvas.width = this.canvas.height = SIDE
    this.ctx = this.canvas.getContext('2d')!
  }
  make(w: number, h: number, paint: (c: Paint) => void): Tile {
    if (this.x + w + 2 > SIDE) {
      this.y += this.row + 4
      this.row = 0
      this.x = 2
    }
    if (this.y + h + 2 > SIDE) throw Error('Texture atlas overflow')
    const { x, y, ctx } = this
    ctx.save()
    ctx.translate(x, y)
    ctx.beginPath()
    ctx.rect(0, 0, w, h)
    ctx.clip()
    paint(ctx)
    ctx.restore()
    this.x += w + 4
    this.row = Math.max(this.row, h)
    return { x: x + 0.5, y: y + 0.5, w: w - 1, h: h - 1 }
  }
}

export class Batch {
  data = new Float32Array(CAPACITY)
  used = 0
  w = 1
  h = 1
  private red = 1
  private green = 1
  private blue = 1
  private alpha = 1

  tint(rgb = 0xffffff, a = 1) {
    this.alpha = Math.max(0, Math.min(1, a))
    const k = this.alpha / 255
    this.red = (rgb >> 16) * k
    this.green = ((rgb >> 8) & 255) * k
    this.blue = (rgb & 255) * k
  }
  vertex(x: number, y: number, u: number, v: number) {
    const d = this.data,
      i = this.used
    d[i] = (2 * x) / this.w - 1
    d[i + 1] = 1 - (2 * y) / this.h
    d[i + 2] = u / SIDE
    d[i + 3] = v / SIDE
    d[i + 4] = this.red
    d[i + 5] = this.green
    d[i + 6] = this.blue
    d[i + 7] = this.alpha
    this.used += FLOATS
  }
  // Four corners in clockwise order; a horizontal portion of a tile can bend independently.
  quad(
    t: Tile,
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    x3: number,
    y3: number,
    start = 0,
    end = 1,
  ) {
    const u = t.x + t.w * start,
      v = t.y,
      r = t.x + t.w * end,
      b = t.y + t.h
    this.vertex(x0, y0, u, v)
    this.vertex(x1, y1, r, v)
    this.vertex(x2, y2, r, b)
    this.vertex(x2, y2, r, b)
    this.vertex(x3, y3, u, b)
    this.vertex(x0, y0, u, v)
  }
  sprite(t: Tile, x: number, y: number, w: number, h = w, angle = 0, opacity = 1, rgb = 0xffffff) {
    if (w <= 0 || h <= 0 || opacity <= 0) return
    const c = Math.cos(angle) * 0.5,
      s = Math.sin(angle) * 0.5
    const a = c * w,
      b = s * w,
      d = -s * h,
      e = c * h
    this.tint(rgb, opacity)
    this.quad(t, x - a - d, y - b - e, x + a - d, y + b - e, x + a + d, y + b + e, x - a + d, y - b + e)
  }
}

export interface Renderer {
  name: string
  upload(atlas: Atlas): void
  render(batch: Batch): void
  dispose(): void
}
const shader = `
struct Output {
 @builtin(position) pos: vec4f,
 @location(0) uv: vec2f,
 @location(1) tint: vec4f,
}
@vertex fn vert(@location(0) pos:vec2f, @location(1) uv:vec2f, @location(2) tint:vec4f) -> Output {
 return Output(vec4f(pos,0.,1.),uv,tint);
}
@group(0) @binding(0) var image: texture_2d<f32>;
@group(0) @binding(1) var filtering: sampler;
@fragment fn frag(inData:Output) -> @location(0) vec4f {
 return textureSample(image,filtering,inData.uv)*inData.tint;
}`

async function gpuRenderer(canvas: HTMLCanvasElement, onLost: () => void): Promise<Renderer> {
  const adapter = await navigator.gpu?.requestAdapter({ powerPreference: 'low-power' })
  if (!adapter) throw Error('No WebGPU adapter')
  const device = await adapter.requestDevice()
  try {
    const format = navigator.gpu.getPreferredCanvasFormat()
    const module = device.createShaderModule({ code: shader })
    const blend: GPUBlendComponent = { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' }
    const pipeline = await device.createRenderPipelineAsync({
      layout: 'auto',
      vertex: {
        module,
        entryPoint: 'vert',
        buffers: [
          {
            arrayStride: STRIDE,
            attributes: [
              { shaderLocation: 0, offset: 0, format: 'float32x2' },
              { shaderLocation: 1, offset: 8, format: 'float32x2' },
              { shaderLocation: 2, offset: 16, format: 'float32x4' },
            ],
          },
        ],
      },
      fragment: {
        module,
        entryPoint: 'frag',
        targets: [{ format, blend: { color: blend, alpha: blend } }],
      },
    })
    const ctx = canvas.getContext('webgpu')!
    ctx.configure({ device, format, alphaMode: 'opaque' })
    const texture = device.createTexture({
      size: [SIDE, SIDE],
      format: 'rgba8unorm',
      usage:
        GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT,
    })
    const buffer = device.createBuffer({
      size: CAPACITY * 4,
      usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
    })
    const group = device.createBindGroup({
      layout: pipeline.getBindGroupLayout(0),
      entries: [
        { binding: 0, resource: texture.createView() },
        { binding: 1, resource: device.createSampler({ magFilter: 'linear', minFilter: 'linear' }) },
      ],
    })
    device.lost.then((info) => {
      if (info.reason !== 'destroyed') onLost()
    })
    return {
      name: 'WebGPU',
      upload(atlas) {
        device.queue.copyExternalImageToTexture(
          { source: atlas.canvas },
          { texture, premultipliedAlpha: true },
          [SIDE, SIDE],
        )
      },
      render({ data, used }) {
        device.queue.writeBuffer(buffer, 0, data, 0, used)
        const encoder = device.createCommandEncoder()
        const pass = encoder.beginRenderPass({
          colorAttachments: [
            {
              view: ctx.getCurrentTexture().createView(),
              clearValue: [0, 0, 0, 1],
              loadOp: 'clear',
              storeOp: 'store',
            },
          ],
        })
        pass.setPipeline(pipeline)
        pass.setVertexBuffer(0, buffer)
        pass.setBindGroup(0, group)
        pass.draw(used / FLOATS)
        pass.end()
        device.queue.submit([encoder.finish()])
      },
      dispose() {
        ctx.unconfigure()
        device.destroy()
      },
    }
  } catch (e) {
    device.destroy()
    throw e
  }
}

function glRenderer(canvas: HTMLCanvasElement, onLost: () => void): Renderer {
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    depth: false,
    powerPreference: 'low-power',
  })
  if (!gl) throw Error('WebGL 2 unavailable')
  canvas.addEventListener('webglcontextlost', onLost, { once: true })
  const program = gl.createProgram()!
  function compile(type: number, source: string) {
    const s = gl!.createShader(type)!
    gl!.shaderSource(s, '#version 300 es\nprecision highp float;\n' + source)
    gl!.compileShader(s)
    if (!gl!.getShaderParameter(s, gl!.COMPILE_STATUS)) throw Error(gl!.getShaderInfoLog(s)!)
    gl!.attachShader(program, s)
    gl!.deleteShader(s)
  }
  compile(
    gl.VERTEX_SHADER,
    `layout(location=0) in vec2 p; layout(location=1) in vec2 uv;
    layout(location=2) in vec4 c; out vec2 coord; out vec4 tint;
    void main(){gl_Position=vec4(p,0.,1.);coord=uv;tint=c;}`,
  )
  compile(
    gl.FRAGMENT_SHADER,
    `in vec2 coord; in vec4 tint; uniform sampler2D tex; out vec4 color;
    void main(){color=texture(tex,coord)*tint;}`,
  )
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program)!)
  gl.useProgram(program)
  const buffer = gl.createBuffer(),
    texture = gl.createTexture()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, CAPACITY * 4, gl.DYNAMIC_DRAW)
  for (const [i, size] of [2, 2, 4].entries()) {
    gl.enableVertexAttribArray(i)
    gl.vertexAttribPointer(i, size, gl.FLOAT, false, STRIDE, 8 * i)
  }
  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
  gl.enable(gl.BLEND)
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  return {
    name: 'WebGL 2',
    upload(a) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, a.canvas)
    },
    render(b) {
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, b.data, 0, b.used)
      gl.drawArrays(gl.TRIANGLES, 0, b.used / FLOATS)
    },
    dispose() {
      canvas.removeEventListener('webglcontextlost', onLost)
      gl.deleteProgram(program)
      gl.deleteTexture(texture)
      gl.deleteBuffer(buffer)
    },
  }
}

export async function createRenderer(mount: HTMLElement, onLost: () => void, forceGL = false) {
  let canvas = document.createElement('canvas')
  let renderer: Renderer
  try {
    if (forceGL || !navigator.gpu) throw Error('Use compatible renderer')
    renderer = await gpuRenderer(canvas, onLost)
  } catch {
    canvas = document.createElement('canvas')
    renderer = glRenderer(canvas, onLost)
  }
  mount.replaceChildren(canvas)
  return { renderer, canvas }
}
