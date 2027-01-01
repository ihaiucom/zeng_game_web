export type Voice = 'mandarin' | 'soft' | 'baby'

// Legacy compatibility for web views that expose no speech synthesis API.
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
  if (voice === 'mandarin' || !clip || (part === 'fact' && !clip.fact)) return
  const suffix = part === 'fact' ? '-fact' : part && clip.variants ? '-' + (part + 1) : ''
  return `art/learn/audio/${voice}/${clip.file}${suffix}.mp3`
}

export function recordingPack(voice: Voice, canSpeak: boolean) {
  return canSpeak || voice === 'mandarin' ? undefined : voice
}

export function isChildVoice(speaker?: SpeechSynthesisVoice) {
  return /Xiao[- ]?(you|shuang)|Yun[- ]?xia(?!o)|晓悠|晓优|晓双|云夏|儿童|童声|女童|男童|\bchild\b/i.test(
    speaker?.name ?? '',
  )
}

export function delivery(voice: Voice, speaker?: SpeechSynthesisVoice) {
  if (voice === 'baby') {
    // Retain the native speaker's tones, including third-tone changes. Avoid
    // raising an actual child voice a second time.
    return isChildVoice(speaker) ? { pitch: 1, rate: 0.94 } : { pitch: 1.4, rate: 0.96 }
  }
  return { pitch: 1, rate: voice === 'soft' ? 0.9 : 0.95 }
}

export function mandarinVoices(
  voices: SpeechSynthesisVoice[],
  online: boolean,
  mode: Voice = 'mandarin',
) {
  function quality(v: SpeechSynthesisVoice) {
    const natural = /Natural|Neural|Premium|Enhanced|增强|高品质|自然/i.test(v.name)
    const female =
      /Ting[- ]?ting|婷婷|晓晓|Xiaoxiao|Xiaoyi|晓伊|Yaoyao|瑶瑶|Huihui|慧慧|Lili|丽丽|女声|\bfemale\b/i.test(
        v.name,
      )
    const preferred = /Ting[- ]?ting|婷婷|晓晓|Xiaoxiao|Yaoyao|瑶瑶/i.test(v.name)
    let score = (natural ? 8 : 0) + (preferred ? 2 : 0) + (v.localService ? 1 : 0)
    if (mode !== 'mandarin' && female) score += 12
    if (isChildVoice(v)) score += mode === 'baby' ? 30 : -12
    return score
  }
  return voices
    .filter(
      (v) =>
        /^(zh[-_](Hans([-_]CN)?|CN)|cmn([-_](Hans([-_]CN)?|CN))?)$/i.test(v.lang) &&
        !/方言|粤语|普通话带|dialect|Cantonese/i.test(v.name) &&
        (online || v.localService),
    )
    .sort((a, b) => quality(b) - quality(a))
}
