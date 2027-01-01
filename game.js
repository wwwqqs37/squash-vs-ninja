// ============================================================
// 决斗场：暴躁窝瓜 VS 蓝衣忍徒 （火影忍者手游风 2.5D 平面格斗）
// ============================================================
(() => {
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');

  const W = 1280;
  const H = 720;
  const FLOOR_TOP = 496;     // 地板视觉上沿
  const Z_MIN = 516;         // 平面最上方可走线
  const Z_MAX = 666;         // 平面最下方可走线
  const Z_MID = (Z_MIN + Z_MAX) / 2;
  const LEFT_WALL = 72;
  const RIGHT_WALL = W - 72;
  const GRAVITY = 2200;
  const MAX_HP = 2800;
  const PROTECT_MAX = 560; // 单套连击满 560（约 20% 血量）自动触发保护替身
  const ROUND_TIME = 99;

  // 预加载角色图片
  const images = {
    squash: loadImg('assets/squash.png'),
    squashAvatar: loadImg('assets/squash_avatar.png'),
    ninjaHead: loadImg('assets/ninja_head.png'),
    ninjaAvatar: loadImg('assets/ninja_avatar.png')
  };
  function loadImg(src) {
    const im = new Image();
    im.src = src;
    return im;
  }

  // 自定义技能 SVG 图标（王者荣耀 / 火影手游风辨识度）
  const SKILL_SVGS = {
    squash: {
      sk1: `<path d="M20 6v14M13 14l7 7 7-7" stroke="#e0f2fe" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
            <path d="M8 29c4-5 20-5 24 0" stroke="#bef264" stroke-width="3.5" stroke-linecap="round" fill="none"/>
            <ellipse cx="20" cy="30" rx="11" ry="4" fill="#a3e635" stroke="#1a2e05" stroke-width="2"/>`,
      sk2: `<circle cx="20" cy="20" r="11" fill="#a3e635" stroke="#14532d" stroke-width="2.5"/>
            <path d="M13 16c4-6 12-4 13 3M27 24c-4 6-12 4-13-3" stroke="#fef08a" stroke-width="2.6" stroke-linecap="round" fill="none"/>
            <path d="M7 20l-4-2M7 24l-3 1" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`,
      scroll: `<path d="M20 6l12 5v9c0 8-5.5 13-12 15-6.5-2-12-7-12-15v-9l12-5z" fill="#fbbf24" stroke="#451a03" stroke-width="2.4"/>
               <path d="M20 11v18M13 19h14" stroke="#fff8c4" stroke-width="2.8" stroke-linecap="round"/>`,
      ult: `<path d="M20 4l5 10 11 1-8 7 2 11-10-5-10 5 2-11-8-7 11-1z" fill="#fef08a" stroke="#7f1d1d" stroke-width="2"/>
            <circle cx="20" cy="21" r="6" fill="#a3e635" stroke="#14532d" stroke-width="2"/>`
    },
    ninja: {
      sk1: `<path d="M7 27L29 9M11 31L33 13" stroke="#e0f2fe" stroke-width="3.2" stroke-linecap="round"/>
            <path d="M21 9h9v9" stroke="#67e8f9" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
            <path d="M6 21l6-2" stroke="#bae6fd" stroke-width="2.5" stroke-linecap="round"/>`,
      sk2: `<circle cx="20" cy="20" r="11" fill="#38bdf8" stroke="#0c4a6e" stroke-width="2"/>
            <circle cx="20" cy="20" r="5" fill="#fff"/>
            <path d="M12 12c6-4 14-1 16 6M28 28c-6 4-14 1-16-6" stroke="#e0f2fe" stroke-width="2.5" stroke-linecap="round" fill="none"/>`,
      scroll: `<path d="M22 5L11 21h9l-3 14 13-18h-9l1-12z" fill="#fde047" stroke="#1e3a8a" stroke-width="2" stroke-linejoin="round"/>`,
      ult: `<circle cx="20" cy="20" r="13" fill="none" stroke="#bae6fd" stroke-width="2.6" stroke-dasharray="6 3"/>
            <path d="M20 5l4 11 11 4-11 4-4 11-4-11-11-4 11-4z" fill="#7dd3fc" stroke="#fff" stroke-width="1.8"/>`
    }
  };

  // 角色设定数据（平衡性已调整：削弱窝瓜霸体，全面加强蓝衣忍徒！）
  const CHAR_DATA = {
    squash: {
      id: 'squash',
      name: '暴躁窝瓜',
      avatar: 'assets/squash_avatar.png',
      color: '#84cc16',
      accent: '#facc15',
      speed: 335,
      zSpeed: 195,
      jumpVel: -740,
      width: 96,
      height: 112,
      sk1: { name: '泰山压顶', cd: 7.5 },
      sk2: { name: '重瓜连滚', cd: 8.5 },
      scroll: { name: '霸体', cd: 20 },
      ult: { name: '巨瓜灭世陨落', short: '巨瓜陨落', sub: '奥 义 · 怒 瓜 降 临' }
    },
    ninja: {
      id: 'ninja',
      name: '蓝衣忍徒',
      avatar: 'assets/ninja_avatar.png',
      color: '#38bdf8',
      accent: '#60a5fa',
      speed: 445,
      zSpeed: 255,
      jumpVel: -820,
      width: 78,
      height: 132,
      sk1: { name: '蓝影瞬步', cd: 4.5 },
      sk2: { name: '追踪气弹', cd: 5.0 },
      scroll: { name: '雷电击', cd: 12 },
      ult: { name: '苍蓝八门终结', short: '苍蓝终结', sub: '奥 义 · 疾 风 爆 发' }
    }
  };

  // 游戏状态
  let selectedP1 = 'squash';
  let gameMode = 'ai'; // 'ai' | 'pvp'
  let aiDiff = 'normal'; // 'easy' | 'normal' | 'hard'
  let phase = 'menu'; // 'menu' | 'intro' | 'fight' | 'ko' | 'result'
  let phaseTimer = 0;
  let roundNum = 1;
  let roundTime = ROUND_TIME;
  let hitstop = 0;
  let shakeTime = 0;
  let shakePower = 0;
  let screenFlash = 0;
  let ultDarkAlpha = 0;
  let bgTime = 0;

  let p1 = null;
  let p2 = null;
  let p1Wins = 0;
  let p2Wins = 0;
  let projectiles = [];
  let particles = [];
  let logs = [];
  let afterimages = [];
  let floatTexts = [];
  let groundCracks = [];
  let petals = [];

  for (let i = 0; i < 22; i++) {
    petals.push({
      x: Math.random() * W,
      y: Math.random() * FLOOR_TOP,
      vx: -25 - Math.random() * 35,
      vy: 18 + Math.random() * 24,
      r: 3 + Math.random() * 4,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 3,
      pink: Math.random() > 0.35
    });
  }

  // 输入管理
  const keys = {};
  const justPressed = {};
  const P1_MAP = {
    left: 'KeyA', right: 'KeyD', up: 'KeyW', down: 'KeyS',
    jump: 'Space',
    attack: 'KeyJ', sub: 'KeyK', scroll: 'KeyL',
    skill1: 'KeyU', skill2: 'KeyI', ult: 'KeyO'
  };
  const P2_MAP = {
    left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown',
    jump: 'Numpad0',
    attack: 'Digit1', sub: 'Digit2', scroll: 'Digit3',
    skill1: 'Digit4', skill2: 'Digit5', ult: 'Digit6'
  };
  const P2_ALT = {
    attack: 'Numpad1', sub: 'Numpad2', scroll: 'Numpad3',
    skill1: 'Numpad4', skill2: 'Numpad5', ult: 'Numpad6'
  };

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (!keys[e.code]) justPressed[e.code] = true;
    keys[e.code] = true;
  });
  window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
  });

  // 360° 虚拟摇杆向量
  const joyVec = { x: 0, y: 0, active: false };
  const virtualHeld = { attack: false };

  function getMoveVector(player) {
    if (player.isAI) {
      return { x: player.aiMove.x, z: player.aiMove.z };
    }
    let mx = 0, mz = 0;
    const map = player.slot === 1 ? P1_MAP : P2_MAP;
    if (keys[map.left]) mx -= 1;
    if (keys[map.right]) mx += 1;
    if (keys[map.up]) mz -= 1;
    if (keys[map.down]) mz += 1;
    if (player.slot === 1 && joyVec.active) {
      mx = joyVec.x;
      mz = joyVec.y;
    }
    const len = Math.hypot(mx, mz);
    if (len > 1) { mx /= len; mz /= len; }
    return { x: mx, z: mz };
  }

  function isJust(player, action) {
    if (player.isAI) return !!player.aiJust[action];
    const map = player.slot === 1 ? P1_MAP : P2_MAP;
    if (justPressed[map[action]] || player.clickQueue[action]) return true;
    if (player.slot === 2 && P2_ALT[action] && justPressed[P2_ALT[action]]) return true;
    return false;
  }

  // 创建战士对象（2.5D：x 水平, z 平面纵深, h 离地高度）
  function createFighter(charId, slot, x, z, facing, isAI) {
    const d = CHAR_DATA[charId];
    return {
      slot,
      charId,
      data: d,
      isAI,
      x,
      z,
      h: 0,
      vx: 0,
      vz: 0,
      vh: 0,
      facing,
      hp: MAX_HP,
      maxHp: MAX_HP,
      beans: 1,
      state: 'idle', // idle | walk | jump | attack | sk1 | sk2 | ult | hurt | knockdown | dead
      stateTime: 0,
      attackStep: 0,
      comboWindow: 0,
      attackDidHit: false,
      attackBuffer: 0,
      hitstun: 0,
      invuln: 0,
      armorTime: 0,
      protectDmg: 0,
      protectFlash: 0,
      cds: { sk1: 0, sk2: 0, sub: 0, scroll: 0 },
      comboCount: 0,
      comboDmg: 0,
      comboTimer: 0,
      maxCombo: 0,
      totalDealt: 0,
      animTime: 0,
      squashX: 1,
      squashY: 1,
      ultPhase: 0,
      ultHits: 0,
      sk1Phase: 0,
      sk1TargetX: x,
      sk1TargetZ: z,
      sk2Hits: 0,
      clickQueue: {},
      aiMove: { x: 0, z: 0 },
      aiJust: {},
      aiDecisionTimer: 0
    };
  }

  const $ = (id) => document.getElementById(id);
  const hud = $('hud');
  const startOverlay = $('start-overlay');
  const resultOverlay = $('result-overlay');
  const announce = $('announce');
  const announceText = $('announce-text');
  const ultCutin = $('ult-cutin');

  // 菜单事件
  document.querySelectorAll('.char-card').forEach(card => {
    card.addEventListener('click', () => {
      document.querySelectorAll('.char-card').forEach(c => c.classList.remove('active'));
      card.classList.add('active');
      selectedP1 = card.dataset.char;
    });
  });

  document.querySelectorAll('[data-mode]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-mode]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      gameMode = btn.dataset.mode;
      $('diff-group').style.opacity = gameMode === 'ai' ? '1' : '0.35';
    });
  });

  document.querySelectorAll('[data-diff]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-diff]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      aiDiff = btn.dataset.diff;
    });
  });

  $('btn-start').addEventListener('click', startMatch);
  $('btn-rematch').addEventListener('click', startMatch);
  $('btn-back-menu').addEventListener('click', goMenu);
  $('btn-menu-mini').addEventListener('click', goMenu);

  function goMenu() {
    phase = 'menu';
    resultOverlay.classList.add('hidden');
    hud.classList.add('hidden');
    $('btn-menu-mini').classList.add('hidden');
    startOverlay.classList.remove('hidden');
  }

  $('btn-mute').addEventListener('click', () => {
    const m = window.sound.toggleMute();
    $('btn-mute').textContent = m ? '🔇' : '🔊';
  });

  // 全屏切换
  $('btn-fs').addEventListener('click', () => {
    const el = document.documentElement;
    const isFs = document.fullscreenElement || document.webkitFullscreenElement;
    if (!isFs) {
      const req = el.requestFullscreen || el.webkitRequestFullscreen;
      if (req) req.call(el).catch(() => {});
      if (screen.orientation && screen.orientation.lock) {
        screen.orientation.lock('landscape').catch(() => {});
      }
    } else {
      const exit = document.exitFullscreen || document.webkitExitFullscreen;
      if (exit) exit.call(document).catch(() => {});
    }
  });

  window.addEventListener('pointerdown', () => window.sound.ensure(), { once: true });
  $('game-shell').addEventListener('contextmenu', (e) => e.preventDefault());

  // 一键强制横屏（无视系统竖屏锁定 / 微信内置浏览器）
  let rotateDismissed = false;
  let forceLandscape = false;
  const gameShell = $('game-shell');

  function setForceLandscape(on) {
    forceLandscape = on;
    gameShell.classList.toggle('force-landscape', on);
    $('btn-rotate-toggle').textContent = on ? '↺' : '↻';
    if (on) {
      $('rotate-overlay').classList.add('hidden');
      if (screen.orientation && screen.orientation.lock) {
        screen.orientation.lock('landscape').then(() => {
          if (window.innerWidth > window.innerHeight) {
            forceLandscape = false;
            gameShell.classList.remove('force-landscape');
            $('btn-rotate-toggle').textContent = '↻';
          }
        }).catch(() => {});
      }
    }
    resetJoy();
  }

  function checkOrientation() {
    const isPortrait = window.innerHeight > window.innerWidth;
    if (!isPortrait && forceLandscape) {
      forceLandscape = false;
      gameShell.classList.remove('force-landscape');
      $('btn-rotate-toggle').textContent = '↻';
    }
    const isMobileSize = window.innerWidth <= 920 || window.matchMedia('(pointer: coarse)').matches;
    $('rotate-overlay').classList.toggle('hidden', !(isPortrait && isMobileSize && !rotateDismissed && !forceLandscape));
  }

  $('btn-force-landscape').addEventListener('click', () => {
    window.sound.ensure();
    setForceLandscape(true);
  });
  $('btn-rotate-toggle').addEventListener('click', () => setForceLandscape(!forceLandscape));
  $('btn-dismiss-rotate').addEventListener('click', () => {
    rotateDismissed = true;
    $('rotate-overlay').classList.add('hidden');
  });
  window.addEventListener('resize', checkOrientation);
  window.addEventListener('orientationchange', checkOrientation);
  checkOrientation();

  // 技能按钮多指触控 + 按住普攻连打
  let holdAttackTimer = 0;
  let attackPointerId = null;
  document.querySelectorAll('.skill-btn').forEach(btn => {
    const action = btn.dataset.action;
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (btn.setPointerCapture) {
        try { btn.setPointerCapture(e.pointerId); } catch {}
      }
      if (!p1 || phase !== 'fight') return;
      p1.clickQueue[action] = true;
      if (action === 'attack') {
        attackPointerId = e.pointerId;
        virtualHeld.attack = true;
        holdAttackTimer = 0.16;
      }
    });
    const release = (e) => {
      if (action === 'attack' && (attackPointerId === null || e.pointerId === attackPointerId)) {
        virtualHeld.attack = false;
        attackPointerId = null;
      }
    };
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointercancel', release);
  });

  // 360° 虚拟摇杆（支持 90° 强制横屏坐标逆变换）
  const joyBase = $('joystick-base');
  const joyKnob = $('joystick-knob');
  const joyArrows = {
    up: joyBase.querySelector('.joy-arrow.up'),
    down: joyBase.querySelector('.joy-arrow.down'),
    left: joyBase.querySelector('.joy-arrow.left'),
    right: joyBase.querySelector('.joy-arrow.right')
  };
  let joyPointerId = null;

  function setJoyFromEvent(e) {
    const rect = joyBase.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = Math.min(rect.width, rect.height) * 0.36;
    const sx = e.clientX - cx;
    const sy = e.clientY - cy;
    let dx = forceLandscape ? sy : sx;
    let dy = forceLandscape ? -sx : sy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;

    const nx = dx / maxR;
    const ny = dy / maxR;
    joyVec.active = Math.hypot(nx, ny) > 0.16;
    joyVec.x = joyVec.active ? nx : 0;
    joyVec.y = joyVec.active ? ny : 0;

    joyArrows.left.classList.toggle('active', nx < -0.25);
    joyArrows.right.classList.toggle('active', nx > 0.25);
    joyArrows.up.classList.toggle('active', ny < -0.25);
    joyArrows.down.classList.toggle('active', ny > 0.25);
  }

  function resetJoy() {
    joyPointerId = null;
    joyVec.active = false;
    joyVec.x = 0;
    joyVec.y = 0;
    joyKnob.style.transform = 'translate(0px, 0px)';
    joyArrows.left.classList.remove('active');
    joyArrows.right.classList.remove('active');
    joyArrows.up.classList.remove('active');
    joyArrows.down.classList.remove('active');
  }

  joyBase.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    joyPointerId = e.pointerId;
    try { joyBase.setPointerCapture(e.pointerId); } catch {}
    setJoyFromEvent(e);
  });
  joyBase.addEventListener('pointermove', (e) => {
    if (joyPointerId !== e.pointerId) return;
    e.preventDefault();
    setJoyFromEvent(e);
  });
  joyBase.addEventListener('pointerup', (e) => {
    if (joyPointerId === e.pointerId) resetJoy();
  });
  joyBase.addEventListener('pointercancel', (e) => {
    if (joyPointerId === e.pointerId) resetJoy();
  });

  function startMatch() {
    window.sound.ensure();
    startOverlay.classList.add('hidden');
    resultOverlay.classList.add('hidden');
    hud.classList.remove('hidden');
    $('btn-menu-mini').classList.remove('hidden');
    p1Wins = 0;
    p2Wins = 0;
    roundNum = 1;
    initRound();
  }

  function initRound() {
    const p2Char = selectedP1 === 'squash' ? 'ninja' : 'squash';
    const prevBeans1 = p1 && roundNum > 1 ? p1.beans : 1;
    const prevBeans2 = p2 && roundNum > 1 ? p2.beans : 1;
    const prevMaxC1 = p1 && roundNum > 1 ? p1.maxCombo : 0;
    const prevMaxC2 = p2 && roundNum > 1 ? p2.maxCombo : 0;
    const prevDmg1 = p1 && roundNum > 1 ? p1.totalDealt : 0;
    const prevDmg2 = p2 && roundNum > 1 ? p2.totalDealt : 0;

    p1 = createFighter(selectedP1, 1, 300, Z_MID, 1, false);
    p2 = createFighter(p2Char, 2, W - 300, Z_MID, -1, gameMode === 'ai');
    p1.beans = Math.min(4, prevBeans1);
    p2.beans = Math.min(4, prevBeans2);
    p1.maxCombo = prevMaxC1;
    p2.maxCombo = prevMaxC2;
    p1.totalDealt = prevDmg1;
    p2.totalDealt = prevDmg2;

    projectiles = [];
    particles = [];
    logs = [];
    afterimages = [];
    floatTexts = [];
    groundCracks = [];
    roundTime = ROUND_TIME;
    hitstop = 0;
    ultDarkAlpha = 0;

    syncStaticHud();
    updateHud();

    phase = 'intro';
    phaseTimer = 1.6;
    showAnnounce(`第 ${roundNum} 回合`);
    window.sound.bell();
  }

  function syncStaticHud() {
    $('p1-avatar').src = p1.data.avatar;
    $('p1-name').textContent = p1.data.name;
    $('p2-avatar').src = p2.data.avatar;
    $('p2-name').textContent = p2.data.name;
    $('p2-tag').textContent = gameMode === 'ai' ? 'AI' : 'P2';
    $('p2-legend').classList.toggle('hidden', gameMode !== 'pvp');
    $('round-label').textContent = `第 ${roundNum} 回合`;

    const svgs = SKILL_SVGS[p1.charId];
    $('p1-sk1-svg').innerHTML = svgs.sk1;
    $('p1-sk1-name').textContent = p1.data.sk1.name;
    $('p1-sk2-svg').innerHTML = svgs.sk2;
    $('p1-sk2-name').textContent = p1.data.sk2.name;
    $('p1-scroll-svg').innerHTML = svgs.scroll;
    $('p1-scroll-name').textContent = p1.data.scroll.name;
    $('p1-ult-svg').innerHTML = svgs.ult;
    $('p1-ult-name').textContent = p1.data.ult.short;

    document.querySelectorAll('#p1-rounds .pip').forEach((el, i) => el.classList.toggle('won', i < p1Wins));
    document.querySelectorAll('#p2-rounds .pip').forEach((el, i) => el.classList.toggle('won', i < p2Wins));
  }

  function showAnnounce(text) {
    announceText.textContent = text;
    announce.classList.remove('hidden');
    announceText.style.animation = 'none';
    void announceText.offsetWidth;
    announceText.style.animation = '';
  }

  function hideAnnounce() {
    announce.classList.add('hidden');
  }

  function triggerUltCutin(fighter) {
    $('cutin-img').src = fighter.data.avatar;
    $('cutin-sub').textContent = fighter.data.ult.sub;
    $('cutin-title').textContent = fighter.data.ult.name;
    ultCutin.classList.toggle('blue', fighter.charId === 'ninja');
    ultCutin.classList.remove('hidden');
    const strip = ultCutin.querySelector('.cutin-strip');
    ultCutin.style.animation = 'none';
    strip.style.animation = 'none';
    void ultCutin.offsetWidth;
    ultCutin.style.animation = '';
    strip.style.animation = '';
    setTimeout(() => ultCutin.classList.add('hidden'), 880);
    window.sound.ultCutin();
  }

  function addShake(power, time) {
    shakePower = Math.max(shakePower, power);
    shakeTime = Math.max(shakeTime, time);
  }

  function addFloatText(x, y, text, color = '#fff', size = 24) {
    let adjY = y;
    for (const ft of floatTexts) {
      if (Math.abs(ft.x - x) < 110 && Math.abs(ft.y - adjY) < 28) {
        adjY = Math.min(adjY, ft.y - 28);
      }
    }
    floatTexts.push({ x, y: adjY, text, color, size, vy: -90, life: 0.72, maxLife: 0.72 });
  }

  function spawnBurst(x, y, color, count = 14, speed = 280, size = 6) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 0.85) * speed;
      particles.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 60,
        size: size * (0.5 + Math.random() * 0.8),
        color,
        life: 0.25 + Math.random() * 0.35,
        maxLife: 0.6,
        grav: 520
      });
    }
  }

  function spawnSmoke(x, y, count = 12) {
    for (let i = 0; i < count; i++) {
      particles.push({
        x: x + (Math.random() - 0.5) * 44,
        y: y - Math.random() * 60,
        vx: (Math.random() - 0.5) * 160,
        vy: -40 - Math.random() * 120,
        size: 16 + Math.random() * 18,
        color: 'rgba(240,245,255,0.85)',
        life: 0.4 + Math.random() * 0.3,
        maxLife: 0.7,
        grav: -40
      });
    }
  }

  function spawnAfterimage(f, tint) {
    afterimages.push({
      charId: f.charId,
      x: f.x, z: f.z, h: f.h, facing: f.facing,
      state: f.state, animTime: f.animTime,
      squashX: f.squashX, squashY: f.squashY,
      tint,
      life: 0.22,
      maxLife: 0.22
    });
  }

  function gainBean(f, n = 1) {
    if (f.beans < 4) {
      f.beans = Math.min(4, f.beans + n);
      window.sound.bean();
      addFloatText(f.x, f.z - f.h - f.data.height - 20, '+1 奥义点', '#fbbf24', 18);
    }
  }

  // 伤害结算（含破霸体、连击保护、浮空）
  function applyHit(attacker, defender, opts) {
    if (defender.state === 'dead' || phase !== 'fight') return false;
    if (defender.invuln > 0) return false;
    if (defender.protectFlash > 0 && !opts.ignoreProtect) return false;

    const {
      dmg = 40,
      kbX = 180,
      kbH = 220, // 正值代表向上浮空
      hitstun = 0.38,
      hitstopDur = 0.045,
      heavy = false,
      grantBean = false,
      breaksArmor = false,
      color = attacker.data.color,
      knockdown = false
    } = opts;

    const hitX = (attacker.x + defender.x) / 2;
    const hitY = (defender.z - defender.h) - defender.data.height * 0.55;

    // 破霸体（蓝衣忍徒雷电击专门克制窝瓜霸体！）
    let hasArmor = defender.armorTime > 0;
    if (hasArmor && breaksArmor) {
      defender.armorTime = 0;
      hasArmor = false;
      addFloatText(defender.x, defender.z - defender.h - defender.data.height - 34, '破霸体!', '#38bdf8', 24);
      spawnBurst(hitX, hitY, '#fde047', 22, 420, 7);
    }

    // 霸体减伤（已由 0.55 削弱至 0.72，避免窝瓜硬扛不掉血）
    const finalDmg = Math.round(hasArmor ? dmg * 0.72 : dmg);
    defender.hp = Math.max(0, defender.hp - finalDmg);
    attacker.totalDealt += finalDmg;

    attacker.comboCount += 1;
    attacker.comboDmg += finalDmg;
    attacker.comboTimer = 1.65;
    attacker.maxCombo = Math.max(attacker.maxCombo, attacker.comboCount);

    if (grantBean && !attacker.attackDidHit) {
      gainBean(attacker, 1);
    }

    hitstop = Math.max(hitstop, hitstopDur);
    addShake(heavy ? 12 : 5, heavy ? 0.22 : 0.09);
    spawnBurst(hitX, hitY, heavy ? '#fef08a' : color, heavy ? 20 : 11, heavy ? 390 : 250, heavy ? 7 : 5);
    addFloatText(
      defender.x + (Math.random() - 0.5) * 28,
      defender.z - defender.h - defender.data.height - 8,
      `-${finalDmg}`,
      heavy ? '#fbbf24' : '#ffffff',
      heavy ? 30 : 22
    );
    window.sound.hit(heavy);

    if (defender.hp <= 0) {
      defender.state = 'dead';
      defender.vx = Math.sign(defender.x - attacker.x || attacker.facing) * 380;
      defender.vh = -540;
      triggerKO(attacker);
      return true;
    }

    if (hasArmor) return true;

    // 连击受击保护条（满 PROTECT_MAX 自动触发火影式「保护·自动替身」无敌脱离！）
    defender.protectDmg = Math.min(PROTECT_MAX, defender.protectDmg + finalDmg);
    if (defender.protectDmg >= PROTECT_MAX && !opts.ignoreProtect) {
      defender.protectDmg = PROTECT_MAX;
      defender.protectFlash = 1.45;
      defender.invuln = 1.35;
      // 原地留下木桩替身并向安全方向弹开闪现，期间对手攻击完全打不到！
      logs.push({ x: defender.x, z: defender.z, life: 1.2, maxLife: 1.2 });
      spawnSmoke(defender.x, defender.z - defender.h, 14);
      window.sound.sub();
      const escDir = Math.sign(defender.x - attacker.x || attacker.facing);
      defender.state = 'knockdown';
      defender.stateTime = 0;
      defender.hitstun = 0.6;
      defender.vx = escDir * 440;
      defender.vz = (defender.z > Z_MID ? -1 : 1) * 160;
      defender.vh = -460;
      addFloatText(defender.x, defender.z - defender.h - defender.data.height - 34, '保护 · 自动替身!', '#fef08a', 24);
      return true;
    }

    defender.state = knockdown ? 'knockdown' : 'hurt';
    defender.stateTime = 0;
    defender.hitstun = Math.max(defender.hitstun, hitstun);
    const dir = Math.sign(defender.x - attacker.x || attacker.facing);
    defender.vx = dir * kbX;
    defender.vz = 0;
    if (kbH > 0 || defender.h > 0) {
      defender.vh = Math.min(defender.vh, -kbH);
    }
    defender.squashX = 0.78;
    defender.squashY = 1.24;
    return true;
  }

  function triggerKO(winner) {
    phase = 'ko';
    phaseTimer = 2.1;
    hitstop = 0.24;
    addShake(18, 0.45);
    screenFlash = 0.85;
    window.sound.ko();
    showAnnounce('K.O.');
    if (winner.slot === 1) p1Wins++;
    else p2Wins++;
    syncStaticHud();
  }

  // 技能释放
  function tryUseSubstitution(f, opp) {
    if (f.cds.sub > 0 || f.state === 'dead' || f.state === 'ult') return false;
    f.cds.sub = 15;
    logs.push({ x: f.x, z: f.z, life: 1.4, maxLife: 1.4 });
    spawnSmoke(f.x, f.z - f.h, 16);
    window.sound.sub();

    // 瞬移到对手身后同 Y 平面
    const behindX = opp.x - opp.facing * 125;
    f.x = Math.max(LEFT_WALL + 20, Math.min(RIGHT_WALL - 20, behindX));
    f.z = Math.max(Z_MIN, Math.min(Z_MAX, opp.z));
    f.h = 0;
    f.vx = 0; f.vz = 0; f.vh = 0;
    f.facing = opp.x >= f.x ? 1 : -1;
    f.state = 'idle';
    f.hitstun = 0;
    f.invuln = 0.75;
    f.protectDmg = 0;
    spawnSmoke(f.x, f.z, 10);
    addFloatText(f.x, f.z - f.data.height - 20, '替身术!', '#f8fafc', 22);
    return true;
  }

  function tryUseScroll(f, opp) {
    if (f.cds.scroll > 0) return false;
    if (!['idle', 'walk', 'jump', 'attack'].includes(f.state)) return false;
    f.cds.scroll = f.data.scroll.cd;

    if (f.charId === 'squash') {
      // 削弱后：2.6 秒霸体（CD 20s，可被雷电击破除！）
      f.armorTime = 2.6;
      spawnBurst(f.x, f.z - 50, '#fbbf24', 18, 240, 6);
      addFloatText(f.x, f.z - f.data.height - 22, '霸体 (2.6s)', '#fbbf24', 20);
      window.sound.armor();
    } else {
      // 加强后：天雷直接锁定对手 (x, z)，高伤 + 破霸体！
      projectiles.push({
        type: 'thunder',
        owner: f,
        x: opp.x,
        z: opp.z,
        life: 0.45,
        maxLife: 0.45,
        didHit: false
      });
      addFloatText(opp.x, opp.z - 170, '破霸体·雷电击!', '#7dd3fc', 22);
      window.sound.thunder();
      addShake(10, 0.25);
    }
    return true;
  }

  function startAttack(f) {
    if (f.state === 'attack') {
      f.attackBuffer = 0.24;
      return;
    }
    if (!['idle', 'walk', 'jump'].includes(f.state)) return;
    f.state = 'attack';
    f.stateTime = 0;
    f.attackDidHit = false;
    f.attackStep = f.comboWindow > 0 ? (f.attackStep % 4) + 1 : 1;
    f.comboWindow = 0.56;
    f.vx = f.facing * (f.attackStep === 4 ? 330 : 195);
    f.vz = 0;
    if (f.attackStep === 3 && f.charId === 'squash' && f.h <= 2) {
      f.vh = -320;
    }
    window.sound.whoosh();
  }

  function startSkill1(f, opp) {
    if (f.cds.sk1 > 0) return false;
    if (!['idle', 'walk', 'jump', 'attack'].includes(f.state)) return false;
    f.cds.sk1 = f.data.sk1.cd;
    f.state = 'sk1';
    f.stateTime = 0;
    f.attackDidHit = false;
    f.sk1Phase = 0;
    f.sk1TargetX = opp.x;
    f.sk1TargetZ = opp.z;
    f.facing = opp.x >= f.x ? 1 : -1;
    window.sound.whoosh();
    if (f.charId === 'squash') {
      f.invuln = 0.28;
      addFloatText(f.x, f.z - f.data.height - 20, '嗯?!', '#bef264', 28);
    } else {
      // 加强：蓝影瞬步带更长无敌帧 + 轻微纵深吸附
      f.invuln = 0.44;
      addFloatText(f.x, f.z - f.data.height - 18, '蓝影瞬步!', '#7dd3fc', 22);
      f.vx = f.facing * 940;
    }
    return true;
  }

  function startSkill2(f, opp) {
    if (f.cds.sk2 > 0) return false;
    if (!['idle', 'walk', 'jump', 'attack'].includes(f.state)) return false;
    f.cds.sk2 = f.data.sk2.cd;
    f.state = 'sk2';
    f.stateTime = 0;
    f.attackDidHit = false;
    f.sk2Hits = 0;
    f.facing = opp.x >= f.x ? 1 : -1;
    if (f.charId === 'squash') {
      // 削弱：只有前 0.42s 带霸体
      f.armorTime = Math.max(f.armorTime, 0.42);
      f.vx = f.facing * 650;
      f.vz = Math.sign(opp.z - f.z) * Math.min(80, Math.abs(opp.z - f.z) * 1.4);
      addFloatText(f.x, f.z - f.data.height - 18, '重瓜连滚!', '#bef264', 20);
      window.sound.whoosh();
    } else {
      f.vx = -f.facing * 90;
      f.vz = 0;
      addFloatText(f.x, f.z - f.data.height - 18, '追踪螺旋气弹!', '#7dd3fc', 20);
      projectiles.push({
        type: 'orb',
        owner: f,
        x: f.x + f.facing * 56,
        z: f.z,
        h: 64,
        vx: f.facing * 680,
        r: 30,
        life: 1.65,
        maxLife: 1.65,
        hits: 0,
        hitTimer: 0
      });
      window.sound.energy();
    }
    return true;
  }

  function startUlt(f, opp) {
    if (f.beans < 4) return false;
    if (!['idle', 'walk', 'jump', 'attack'].includes(f.state)) return false;
    f.beans = 0;
    f.state = 'ult';
    f.stateTime = 0;
    f.ultPhase = 0;
    f.ultHits = 0;
    f.invuln = 2.0;
    f.vx = 0; f.vz = 0; f.vh = 0;
    f.facing = opp.x >= f.x ? 1 : -1;
    ultDarkAlpha = 0.78;
    hitstop = 0.25;
    triggerUltCutin(f);
    return true;
  }

  // 2.5D 智能 AI
  function updateAI(ai, opp, dt) {
    ai.aiJust = {};
    ai.aiDecisionTimer -= dt;
    const dx = opp.x - ai.x;
    const dz = opp.z - ai.z;
    const distX = Math.abs(dx);
    const distZ = Math.abs(dz);
    const dirX = dx >= 0 ? 1 : -1;

    const rate = aiDiff === 'easy' ? 0.34 : aiDiff === 'normal' ? 0.16 : 0.08;
    const aggro = aiDiff === 'easy' ? 0.42 : aiDiff === 'normal' ? 0.72 : 0.92;
    const subChance = aiDiff === 'easy' ? 0.08 : aiDiff === 'normal' ? 0.24 : 0.46;

    if ((ai.state === 'hurt' || ai.state === 'knockdown') && ai.cds.sub <= 0) {
      if (ai.aiDecisionTimer <= 0 && Math.random() < subChance) {
        ai.aiJust.sub = true;
        ai.aiDecisionTimer = 0.5;
      }
      return;
    }

    if (ai.aiDecisionTimer > 0) return;
    ai.aiDecisionTimer = rate + Math.random() * 0.12;
    ai.aiMove = { x: 0, z: 0 };

    // 若对手窝瓜正在泰山压顶蓄力或重瓜连滚，尝试纵深走位躲避！
    if ((opp.state === 'sk1' || opp.state === 'sk2') && distZ < 75 && Math.random() < 0.5 * aggro) {
      ai.aiMove.z = ai.z > Z_MID ? -1 : 1;
      ai.aiMove.x = -dirX * 0.35;
      return;
    }

    if (ai.beans >= 4 && distX < 380 && distZ < 110 && Math.random() < aggro * 0.85) {
      ai.aiJust.ult = true;
      return;
    }
    if (ai.cds.scroll <= 0 && distX < 420 && Math.random() < 0.26 * aggro) {
      // 蓝衣忍徒看到窝瓜开霸体立刻用雷电击破霸体！
      if (ai.charId === 'ninja' && opp.armorTime > 0) {
        ai.aiJust.scroll = true;
        return;
      }
      if (Math.random() < 0.5) {
        ai.aiJust.scroll = true;
        return;
      }
    }

    // 中距离对线起手
    if (distX > 140 && distX < 460 && distZ < 90 && Math.random() < 0.48 * aggro) {
      if (ai.cds.sk1 <= 0 && Math.random() < 0.55) { ai.aiJust.skill1 = true; return; }
      if (ai.cds.sk2 <= 0) { ai.aiJust.skill2 = true; return; }
    }

    // 先对准 Y/Z 轴，再靠拢 X 轴出拳
    if (distZ > 36) {
      ai.aiMove.z = dz > 0 ? 1 : -1;
    }
    if (distX > 102) {
      ai.aiMove.x = dirX;
    } else if (distZ <= 58) {
      if (Math.random() < aggro) {
        ai.aiJust.attack = true;
      } else {
        ai.aiMove.x = -dirX * 0.6;
      }
      if (ai.comboCount >= 2 && ai.cds.sk1 <= 0 && Math.random() < 0.5) {
        ai.aiJust.skill1 = true;
      }
    }
  }

  // 更新角色
  function updateFighter(f, opp, dt) {
    f.animTime += dt;
    f.stateTime += dt;
    f.squashX += (1 - f.squashX) * Math.min(1, dt * 14);
    f.squashY += (1 - f.squashY) * Math.min(1, dt * 14);

    if (f.invuln > 0) f.invuln = Math.max(0, f.invuln - dt);
    if (f.armorTime > 0) f.armorTime = Math.max(0, f.armorTime - dt);
    if (f.protectFlash > 0) {
      f.protectFlash = Math.max(0, f.protectFlash - dt);
      if (f.protectFlash <= 0) f.protectDmg = 0;
    } else if (!['hurt', 'knockdown'].includes(f.state) && f.protectDmg > 0) {
      // 脱战后保护条缓慢回落
      f.protectDmg = Math.max(0, f.protectDmg - 140 * dt);
    }
    if (f.comboWindow > 0) f.comboWindow = Math.max(0, f.comboWindow - dt);
    if (f.attackBuffer > 0) f.attackBuffer = Math.max(0, f.attackBuffer - dt);
    for (const k of Object.keys(f.cds)) {
      if (f.cds[k] > 0) f.cds[k] = Math.max(0, f.cds[k] - dt);
    }

    if (f.comboTimer > 0) {
      f.comboTimer -= dt;
      if (f.comboTimer <= 0) {
        f.comboCount = 0;
        f.comboDmg = 0;
      }
    }

    if (f.isAI && phase === 'fight') updateAI(f, opp, dt);
    if (phase === 'fight' && isJust(f, 'sub')) tryUseSubstitution(f, opp);

    if (f.state === 'dead') {
      f.vx *= Math.pow(0.25, dt);
      f.vz = 0;
    } else if (f.state === 'hurt' || f.state === 'knockdown') {
      f.hitstun -= dt;
      f.vx *= Math.pow(0.08, dt);
      f.vz = 0;
      if (f.h <= 1 && f.hitstun <= 0) {
        f.state = 'idle';
      }
    } else if (f.state === 'attack') {
      updateAttackState(f, opp, dt);
    } else if (f.state === 'sk1') {
      updateSkill1State(f, opp, dt);
    } else if (f.state === 'sk2') {
      updateSkill2State(f, opp, dt);
    } else if (f.state === 'ult') {
      updateUltState(f, opp, dt);
    } else if (phase === 'fight') {
      // 360° 平面移动
      const mv = getMoveVector(f);
      const moving = Math.hypot(mv.x, mv.z) > 0.08;
      if (Math.abs(mv.x) > 0.12) {
        f.facing = mv.x > 0 ? 1 : -1;
      } else {
        f.facing = opp.x >= f.x ? 1 : -1;
      }

      if (moving) {
        f.vx = mv.x * f.data.speed;
        f.vz = mv.z * f.data.zSpeed;
        if (f.h <= 1) f.state = 'walk';
      } else {
        f.vx *= Math.pow(0.005, dt);
        f.vz *= Math.pow(0.005, dt);
        if (f.h <= 1) f.state = 'idle';
      }

      if (isJust(f, 'jump') && f.h <= 1) {
        f.vh = f.data.jumpVel;
        f.state = 'jump';
        f.squashX = 0.85;
        f.squashY = 1.18;
        window.sound.jump();
      }

      if (isJust(f, 'ult')) startUlt(f, opp);
      else if (isJust(f, 'skill1')) startSkill1(f, opp);
      else if (isJust(f, 'skill2')) startSkill2(f, opp);
      else if (isJust(f, 'scroll')) tryUseScroll(f, opp);
      else if (isJust(f, 'attack')) startAttack(f);
    } else {
      f.vx *= Math.pow(0.01, dt);
      f.vz = 0;
      f.state = f.state === 'dead' ? 'dead' : 'idle';
    }

    // 物理积分（x, z 平面 + h 高度）
    f.x += f.vx * dt;
    f.z += f.vz * dt;

    if (!(f.state === 'sk1' && f.charId === 'squash' && f.sk1Phase === 1) &&
        !(f.state === 'ult' && f.charId === 'squash' && f.ultPhase === 0)) {
      f.vh += GRAVITY * dt;
      f.h -= f.vh * dt;
    }

    // 落地与弹地
    if (f.h < 0) {
      const impact = f.vh;
      f.h = 0;
      if (f.state === 'knockdown' && impact > 360) {
        f.vh = -impact * 0.36;
        addShake(5, 0.08);
        spawnSmoke(f.x, f.z, 4);
      } else {
        f.vh = 0;
        if (impact > 420) {
          f.squashX = 1.22;
          f.squashY = 0.8;
        }
        if (f.state === 'jump') f.state = 'idle';
      }
    }

    // 边界钳制
    if (f.x < LEFT_WALL) {
      f.x = LEFT_WALL;
      if ((f.state === 'hurt' || f.state === 'knockdown') && f.vx < -240) f.vx = -f.vx * 0.45;
      else f.vx = 0;
    }
    if (f.x > RIGHT_WALL) {
      f.x = RIGHT_WALL;
      if ((f.state === 'hurt' || f.state === 'knockdown') && f.vx > 240) f.vx = -f.vx * 0.45;
      else f.vx = 0;
    }
    f.z = Math.max(Z_MIN, Math.min(Z_MAX, f.z));

    f.clickQueue = {};
  }

  function updateAttackState(f, opp, dt) {
    const isNinja = f.charId === 'ninja';
    const dur = f.attackStep === 4 ? (isNinja ? 0.28 : 0.35) : (isNinja ? 0.20 : 0.25);
    f.vx *= Math.pow(0.08, dt);
    f.vz *= Math.pow(0.08, dt);

    if (!f.attackDidHit && f.stateTime >= 0.05 && f.stateTime <= 0.19) {
      const reach = isNinja ? 132 : 112;
      const zTol = isNinja ? 78 : 66;
      const dx = opp.x - f.x;
      if (Math.abs(dx) < reach && Math.sign(dx || f.facing) === f.facing && Math.abs(opp.z - f.z) < zTol && Math.abs(opp.h - f.h) < 120) {
        const isLast = f.attackStep === 4;
        const baseDmg = isNinja ? (isLast ? 68 : 42 + f.attackStep * 4) : (isLast ? 54 : 32 + f.attackStep * 3);
        f.attackDidHit = applyHit(f, opp, {
          dmg: baseDmg,
          kbX: isLast ? 300 : 115,
          kbH: isLast ? 520 : (f.attackStep === 3 ? 330 : 120),
          hitstun: isLast ? 0.56 : 0.38,
          heavy: isLast,
          hitstopDur: isLast ? 0.075 : 0.036
        });
      }
    }

    if (f.stateTime >= 0.09 && phase === 'fight') {
      if (isJust(f, 'ult') && startUlt(f, opp)) return;
      if (isJust(f, 'skill1') && startSkill1(f, opp)) return;
      if (isJust(f, 'skill2') && startSkill2(f, opp)) return;
      if (isJust(f, 'scroll') && tryUseScroll(f, opp)) return;
    }

    if (f.stateTime >= dur) {
      f.state = 'idle';
      if (f.attackBuffer > 0) {
        f.attackBuffer = 0;
        startAttack(f);
      }
    }
  }

  function updateSkill1State(f, opp, dt) {
    if (f.charId === 'squash') {
      // 泰山压顶（已平衡：留出可纵深走位躲避的窗口）
      if (f.sk1Phase === 0) {
        f.vx = 0; f.vz = 0;
        f.squashX = 1.18; f.squashY = 0.84;
        if (f.stateTime >= 0.22) {
          f.sk1Phase = 1;
          f.stateTime = 0;
          f.sk1TargetX = opp.x;
          f.sk1TargetZ = opp.z; // 锁定起跳瞬间位置，对手后续上下跑位可躲开！
          f.invuln = 0.42;
          window.sound.jump();
        }
      } else if (f.sk1Phase === 1) {
        const t = Math.min(1, f.stateTime / 0.40);
        f.x += (f.sk1TargetX - f.x) * Math.min(1, dt * 10);
        f.z += (f.sk1TargetZ - f.z) * Math.min(1, dt * 10);
        f.h = Math.sin(t * Math.PI) * 300;
        if (t > 0.6) spawnAfterimage(f, 'rgba(163,230,53,0.45)');
        if (t >= 1) {
          f.h = 0;
          f.sk1Phase = 2;
          f.stateTime = 0;
          f.squashX = 1.46; f.squashY = 0.58;
          window.sound.slam();
          addShake(14, 0.26);
          groundCracks.push({ x: f.x, z: f.z, w: 140, life: 4.5 });
          spawnBurst(f.x, f.z - 12, '#a3e635', 22, 360, 7);
          spawnSmoke(f.x, f.z, 10);
          if (Math.abs(opp.x - f.x) < 140 && Math.abs(opp.z - f.z) < 90 && opp.h < 120) {
            applyHit(f, opp, {
              dmg: 102, kbX: 250, kbH: 560, hitstun: 0.68,
              heavy: true, grantBean: true, hitstopDur: 0.085
            });
            f.attackDidHit = true;
          }
        }
      } else {
        if (f.stateTime >= 0.28) f.state = 'idle';
      }
    } else {
      // 蓝影瞬步（加强：高速三段连斩 + 轻度纵深追踪）
      f.vx = f.facing * 920;
      f.vz = Math.sign(opp.z - f.z) * Math.min(170, Math.abs(opp.z - f.z) * 3);
      if (Math.random() < 0.78) spawnAfterimage(f, 'rgba(56,189,248,0.6)');
      if (f.stateTime >= 0.04 && f.stateTime <= 0.34) {
        const hitIdx = Math.floor(f.stateTime / 0.095) + 1;
        if (hitIdx > f.sk1Phase && Math.abs(opp.x - f.x) < 104 && Math.abs(opp.z - f.z) < 92 && Math.abs(opp.h - f.h) < 130) {
          f.sk1Phase = hitIdx;
          applyHit(f, opp, {
            dmg: 56, kbX: 165, kbH: 380, hitstun: 0.56,
            heavy: hitIdx >= 3, grantBean: !f.attackDidHit, hitstopDur: 0.042
          });
          f.attackDidHit = true;
        }
      }
      if (f.stateTime >= 0.36) {
        f.vx = 0; f.vz = 0;
        f.state = 'idle';
      }
    }
  }

  function updateSkill2State(f, opp, dt) {
    if (f.charId === 'squash') {
      f.vx = f.facing * 640;
      if (Math.random() < 0.5) spawnAfterimage(f, 'rgba(250,204,21,0.42)');
      if (Math.abs(opp.x - f.x) < 96 && Math.abs(opp.z - f.z) < 74 && Math.abs(opp.h - f.h) < 110 && f.sk2Hits < 2 && f.stateTime > f.sk2Hits * 0.22) {
        f.sk2Hits++;
        applyHit(f, opp, {
          dmg: 46, kbX: 300, kbH: 400, hitstun: 0.48,
          heavy: f.sk2Hits === 2, grantBean: !f.attackDidHit, hitstopDur: 0.05
        });
        f.attackDidHit = true;
      }
      if (f.stateTime >= 0.58) {
        f.vx *= 0.2; f.vz = 0;
        f.state = 'idle';
      }
    } else {
      f.vx *= Math.pow(0.05, dt);
      f.vz = 0;
      if (f.stateTime >= 0.24) f.state = 'idle';
    }
  }

  function updateUltState(f, opp, dt) {
    ultDarkAlpha = Math.max(0.45, ultDarkAlpha - dt * 0.35);
    if (f.charId === 'squash') {
      // 巨瓜灭世陨落（已平衡：非全屏，范围收窄至 210x125）
      if (f.ultPhase === 0) {
        f.h = Math.min(430, f.h + 720 * dt);
        f.squashX = 1.6; f.squashY = 1.6;
        if (f.stateTime >= 0.48) {
          f.ultPhase = 1;
          f.stateTime = 0;
          f.x = opp.x;
          f.z = opp.z;
        }
      } else if (f.ultPhase === 1) {
        f.h = Math.max(0, f.h - 1850 * dt);
        f.squashX = 1.8; f.squashY = 1.55;
        if (f.stateTime > 0.06 && f.ultHits < 2 && Math.floor(f.stateTime / 0.14) > f.ultHits) {
          f.ultHits++;
          addShake(9, 0.12);
          spawnBurst(f.x, f.z - 60, '#bef264', 18, 360, 7);
          if (Math.abs(opp.x - f.x) < 200 && Math.abs(opp.z - f.z) < 120) {
            applyHit(f, opp, { dmg: 52, kbX: 60, kbH: 400, hitstun: 0.7, heavy: true, ignoreProtect: true });
          }
        }
        if (f.h <= 0) {
          f.h = 0;
          f.ultPhase = 2;
          f.stateTime = 0;
          f.squashX = 2.05; f.squashY = 0.72;
          window.sound.slam();
          addShake(22, 0.45);
          screenFlash = 0.65;
          groundCracks.push({ x: f.x, z: f.z, w: 240, life: 7 });
          spawnBurst(f.x, f.z - 20, '#fde047', 40, 520, 9);
          spawnSmoke(f.x, f.z, 16);
          if (Math.abs(opp.x - f.x) < 210 && Math.abs(opp.z - f.z) < 125) {
            applyHit(f, opp, {
              dmg: 280, kbX: 360, kbH: 740, hitstun: 0.9,
              heavy: true, ignoreProtect: true, knockdown: true, hitstopDur: 0.14
            });
          }
        }
      } else {
        if (f.stateTime >= 0.45) {
          f.state = 'idle';
          ultDarkAlpha = 0;
        }
      }
    } else {
      // 加强：苍蓝八门终结（全平面追踪连闪 + 高额终结爆裂）
      if (f.ultPhase === 0) {
        if (f.stateTime >= 0.22) {
          f.ultPhase = 1;
          f.stateTime = 0;
          spawnBurst(f.x, f.z - 60, '#38bdf8', 32, 480, 7);
        }
      } else if (f.ultPhase === 1) {
        if (f.stateTime >= f.ultHits * 0.12 && f.ultHits < 6) {
          f.ultHits++;
          f.x = Math.max(LEFT_WALL, Math.min(RIGHT_WALL, opp.x + (f.ultHits % 2 === 0 ? -90 : 90)));
          f.z = opp.z;
          f.facing = opp.x >= f.x ? 1 : -1;
          spawnAfterimage(f, 'rgba(56,189,248,0.88)');
          applyHit(f, opp, {
            dmg: 48, kbX: 35, kbH: 360, hitstun: 0.65,
            heavy: false, ignoreProtect: true, hitstopDur: 0.03
          });
        }
        if (f.ultHits >= 6 && f.stateTime >= 0.88) {
          f.ultPhase = 2;
          f.stateTime = 0;
          window.sound.slam();
          addShake(22, 0.45);
          screenFlash = 0.72;
          spawnBurst(opp.x, opp.z - 70, '#7dd3fc', 50, 580, 9);
          applyHit(f, opp, {
            dmg: 280, kbX: 460, kbH: 740, hitstun: 0.9,
            heavy: true, ignoreProtect: true, knockdown: true, hitstopDur: 0.14
          });
        }
      } else {
        if (f.stateTime >= 0.4) {
          f.state = 'idle';
          ultDarkAlpha = 0;
        }
      }
    }
  }

  function updateProjectiles(dt) {
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const p = projectiles[i];
      p.life -= dt;
      const opp = p.owner.slot === 1 ? p2 : p1;

      if (p.type === 'orb') {
        p.x += p.vx * dt;
        // 加强：轻度纵深追踪对手，平面走位也能打出压制！
        const dz = opp.z - p.z;
        p.z += Math.sign(dz) * Math.min(Math.abs(dz), 130 * dt);
        p.hitTimer -= dt;
        if (Math.random() < 0.75) {
          particles.push({
            x: p.x + (Math.random() - 0.5) * 20,
            y: p.z - p.h + (Math.random() - 0.5) * 20,
            vx: -p.vx * 0.15, vy: (Math.random() - 0.5) * 80,
            size: 5 + Math.random() * 5,
            color: '#7dd3fc',
            life: 0.2, maxLife: 0.2, grav: 0
          });
        }
        if (p.hitTimer <= 0 && p.hits < 3 && Math.abs(opp.x - p.x) < p.r + 44 && Math.abs(opp.z - p.z) < 76 && Math.abs(opp.h - p.h) < 110) {
          p.hits++;
          p.hitTimer = 0.13;
          p.vx *= 0.48;
          if (p.hits === 1) gainBean(p.owner, 1);
          applyHit(p.owner, opp, {
            dmg: 48, kbX: 60, kbH: 340, hitstun: 0.5,
            heavy: p.hits === 3, grantBean: false, color: '#38bdf8'
          });
          if (p.hits >= 3) {
            spawnBurst(p.x, p.z - p.h, '#7dd3fc', 24, 340, 6);
            p.life = 0;
          }
        }
      } else if (p.type === 'thunder') {
        if (!p.didHit && p.maxLife - p.life >= 0.08) {
          p.didHit = true;
          spawnBurst(p.x, p.z - 40, '#bae6fd', 26, 360, 6);
          if (Math.abs(opp.x - p.x) < 88 && Math.abs(opp.z - p.z) < 92) {
            applyHit(p.owner, opp, {
              dmg: 115, kbX: 40, kbH: 520, hitstun: 0.68,
              heavy: true, breaksArmor: true, color: '#7dd3fc'
            });
          }
        }
      }

      if (p.life <= 0 || p.x < -80 || p.x > W + 80) {
        projectiles.splice(i, 1);
      }
    }
  }

  function updateEffects(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += pt.grav * dt;
      pt.life -= dt;
      if (pt.life <= 0) particles.splice(i, 1);
    }
    for (let i = logs.length - 1; i >= 0; i--) {
      logs[i].life -= dt;
      if (logs[i].life <= 0) logs.splice(i, 1);
    }
    for (let i = afterimages.length - 1; i >= 0; i--) {
      afterimages[i].life -= dt;
      if (afterimages[i].life <= 0) afterimages.splice(i, 1);
    }
    for (let i = floatTexts.length - 1; i >= 0; i--) {
      const ft = floatTexts[i];
      ft.y += ft.vy * dt;
      ft.vy *= Math.pow(0.25, dt);
      ft.life -= dt;
      if (ft.life <= 0) floatTexts.splice(i, 1);
    }
    for (let i = groundCracks.length - 1; i >= 0; i--) {
      groundCracks[i].life -= dt;
      if (groundCracks[i].life <= 0) groundCracks.splice(i, 1);
    }
    for (const pl of petals) {
      pl.x += pl.vx * dt;
      pl.y += pl.vy * dt;
      pl.rot += pl.vrot * dt;
      if (pl.x < -20 || pl.y > FLOOR_TOP + 60) {
        pl.x = W + 20 + Math.random() * 120;
        pl.y = Math.random() * 240;
      }
    }
  }

  function updateHud() {
    if (!p1 || !p2) return;
    const p1Pct = Math.max(0, (p1.hp / p1.maxHp) * 100);
    const p2Pct = Math.max(0, (p2.hp / p2.maxHp) * 100);
    $('p1-hp').style.width = `${p1Pct}%`;
    $('p1-hp-lag').style.width = `${p1Pct}%`;
    $('p1-hp').classList.toggle('danger', p1Pct <= 25);

    $('p2-hp').style.width = `${p2Pct}%`;
    $('p2-hp-lag').style.width = `${p2Pct}%`;
    $('p2-hp').classList.toggle('danger', p2Pct <= 25);

    // 更新受击保护条（PROTECT_MAX 为满值触发自动替身）
    const p1ProtPct = Math.min(100, (p1.protectDmg / PROTECT_MAX) * 100);
    const p2ProtPct = Math.min(100, (p2.protectDmg / PROTECT_MAX) * 100);
    const p1PEl = $('p1-protect');
    const p2PEl = $('p2-protect');
    p1PEl.style.width = `${p1ProtPct}%`;
    p2PEl.style.width = `${p2ProtPct}%`;
    p1PEl.classList.toggle('triggered', p1.protectFlash > 0);
    p2PEl.classList.toggle('triggered', p2.protectFlash > 0);

    document.querySelectorAll('#p1-beans .bean').forEach((b, i) => b.classList.toggle('lit', i < p1.beans));
    document.querySelectorAll('#p2-beans .bean').forEach((b, i) => b.classList.toggle('lit', i < p2.beans));

    $('p1-armor-badge').classList.toggle('hidden', p1.armorTime <= 0);
    $('p2-armor-badge').classList.toggle('hidden', p2.armorTime <= 0);

    const tEl = $('timer-val');
    tEl.textContent = String(Math.ceil(roundTime)).padStart(2, '0');
    tEl.classList.toggle('urgent', roundTime <= 15);

    updateComboBox('p1-combo', p1);
    updateComboBox('p2-combo', p2);

    updateSkillBtn('btn-sk1', p1.cds.sk1);
    updateSkillBtn('btn-sk2', p1.cds.sk2);
    updateSkillBtn('btn-sub', p1.cds.sub);
    updateSkillBtn('btn-scroll', p1.cds.scroll);
    $('btn-ult').classList.toggle('ready', p1.beans >= 4);
  }

  function updateComboBox(id, f) {
    const el = $(id);
    if (f.comboCount >= 2) {
      el.classList.remove('hidden');
      el.querySelector('.combo-num').textContent = f.comboCount;
      el.querySelector('.combo-dmg').textContent = `伤害 ${f.comboDmg}`;
    } else {
      el.classList.add('hidden');
    }
  }

  function updateSkillBtn(id, cd) {
    const btn = $(id);
    const num = btn.querySelector('.skill-cd-num');
    if (cd > 0.05) {
      btn.classList.add('on-cd');
      num.textContent = cd >= 1 ? Math.ceil(cd) : cd.toFixed(1);
    } else {
      btn.classList.remove('on-cd');
      num.textContent = '';
    }
  }

  // ==================== 场景与角色绘制 ====================
  function drawBackground() {
    const sky = ctx.createLinearGradient(0, 0, 0, FLOOR_TOP);
    sky.addColorStop(0, '#1e2c4a');
    sky.addColorStop(0.45, '#59425a');
    sky.addColorStop(0.78, '#c96f4a');
    sky.addColorStop(1, '#f4b56a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, FLOOR_TOP);

    const sunGrad = ctx.createRadialGradient(W * 0.5, 290, 20, W * 0.5, 290, 210);
    sunGrad.addColorStop(0, 'rgba(255, 244, 196, 0.96)');
    sunGrad.addColorStop(0.35, 'rgba(253, 186, 116, 0.65)');
    sunGrad.addColorStop(1, 'rgba(253, 186, 116, 0)');
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(W * 0.5, 290, 210, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 220, 180, 0.14)';
    for (let i = 0; i < 4; i++) {
      const cx = ((i * 360 + bgTime * (10 + i * 3)) % (W + 300)) - 150;
      const cy = 105 + (i % 2) * 52;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 130, 22, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#2c2944';
    ctx.beginPath();
    ctx.moveTo(0, FLOOR_TOP);
    ctx.lineTo(0, 350);
    ctx.lineTo(180, 230);
    ctx.lineTo(360, 315);
    ctx.lineTo(540, 215);
    ctx.lineTo(740, 310);
    ctx.lineTo(940, 225);
    ctx.lineTo(1140, 300);
    ctx.lineTo(W, 255);
    ctx.lineTo(W, FLOOR_TOP);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#1b2833';
    for (let x = -20; x < W + 40; x += 64) {
      const h = 85 + Math.sin(x * 0.08) * 20;
      ctx.beginPath();
      ctx.arc(x, FLOOR_TOP - h * 0.5, 46, 0, Math.PI * 2);
      ctx.fill();
    }

    // 鸟居
    ctx.fillStyle = '#5c1f25';
    const tx = W * 0.5;
    ctx.fillRect(tx - 110, 286, 22, 210);
    ctx.fillRect(tx + 88, 286, 22, 210);
    ctx.fillRect(tx - 155, 282, 310, 18);
    ctx.fillRect(tx - 132, 324, 264, 13);
    ctx.fillStyle = '#8b2630';
    ctx.fillRect(tx - 165, 272, 330, 12);

    // 2.5D 宽阔木叶演习场平面地板
    const gGrad = ctx.createLinearGradient(0, FLOOR_TOP, 0, H);
    gGrad.addColorStop(0, '#785a3f');
    gGrad.addColorStop(0.45, '#59402b');
    gGrad.addColorStop(1, '#261a12');
    ctx.fillStyle = gGrad;
    ctx.fillRect(0, FLOOR_TOP, W, H - FLOOR_TOP);

    // 边界护栏亮线
    ctx.fillStyle = '#a47f58';
    ctx.fillRect(0, FLOOR_TOP, W, 6);

    // 纵深辅助跑道线（让二维平面走位一目了然！）
    ctx.strokeStyle = 'rgba(255, 232, 190, 0.10)';
    ctx.lineWidth = 1.5;
    for (const lz of [Z_MIN + 26, Z_MID, Z_MAX - 26]) {
      ctx.beginPath();
      ctx.moveTo(LEFT_WALL - 30, lz);
      ctx.lineTo(RIGHT_WALL + 30, lz);
      ctx.stroke();
    }

    // 透视竖向地砖线
    ctx.strokeStyle = 'rgba(26, 16, 8, 0.42)';
    ctx.lineWidth = 2;
    for (let x = 0; x <= W; x += 120) {
      ctx.beginPath();
      ctx.moveTo(x, FLOOR_TOP + 6);
      ctx.lineTo((x - W / 2) * 1.48 + W / 2, H);
      ctx.stroke();
    }

    drawStake(150, FLOOR_TOP + 4);
    drawStake(W - 150, FLOOR_TOP + 4);

    // 地面裂纹（按 z 位置画在平面上）
    for (const c of groundCracks) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, c.life / 2);
      ctx.strokeStyle = '#18100a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(c.x - c.w * 0.5, c.z);
      ctx.lineTo(c.x - c.w * 0.25, c.z + 8);
      ctx.lineTo(c.x - c.w * 0.05, c.z - 4);
      ctx.lineTo(c.x + c.w * 0.2, c.z + 10);
      ctx.lineTo(c.x + c.w * 0.5, c.z + 2);
      ctx.stroke();
      ctx.restore();
    }

    for (const pl of petals) {
      ctx.save();
      ctx.translate(pl.x, pl.y);
      ctx.rotate(pl.rot);
      ctx.fillStyle = pl.pink ? 'rgba(255, 195, 210, 0.72)' : 'rgba(251, 191, 36, 0.65)';
      ctx.beginPath();
      ctx.ellipse(0, 0, pl.r * 1.3, pl.r * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawStake(x, y) {
    ctx.save();
    ctx.fillStyle = '#3b281a';
    ctx.fillRect(x - 14, y - 82, 28, 82);
    ctx.fillStyle = '#291c12';
    ctx.fillRect(x - 14, y - 82, 28, 12);
    ctx.fillStyle = '#d9b583';
    ctx.beginPath();
    ctx.arc(x, y - 48, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawLogs() {
    for (const l of logs) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, l.life);
      ctx.translate(l.x, l.z - 22);
      ctx.rotate(-0.14);
      ctx.fillStyle = '#8b5a2b';
      ctx.strokeStyle = '#3b2210';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-18, -32, 36, 64, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#deb887';
      ctx.beginPath();
      ctx.ellipse(0, -32, 18, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawShadow(f) {
    const depthScale = 0.88 + ((f.z - Z_MIN) / (Z_MAX - Z_MIN)) * 0.22;
    const scale = Math.max(0.3, (1 - f.h / 460) * depthScale);
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.46)';
    ctx.beginPath();
    ctx.ellipse(f.x, f.z + 2, 48 * scale, 13 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 角色纵深近大远小缩放
  function getDepthScale(z) {
    return 0.88 + ((z - Z_MIN) / (Z_MAX - Z_MIN)) * 0.20;
  }

  function drawSquashBody(f, tintOnly = false) {
    const im = images.squash;
    const h = 112;
    const w = im.width ? (im.width / im.height) * h : 100;
    const bob = f.state === 'idle' ? Math.sin(f.animTime * 5) * 3 : 0;
    const roll = f.state === 'sk2' ? f.stateTime * 19 : 0;
    const ds = getDepthScale(f.z);

    ctx.save();
    ctx.translate(f.x, f.z - f.h);
    ctx.scale(f.facing * f.squashX * ds, f.squashY * ds);

    if (f.state === 'dead' || f.state === 'knockdown') {
      ctx.translate(0, -40);
      ctx.rotate(-1.35);
      ctx.translate(0, 40);
    } else if (f.state === 'sk2') {
      ctx.translate(0, -h * 0.45);
      ctx.rotate(roll);
      ctx.translate(0, h * 0.45);
    } else if (f.state === 'attack') {
      ctx.rotate(f.attackStep % 2 === 0 ? 0.24 : 0.15);
      ctx.translate(10, 0);
    } else if (f.state === 'walk') {
      ctx.rotate(Math.sin(f.animTime * 14) * 0.08 + 0.05);
      ctx.translate(0, -Math.abs(Math.sin(f.animTime * 14)) * 10);
    } else if (f.state === 'hurt') {
      ctx.rotate(-0.22);
    }

    if (!tintOnly && f.armorTime > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.9)';
      ctx.lineWidth = 5;
      ctx.shadowColor = '#fbbf24';
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.ellipse(0, -h * 0.48, w * 0.58, h * 0.54, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (!tintOnly) {
      const wave = Math.sin(f.animTime * 10) * 10;
      ctx.strokeStyle = '#15803d';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-18, -h * 0.34);
      ctx.quadraticCurveTo(-48, -h * 0.38 + wave, -72, -h * 0.26 - wave * 0.6);
      ctx.stroke();
    }

    if (im.complete && im.naturalWidth > 0) {
      if (tintOnly) ctx.filter = 'brightness(1.4) hue-rotate(30deg)';
      ctx.drawImage(im, -w / 2, -h + bob, w, h);
    }

    if (!tintOnly && f.state === 'attack' && f.stateTime >= 0.04 && f.stateTime <= 0.18) {
      ctx.strokeStyle = f.attackStep === 4 ? '#facc15' : '#bef264';
      ctx.lineWidth = f.attackStep === 4 ? 14 : 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(38, -58, f.attackStep === 4 ? 64 : 46, -0.8, 0.9);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawNinjaBody(f, tintOnly = false) {
    const im = images.ninjaHead;
    const t = f.animTime;
    const walking = f.state === 'walk';
    const attacking = f.state === 'attack';
    const legSwing = walking ? Math.sin(t * 16) * 20 : 0;
    const armSwing = walking ? Math.sin(t * 16) * 16 : 0;
    const bob = f.state === 'idle' ? Math.sin(t * 5) * 3 : (walking ? -Math.abs(Math.sin(t * 16)) * 6 : 0);
    const ds = getDepthScale(f.z);

    ctx.save();
    ctx.translate(f.x, f.z - f.h);
    ctx.scale(f.facing * f.squashX * ds, f.squashY * ds);

    if (f.state === 'dead' || f.state === 'knockdown') {
      ctx.translate(0, -34);
      ctx.rotate(-1.45);
      ctx.translate(0, 34);
    } else if (f.state === 'hurt') {
      ctx.rotate(-0.2);
    } else if (f.state === 'sk1') {
      ctx.rotate(0.32);
    } else if (walking) {
      ctx.rotate(0.14);
    }

    ctx.translate(0, bob);

    if (!tintOnly && f.armorTime > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.9)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(0, -68, 46, 72, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 飘动蓝色查克拉丝带
    const ribWave = Math.sin(t * 12) * 8;
    ctx.strokeStyle = tintOnly ? '#38bdf8' : '#1d4ed8';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-18, -116);
    ctx.quadraticCurveTo(-48, -118 + ribWave, -76, -106 - ribWave * 0.6);
    ctx.stroke();

    // 后腿
    ctx.strokeStyle = '#172554';
    ctx.lineWidth = 15;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, -42);
    ctx.lineTo(-10 - legSwing, -6);
    ctx.stroke();

    // 前腿
    ctx.strokeStyle = '#1e3a8a';
    ctx.beginPath();
    ctx.moveTo(8, -42);
    if (attacking && f.attackStep === 3) ctx.lineTo(62, -56);
    else if (attacking && f.attackStep === 2) ctx.lineTo(54, -34);
    else ctx.lineTo(12 + legSwing, -6);
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    if (!(attacking && (f.attackStep === 2 || f.attackStep === 3))) {
      ctx.fillRect(-19 - legSwing, -10, 18, 9);
      ctx.fillRect(5 + legSwing, -10, 18, 9);
    }

    // 后臂
    ctx.strokeStyle = '#1d4ed8';
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(-12, -80);
    ctx.lineTo(-26 - armSwing * 0.6, -54);
    ctx.stroke();

    // 蓝色躯干
    const torsoGrad = ctx.createLinearGradient(-22, -92, 22, -38);
    torsoGrad.addColorStop(0, '#1e40af');
    torsoGrad.addColorStop(1, '#172554');
    ctx.fillStyle = tintOnly ? '#38bdf8' : torsoGrad;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-22, -92, 44, 56, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(-21, -50, 42, 9);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(-21, -46, 42, 3);

    if (im.complete && im.naturalWidth > 0) {
      ctx.drawImage(im, -28, -142, 56, 56);
    }

    if (!tintOnly) {
      ctx.fillStyle = '#1e3a8a';
      ctx.fillRect(-23, -135, 46, 8);
      ctx.fillStyle = '#cbd5e1';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.5;
      ctx.fillRect(0, -134, 17, 6);
      ctx.strokeRect(0, -134, 17, 6);
    }

    // 前臂
    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(12, -80);
    if (attacking && f.attackStep === 1) ctx.lineTo(66, -78);
    else if (attacking && f.attackStep === 4) ctx.lineTo(48, -116);
    else if (f.state === 'sk2') ctx.lineTo(56, -72);
    else ctx.lineTo(34 + armSwing * 0.6, -66);
    ctx.stroke();

    let fx = 34 + armSwing * 0.6, fy = -66;
    if (attacking && f.attackStep === 1) { fx = 66; fy = -78; }
    else if (attacking && f.attackStep === 4) { fx = 48; fy = -116; }
    else if (f.state === 'sk2') { fx = 56; fy = -72; }
    ctx.fillStyle = '#eab897';
    ctx.beginPath();
    ctx.arc(fx, fy, 8, 0, Math.PI * 2);
    ctx.fill();

    if (!tintOnly && attacking && f.stateTime >= 0.04 && f.stateTime <= 0.19) {
      ctx.strokeStyle = f.attackStep === 4 ? '#fef08a' : '#38bdf8';
      ctx.lineWidth = f.attackStep === 4 ? 12 : 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(40, -68, f.attackStep === 4 ? 66 : 52, -0.9, 0.85);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawFighter(f) {
    if ((f.invuln > 0 && f.state !== 'ult' && Math.floor(f.animTime * 18) % 2 === 0) ||
        (f.protectFlash > 0 && Math.floor(f.animTime * 16) % 2 === 0)) {
      ctx.save();
      ctx.globalAlpha = 0.52;
      if (f.charId === 'squash') drawSquashBody(f);
      else drawNinjaBody(f);
      ctx.restore();
      return;
    }
    if (f.charId === 'squash') drawSquashBody(f);
    else drawNinjaBody(f);
  }

  function drawProjectiles() {
    for (const p of projectiles) {
      if (p.type === 'orb') {
        const py = p.z - p.h;
        ctx.save();
        // 气弹地面投影
        ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
        ctx.beginPath();
        ctx.ellipse(p.x, p.z, p.r * 0.9, 9, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.translate(p.x, py);
        const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, p.r * 1.5);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.35, '#7dd3fc');
        grad.addColorStop(0.75, 'rgba(37, 99, 235, 0.78)');
        grad.addColorStop(1, 'rgba(37, 99, 235, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, p.r * 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.rotate(bgTime * 18);
        ctx.strokeStyle = 'rgba(255,255,255,0.85)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.r, p.r * 0.45, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (p.type === 'thunder') {
        ctx.save();
        const a = Math.min(1, p.life / 0.25);
        ctx.globalAlpha = a;
        ctx.strokeStyle = '#ffffff';
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 24;
        ctx.lineWidth = 14 * a;
        ctx.beginPath();
        ctx.moveTo(p.x, 0);
        for (let y = 80; y <= p.z; y += 75) {
          ctx.lineTo(p.x + (Math.random() - 0.5) * 44, y);
        }
        ctx.stroke();
        ctx.fillStyle = 'rgba(125,211,252,0.34)';
        ctx.fillRect(p.x - 36, 0, 72, p.z);
        ctx.beginPath();
        ctx.ellipse(p.x, p.z, 52, 16, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  function render() {
    ctx.save();
    if (shakeTime > 0) {
      ctx.translate((Math.random() - 0.5) * shakePower * 2, (Math.random() - 0.5) * shakePower * 2);
    }

    drawBackground();

    if (ultDarkAlpha > 0) {
      ctx.fillStyle = `rgba(6, 10, 22, ${ultDarkAlpha})`;
      ctx.fillRect(0, 0, W, H);
    }

    if (p1 && p2) {
      drawLogs();
      drawShadow(p1);
      drawShadow(p2);

      for (const ai of afterimages) {
        ctx.save();
        ctx.globalAlpha = (ai.life / ai.maxLife) * 0.48;
        if (ai.charId === 'squash') drawSquashBody(ai, true);
        else drawNinjaBody(ai, true);
        ctx.restore();
      }

      // 2.5D 纵深排序（奥义施放者置顶）
      if (p1.state === 'ult') { drawFighter(p2); drawFighter(p1); }
      else if (p2.state === 'ult') { drawFighter(p1); drawFighter(p2); }
      else if (p1.z <= p2.z) { drawFighter(p1); drawFighter(p2); }
      else { drawFighter(p2); drawFighter(p1); }
    }

    drawProjectiles();

    for (const pt of particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (const ft of floatTexts) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.font = `900 ${ft.size}px "Microsoft YaHei", sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(0,0,0,0.85)';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    if (screenFlash > 0) {
      ctx.fillStyle = `rgba(255, 250, 230, ${screenFlash})`;
      ctx.fillRect(0, 0, W, H);
    }

    ctx.restore();
  }

  let lastTs = 0;
  function loop(ts) {
    const rawDt = Math.min(0.05, (ts - lastTs) / 1000 || 0.016);
    lastTs = ts;
    bgTime += rawDt;

    if (shakeTime > 0) shakeTime = Math.max(0, shakeTime - rawDt);
    if (screenFlash > 0) screenFlash = Math.max(0, screenFlash - rawDt * 2.4);

    if (hitstop > 0) {
      hitstop = Math.max(0, hitstop - rawDt);
    } else {
      if (phase === 'intro') {
        phaseTimer -= rawDt;
        if (phaseTimer <= 0.65 && announceText.textContent !== 'FIGHT!') showAnnounce('FIGHT!');
        if (phaseTimer <= 0) {
          hideAnnounce();
          phase = 'fight';
        }
      } else if (phase === 'fight') {
        if (virtualHeld.attack && p1) {
          holdAttackTimer -= rawDt;
          if (holdAttackTimer <= 0) {
            p1.clickQueue.attack = true;
            holdAttackTimer = 0.14;
          }
        }
        roundTime -= rawDt;
        if (roundTime <= 0) {
          roundTime = 0;
          triggerKO(p1.hp >= p2.hp ? p1 : p2);
        }
        updateFighter(p1, p2, rawDt);
        updateFighter(p2, p1, rawDt);
        updateProjectiles(rawDt);
      } else if (phase === 'ko') {
        phaseTimer -= rawDt;
        updateFighter(p1, p2, rawDt * 0.45);
        updateFighter(p2, p1, rawDt * 0.45);
        if (phaseTimer <= 0) {
          hideAnnounce();
          if (p1Wins >= 2 || p2Wins >= 2) showResult();
          else { roundNum++; initRound(); }
        }
      }
      updateEffects(rawDt);
    }

    if (phase !== 'menu') updateHud();
    render();

    for (const k of Object.keys(justPressed)) delete justPressed[k];
    requestAnimationFrame(loop);
  }

  function showResult() {
    phase = 'result';
    const winner = p1Wins >= 2 ? p1 : p2;
    $('result-img').src = winner.data.avatar;
    $('result-winner').textContent = `${winner.data.name} 获胜！`;
    $('result-badge').textContent = winner.slot === 1 ? '胜 利' : (gameMode === 'ai' ? '惜 败' : 'P2 获 胜');
    $('result-stats').innerHTML =
      `比分：<strong>${p1Wins} : ${p2Wins}</strong><br />` +
      `${p1.data.name} — 最高连击 <strong>${p1.maxCombo}</strong> ｜ 总伤害 <strong>${p1.totalDealt}</strong><br />` +
      `${p2.data.name} — 最高连击 <strong>${p2.maxCombo}</strong> ｜ 总伤害 <strong>${p2.totalDealt}</strong>`;
    resultOverlay.classList.remove('hidden');
  }

  // 菜单背景展示两位角色对峙
  p1 = createFighter('squash', 1, 300, Z_MID, 1, false);
  p2 = createFighter('ninja', 2, W - 300, Z_MID, -1, true);
  requestAnimationFrame(loop);
})();
