/* Two independent pointers for movement and view. Game state lives in physics.js. */
(() => {
  'use strict';
  const root = document.documentElement, hud = $('hud'), knob = pad.firstElementChild;
  const preference = 'hanami.touch.v1';
  let mobile = coarse || (navigator.maxTouchPoints > 0 &&
    (matchMedia('(any-pointer: coarse)').matches || matchMedia('(hover: none)').matches));
  try {
    const saved = localStorage.getItem(preference);
    if (saved === 'on' || saved === 'off') mobile = saved === 'on';
  } catch {}

  const make = (tag, id, text) => {
    const el = document.createElement(tag);
    if (id) el.id = id;
    if (text) el.textContent = text;
    return el;
  };
  const choice = make('label', 'touchChoice'), toggle = make('input', 'touchMode');
  choice.className = 'check';
  toggle.type = 'checkbox';
  toggle.checked = mobile;
  choice.appendChild(toggle);
  choice.appendChild(make('span', '', '顯示觸控搖桿'));
  modes.insertBefore(choice, $('pan'));

  const shortcuts = make('div', 'mobileTools');
  const audio = make('button', 'mobileSound'), hide = make('button', 'mobileHide', '隱藏介面');
  shortcuts.appendChild(audio);
  shortcuts.appendChild(hide);
  modes.insertBefore(shortcuts, $('hours'));
  const guide = make('p', 'mobileHelp',
    '左搖桿移動，推到底奔跑。滑動畫面轉向，靠近物件時輕觸手掌互動。攝影時按住箭頭升降，輕觸「鏡頭」調整焦距。隱藏介面後，輕觸畫面即可復原。');
  modes.insertBefore(guide, $('pan'));
  audio.onclick = () => { $('volume').click(); syncAudio(); };
  hide.onclick = hideUI;
  function syncAudio() {
    audio.innerHTML = icon(silent ? 'mute' : 'volume') + (silent ? '開啟環境音' : '關閉環境音');
  }
  $('volume').addEventListener('click', syncAudio);
  $('hint').setAttribute('role', 'button');
  $('photoPanel').setAttribute('aria-label', '鏡頭參數');
  pad.setAttribute('aria-label', '移動搖桿，推到底奔跑');
  pad.setAttribute('role', 'group');

  let stickPointer = null, eye = null;
  const pressed = new Map(), keyboard = new Set();
  const idle = () => !mobile || auto || hud.hidden || !atlas.hidden || !modes.hidden || !$('boot').hidden;
  function take(el, event) {
    event.preventDefault();
    try {
      el.setPointerCapture(event.pointerId);
      return true;
    } catch { return false; }
  }
  function release(el, id) {
    try { if (el.hasPointerCapture(id)) el.releasePointerCapture(id); } catch {}
  }
  function center() {
    joyX = joyY = 0;
    knob.style.transform = 'none';
    pad.classList.remove('engaged', 'running');
  }
  function moveStick(e) {
    const r = pad.getBoundingClientRect(), radius = r.width * 0.40;
    const dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2;
    const d = Math.hypot(dx, dy);
    const speed = Math.max(0, Math.min(1, (d / radius - 0.10) / 0.90));
    joyX = dx * speed / (d || 1);
    joyY = dy * speed / (d || 1);
    const travel = 0.29 * r.width;
    knob.style.transform = 'translate(' + joyX * travel + 'px,' + joyY * travel + 'px)';
    pad.classList.toggle('running', speed > 0.94);
  }
  pad.onpointerdown = e => {
    if (idle() || stickPointer !== null || !take(pad, e)) return;
    stickPointer = e.pointerId;
    pad.classList.add('engaged');
    moveStick(e);
  };
  pad.onpointermove = e => { if (stickPointer === e.pointerId) moveStick(e); };
  pad.onpointerup = pad.onpointercancel = pad.onlostpointercapture = e => {
    if (stickPointer !== e.pointerId) return;
    stickPointer = null;
    center();
  };

  function lift(el) {
    const hold = pressed.get(el);
    if (!hold) return;
    pressed.delete(el);
    el.classList.remove('held');
    if (!keyboard.has(hold.key)) keys.delete(hold.key);
    release(el, hold.id);
  }
  for (const [el, key] of [[$('jump'), 'Space'], [$('down'), 'KeyQ']]) {
    el.onpointerdown = e => {
      if (idle() || pressed.has(el) || !take(el, e)) return;
      pressed.set(el, {id: e.pointerId, key});
      el.classList.add('held');
      if (photo) keys.add(key);
      else if (key === 'Space') jump();
    };
    el.onpointerup = el.onpointercancel = el.onlostpointercapture = e => {
      if (pressed.get(el)?.id === e.pointerId) lift(el);
    };
  }
  // Releasing a physical key should not cancel a held altitude button.
  document.addEventListener('keydown', e => {
    if (e.code === 'Space' || e.code === 'KeyQ') keyboard.add(e.code);
  });
  document.addEventListener('keyup', e => {
    keyboard.delete(e.code);
    if (photo) for (const hold of pressed.values()) if (hold.key === e.code) keys.add(e.code);
  });

  const desktopDown = canvas.onpointerdown, desktopMove = canvas.onpointermove;
  const desktopLost = canvas.onlostpointercapture;
  canvas.onpointerdown = e => {
    if (!mobile) return desktopDown(e);
    if (hud.hidden) { hideUI(); return; }
    if (!modes.hidden) { modes.hidden = true; return; }
    if (e.pointerType === 'mouse') return desktopDown(e);
    if (idle() || eye || !take(canvas, e)) return;
    exitLock();
    eye = {id: e.pointerId, x: e.clientX, y: e.clientY};
  };
  canvas.onpointermove = e => {
    if (!mobile || e.pointerType === 'mouse') return desktopMove(e);
    if (!eye || eye.id !== e.pointerId || idle()) return;
    const gain = 0.005 * (photo ? Math.min(1.35, fov / 58) : 1);
    look(e.clientX - eye.x, e.clientY - eye.y, gain);
    eye.x = e.clientX;
    eye.y = e.clientY;
  };
  canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = e => {
    if (eye?.id === e.pointerId) eye = null;
    if (dragging && dragging[0] === e.pointerId) desktopLost(e);
  };
  function reset() {
    if (eye) release(canvas, eye.id);
    eye = null;
    if (stickPointer !== null) release(pad, stickPointer);
    stickPointer = null;
    center();
    for (const el of pressed.keys()) lift(el);
    if (dragging) release(canvas, dragging[0]);
    dragging = null;
  }
  function suspend() {
    keyboard.clear();
    keys.clear();
    reset();
  }
  window.addEventListener('blur', suspend);
  window.addEventListener('pagehide', suspend);
  window.addEventListener('orientationchange', suspend);
  document.addEventListener('visibilitychange', () => { if (document.hidden) suspend(); });
  function update() {
    reset();
    root.classList.toggle('touch-on', mobile);
    root.classList.toggle('touch-photo', mobile && photo);
    root.classList.toggle('touch-sheet', mobile && (!atlas.hidden || !modes.hidden));
    $('photoPanel').textContent = mobile ? '鏡頭' : '鏡頭參數';
    $('jump').setAttribute('aria-label', photo ? '抬高鏡頭' : '跳躍');
    if (mobile && !modes.hidden) {
      modes.scrollTop = 0;
      syncAudio();
    }
  }
  toggle.onchange = () => {
    mobile = toggle.checked;
    try { localStorage.setItem(preference, mobile ? 'on' : 'off'); } catch {}
    update();
  };
  const observer = new MutationObserver(update);
  for (const el of [hud, modes, atlas, $('photoBar'), $('tourNote')]) {
    observer.observe(el, {attributes: true, attributeFilter: ['hidden']});
  }
  update();
  const intro = new MutationObserver(() => {
    if (!$('boot').hidden) return;
    intro.disconnect();
    if (mobile && $('message').hidden) toast('左搖桿移動，推到底奔跑 · 滑動畫面轉向');
  });
  intro.observe($('boot'), {attributes: true, attributeFilter: ['hidden']});
})();
