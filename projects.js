// Source: Personal Brand | 2026-12-30 | Project photographs, workout preview and keyboard interactions
(() => {
  const list = document.querySelector('.list');
  const floating = document.getElementById('floating');
  const photo = document.getElementById('photo');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let active, dismissed, trigger;

  // Preview the same 60-minute Sweet Spot 3 × 8 workout as the simulated ride.
  // Minutes map to horizontal distance. Watts control height, including the two ramps.
  function workout() {
    const blocks = [
      [0,12,90,158,'#809db7'], [12,20,198,198,'#c8a695'],
      [20,25,124,124,'#756f91'], [25,33,198,198,'#c8a695'],
      [33,38,124,124,'#756f91'], [38,46,198,198,'#c8a695'],
      [46,54,144,144,'#809db7'], [54,60,144,90,'#809db7']
    ];
    const card = document.createElement('div');
    card.className = 'simulation';
    card.setAttribute('aria-hidden','true');
    const x = t => t * 5, y = w => 108 - w * .43;
    const paths = blocks.map(([a,b,start,end,color]) =>
      '<path fill="'+color+'" fill-opacity=".4" d="M'+x(a)+' 108V'+y(start)+'L'+x(b)+' '+y(end)+'V108Z"/>'+
      '<path stroke="var(--apricot)" stroke-width="1.2" stroke-dasharray="3 2" d="M'+x(a)+' '+y(start)+'L'+x(b)+' '+y(end)+'"/>'
    ).join('');
    card.innerHTML =
      '<div class="ride-title">Sweet Spot 3 × 8 <span>Simulation</span></div>' +
      '<div class="metrics"><span>Target <b></b></span><time></time></div>' +
      '<svg viewBox="0 0 300 110" aria-hidden="true">'+paths+
      '<path class="trace" stroke="var(--ivory)" stroke-width="1.75" stroke-linejoin="round"/>'+
      '<g class="marker" stroke="var(--apricot)"><path d="M0 4V108"/><circle cy="4" r="2.4" fill="var(--apricot)"/></g></svg>';
    const number = card.querySelector('b'), timer = card.querySelector('time');
    const line = card.querySelector('.trace'), marker = card.querySelector('.marker');
    function watts(t) {
      const [a,b,start,end] = blocks.find(([,b]) => t < b) || blocks.at(-1);
      return start + (end - start) * ((t - a) / (b - a));
    }
    const trace = Array.from({length: 601}, (_,i) => (i?'L':'M')+x(i/10)+' '+y(watts(i/10) + 4*Math.sin(i*1.93) + 2*Math.cos(i*.8)).toFixed(1));
    function set(t) {
      const seconds = Math.floor(t * 60);
      number.textContent = Math.round(watts(t))+' W';
      timer.textContent = String(Math.floor(seconds / 60)).padStart(2,'0')+':'+String(seconds % 60).padStart(2,'0');
      line.setAttribute('d', trace.slice(0, 1+Math.floor(t*10)).join(''));
      marker.setAttribute('transform','translate('+x(t)+' 0)');
    }
    set(28);
    return {card,set};
  }

  const projects = Array.from(list.children, row => {
    const link = row.querySelector('.project-link');
    const picture = row.querySelector('.picture');
    const images = Array.from(picture.querySelectorAll('img'));
    const [image] = images;
    const otherBrand = row.querySelector('.brand-link');
    const plate = document.createElement('div');
    plate.className = 'plate';
    const app = row.classList.contains('app');
    if (app && /^https?:$/.test(location.protocol)) link.href = 'no-coast/';
    const ratio = app ? 1.65 : Number(image.getAttribute('width')) / Number(image.getAttribute('height'));
    const ride = app ? workout() : null;
    const frames = images.map(img => img.cloneNode());
    if (app) plate.append(ride.card);
    else plate.append(...frames);
    floating.append(plate);
    for (const img of frames) img.decode?.().catch(() => {});
    if (otherBrand) frames[1].hidden = true;
    return {row,link,picture,image,frames,otherBrand,plate,ratio,app,ride,slant:Number(row.dataset.slant)};
  });

  let clock = 0, box, w, h, above;
  let motion = 0, last = 0, px, py, degrees, endX, endY, endTilt;
  function draw() {
    floating.style.transform = 'translate3d('+px.toFixed(2)+'px,'+py.toFixed(2)+'px,0) rotate('+degrees.toFixed(2)+'deg)';
  }
  function settle(now) {
    // Only the last few pixels ease in. The curve is independent of display refresh rate.
    const dt = Math.max(1, now - last);
    last = now;
    const a = 1 - Math.exp(-dt / 17);
    const spin = 1 - Math.exp(-dt / 48);
    px += (endX-px)*a;
    py += (endY-py)*a;
    degrees += (endTilt-degrees)*spin;
    if (Math.abs(endX-px)+Math.abs(endY-py)+Math.abs(endTilt-degrees) < .06) {
      motion = 0;
      px=endX; py=endY; degrees=endTilt;
    } else motion=requestAnimationFrame(settle);
    draw();
  }
  function move(x,y,tilt,follow,first) {
    endX=x; endY=y; endTilt=tilt;
    if (!follow || first) {
      cancelAnimationFrame(motion);
      motion=0; px=x; py=y; degrees=tilt;
    } else {
      // Keep the new image within a fingertip of the pointer, even across the whole page.
      const dx=Math.max(-22,Math.min(22,x-px));
      const dy=Math.max(-8,Math.min(8,y-py));
      px=x-dx*.48; py=y-dy*.48;
      degrees=Math.max(-4.3,Math.min(4.3,degrees+(tilt-degrees)*.24+dx*.041));
      if (!motion) { last=performance.now(); motion=requestAnimationFrame(settle); }
    }
    draw();
  }
  function hide() {
    cancelAnimationFrame(clock);
    cancelAnimationFrame(motion);
    motion=0;
    if (!active) return;
    active.plate.classList.remove('current');
    active.row.classList.remove('live');
    floating.classList.remove('show','peeking');
    active = trigger = null;
  }
  function runRide(animateRide, inDialog = false) {
    if (reduced.matches) return animateRide(28);
    const start = performance.now();
    function frame(now) {
      if (inDialog && !photo.open) return;
      const p = Math.max(0, Math.min(1, (now - start) / 4100));
      animateRide(8 + p * 48);
      if (p < 1) clock = requestAnimationFrame(frame);
    }
    animateRide(8);
    clock = requestAnimationFrame(frame);
  }
  function show(item, mode, pointer) {
    if (dismissed === item || photo.open || (item !== active && document.querySelector('dialog[open]'))) return;
    const {plate, row, ratio, slant} = item;
    // Both square photos are already decoded. Keep the same moving frame between names.
    if (item.otherBrand) {
      const target = pointer?.target || document.activeElement;
      const paseo = mode === 'touch'
        ? pointer.clientX > item.picture.getBoundingClientRect().left + item.picture.offsetWidth * .65
        : item.otherBrand.contains(target);
      if (item.frames[0].hidden !== paseo) {
        item.frames[0].hidden = paseo;
        item.frames[1].hidden = !paseo;
      }
    }
    const first = !active || trigger !== mode;
    if (active !== item || trigger !== mode) {
      box = row.getBoundingClientRect();
      cancelAnimationFrame(clock);
      if (active) {
        active.plate.classList.remove('current');
        active.row.classList.remove('live');
      }
      dismissed = null;
      const room = Math.max(box.top, innerHeight - box.bottom);
      const clearance = mode === 'touch' ? Math.min(256, innerHeight * .32 + 46) : Math.min(280,innerHeight*.33);
      above = box.top >= clearance || box.top > innerHeight - box.bottom;
      h = Math.floor(Math.min(item.app ? 182 : 210, innerHeight * .32, (innerWidth - 40) / ratio, room - 46));
      // Leave the strip of thumbnails visible while a finger moves between rows.
      if (mode === 'touch') h = Math.min(h, Math.floor((item.picture.getBoundingClientRect().left - box.left - 14) / ratio));
      if (h < 75) return hide();
      w = Math.round(h * ratio);
      plate.style.width = w+'px';
      plate.style.height = h+'px';
      active = item;
      trigger = mode;
      floating.classList.toggle('peeking',mode === 'touch');
      plate.classList.add('current');
      row.classList.add('live');
      if (item.app) runRide(item.ride.set);
    }
    const follow = mode === 'mouse' && !reduced.matches;
    const safe = (v,min,max) => Math.max(min,Math.min(v,max));
    const px = mode === 'touch' ? box.left + w/2 : follow ? pointer.clientX : box.left + box.width * .66;
    const dy = follow ? safe((pointer.clientY-box.top)/box.height,0,1) : .5;
    const cx = safe(px, w/2 + 16, innerWidth - w/2 - 16);
    const offset = 18 + h/2 + 36 * (above ? 1-dy : dy);
    const cy = safe(above ? box.top - offset : box.bottom + offset,h/2 + 14,innerHeight - h/2 - 14);
    const angle = follow ? slant + ((cx - box.left)/box.width - .5) * 2.6
      : mode === 'touch' && !reduced.matches ? slant : 0;
    // No delayed enter, timers, or queued transitions between neighboring links.
    move(cx,cy,angle,follow,first);
    floating.classList.add('show');
  }

  const standard = e => !e.metaKey && !e.shiftKey && !e.ctrlKey && !e.altKey && !e.button;
  const modal = typeof photo.showModal === 'function';
  function open(dialog, origin) {
    hide();
    dialog.addEventListener('close', () => {
      // Native focus restoration can finish before close fires. Respect a subsequent Tab.
      if (document.activeElement !== origin && document.activeElement !== document.body) return;
      dismissed = projects.find(item => item.row.contains(origin));
      if (document.activeElement !== origin) origin.focus({preventScroll: true});
      if (active && active === dismissed) hide();
    }, {once:true});
    dialog.showModal();
    dialog.scrollTop = 0;
  }
  // A quick tap still opens the accessible viewer. Hold a thumbnail and slide
  // along the photos to peek, then lift to dismiss without following a link.
  let press, suppressClick;
  function peek(e) {
    clearTimeout(press.timer);
    suppressClick = press.picture;
    const item = projects.find(({row}) => {
      const r = row.getBoundingClientRect();
      return e.clientY >= r.top && e.clientY < r.bottom;
    });
    if (item) show(item, 'touch', e);
    else hide();
  }
  function endPress() {
    if (!press) return;
    clearTimeout(press.timer);
    press = null;
    if (trigger === 'touch') hide();
  }
  list.addEventListener('pointerdown', e => {
    endPress();
    suppressClick = null;
    const picture = e.target.closest('.picture');
    if (!picture || !modal || !e.isPrimary || e.pointerType !== 'touch') return;
    dismissed = null;
    picture.setPointerCapture(e.pointerId);
    press = {picture, id:e.pointerId, x:e.clientX, y:e.clientY, timer:setTimeout(() => peek(e), 190)};
  });
  list.addEventListener('pointermove', e => {
    if (press?.id !== e.pointerId) return;
    if (suppressClick) peek(e);
    else if (Math.hypot(e.clientX-press.x, e.clientY-press.y) > 9) endPress();
  });
  for (const event of ['pointerup','pointercancel','lostpointercapture']) {
    list.addEventListener(event, e => { if (press?.id === e.pointerId) endPress(); });
  }
  window.addEventListener('pagehide',endPress);
  window.addEventListener('blur',endPress);
  for (const item of projects) {
    const {row,link,picture,image,app} = item;
    function point(e) {
      if (e.pointerType === 'mouse' && e.buttons === 0) show(item, 'mouse', e);
    }
    row.addEventListener('pointerover', point);
    row.addEventListener('pointermove', point, {passive:true});
    row.addEventListener('pointerleave', () => {
      if (dismissed === item) dismissed = null;
    });
    row.addEventListener('focusin', e => {
      if (e.target.matches(':focus-visible') && matchMedia('(any-hover:hover)').matches) show(item,'keyboard');
    });
    row.addEventListener('focusout', e => {
      if (!row.contains(e.relatedTarget)) {
        dismissed = null;
        if (trigger === 'keyboard') hide();
      }
    });
    if (!modal) continue;
    picture.setAttribute('aria-haspopup','dialog');
    // A swipe that starts on a photo scrolls normally until a hold has opened the preview.
    picture.addEventListener('touchmove', e => {
      if (e.touches.length > 1) return endPress();
      if (press && suppressClick && e.cancelable) e.preventDefault();
    }, {passive:false});
    picture.addEventListener('click', e => {
      if (!standard(e)) return;
      e.preventDefault();
      if (suppressClick === picture && e.detail) {
        suppressClick = null;
        return;
      }
      const simulation = app ? workout() : null;
      const figure = photo.querySelector('figure');
      const footer = photo.querySelector('.photo-end');
      photo.setAttribute('aria-label',picture.getAttribute('aria-label'));
      figure.classList.toggle('pair',!!item.otherBrand);
      if (item.otherBrand) {
        footer.replaceChildren();
        figure.replaceChildren(...[link,item.otherBrand].map((brand,i) => {
          const action = brand.cloneNode(true);
          action.className = i ? 'primary second-brand' : 'primary';
          const img = item.frames[i].cloneNode();
          img.hidden = false;
          action.prepend(img);
          return action;
        }));
      } else {
        figure.replaceChildren(simulation ? simulation.card : image.cloneNode());
        const caption = document.createElement('span');
        caption.textContent = image.alt;
        const action = link.cloneNode();
        action.className = 'primary';
        action.textContent = app ? 'No Coast for Mac' : 'See Collection';
        footer.replaceChildren(caption,action);
      }
      open(photo,picture);
      if (simulation) runRide(simulation.set,true);
    });
  }

  list.addEventListener('pointerleave', () => { if (trigger === 'mouse') hide(); });
  list.addEventListener('pointercancel',hide);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { dismissed = active; hide(); }
    if (e.key === 'Tab') { dismissed = null; hide(); }
  });
  window.addEventListener('blur',hide);
  window.addEventListener('pagehide',hide);
  document.addEventListener('visibilitychange', () => { if (document.hidden) hide(); });
  window.addEventListener('resize',hide);
  window.addEventListener('scroll', () => {
    if (photo.open) return;
    if (trigger !== 'keyboard') return hide();
    const item = active;
    hide();
    show(item,'keyboard');
  },{passive:true});
  reduced.addEventListener?.('change',hide);
  if (!modal) return;
  for (const note of document.querySelectorAll('[data-note]')) {
    note.setAttribute('aria-haspopup','dialog');
    note.addEventListener('click', e => {
      if (!standard(e)) return;
      e.preventDefault();
      open(document.getElementById(note.dataset.note),note);
    });
  }
  document.querySelectorAll('dialog').forEach(dialog => {
    dialog.addEventListener('click', e => {
      if (e.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (e.clientX < rect.left || e.clientX > rect.right ||
          e.clientY < rect.top || e.clientY > rect.bottom) dialog.close();
    });
  });
})();
