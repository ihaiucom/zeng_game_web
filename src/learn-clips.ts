export type Voice = 'mandarin' | 'soft' | 'baby'

export function initialVoice(saved: string | null, canSpeak: boolean): Voice {
  if (saved === 'soft' || saved === 'baby') return saved
  return canSpeak ? 'mandarin' : 'baby'
}

// A single-word audition. The three readings have their own timing and melody.
export function appleSample(voice: Voice, name: string, repeat: boolean) {
  if (voice === 'baby' && name === '苹果')
    return `art/learn/audio/apple/pingguo-${repeat ? 3 : 1}.mp3`
}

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

// iOS may expose a localized display name or a romanized voice identifier.
// "Yue" here is a speaker name, never a language tag for Cantonese.
function voiceName(v: SpeechSynthesisVoice) {
  return [v.name, v.voiceURI].join(' ').normalize('NFD').replace(/\p{M}/gu, '')
}

export function referenceName(v?: SpeechSynthesisVoice) {
  if (!v) return
  const name = voiceName(v)
  if (/(^|[^a-z])yue(?![a-z])|(^|[\s.\-])月(?=$|[\s.(（])/i.test(name)) return '月'
  if (/(^|[^a-z])li[-_ ]?lian(?![a-z])|黎[潋瀲]/i.test(name)) return '黎潋'
}

function highQuality(v: SpeechSynthesisVoice) {
  return /premium|高音[质質]/i.test(voiceName(v))
}

export function speakerLabel(v: SpeechSynthesisVoice) {
  const ref = referenceName(v)
  if (ref) return ref + (highQuality(v) ? '（高音质）' : '')
  return v.name.replace(/^Microsoft /, '').replace(/ - Chinese .*/i, '')
}

export function isChildVoice(speaker?: SpeechSynthesisVoice) {
  return /Xiao[- ]?(you|shuang)|Yun[- ]?xia(?!o)|晓悠|晓优|晓双|云夏|儿童|童声|女童|男童|\bchild\b/i.test(
    speaker?.name ?? '',
  )
}

export function delivery(voice: Voice, speaker?: SpeechSynthesisVoice) {
  if (
    (voice === 'baby' && referenceName(speaker) === '月') ||
    (voice === 'soft' && referenceName(speaker) === '黎潋')
  )
    return { pitch: 1, rate: 1 }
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
    const ref = referenceName(v)
    const natural = /Natural|Neural|Enhanced|增强|高品质|优化音质|自然/i.test(v.name)
    const female =
      /Ting[- ]?ting|婷婷|晓晓|Xiaoxiao|Xiaoyi|晓伊|Yaoyao|瑶瑶|Huihui|慧慧|Lili|丽丽|女声|\bfemale\b/i.test(
        v.name,
      )
    const preferred = /Ting[- ]?ting|婷婷|晓晓|Xiaoxiao|Yaoyao|瑶瑶/i.test(v.name)
    let score =
      (highQuality(v) ? 10 : natural ? 8 : 0) + (preferred ? 2 : 0) + (v.localService ? 1 : 0)
    if (ref && mode !== 'mandarin') {
      const target = mode === 'baby' ? '月' : '黎潋'
      return score + (ref === target ? 100 : 25)
    }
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
