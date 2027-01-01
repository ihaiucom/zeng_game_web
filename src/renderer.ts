import { Models, modelShader, modelFragmentGL, modelVertexGL } from './models'

// All scenery, animated meshes and particles share one premultiplied atlas.
// The same stream of textured triangles feeds WebGPU and the WebGL 2 fallback.
export type Tile = { x: number; y: number; w: number; h: number }
export type Paint = CanvasRenderingContext2D
const SIDE = 2048
const FLOATS = 8
const CAPACITY = 6 * 16384 * FLOATS
const STRIDE = FLOATS * 4

export class Atlas {
  models?: Models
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
    const layout = device.createBindGroupLayout({
      entries: [
        { binding: 0, visibility: GPUShaderStage.FRAGMENT, texture: {} },
        { binding: 1, visibility: GPUShaderStage.FRAGMENT, sampler: {} },
      ],
    })
    const descriptor: GPURenderPipelineDescriptor = {
      layout: device.createPipelineLayout({ bindGroupLayouts: [layout] }),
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
    }
    const pipeline = await device.createRenderPipelineAsync(descriptor)
    // High-DPI displays already draw multiple physical pixels per CSS pixel.
    // Limit multisampling to the 3D pass on standard density desktops.
    const sampleCount = devicePixelRatio < 1.5 && matchMedia('(pointer: fine)').matches ? 4 : 1
    let color: GPUTexture | undefined
    let layered: GPURenderPipeline | undefined, solid: GPURenderPipeline | undefined
    let models: Models | undefined, depth: GPUTexture | undefined
    let points: GPUBuffer | undefined, indices: GPUBuffer | undefined, poses: GPUBuffer | undefined

    function uploadModels(scene?: Models) {
      points?.destroy()
      indices?.destroy()
      depth?.destroy()
      depth = undefined
      color?.destroy()
      color = undefined
      models = scene
      if (!scene) return
      if (!solid) {
        const module = device.createShaderModule({ code: modelShader })
        layered = device.createRenderPipeline({
          ...descriptor,
          multisample: { count: sampleCount },
          depthStencil: { format: 'depth24plus', depthWriteEnabled: false, depthCompare: 'always' },
        })
        solid = device.createRenderPipeline({
          layout: descriptor.layout,
          multisample: { count: sampleCount },
          vertex: {
            module,
            entryPoint: 'vert',
            buffers: [
              {
                arrayStride: 40,
                attributes: [
                  { shaderLocation: 0, offset: 0, format: 'float32x3' },
                  { shaderLocation: 1, offset: 12, format: 'float32x3' },
                  { shaderLocation: 2, offset: 24, format: 'float32x4' },
                ],
              },
              {
                arrayStride: 48,
                stepMode: 'instance',
                attributes: [
                  { shaderLocation: 3, offset: 0, format: 'float32x4' },
                  { shaderLocation: 4, offset: 16, format: 'float32x4' },
                  { shaderLocation: 5, offset: 32, format: 'float32x4' },
                ],
              },
            ],
          },
          fragment: { module, entryPoint: 'frag', targets: [{ format }] },
          depthStencil: { format: 'depth24plus', depthWriteEnabled: true, depthCompare: 'less' },
        })
      }
      const allocate = (size: number, usage: number) =>
        device.createBuffer({ size, usage: usage | GPUBufferUsage.COPY_DST })
      points = allocate(scene.vertices.length * 4, GPUBufferUsage.VERTEX)
      indices = allocate(scene.indices.length * 4, GPUBufferUsage.INDEX)
      poses ??= allocate(scene.transforms.byteLength, GPUBufferUsage.VERTEX)
      device.queue.writeBuffer(points, 0, new Float32Array(scene.vertices))
      device.queue.writeBuffer(indices, 0, new Uint32Array(scene.indices))
    }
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
        if (models !== atlas.models) uploadModels(atlas.models)
        device.queue.copyExternalImageToTexture(
          { source: atlas.canvas },
          { texture, premultipliedAlpha: true },
          [SIDE, SIDE],
        )
      },
      render({ data, used }) {
        if (models) {
          if (!depth || depth.width !== canvas.width || depth.height !== canvas.height) {
            depth?.destroy()
            color?.destroy()
            const target = {
              size: [canvas.width, canvas.height],
              sampleCount,
              usage: GPUTextureUsage.RENDER_ATTACHMENT,
            }
            depth = device.createTexture({ ...target, format: 'depth24plus' })
            if (sampleCount > 1) color = device.createTexture({ ...target, format })
          }
          device.queue.writeBuffer(poses!, 0, models.transforms, 0, models.draws.length * 12)
        }
        device.queue.writeBuffer(buffer, 0, data, 0, used)
        const encoder = device.createCommandEncoder()
        const output = ctx.getCurrentTexture().createView()
        const pass = encoder.beginRenderPass({
          depthStencilAttachment: depth
            ? {
                view: depth.createView(),
                depthLoadOp: 'clear',
                depthClearValue: 1,
                depthStoreOp: 'discard',
              }
            : undefined,
          colorAttachments: [
            {
              view: color?.createView() ?? output,
              resolveTarget: color ? output : undefined,
              clearValue: [0, 0, 0, 1],
              loadOp: 'clear',
              storeOp: color ? 'discard' : 'store',
            },
          ],
        })
        pass.setPipeline(models ? layered! : pipeline)
        pass.setVertexBuffer(0, buffer)
        pass.setBindGroup(0, group)
        const split = (models?.split ?? used) / FLOATS
        pass.draw(split)
        if (models) {
          pass.setPipeline(solid!)
          pass.setVertexBuffer(0, points!)
          pass.setVertexBuffer(1, poses!)
          pass.setIndexBuffer(indices!, 'uint32')
          for (let i = 0; i < models.draws.length; i++) {
            const mesh = models.draws[i]
            pass.drawIndexed(mesh.count, 1, mesh.first, 0, i)
          }
          pass.setPipeline(layered!)
          pass.setVertexBuffer(0, buffer)
          pass.draw(used / FLOATS - split, 1, split)
        }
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
    depth: true,
    powerPreference: 'low-power',
  })
  if (!gl) throw Error('WebGL 2 unavailable')
  canvas.addEventListener('webglcontextlost', onLost, { once: true })
  function link(vertex: string, fragment: string) {
    const program = gl!.createProgram()!
    function compile(type: number, source: string) {
      const s = gl!.createShader(type)!
      gl!.shaderSource(s, '#version 300 es\nprecision highp float;\n' + source)
      gl!.compileShader(s)
      if (!gl!.getShaderParameter(s, gl!.COMPILE_STATUS)) throw Error(gl!.getShaderInfoLog(s)!)
      gl!.attachShader(program, s)
      gl!.deleteShader(s)
    }
    compile(gl!.VERTEX_SHADER, vertex)
    compile(gl!.FRAGMENT_SHADER, fragment)
    gl!.linkProgram(program)
    if (!gl!.getProgramParameter(program, gl!.LINK_STATUS)) throw Error(gl!.getProgramInfoLog(program)!)
    return program
  }
  const program = link(
    `layout(location=0) in vec2 p; layout(location=1) in vec2 uv;
    layout(location=2) in vec4 c; out vec2 coord; out vec4 tint;
    void main(){gl_Position=vec4(p,0.,1.);coord=uv;tint=c;}`,
    `in vec2 coord; in vec4 tint; uniform sampler2D tex; out vec4 color;
    void main(){color=texture(tex,coord)*tint;}`,
  )
  gl.useProgram(program)
  let models: Models | undefined, solid: WebGLProgram | undefined
  const vao = gl.createVertexArray(),
    points = gl.createBuffer(),
    indices = gl.createBuffer()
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
      const changed = models !== a.models
      models = a.models
      if (models && changed) {
        solid ??= link(modelVertexGL, modelFragmentGL)
        gl.bindVertexArray(vao)
        gl.bindBuffer(gl.ARRAY_BUFFER, points)
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(models.vertices), gl.STATIC_DRAW)
        for (const [i, size] of [3, 3, 4].entries()) {
          gl.enableVertexAttribArray(i)
          gl.vertexAttribPointer(i, size, gl.FLOAT, false, 40, i * 12)
        }
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices)
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(models.indices), gl.STATIC_DRAW)
        gl.bindVertexArray(null)
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
      }
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, a.canvas)
    },
    render(b) {
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, b.data, 0, b.used)
      const split = (models?.split ?? b.used) / FLOATS
      gl.drawArrays(gl.TRIANGLES, 0, split)
      if (models) {
        gl.useProgram(solid!)
        gl.bindVertexArray(vao)
        gl.enable(gl.DEPTH_TEST)
        gl.clear(gl.DEPTH_BUFFER_BIT)
        for (let i = 0; i < models.draws.length; i++) {
          for (let j = 0; j < 3; j++) {
            const k = i * 12 + j * 4,
              v = models.transforms
            gl.vertexAttrib4f(3 + j, v[k], v[k + 1], v[k + 2], v[k + 3])
          }
          const mesh = models.draws[i]
          gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_INT, mesh.first * 4)
        }
        gl.disable(gl.DEPTH_TEST)
        gl.bindVertexArray(null)
        gl.useProgram(program)
        gl.drawArrays(gl.TRIANGLES, split, b.used / FLOATS - split)
      }
    },
    dispose() {
      canvas.removeEventListener('webglcontextlost', onLost)
      gl.deleteProgram(program)
      if (solid) gl.deleteProgram(solid)
      gl.deleteBuffer(points)
      gl.deleteBuffer(indices)
      gl.deleteVertexArray(vao)
      gl.deleteTexture(texture)
      gl.deleteBuffer(buffer)
    },
  }
}

export async function createRenderer(onLost: () => void, forceGL = false) {
  let canvas = document.createElement('canvas')
  let renderer: Renderer
  try {
    if (forceGL || !navigator.gpu) throw Error('Use compatible renderer')
    renderer = await gpuRenderer(canvas, onLost)
  } catch {
    canvas = document.createElement('canvas')
    renderer = glRenderer(canvas, onLost)
  }
  return { renderer, canvas }
}
