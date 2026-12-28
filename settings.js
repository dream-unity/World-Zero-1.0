import {assertDB, day, fresh} from './core.js'

// Version 1 fixes the algorithm and cost. Imports cannot request arbitrary work.
const format = 'zero-world/encrypted-1'
const kdf = 'PBKDF2-SHA256'
const iterations = 600000
const cipher = 'AES-256-GCM'
const maximum = 32 * 1024 * 1024
const encode = value => new TextEncoder().encode(value)
const parameters = iv => ({name:'AES-GCM', iv, additionalData:encode(format), tagLength:128})

async function keyFor(passphrase, salt, use) {
  const raw = encode(passphrase)
  try {
    const seed = await crypto.subtle.importKey('raw', raw, 'PBKDF2', false, ['deriveKey'])
    return await crypto.subtle.deriveKey(
      {name:'PBKDF2', hash:'SHA-256', salt, iterations}, seed,
      {name:'AES-GCM', length:256}, false, [use]
    )
  } finally { raw.fill(0) }
}
function base64(bytes) {
  // Chunked conversion keeps large journals below argument count limits.
  let s = ''
  for (let i=0; i<bytes.length; i+=8192) s += String.fromCharCode(...bytes.subarray(i,i+8192))
  return btoa(s)
}
function bytes(value) {
  if (typeof value !== 'string') throw Error('Invalid encoding')
  const raw = atob(value)
  return Uint8Array.from(raw, c => c.charCodeAt(0))
}
function parse(text) {
  return JSON.parse(text, (field, v) => {
    if (['__proto__','prototype','constructor'].includes(field)) throw Error('Invalid field')
    return v
  })
}

export async function backup(db, passphrase=null) {
  const text = JSON.stringify(assertDB(db))
  if (passphrase === null) return text
  if (typeof passphrase !== 'string' || passphrase.trim().length < 12) throw Error('Use at least 12 characters.')
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const key = await keyFor(passphrase, salt, 'encrypt')
  const data = await crypto.subtle.encrypt(parameters(iv), key, encode(text))
  return JSON.stringify({format,kdf,iterations,cipher,salt:base64(salt),iv:base64(iv),data:base64(new Uint8Array(data))})
}

export async function restore(text, passphrase=null) {
  if (typeof text !== 'string' || text.length > maximum) throw Error('Invalid backup')
  const file = parse(text)
  if (file?.format !== format) {
    if (passphrase !== null) throw Error('Expected an encrypted backup')
    return assertDB(file)
  }
  if (!passphrase || file.kdf !== kdf || file.iterations !== iterations || file.cipher !== cipher ||
      file.salt?.length !== 24 || file.iv?.length !== 16) throw Error('Invalid encrypted backup')
  const salt = bytes(file.salt)
  const iv = bytes(file.iv)
  if (salt.length !== 16 || iv.length !== 12) throw Error('Invalid parameters')
  const data = bytes(file.data)
  const key = await keyFor(passphrase, salt, 'decrypt')
  const decoded = await crypto.subtle.decrypt(parameters(iv), key, data)
  return assertDB(parse(new TextDecoder('utf-8',{fatal:true}).decode(decoded)))
}

function counts(db) {
  const count = (items,name) => items.length+' '+name+(items.length===1?'':'s')
  return [count(db.experiences,'experience'),count(db.lessons,'lesson'),count(db.intentions,'intention'),
    count(db.resets,'return'),db.draft?'1 draft':''].filter(Boolean).join(' · ')
}
function download(text, encrypted) {
  const link = document.createElement('a')
  link.download = 'Zero-World-'+day()+(encrypted?'-protected':'')+'.json'
  link.href = URL.createObjectURL(new Blob([text], {type:'application/json'}))
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(()=>URL.revokeObjectURL(link.href),60000)
}
const passInput = label => '<label class="field">'+label+'<input type="password" autocomplete="off" autocapitalize="off" spellcheck="false" required></label>'

// Each view owns its controls. An asynchronous operation cannot open a new
// confirmation after the original dialog was closed or replaced.
function screen(api, title, html) {
  const root = api.dialog(title,`<div class="stack" data-storage>
    ${html}
    <p class="danger small" role="alert" hidden></p>
    <button type="button" class="link" data-back>Back to settings</button>
  </div>`)
  const section = root.querySelector('[data-storage]')
  const get = selector => section.querySelector(selector)
  const active = () => section.isConnected && section.closest('dialog')?.open !== false
  get('[data-back]').onclick = () => settings(api)
  return {
    section, get, active,
    error(message) {
      const alert = get('[role=alert]')
      alert.textContent = message
      alert.hidden = false
    }
  }
}

function exportScreen(api, protectedFile) {
  const view = screen(api,protectedFile?'Protected backup':'Plain JSON backup',`
    <p class="muted">${counts(api.db)}</p>
    <form class="stack" autocomplete="off">
      ${protectedFile ? `
        <p>Use a unique passphrase of at least 12 characters. Keep it somewhere safe. Zero World cannot recover it.</p>
        ${passInput('New passphrase')}
        ${passInput('Repeat passphrase')}
        <p class="small muted">Encryption protects this file only. Your entries stay readable in this browser.</p>` :
        '<p>Anyone with this file can read every entry, draft and review. Keep it somewhere private.</p>'}
      <button class="btn primary">Download ${protectedFile?'protected backup':'plain JSON'}</button>
    </form>`)
  const {get,section,error,active} = view
  const button = get('button')
  get('form').onsubmit = async e => {
    e.preventDefault()
    if (button.disabled) return
    const [first,second] = section.querySelectorAll('input')
    if (first && first.value.trim().length < 12) return error('Use at least 12 characters, excluding spaces at the ends.')
    if (first && first.value !== second.value) return error('The passphrases differ. Check both entries.')
    const label = button.textContent
    button.disabled = true
    button.textContent = 'Preparing file…'
    try {
      const operation = backup(api.db,protectedFile ? first.value : null)
      if (first) first.value = second.value = ''
      const text = await operation
      if (!active()) return
      if (new Blob([text]).size > maximum) return error('The file exceeds the 32 MB restore limit. Try plain JSON.')
      download(text, protectedFile)
      settings(api)
      api.toast('Download requested. Check your downloads before clearing data.')
    } catch {
      error('Could not create this backup. Your entries are unchanged.')
    } finally {
      button.disabled = false
      button.textContent = label
    }
  }
}

function apply(api, next, message, error) {
  if (!api.replace(next)) return error('Could not save the change. Check browser storage and other open tabs, then try again.')
  api.close()
  api.render()
  api.toast(message)
}
function confirmRestore(api, next, name) {
  const {get,error} = screen(api,'Replace this journal?',`
    <div class="stack"><span class="eyebrow">In this browser</span><p>${counts(api.db)}</p></div>
    <div class="stack panel"><span class="eyebrow">In the backup</span>
      <p>${counts(next)}</p><p class="small muted">${api.esc(name)}</p></div>
    <p>This will replace all Zero World entries, drafts and review history here. Download a copy of the current journal first if you want to keep it.</p>
    <button class="btn danger" data-confirm>Replace journal with backup</button>`)
  get('[data-confirm]').onclick = () => apply(api,next,'Journal restored.',error)
}
function importScreen(api) {
  const {get,error,active} = screen(api,'Restore a backup',`
    <p>Your browser will check the file and show its contents as counts before you decide whether to replace anything.</p>
    <label class="field">Zero World file<input type="file" accept=".json,application/json"></label>
    <p class="muted small" role="status">Plain or protected JSON · up to 32 MB</p>
    <form class="stack" hidden autocomplete="off">
      <div data-password hidden>${passInput('Backup passphrase')}</div>
      <button class="btn primary">Review backup</button>
    </form>`)
  const chooser = get('input[type=file]')
  const form = get('form')
  const secret = get('input[type=password]')
  const button = get('button')
  const status = get('[role=status]')
  let selected = null
  let saved = ''
  chooser.onchange = async () => {
    const file = chooser.files[0]
    selected = file
    saved = ''
    secret.value = ''
    form.hidden = true
    get('[role=alert]').hidden = true
    status.textContent = 'Plain or protected JSON · up to 32 MB'
    if (!file) return
    if (file.size > maximum) return error('Choose a file smaller than 32 MB.')
    try {
      const text = new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer())
      if (!active() || selected !== file) return
      const data = parse(text)
      const locked = data?.format === format
      if (!locked) assertDB(data)
      if (locked && !globalThis.crypto?.subtle) return error('Open Zero World in a secure browser to read protected files.')
      saved = text
      get('[data-password]').hidden = !locked
      secret.disabled = !locked
      status.textContent = locked?'Protected backup selected.':'Plain JSON selected.'
      form.hidden = false
      if (locked) secret.focus()
    } catch {
      if (active() && file === selected) error('Choose a valid Zero World backup. Your current entries are unchanged.')
    }
  }
  form.onsubmit = async e => {
    e.preventDefault()
    if (!selected || !saved || button.disabled) return
    chooser.disabled = button.disabled = true
    button.textContent = 'Checking backup…'
    try {
      const result = restore(saved, secret.disabled ? null : secret.value)
      secret.value = ''
      const next = await result
      if (active()) confirmRestore(api,next,selected.name)
    } catch {
      error('Could not read the backup. Check the file and passphrase. Your journal is unchanged.')
    } finally {
      chooser.disabled = button.disabled = false
      button.textContent = 'Review backup'
    }
  }
}
function clearScreen(api) {
  const {get,error} = screen(api,'Clear this journal?',`
    <p class="muted">${counts(api.db)}</p>
    <p>This permanently removes Zero World entries, drafts and review history in this browser. Other apps and downloaded files are unaffected.</p>
    <label class="field">Type CLEAR to confirm<input autocomplete="off" spellcheck="false"></label>
    <button class="btn danger" data-clear disabled>Clear Zero World data</button>`)
  const input = get('input')
  const button = get('[data-clear]')
  input.oninput = () => {button.disabled = input.value !== 'CLEAR'}
  button.onclick = () => {
    if (input.value === 'CLEAR') apply(api,fresh(),'Zero World data cleared.',error)
  }
}

export function settings(api) {
  if(api.original!==null && api.original!==undefined){
    const fallback=api.dialog('Recovery', '<p>This journal could not be read. The original remains in this browser. Download a copy for recovery.</p><button class="btn primary">Download original</button>')
    fallback.querySelector('button').onclick=()=>download(api.original,false)
    return
  }
  const supported = !!globalThis.crypto?.subtle
  const root = api.dialog('Settings',`<div class="stack">
    <div class="eyebrow">This browser</div>
    <p>${counts(api.db)}</p>
    <p class="muted">Zero World keeps its journal in this browser. Anyone using this browser profile may see it. Clearing site data or ending a private session can erase your entries.</p>
    <hr>
    <h3>Back up your journal</h3>
    <p class="small muted">Include experiences, flashcards, voice notes, review history, intentions, returns and any saved draft.</p>
    <div class="row">
      <button class="btn primary" data-protect ${supported?'':'disabled'}>Protected backup</button>
      <button class="btn" data-plain>Plain JSON</button>
    </div>
    ${supported?'':'<p class="muted small">Protected backups need Web Crypto in a secure browser.</p>'}
    <hr>
    <div class="between">
      <button class="btn" data-restore>Restore backup</button>
      <button class="link danger" data-erase>Clear local data</button>
    </div>
  </div>`)
  root.querySelector('[data-protect]').onclick = () => exportScreen(api,true)
  root.querySelector('[data-plain]').onclick = () => exportScreen(api,false)
  root.querySelector('[data-restore]').onclick = () => importScreen(api)
  root.querySelector('[data-erase]').onclick = () => clearScreen(api)
}
