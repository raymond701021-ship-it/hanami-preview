// The conversation runs above the shared WebGL scene. Its state belongs to this browser.
const hanamiChat = (() => {
  'use strict'
  const key = 'hanami.talk.v1'
  const memories = Object.create(null)
  try {
    const saved = JSON.parse(localStorage.getItem(key) || '{}')
    for (const [name, value] of Object.entries(saved)) {
      if (value && value.met === true) memories[name] = value
    }
  } catch {}
  function remember() {
    try { localStorage.setItem(key, JSON.stringify(memories)) } catch {}
  }

  const dialog = document.createElement('div')
  dialog.id = 'peopleChat'
  dialog.hidden = true
  dialog.setAttribute('role', 'dialog')
  dialog.setAttribute('aria-modal', 'true')
  dialog.setAttribute('aria-labelledby', 'chatName')
  dialog.setAttribute('aria-describedby', 'chatLine')
  const petals = Array.from({length:5}, (_,i) =>
    '<path transform="rotate(' + i*72 + ')" d="M0 -1 C-5 -4 -7 -12 -2.3 -15 L0 -12.8 2.3 -15 C7 -12 5 -4 0 -1 Z"/>'
  ).join('')
  dialog.innerHTML = '<div class="chatSheet">' +
    '<div class="chatPortraitFrame" aria-hidden="true"><div id="chatPortrait" role="img" aria-label="對話人物頭像"></div></div>' +
    '<div class="chatSpeech">' +
      '<div class="chatSignature">' +
      '<svg class="chatSeal" viewBox="-18 -18 36 36" aria-hidden="true">' + petals +
      '<circle r="2.9" fill="#ffe5b0"/></svg>' +
      '<h2 id="chatName"></h2><span id="chatJob"></span>' +
      '<button type="button" id="chatExit" aria-label="道別並結束對話" aria-keyshortcuts="Escape">道別' +
      '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M2 10H17M11 4L17 10 11 16"/></svg></button>' +
      '</div><p id="chatLine" aria-live="polite" aria-atomic="true"></p>' +
      '<div class="chatKeys" aria-hidden="true"><kbd>↑</kbd><kbd>↓</kbd>選擇<kbd>E</kbd>確認<kbd>Esc</kbd>道別</div>' +
    '</div><div id="chatOptions" role="group" aria-label="選擇回應"></div></div>'
  document.body.append(dialog)
  const part = name => dialog.querySelector('#' + name)
  const line = part('chatLine'), options = part('chatOptions'), exit = part('chatExit'), portrait = part('chatPortrait')
  const adultPortraits={normal:'assets/portraits/adult-normal.png',smile:'assets/portraits/adult-smile.png',talk:'assets/portraits/adult-talk.png'}
  const portraitCells={
    m1:0,m2:1,g1:2,k1:3,g2:4,k2:5,g3:6,k3:7,t1:8,t2:9,t3:10,v1:11,v2:12,v3:13,v4:14,v5:15,v6:0,f1:1,f2:2,
    u1:3,u2:4,u3:5,u4:6,u5:7,u6:8,u7:9,u8:10,u9:11,u10:12,u11:13,u12:14,u13:15,u14:0,u15:1,u16:2,u17:3,u18:4,u19:5,u20:6,u21:7,u22:8,u23:9,u24:10,u25:11,u26:12,u27:13,u28:14,u29:15,u30:0,u31:1,u32:2,u33:3,u34:4,u35:5,u36:6,u37:7,u38:8,u39:9,u40:10,u41:11,u42:12,u43:13,u44:14,u45:15
  }
  const familyCells={g1:2,k1:3,g2:4,k2:5,g3:6,k3:7,u1:0,u2:1,u3:8,u4:9,u5:10,u6:11,u7:12,u8:13,u9:14,u10:15}
  function showPortrait(stage){
    if(!portrait||id===null)return
    const person=hanamiCrowd.people.find(p=>p.id===id),kid=person?.role==='kid'
    const cell=kid&&familyCells[id]!=null?familyCells[id]:(portraitCells[id]??0)
    const row=Math.floor(cell/4),col=cell%4
    portrait.style.backgroundImage='url("'+(kid?'assets/portraits/family-normal.png':adultPortraits[stage==='answer'?'talk':stage==='detail'?'smile':'normal'])+'")'
    portrait.style.backgroundPosition=(col*100/3)+'% '+(row*100/3)+'%'
    portrait.dataset.expression=stage
  }
  let id = null, story, record, hudWasHidden, focusBefore, greeting
  const held = new Set()
  const focus = el => el?.focus({preventScroll:true})
  const choices = () => Array.from(options.children)

  function close() {
    if (id === null) return
    id = null
    document.documentElement.classList.remove('talking')
    dialog.hidden = true
    delete dialog.dataset.person
    delete dialog.dataset.stage
    keys.clear()
    joyX = joyY = 0
    $('hud').hidden = hudWasHidden
    $('hint').hidden = true
    focus(focusBefore === $('interact') && !hudWasHidden ? focusBefore : canvas)
    focusBefore = null
  }
  exit.onclick = close

  function begin(stage, text) {
    dialog.dataset.stage = stage
    showPortrait(stage)
    line.textContent = text
    line.scrollTop = 0
    options.replaceChildren()
  }
  function add(action, text, go, index, read) {
    const el = document.createElement('button')
    el.type = 'button'
    el.dataset.action = action
    if (index != null) el.dataset.topic = index
    if (read) el.dataset.read = read
    el.dataset.key = options.childElementCount + 1
    el.setAttribute('aria-keyshortcuts', el.dataset.key)
    const label = document.createElement('span')
    label.textContent = text
    el.append(label)
    el.onclick = go
    options.append(el)
  }
  function select(index = 0) {
    const buttons = choices()
    const button = buttons[(index + buttons.length) % buttons.length]
    if (!button) return
    focus(button)
    button.scrollIntoView({block:'nearest',inline:'nearest'})
  }
  function back(index) {
    add('back', '再聊點別的', () => menu(index))
    select()
  }
  // Revisit the same subject from another angle. Counters are per person,
  // topic and part of the exchange, so a quick re-open never resets a line.
  const scenes=[
    ['朝露還留在草尖，早起果然值得。','聽到了嗎？剛才有兩隻鳥在輪流叫。','早上的光照進來，石頭都有了暖色。','走了這一段路，總算有點醒了。'],
    ['剛才風一陣一陣的，像是下了一場花雨。','天亮的時候看得清楚，連小石頭也有好多種顏色。','等會兒去樹下坐坐吧，蔭影裡舒服多了。','你看，地上的影子又往旁邊挪了一點。'],
    ['屋瓦邊上那道金光一會兒就沒了。','趁天光還在，再多看幾眼吧。','黃昏的風有點涼，衣袖都鼓了起來。','到了這個時候，我就捨不得趕路了。'],
    ['提燈晃一下，光就跟著走一步。','抬頭看看，夜空的顏色比剛才深了。','這時候說話，不自覺就放輕了聲音。','有燈照著，那些影子也沒那麼陌生了。']
  ]
  const timeBand=()=>hour<5.5||hour>=18?3:hour<9?0:hour<16.5?1:2
  const welcome=['原來是你。','這一圈走得如何？','慢慢來，還有時間。','來得正好。','我正想再跟你說幾句。','又繞回來啦。','今天可真有緣。']
  function memoryLine(key,base){
    const counts=record.lines ||= {}
    const visit=counts[key]||0
    counts[key]=visit+1
    if(!visit)return base
    const opening=['我再想想。','說到這裡，我還記得一件事。','換個角度想想。','我最記得的，是這一點。','嗯，說來也巧。','你還惦記著呀。','容我多說兩句。']
    return opening[(visit-1)%opening.length]+base
  }
  // Keep both parts on the same story even if the player previously skipped a follow-up.
  function answer(i, detail) {
    const [,first,follow,reply] = story.topics[i]
    record.asked |= 1 << i
    if (detail) record.followed |= 1 << i
    const rounds=record.rounds ||= {}
    if(!detail)rounds[i]=(rounds[i]||record.lines?.['answer'+i]||0)+1
    const turn=(rounds[i]||1)-1
    const route=turn%2?hanamiReturns[id][i]:[first,reply]
    const message=memoryLine('route'+i+'-'+(turn%2)+(detail?'b':'a'),route[detail?1:0])
    record.previous=i
    remember()
    begin(detail?'detail':'answer',message)
    if (!detail) add('follow', follow, () => answer(i,true), null,
      record.followed & (1 << i) ? 'done' : '')
    back(i + 1)
  }
  function menu(next = 0) {
    begin('hello', next ? line.textContent : greeting)
    story.topics.forEach(([question], i) => {
      const mask = 1 << i
      add('topic', question, () => answer(i,false), i,
        (record.followed & mask) ? 'done' : (record.asked & mask) ? 'asked' : '')
    })
    const tie = story.tie
    if (tie && memories[tie[0]]?.met) {
      add('tie', tie[1], () => {
        record.tie = true
        begin('tie',memoryLine('tie',tie[2]))
        remember()
        back(story.topics.length + 1)
      }, null, record.tie ? 'done' : '')
    }
    options.scrollTop = 0
    const unseen=story.topics.findIndex((_,i)=>!(record.asked&(1<<i)))
    select(next||Math.max(0,unseen))
  }
  function open(person) {
    if (id !== null || auto || photo || !atlas.hidden) return
    story = hanamiStories[person.id]
    if (!story) return
    id = person.id
    const when=timeBand()
    record=memories[id]||={met:true,asked:0,followed:0,tie:false}
    const seen=record.visits||0
    const offset=id.charCodeAt(0)+Number(id.slice(1))
    if(!seen||record.when!==when)greeting=story.hello[when]
    else if(seen===1)greeting=story.again
    else{
      const intro=welcome[(seen+offset)%welcome.length]
      const trails=[...scenes[when],story.again]
      if(record.previous!=null&&story.topics[record.previous]){
        const asked=story.topics[record.previous][0].replace(/？$/,'')
        trails.push('剛才你問「'+asked+'」，我還在想呢。')
      }
      greeting=intro+trails[(seen+offset)%trails.length]
    }
    if(greeting===record.greeting)greeting=welcome[seen%welcome.length]+story.again
    record.greeting=greeting
    record.when=when
    record.visits=seen+1
    remember()
    focusBefore = document.activeElement
    hudWasHidden = $('hud').hidden
    exitLock()
    if (dragging && canvas.hasPointerCapture(dragging[0])) canvas.releasePointerCapture(dragging[0])
    dragging = null
    keys.clear()
    joyX = joyY = 0
    modes.hidden = true
    $('message').hidden = true
    $('hud').hidden = true
    document.documentElement.classList.add('talking')
    dialog.dataset.person = id
    part('chatName').textContent = story.name
    part('chatJob').textContent = story.job
    dialog.hidden = false
    menu()
  }

  // Check a line between the two faces. Low counters permit conversation,
  // closed shoji, partition walls and pillars do not.
  function visible(person, dx, dz, distance,from=player) {
    const eye = from.y + (sitting ? 1.12 : 1.54)
    const target = person.y + (person.role === 'kid' ? 1.04 : 1.48)
    const count = Math.ceil(distance / .045)
    for (let i = 1; i < count; i++) {
      const f = i / count, x = from.x + dx*f, z = from.z + dz*f
      const y = eye + (target-eye)*f
      const cell = grid.get(gridKey(x,z))
      if (!cell) continue
      for (const b of cell.s) {
        if (b.on && b.y < y && y < b.top &&
            Math.abs(x-b.x) <= b.w && Math.abs(z-b.z) <= b.d) return false
      }
    }
    return true
  }
  // Find a real pedestrian viewpoint with a clear eye-line. Check both
  // sides of a party and avoid placing a visitor inside a wall or a drum.
  function approach(p) {
    const fixed=p.role==='vendor'||p.id==='m2'
    const initial=fixed?1.99:p.role==='kid'?1.28:1.69
    const start=p.role==='vendor'?(p.x<0?Math.PI/2:-Math.PI/2):p.id==='m2'?0:p.yaw
    for (const rot of [0,.41,-.41,.84,-.84,1.32,-1.32,1.86,-1.86,2.48,-2.48,Math.PI]){
      for (const d of [initial,1.23,.98,2.08,.8]){
        const x=p.x+d*Math.sin(start+rot),z=p.z+d*Math.cos(start+rot)
        const y=walk(x,z)
        if (Math.abs(y-p.y)>.58||blocked(x,z,y,.32)||Math.hypot(x-1.14,z-113.874)<.69)continue
        if (hanamiCrowd.people.some(o=>o!==p&&Math.hypot(x-o.x,z-o.z)<d*.9))continue
        if (visible(p,p.x-x,p.z-z,d,{x,y,z}))return [x,z]
      }
    }
    return [p.x+initial*Math.sin(start),p.z+initial*Math.cos(start)]
  }
  function nearest() {
    if (id !== null || auto || photo || !atlas.hidden) return null
    let best = Infinity, person = null
    const fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw)
    for (const p of hanamiCrowd.people) {
      if (!hanamiStories[p.id] || Math.abs(player.y-p.y) > 1.25) continue
      const dx = p.x-player.x, dz = p.z-player.z, distance = Math.hypot(dx,dz)
      if (!(distance <= 2.5)) continue
      const facing = (fx*dx + fz*dz) / Math.max(distance,.001)
      if (distance > .87 && facing < .5) continue
      const score = distance + (1-facing)*2.6 - (p.awaiting&&facing>.985?.47:0)
      if (score < best && visible(p,dx,dz,distance)) {
        best = score
        person = p
      }
    }
    if (!person) return null
    return {x:person.x, y:person.y+1, z:person.z,
      id:person.id, label:'與' + hanamiStories[person.id].name + '交談', fn:() => open(person)}
  }

  // Capture before the world's keyboard listener, including while leaving
  // a conversation with a movement key still held down.
  window.addEventListener('keydown', e => {
    const code = e.code
    if (id === null) {
      if (e.repeat && held.has(code)) { e.preventDefault(); e.stopImmediatePropagation() }
      return
    }
    if (e.ctrlKey || e.altKey || e.metaKey) return
    e.stopImmediatePropagation()
    held.add(code)
    const buttons = choices()
    const current = document.activeElement
    const i = buttons.indexOf(current)
    if (code === 'Tab') {
      e.preventDefault()
      const cycle = buttons.concat(exit)
      const at = cycle.indexOf(current)
      const target = cycle[(at + (e.shiftKey ? -1 : 1) + cycle.length) % cycle.length]
      focus(target)
      target.scrollIntoView({block:'nearest'})
      return
    }
    if (['PageDown','PageUp'].includes(code)) {
      e.preventDefault()
      line.scrollBy(0, (code === 'PageDown' ? 1 : -1)*line.clientHeight*.8)
      return
    }
    if (code === 'ArrowDown' || code === 'ArrowRight' || code === 'ArrowUp' || code === 'ArrowLeft') {
      e.preventDefault()
      select(i + (code === 'ArrowDown' || code === 'ArrowRight' ? 1 : -1))
      return
    }
    e.preventDefault()
    if (e.repeat) return
    if (code === 'Escape') { close(); return }
    const number = /^(?:Digit|Numpad)([1-9])$/.exec(code)
    if (number) buttons[Number(number[1])-1]?.click()
    else if (['KeyE','Space','Enter','NumpadEnter'].includes(code))
      (current === exit || i >= 0 ? current : buttons[0])?.click()
  }, true)
  window.addEventListener('keyup', e => held.delete(e.code), true)
  window.addEventListener('blur', () => held.clear())
  window.addEventListener('hashchange', close, true)
  window.addEventListener('pagehide', close)
  document.addEventListener('focusin', e => {
    if (id !== null && !dialog.contains(e.target)) focus(options.firstElementChild)
  })
  for (const type of ['pointerdown','click','wheel']) {
    window.addEventListener(type, e => {
      if (id !== null && !dialog.contains(e.target)) {
        if (e.cancelable) e.preventDefault()
        e.stopImmediatePropagation()
      }
    }, {capture:true, passive:false})
  }
  return {get id(){return id}, get line(){return line.textContent}, nearest, close, approach}
})();
