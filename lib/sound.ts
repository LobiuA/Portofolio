// Interface sounds. On by default; the visitor's choice is kept in localStorage.
// Browsers refuse audio until the visitor has clicked, tapped or pressed a key, so the
// first gesture unlocks it and plays the "connect" chirp.

export const SOUNDS = ['connect', 'tap', 'close', 'card', 'slide', 'grab', 'release'] as const
export type SoundName = (typeof SOUNDS)[number]

const KEY = 'sound'
const VOLUME = 0.8

let ctx: AudioContext | null = null
let out: GainNode | null = null
let files: Promise<Map<SoundName, ArrayBuffer>> | null = null
let ready: Promise<Map<SoundName, AudioBuffer>> | null = null
const listeners = new Set<() => void>()
// used when storage is blocked (private windows), and as the live value after a toggle
let memory: boolean | null = null

export function isSoundOn(): boolean {
  if (memory !== null) return memory
  try {
    memory = localStorage.getItem(KEY) !== 'off'
  } catch {
    memory = true
  }
  return memory
}

export function subscribeSound(fn: () => void) {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}

export function setSoundOn(on: boolean) {
  memory = on
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off')
  } catch {}
  listeners.forEach((fn) => fn())
}

/** Download the files without touching audio, so the first click is not late. */
export function preloadSounds() {
  files ??= Promise.all(
    SOUNDS.map(async (name) => {
      const res = await fetch(`/sfx/${name}.wav`)
      if (!res.ok) throw new Error(`sfx ${name}: ${res.status}`)
      return [name, await res.arrayBuffer()] as const
    }),
  ).then((list) => new Map(list))
  files.catch(() => {
    files = null // offline or blocked: the next gesture tries again
  })
  return files
}

/** Call from a user gesture. Returns true the first time audio is opened. */
export function unlockSound(): boolean {
  if (!isSoundOn()) return false
  if (ctx) {
    if (ctx.state !== 'running') void ctx.resume()
    return false
  }
  if (navigator.userActivation && !navigator.userActivation.isActive) return false
  if (typeof AudioContext === 'undefined') return false
  const audio = new AudioContext()
  ctx = audio
  out = audio.createGain()
  out.gain.value = VOLUME
  out.connect(audio.destination)
  void audio.resume()
  return true
}

function buffers(audio: AudioContext) {
  ready ??= preloadSounds().then(async (raw) => {
    const list = await Promise.all(
      [...raw].map(async ([name, data]) => [name, await audio.decodeAudioData(data.slice(0))] as const),
    )
    return new Map(list)
  })
  ready.catch(() => {
    ready = null
  })
  return ready
}

export function playSound(name: SoundName) {
  if (!isSoundOn() || !ctx || !out) return
  const audio = ctx
  const bus = out
  const asked = performance.now()
  buffers(audio).then(
    (map) => {
      const buffer = map.get(name)
      // a click sound that arrives late is worse than none
      if (!buffer || !isSoundOn() || performance.now() - asked > 400) return
      const src = audio.createBufferSource()
      src.buffer = buffer
      src.connect(bus)
      src.start()
    },
    () => {}, // sound is decoration: a failed download stays silent
  )
}
