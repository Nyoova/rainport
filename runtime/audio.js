// One-shot Foley and impact synthesis. Nothing loads or runs before a gesture.
(() => {
  'use strict';
  let ctx, output, noise, gravel, muted = false;
  const active = new Set(), last = new Map();
  const gaps = {
    select:.06, drop:.09, bat:.14, web:.15, smash:.21, punch:.16, impact:.083,
    crash:.27, car:.2, ko:.12, chain:.105, boss:1, win:.6, lose:.6, pause:.1,
    sonic:.245, quake:.36, crush:.25
  };
  const ambient = new Set(['impact','ko','crash','car']);
  const rnd = Math.random;

  function unlock() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio || muted) return;
    try {
      if (!ctx || ctx.state === 'closed') {
        ctx = new Audio({latencyHint:'interactive'});
        const limiter = ctx.createDynamicsCompressor();
        limiter.threshold.value = -14;
        limiter.knee.value = 8;
        limiter.ratio.value = 10;
        limiter.attack.value = .002;
        limiter.release.value = .14;
        output = ctx.createGain();
        output.gain.value = .57;
        output.connect(limiter).connect(ctx.destination);
        const hz = Math.min(48000,ctx.sampleRate);
        noise = ctx.createBuffer(1,Math.ceil(hz * 1.65),hz);
        const white = noise.getChannelData(0);
        for (let i = 0; i < white.length; ++i) white[i] = 2*rnd()-1;
        // Bake a cloud of tiny differently pitched fragments into a single voice.
        gravel = ctx.createBuffer(1,hz,hz);
        const bits = gravel.getChannelData(0);
        for (let j = 0; j < 86; ++j) {
          const glass = j%3 === 0, freq = glass ? 2700+rnd()*4400 : 120+rnd()*510;
          const start = Math.floor(hz*.84*rnd()**1.55), span = hz*(.025+.107*rnd());
          const step = 2*Math.PI*freq/hz, level = (glass ? .18 : .36)*(.4+.6*rnd());
          for (let i = 0; i < span; i++) {
            bits[start+i] += level*(.67*Math.sin(i*step)+.33*white[i])*(1-i/span)**4;
          }
        }
      }
      if (ctx.state !== 'running') ctx.resume().catch(()=>{});
    } catch (_) { ctx = null; }
  }

  function release(v) {
    active.delete(v);
    v.bus.gain.setTargetAtTime(0,ctx.currentTime,.004);
    for (const src of v.sources) src.stop(ctx.currentTime+.022);
  }
  function stop() {
    active.forEach(release);
    last.clear();
  }
  function mute(value) {
    muted = !!value;
    if (muted) stop();
  }

  function play(name,intensity=1) {
    if (!ctx || muted || ctx.state === 'closed' || !Object.hasOwn(gaps,name)) return;
    const t = ctx.currentTime;
    if (t - (last.get(name) ?? -10) < gaps[name]) return;
    if (active.size >= 8 && ambient.has(name)) return;
    if (active.size >= 12) {
      const oldest = [...active].find(a=>ambient.has(a.name)) || active.values().next().value;
      release(oldest);
    }
    last.set(name,t);
    const power = Math.min(4,Math.max(.25,Number(intensity)||1));
    const pitch = (.954+.092*rnd()) / power**.057;
    const v = {name,bus:ctx.createGain(),sources:new Set()};
    v.bus.gain.value = Math.min(1.25,power**.26);
    v.bus.connect(output);
    active.add(v);

    function envelope(src,node,delay,len,peak,rise,offset) {
      const gain = ctx.createGain(), a = t+delay, b = a+rise;
      gain.gain.setValueAtTime(0,a);
      gain.gain.linearRampToValueAtTime(peak,b);
      gain.gain.exponentialRampToValueAtTime(.0001,a+len);
      node.connect(gain).connect(v.bus);
      v.sources.add(src);
      src.onended = () => {
        v.sources.delete(src);
        if (!v.sources.size) { active.delete(v); v.bus.disconnect(); }
      };
      if (offset === undefined) src.start(a);
      else src.start(a,offset);
      src.stop(a+len+.002);
    }
    function tone(delay,len,start,end,peak,wave='sine',rise=.003) {
      const src = ctx.createOscillator();
      src.type = wave;
      src.frequency.setValueAtTime(start*pitch,t+delay);
      src.frequency.exponentialRampToValueAtTime(end*pitch,t+delay+len*.7);
      envelope(src,src,delay,len,peak,rise);
    }
    function air(delay,len,start,end,peak,rise=.003,type='bandpass') {
      const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter();
      src.buffer = noise;
      filter.type = type;
      filter.Q.value = type === 'lowpass' ? -.5 : .78;
      filter.frequency.setValueAtTime(start*pitch,t+delay);
      filter.frequency.exponentialRampToValueAtTime(end*pitch,t+delay+len*.83);
      src.connect(filter);
      envelope(src,filter,delay,len,peak,rise,.31*rnd());
    }
    function rubble(delay,level,speed) {
      const src = ctx.createBufferSource();
      src.buffer = gravel;
      src.playbackRate.value = speed*pitch;
      envelope(src,src,delay,1.18/speed,level,.028,0);
    }
    function body(delay,p=1) {
      tone(delay,.16,174,40,.65*p,'triangle');
      tone(delay+.014,.53,87,36,.5*p);
      air(delay,.33,1000,110,.82*p,.004,'lowpass');
    }
    switch (name) {
      case 'select':
        tone(0,.103,880,1630,.34,'triangle');
        air(0,.054,4100,2250,.30);
        break;
      case 'pause':
        air(0,.06,2700,600,.27);
        tone(0,.126,940,390,.255,'triangle');
        break;
      case 'drop':
        air(0,.57,4600,150,.65,.245);
        tone(.014,.43,960,80,.12,'triangle',.19);
        air(.095,.44,790,100,.91,.2,'lowpass');
        break;
      case 'web':
        air(0,.096,2600,6200,.46);
        tone(.01,.14,720,2180,.15,'triangle');
        air(.055,.31,5200,1100,.38,.039);
        tone(.13,.214,290,59,.27,'triangle');
        break;
      case 'bat':
        air(0,.204,6400,1700,.35);
        tone(0,.154,1450,142,.18,'sawtooth');
        for (const d of [.029,.084,.124]) air(d,.048,3300,740,.42);
        tone(.019,.233,202,56,.29,'triangle');
        break;
      case 'smash':
        body(0);
        air(0,.105,2840,370,.72);
        air(.016,.84,360,90,1.1,.049,'lowpass');
        rubble(.042,.8,.86);
        break;
      case 'punch':
        air(0,.14,3300,460,.77);
        body(.006,.93);
        air(.039,.45,1180,130,.63,.048);
        tone(.048,.18,264,42,.33,'triangle');
        break;
      case 'sonic':
        // A short pressure ramp, a double crack at the pass and a descending wake.
        air(0,.18,430,6400,.73,.104);
        tone(0,.138,128,580,.19,'triangle',.081);
        air(.087,.066,7600,1470,.54,.001);
        tone(.089,.222,164,40,.55,'triangle',.002);
        air(.118,.119,3400,420,.59,.001);
        air(.094,.46,1850,110,.76,.05);
        tone(.104,.31,434,49,.15,'sine',.018);
        break;
      case 'quake':
        // Concrete fractures first. Rubble falls back after the ground rolls.
        body(0,.91);
        air(0,.13,2700,400,.72,.001);
        tone(.032,.74,66,32,.52,'sine',.021);
        air(.019,.94,551,83,1.02,.075,'lowpass');
        rubble(.198,.84,1.19);
        air(.214,.382,900,150,.65,.008,'lowpass');
        rubble(.302,.61,1.54);
        break;
      case 'crush':
        // An up-front knuckle snap followed by a broader air blast and sub hit.
        air(0,.086,5380,1070,.63,.001);
        tone(0,.113,272,60,.73,'triangle',.002);
        tone(.009,.61,93,32,.71,'sine',.004);
        air(.016,.29,1520,224,.82,.009);
        air(.051,.69,842,90,1.12,.033,'lowpass');
        tone(.064,.33,135,40,.41,'triangle',.008);
        break;
      case 'impact':
        tone(0,.16,227,67,.48,'triangle');
        air(0,.113,2260,520,.41);
        tone(.006,.131,1327,792,.108);
        break;
      case 'crash':
        body(.017,.7);
        air(0,.21,5700,1900,.34);
        air(0,1.25,512,125,1.06,.15,'lowpass');
        rubble(.017,.9,1.1);
        rubble(.19,.79,.84);
        break;
      case 'car':
        tone(0,.35,349,114,.21,'triangle');
        air(0,.211,2530,410,.56);
        tone(0,.214,158,58,.35);
        rubble(.05,.46,1.53);
        break;
      case 'ko':
        air(0,.17,2600,900,.34);
        tone(0,.16,838,113,.13,'sawtooth');
        tone(.034,.31,143,44,.29,'triangle');
        rubble(.038,.41,1.89);
        break;
      case 'chain': {
        const f = 290+power*135;
        tone(0,.13,f*.62,f*1.38,.24,'triangle');
        tone(.039,.344,f*1.4,f*1.44,.143);
        tone(.04,.242,f*2.26,f*2.25,.067);
        air(.008,.137,1200,7200,.17,.025);
        break;
      }
      case 'boss':
        for (const d of [0,.37]) {
          tone(d,.42,267,510,.159,'sawtooth',.117);
          tone(d,.43,138,249,.235,'triangle',.118);
        }
        break;
      case 'win':
        air(0,.91,300,6200,.29,.24);
        tone(0,.49,142,1130,.226,'triangle',.182);
        tone(.231,.68,1130,1150,.21);
        tone(.235,.52,1794,1830,.08);
        break;
      case 'lose':
        tone(0,.97,272,35,.37,'triangle',.038);
        air(.03,.86,1060,120,.47,.069,'lowpass');
        break;
    }
  }
  window.SFX = {unlock,mute,play,stop};
})();
