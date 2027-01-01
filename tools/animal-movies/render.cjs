// Little naturalists — draw each frame in scene coordinates, 800 x 500.
const { createCanvas } = require('@napi-rs/canvas'),
  fs = require('node:fs'),
  { spawn } = require('node:child_process'),
  { once } = require('node:events')
const { names, frame } = require('../../src/animal-scenes.js')
async function run() {
  const ids = process.argv[3]?.split(',').map(Number) || names.map((_, id) => id)
  if (process.argv[2] === 'sheet') {
    const columns = Number(process.argv[5]) || 5,
      W = 320,
      H = 200
    const sheet = createCanvas(W * columns, H * Math.ceil(ids.length / columns)),
      ctx = sheet.getContext('2d'),
      single = createCanvas(W, H)
    for (let j = 0; j < ids.length; j++) {
      const id = ids[j]
      frame(id, +(process.argv[4] || 0.32), single, createCanvas)
      ctx.drawImage(single, (j % columns) * W, Math.floor(j / columns) * H)
      ctx.fillStyle = '#392446'
      ctx.font = 'bold 14px Arial'
      ctx.fillText(id + '', 8 + (j % columns) * W, 19 + Math.floor(j / columns) * H)
    }
    fs.writeFileSync('animal-sheet.png', sheet.toBuffer('image/png'))
    return
  }
  const out = 'public/art/learn/movies/'
  fs.mkdirSync(out, { recursive: true })
  const ff = process.env.FFMPEG || 'ffmpeg'
  for (const id of ids) {
    let file = out + names[id] + '.mp4'
    const canvas = createCanvas(800, 500)
    const cp = spawn(
      ff,
      [
        '-v',
        'error',
        '-y',
        '-f',
        'rawvideo',
        '-pixel_format',
        'rgba',
        '-video_size',
        '800x500',
        '-framerate',
        '24',
        '-i',
        '-',
        '-an',
        '-c:v',
        'libx264',
        '-threads',
        '4',
        '-crf',
        '21',
        '-preset',
        'veryfast',
        '-profile:v',
        'main',
        '-level',
        '3.1',
        '-pix_fmt',
        'yuv420p',
        '-g',
        '48',
        '-movflags',
        '+faststart',
        file,
      ],
      { stdio: ['pipe', 'ignore', 'inherit'] },
    )
    const exit = once(cp, 'exit')
    for (let k = 0; k < 144; k++) {
      frame(id, k / 144, canvas, createCanvas)
      if (!cp.stdin.write(Buffer.from(canvas.data()))) await once(cp.stdin, 'drain')
    }
    cp.stdin.end()
    if ((await exit)[0]) throw Error(file)
    console.log(id, names[id], fs.statSync(file).size)
  }
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
