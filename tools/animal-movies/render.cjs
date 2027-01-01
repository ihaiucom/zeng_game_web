// Little naturalists — draw each frame in scene coordinates, 800 x 500.
const { createCanvas } = require('@napi-rs/canvas'),
  fs = require('node:fs'),
  { spawn } = require('node:child_process'),
  { once } = require('node:events')
const names =
  'cat dog duck cow sheep chick rabbit horse pig goose rooster donkey hamster squirrel hedgehog parrot pigeon mouse lion tiger panda bear monkey fox elephant giraffe zebra hippo rhino camel kangaroo koala sloth deer leopard gorilla wolf polar raccoon redpanda otter seal dolphin whale shark clownfish goldfish seahorse crab lobster octopus jellyfish turtle starfish penguin owl peacock flamingo swan magpie eagle sparrow woodpecker swallow ostrich toucan frog snake crocodile chameleon snail ladybug bee butterfly dragonfly ant caterpillar spider'.split(
    ' ',
  )
const { sin: S, cos: C, PI, abs: A, max: M, min: N, pow } = Math,
  T = PI * 2
const ink = '#38293b',
  cream = '#fff3d7',
  pink = '#ff9692',
  white = '#ffffff',
  navy = '#343351',
  black = '#413a49',
  mint = '#54bb85',
  orange = '#f87932',
  gold = '#ffc948'
let c, t, q, i, n, hab, layer
function many(k, fn) {
  for (let j = 0; j < k; j++) fn(j, (j * T) / k)
}
const wave = (hz = 1, phi = 0) => (1 - C(q * hz + phi)) * 0.5
function ease(a, b, x = t) {
  let v = M(0, N(1, (x - a) / (b - a)))
  return v * v * (3 - 2 * v)
}
function range(a, b, d, e, x = t) {
  return ease(a, b, x) - ease(d, e, x)
}
function part(x, y, r, s, f, h = s) {
  c.save()
  c.translate(x, y)
  if (r) c.rotate(r)
  c.scale(s, h)
  f()
  c.restore()
}
function fade(v, f) {
  if (v <= 0) return
  c.save()
  c.globalAlpha *= N(v, 1)
  f()
  c.restore()
}
const tone = (hex, d) =>
  '#' +
  [1, 3, 5]
    .map((k) =>
      N(255, M(0, Number.parseInt(hex.slice(k, k + 2), 16) + d))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')
function grad(a, b, y, h) {
  let g = c.createLinearGradient(0, y, 0, h)
  g.addColorStop(0, a)
  g.addColorStop(1, b)
  return g
}
function draw(fill, s, w) {
  if (fill) {
    c.fillStyle = fill
    c.fill()
  }
  if (s) {
    c.strokeStyle = s
    c.lineWidth = w
    c.stroke()
  }
}
function e(x, y, a, b, col, r = 0, s = null, w = 1) {
  c.beginPath()
  c.ellipse(x, y, M(0.001, a), M(0.001, b), r, 0, T)
  draw(col, s, w)
}
function ball(x, y, a, b, col, r = 0) {
  e(x, y, a, b, grad(tone(col, 18), tone(col, -20), y - b, y + b), r)
}
function rect(x, y, w, h, col) {
  c.fillStyle = col
  c.fillRect(x, y, w, h)
}
function path(col, s, w, x, y, ...pts) {
  c.beginPath()
  c.moveTo(x, y)
  for (const v of pts) {
    if (v.length === 2) c.lineTo(...v)
    else if (v.length === 4) c.quadraticCurveTo(...v)
    else c.bezierCurveTo(...v)
  }
  draw(col, s, w)
}
const p = (col, ...pts) => path(col, null, 0, ...pts),
  l = (col, w, ...pts) => path(null, col, w, ...pts)
function edge(a, b, w, ...pts) {
  l(a, w, ...pts)
  l(b, w * 0.8, ...pts)
}
function clip(f) {
  c.save()
  c.clip()
  f()
  c.restore()
}
function leaf(x, y, len, ang, col = mint) {
  part(x, y, ang, len / 50, () => {
    p(col, 0, 0, [-16, -24, -9, -35, 0, -50], [23, -27, 12, -10, 0, 0])
    l('#fff9c866', 1.8, 0, -2, [4, -18, 1, -34])
  })
}
function twig(x, y, a, len = 82) {
  part(x, y, a, len / 82, () => {
    l('#528347', 5, 0, 0, [6, -43, 0, -75])
    many(3, (j) => leaf(2, -j * 21 - 11, 36, (j % 2 ? -1 : 1) * 1.1, j % 2 ? '#549658' : '#97c954'))
    leaf(1, -60, 34, -0.18, '#aacc49')
  })
}
function flower(x, y, r, col = white) {
  many(5, (_, a) => e(x + S(a) * r * 0.66, y + C(a) * r * 0.66, r * 0.48, r * 0.55, col, -a))
  e(x, y, r * 0.39, r * 0.39, '#ffbb35')
}
function clouds(x, y, s) {
  part(x, y, 0, s, () => {
    const col = '#fffef1'
    e(0, 0, 88, 16, col)
    e(-42, -9, 27, 21, col)
    e(4, -17, 36, 33, col)
    e(40, -9, 23, 19, col)
  })
}
function tree(x, y, s, bloom = '#57b67e') {
  part(x, y, 0, s, () => {
    l('#b77d56', 26, 0, 0, [-4, -124])
    l('#b77d56', 15, 0, -56, [45, -100])
    many(6, (_, a) => ball(50 * C(a), -145 + 40 * S(a), 55, 58, bloom))
    ball(-10, -174, 67, 57, tone(bloom, 17))
    many(4, (j) => e(-53 + j * 30, -163 - 30 * S(j), 7, 13, '#fff49170', -0.6))
  })
}
function back() {
  const ocean = hab === 'reef',
    ice = hab === 'snow',
    night = hab === 'night',
    dry = hab === 'sand',
    high = hab === 'sky',
    pond = hab === 'pond' || ice || hab === 'sea'
  rect(
    0,
    0,
    800,
    500,
    grad(
      ...(ocean
        ? ['#45dfde', '#176dbe']
        : night
          ? ['#2f326e', '#a08acd']
          : dry
            ? ['#71d6ee', '#ffefce']
            : ice
              ? ['#86cbee', '#efffff']
              : ['#72d8f8', '#fffecb']),
      0,
      395,
    ),
  )
  if (ocean) {
    many(7, (j) =>
      p('#efffff21', j * 157 - 100, 0, [j * 157 - 26, 0], [j * 157 - 279, 410], [j * 157 - 294, 410]),
    )
    many(2, (j) => {
      let y = 402 + j * 38
      p(
        j ? '#fcd8ac' : '#3baabb',
        -5,
        y,
        [216, y - 62, 418, y + 10],
        [619, y + 35, 805, y - 62],
        [805, 505],
        [-5, 505],
      )
    })
    many(15, (j) => e(j * 59, 460 + 20 * S(j * 8), 5 + (j % 4), 3, '#e8b58d'))
    many(2, (j) =>
      part(j * 800, 461, 0, j ? -1 : 1, () => {
        many(5, (k) =>
          l(k % 2 ? '#0b928b' : '#36b58c', 18, 45 + k * 19, 0, [
            45 + k * 19,
            -91,
            100 + k * 20,
            -71,
            26 + k * 25,
            -112 - 34 * (k % 3),
          ]),
        )
        many(4, (k) => {
          l('#ff8274', 13, 38 + k * 15, 12, [52 + k * 26, -36 - 22 * (k % 2)])
          ball(52 + k * 26, -36 - 22 * (k % 2), 8, 12, '#ffa380')
        })
        ball(14, 14, 122, 48, '#337da1')
        ball(132, 22, 61, 35, '#7196c1')
      }),
    )
    return
  }
  if (night) {
    many(43, (j) => e((j * 337) % 800, (j * 57) % 250, 1 + (j % 3), 1 + (j % 3), '#fffad1'))
    e(650, 72, 42, 42, '#fff0a9')
    e(669, 60, 37, 37, '#4a4987')
  } else {
    e(671, 82, 65, 65, '#fff7bd52')
    e(671, 82, 47, 47, '#fff5b2')
    clouds(145, 84, 0.89)
    clouds(566, 115, 0.56)
    clouds(767, 51, 0.66)
  }
  if (ice || high) {
    many(5, (j) => {
      const x = j * 210 - 50,
        y = 154 + 57 * S(j * 5)
      p('#82b7dc', x - 210, 350, [x, y], [x + 190, 340])
      p(
        '#fafcfa',
        x - 71,
        y + 65,
        [x, y],
        [x + 70, y + 68],
        [x + 20, y + 51],
        [x - 6, y + 80],
        [x - 26, y + 54],
      )
    })
  }
  for (let j = 0; j < 2; j++) {
    const hue = night
      ? ['#555087', '#383860']
      : dry
        ? ['#ffca79', '#ef9964']
        : ice
          ? ['#bcdeef', '#f2fcff']
          : pond
            ? ['#72caba', '#3dab9b']
            : ['#9ed5a1', '#78c586']
    const y = (high ? 405 : 250) + 55 * j
    p(hue[j], -15, y, [80, y - 123, 410, y + 8], [600, y - 110, 820, y - 65], [820, 510], [-15, 510])
  }
  if (high) return
  if (!dry && !ice && hab !== 'sea') {
    for (let j of [0, 1]) {
      tree(j ? 743 : 46, 296, 0.88, night ? '#464570' : '#51ab79')
      tree(j ? 803 : 139, 321, 0.54, night ? '#48496b' : '#8bcb62')
    }
  }
  if (pond) {
    rect(0, 278, 800, 222, grad(ice ? '#6bd0ef' : '#4ed2d1', '#258cc7', 278, 520))
    many(30, (j) => e((j * 357) % 821, 292 + ((j * 127) % 201), 8 + (j % 5) * 5, 2, '#c8fffa73'))
    return
  }
  p(
    grad(
      ...(night ? ['#3f646e', '#1a4258'] : dry ? ['#ffe295', '#f7b96d'] : ['#c6e87f', '#7ac875']),
      312,
      530,
    ),
    -6,
    333,
    [180, 264, 426, 315],
    [674, 339, 810, 290],
    [810, 501],
    [-6, 501],
  )
  if (!night && !dry) {
    if (is('cow horse rooster donkey sheep pig chick rabbit dog')) {
      many(2, (j) => l('#f0cc92', 20, 0, 246 + j * 40, [800, 246 + j * 40]))
      many(8, (j) => {
        let x = 23 + j * 117
        l('#ffe5b9', 24, x, 222, [x, 319])
        e(x, 246, 4, 4, '#c29676')
        e(x, 286, 4, 4, '#c29676')
      })
    } else if (!is('cat hamster')) {
      for (let d of [-1, 1])
        part(
          d === 1 ? 0 : 800,
          0,
          0,
          d,
          () => {
            many(7, (j) => leaf(0, 22, 148 - j * 5, 1.62 + j * 0.22, '#398f67'))
            many(4, (j) => twig(64 * j, 345, 1 - 0.42 * j, 75 + 28 * C(j)))
          },
          1,
        )
    }

    many(38, (j) => {
      let x = (813 * j) % 803,
        y = 321 + ((j * 57) % 171)
      e(x, y, 4 + (j % 4), 2.4, '#f5ffa280')
    })
    for (let j = 0; j < 8; j++)
      flower(
        [49, 123, 681, 728, 763, 58, 204, 558][j],
        [372, 344, 369, 329, 404, 435, 462, 467][j],
        8 + (j % 3) * 3,
        [white, '#ff975a', '#ffdb57', '#ff8090'][j % 4],
      )
  }
}
function shadow(x = 400, y = 412, r = 158) {
  e(x, y, r, 19, '#292f5b1e')
  e(x, y - 1, r * 0.69, 13, '#292f5b16')
}
function front() {
  if (hab === 'reef') {
    many(14, (j) => {
      let u = (t + j * 0.31) % 1,
        x = 20 + ((j * 359) % 775) + 11 * S(3 * q + j),
        y = 436 - u * 466,
        r = 5 + (j % 5) * 2
      fade(0.62 * S(u * PI), () => {
        e(x, y, r, r, '#ffffff20', 0, '#d4fcff', 1.9)
        e(x - r * 0.3, y - r * 0.5, r * 0.22, r * 0.14, white, -0.52)
      })
    })
    return
  }
  if (['pond', 'sea', 'snow'].includes(hab)) {
    many(6, (j) =>
      l('#dafdffaf', 4, j * 161 - 67 + 11 * S(q + j), 462 + 9 * S(j + q * 2), [
        j * 161 - 30,
        474 + 5 * S(q + j),
        j * 161 + 20,
        464 + 7 * S(j + q * 2),
      ]),
    )
    return
  }
  if (hab === 'sky' || hab === 'sand') return
  for (let d of [-1, 1])
    part(
      d < 0 ? 795 : 5,
      521,
      0,
      d,
      () => {
        many(6, (j) =>
          leaf(
            11 + 13 * j,
            0,
            68 + 44 * C(j * 7 + 1),
            -0.3 + j * 0.32 + 0.04 * S(2 * q + j),
            hab === 'night' ? '#326472' : ['#24967b', '#409f63', '#a9d95a'][j % 3],
          ),
        )
        flower(45, -63 + 3 * S(2 * q), 19, '#ffd865')
        flower(118, -31 + 3 * C(2 * q), 14, '#ff9788')
      },
      1,
    )
}
function surface(x, y, w) {
  many(3, (j) => {
    let u = (t * 3 + j / 3) % 1
    fade(1 - u, () => e(x, y, w * (0.76 + u * 0.54), 11 + 21 * u, null, 0, '#e1ffff', 4))
  })
}
function eye(x, y, r, close = false) {
  const blink = range(0.21, 0.228, 0.233, 0.251, (t * 2) % 1)
  part(
    x,
    y,
    0,
    1,
    () => {
      if (close || blink > 0.85) {
        l(ink, r * 0.32, -r, 1, [0, r * 0.86, r, 1])
        return
      }
      e(0, 0, r, r * 1.18, ink)
      e(-0.26 * r, -0.46 * r, 0.34 * r, 0.34 * r, white)
      e(0.36 * r, 0.42 * r, 0.16 * r, 0.16 * r, '#d4f7ff')
    },
    1 - 0.78 * blink,
  )
}
function cheeks(x, y, r) {
  e(x, y, r, r * 0.53, '#ff858878')
  e(x - 5, y - 1, 2, 2, '#fff9e485')
  e(x + 3, y, 2, 2, '#fff9e485')
}
function sound(x, y, scale = 1) {
  many(3, (j) => {
    let k = (t * 4 + j / 3) % 1
    fade(S(k * PI), () =>
      l('#fffceb', 6, x + scale * (28 + k * 64), y - 12 - k * 26, [
        x + scale * (55 + k * 69),
        y,
        x + scale * (28 + k * 64),
        y + 12 + k * 26,
      ]),
    )
  })
}
function branch(x, y, length, w = 45) {
  l('#874b45', w, x, y, [x + length * 0.52, y + 23, x + length, y - 5])
  l('#c78050', w * 0.53, x, y - w * 0.19, [
    x + length * 0.52,
    y + 18 - w * 0.19,
    x + length,
    y - 5 - w * 0.19,
  ])
  twig(x + length * 0.83, y - 4, 0.72)
}

function setting() {
  if ((i >= 45 && i <= 53) || i === 44 || i === 41) return 'reef'
  if ([2, 9, 27, 40, 57, 58, 66, 68, 74].includes(i)) return 'pond'
  if ([37, 54].includes(i)) return 'snow'
  if ([42, 43].includes(i)) return 'sea'
  if ([55, 17, 36].includes(i)) return 'night'
  if ([60, 63].includes(i)) return 'sky'
  if ([29].includes(i)) return 'sand'
  return 'park'
}

// Round heads, individual ear cartilage, muzzle markings and blinking eyes.
const coats = {
  cat: '#ffad55',
  dog: '#e49549',
  cow: '#fff9ee',
  sheep: '#fff6da',
  rabbit: '#fffbf2',
  horse: '#c87c46',
  pig: '#ff9ca2',
  donkey: '#a7a5ad',
  hamster: '#edaf73',
  squirrel: '#d9793f',
  hedgehog: '#efbf87',
  mouse: '#a7a4b9',
  lion: '#ffc352',
  tiger: '#ff9e37',
  panda: '#fffefa',
  bear: '#ac653d',
  monkey: '#aa6136',
  fox: '#fa7935',
  elephant: '#9ab3d5',
  giraffe: '#ffc24f',
  zebra: '#fffcf5',
  hippo: '#a898cf',
  rhino: '#909fad',
  camel: '#dfa256',
  kangaroo: '#db9756',
  koala: '#9fabb7',
  sloth: '#b98659',
  deer: '#d39553',
  leopard: '#ffbc48',
  gorilla: '#4b4a63',
  wolf: '#949aad',
  polar: '#fffbef',
  raccoon: '#90909b',
  redpanda: '#cf542e',
  otter: '#b4774b',
  seal: '#a0bbcf',
}
const is = (s) => s.split(' ').includes(n)
function spots(x, y, r, s = 1) {
  const col = coats[n]
  if (is('tiger zebra cat')) {
    many(5, (j) =>
      p(
        n === 'cat' ? '#d57439' : ink,
        x + (j - 2) * r * 0.35 - r * 0.12,
        y - r * s,
        [x + (j - 1.9) * r * 0.35, y - r * s * 0.04],
        [x + (j - 2) * r * 0.35 + r * 0.115, y - r * s],
      ),
    )
  } else if (is('giraffe deer leopard')) {
    many(18, (j) => {
      let a = ((j % 6) - 2.5) * r * 0.31,
        b = (Math.floor(j / 6) - 1) * s * r * 0.47
      e(
        x + a + S(j * 22) * 3,
        y + b + C(j * 5) * 7,
        r * (n === 'deer' ? 0.046 : 0.101),
        r * 0.103 * s,
        n === 'deer' ? cream : n === 'leopard' ? ink : '#bc6430',
        S(j),
      )
      if (n === 'leopard') e(x + a + S(j * 22) * 3, y + b + C(j * 5) * 7, r * 0.04, r * 0.041, col)
    })
  } else if (n === 'cow') {
    e(x - 67, y - 40, 48, 63, black, 0.7)
    e(x + 36, y + 47, 53, 41, black, -0.5)
    e(x + 92, y - 54, 30, 42, black)
  }
}
function head(x, y, r = 0, size = 1, mouth = 0, shut = false) {
  part(x, y, r, size, () => {
    const col = coats[n],
      dark = tone(col, -42),
      long = is('horse donkey zebra camel giraffe deer cow')
    if (n === 'lion') many(14, (_, a) => ball(77 * C(a), 69 * S(a), 43, 47, '#c2652c', a))
    for (let d of [-1, 1])
      part(
        d * (n === 'elephant' ? 87 : 61),
        -51,
        (0.08 * S(5 * q + d) + 0.03) * d,
        d,
        () => {
          if (is('cow giraffe deer')) {
            l('#965628', 12, -21, 2, [-11, -43])
            if (n === 'giraffe') ball(-11, -43, 11, 11, '#af5d2e')
            if (n === 'deer') {
              l('#95582c', 11, -11, -40, [-21, -75])
              l('#95582c', 9, -10, -41, [8, -52, 8, -66])
            }
          }
          if (n === 'seal') return
          if (n === 'elephant') {
            ball(18, 35, 70, 90, col, -0.3)
            e(23, 37, 48, 66, '#c18fa5', -0.4)
          } else if (is('rabbit donkey kangaroo')) {
            part(0, 6, 0.2 + S(q * 4) * 0.13, 1, () => {
              let len = n === 'rabbit' ? 68 : 51
              ball(0, -len * 0.86, 26, len, col)
              e(2, -len * 0.95, 12, len * 0.69, '#ff9da5')
            })
          } else if (is('cat fox wolf pig')) {
            let tilt = n === 'fox' ? -72 : -54
            p(col, -38, -3, [-12, tilt + 4, 25, tilt], [32, tilt + 10, 29, 33])
            p('#f78e83', -19, -9, [12, tilt + 19, 18, tilt + 18], [20, 2, 15, 12])
          } else if (is('dog sheep goat cow giraffe deer')) {
            ball(
              21,
              n === 'dog' ? 29 : 0,
              n === 'dog' ? 36 : 42,
              n === 'dog' ? 69 : 21,
              n === 'dog' ? '#995739' : n === 'sheep' ? '#a16d54' : col,
              n === 'dog' ? -0.39 : -0.38,
            )
          } else {
            let rad = n === 'mouse' ? 49 : n === 'koala' ? 43 : long ? 23 : 28
            ball(5, -3, rad, long ? 40 : rad, n === 'panda' ? ink : col, 0.38)
            e(
              6,
              -3,
              rad * 0.6,
              long ? 25 : rad * 0.62,
              is('panda gorilla') ? '#786372' : '#f5978e',
              0.32,
            )
          }
        },
        1,
      )
    if (n === 'sheep') many(11, (_, a) => ball(73 * C(a), 67 * S(a), 30, 31, cream))
    ball(0, 0, 91, 80, n === 'sheep' ? '#c68f68' : col)
    clip(() => {
      if (is('cat tiger leopard zebra giraffe')) spots(0, -48, 73, 0.73)
      if (n === 'cow') e(-52, -34, 51, 63, black, 0.23)
      if (is('fox wolf redpanda')) {
        p(
          cream,
          -104,
          -12,
          [-58, -11, -34, 2, 0, 31],
          [42, -1, 55, -9, 104, -11],
          [103, 90],
          [-110, 90],
        )
      }
      if (n === 'raccoon') e(0, 0, 98, 35, black)
      if (n === 'sloth' || n === 'monkey') {
        for (let d of [-1, 1]) e(33 * d, 7, 43, 56, cream, 0.3 * d)
        e(0, 28, 62, 42, cream)
      }
      if (is('panda sloth redpanda'))
        for (let d of [-1, 1])
          e(39 * d, -3, 24, 35, n === 'redpanda' ? cream : n === 'sloth' ? '#98684c' : ink, 0.64 * d)
      if (is('wolf fox pig')) e(0, -70, 16, 40, cream)
    })
    if (is('horse donkey zebra'))
      p(
        n === 'zebra' ? ink : '#76412f',
        -41,
        -63,
        [-30, -105, 18, -87, 42, -67],
        [32, -41, 2, -33, -10, -37],
        [-1, -46],
        [-22, -45, -41, -63],
      )
    if (n === 'hamster') for (let d of [-1, 1]) ball(60 * d, 34, 37 + 17 * wave(3, d), 37, cream)
    for (let d of [-1, 1]) {
      if (is('panda raccoon gorilla sloth') || (n === 'cow' && d < 0)) e(39 * d, -3, 16, 18, white)
      eye(39 * d, -3, 12, shut)
      cheeks(d * 60, 19, 14)
    }
    if (n === 'elephant') return
    if (is('hippo rhino pig') || long) {
      if (n === 'hippo') e(0, 54, 76, 15 + 43 * mouth, '#923e57')
      let sy = n === 'pig' ? 29 : 44
      ball(
        0,
        sy,
        n === 'pig' ? 35 : n === 'hippo' ? 86 : 61,
        32 + 5 * mouth,
        n === 'pig' || n === 'cow' ? '#f7798b' : n === 'hippo' ? '#c3a1cd' : cream,
      )
      for (let d of [-1, 1]) e(18 * d, sy - 5, 5.3, 8.8, '#783f43')
      if (n === 'rhino') p('#ffefc9', -20, 23, [9, -4, 15, -48], [32, 4, 23, 29], [0, 39, -20, 23])
      if (n === 'pig') l(ink, 4, -9, 63, [0, 69, 9, 63])
      else if (n !== 'hippo') l(ink, 4, -14, 56, [2, 69, 16, 56])
      if (n === 'hippo') for (let d of [-1, 1]) e(38 * d, 73 + mouth * 5, 10, 12, white)
      return
    }
    if (n === 'koala') {
      ball(0, 15, 23, 35, ink)
      return
    }
    if (is('cat tiger lion fox leopard mouse otter hamster rabbit')) {
      for (let d of [-1, 1]) {
        e(17 * d, 31, 26, 23, cream)
        if (!is('rabbit hamster fox'))
          many(3, (j) =>
            l('#684649', 2.7, d * 58, 25 + j * 7, [
              d * 92,
              20 + j * 12,
              d * (122 - j * 3),
              12 + j * 16 + S(9 * q) * 3,
            ]),
          )
      }
    } else e(0, 30, 43, 31, n === 'gorilla' ? '#a58a82' : cream)
    if (mouth > 0.03) {
      e(0, 41, 17, mouth * 15 + 4, '#69343c')
      e(0, 45 + mouth * 7, 11, 4 + mouth * 6, '#ff8993')
    }
    if (!is('monkey sloth')) {
      ball(0, 17, n === 'gorilla' ? 23 : 14, 10, is('mouse cat rabbit hamster') ? '#e2737d' : ink)
      l(ink, 3.4, 0, 25, [0, 32])
      l(ink, 3.4, -19, 33, [-9, 43, 0, 32], [9, 43, 19, 33])
    } else l(ink, 4, -18, 27, [0, 46, 18, 27])
  })
}
function tail(col) {
  part(-102, -9, -0.28 + 0.41 * S(q * (n === 'dog' ? 8 : 3)), 1, () => {
    if (is('squirrel fox wolf redpanda raccoon dog')) {
      let b = n === 'dog' ? 31 : 62
      ball(-42, -44, b, b * 1.77, col, -0.63)
      clip(() => {
        if (is('redpanda raccoon'))
          many(4, (j) =>
            l(n === 'redpanda' ? cream : ink, 18, -160 + j * 33, -42 + j * 28, [
              -39 + j * 35,
              -161 + j * 36,
            ]),
          )
        else e(-98, -114, b, b * 0.67, n === 'squirrel' ? '#9d5537' : cream, -0.5)
      })
    } else if (n === 'pig')
      l(col, 10, 0, 0, [-62, -17, -31, -65, -22, -33], [-15, -4, -66, -17, -57, -51])
    else if (is('horse donkey zebra')) {
      many(4, (j) =>
        l(n === 'horse' ? '#793c32' : black, 16, 0, -23, [
          -50,
          -43,
          -62,
          24,
          -93 - j * 10,
          74 - j * 12,
        ]),
      )
    } else if (n === 'rabbit' || n === 'deer') ball(-7, 0, 32, 32, white)
    else if (!is('bear polar sheep hippo rhino gorilla koala panda')) {
      let w = is('mouse') ? 8 : is('lion cow elephant giraffe camel') ? 12 : 23
      l(col, w, 0, 0, [-117, 69, -113, -80, -70, -72])
      if (w === 12) ball(-70, -72, 15, 23, '#73432b')
    }
  })
}
function paw(x, y, w, col) {
  ball(x, y, w, w * 0.79, col)
  many(2, (j) =>
    l('#76474047', 2.5, x + (j - 0.5) * w * 0.57, y + w * 0.42, [
      x + (j - 0.5) * w * 0.58,
      y + w * 0.68,
    ]),
  )
}
function snack(x, y, k = 1) {
  part(x, y, 0, k, () => {
    ball(0, 0, 18, 22, '#ae6530')
    e(0, -12, 21, 11, '#714029')
    l('#76522b', 6, 0, -19, [6, -28])
  })
}
function sitter() {
  const col = coats[n],
    bear = n === 'panda',
    limb = bear ? ink : col,
    k = wave(4),
    w = wave(8)
  let y = 302 + 4 * S(q * 3),
    climb = is('koala sloth'),
    leap = n === 'squirrel'
  let x = 400
  if (climb) {
    if (n === 'sloth') {
      branch(0, 109, 820)
      x = 380 - 80 * C(q)
      y = 244
    } else {
      branch(114, 400, 680)
      l('#985639', 77, 490, 520, [560, 0])
      twig(521, 150, 0.63, 161)
      x = 396
      y = 293
    }
  } else if (leap) {
    branch(-40, 390, 401)
    branch(468, 390, 470)
    x = 400 - 154 * C(q * 2)
    y = 294 - 74 * A(S(q * 2))
  } else {
    shadow()
    if (n === 'mouse') {
      ball(565, 382, 38, 19, '#ffe558')
      x += 83 * S(q)
    }
  }
  const roll = n === 'hedgehog' ? range(0.18, 0.38, 0.72, 0.92) : 0
  part(x, y, n === 'sloth' ? PI + 0.04 * S(q * 3) : 0, leap ? 0.79 : 1, () => {
    if (is('squirrel raccoon mouse cat redpanda')) tail(col)
    if (n === 'hedgehog')
      many(32, (j, a) =>
        part(0, -27, a, 1, () =>
          p(j % 2 ? '#985038' : '#783e32', -31, -103, [0, -168 - 14 * S(j)], [32, -103]),
        ),
      )
    ball(0, 0, 114, 103, n === 'hedgehog' ? '#985038' : bear ? white : col)
    if (!bear) e(0, 15, 72, 79, cream)
    for (let d of [-1, 1]) paw(76 * d, 85 + 5 * S(q * 3 + d), 40, limb)
    let open = is('hamster panda otter') ? w : 0
    let nod = n === 'cat' ? k * 15 : n === 'koala' ? 10 * wave(1) : 0
    head(0, -101 + nod, 0.06 * S(q * 3), 1.27, open, n === 'koala' && wave(1) < 0.6)
    if (bear) {
      part(8, -14, 0.88 + 0.09 * S(q * 4), 1, () => {
        l('#569e43', 27, 0, -61, [0, 138])
        many(4, (j) => l('#badb54', 8, -11, -36 + j * 46, [11, -36 + j * 46]))
        twig(0, 61, 0.65, 81)
      })
    }
    if (is('hamster raccoon mouse')) snack(3, 17 - 42 * k, 1.3)
    if (n === 'koala') {
      l('#905139', 64, 97, 108, [126, -117])
      twig(103, -31, -0.99, 83)
    }
    for (let d of [-1, 1]) {
      let X = d * 64,
        Y = 8
      if (n === 'cat' && d === 1) {
        X = 13
        Y = -24 - 13 * k
        e(8, -45 + 15 * k, 11, 15 + 9 * k, pink)
      }
      if (n === 'gorilla') {
        X = d * 35
        Y = -30 + 27 * S(q * 9 + d * 1.5)
      }
      if (n === 'koala') {
        X = 98
        Y = d * 39
      }
      if (n === 'sloth') {
        X = d * 91 + 19 * S(q * 3 + d)
        Y = 129
      }
      if (is('hamster raccoon mouse')) {
        X = d * 32
        Y = 17 - 42 * k
      }
      if (bear) {
        X = d * 45
        Y = -11 - d * 39
      }
      l(tone(limb, -16), 54, 88 * d, -18, [d * 100, 59, X, Y])
      paw(X, Y, 31, limb)
    }
    if (roll > 0)
      part(0, -29, q * 1.4, roll, () => {
        ball(0, 0, 148, 148, '#814632')
        many(56, (j, a) => {
          let r = 139 * (1 - (j % 4) * 0.22)
          part(r * C(a), r * S(a), a + PI / 2, 1, () =>
            p(j % 3 ? '#af6a3f' : '#e49d65', -16, 7, [0, -31], [17, 9]),
          )
        })
      })
  })
}

function land() {
  let col = coats[n],
    walk = is('sheep horse zebra deer tiger camel rhino donkey wolf'),
    jump = is('rabbit kangaroo'),
    treeRun = is('leopard redpanda'),
    high = n === 'giraffe',
    call = is('wolf lion'),
    dig = is('pig cow bear dog')
  let stride = q * (is('horse deer rabbit') ? 6 : 4),
    beat = wave(3),
    a = wave(2),
    u = range(0.16, 0.31, 0.65, 0.86),
    fast = wave(6)
  if (n === 'monkey') {
    branch(-9, 54, 821)
    part(407, 69, 0.57 * S(2 * q), 1, () => {
      tailMonkey()
      l(col, 38, 0, 1, [51, 70, 12, 170])
      paw(2, 0, 27, '#e9b07d')
      ball(0, 211, 82, 98, col)
      e(0, 220, 52, 68, '#ffc895')
      for (let d of [-1, 1]) {
        l(col, 44, 34 * d, 265, [115 * d, 293 + 40 * d * S(4 * q)])
        paw(116 * d, 293 + 40 * d * S(4 * q), 30, '#f6c890')
      }
      l(col, 38, 56, 165, [110, 143, 128, 54 + 46 * S(q * 4)])
      paw(128, 54 + 46 * S(q * 4), 23, '#e9b07d')
      head(-26, 126, -0.21, 1.01, beat)
    })
    return
  }
  function tailMonkey() {
    l('#8a4932', 20, -19, 245, [-212, 356, -208, 119, -111, 213], [-88, 255, -143, 259, -145, 236])
  }
  if (n === 'hippo') {
    ball(338, 327, 186, 105, col)
    head(452, 215 + 34 * S(2 * q), 0, 1.46, a)
    rect(0, 346, 800, 90, grad('#44c4ce', '#2b99c8', 346, 436))
    surface(415, 347, 223)
    return
  }
  let x = walk ? 381 - 104 * C(q) : jump ? 385 - 109 * C(q * 2) : 375
  let y = 298 + (walk ? 6 * S(stride * 2) : 5 * S(q * 3)),
    s = high ? 0.83 : 1,
    r = 0
  if (jump) y -= 65 * A(S(4 * q))
  if (treeRun) {
    l('#925739', 109, 636, 493, [501, 35])
    twig(545, 150, 0.74, 140)
    branch(377, 72, 432)
    x = 462 - 42 * u
    y = 330 - u * 126
    r = -1.12
    s = 0.76
  } else if (high) {
    tree(733, 381, 1.6)
    twig(615, 138, -1.37, 118)
    x = 339
    y = 310
  } else shadow(x, 410, jump ? 123 + 34 * C(8 * q) : 167)
  if (is('sheep wolf zebra'))
    for (let d of [-1, 1])
      part(380 + d * 230 + 52 * S(q), 261, 0, 0.46, () => {
        many(4, (j) =>
          l(col, 29, j < 2 ? -70 : 70, 29, [(j < 2 ? -70 : 70) + 19 * S(stride + j * 3), 100]),
        )
        ball(0, 0, 134, 80, col)
        clip(() => spots(0, 0, 129, 0.71))
        head(103, -63, 0.1, 1)
      })
  if (n === 'cow')
    many(9, (j) =>
      leaf(501 + j * 18, 406, 34 + (j % 4) * 10, 0.57 * S(j), j % 2 ? '#74af36' : '#559735'),
    )
  if (is('pig bear')) {
    ball(573, 396, 121, 24, '#bd7f4f')
    snack(612, 374, 0.85)
    many(12, (j) => {
      let f = (t * 3 + j * 0.317) % 1
      ball(484 + f * 196, 393 - S(f * PI) * (36 + 12 * (j % 5)), 8, 7, '#9b5e3d')
    })
  }
  if (n === 'dog') {
    flower(621, 349, 27, '#ff6781')
    l('#6eab3e', 6, 620, 373, [607, 406])
    many(3, (j) => {
      let f = (t * 3 + j / 3) % 1
      fade(S(f * PI), () =>
        l('#fffedf', 4, 612 + S(8 * f) * 7, 322 - 53 * f, [627 - 18 * f, 300 - 60 * f]),
      )
    })
  }
  if (n === 'elephant') {
    e(624, 403, 158, 48, '#48c4d9')
    surface(629, 402, 104)
  }
  if (n === 'camel') many(3, (j) => e(260 + 147 * j, 427, 15, 7, '#d89151'))
  part(x, y, r, s, () => {
    let hoof = is('donkey deer giraffe zebra cow horse sheep camel pig'),
      z = jump ? 0.86 : 1
    function legs(far) {
      for (let d of [-1, 1]) {
        let ang = stride + (d > 0 ? PI : 0) + (far ? PI : 0),
          v = walk || treeRun ? S(ang) : jump ? S(q * 8) : 0
        let dx = d * 76,
          dy = (high ? 130 : 99) - (walk || treeRun ? M(0, 23 * C(ang)) : 0)
        if (n === 'bear' && d === 1) {
          dx += 58 + 28 * S(q * 8)
          dy -= 35 * wave(8, far ? PI : 0)
        }
        let footX = dx + 31 * v,
          limb = far ? tone(col, -35) : col
        let w = high || is('horse donkey zebra deer') ? 32 : 47
        l(limb, w, 76 * d, 18, [dx + (d < 0 ? -11 : 6) + v * 12, 63, footX, dy])
        if (jump && d < 0) ball(-77, 31, 58, 57, limb)
        if (hoof) l('#583e42', w * 0.69, footX - 6, dy, [footX + 14, dy])
        else paw(footX + 5, dy, w * 0.61, limb)
      }
    }
    tail(col)
    legs(true)
    if (n === 'camel') for (let d of [-1, 1]) ball(50 * d, -62, 52, 70, col)
    if (n === 'sheep') many(14, (_, a) => ball(114 * C(a), 70 * S(a), 39, 38, cream))
    ball(0, 0, 136, 89 * z, col)
    clip(() => spots(0, 0, 137, 0.71))
    if (n === 'kangaroo') {
      l(col, 44, -72, 21, [-101, 50, -206, 93, -237, 82])
      head(-11, -53 + 44 * (1 - a), 0, 0.52)
      p('#ffcea1', -74, -21, [0, -1, 69, -21], [60, 96, -53, 96, -74, -21])
    }
    legs(false)
    let hx = 118,
      hy = -78 + 6 * S(q * 3),
      rot = 0.06 * S(q * 3)
    if (high) {
      hy = -244 + 12 * S(q * 3)
      hx = 163 + 41 * beat
      l(col, 62, 79, -19, [91, -134, hx, hy])
      many(5, (j) => e(89 + j * 12, -59 - j * 35, 14, 11, '#bd6d38', -0.48))
    }
    if (dig) {
      hx += 26
      hy += 107 * a
      rot = 0.44 * a
    }
    if (n === 'horse') {
      hy -= 28
      rot += 0.18 * S(q * 7)
      l(col, 87, 75, -32, [105, -105])
      many(6, (j) => e(58 - 10 * j, -151 + j * 16 + 11 * S(q * 7 + j * 0.4), 54, 18, '#713e35', -0.15))
    }
    if (call) {
      hy -= 41 * u
      rot -= 0.39 * u
      if (u > 0.4) sound(225, -134)
    }
    if (n === 'fox') rot += 0.32 * S(q * 2)
    if (n === 'donkey') hy += 8 * S(stride)
    if (treeRun) rot = 0.7
    head(hx, hy, rot, jump ? 0.83 : high ? 0.92 : 1.05, call ? u * wave(4) : dig ? fast * 0.45 : 0)
    if (n === 'elephant') {
      const lift = range(0.23, 0.45, 0.67, 0.9),
        tx = 240 - 173 * lift,
        ty = 98 - 309 * lift
      const trunk = [hx, hy + 27, [hx + 4, 145 - 110 * lift, 272, -45 - 203 * lift, tx, ty]]
      l('#748db4', 48, ...trunk)
      l(col, 38, ...trunk)
      e(tx, ty, 22, 9, '#7583ac', lift * 0.62)
      if (lift > 0.99)
        many(28, (j) => {
          let f = (t * 5 + j / 28) % 1
          ball(
            tx - f * (136 + (j % 5) * 23),
            ty - f * 87 + (198 + (j % 3) * 17) * f * f,
            5,
            9,
            '#65dcff',
            -0.68,
          )
        })
    }
  })
}
function avian() {
  const water = is('duck swan goose flamingo'),
    fly = is('eagle swallow'),
    peck = is('sparrow chick pigeon'),
    perch = is('toucan parrot magpie owl woodpecker')
  const col = {
    duck: '#ffdb4d',
    goose: '#fcf8e8',
    swan: '#fffdfa',
    flamingo: '#ff8291',
    chick: '#ffe456',
    rooster: '#ff9235',
    parrot: '#5ac486',
    pigeon: '#93a5bf',
    penguin: '#324466',
    peacock: '#228da8',
    magpie: '#344362',
    eagle: '#885334',
    sparrow: '#b07347',
    woodpecker: '#485162',
    swallow: '#354469',
    ostrich: '#3d3442',
    toucan: '#323752',
    owl: '#af6940',
  }[n]
  const k = wave(4),
    a = wave(2),
    u = range(0.1, 0.32, 0.63, 0.9),
    m = q * (fly ? 6 : 4)
  let x = water ? 351 - 107 * C(q) : peck ? 351 - 66 * C(q) : 378,
    y = water ? 280 + 9 * S(q * 3) : 296
  if (n === 'owl') {
    branch(-15, 345, 496)
    let hunt = range(0.14, 0.45, 0.61, 0.91)
    part(632 - 93 * hunt, 407, 0, 0.31, () => {
      let old = n
      n = 'mouse'
      head(0, 0)
      n = old
    })
    part(287 + 172 * hunt, 226 - 49 * S(hunt * PI) + 98 * hunt, 0.22 * hunt, 0.95, () => {
      ball(0, 0, 89, 109, col)
      for (let d of [-1, 1]) {
        e(59 * d, 104, 21, 12, gold)
        part(d * 70, -29, d * (-0.24 + 1.44 * hunt + 0.4 * hunt * S(q * 11)), 1, () => {
          many(4, (j) => ball(d * j * 14, 43, 17, 74 - j * 7, '#7d472f', -d * j * 0.14))
        })
      }
      ball(0, -50, 121, 97, col)
      for (let d of [-1, 1]) {
        p(col, 44 * d, -115, [111 * d, -157], [105 * d, -67])
        e(49 * d, -54, 55, 59, cream)
        e(49 * d, -54, 42, 42, gold)
        eye(d * 49, -54, 28)
      }
      p(orange, -16, -31, [16, -31], [0, -3])
    })
    return
  }
  if (n === 'peacock') {
    shadow()
    const spread = range(0.04, 0.36, 0.69, 0.96)
    part(400, 350, 0, 0.95, () => {
      many(23, (j, b) =>
        part(0, 0, (j - 11) * (0.019 + spread * 0.119), 1, () => {
          const len = 310 + 13 * C(j * 2.5)
          ball(0, -len * 0.53, 26, len * 0.55, j % 2 ? '#129780' : '#24bc88')
          l('#a6dc77', 3, 0, 0, [0, -len])
          e(0, -len, 25, 34, '#ffcb56')
          e(0, -len, 21, 28, '#22aeaa')
          e(0, -len, 14, 22, '#1359a5')
          e(0, -len + 4, 10, 14, '#382d65')
        }),
      )
      for (let d of [-1, 1]) l('#ca792f', 10, 23 * d, 13, [29 * d, 62], [29 * d + 14, 63])
      ball(0, -12, 75, 70, col)
      l('#1881b9', 55, 0, -32, [18, -91, -6, -119])
      many(3, (j) => {
        l('#138897', 5, -6, -146, [j * 24 - 30, -187])
        e(j * 24 - 30, -187, 9, 11, col)
      })
      ball(-5, -120, 49, 45, '#157ab3')
      e(7, -126, 19, 18, white)
      eye(9, -126, 10)
      p(gold, 34, -122, [74, -106], [38, -101])
    })
    return
  }
  if (perch) {
    branch(-15, 390, 677)
    y = 276
  }
  if (n === 'woodpecker') {
    l('#8b5438', 120, 648, 509, [668, -10])
    many(6, (j) => l('#c48554', 10, 623 + 13 * (j % 3), j * 91, [640 + 14 * (j % 3), j * 91 + 41]))
    x = 360
  }
  if (n === 'toucan') {
    twig(782, 80, -1.53, 195)
    ball(630 - 6 * a, 126 + 100 * a, 17, 19, '#ef5346')
  }
  if (n === 'magpie') {
    for (let j = 0; j < 10; j++) e(523, 350 - j * 4, 83, 9, j % 2 ? '#8b4d2b' : '#c68949', 0.18 * S(j))
  }
  if (n === 'magpie') {
    y += 25 * a
    x += 27 * a
  }
  if (n === 'ostrich') {
    x = 391 - 178 * C(q)
    y = 247 + 9 * S(q * 18)
  }
  if (n === 'flamingo') {
    x = 374
    y = 192
  }
  if (fly) {
    x = 391 + 155 * S(q)
    y = 234 - 85 * C(q)
    if (n === 'swallow') bug(x + 184 + 65 * C(q * 3), y - 53 + 26 * S(q * 3), 0.7)
  }
  if (n === 'penguin') {
    x = 352 - 163 * C(q)
    y = 206 + 109 * u
    e(142, 338, 193, 48, '#daffff')
    surface(430, 354, 182)
  }
  if (n === 'sparrow') y -= 43 * A(S(m))
  if (peck && n !== 'pigeon')
    many(14, (j) => e(435 + (166 * j) / 13, 409 + 17 * S(j), 9, 4, '#c48026', j))
  if (!fly && !water && !perch && n !== 'penguin') shadow(x, 415)
  if (water) surface(x, 341, 181)
  part(
    x,
    y,
    n === 'penguin' ? 0.17 * S(5 * q) + 1.03 * u : fly ? 0.18 * S(2 * q) : 0,
    n === 'ostrich' ? 0.84 : n === 'penguin' ? 0.93 : 1,
    () => {
      let tall = is('flamingo swan ostrich goose'),
        bent = peck && n !== 'pigeon' ? pow(k, 2) : 0
      let hx = 81 + 44 * bent,
        hy = -79 + 128 * bent,
        r = bent * 0.92
      if (is('woodpecker')) {
        hx += 66 * pow(wave(12), 2)
        hy += 9 * S(m)
      }
      if (n === 'pigeon') {
        hx += 27 * S(m)
        hy += 12 * C(m)
      }
      if (tall) {
        hx = 92 + 14 * S(m)
        hy = n === 'flamingo' ? -105 : n === 'ostrich' ? -181 : -152 + 16 * S(m)
      }
      if (n === 'rooster') r = -0.51 * wave(2)
      if (n === 'penguin') {
        hx = 22
        hy = -87
      }
      if (n === 'toucan') {
        hx += 20 * a
        hy -= 53 * (1 - a)
        l(col, 75, 59, 0, [hx, hy])
      }
      if (!fly) {
        for (let d of [-1, 1]) {
          const len = n === 'flamingo' ? 154 : n === 'ostrich' ? 195 : 110
          let g = n === 'ostrich' ? q * 10 : m
          let foot = d * 39 + (peck || is('penguin ostrich') ? 31 * S(g) * d : 0),
            bottom = len - (peck || is('penguin ostrich') ? 23 * M(0, d * C(g)) : 0)
          if (n === 'flamingo' && d > 0) {
            foot = -6
            bottom = 141 - 94 * u
          }
          const clr = n === 'flamingo' ? '#e25262' : '#ea8a27'
          if (water && n !== 'flamingo') {
            foot = d * 30 + 49 * S(m) * d
            bottom = 93 + 16 * C(m) * d
          }
          l(
            clr,
            13,
            d * 30,
            29,
            [d * 36 + (n === 'flamingo' && d > 0 ? 49 * u : 0), len * 0.68],
            [foot, bottom],
          )
          l(clr, 15, foot - 2, bottom, [foot + 28, bottom + 1])
        }
      }
      if (n === 'rooster')
        many(5, (j) =>
          l(j % 2 ? '#136561' : '#298787', 26, -60, 2, [
            -119,
            -182 + 27 * j,
            -224,
            -115,
            -203 - j * 8,
            12 + j * 13,
          ]),
        )
      else if (n !== 'penguin')
        for (let d of [-1, 1])
          e(
            -111,
            d * 13 - 16,
            is('magpie swallow') ? 111 : 78,
            n === 'swallow' ? 11 : 23,
            col,
            0.23 + d * (n === 'swallow' ? 0.39 : 0.15),
          )
      if (n === 'penguin') e(0, 9, 95, 114, col)
      ball(0, 9, 123, n === 'penguin' ? 101 : 84, col)
      if (is('penguin swallow rooster sparrow magpie toucan')) e(32, 26, 75, 72, cream)
      if (tall || peck || n === 'woodpecker')
        l(n === 'ostrich' ? '#e5b792' : col, tall ? 45 : 69, 65, -10, [116, -50, 1, hy + 8, hx, hy])

      if (is('rooster woodpecker'))
        many(3, (j) => e(hx - 57 + 27 * j, hy - 51, 17, 28 + j * 5, '#ea473c', -0.3))
      if (n === 'rooster') {
        e(hx + 48, hy + 39, 19, 35, '#e74744')
        if (a > 0.45) sound(hx + 109, hy - 39)
      }
      part(hx, hy, r, 1, () => {
        if (n === 'chick') many(3, (j) => e(-8 - 10 * j, -64, 7, 21, col, -0.5 * j))
        let shade = n === 'eagle' ? white : n === 'ostrich' ? '#e6b692' : col
        ball(0, 0, tall ? 55 : 74, tall ? 50 : 67, shade)
        if (n === 'pigeon') e(-37, 42, 29, 11, '#56b9a6', 0.64)
        if (n === 'sparrow' || n === 'woodpecker') e(5, 8, 48, 28, cream)
        if (n === 'penguin') e(9, 9, 53, 47, white)
        eye(12, -9, 12)
        cheeks(-14, 14, 16)
        const beak = n === 'toucan' ? 118 : n === 'woodpecker' ? 103 : n === 'duck' ? 62 : 42
        let bX = tall ? 38 : 56
        if (n === 'toucan') {
          p(gold, 48, -27, [163, -57, 201, -11, 165, 43], [148, 15, 112, 35, 52, 17])
          e(111, -13, 47, 12, orange)
          e(166, 12, 13, 27, ink)
        } else if (n === 'parrot') {
          p('#ed603a', 51, -20, [128, -18, 101, 42], [83, 9, 57, 24])
          if (a > 0.57) sound(131, 8, 0.8)
        } else if (water && n !== 'flamingo') {
          ball(bX + beak * 0.4, 11, beak * 0.75, 21, orange)
          l('#b55225', 3, bX, 15, [bX + beak * 0.6, 19, bX + beak, 11])
        } else {
          p(gold, bX, -5, [bX + beak, 10], [bX, 15])
          p(orange, bX, 15, [bX + beak, 11 + wave(9) * (is('chick rooster') ? 13 : 0)], [bX, 29])
        }
        if (n === 'magpie') l('#85542e', 6, 88, 16, [141, 91 + 31 * k])
      })
      part(
        -17,
        6,
        fly ? 0.9 + S(5 * q) * 0.74 : n === 'penguin' ? 0.2 * S(6 * q) - 1.2 : 0.1 * S(m),
        1,
        () => {
          const wing = n === 'parrot' ? '#279f97' : tone(col, -29)
          if (fly) many(6, (j) => e(-97 - 11 * j, -30 + j * 11, 106, 18, wing, 0.7 - j * 0.1))
          ball(-35, -3, 89, 44, wing, -0.08)
          many(3, (j) => e(-78 + j * 23, 2 + j * 4, 19, 7, '#ffffff54', -0.21))
        },
      )
    },
  )
  if (n === 'penguin') {
    fade(u * 0.54, () => rect(0, 324, 800, 176, grad('#63d6f4', '#2e8ac1', 324, 500)))
    surface(x, 322, 118)
  }
  if (water && n !== 'flamingo') {
    fade(0.55, () => rect(0, 342, 800, 82, grad('#45c5d1', '#2d9ac8', 342, 430)))
    surface(x, 346, 148)
  }
}

function fish(x, y, r = 0, size = 1, kind = 'fish') {
  let big = ['whale', 'shark', 'dolphin'].includes(kind),
    clown = kind === 'clownfish',
    goldie = kind === 'goldfish',
    whale = kind === 'whale',
    shark = kind === 'shark',
    dolphin = kind === 'dolphin'
  let col = clown
    ? '#ff7021'
    : goldie
      ? '#ff993b'
      : whale
        ? '#4380b4'
        : shark
          ? '#6d98b4'
          : dolphin
            ? '#6eb9da'
            : '#fad354'
  part(x, y, r, size, () => {
    const wag = S(q * 6),
      h = whale ? 104 : big ? 72 : 86
    part(-118, 0, 0.23 * wag, 1, () => {
      if (big) {
        p(
          col,
          -97,
          -102,
          [-33, -98, -17, -51, 0, -30],
          [31, -30],
          [31, 30],
          [2, 30],
          [-15, 67, -63, 98, -110, 81],
          [-99, 49, -88, 19, -62, 0],
          [-86, -32, -98, -61, -97, -102],
        )
      } else
        for (let d of [-1, 1]) {
          ball(-33, d * 37, 42, goldie ? 88 : 68, col, -d * 0.52)
          l('#ffddb387', 4, -17, d * 15, [-57, d * 50])
        }
    })
    if (big && !whale)
      p(tone(col, -19), -102, -38, [-36, -69, -64, -123, -73, -133], [5, -113, 14, -64, 21, -39])
    if (!big) ball(-28, -72, 63, 32, tone(col, -20), -0.08)
    ball(1, 0, 158, h, col)
    clip(() => {
      if (clown) {
        for (let j of [-89, 17]) {
          let pts = [j, -101, [j - 43, -30, j + 20, 26, j, 103]]
          l(ink, 54, ...pts)
          l(white, 38, ...pts)
        }
      }
      if (big || goldie) e(35, h + 20, 163, h * 0.69, whale ? '#bde4e9' : '#fff4cd', -0.12)
      if (whale) many(9, (j) => l('#8bc7d6', 4, -46 + j * 19, 56, [j * 17 - 60, 85, j * 16 - 38, 110]))
    })
    if (dolphin) e(148, 14, 55, 19, col, -0.12)
    eye(96, -18, 13)
    cheeks(74, 2, 17)
    if (shark) {
      const a = range(0.12, 0.34, 0.77, 0.95)
      part(112, 27, 0, 0.8 + a * 0.39, () => {
        e(0, 0, 61, 14 + 21 * a, '#a14355')
        clip(() => {
          many(7, (j) => {
            let y = -11 - 20 * a,
              x = j * 16 - 45
            if (j !== 3) p(white, x - 7, y, [x + 7, y], [x, y + 18])
            else {
              let b = range(0.55, 0.75, 0.96, 1)
              p(white, x - 7, y - 17 * (1 - b), [x + 7, y - 17 * (1 - b)], [x, y + 18 * b])
            }
            p(cream, x - 7, -y, [x + 7, -y], [x, -y - 14])
          })
        })
      })
      fade(range(0.17, 0.21, 0.43, 0.55), () => {
        let y = 14 + 173 * ease(0.18, 0.52)
        p(white, 105, y, [125, y], [115, y + 22])
      })
    } else l(ink, 4, 104, 16, [121, 34, 144, 13])
    ball(-13, 34, 53, 24, tone(col, -25), -0.4 + wag * 0.19)
    e(9, -h * 0.73, 38, 7, '#ffffff4c', -0.06)
  })
}
function marine() {
  const a = wave(2),
    b = wave(4),
    x = 375 - 108 * C(q),
    y = 238 + 33 * S(2 * q)
  if (n === 'whale' || n === 'dolphin') {
    let leap = range(0.14, 0.42, 0.55, 0.87),
      wh = n === 'whale'
    if (!wh) fish(558 + 63 * S(2 * q), 303 - 101 * wave(2), S(4 * q) * 0.4, 0.49, 'dolphin')
    const h = wh ? 349 - 114 * leap : 352 - 202 * leap
    fish(wh ? 391 : x, h, -0.82 * S((t - 0.01) * T) * (wh ? 0.28 : 1), wh ? 1.32 : 0.88, n)
    fade(0.64, () => rect(0, 321, 800, 179, grad('#54d9d7', '#2486c4', 321, 500)))
    surface(x, 321, 183)
    if (wh)
      fade(range(0.335, 0.43, 0.54, 0.73), () => {
        let z = range(0.36, 0.47, 0.52, 0.704)
        many(18, (j) => {
          const d = j % 2 ? 1 : -1,
            k = (j / 18 + t * 4) % 1
          e(
            392 + 77 * k * k * d,
            99 - z * (244 * k - 210 * k * k) + 30 * (1 - z),
            5,
            10,
            '#f8ffff',
            k * d,
          )
        })
        l('#eeffff', 9, 392, 110, [391, 112 - 74 * z])
      })
    else
      many(18, (j) => {
        let f = (t * 2 + j * 0.16) % 1
        fade(A(S(q)), () =>
          ball(x + (j % 2 ? -1 : 1) * (131 + 82 * f), 323 - 84 * S(f * PI), 4, 9, '#c3f8ff', f - 0.5),
        )
      })
    return
  }
  if (is('seal otter polar')) {
    const col = coats[n],
      polar = n === 'polar'
    if (polar) {
      e(65, 279, 123, 33, white)
      e(716, 305, 108, 35, white)
    }
    if (n === 'otter') fish(x + 154 + 98 * (1 - a), y + 55, 0, 0.24)
    part(x, polar ? 280 : y, 0.12 * S(2 * q), 1, () => {
      many(2, (j) => ball(-144, 24, 76, 24, col, (j - 0.5) * 0.68 + 0.26 * S(q * 5)))
      ball(0, 10, 159, 78, col)
      e(49, 38, 92, 44, cream)
      head(111, -41, 0.04 * S(q * 3), 0.96)
      part(21, 23, 0.48 * S(q * 5), 1, () => ball(-44, 17, 76, 27, tone(col, -23), -0.36))
      if (n === 'otter') {
        l(col, 32, 53, 51, [92, 100, 139 + 17 * a, 49])
        paw(144 + 16 * a, 49, 19, col)
      }
    })
    if (polar) {
      fade(0.72, () => rect(0, 312, 800, 188, grad('#72d8f1', '#228bd2', 312, 500)))
      surface(x, 312, 179)
    }
    return
  }
  if (is('goldfish clownfish shark')) {
    fish(x, y, S(q * 2) * 0.14, n === 'shark' ? 1.27 : 1, n)
    if (n === 'clownfish')
      many(16, (j) => {
        let h = 311 + 67 * S(j * 36)
        let xx = 175 + 17 * j
        let u = 24 * S(q * 3 + j)
        l(j % 2 ? '#ee658f' : '#f086b8', 22, xx, 447, [xx + 12, 407, xx - 30, 338, xx + u, h])
        e(xx + u, h, 13, 13, '#ffb8bb')
      })
    return
  }
  if (n === 'seahorse') {
    let z = wave()
    l('#66bd62', 15, 381, 449, [410, 338, 329, 275, 366, 202])
    leaf(373, 243, 55, 0.55)
    many(4, (j) =>
      l(j % 2 ? '#399645' : '#8cc745', 23, 235 + 38 * j, 457, [
        274,
        295,
        163 + j * 80,
        320,
        236 + 51 * j + S(q + j) * 19,
        176 + j * 15,
      ]),
    )
    part(480 + 43 * z, 218 - 77 * z, 0, 1, () => {
      l('#eb7e39', 30, -24, 48, [-17, 167, -148, 87, -136, 158], [-110, 222, -50, 141, -108, 137])
      many(7, (j) => e(-45, -40 + j * 24, 18, 17, '#fb8330'))
      ball(-7, 21, 54, 94, '#ffb946')
      e(19, 34, 26, 56, cream)
      ball(-72, 23, 18, 42, '#ffe880', S(17 * q) * 0.52)
      ball(0, -66, 62, 57, '#ffbf4a')
      l('#ffc347', 35, 33, -47, [94, -26])
      e(97, -27, 11, 23, '#ff8e42', -0.13)
      eye(20, -72, 12)
      cheeks(4, -48, 13)
    })
    return
  }
  if (is('crab lobster')) {
    let crab = n === 'crab'
    part(410 - 158 * C(q * 2), 334 + 9 * S(q * 8), 0, 1, () => {
      for (let d of [-1, 1]) {
        many(4, (j) => {
          let X = d * (93 + 30 * j),
            h = 23 * S(7 * q + j * 2)
          l('#da492e', 15, d * 48, 19, [X, 10 + j * 11 + h], [X + d * 24, 89 + h * 0.56])
        })
        if (!crab) l('#f97d39', 6, d * 39, -36, [d * 66, -246 + S(q * 2) * 30, d * 240, -247])
        let u = 30 * S(q * 4)
        l('#f05c31', 21, d * 88, 3, [d * 149, -36 + u])
        part(d * 159, -62 + u, 0.38 * d, 0.92, () => {
          ball(0, 0, 47, 39, '#fa5837')
          for (let k of [-1, 1]) ball(k * (19 + 10 * b), -26, 22, 43, orange, k * (0.08 + 0.38 * b))
        })
      }
      if (!crab) {
        many(4, (j) => ball(0, -150 + 29 * j, 73 - j * 4, 27, '#dd502e'))
        for (let d of [-1, 1]) ball(36 * d, -159, 58, 22, '#f36f40', -0.48 * d)
      }
      ball(0, 0, 117, 72, '#ff643b')
      for (let d of [-1, 1]) {
        e(d * 41, -59, 28, 31, white)
        eye(d * 41, -60, 16)
        cheeks(d * 60, -10, 17)
      }
      l(ink, 5, -19, 5, [0, 21, 19, 5])
    })
    return
  }
  if (n === 'turtle') {
    part(x, y, 0.08 * S(2 * q), 1, () => {
      for (let d of [-1, 1]) {
        ball(-101, d * 62, 49, 23, mint, -d * 0.28)
        part(65, d * 44, S(4 * q) * 0.47 * d, 1, () => ball(-47, d * 65, 34, 80, '#4ab584', 0.62 * d))
      }
      ball(-17, 0, 146, 93, '#24896a')
      clip(() => {
        many(9, (j) => e(-138 + (j % 5) * 59, -58 + 79 * Math.floor(j / 5), 26, 44, '#6cc558', 0.2))
        e(0, 102, 157, 50, '#ffe093')
      })
      ball(145, -6, 69, 56, '#94d555')
      eye(157, -16, 13)
      cheeks(142, 11, 14)
      l(ink, 4, 174, 12, [192, 25, 206, 6])
    })
    return
  }
  if (n === 'starfish') {
    part(392 - 101 * C(q), 321, -0.09 + 0.13 * S(2 * q), 0.93, () => {
      many(21, (j) => {
        let X = j * 10 - 100
        let dx = 6 * S(9 * q + j)
        let H = 113 + M(0, 52 * (1 - A((A(X) - 80) / 46)))
        l('#cc6748', 7, X, 64, [X + dx, H])
        e(X + dx, H, 6, 4, cream)
      })
      many(5, (_, a) =>
        part(0, 0, a, 1, () => {
          ball(0, -74, 54, 105, '#ff8b51', 0.018 * S(q * 2))
          many(4, (j) => e(0, -148 + j * 19, 5, 5, '#ffcf8d'))
        }),
      )
      ball(0, 0, 80, 75, '#ff9353')
      for (let d of [-1, 1]) eye(d * 30, -13, 10)
      l(ink, 5, -14, 9, [0, 26, 14, 9])
    })
    return
  }
  const jelly = n === 'jellyfish'
  part(
    jelly ? 406 + 26 * S(q) : x,
    jelly ? 198 + 59 * C(q) + 18 * S(q * 4) : y - 27,
    0.06 * S(q * 3),
    1,
    () => {
      many(8, (j) => {
        let dx = (j - 3.5) * 26,
          end = dx * (jelly ? 1.1 : 2.1),
          h = 136 + 46 * S(q * 3 + j * 0.8),
          w = 21 * C(q * 3 + j * 0.7)
        let pts = [dx, 25, [dx + w, 85, dx * 2 - w, h + 52, end, h]]
        l(jelly ? '#ffbce0' : '#994ea7', jelly ? 12 : 32, ...pts)
        if (!jelly) {
          l('#ec80a9', 17, ...pts)
          many(5, (k) => {
            let f = (k + 1) / 5,
              g = 1 - f
            e(
              g * g * g * dx +
                3 * g * g * f * (dx + w) +
                3 * g * f * f * (dx * 2 - w) +
                f * f * f * end,
              25 * g * g * g + 255 * g * g * f + 3 * g * f * f * (h + 52) + h * f * f * f,
              5,
              5,
              cream,
            )
          })
        }
      })
      if (jelly) {
        let w = 144 - 39 * b
        ball(0, -7, w, 89 + b * 16, '#fa8eca')
        many(5, (j) => ball(w * (j - 2) * 0.39, 38, w * 0.23, 35, '#ffb2d8'))
        e(-42, -59, 27, 10, '#fff8ee99', -0.38)
      } else ball(0, -20, 119, 114, '#bd6cd2')
      for (let d of [-1, 1]) {
        eye(d * 45, -19, 15)
        cheeks(d * 64, 8, 18)
      }
      l(ink, 6, -16, 2, [0, 22, 16, 2])
    },
  )
}

function bug(x, y, k) {
  part(x, y, 0, k, () => {
    for (let d of [-1, 1]) e(10 * d, -13, 7, 15, white, 0.68 * d)
    e(0, 0, 15, 11, ink)
    e(5, -3, 3, 3, white)
  })
}
function small() {
  let x = 398 - 137 * C(q),
    y = 251 + 61 * S(2 * q),
    a = wave(2),
    u = range(0.2, 0.39, 0.54, 0.8),
    w = wave(12)
  if (n === 'snake') {
    shadow(390, 375, 211)
    const chain = []
    many(96, (j) => {
      let b = j / 95
      chain.push([x - 204 + 362 * b, 329 + S(q * 4 + b * 12) * 36 - 127 * b ** 10])
    })
    const pts = chain.slice(0, -1)
    let [hx, hy] = chain.at(-1)
    for (let j = 0; j < 95; j++) {
      let [px, py] = pts[j]
      let r = N(36, (j + 3) * 1.15)
      e(px, py, r, r, j % 12 < 3 ? '#5fa64b' : '#92c946')
    }
    ball(hx, hy, 75, 59, '#91d653')
    e(hx + 6, hy + 22, 60, 27, cream)
    eye(hx + 20, hy - 14, 13)
    cheeks(hx, hy + 7, 16)
    let dx = hx + 56 + 46 * wave(9)
    l('#e53955', 6, hx + 53, hy + 23, [dx, hy + 24], [dx + 15, hy + 15])
    l('#e53955', 5, dx, hy + 24, [dx + 14, hy + 33])
    return
  }
  if (n === 'crocodile') {
    const h = 248 + 86 * u
    part(x, h, 0, 0.96, () => {
      l('#4e9f68', 46, -61, 37, [-209, 127, -252, 17, -313, 36])
      many(11, (j) => e(j * 23 - 179, 20, 22, 28, '#438652'))
      ball(-72, 50, 139, 56, '#62b558')
      for (let d of [0, 1]) {
        ball(46 + d * 72, -29, 47, 57, '#79c756')
        e(59 + d * 65, -36, 25, 28, white)
        eye(61 + d * 65, -33, 15)
      }
      ball(107, 36, 142, 65, '#87c955')
      l('#477439', 5, 82, 51, [177, 57, 236, 38])
      many(5, (j) =>
        p(
          white,
          126 + j * 19,
          53 - j * 1.3,
          [144 + j * 19, 53 - j * 1.3],
          [134 + j * 19, 63 - j * 1.5],
        ),
      )
      e(211, 13, 7, 5, ink)
    })
    rect(0, 312, 800, 188, grad('#47c6d0', '#298cc5', 312, 500))
    surface(x, 314, 206)
    return
  }
  if (n === 'frog') {
    const f = wave(2),
      splash = range(0.35, 0.47, 0.64, 0.85)
    x = 217 + 344 * f
    y = 266 - 114 * A(S(q * 2)) + 51 * splash
    e(214, 349, 165, 42, '#56b04c')
    flower(115, 338, 31, '#ffa3ae')
    surface(x, 359, 113)
    part(x, y, 0.18 * C(q * 4), 1, () => {
      for (let d of [-1, 1]) {
        const stretch = 82 * A(S(q * 2))
        l('#439e52', 37, d * 50, 25, [d * 111, 8], [d * 75, 58 + stretch])
        l('#73c94d', 21, d * 75, 58 + stretch, [d * 124, 65 + stretch])
      }
      ball(0, 19, 97, 76, '#79ca43')
      e(0, 34, 63, 51, '#e0ee89')
      ball(0, -29, 111, 67, '#80d94f')
      for (let d of [-1, 1]) {
        e(59 * d, -73, 43, 44, '#73bf43')
        e(59 * d, -73, 35, 36, white)
        eye(59 * d, -71, 22)
        cheeks(66 * d, -18, 18)
        paw(d * 36, 81, 23, '#8bcc4f')
      }
      l(ink, 5, -30, -14, [0, 10, 30, -14])
    })
    fade(splash * 0.8, () => rect(0, 345, 800, 148, grad('#46c9d4', '#258ec8', 345, 500)))
    return
  }
  if (n === 'chameleon') {
    branch(-36, 351, 890)
    let col = grad('#f1cb3c', '#81bf48', -95, 75)
    const k = range(0.31, 0.37, 0.39, 0.48)
    part(339, 264, 0, 1, () => {
      c.fillStyle = 'hsl(' + (94 + 68 * S(q)) + ', 64%, 53%)'
      col = c.fillStyle
      l(
        col,
        30,
        -83,
        0,
        [-161, 0, -213, -63, -232, 11],
        [-242, 79, -143, 58, -176, 14],
        [-196, -8, -224, 33, -198, 38],
      )
      e(0, 0, 133, 89, col)
      clip(() => many(6, (j) => e(31 * j - 86, -45, 9, 43, '#fff5897d', 0.42)))
      for (let d of [-1, 1]) l(col, 23, 58 * d, 14, [89 * d, 64], [89 * d + 28, 69])
      l('#ed6176', 11, 155, -23, [177 + 158 * k, -49])
      e(177 + 158 * k, -49, 12, 11, pink)
      e(110, -55, 82, 68, col)
      e(122, -79, 38, 37, cream)
      eye(135, -82, 18)
      l(ink, 5, 125, -37, [140, -15, 178, -29])
      fade(1 - range(0.38, 0.49, 0.82, 0.92), () =>
        bug(342 - 128 * range(0.37, 0.5, 0.69, 0.85), -53 + 18 * S(4 * q), 1.1),
      )
    })
    return
  }
  if (n === 'snail') {
    shadow(x, 395, 158)
    ball(x, 359, 161, 47, '#f0ae59')
    l('#ffcb68', 79, x + 89, 349, [x + 156, 343, x + 150, 263])
    for (let d of [-1, 1]) {
      let X = x + 154 + 51 * d + 11 * S(q * 2 + d)
      l('#f5b84e', 12, x + 148, 267, [X, 153])
      ball(X, 152, 27, 29, cream)
      eye(X + 4, 149, 15)
    }
    ball(x + 144, 270, 66, 60, '#ffcf76')
    l(ink, 6, x + 142, 270, [x + 167, 291, x + 185, 271])
    cheeks(x + 127, 275, 18)
    ball(x - 27, 253, 123, 125, '#ef8164')
    let pts = []
    many(90, (j) => {
      let ang = j * 0.168 + 0.15 * S(q)
      pts.push([x - 27 + j * 1.11 * C(ang), 254 + j * 1.11 * S(ang)])
    })
    l('#ffcf90', 16, ...pts.shift(), ...pts)
    return
  }
  if (n === 'ant') {
    many(5, (j) => {
      let X = -111 + j * 194 + 118 * t * 2
      if (X > 905) X -= 970
      part(X, 329 + 4 * S(10 * q + j), 0, 0.77, () => {
        for (let d of [-1, 1]) {
          many(3, (k) => {
            let s = 18 * S(9 * q + 3 * k + d)
            l(ink, 8, -32 + k * 23, 8, [-44 + 33 * k + s, 29], [-57 + 44 * k + s, 64])
          })
          l(ink, 5, 53, -13, [65 + 20 * d, -69], [83 + 25 * d, -84])
        }
        ball(-52, 0, 46, 43, '#6b403a')
        ball(6, 1, 32, 30, '#8d5040')
        ball(60, -8, 44, 40, '#974d3e')
        eye(76, -16, 9)
        cheeks(66, 1, 10)
        l('#794530', 8, 22, -11, [19, -87])
        if (j < 4) ball(8, -101, 57, 39, '#fbb73f', S(10 * q + j) * 0.13)
      })
    })
    return
  }
  if (n === 'spider') {
    const xx = 395,
      yy = 241
    const X = (j, r) => [xx + r * C((j * T) / 12), yy + 0.72 * r * S((j * T) / 12)]
    many(12, (j) => l('#fff7de', 3, xx, yy, X(j, 525)))
    for (let k = 1; k < 8; k++) {
      let points = []
      many(13, (j) => points.push(X(j, k * 49)))
      l('#fffdf4', 3, ...points.shift(), ...points)
    }
    let b = range(0.1, 0.45, 0.6, 0.91)
    x = 390 + 124 * C(q)
    y = 211 + 45 * S(q * 2)
    bug(202 + 66 * b, 303 - 22 * b, 0.98)
    l(white, 6, 398, 0, [x, y])
    l(white, 3, x, y, [202 + 66 * b, 303 - 22 * b])
    part(x, y, 0, 0.86, () => {
      for (let d of [-1, 1])
        many(4, (j) =>
          l(
            '#504168',
            14,
            55 * d,
            -28 + j * 18,
            [(152 - j * 10) * d, -89 + 47 * j + 13 * S(q * 6 + j * 2)],
            [(193 - j * 10) * d, -39 + j * 54 + 14 * C(q * 6 + j)],
          ),
        )
      ball(0, -55, 92, 85, '#765498')
      many(4, (j) => e(-46 + j * 27, -101 + 13 * S(j * 4), 10, 12, '#c79fd5'))
      ball(0, 18, 89, 75, '#574578')
      for (let d of [-1, 1]) {
        e(d * 34, 3, 28, 30, white)
        eye(d * 34, 3, 17)
        cheeks(d * 54, 34, 15)
      }
      l(cream, 5, -14, 35, [0, 48, 14, 35])
    })
    return
  }
  if (n === 'caterpillar') {
    branch(-20, 369, 861)
    part(487, 289, 1.31, 4, () => leaf(0, 0, 62, 0.02, '#4dba59'))

    many(7, (j) => {
      let b = S(q * 4 + j * 0.71)
      let X = 205 + 52 * j + 12 * b
      let Y = 297 - 23 * A(b)
      if (j === 6) {
        Y -= 48 * wave(5)
        for (let d of [-1, 1]) l('#498039', 6, X, Y - 25, [X + d * 31, Y - 91])
        ball(X, Y, 60, 57, '#9fe050')
        eye(X + 27, Y - 4, 11)
        cheeks(X + 12, Y + 14, 12)
        e(X + 44, Y + 19, 9, 4 + 11 * w, ink)
      } else {
        paw(X, 346, 14, '#6f5e39')
        ball(X, Y, 48, 53, j % 2 ? '#99cf42' : '#7fb843')
        e(X, Y - 24, 12, 10, cream)
      }
    })
    many(6, (j) => {
      let f = (t * 5 + j / 6) % 1
      e(569 + 49 * f, 285 + 81 * f + 17 * S(j), 6, 4, '#99d04f')
    })
    return
  }
  const bee = n === 'bee',
    fly = n === 'dragonfly',
    lady = n === 'ladybug'
  many(4, (j) => {
    let X = j * 219 + 70,
      Y = 342 + 58 * C(j * 3)
    l('#4e9846', 13, X, 515, [X + 27, 405, X, Y])
    leaf(X, 460, 75, j % 2 ? 1 : -1)
    flower(X, Y, 52, [white, '#fe9594', gold, '#f492e6'][j])
  })
  let air = range(0.13, 0.26, 0.73, 0.88)
  if (lady) {
    x = 275 + 243 * u
    y = 286 - 82 * air + 11 * S(q * 5)
  } else if (bee) {
    x = 258 + 239 * wave()
    y = 195 + 71 * C(q * 2)
  } else if (fly) {
    x = 247 + 295 * range(0.25, 0.45, 0.69, 0.93)
    y = 163 + 8 * S(q * 4)
  } else {
    x = 398 + 174 * S(q)
    y = 182 + 30 * S(3 * q)
  }
  part(x, y, bee ? 0.22 + 0.38 * C(q * 2) : 0.11 * S(2 * q), 0.92, () => {
    if (fly) {
      many(11, (j) => ball(-207 + j * 19, 0, 16, 9 + j, '#31adc2'))
      for (let d of [-1, 1])
        for (let k of [0, 1])
          part(-15 + k * 56, 0, d * 0.43 + 0.19 * S(q * 16), 1, () =>
            e(0, d * 84, 28, 97, '#fffefaaf', 0, white, 4),
          )
    }
    if (bee || lady) {
      for (let d of [-1, 1])
        many(3, (j) => l(ink, 7, -69 + 41 * j, 13, [-60 + 44 * j + d * 19, 82 + 7 * S(q * 6 + j)]))
      if (bee) p(ink, -122, 16, [-168, 0], [-111, -16])
      ball(-22, 0, 111, 72, bee ? gold : ink)
      if (bee)
        clip(() =>
          many(3, (j) => l(ink, 32, -116 + j * 62, -90, [-80 + 65 * j, 0, -123 + 63 * j, 101])),
        )
      if (lady)
        for (let d of [-1, 1])
          part(31, -19, d * air * 1.32, 1, () => {
            e(-70, 0, 101, 73, '#f44c43')
            many(5, (j) => e(-114 + 47 * (j % 3), -30 + 64 * Math.floor(j / 3), 15, 16, ink))
          })
      if (bee)
        for (let d of [-1, 1])
          e(-41 + d * 28, -84, 38, 68, '#efffffcc', d * 0.37 + 0.4 * S(q * 15), white, 4)
    }
    if (n === 'butterfly') {
      for (let d of [-1, 1])
        part(
          0,
          0,
          0.08,
          d * (0.44 + 0.57 * w),
          () => {
            for (let j of [0, 1]) {
              const cx = j ? 71 : 91,
                cy = j ? 47 : -52,
                rr = j ? 72 : 92
              ball(cx, cy, rr, rr, '#694690')
              ball(cx, cy, rr * 0.86, rr * 0.86, j ? '#f575b2' : '#fe9755')
              e(cx, cy, rr * 0.55, rr * 0.37, j ? '#ffd962' : '#fc5786', -0.57)
              e(cx + 17, cy - 13, 16, 16, cream)
              many(4, (k) =>
                e(cx + rr * 0.77 * C(k * 0.43 - 0.7), cy + rr * 0.77 * S(k * 0.43 - 0.7), 6, 6, white),
              )
            }
          },
          1,
        )
      ball(0, 4, 26, 112, ink)
    }
    part(
      n === 'butterfly' ? 0 : bee ? 88 : 66,
      n === 'butterfly' ? -53 : -9,
      0,
      n === 'butterfly' ? 0.74 : 1,
      () => {
        if (!fly)
          for (let d of [-1, 1]) {
            l(ink, 5, 7, -30, [d * 32, -94])
            ball(d * 31, -92, 9, 9, ink)
          }
        ball(0, 0, 58, 54, lady || n === 'butterfly' ? ink : fly ? '#63d3b7' : gold)
        for (let d of [-1, 1]) {
          e(23 * d, -7, 16, 18, white)
          eye(23 * d, -7, 10)
          cheeks(34 * d, 14, 11)
        }
        l(lady || n === 'butterfly' ? white : ink, 4, -9, 14, [0, 24, 9, 14])
        if (bee) l(ink, 5, 38, 25, [59, 52])
      },
    )
  })
}

function frame(id, phase, canvas) {
  i = id
  n = names[i]
  t = phase
  q = t * T
  hab = setting()
  const ratio = canvas.width / 800
  if (!layer || layer.id !== i) {
    layer = createCanvas(canvas.width, canvas.height)
    layer.id = i
    c = layer.getContext('2d')
    c.scale(ratio, ratio)
    c.lineCap = 'round'
    c.lineJoin = 'round'
    back()
  }
  c = canvas.getContext('2d')
  c.save()
  c.scale(ratio, ratio)
  c.lineJoin = 'round'
  c.lineCap = 'round'
  c.drawImage(layer, 0, 0, 800, 500)
  if (is('cat hamster hedgehog panda gorilla koala sloth mouse raccoon squirrel')) sitter()
  else if (is('polar otter seal') || (i >= 42 && i <= 53)) marine()
  else if (i >= 66) small()
  else if (coats[n]) land()
  else avian()
  front()
  c.restore()
}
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
      frame(id, +(process.argv[4] || 0.32), single)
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
      frame(id, k / 144, canvas)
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
