(() => {
  const rules = window.PetRules
  const key = 'zori.pets.guest.v1'
  const id = () => Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')
  function read() {
    const {events=[],owner} = JSON.parse(localStorage.getItem(key) || '{}')
    const state = rules.empty()
    for (const event of events) rules.apply(state,event,event.roll)
    return {events,owner,state}
  }
  const guest = window.ZoriGuest?.getGuest() || {google:false}
  const portal = Boolean(window.ZoriGuest)
  const play = game => (portal ? '' : '../zori-games-web/')+'play.html?game='+game
  const sub = guest.google ? guest.seed.slice(1) : null
  const root = document.querySelector('#sanctuary')
  const badge = document.createElement('a')
  badge.href = portal ? 'pets.html' : 'index.html'
  badge.className = 'pet-coins'
  document.querySelector('.header-actions')?.prepend(badge)
  let state, queue = Promise.resolve()
  let activeTab = 'mine'
  function applyTab() {
    document.querySelectorAll('[data-pet-tab]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.petTab===activeTab)))
    root?.querySelectorAll('[data-pet-screen]').forEach(el=>el.hidden = el.dataset.petScreen!==activeTab)
  }
  document.querySelectorAll('[data-pet-tab]').forEach(b=>b.addEventListener('click',()=>{ activeTab=b.dataset.petTab; applyTab() }))
  const icons = {egg:'🥚',dragon:'🐲',fox:'🦊',cat:'🐱',wolf:'🐺',phoenix:'🐦‍🔥'}
  const marks = ['','🌱','🍃','🌼','🌟','🔥','💎','⚡','🌈','🌙','👑']
  const art = (name,level=0) => {
    const path = name==='egg' ? 'egg/mystery.webp' : name+'/level-'+String(level).padStart(2,'0')+'/idle.webp'
    const src = window.ZoriPetAssets?.[path]
    return `<span class="pet-art pet-${name}" data-stage="${level}" style="--level:${level}">${src ? '<img alt="'+name+'" src="'+src+'">' : icons[name]}<sup>${marks[level]}</sup></span>`
  }
  function render(message='') {
    const favorite = state?.pets.find(p=>p.id===state.favorite)
    badge.textContent = (favorite ? icons[favorite.species]+' ' : '')+'🪙 '+(state?.coins ?? '…')
    badge.title = message || 'Zori Pets · Coins'
    if (!root) return
    const note = document.querySelector('#pet-note')
    note.textContent = message || (sub ? 'Saved to your account' : 'Guest progress is saved in this browser.')
    if (!state) return
    const {pets,eggs,coins} = state
    const button = (type,label,target='',disabled=false,from='') =>
      `<button data-type="${type}" data-target="${target}" data-from="${from}" ${disabled?'disabled':''}>${label}</button>`
    const collected = new Set(pets.map(p=>p.species))
    root.innerHTML = `
      <div class="pet-screen" data-pet-screen="mine">
      <section class="pet-hero pet-stage">
        <i class="pet-sparkle s1"></i><i class="pet-sparkle s2"></i><i class="pet-sparkle s3"></i><i class="pet-sparkle s4"></i><i class="pet-sparkle s5"></i><i class="pet-sparkle s6"></i>
        <div class="pet-stage-art">${favorite ? art(favorite.species,favorite.level) : art('egg')}<span class="pet-pedestal"></span></div>
        <div class="pet-nameplate"><small>ZORI PETS · SANCTUARY</small>
        <h1>${favorite ? favorite.species+' · Lv '+favorite.level : 'Your first companion'}</h1>
        <strong>🪙 ${coins} coins</strong>
        <p>Earn one coin per level-up</p>
        <p class="pet-play-links"><a href="${play('perfect-pour')}">▶ Perfect Pour</a><a href="${play('mango-catcher')}">▶ Fruit Catcher</a></p></div>
      </section>
      <h2 class="pet-section-title">My Pets · ${pets.length}</h2><div class="pet-grid pet-grid-mine">
      ${pets.map(p=>`<article class="pet-card pet-card-${p.species}">${art(p.species,p.level)}<h3>${p.species} · Lv ${p.level}</h3>
        <progress max="10" value="${p.level}"></progress>
        ${p.level===10?'<strong>Legendary</strong>':button('upgrade','Upgrade · '+rules.costs[p.level]+' coins',p.id,coins<rules.costs[p.level],p.level)}
        ${button('favorite',p===favorite?'★ Favorite':'☆ Set favorite',p.id,p===favorite)}</article>`).join('') || '<p class="pet-empty">Hatch an egg to meet your first pet.</p>'}</div>
      </div>
      <div class="pet-screen" data-pet-screen="shop" hidden>
      <h2 class="pet-section-title">Egg Shop</h2><div class="pet-grid pet-grid-shop">
      <article class="pet-card pet-card-egg">${art('egg')}<h3>Mystery Egg</h3><p>Five species · 20% each</p>
      ${button('buy','Buy · '+rules.eggPrice(state)+' coins','',coins<rules.eggPrice(state))}</article>
      ${eggs.map(e=>`<article class="pet-card pet-card-egg">${art('egg')}<h3>Ready to hatch</h3>${button('hatch','Hatch for free',e)}</article>`).join('')}</div>
      </div>
      <div class="pet-screen" data-pet-screen="collection" hidden>
      <h2 class="pet-section-title">Collection · ${collected.size}/5</h2><div class="pet-grid pet-grid-collection">
      ${rules.species.map(s=>`<article class="pet-card pet-card-${s} ${collected.has(s)?'':'pet-locked'}">${art(s,Math.max(1,...pets.filter(p=>p.species===s).map(p=>p.level)))}<h3>${s}</h3>${collected.has(s)?'Discovered':'Undiscovered'}</article>`).join('')}</div>
      </div>`
    applyTab()
    root.querySelectorAll('img').forEach(img=>img.onerror=()=>img.replaceWith(icons[img.alt]))
  }
  async function api(body) {
    const res = await fetch('api/pets',{method:'POST',headers:{'Content-Type':'application/json','X-Zori-Pets':'1'},body:JSON.stringify({...body,sub})})
    if (res.status===429) throw Error('Daily wallet limit reached. Retry tomorrow.')
    if (!res.ok) throw Error(res.status===401?'Sign out and sign in again to reconnect.':'Wallet unavailable. Please retry.')
    return res.json()
  }
  let toastTimer
  function coinToast() {
    let el = document.getElementById('toast')
    if (!el) {
      el = document.createElement('div')
      el.id = 'toast'; el.className = 'toast'; el.setAttribute('role','status')
      document.body.append(el)
    }
    el.textContent = '+1 coin 🪙'
    el.classList.add('show')
    clearTimeout(toastTimer)
    toastTimer = setTimeout(()=>el.classList.remove('show'),2600)
  }
  async function update(action) {
    const isEarn = action?.type==='earn'
    const coinsBefore = state?.coins
    const pendingKey = 'zori.pets.pending.'+sub
    const pending = sub ? JSON.parse(localStorage.getItem(pendingKey)||'[]') : []
    if (sub && action?.type==='earn') {
      pending.push(action)
      localStorage.setItem(pendingKey,JSON.stringify(pending))
      action = null
    }
    const local = read()
    if (sub) {
      if (local.events.length && (!local.owner || local.owner===sub)) {
        if (!local.owner) await api({type:'read'})
        local.owner = sub
        localStorage.setItem(key,JSON.stringify(local))
        state = await api({type:'sync',events:local.events})
        localStorage.removeItem(key)
      }
      while (pending.length) {
        state = await api(pending[0])
        pending.shift()
        localStorage.setItem(pendingKey,JSON.stringify(pending))
      }
      if (action || !state) state = await api(action || {type:'read'})
    } else {
      if (local.owner) throw Error('Sign back into the original account to finish syncing.')
      if (action && local.events.length >= 10000) throw Error('Sign in to save this collection before continuing.')
      if (action && !local.events.some(e=>e.id===action.id)) {
        if (action.type==='hatch') action.roll = rules.species[Math.floor(Math.random()*5)]
        rules.apply(local.state,action,action.roll)
        local.events.push(action)
        localStorage.setItem(key,JSON.stringify(local))
      }
      state = local.state
    }
    render(isEarn?'+1 coin':action?.type==='hatch'?'Hatched a '+state.pets.at(-1).species+'!':'')
    if (isEarn && coinsBefore !== undefined && state.coins > coinsBefore) coinToast()
  }
  function dispatch(action) {
    queue = queue.then(()=>navigator.locks ? navigator.locks.request(key,()=>update(action)) : update(action))
      .catch(error=>{
        render(error.message)
        badge.textContent='🪙 !'
        badge.title=error.message
      })
    return queue
  }
  root?.addEventListener('click',async event=>{
    const b = event.target.closest('button')
    if (!b || b.disabled) return
    b.disabled=true
    const {type,target,from} = b.dataset
    await dispatch({type,id:id(),target,from:Number(from)})
  })
  window.ZoriPets = {api, earn:(game,level,id)=>dispatch({type:'earn',game,level,id})}
  window.addEventListener('storage',e=>{ if (e.key===key && !sub) dispatch() })
  window.addEventListener('online',()=>dispatch())
  dispatch()
})()
