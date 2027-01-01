export type Voice = 'soft' | 'baby'

// Each file is playable on its own, without downloading or decoding the whole book.
export const clips: Record<string, { file: string; variants?: boolean; fact?: boolean }> = {
  苹果: { file: 'apple', variants: true, fact: true },
  香蕉: { file: 'banana', variants: true, fact: true },
  葡萄: { file: 'grape', variants: true, fact: true },
  草莓: { file: 'strawberry', variants: true, fact: true },
  西瓜: { file: 'watermelon', variants: true, fact: true },
  橘子: { file: 'mandarin', variants: true, fact: true },
  胡萝卜: { file: 'carrot', fact: true },
  茄子: { file: 'eggplant' },
  玉米: { file: 'corn' },
  西红柿: { file: 'tomato' },
  南瓜: { file: 'pumpkin', fact: true },
  小猫: { file: 'cat', fact: true },
  小狗: { file: 'dog' },
  小鸭: { file: 'duck', fact: true },
  奶牛: { file: 'cow' },
  小羊: { file: 'lamb' },
  小鸡: { file: 'chick', fact: true },
}

export function recording(voice: Voice, name: string, part: number | 'fact' = 0) {
  const clip = clips[name]
  if (!clip || (part === 'fact' && !clip.fact)) return
  const suffix = part === 'fact' ? '-fact' : part && clip.variants ? '-' + (part + 1) : ''
  return `art/learn/audio/${voice}/${clip.file}${suffix}.mp3`
}
