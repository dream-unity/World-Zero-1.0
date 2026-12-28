import {icon} from './icons.js'

const maxBytes = 200 * 1024
const maxSeconds = 15
const formats = ['audio/webm;codecs=opus', 'audio/ogg;codecs=opus', 'audio/mp4', 'audio/webm']

// Only allow the local audio formats we produce. Size is measured before
// base64 expansion so the recorder and the backup reader share one limit.
export function validVoice(value) {
  if (typeof value !== 'string' || value.length > Math.ceil(maxBytes / 3) * 4 + 32) return false
  const header = /^data:audio\/(webm|ogg|mp4);base64,/.exec(value)
  if (!header) return false
  const data = value.slice(header[0].length)
  const pad = data.endsWith('==') ? 2 : data.endsWith('=') ? 1 : 0
  return !!data.length && data.length % 4 === 0 && data.length * .75 - pad <= maxBytes &&
    /^[A-Za-z0-9+/]+={0,2}$/.test(data)
}

function release(stream) {
  stream?.getTracks().forEach(track => track.stop())
}

export function mountVoice(element, lesson, api, editable = false) {
  let saved = validVoice(lesson.voice) ? lesson.voice : ''
  element.replaceChildren()
  element.hidden = !editable && !saved
  if (element.hidden) return () => {}
  const supported = !!(navigator.mediaDevices?.getUserMedia && globalThis.MediaRecorder)
  element.innerHTML = '<div class="row" role="group" aria-label="Voice note"></div><p class="small muted" role="status"></p>'
  const row = element.firstElementChild, status = element.lastElementChild
  let active = true, audio, session, preview = ''

  function button(label, action, cls = 'btn', symbol = '') {
    const item = document.createElement('button')
    item.type = 'button'
    item.className = cls
    if (symbol) item.innerHTML = icon(symbol)
    item.append(label)
    item.onclick = action
    row.append(item)
    return item
  }

  function silence() {
    if (!audio) return
    audio.onplay = audio.onpause = audio.onended = audio.onerror = null
    audio.pause()
    audio.removeAttribute('src')
    audio.load()
    audio = null
  }

  function player(value) {
    const play = preview ? 'Preview' : 'Hear my voice'
    const toggle = button(play, () => {
      if (audio && !audio.paused) return audio.pause()
      if (!audio) {
        const current = audio = new Audio(value)
        current.onplay = () => { toggle.textContent = 'Pause' }
        current.onpause = current.onended = () => { toggle.textContent = play }
        current.onerror = () => {
          if (audio !== current) return
          silence()
          toggle.textContent = play
          status.textContent = 'This browser couldn’t play the recording.'
        }
      }
      const current = audio
      current.play().catch(error => {
        if (current === audio && error.name !== 'AbortError') current.onerror?.()
      })
    })
  }

  function update(value) {
    if (!api.db.lessons.some(l => l.id === lesson.id)) {
      status.textContent = 'Open a saved lesson to attach a recording.'
      return
    }
    const done = api.commit(db => {
      const target = db.lessons.find(l => l.id === lesson.id)
      if (value) target.voice = value
      else delete target.voice
    })
    if (!done) return
    saved = value
    preview = ''
    display(value ? 'Voice note saved on this device.' : 'Voice note deleted.')
  }

  function display(message = '') {
    if (!active) return
    silence()
    row.replaceChildren()
    status.textContent = message
    if (preview || saved) player(preview || saved)
    if (!editable) return
    if (preview) {
      button(saved ? 'Replace voice note' : 'Save voice note', () => update(preview), 'btn primary')
      button('Discard', () => { preview = ''; display() }, 'link')
      status.textContent = 'Preview only. Close without saving to discard this take.'
      return
    }
    if (supported) button(saved ? 'Record again' : 'Record my voice', start, 'btn', 'mic')
    if (saved) button('Delete', () => {
      silence()
      row.replaceChildren()
      status.textContent = 'Delete this recording from the card?'
      button('Delete voice note', () => update(''), 'btn danger')
      button('Cancel', () => display())
    }, 'link danger')
    if (!message) status.textContent = supported ?
      'Up to 15 seconds. Saved here and included in journal backups.' :
      'Microphone recording is unavailable in this browser.'
  }

  function stop(take, discard = false) {
    if (!take || session !== take) return
    if (discard) session = null
    clearInterval(take.ticker)
    clearTimeout(take.deadline)
    try {
      if (take.recorder?.state === 'recording') take.recorder.stop()
    } finally {
      release(take.stream)
    }
  }

  async function start() {
    silence()
    const take = session = {}
    row.replaceChildren()
    status.textContent = 'Waiting for microphone permission…'
    button('Cancel', () => { stop(take, true); display() })
    const fail = message => {
      if (session !== take) return
      stop(take, true)
      display(message)
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({audio:{channelCount:1}})
      // Permission may resolve after the user has left the card.
      if (session !== take || !element.isConnected || document.hidden) {
        release(stream)
        return fail('Recording cancelled.')
      }
      take.stream = stream
      const mimeType = formats.find(type => MediaRecorder.isTypeSupported?.(type))
      const recorder = take.recorder = new MediaRecorder(stream, {
        audioBitsPerSecond:24000, ...(mimeType ? {mimeType} : {})
      })
      const chunks = []
      let size = 0
      recorder.ondataavailable = event => {
        if (session !== take || !event.data.size) return
        size += event.data.size
        if (size > maxBytes) return fail('Try a shorter note. The limit is 200 KB.')
        chunks.push(event.data)
      }
      recorder.onerror = () => fail('Recording was interrupted. Please try again.')
      recorder.onstop = () => {
        if (session !== take) return
        stop(take)
        if (!chunks.length) return fail('No recording received. Try a longer take.')
        const type = (chunks[0].type || recorder.mimeType || mimeType || '').split(';')[0]
        const reader = new FileReader()
        reader.onerror = () => fail('Unable to read the recording.')
        reader.onload = () => {
          if (session !== take) return
          if (!validVoice(reader.result)) return fail('This browser produced an unsupported recording.')
          session = null
          preview = reader.result
          display()
        }
        reader.readAsDataURL(new Blob(chunks, {type}))
      }
      recorder.start(1000)
      const started = performance.now()
      const end = () => {
        stop(take)
        row.replaceChildren()
        status.textContent = 'Preparing preview…'
      }
      take.deadline = setTimeout(end, maxSeconds * 1000)
      row.replaceChildren()
      button('Stop', end, 'btn danger')
      const remaining = document.createElement('span')
      remaining.className = 'small'
      row.append(remaining)
      status.textContent = 'Recording…'
      const tick = () => {
        const seconds = maxSeconds - Math.floor((performance.now() - started) / 1000)
        remaining.textContent = Math.max(0,seconds) + 's left'
      }
      tick()
      take.ticker = setInterval(tick, 250)
    } catch (error) {
      fail(error.name === 'NotAllowedError' ? 'Allow microphone access to record a note.' :
        'Couldn’t start recording. Check your microphone or try a different browser.')
    }
  }

  function suspend() {
    audio?.pause()
    if (session) {
      stop(session, true)
      display('Recording cancelled when you left the page.')
    }
  }
  function visibility() { if (document.hidden) suspend() }
  window.addEventListener('pagehide', suspend)
  document.addEventListener('visibilitychange', visibility)
  display()
  return () => {
    active = false
    window.removeEventListener('pagehide', suspend)
    document.removeEventListener('visibilitychange', visibility)
    stop(session, true)
    silence()
    element.replaceChildren()
  }
}
