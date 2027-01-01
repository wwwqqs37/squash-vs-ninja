// ============================================================
// 决斗场：五雄争霸（火影忍者手游风 2.5D 平衡格斗）
// 角色：暴躁窝瓜 / 蓝衣忍徒 / 武大雷枪 / 胡俊杰 / 须佐止影
// ============================================================
(() => {
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');

  const W = 1280;
  const H = 720;
  const FLOOR_TOP = 496;
  const Z_MIN = 516;
  const Z_MAX = 666;
  const Z_MID = (Z_MIN + Z_MAX) / 2;
  const LEFT_WALL = 72;
  const RIGHT_WALL = W - 72;
  const GRAVITY = 2200;
  const MAX_HP = 2800;
  const PROTECT_MAX = 560; // 单套连击满 560（约 20% 血量）自动触发「保护 · 自动替身」
  const ROUND_TIME = 99;

  // 预加载角色图片
  const images = {
    squash: loadImg('assets/squash.png'),
    squashAvatar: loadImg('assets/squash_avatar.png'),
    ninjaHead: loadImg('assets/ninja_head.png'),
    ninjaAvatar: loadImg('assets/ninja_avatar.png'),
    whuHead: loadImg('assets/whu_head.png'),
    whuAvatar: loadImg('assets/whu_avatar.png'),
    huHead: loadImg('assets/hu_head.png'),
    huAvatar: loadImg('assets/hu_avatar.png'),
    sasukeHead: loadImg('assets/sasuke_head.png'),
    sasukeAvatar: loadImg('assets/sasuke_avatar.png')
  };
  function loadImg(src) {
    const im = new Image();
    im.src = src;
    return im;
  }

  // 自定义技能 SVG 图标
  const SKILL_SVGS = {
    squash: {
      sk1: `<path d="M20 6v14M13 14l7 7 7-7" stroke="#e0f2fe" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
            <ellipse cx="20" cy="30" rx="11" ry="4" fill="#a3e635" stroke="#1a2e05" stroke-width="2"/>`,
      sk2: `<circle cx="20" cy="20" r="11" fill="#a3e635" stroke="#14532d" stroke-width="2.5"/>
            <path d="M13 16c4-6 12-4 13 3M27 24c-4 6-12 4-13-3" stroke="#fef08a" stroke-width="2.6" stroke-linecap="round" fill="none"/>`,
      scroll: `<path d="M20 6l12 5v9c0 8-5.5 13-12 15-6.5-2-12-7-12-15v-9l12-5z" fill="#fbbf24" stroke="#451a03" stroke-width="2.4"/>
               <path d="M20 11v18M13 19h14" stroke="#fff8c4" stroke-width="2.8" stroke-linecap="round"/>`,
      ult: `<path d="M20 4l5 10 11 1-8 7 2 11-10-5-10 5 2-11-8-7 11-1z" fill="#fef08a" stroke="#7f1d1d" stroke-width="2"/>
            <circle cx="20" cy="21" r="6" fill="#a3e635" stroke="#14532d" stroke-width="2"/>`
    },
    ninja: {
      sk1: `<path d="M7 27L29 9M11 31L33 13" stroke="#e0f2fe" stroke-width="3.2" stroke-linecap="round"/>
            <path d="M21 9h9v9" stroke="#67e8f9" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`,
      sk2: `<circle cx="20" cy="20" r="11" fill="#38bdf8" stroke="#0c4a6e" stroke-width="2"/>
            <circle cx="20" cy="20" r="5" fill="#fff"/>
            <path d="M12 12c6-4 14-1 16 6M28 28c-6 4-14 1-16-6" stroke="#e0f2fe" stroke-width="2.5" stroke-linecap="round" fill="none"/>`,
      scroll: `<path d="M22 5L11 21h9l-3 14 13-18h-9l1-12z" fill="#fde047" stroke="#1e3a8a" stroke-width="2" stroke-linejoin="round"/>`,
      ult: `<circle cx="20" cy="20" r="13" fill="none" stroke="#bae6fd" stroke-width="2.6" stroke-dasharray="6 3"/>
            <path d="M20 5l4 11 11 4-11 4-4 11-4-11-11-4 11-4z" fill="#7dd3fc" stroke="#fff" stroke-width="1.8"/>`
    },
    whu: {
      sk1: `<circle cx="20" cy="20" r="11" fill="none" stroke="#fef08a" stroke-width="2.2"/>
            <circle cx="20" cy="20" r="5" fill="none" stroke="#facc15" stroke-width="2"/>
            <path d="M20 4v8M20 28v8M4 20h8M28 20h8" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>`,
      sk2: `<path d="M6 32L32 8" stroke="#fef08a" stroke-width="3.6" stroke-linecap="round"/>
            <path d="M22 8l12-2-2 12-5-5-5-5z" fill="#e9d5ff" stroke="#581c87" stroke-width="1.8"/>
            <path d="M10 18l8 4M18 12l4 8" stroke="#a855f7" stroke-width="2.4" stroke-linecap="round"/>`,
      scroll: `<circle cx="20" cy="20" r="5" fill="#fbcfe8"/>
               <circle cx="20" cy="10" r="5" fill="#f9a8d4"/><circle cx="29" cy="17" r="5" fill="#f9a8d4"/>
               <circle cx="25" cy="28" r="5" fill="#f9a8d4"/><circle cx="15" cy="28" r="5" fill="#f9a8d4"/>
               <circle cx="11" cy="17" r="5" fill="#f9a8d4"/>`,
      ult: `<path d="M22 4L10 21h9l-4 15 15-19h-9l1-13z" fill="#fde047" stroke="#581c87" stroke-width="2.2" stroke-linejoin="round"/>
            <circle cx="20" cy="20" r="14" fill="none" stroke="#e9d5ff" stroke-width="2" stroke-dasharray="4 3"/>`
    },
    hu: {
      sk1: `<circle cx="20" cy="21" r="11" fill="#064e3b" stroke="#fbbf24" stroke-width="2.6"/>
            <path d="M20 14v8l5 3" stroke="#fef08a" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
            <path d="M16 7h8" stroke="#fbbf24" stroke-width="2.8" stroke-linecap="round"/>`,
      sk2: `<circle cx="20" cy="20" r="6" fill="#fbbf24"/>
            <circle cx="20" cy="20" r="11" fill="none" stroke="#6ee7b7" stroke-width="2.5" stroke-dasharray="5 3"/>
            <circle cx="20" cy="20" r="16" fill="none" stroke="#fef08a" stroke-width="1.8" opacity="0.8"/>`,
      scroll: `<path d="M9 20a11 11 0 1 1 3 8" fill="none" stroke="#6ee7b7" stroke-width="3" stroke-linecap="round"/>
               <path d="M9 12v8h8" fill="none" stroke="#fef08a" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>`,
      ult: `<circle cx="20" cy="20" r="13" fill="#064e3b" stroke="#fde047" stroke-width="2.8"/>
            <path d="M20 11v9l7 4M11 20h3M26 20h3M20 7v2M20 31v2" stroke="#fef08a" stroke-width="2.4" stroke-linecap="round"/>`
    },
    sasuke: {
      sk1: `<path d="M10 31c1-9 6-18 17-20l5 4c-8 4-12 10-12 17" fill="#a855f7" stroke="#f3e8ff" stroke-width="2"/>
            <path d="M27 11l6-3M29 16l6-1M24 20l6 2" stroke="#e9d5ff" stroke-width="2.4" stroke-linecap="round"/>`,
      sk2: `<path d="M20 5c2 7 10 9 10 18a10 10 0 0 1-20 0c0-6 4-9 6-13 0 4 2 5 4 5 0-4 0-7 0-10z" fill="#18181b" stroke="#ef4444" stroke-width="2.4"/>
            <path d="M20 18c2 3 4 5 4 8a4 4 0 0 1-8 0c0-3 2-5 4-8z" fill="#9333ea"/>`,
      scroll: `<circle cx="20" cy="20" r="12" fill="#2e1065" stroke="#ef4444" stroke-width="2.2"/>
               <circle cx="20" cy="20" r="4" fill="#ef4444"/>
               <path d="M20 8c5 4 7 9 0 12M31 25c-6 2-11 0-11-5M9 25c3-5 8-7 11-5" stroke="#09090b" stroke-width="2.4" fill="none"/>`,
      ult: `<circle cx="20" cy="20" r="13" fill="#dc2626" stroke="#18181b" stroke-width="2.5"/>
            <path d="M20 7l3 9 10 4-10 4-3 9-3-9-10-4 10-4z" fill="#18181b"/>
            <circle cx="20" cy="20" r="4" fill="#a855f7"/>`
    }
  };

  // 五雄平衡数据（全部 MAX_HP=2800，奥义总伤 384~465，技能 CD 4.8~8.5s）
  const CHAR_IDS = ['squash', 'ninja', 'whu', 'hu', 'sasuke'];
  const CHAR_DATA = {
    squash: {
      id: 'squash',
      name: '暴躁窝瓜',
      avatar: 'assets/squash_avatar.png',
      color: '#84cc16',
      cutinClass: '',
      speed: 335,
      zSpeed: 195,
      jumpVel: -740,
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
      cutinClass: 'blue',
      speed: 440,
      zSpeed: 255,
      jumpVel: -820,
      height: 132,
      sk1: { name: '蓝影瞬步', cd: 4.8 },
      sk2: { name: '追踪气弹', cd: 5.2 },
      scroll: { name: '雷电击', cd: 12 },
      ult: { name: '苍蓝八门终结', short: '苍蓝终结', sub: '奥 义 · 疾 风 爆 发' }
    },
    whu: {
      id: 'whu',
      name: '武大雷枪',
      avatar: 'assets/whu_avatar.png',
      color: '#facc15',
      cutinClass: 'gold',
      speed: 410,
      zSpeed: 235,
      jumpVel: -800,
      height: 132,
      sk1: { name: '十环追枪', cd: 5.5 },
      sk2: { name: '奔雷突刺', cd: 6.0 },
      scroll: { name: '樱花疾风', cd: 14 },
      ult: { name: '万雷天牢·百步穿杨', short: '万雷穿杨', sub: '奥 义 · 冷 晖 雷 法' }
    },
    hu: {
      id: 'hu',
      name: '胡俊杰',
      avatar: 'assets/hu_avatar.png',
      color: '#10b981',
      cutinClass: 'emerald',
      speed: 380,
      zSpeed: 225,
      jumpVel: -780,
      height: 132,
      sk1: { name: '时限闪拳', cd: 5.5 },
      sk2: { name: '久候震波', cd: 6.5 },
      scroll: { name: '回溯气旋', cd: 14 },
      ult: { name: '俊杰·终焉读秒', short: '终焉读秒', sub: '奥 义 · 等 你 很 久 了' }
    },
    sasuke: {
      id: 'sasuke',
      name: '须佐止影',
      avatar: 'assets/sasuke_avatar.png',
      color: '#a855f7',
      cutinClass: 'purple',
      speed: 395,
      zSpeed: 230,
      jumpVel: -800,
      height: 134,
      sk1: { name: '须佐骨臂', cd: 5.5 },
      sk2: { name: '天照业火', cd: 6.5 },
      scroll: { name: '加具土命', cd: 13 },
      ult: { name: '须佐能乎·天照炎雷', short: '天照炎雷', sub: '奥 义 · 阿 玛 特 拉 斯' }
    }
  };

  // 游戏状态
  let selectedP1 = 'squash';
  let selectedOpp = 'random';
  let gameMode = 'ai';
  let aiDiff = 'normal';
  let phase = 'menu';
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
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (!keys[e.code]) justPressed[e.code] = true;
    keys[e.code] = true;
  });
  window.addEventListener('keyup', (e) => { keys[e.code] = false; });

  const joyVec = { x: 0, y: 0, active: false };
  const virtualHeld = { attack: false };

  function getMoveVector(player) {
    if (player.isAI) return { x: player.aiMove.x, z: player.aiMove.z };
    let mx = 0, mz = 0;
    const map = player.slot === 1 ? P1_MAP : P2_MAP;
    if (keys[map.left]) mx -= 1;
    if (keys[map.right]) mx += 1;
    if (keys[map.up]) mz -= 1;
    if (keys[map.down]) mz += 1;
    if (player.slot === 1 && joyVec.active) { mx = joyVec.x; mz = joyVec.y; }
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

  function createFighter(charId, slot, x, z, facing, isAI) {
    const d = CHAR_DATA[charId];
    return {
      slot, charId, data: d, isAI,
      x, z, h: 0, vx: 0, vz: 0, vh: 0, facing,
      hp: MAX_HP, maxHp: MAX_HP, beans: 1,
      state: 'idle', stateTime: 0,
      attackStep: 0, comboWindow: 0, attackDidHit: false, attackBuffer: 0,
      hitstun: 0, invuln: 0, armorTime: 0, hasteTime: 0,
      protectDmg: 0, protectFlash: 0,
      cds: { sk1: 0, sk2: 0, sub: 0, scroll: 0 },
      comboCount: 0, comboDmg: 0, comboTimer: 0,
      maxCombo: 0, totalDealt: 0,
      animTime: 0, squashX: 1, squashY: 1,
      ultPhase: 0, ultHits: 0,
      sk1Phase: 0, sk1TargetX: x, sk1TargetZ: z, sk2Hits: 0,
      clickQueue: {}, aiMove: { x: 0, z: 0 }, aiJust: {}, aiDecisionTimer: 0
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

  document.querySelectorAll('.opp-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('.opp-chip').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      selectedOpp = chip.dataset.opp;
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

  $('btn-fs').addEventListener('click', () => {
    const el = document.documentElement;
    const isFs = document.fullscreenElement || document.webkitFullscreenElement;
    if (!isFs) {
      const req = el.requestFullscreen || el.webkitRequestFullscreen;
      if (req) req.call(el).catch(() => {});
      if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {});
    } else {
      const exit = document.exitFullscreen || document.webkitExitFullscreen;
      if (exit) exit.call(document).catch(() => {});
    }
  });

  window.addEventListener('pointerdown', () => window.sound.ensure(), { once: true });
  $('game-shell').addEventListener('contextmenu', (e) => e.preventDefault());

  // 一键强制横屏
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

  $('btn-force-landscape').addEventListener('click', () => { window.sound.ensure(); setForceLandscape(true); });
  $('btn-rotate-toggle').addEventListener('click', () => setForceLandscape(!forceLandscape));
  $('btn-dismiss-rotate').addEventListener('click', () => {
    rotateDismissed = true;
    $('rotate-overlay').classList.add('hidden');
  });
  window.addEventListener('resize', checkOrientation);
  window.addEventListener('orientationchange', checkOrientation);
  checkOrientation();

  // 技能按钮多指触控
  let holdAttackTimer = 0;
  let attackPointerId = null;
  document.querySelectorAll('.skill-btn').forEach(btn => {
    const action = btn.dataset.action;
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      try { btn.setPointerCapture(e.pointerId); } catch {}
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

  // 360° 虚拟摇杆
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
    if (dist > maxR) { dx = (dx / dist) * maxR; dy = (dy / dist) * maxR; }
    joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
    const nx = dx / maxR, ny = dy / maxR;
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
    joyVec.active = false; joyVec.x = 0; joyVec.y = 0;
    joyKnob.style.transform = 'translate(0px, 0px)';
    Object.values(joyArrows).forEach(el => el.classList.remove('active'));
  }

  joyBase.addEventListener('pointerdown', (e) => {
    e.preventDefault(); joyPointerId = e.pointerId;
    try { joyBase.setPointerCapture(e.pointerId); } catch {}
    setJoyFromEvent(e);
  });
  joyBase.addEventListener('pointermove', (e) => {
    if (joyPointerId !== e.pointerId) return;
    e.preventDefault(); setJoyFromEvent(e);
  });
  joyBase.addEventListener('pointerup', (e) => { if (joyPointerId === e.pointerId) resetJoy(); });
  joyBase.addEventListener('pointercancel', (e) => { if (joyPointerId === e.pointerId) resetJoy(); });

  let currentOppId = 'sasuke';
  function pickOpponent() {
    if (selectedOpp !== 'random') return selectedOpp;
    const pool = CHAR_IDS.filter(id => id !== selectedP1);
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function startMatch() {
    window.sound.ensure();
    startOverlay.classList.add('hidden');
    resultOverlay.classList.add('hidden');
    hud.classList.remove('hidden');
    $('btn-menu-mini').classList.remove('hidden');
    p1Wins = 0; p2Wins = 0; roundNum = 1;
    currentOppId = pickOpponent();
    initRound();
  }

  function initRound() {
    const prevBeans1 = p1 && roundNum > 1 ? p1.beans : 1;
    const prevBeans2 = p2 && roundNum > 1 ? p2.beans : 1;
    const prevMaxC1 = p1 && roundNum > 1 ? p1.maxCombo : 0;
    const prevMaxC2 = p2 && roundNum > 1 ? p2.maxCombo : 0;
    const prevDmg1 = p1 && roundNum > 1 ? p1.totalDealt : 0;
    const prevDmg2 = p2 && roundNum > 1 ? p2.totalDealt : 0;

    p1 = createFighter(selectedP1, 1, 300, Z_MID, 1, false);
    p2 = createFighter(currentOppId, 2, W - 300, Z_MID, -1, gameMode === 'ai');
    p1.beans = Math.min(4, prevBeans1); p2.beans = Math.min(4, prevBeans2);
    p1.maxCombo = prevMaxC1; p2.maxCombo = prevMaxC2;
    p1.totalDealt = prevDmg1; p2.totalDealt = prevDmg2;

    projectiles = []; particles = []; logs = [];
    afterimages = []; floatTexts = []; groundCracks = [];
    roundTime = ROUND_TIME; hitstop = 0; ultDarkAlpha = 0;

    syncStaticHud();
    updateHud();
    phase = 'intro'; phaseTimer = 1.6;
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
  function hideAnnounce() { announce.classList.add('hidden'); }

  function triggerUltCutin(fighter) {
    $('cutin-img').src = fighter.data.avatar;
    $('cutin-sub').textContent = fighter.data.ult.sub;
    $('cutin-title').textContent = fighter.data.ult.name;
    ultCutin.classList.remove('blue', 'gold', 'emerald', 'purple');
    if (fighter.data.cutinClass) ultCutin.classList.add(fighter.data.cutinClass);
    ultCutin.classList.remove('hidden');
    const strip = ultCutin.querySelector('.cutin-strip');
    ultCutin.style.animation = 'none'; strip.style.animation = 'none';
    void ultCutin.offsetWidth;
    ultCutin.style.animation = ''; strip.style.animation = '';
    setTimeout(() => ultCutin.classList.add('hidden'), 880);
    window.sound.ultCutin();
  }

  function addShake(power, time) { shakePower = Math.max(shakePower, power); shakeTime = Math.max(shakeTime, time); }
  function addFloatText(x, y, text, color = '#fff', size = 24) {
    let adjY = y;
    for (const ft of floatTexts) {
      if (Math.abs(ft.x - x) < 110 && Math.abs(ft.y - adjY) < 28) adjY = Math.min(adjY, ft.y - 28);
    }
    floatTexts.push({ x, y: adjY, text, color, size, vy: -90, life: 0.72, maxLife: 0.72 });
  }
  function spawnBurst(x, y, color, count = 14, speed = 280, size = 6) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 0.85) * speed;
      particles.push({
        x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 60,
        size: size * (0.5 + Math.random() * 0.8), color,
        life: 0.25 + Math.random() * 0.35, maxLife: 0.6, grav: 520
      });
    }
  }
  function spawnSmoke(x, y, count = 12) {
    for (let i = 0; i < count; i++) {
      particles.push({
        x: x + (Math.random() - 0.5) * 44, y: y - Math.random() * 60,
        vx: (Math.random() - 0.5) * 160, vy: -40 - Math.random() * 120,
        size: 16 + Math.random() * 18, color: 'rgba(240,245,255,0.85)',
        life: 0.4 + Math.random() * 0.3, maxLife: 0.7, grav: -40
      });
    }
  }
  function spawnAfterimage(f, tint) {
    afterimages.push({
      charId: f.charId, data: f.data, x: f.x, z: f.z, h: f.h, facing: f.facing,
      state: f.state, animTime: f.animTime, squashX: f.squashX, squashY: f.squashY,
      tint, life: 0.22, maxLife: 0.22
    });
  }
  function gainBean(f, n = 1) {
    if (f.beans < 4) {
      f.beans = Math.min(4, f.beans + n);
      window.sound.bean();
      addFloatText(f.x, f.z - f.h - f.data.height - 20, '+1 奥义点', '#fbbf24', 18);
    }
  }

  // 伤害结算
  function applyHit(attacker, defender, opts) {
    if (defender.state === 'dead' || phase !== 'fight') return false;
    if (defender.invuln > 0) return false;
    if (defender.protectFlash > 0 && !opts.ignoreProtect) return false;

    const {
      dmg = 40, kbX = 180, kbH = 220, hitstun = 0.38, hitstopDur = 0.045,
      heavy = false, grantBean = false, breaksArmor = false,
      color = attacker.data.color, knockdown = false, noKnock = false
    } = opts;

    const hitX = (attacker.x + defender.x) / 2;
    const hitY = (defender.z - defender.h) - defender.data.height * 0.55;

    let hasArmor = defender.armorTime > 0;
    if (hasArmor && breaksArmor) {
      defender.armorTime = 0; hasArmor = false;
      addFloatText(defender.x, defender.z - defender.h - defender.data.height - 34, '破霸体!', '#38bdf8', 24);
      spawnBurst(hitX, hitY, '#fde047', 22, 420, 7);
    }

    const finalDmg = Math.round(hasArmor ? dmg * 0.72 : dmg);
    defender.hp = Math.max(0, defender.hp - finalDmg);
    attacker.totalDealt += finalDmg;

    attacker.comboCount += 1;
    attacker.comboDmg += finalDmg;
    attacker.comboTimer = 1.65;
    attacker.maxCombo = Math.max(attacker.maxCombo, attacker.comboCount);
    if (grantBean && !attacker.attackDidHit) gainBean(attacker, 1);

    hitstop = Math.max(hitstop, hitstopDur);
    addShake(heavy ? 11 : 4, heavy ? 0.2 : 0.08);
    spawnBurst(hitX, hitY, heavy ? '#fef08a' : color, heavy ? 18 : 10, heavy ? 370 : 240, heavy ? 7 : 5);
    addFloatText(defender.x + (Math.random() - 0.5) * 28, defender.z - defender.h - defender.data.height - 8,
      `-${finalDmg}`, heavy ? '#fbbf24' : '#ffffff', heavy ? 29 : 21);
    window.sound.hit(heavy);

    if (defender.hp <= 0) {
      defender.state = 'dead';
      defender.vx = Math.sign(defender.x - attacker.x || attacker.facing) * 380;
      defender.vh = -540;
      triggerKO(attacker);
      return true;
    }

    if (hasArmor || noKnock) return true;

    defender.protectDmg = Math.min(PROTECT_MAX, defender.protectDmg + finalDmg);
    if (defender.protectDmg >= PROTECT_MAX && !opts.ignoreProtect) {
      defender.protectDmg = PROTECT_MAX;
      defender.protectFlash = 1.45;
      defender.invuln = 1.35;
      logs.push({ x: defender.x, z: defender.z, life: 1.2, maxLife: 1.2 });
      spawnSmoke(defender.x, defender.z - defender.h, 14);
      window.sound.sub();
      const escDir = Math.sign(defender.x - attacker.x || attacker.facing);
      defender.state = 'knockdown'; defender.stateTime = 0; defender.hitstun = 0.6;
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
    if (kbH > 0 || defender.h > 0) defender.vh = Math.min(defender.vh, -kbH);
    defender.squashX = 0.78; defender.squashY = 1.24;
    return true;
  }

  function triggerKO(winner) {
    phase = 'ko'; phaseTimer = 2.1; hitstop = 0.24;
    addShake(18, 0.45); screenFlash = 0.85;
    window.sound.ko(); showAnnounce('K.O.');
    if (winner.slot === 1) p1Wins++; else p2Wins++;
    syncStaticHud();
  }

  // ==================== 技能释放 ====================
  function tryUseSubstitution(f, opp) {
    if (f.cds.sub > 0 || f.state === 'dead' || f.state === 'ult') return false;
    f.cds.sub = 15;
    logs.push({ x: f.x, z: f.z, life: 1.4, maxLife: 1.4 });
    spawnSmoke(f.x, f.z - f.h, 16);
    window.sound.sub();
    f.x = Math.max(LEFT_WALL + 20, Math.min(RIGHT_WALL - 20, opp.x - opp.facing * 125));
    f.z = Math.max(Z_MIN, Math.min(Z_MAX, opp.z));
    f.h = 0; f.vx = 0; f.vz = 0; f.vh = 0;
    f.facing = opp.x >= f.x ? 1 : -1;
    f.state = 'idle'; f.hitstun = 0; f.invuln = 0.75; f.protectDmg = 0;
    spawnSmoke(f.x, f.z, 10);
    addFloatText(f.x, f.z - f.data.height - 20, '替身术!', '#f8fafc', 22);
    return true;
  }

  function tryUseScroll(f, opp) {
    if (f.cds.scroll > 0 || !['idle', 'walk', 'jump', 'attack'].includes(f.state)) return false;
    f.cds.scroll = f.data.scroll.cd;

    if (f.charId === 'squash') {
      f.armorTime = 2.6;
      spawnBurst(f.x, f.z - 50, '#fbbf24', 18, 240, 6);
      addFloatText(f.x, f.z - f.data.height - 22, '霸体 (2.6s)', '#fbbf24', 20);
      window.sound.armor();
    } else if (f.charId === 'ninja') {
      projectiles.push({ type: 'thunder', owner: f, x: opp.x, z: opp.z, life: 0.45, maxLife: 0.45, didHit: false });
      addFloatText(opp.x, opp.z - 170, '破霸体·雷电击!', '#7dd3fc', 22);
      window.sound.thunder(); addShake(10, 0.25);
    } else if (f.charId === 'whu') {
      // 樱花疾风步：武大樱花加速 3.2s + 短暂护体回血 80
      f.hasteTime = 3.2;
      f.hp = Math.min(f.maxHp, f.hp + 80);
      spawnBurst(f.x, f.z - 60, '#f9a8d4', 24, 260, 7);
      addFloatText(f.x, f.z - f.data.height - 22, '樱花疾风 +80!', '#f9a8d4', 20);
      window.sound.armor();
    } else if (f.charId === 'hu') {
      // 回溯气旋：回复 180 HP + 弹开周围贴脸敌人
      f.hp = Math.min(f.maxHp, f.hp + 180);
      spawnBurst(f.x, f.z - 50, '#6ee7b7', 26, 300, 7);
      addFloatText(f.x, f.z - f.data.height - 22, '回溯 +180!', '#6ee7b7', 21);
      window.sound.armor();
      if (Math.abs(opp.x - f.x) < 165 && Math.abs(opp.z - f.z) < 110) {
        applyHit(f, opp, { dmg: 55, kbX: 340, kbH: 320, hitstun: 0.45, heavy: false, color: '#10b981' });
      }
    } else if (f.charId === 'sasuke') {
      // 炎遁·加具土命：身周爆出黑紫火盾
      projectiles.push({ type: 'kagutsuchi', owner: f, x: f.x, z: f.z, life: 0.45, maxLife: 0.45, didHit: false });
      addFloatText(f.x, f.z - f.data.height - 22, '炎遁·加具土命!', '#c084fc', 22);
      window.sound.energy(); addShake(8, 0.2);
    }
    return true;
  }

  function startAttack(f) {
    if (f.state === 'attack') { f.attackBuffer = 0.24; return; }
    if (!['idle', 'walk', 'jump'].includes(f.state)) return;
    f.state = 'attack'; f.stateTime = 0; f.attackDidHit = false;
    f.attackStep = f.comboWindow > 0 ? (f.attackStep % 4) + 1 : 1;
    f.comboWindow = 0.56;
    f.vx = f.facing * (f.attackStep === 4 ? 320 : 185);
    f.vz = 0;
    if (f.attackStep === 3 && f.charId === 'squash' && f.h <= 2) f.vh = -320;
    window.sound.whoosh();
  }

  function startSkill1(f, opp) {
    if (f.cds.sk1 > 0 || !['idle', 'walk', 'jump', 'attack'].includes(f.state)) return false;
    f.cds.sk1 = f.data.sk1.cd;
    f.state = 'sk1'; f.stateTime = 0; f.attackDidHit = false;
    f.sk1Phase = 0; f.sk1TargetX = opp.x; f.sk1TargetZ = opp.z;
    f.facing = opp.x >= f.x ? 1 : -1;
    window.sound.whoosh();

    if (f.charId === 'squash') {
      f.invuln = 0.28;
      addFloatText(f.x, f.z - f.data.height - 20, '嗯?!', '#bef264', 28);
    } else if (f.charId === 'ninja') {
      f.invuln = 0.44; f.vx = f.facing * 920;
      addFloatText(f.x, f.z - f.data.height - 18, '蓝影瞬步!', '#7dd3fc', 22);
    } else if (f.charId === 'whu') {
      // 射击选手精准掷枪：十环追枪
      f.vx = -f.facing * 80;
      addFloatText(f.x, f.z - f.data.height - 18, '十环·冷晖追枪!', '#fde047', 21);
      projectiles.push({
        type: 'spear', owner: f, x: f.x + f.facing * 56, z: f.z, h: 64,
        vx: f.facing * 960, facing: f.facing, life: 1.15, maxLife: 1.15, didHit: false
      });
      window.sound.energy();
    } else if (f.charId === 'hu') {
      // 胡俊杰：抛出怀表时间环牵引 + 闪拳
      f.vx = f.facing * 420;
      addFloatText(f.x, f.z - f.data.height - 18, '时限已到!', '#6ee7b7', 21);
      projectiles.push({
        type: 'clockring', owner: f, x: f.x + f.facing * 70, z: f.z, h: 55,
        vx: f.facing * 500, life: 0.9, maxLife: 0.9, didHit: false
      });
      window.sound.energy();
    } else if (f.charId === 'sasuke') {
      // 须佐能乎骨架臂大横扫
      f.armorTime = Math.max(f.armorTime, 0.25);
      f.vx = f.facing * 260;
      addFloatText(f.x, f.z - f.data.height - 18, '须佐·骨架臂!', '#d8b4fe', 22);
      window.sound.slam();
    }
    return true;
  }

  function startSkill2(f, opp) {
    if (f.cds.sk2 > 0 || !['idle', 'walk', 'jump', 'attack'].includes(f.state)) return false;
    f.cds.sk2 = f.data.sk2.cd;
    f.state = 'sk2'; f.stateTime = 0; f.attackDidHit = false; f.sk2Hits = 0;
    f.facing = opp.x >= f.x ? 1 : -1;

    if (f.charId === 'squash') {
      f.armorTime = Math.max(f.armorTime, 0.42);
      f.vx = f.facing * 640;
      f.vz = Math.sign(opp.z - f.z) * Math.min(80, Math.abs(opp.z - f.z) * 1.4);
      addFloatText(f.x, f.z - f.data.height - 18, '重瓜连滚!', '#bef264', 20);
      window.sound.whoosh();
    } else if (f.charId === 'ninja') {
      f.vx = -f.facing * 90;
      addFloatText(f.x, f.z - f.data.height - 18, '追踪螺旋气弹!', '#7dd3fc', 20);
      projectiles.push({
        type: 'orb', owner: f, x: f.x + f.facing * 56, z: f.z, h: 64,
        vx: f.facing * 680, r: 30, life: 1.65, maxLife: 1.65, hits: 0, hitTimer: 0
      });
      window.sound.energy();
    } else if (f.charId === 'whu') {
      // 马超×司空震：奔雷疾电突刺
      f.armorTime = Math.max(f.armorTime, 0.22);
      f.vx = f.facing * 880;
      f.vz = Math.sign(opp.z - f.z) * Math.min(180, Math.abs(opp.z - f.z) * 2.6);
      addFloatText(f.x, f.z - f.data.height - 18, '奔雷·疾电突刺!', '#fde047', 21);
      window.sound.thunder();
    } else if (f.charId === 'hu') {
      // 胡俊杰名台词梗：久候之怒震波！
      f.vx = 0; f.vz = 0;
      addFloatText(f.x, f.z - f.data.height - 24, '让我等多久?!', '#fef08a', 24);
      projectiles.push({ type: 'shockwave', owner: f, x: f.x, z: f.z, life: 0.45, maxLife: 0.45, didHit: false });
      window.sound.slam(); addShake(11, 0.22);
    } else if (f.charId === 'sasuke') {
      // 阿玛特拉斯·天照！在对手脚下燃起持续黑炎（可走位躲避！）
      f.vx = 0; f.vz = 0;
      addFloatText(f.x, f.z - f.data.height - 24, '天照 · 阿玛特拉斯!', '#f87171', 24);
      projectiles.push({
        type: 'amaterasu', owner: f,
        x: Math.max(LEFT_WALL + 40, Math.min(RIGHT_WALL - 40, opp.x)),
        z: Math.max(Z_MIN, Math.min(Z_MAX, opp.z)),
        r: 76, life: 2.8, maxLife: 2.8, burnTimer: 0.08, hits: 0
      });
      window.sound.thunder(); addShake(8, 0.2);
    }
    return true;
  }

  function startUlt(f, opp) {
    if (f.beans < 4 || !['idle', 'walk', 'jump', 'attack'].includes(f.state)) return false;
    f.beans = 0; f.state = 'ult'; f.stateTime = 0;
    f.ultPhase = 0; f.ultHits = 0; f.invuln = 2.1;
    f.vx = 0; f.vz = 0; f.vh = 0;
    f.facing = opp.x >= f.x ? 1 : -1;
    ultDarkAlpha = 0.78; hitstop = 0.25;
    triggerUltCutin(f);
    return true;
  }

  // 智能 2.5D AI
  function updateAI(ai, opp, dt) {
    ai.aiJust = {};
    ai.aiDecisionTimer -= dt;
    const dx = opp.x - ai.x, dz = opp.z - ai.z;
    const distX = Math.abs(dx), distZ = Math.abs(dz);
    const dirX = dx >= 0 ? 1 : -1;

    const rate = aiDiff === 'easy' ? 0.34 : aiDiff === 'normal' ? 0.16 : 0.08;
    const aggro = aiDiff === 'easy' ? 0.42 : aiDiff === 'normal' ? 0.72 : 0.92;
    const subChance = aiDiff === 'easy' ? 0.08 : aiDiff === 'normal' ? 0.24 : 0.46;

    if ((ai.state === 'hurt' || ai.state === 'knockdown') && ai.cds.sub <= 0) {
      if (ai.aiDecisionTimer <= 0 && Math.random() < subChance) { ai.aiJust.sub = true; ai.aiDecisionTimer = 0.5; }
      return;
    }
    if (ai.aiDecisionTimer > 0) return;
    ai.aiDecisionTimer = rate + Math.random() * 0.12;
    ai.aiMove = { x: 0, z: 0 };

    // 主动走位避开天照黑炎！
    for (const pr of projectiles) {
      if (pr.type === 'amaterasu' && pr.owner !== ai && Math.abs(pr.x - ai.x) < pr.r + 20 && Math.abs(pr.z - ai.z) < 60) {
        ai.aiMove.z = ai.z > Z_MID ? -1 : 1;
        ai.aiMove.x = -dirX * 0.6;
        return;
      }
    }
    if ((opp.state === 'sk1' || opp.state === 'sk2') && distZ < 72 && Math.random() < 0.45 * aggro) {
      ai.aiMove.z = ai.z > Z_MID ? -1 : 1; ai.aiMove.x = -dirX * 0.3; return;
    }
    if (ai.beans >= 4 && distX < 400 && distZ < 115 && Math.random() < aggro * 0.85) { ai.aiJust.ult = true; return; }
    if (ai.cds.scroll <= 0 && distX < 420 && Math.random() < 0.24 * aggro) {
      if (ai.charId === 'ninja' && opp.armorTime > 0) { ai.aiJust.scroll = true; return; }
      if (ai.charId === 'hu' && ai.hp < ai.maxHp * 0.78) { ai.aiJust.scroll = true; return; }
      if (Math.random() < 0.45) { ai.aiJust.scroll = true; return; }
    }
    if (distX > 140 && distX < 480 && distZ < 95 && Math.random() < 0.48 * aggro) {
      if (ai.cds.sk1 <= 0 && Math.random() < 0.55) { ai.aiJust.skill1 = true; return; }
      if (ai.cds.sk2 <= 0) { ai.aiJust.skill2 = true; return; }
    }
    if (distZ > 36) ai.aiMove.z = dz > 0 ? 1 : -1;
    if (distX > 105) ai.aiMove.x = dirX;
    else if (distZ <= 60) {
      if (Math.random() < aggro) ai.aiJust.attack = true;
      else ai.aiMove.x = -dirX * 0.6;
      if (ai.comboCount >= 2 && ai.cds.sk1 <= 0 && Math.random() < 0.45) ai.aiJust.skill1 = true;
    }
  }

  function updateFighter(f, opp, dt) {
    f.animTime += dt; f.stateTime += dt;
    f.squashX += (1 - f.squashX) * Math.min(1, dt * 14);
    f.squashY += (1 - f.squashY) * Math.min(1, dt * 14);

    if (f.invuln > 0) f.invuln = Math.max(0, f.invuln - dt);
    if (f.armorTime > 0) f.armorTime = Math.max(0, f.armorTime - dt);
    if (f.hasteTime > 0) f.hasteTime = Math.max(0, f.hasteTime - dt);
    if (f.protectFlash > 0) {
      f.protectFlash = Math.max(0, f.protectFlash - dt);
      if (f.protectFlash <= 0) f.protectDmg = 0;
    } else if (!['hurt', 'knockdown'].includes(f.state) && f.protectDmg > 0) {
      f.protectDmg = Math.max(0, f.protectDmg - 140 * dt);
    }
    if (f.comboWindow > 0) f.comboWindow = Math.max(0, f.comboWindow - dt);
    if (f.attackBuffer > 0) f.attackBuffer = Math.max(0, f.attackBuffer - dt);
    for (const k of Object.keys(f.cds)) if (f.cds[k] > 0) f.cds[k] = Math.max(0, f.cds[k] - dt);

    if (f.comboTimer > 0) {
      f.comboTimer -= dt;
      if (f.comboTimer <= 0) { f.comboCount = 0; f.comboDmg = 0; }
    }

    if (f.isAI && phase === 'fight') updateAI(f, opp, dt);
    if (phase === 'fight' && isJust(f, 'sub')) tryUseSubstitution(f, opp);

    if (f.state === 'dead') {
      f.vx *= Math.pow(0.25, dt); f.vz = 0;
    } else if (f.state === 'hurt' || f.state === 'knockdown') {
      f.hitstun -= dt; f.vx *= Math.pow(0.08, dt); f.vz = 0;
      if (f.h <= 1 && f.hitstun <= 0) f.state = 'idle';
    } else if (f.state === 'attack') updateAttackState(f, opp, dt);
    else if (f.state === 'sk1') updateSkill1State(f, opp, dt);
    else if (f.state === 'sk2') updateSkill2State(f, opp, dt);
    else if (f.state === 'ult') updateUltState(f, opp, dt);
    else if (phase === 'fight') {
      const mv = getMoveVector(f);
      const moving = Math.hypot(mv.x, mv.z) > 0.08;
      if (Math.abs(mv.x) > 0.12) f.facing = mv.x > 0 ? 1 : -1;
      else f.facing = opp.x >= f.x ? 1 : -1;
      const spdMul = f.hasteTime > 0 ? 1.32 : 1;
      if (moving) {
        f.vx = mv.x * f.data.speed * spdMul;
        f.vz = mv.z * f.data.zSpeed * spdMul;
        if (f.h <= 1) f.state = 'walk';
      } else {
        f.vx *= Math.pow(0.005, dt); f.vz *= Math.pow(0.005, dt);
        if (f.h <= 1) f.state = 'idle';
      }
      if (isJust(f, 'jump') && f.h <= 1) {
        f.vh = f.data.jumpVel; f.state = 'jump';
        f.squashX = 0.85; f.squashY = 1.18; window.sound.jump();
      }
      if (isJust(f, 'ult')) startUlt(f, opp);
      else if (isJust(f, 'skill1')) startSkill1(f, opp);
      else if (isJust(f, 'skill2')) startSkill2(f, opp);
      else if (isJust(f, 'scroll')) tryUseScroll(f, opp);
      else if (isJust(f, 'attack')) startAttack(f);
    } else {
      f.vx *= Math.pow(0.01, dt); f.vz = 0;
      f.state = f.state === 'dead' ? 'dead' : 'idle';
    }

    f.x += f.vx * dt; f.z += f.vz * dt;
    if (!(f.state === 'sk1' && f.charId === 'squash' && f.sk1Phase === 1) &&
        !(f.state === 'ult' && (f.charId === 'squash' || f.charId === 'whu') && f.ultPhase === 0)) {
      f.vh += GRAVITY * dt; f.h -= f.vh * dt;
    }

    if (f.h < 0) {
      const impact = f.vh; f.h = 0;
      if (f.state === 'knockdown' && impact > 360) {
        f.vh = -impact * 0.36; addShake(5, 0.08); spawnSmoke(f.x, f.z, 4);
      } else {
        f.vh = 0;
        if (impact > 420) { f.squashX = 1.22; f.squashY = 0.8; }
        if (f.state === 'jump') f.state = 'idle';
      }
    }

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
    const isLong = f.charId === 'whu' || f.charId === 'sasuke';
    const isNinja = f.charId === 'ninja';
    const dur = f.attackStep === 4 ? (isNinja ? 0.28 : 0.34) : (isNinja ? 0.2 : 0.24);
    f.vx *= Math.pow(0.08, dt); f.vz *= Math.pow(0.08, dt);

    if (!f.attackDidHit && f.stateTime >= 0.05 && f.stateTime <= 0.19) {
      const reach = isLong ? 148 : isNinja ? 132 : 114;
      const zTol = isLong ? 74 : isNinja ? 78 : 68;
      const dx = opp.x - f.x;
      if (Math.abs(dx) < reach && Math.sign(dx || f.facing) === f.facing && Math.abs(opp.z - f.z) < zTol && Math.abs(opp.h - f.h) < 120) {
        const isLast = f.attackStep === 4;
        const baseDmg = isNinja ? (isLast ? 68 : 42 + f.attackStep * 4)
                      : isLong  ? (isLast ? 64 : 38 + f.attackStep * 4)
                      : f.charId === 'hu' ? (isLast ? 60 : 36 + f.attackStep * 4)
                      : (isLast ? 56 : 32 + f.attackStep * 3);
        f.attackDidHit = applyHit(f, opp, {
          dmg: baseDmg, kbX: isLast ? 300 : 115, kbH: isLast ? 510 : (f.attackStep === 3 ? 320 : 120),
          hitstun: isLast ? 0.56 : 0.38, heavy: isLast, hitstopDur: isLast ? 0.075 : 0.036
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
      if (f.attackBuffer > 0) { f.attackBuffer = 0; startAttack(f); }
    }
  }

  function updateSkill1State(f, opp, dt) {
    if (f.charId === 'squash') {
      if (f.sk1Phase === 0) {
        f.vx = 0; f.vz = 0; f.squashX = 1.18; f.squashY = 0.84;
        if (f.stateTime >= 0.22) {
          f.sk1Phase = 1; f.stateTime = 0; f.sk1TargetX = opp.x; f.sk1TargetZ = opp.z;
          f.invuln = 0.42; window.sound.jump();
        }
      } else if (f.sk1Phase === 1) {
        const t = Math.min(1, f.stateTime / 0.40);
        f.x += (f.sk1TargetX - f.x) * Math.min(1, dt * 10);
        f.z += (f.sk1TargetZ - f.z) * Math.min(1, dt * 10);
        f.h = Math.sin(t * Math.PI) * 300;
        if (t > 0.6) spawnAfterimage(f, 'rgba(163,230,53,0.45)');
        if (t >= 1) {
          f.h = 0; f.sk1Phase = 2; f.stateTime = 0; f.squashX = 1.46; f.squashY = 0.58;
          window.sound.slam(); addShake(14, 0.26);
          groundCracks.push({ x: f.x, z: f.z, w: 140, life: 4.5 });
          spawnBurst(f.x, f.z - 12, '#a3e635', 22, 360, 7); spawnSmoke(f.x, f.z, 10);
          if (Math.abs(opp.x - f.x) < 140 && Math.abs(opp.z - f.z) < 90 && opp.h < 120) {
            applyHit(f, opp, { dmg: 135, kbX: 250, kbH: 560, hitstun: 0.68, heavy: true, grantBean: true, hitstopDur: 0.085 });
            f.attackDidHit = true;
          }
        }
      } else if (f.stateTime >= 0.28) f.state = 'idle';
    } else if (f.charId === 'ninja') {
      f.vx = f.facing * 920;
      f.vz = Math.sign(opp.z - f.z) * Math.min(170, Math.abs(opp.z - f.z) * 3);
      if (Math.random() < 0.78) spawnAfterimage(f, 'rgba(56,189,248,0.6)');
      if (f.stateTime >= 0.04 && f.stateTime <= 0.34) {
        const hitIdx = Math.floor(f.stateTime / 0.095) + 1;
        if (hitIdx > f.sk1Phase && Math.abs(opp.x - f.x) < 104 && Math.abs(opp.z - f.z) < 92 && Math.abs(opp.h - f.h) < 130) {
          f.sk1Phase = hitIdx;
          applyHit(f, opp, { dmg: 54, kbX: 165, kbH: 380, hitstun: 0.54, heavy: hitIdx >= 3, grantBean: !f.attackDidHit, hitstopDur: 0.042 });
          f.attackDidHit = true;
        }
      }
      if (f.stateTime >= 0.36) { f.vx = 0; f.vz = 0; f.state = 'idle'; }
    } else if (f.charId === 'whu') {
      f.vx *= Math.pow(0.05, dt);
      if (f.stateTime >= 0.24) f.state = 'idle';
    } else if (f.charId === 'hu') {
      f.vx *= Math.pow(0.08, dt);
      if (!f.attackDidHit && f.stateTime >= 0.14 && f.stateTime <= 0.28) {
        if (Math.abs(opp.x - f.x) < 130 && Math.abs(opp.z - f.z) < 82) {
          applyHit(f, opp, { dmg: 92, kbX: 260, kbH: 430, hitstun: 0.54, heavy: true, grantBean: true, color: '#10b981' });
          f.attackDidHit = true;
        }
      }
      if (f.stateTime >= 0.32) f.state = 'idle';
    } else if (f.charId === 'sasuke') {
      // 须佐骨架臂大横挥
      f.vx *= Math.pow(0.08, dt);
      if (!f.attackDidHit && f.stateTime >= 0.09 && f.stateTime <= 0.28) {
        const dx = opp.x - f.x;
        if (Math.abs(dx) < 195 && Math.sign(dx || f.facing) === f.facing && Math.abs(opp.z - f.z) < 95) {
          spawnBurst(opp.x, opp.z - 60, '#a855f7', 22, 360, 7);
          applyHit(f, opp, { dmg: 128, kbX: 310, kbH: 520, hitstun: 0.62, heavy: true, grantBean: true, color: '#a855f7' });
          f.attackDidHit = true;
        }
      }
      if (f.stateTime >= 0.36) f.state = 'idle';
    }
  }

  function updateSkill2State(f, opp, dt) {
    if (f.charId === 'squash') {
      f.vx = f.facing * 640;
      if (Math.random() < 0.5) spawnAfterimage(f, 'rgba(250,204,21,0.42)');
      if (Math.abs(opp.x - f.x) < 96 && Math.abs(opp.z - f.z) < 74 && Math.abs(opp.h - f.h) < 110 && f.sk2Hits < 2 && f.stateTime > f.sk2Hits * 0.22) {
        f.sk2Hits++;
        applyHit(f, opp, { dmg: 64, kbX: 300, kbH: 400, hitstun: 0.48, heavy: f.sk2Hits === 2, grantBean: !f.attackDidHit, hitstopDur: 0.05 });
        f.attackDidHit = true;
      }
      if (f.stateTime >= 0.58) { f.vx *= 0.2; f.vz = 0; f.state = 'idle'; }
    } else if (f.charId === 'whu') {
      // 奔雷突刺（2段穿刺）
      f.vx = f.facing * 860;
      if (Math.random() < 0.72) spawnAfterimage(f, 'rgba(250,204,21,0.55)');
      if (f.stateTime >= 0.04 && f.stateTime <= 0.32 && f.sk2Hits < 2 && f.stateTime > f.sk2Hits * 0.14) {
        if (Math.abs(opp.x - f.x) < 120 && Math.abs(opp.z - f.z) < 86 && Math.abs(opp.h - f.h) < 120) {
          f.sk2Hits++;
          applyHit(f, opp, { dmg: 68, kbX: 220, kbH: 410, hitstun: 0.52, heavy: f.sk2Hits === 2, grantBean: !f.attackDidHit, color: '#facc15' });
          f.attackDidHit = true;
        }
      }
      if (f.stateTime >= 0.34) { f.vx = 0; f.vz = 0; f.state = 'idle'; }
    } else {
      f.vx *= Math.pow(0.05, dt); f.vz = 0;
      if (f.stateTime >= 0.26) f.state = 'idle';
    }
  }

  function updateUltState(f, opp, dt) {
    ultDarkAlpha = Math.max(0.45, ultDarkAlpha - dt * 0.35);
    if (f.charId === 'squash') {
      if (f.ultPhase === 0) {
        f.h = Math.min(430, f.h + 720 * dt); f.squashX = 1.6; f.squashY = 1.6;
        if (f.stateTime >= 0.48) { f.ultPhase = 1; f.stateTime = 0; f.x = opp.x; f.z = opp.z; }
      } else if (f.ultPhase === 1) {
        f.h = Math.max(0, f.h - 1850 * dt); f.squashX = 1.8; f.squashY = 1.55;
        if (f.stateTime > 0.06 && f.ultHits < 2 && Math.floor(f.stateTime / 0.14) > f.ultHits) {
          f.ultHits++; addShake(9, 0.12); spawnBurst(f.x, f.z - 60, '#bef264', 18, 360, 7);
          if (Math.abs(opp.x - f.x) < 200 && Math.abs(opp.z - f.z) < 120) {
            applyHit(f, opp, { dmg: 65, kbX: 60, kbH: 400, hitstun: 0.7, heavy: true, ignoreProtect: true });
          }
        }
        if (f.h <= 0) {
          f.h = 0; f.ultPhase = 2; f.stateTime = 0; f.squashX = 2.05; f.squashY = 0.72;
          window.sound.slam(); addShake(22, 0.45); screenFlash = 0.65;
          groundCracks.push({ x: f.x, z: f.z, w: 240, life: 7 });
          spawnBurst(f.x, f.z - 20, '#fde047', 40, 520, 9); spawnSmoke(f.x, f.z, 16);
          if (Math.abs(opp.x - f.x) < 210 && Math.abs(opp.z - f.z) < 125) {
            applyHit(f, opp, { dmg: 280, kbX: 360, kbH: 740, hitstun: 0.9, heavy: true, ignoreProtect: true, knockdown: true, hitstopDur: 0.14 });
          }
        }
      } else if (f.stateTime >= 0.45) { f.state = 'idle'; ultDarkAlpha = 0; }
    } else if (f.charId === 'ninja') {
      if (f.ultPhase === 0) {
        if (f.stateTime >= 0.22) { f.ultPhase = 1; f.stateTime = 0; spawnBurst(f.x, f.z - 60, '#38bdf8', 32, 480, 7); }
      } else if (f.ultPhase === 1) {
        if (f.stateTime >= f.ultHits * 0.12 && f.ultHits < 6) {
          f.ultHits++;
          f.x = Math.max(LEFT_WALL, Math.min(RIGHT_WALL, opp.x + (f.ultHits % 2 === 0 ? -90 : 90)));
          f.z = opp.z; f.facing = opp.x >= f.x ? 1 : -1;
          spawnAfterimage(f, 'rgba(56,189,248,0.88)');
          applyHit(f, opp, { dmg: 40, kbX: 35, kbH: 360, hitstun: 0.65, ignoreProtect: true, hitstopDur: 0.03 });
        }
        if (f.ultHits >= 6 && f.stateTime >= 0.88) {
          f.ultPhase = 2; f.stateTime = 0; window.sound.slam(); addShake(22, 0.45); screenFlash = 0.72;
          spawnBurst(opp.x, opp.z - 70, '#7dd3fc', 50, 580, 9);
          applyHit(f, opp, { dmg: 220, kbX: 460, kbH: 740, hitstun: 0.9, heavy: true, ignoreProtect: true, knockdown: true, hitstopDur: 0.14 });
        }
      } else if (f.stateTime >= 0.4) { f.state = 'idle'; ultDarkAlpha = 0; }
    } else if (f.charId === 'whu') {
      // 万雷天牢·百步穿杨：腾空三道天雷 + 终极雷枪
      if (f.ultPhase === 0) {
        f.h = Math.min(260, f.h + 620 * dt);
        if (f.stateTime >= 0.35) { f.ultPhase = 1; f.stateTime = 0; }
      } else if (f.ultPhase === 1) {
        if (f.ultHits < 3 && f.stateTime >= f.ultHits * 0.22) {
          f.ultHits++;
          projectiles.push({ type: 'thunder', owner: f, x: opp.x, z: opp.z, life: 0.38, maxLife: 0.38, didHit: false, customDmg: 75, ignoreProtect: true });
          window.sound.thunder(); addShake(12, 0.2);
        }
        if (f.ultHits >= 3 && f.stateTime >= 0.82) {
          f.ultPhase = 2; f.stateTime = 0;
          f.h = 0; f.x = opp.x - f.facing * 120; f.z = opp.z;
          window.sound.slam(); addShake(20, 0.4); screenFlash = 0.65;
          spawnBurst(opp.x, opp.z - 60, '#facc15', 46, 560, 9);
          applyHit(f, opp, { dmg: 215, kbX: 420, kbH: 700, hitstun: 0.85, heavy: true, ignoreProtect: true, knockdown: true, hitstopDur: 0.13 });
        }
      } else if (f.stateTime >= 0.42) { f.state = 'idle'; ultDarkAlpha = 0; }
    } else if (f.charId === 'hu') {
      // 胡俊杰·终焉读秒：5次指针闪击 + 零点钟爆
      if (f.ultPhase === 0) {
        if (f.stateTime >= 0.22) { f.ultPhase = 1; f.stateTime = 0; spawnBurst(opp.x, opp.z - 60, '#fbbf24', 30, 440, 7); }
      } else if (f.ultPhase === 1) {
        if (f.ultHits < 5 && f.stateTime >= f.ultHits * 0.15) {
          f.ultHits++;
          f.x = Math.max(LEFT_WALL, Math.min(RIGHT_WALL, opp.x + (f.ultHits % 2 === 0 ? -85 : 85)));
          f.z = opp.z; f.facing = opp.x >= f.x ? 1 : -1;
          spawnAfterimage(f, 'rgba(16,185,129,0.85)');
          applyHit(f, opp, { dmg: 46, kbX: 35, kbH: 330, hitstun: 0.65, ignoreProtect: true, hitstopDur: 0.03, color: '#fbbf24' });
        }
        if (f.ultHits >= 5 && f.stateTime >= 0.9) {
          f.ultPhase = 2; f.stateTime = 0;
          projectiles.push({ type: 'shockwave', owner: f, x: opp.x, z: opp.z, life: 0.55, maxLife: 0.55, didHit: false, customDmg: 220, ignoreProtect: true });
          window.sound.bell(); addShake(22, 0.45); screenFlash = 0.68;
          spawnBurst(opp.x, opp.z - 60, '#fef08a', 48, 560, 9);
        }
      } else if (f.stateTime >= 0.42) { f.state = 'idle'; ultDarkAlpha = 0; }
    } else if (f.charId === 'sasuke') {
      // 须佐能乎·天照炎雷：紫焰巨斩 + 连环天照业火！
      if (f.ultPhase === 0) {
        if (f.stateTime >= 0.28) {
          f.ultPhase = 1; f.stateTime = 0;
          spawnBurst(f.x, f.z - 70, '#9333ea', 40, 500, 8);
          window.sound.thunder();
        }
      } else if (f.ultPhase === 1) {
        if (f.ultHits < 3 && f.stateTime >= f.ultHits * 0.2) {
          f.ultHits++;
          const ax = Math.max(LEFT_WALL + 40, Math.min(RIGHT_WALL - 40, opp.x + (f.ultHits - 2) * 70));
          projectiles.push({
            type: 'amaterasu', owner: f, x: ax, z: opp.z,
            r: 82, life: 2.0, maxLife: 2.0, burnTimer: 0.06, hits: 0, ignoreProtect: true
          });
          spawnBurst(ax, opp.z - 40, '#18181b', 20, 320, 9);
          applyHit(f, opp, { dmg: 78, kbX: 60, kbH: 380, hitstun: 0.7, heavy: true, ignoreProtect: true, color: '#a855f7' });
        }
        if (f.ultHits >= 3 && f.stateTime >= 0.78) {
          f.ultPhase = 2; f.stateTime = 0;
          window.sound.slam(); addShake(24, 0.48); screenFlash = 0.7;
          spawnBurst(opp.x, opp.z - 80, '#c084fc', 54, 600, 9);
          applyHit(f, opp, { dmg: 230, kbX: 460, kbH: 760, hitstun: 0.9, heavy: true, ignoreProtect: true, knockdown: true, hitstopDur: 0.14, color: '#ef4444' });
        }
      } else if (f.stateTime >= 0.45) { f.state = 'idle'; ultDarkAlpha = 0; }
    }
  }

  function updateProjectiles(dt) {
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const p = projectiles[i];
      p.life -= dt;
      const opp = p.owner.slot === 1 ? p2 : p1;

      if (p.type === 'orb') {
        p.x += p.vx * dt;
        const dz = opp.z - p.z;
        p.z += Math.sign(dz) * Math.min(Math.abs(dz), 130 * dt);
        p.hitTimer -= dt;
        if (Math.random() < 0.75) {
          particles.push({ x: p.x + (Math.random() - 0.5) * 20, y: p.z - p.h + (Math.random() - 0.5) * 20,
            vx: -p.vx * 0.15, vy: (Math.random() - 0.5) * 80, size: 5 + Math.random() * 5,
            color: '#7dd3fc', life: 0.2, maxLife: 0.2, grav: 0 });
        }
        if (p.hitTimer <= 0 && p.hits < 3 && Math.abs(opp.x - p.x) < p.r + 44 && Math.abs(opp.z - p.z) < 76 && Math.abs(opp.h - p.h) < 110) {
          p.hits++; p.hitTimer = 0.13; p.vx *= 0.48;
          if (p.hits === 1) gainBean(p.owner, 1);
          applyHit(p.owner, opp, { dmg: 48, kbX: 60, kbH: 340, hitstun: 0.5, heavy: p.hits === 3, color: '#38bdf8' });
          if (p.hits >= 3) { spawnBurst(p.x, p.z - p.h, '#7dd3fc', 24, 340, 6); p.life = 0; }
        }
      } else if (p.type === 'spear') {
        // 马超×射击选手：高速精准雷枪
        p.x += p.vx * dt;
        const dz = opp.z - p.z;
        p.z += Math.sign(dz) * Math.min(Math.abs(dz), 185 * dt);
        if (Math.random() < 0.85) {
          particles.push({ x: p.x, y: p.z - p.h, vx: -p.vx * 0.12, vy: (Math.random() - 0.5) * 60,
            size: 4 + Math.random() * 4, color: '#facc15', life: 0.18, maxLife: 0.18, grav: 0 });
        }
        if (!p.didHit && Math.abs(opp.x - p.x) < 58 && Math.abs(opp.z - p.z) < 68 && Math.abs(opp.h - p.h) < 110) {
          p.didHit = true;
          gainBean(p.owner, 1);
          applyHit(p.owner, opp, { dmg: 122, kbX: 280, kbH: 430, hitstun: 0.58, heavy: true, color: '#facc15' });
          spawnBurst(p.x, p.z - p.h, '#fde047', 26, 390, 7);
          p.life = 0;
        }
      } else if (p.type === 'clockring') {
        p.x += p.vx * dt;
        const dz = opp.z - p.z;
        p.z += Math.sign(dz) * Math.min(Math.abs(dz), 110 * dt);
        if (!p.didHit && Math.abs(opp.x - p.x) < 54 && Math.abs(opp.z - p.z) < 76) {
          p.didHit = true;
          gainBean(p.owner, 1);
          // 轻微拉回牵制
          opp.x += Math.sign(p.owner.x - opp.x) * 45;
          applyHit(p.owner, opp, { dmg: 52, kbX: -40, kbH: 220, hitstun: 0.55, color: '#fbbf24' });
          p.life = 0.12;
        }
      } else if (p.type === 'shockwave') {
        if (!p.didHit && p.maxLife - p.life >= 0.08) {
          p.didHit = true;
          if (Math.abs(opp.x - p.x) < 195 && Math.abs(opp.z - p.z) < 115) {
            if (!p.ignoreProtect) gainBean(p.owner, 1);
            applyHit(p.owner, opp, {
              dmg: p.customDmg || 118, kbX: 380, kbH: 540, hitstun: 0.65,
              heavy: true, ignoreProtect: !!p.ignoreProtect, color: '#fbbf24'
            });
          }
        }
      } else if (p.type === 'kagutsuchi') {
        p.x = p.owner.x; p.z = p.owner.z;
        if (!p.didHit && p.maxLife - p.life >= 0.07) {
          p.didHit = true;
          if (Math.abs(opp.x - p.x) < 145 && Math.abs(opp.z - p.z) < 95) {
            applyHit(p.owner, opp, { dmg: 96, kbX: 280, kbH: 400, hitstun: 0.55, heavy: true, color: '#a855f7' });
          }
        }
      } else if (p.type === 'amaterasu') {
        // 漆黑天照业火：持续灼烧地板范围内敌人（可走位躲出！）
        if (Math.random() < 0.7) {
          particles.push({
            x: p.x + (Math.random() - 0.5) * p.r * 1.4,
            y: p.z - Math.random() * 20,
            vx: (Math.random() - 0.5) * 40,
            vy: -70 - Math.random() * 90,
            size: 6 + Math.random() * 7,
            color: Math.random() < 0.65 ? '#18181b' : '#9333ea',
            life: 0.35 + Math.random() * 0.25, maxLife: 0.6, grav: -60
          });
        }
        p.burnTimer -= dt;
        if (p.burnTimer <= 0 && p.hits < 4) {
          if (Math.abs(opp.x - p.x) < p.r && Math.abs(opp.z - p.z) < 64 && opp.h < 95) {
            p.hits++;
            p.burnTimer = 0.45;
            if (p.hits === 1 && !p.ignoreProtect) gainBean(p.owner, 1);
            applyHit(p.owner, opp, {
              dmg: 36, kbX: 15, kbH: 0, hitstun: 0.22, heavy: false,
              noKnock: p.hits > 1, ignoreProtect: !!p.ignoreProtect, color: '#a855f7'
            });
          } else {
            p.burnTimer = 0.14;
          }
        }
      } else if (p.type === 'thunder') {
        if (!p.didHit && p.maxLife - p.life >= 0.08) {
          p.didHit = true;
          spawnBurst(p.x, p.z - 40, '#bae6fd', 26, 360, 6);
          if (Math.abs(opp.x - p.x) < 88 && Math.abs(opp.z - p.z) < 92) {
            applyHit(p.owner, opp, {
              dmg: p.customDmg || 115, kbX: 40, kbH: 520, hitstun: 0.68,
              heavy: true, breaksArmor: true, ignoreProtect: !!p.ignoreProtect, color: '#7dd3fc'
            });
          }
        }
      }

      if (p.life <= 0 || p.x < -100 || p.x > W + 100) projectiles.splice(i, 1);
    }
  }

  function updateEffects(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += pt.grav * dt; pt.life -= dt;
      if (pt.life <= 0) particles.splice(i, 1);
    }
    for (let i = logs.length - 1; i >= 0; i--) { logs[i].life -= dt; if (logs[i].life <= 0) logs.splice(i, 1); }
    for (let i = afterimages.length - 1; i >= 0; i--) { afterimages[i].life -= dt; if (afterimages[i].life <= 0) afterimages.splice(i, 1); }
    for (let i = floatTexts.length - 1; i >= 0; i--) {
      const ft = floatTexts[i]; ft.y += ft.vy * dt; ft.vy *= Math.pow(0.25, dt); ft.life -= dt;
      if (ft.life <= 0) floatTexts.splice(i, 1);
    }
    for (let i = groundCracks.length - 1; i >= 0; i--) { groundCracks[i].life -= dt; if (groundCracks[i].life <= 0) groundCracks.splice(i, 1); }
    for (const pl of petals) {
      pl.x += pl.vx * dt; pl.y += pl.vy * dt; pl.rot += pl.vrot * dt;
      if (pl.x < -20 || pl.y > FLOOR_TOP + 60) { pl.x = W + 20 + Math.random() * 120; pl.y = Math.random() * 240; }
    }
  }

  function updateHud() {
    if (!p1 || !p2) return;
    const p1Pct = Math.max(0, (p1.hp / p1.maxHp) * 100);
    const p2Pct = Math.max(0, (p2.hp / p2.maxHp) * 100);
    $('p1-hp').style.width = `${p1Pct}%`; $('p1-hp-lag').style.width = `${p1Pct}%`;
    $('p1-hp').classList.toggle('danger', p1Pct <= 25);
    $('p2-hp').style.width = `${p2Pct}%`; $('p2-hp-lag').style.width = `${p2Pct}%`;
    $('p2-hp').classList.toggle('danger', p2Pct <= 25);

    const p1PEl = $('p1-protect'), p2PEl = $('p2-protect');
    p1PEl.style.width = `${Math.min(100, (p1.protectDmg / PROTECT_MAX) * 100)}%`;
    p2PEl.style.width = `${Math.min(100, (p2.protectDmg / PROTECT_MAX) * 100)}%`;
    p1PEl.classList.toggle('triggered', p1.protectFlash > 0);
    p2PEl.classList.toggle('triggered', p2.protectFlash > 0);

    document.querySelectorAll('#p1-beans .bean').forEach((b, i) => b.classList.toggle('lit', i < p1.beans));
    document.querySelectorAll('#p2-beans .bean').forEach((b, i) => b.classList.toggle('lit', i < p2.beans));
    $('p1-armor-badge').classList.toggle('hidden', p1.armorTime <= 0);
    $('p2-armor-badge').classList.toggle('hidden', p2.armorTime <= 0);

    const tEl = $('timer-val');
    tEl.textContent = String(Math.ceil(roundTime)).padStart(2, '0');
    tEl.classList.toggle('urgent', roundTime <= 15);

    updateComboBox('p1-combo', p1); updateComboBox('p2-combo', p2);
    updateSkillBtn('btn-sk1', p1.cds.sk1); updateSkillBtn('btn-sk2', p1.cds.sk2);
    updateSkillBtn('btn-sub', p1.cds.sub); updateSkillBtn('btn-scroll', p1.cds.scroll);
    $('btn-ult').classList.toggle('ready', p1.beans >= 4);
  }

  function updateComboBox(id, f) {
    const el = $(id);
    if (f.comboCount >= 2) {
      el.classList.remove('hidden');
      el.querySelector('.combo-num').textContent = f.comboCount;
      el.querySelector('.combo-dmg').textContent = `伤害 ${f.comboDmg}`;
    } else el.classList.add('hidden');
  }
  function updateSkillBtn(id, cd) {
    const btn = $(id), num = btn.querySelector('.skill-cd-num');
    if (cd > 0.05) { btn.classList.add('on-cd'); num.textContent = cd >= 1 ? Math.ceil(cd) : cd.toFixed(1); }
    else { btn.classList.remove('on-cd'); num.textContent = ''; }
  }

  // ==================== 场景与角色绘制 ====================
  function drawBackground() {
    const sky = ctx.createLinearGradient(0, 0, 0, FLOOR_TOP);
    sky.addColorStop(0, '#1e2c4a'); sky.addColorStop(0.45, '#59425a');
    sky.addColorStop(0.78, '#c96f4a'); sky.addColorStop(1, '#f4b56a');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, FLOOR_TOP);

    const sunGrad = ctx.createRadialGradient(W * 0.5, 290, 20, W * 0.5, 290, 210);
    sunGrad.addColorStop(0, 'rgba(255,244,196,0.96)'); sunGrad.addColorStop(0.35, 'rgba(253,186,116,0.65)');
    sunGrad.addColorStop(1, 'rgba(253,186,116,0)');
    ctx.fillStyle = sunGrad; ctx.beginPath(); ctx.arc(W * 0.5, 290, 210, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = 'rgba(255,220,180,0.14)';
    for (let i = 0; i < 4; i++) {
      const cx = ((i * 360 + bgTime * (10 + i * 3)) % (W + 300)) - 150;
      ctx.beginPath(); ctx.ellipse(cx, 105 + (i % 2) * 52, 130, 22, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#2c2944';
    ctx.beginPath(); ctx.moveTo(0, FLOOR_TOP); ctx.lineTo(0, 350); ctx.lineTo(180, 230);
    ctx.lineTo(360, 315); ctx.lineTo(540, 215); ctx.lineTo(740, 310); ctx.lineTo(940, 225);
    ctx.lineTo(1140, 300); ctx.lineTo(W, 255); ctx.lineTo(W, FLOOR_TOP); ctx.closePath(); ctx.fill();

    ctx.fillStyle = '#1b2833';
    for (let x = -20; x < W + 40; x += 64) {
      ctx.beginPath(); ctx.arc(x, FLOOR_TOP - (85 + Math.sin(x * 0.08) * 20) * 0.5, 46, 0, Math.PI * 2); ctx.fill();
    }
    // 鸟居
    ctx.fillStyle = '#5c1f25';
    const tx = W * 0.5;
    ctx.fillRect(tx - 110, 286, 22, 210); ctx.fillRect(tx + 88, 286, 22, 210);
    ctx.fillRect(tx - 155, 282, 310, 18); ctx.fillRect(tx - 132, 324, 264, 13);
    ctx.fillStyle = '#8b2630'; ctx.fillRect(tx - 165, 272, 330, 12);

    const gGrad = ctx.createLinearGradient(0, FLOOR_TOP, 0, H);
    gGrad.addColorStop(0, '#785a3f'); gGrad.addColorStop(0.45, '#59402b'); gGrad.addColorStop(1, '#261a12');
    ctx.fillStyle = gGrad; ctx.fillRect(0, FLOOR_TOP, W, H - FLOOR_TOP);
    ctx.fillStyle = '#a47f58'; ctx.fillRect(0, FLOOR_TOP, W, 6);

    ctx.strokeStyle = 'rgba(255,232,190,0.10)'; ctx.lineWidth = 1.5;
    for (const lz of [Z_MIN + 26, Z_MID, Z_MAX - 26]) {
      ctx.beginPath(); ctx.moveTo(LEFT_WALL - 30, lz); ctx.lineTo(RIGHT_WALL + 30, lz); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(26,16,8,0.42)'; ctx.lineWidth = 2;
    for (let x = 0; x <= W; x += 120) {
      ctx.beginPath(); ctx.moveTo(x, FLOOR_TOP + 6); ctx.lineTo((x - W / 2) * 1.48 + W / 2, H); ctx.stroke();
    }

    drawStake(150, FLOOR_TOP + 4); drawStake(W - 150, FLOOR_TOP + 4);

    for (const c of groundCracks) {
      ctx.save(); ctx.globalAlpha = Math.min(1, c.life / 2); ctx.strokeStyle = '#18100a'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(c.x - c.w * 0.5, c.z); ctx.lineTo(c.x - c.w * 0.25, c.z + 8);
      ctx.lineTo(c.x - c.w * 0.05, c.z - 4); ctx.lineTo(c.x + c.w * 0.2, c.z + 10); ctx.lineTo(c.x + c.w * 0.5, c.z + 2);
      ctx.stroke(); ctx.restore();
    }
    for (const pl of petals) {
      ctx.save(); ctx.translate(pl.x, pl.y); ctx.rotate(pl.rot);
      ctx.fillStyle = pl.pink ? 'rgba(255,195,210,0.72)' : 'rgba(251,191,36,0.65)';
      ctx.beginPath(); ctx.ellipse(0, 0, pl.r * 1.3, pl.r * 0.65, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
  }

  function drawStake(x, y) {
    ctx.save(); ctx.fillStyle = '#3b281a'; ctx.fillRect(x - 14, y - 82, 28, 82);
    ctx.fillStyle = '#291c12'; ctx.fillRect(x - 14, y - 82, 28, 12);
    ctx.fillStyle = '#d9b583'; ctx.beginPath(); ctx.arc(x, y - 48, 9, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }

  function drawLogs() {
    for (const l of logs) {
      ctx.save(); ctx.globalAlpha = Math.min(1, l.life); ctx.translate(l.x, l.z - 22); ctx.rotate(-0.14);
      ctx.fillStyle = '#8b5a2b'; ctx.strokeStyle = '#3b2210'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(-18, -32, 36, 64, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#deb887'; ctx.beginPath(); ctx.ellipse(0, -32, 18, 7, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
  }

  function getDepthScale(z) { return 0.88 + ((z - Z_MIN) / (Z_MAX - Z_MIN)) * 0.20; }
  function drawShadow(f) {
    const scale = Math.max(0.3, (1 - f.h / 460) * getDepthScale(f.z));
    ctx.save(); ctx.fillStyle = 'rgba(0,0,0,0.46)';
    ctx.beginPath(); ctx.ellipse(f.x, f.z + 2, 48 * scale, 13 * scale, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }

  function drawSquashBody(f, tintOnly = false) {
    const im = images.squash;
    const h = 112;
    const w = im.width ? (im.width / im.height) * h : 100;
    const bob = f.state === 'idle' ? Math.sin(f.animTime * 5) * 3 : 0;
    const roll = f.state === 'sk2' ? f.stateTime * 19 : 0;
    const ds = getDepthScale(f.z);

    ctx.save(); ctx.translate(f.x, f.z - f.h); ctx.scale(f.facing * f.squashX * ds, f.squashY * ds);
    if (f.state === 'dead' || f.state === 'knockdown') { ctx.translate(0, -40); ctx.rotate(-1.35); ctx.translate(0, 40); }
    else if (f.state === 'sk2') { ctx.translate(0, -h * 0.45); ctx.rotate(roll); ctx.translate(0, h * 0.45); }
    else if (f.state === 'attack') { ctx.rotate(f.attackStep % 2 === 0 ? 0.24 : 0.15); ctx.translate(10, 0); }
    else if (f.state === 'walk') { ctx.rotate(Math.sin(f.animTime * 14) * 0.08 + 0.05); ctx.translate(0, -Math.abs(Math.sin(f.animTime * 14)) * 10); }
    else if (f.state === 'hurt') ctx.rotate(-0.22);

    if (!tintOnly && f.armorTime > 0) {
      ctx.save(); ctx.strokeStyle = 'rgba(251,191,36,0.9)'; ctx.lineWidth = 5; ctx.shadowColor = '#fbbf24'; ctx.shadowBlur = 18;
      ctx.beginPath(); ctx.ellipse(0, -h * 0.48, w * 0.58, h * 0.54, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    }
    if (!tintOnly) {
      const wave = Math.sin(f.animTime * 10) * 10;
      ctx.strokeStyle = '#15803d'; ctx.lineWidth = 10; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-18, -h * 0.34); ctx.quadraticCurveTo(-48, -h * 0.38 + wave, -72, -h * 0.26 - wave * 0.6); ctx.stroke();
    }
    if (im.complete && im.naturalWidth > 0) {
      if (tintOnly) ctx.filter = 'brightness(1.4) hue-rotate(30deg)';
      ctx.drawImage(im, -w / 2, -h + bob, w, h);
    }
    if (!tintOnly && f.state === 'attack' && f.stateTime >= 0.04 && f.stateTime <= 0.18) {
      ctx.strokeStyle = f.attackStep === 4 ? '#facc15' : '#bef264'; ctx.lineWidth = f.attackStep === 4 ? 14 : 9;
      ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(38, -58, f.attackStep === 4 ? 64 : 46, -0.8, 0.9); ctx.stroke();
    }
    ctx.restore();
  }

  // 通用人形忍者身体绘制（分别定制 蓝衣忍徒 / 武大雷枪 / 胡俊杰 / 须佐止影 外观与武器！）
  function drawHumanoidBody(f, tintOnly = false) {
    const t = f.animTime;
    const walking = f.state === 'walk';
    const attacking = f.state === 'attack';
    const legSwing = walking ? Math.sin(t * 16) * 20 : 0;
    const armSwing = walking ? Math.sin(t * 16) * 16 : 0;
    const bob = f.state === 'idle' ? Math.sin(t * 5) * 3 : (walking ? -Math.abs(Math.sin(t * 16)) * 6 : 0);
    const ds = getDepthScale(f.z);

    const theme = {
      ninja:  { head: images.ninjaHead,  top: '#1e40af', bot: '#172554', belt: '#38bdf8', scarf: '#1d4ed8', slash: '#38bdf8', leg: '#1e3a8a' },
      whu:    { head: images.whuHead,    top: '#5b21b6', bot: '#2e1065', belt: '#facc15', scarf: '#a855f7', slash: '#fde047', leg: '#3b0764' },
      hu:     { head: images.huHead,     top: '#1f2937', bot: '#09090b', belt: '#10b981', scarf: '#fbbf24', slash: '#6ee7b7', leg: '#111827' },
      sasuke: { head: images.sasukeHead, top: '#f1f5f9', bot: '#cbd5e1', belt: '#7f1d1d', scarf: '#9333ea', slash: '#c084fc', leg: '#1e1b4b' }
    }[f.charId];

    ctx.save(); ctx.translate(f.x, f.z - f.h); ctx.scale(f.facing * f.squashX * ds, f.squashY * ds);
    if (f.state === 'dead' || f.state === 'knockdown') { ctx.translate(0, -34); ctx.rotate(-1.45); ctx.translate(0, 34); }
    else if (f.state === 'hurt') ctx.rotate(-0.2);
    else if (f.state === 'sk1' && f.charId === 'ninja') ctx.rotate(0.32);
    else if (f.state === 'sk2' && f.charId === 'whu') ctx.rotate(0.28);
    else if (walking) ctx.rotate(0.14);
    ctx.translate(0, bob);

    // 霸体金光
    if (!tintOnly && f.armorTime > 0) {
      ctx.save(); ctx.strokeStyle = 'rgba(251,191,36,0.9)'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.ellipse(0, -68, 46, 72, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    }
    // 武大雷枪：樱花疾风加速粉光
    if (!tintOnly && f.hasteTime > 0) {
      ctx.save(); ctx.strokeStyle = 'rgba(249,168,212,0.85)'; ctx.lineWidth = 4; ctx.setLineDash([8, 5]);
      ctx.beginPath(); ctx.ellipse(0, -68, 44, 68, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    }
    // 须佐止影：紫色须佐肋骨气场！（帅炸！）
    if (!tintOnly && f.charId === 'sasuke') {
      ctx.save();
      const pulse = 1 + Math.sin(t * 7) * 0.06;
      ctx.strokeStyle = 'rgba(168, 85, 247, 0.72)';
      ctx.shadowColor = '#9333ea'; ctx.shadowBlur = 16;
      ctx.lineWidth = f.state === 'ult' ? 8 : 5;
      ctx.beginPath();
      ctx.ellipse(0, -72, 48 * pulse, 76 * pulse, 0, -Math.PI * 0.9, Math.PI * 0.15);
      ctx.stroke();
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-40, -56); ctx.quadraticCurveTo(0, -40, 40, -58);
      ctx.moveTo(-42, -82); ctx.quadraticCurveTo(0, -66, 40, -84);
      ctx.stroke();
      ctx.restore();
    }
    // 胡俊杰：金色时钟光环
    if (!tintOnly && f.charId === 'hu') {
      ctx.save();
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, -72, 52, t * 2, t * 2 + Math.PI * 1.4); ctx.stroke();
      ctx.restore();
    }

    // 飘动围巾/丝带
    const ribWave = Math.sin(t * 12) * 8;
    ctx.strokeStyle = tintOnly ? (f.data ? f.data.color : theme.scarf) : theme.scarf;
    ctx.lineWidth = 6.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-18, -110);
    ctx.quadraticCurveTo(-48, -114 + ribWave, -76, -100 - ribWave * 0.6); ctx.stroke();

    // 腿部
    ctx.strokeStyle = theme.leg; ctx.lineWidth = 15; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-6, -42); ctx.lineTo(-10 - legSwing, -6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(8, -42);
    if (attacking && f.attackStep === 3) ctx.lineTo(62, -56);
    else if (attacking && f.attackStep === 2) ctx.lineTo(54, -34);
    else ctx.lineTo(12 + legSwing, -6);
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    if (!(attacking && (f.attackStep === 2 || f.attackStep === 3))) {
      ctx.fillRect(-19 - legSwing, -10, 18, 9); ctx.fillRect(5 + legSwing, -10, 18, 9);
    }

    // 后臂
    ctx.strokeStyle = theme.top; ctx.lineWidth = 13;
    ctx.beginPath(); ctx.moveTo(-12, -80); ctx.lineTo(-26 - armSwing * 0.6, -54); ctx.stroke();

    // 躯干
    const torsoGrad = ctx.createLinearGradient(-22, -92, 22, -38);
    torsoGrad.addColorStop(0, theme.top); torsoGrad.addColorStop(1, theme.bot);
    ctx.fillStyle = tintOnly ? (f.data ? f.data.color : theme.top) : torsoGrad;
    ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect(-22, -92, 44, 56, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e2e8f0'; ctx.fillRect(-21, -50, 42, 9);
    ctx.fillStyle = theme.belt; ctx.fillRect(-21, -46, 42, 3);

    // 头部头像
    if (theme.head && theme.head.complete && theme.head.naturalWidth > 0) {
      ctx.drawImage(theme.head, -28, -142, 56, 56);
    }

    // 专属头饰（忍徒蓝色护额 / 须佐红眼写轮眼闪光）
    if (!tintOnly && f.charId === 'ninja') {
      ctx.fillStyle = '#1e3a8a'; ctx.fillRect(-23, -135, 46, 8);
      ctx.fillStyle = '#cbd5e1'; ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.5;
      ctx.fillRect(0, -134, 17, 6); ctx.strokeRect(0, -134, 17, 6);
    } else if (!tintOnly && f.charId === 'sasuke') {
      ctx.fillStyle = '#ef4444'; ctx.shadowColor = '#ef4444'; ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.arc(8, -116, 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
    }

    // 前臂与专属武器
    ctx.strokeStyle = theme.top; ctx.lineWidth = 13;
    ctx.beginPath(); ctx.moveTo(12, -80);
    if (attacking && f.attackStep === 1) ctx.lineTo(66, -78);
    else if (attacking && f.attackStep === 4) ctx.lineTo(48, -116);
    else if (f.state === 'sk2') ctx.lineTo(56, -72);
    else ctx.lineTo(34 + armSwing * 0.6, -66);
    ctx.stroke();

    let fx = 34 + armSwing * 0.6, fy = -66;
    if (attacking && f.attackStep === 1) { fx = 66; fy = -78; }
    else if (attacking && f.attackStep === 4) { fx = 48; fy = -116; }
    else if (f.state === 'sk2') { fx = 56; fy = -72; }
    ctx.fillStyle = '#eab897'; ctx.beginPath(); ctx.arc(fx, fy, 8, 0, Math.PI * 2); ctx.fill();

    // 武大雷枪：手持冷晖雷电长枪！（马超×司空震）
    if (!tintOnly && f.charId === 'whu') {
      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate(attacking || f.state === 'sk2' ? -0.05 : -0.45);
      ctx.strokeStyle = '#e9d5ff'; ctx.lineWidth = 5; ctx.shadowColor = '#facc15'; ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.moveTo(-48, 0); ctx.lineTo(68, 0); ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.beginPath(); ctx.moveTo(64, -7); ctx.lineTo(88, 0); ctx.lineTo(64, 7); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    // 须佐止影：释放骨架臂时显示紫色巨手！
    if (!tintOnly && f.charId === 'sasuke' && f.state === 'sk1' && f.stateTime >= 0.06 && f.stateTime <= 0.30) {
      ctx.save();
      ctx.fillStyle = 'rgba(168, 85, 247, 0.78)'; ctx.strokeStyle = '#f3e8ff'; ctx.lineWidth = 3;
      ctx.shadowColor = '#a855f7'; ctx.shadowBlur = 20;
      ctx.beginPath(); ctx.roundRect(24, -104, 152, 46, 18); ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    if (!tintOnly && attacking && f.stateTime >= 0.04 && f.stateTime <= 0.19) {
      ctx.strokeStyle = f.attackStep === 4 ? '#fef08a' : theme.slash;
      ctx.lineWidth = f.attackStep === 4 ? 12 : 8; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(40, -68, f.attackStep === 4 ? 66 : 52, -0.9, 0.85); ctx.stroke();
    }
    ctx.restore();
  }

  function drawFighter(f) {
    if ((f.invuln > 0 && f.state !== 'ult' && Math.floor(f.animTime * 18) % 2 === 0) ||
        (f.protectFlash > 0 && Math.floor(f.animTime * 16) % 2 === 0)) {
      ctx.save(); ctx.globalAlpha = 0.52;
      if (f.charId === 'squash') drawSquashBody(f); else drawHumanoidBody(f);
      ctx.restore(); return;
    }
    if (f.charId === 'squash') drawSquashBody(f); else drawHumanoidBody(f);
  }

  function drawProjectiles() {
    for (const p of projectiles) {
      if (p.type === 'orb') {
        const py = p.z - p.h;
        ctx.save();
        ctx.fillStyle = 'rgba(56,189,248,0.28)'; ctx.beginPath(); ctx.ellipse(p.x, p.z, p.r * 0.9, 9, 0, 0, Math.PI * 2); ctx.fill();
        ctx.translate(p.x, py);
        const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, p.r * 1.5);
        grad.addColorStop(0, '#fff'); grad.addColorStop(0.35, '#7dd3fc');
        grad.addColorStop(0.75, 'rgba(37,99,235,0.78)'); grad.addColorStop(1, 'rgba(37,99,235,0)');
        ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(0, 0, p.r * 1.5, 0, Math.PI * 2); ctx.fill();
        ctx.rotate(bgTime * 18); ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(0, 0, p.r, p.r * 0.45, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      } else if (p.type === 'spear') {
        ctx.save(); ctx.translate(p.x, p.z - p.h); ctx.scale(p.facing, 1);
        ctx.shadowColor = '#facc15'; ctx.shadowBlur = 18;
        ctx.strokeStyle = '#e9d5ff'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-48, 0); ctx.lineTo(36, 0); ctx.stroke();
        ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.moveTo(30, -10); ctx.lineTo(60, 0); ctx.lineTo(30, 10); ctx.closePath(); ctx.fill();
        ctx.restore();
      } else if (p.type === 'clockring') {
        ctx.save(); ctx.translate(p.x, p.z - p.h); ctx.rotate(bgTime * 14);
        ctx.strokeStyle = '#fbbf24'; ctx.shadowColor = '#10b981'; ctx.shadowBlur = 14; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(0, 0); ctx.lineTo(14, 6); ctx.stroke();
        ctx.restore();
      } else if (p.type === 'shockwave') {
        const prog = 1 - p.life / p.maxLife;
        ctx.save(); ctx.globalAlpha = Math.max(0, 1 - prog);
        ctx.strokeStyle = '#fbbf24'; ctx.shadowColor = '#10b981'; ctx.shadowBlur = 20; ctx.lineWidth = 10 * (1 - prog * 0.5);
        ctx.beginPath(); ctx.ellipse(p.x, p.z, 55 + prog * 155, 22 + prog * 68, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      } else if (p.type === 'kagutsuchi') {
        const prog = 1 - p.life / p.maxLife;
        ctx.save(); ctx.globalAlpha = Math.max(0, 1 - prog);
        ctx.strokeStyle = '#a855f7'; ctx.fillStyle = 'rgba(24,24,27,0.45)'; ctx.lineWidth = 8;
        ctx.beginPath(); ctx.ellipse(p.x, p.z, 50 + prog * 105, 26 + prog * 54, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();
      } else if (p.type === 'amaterasu') {
        // 漆黑天照业火阵！
        const fade = Math.min(1, p.life / 0.45);
        ctx.save(); ctx.globalAlpha = fade;
        const gr = ctx.createRadialGradient(p.x, p.z, 12, p.x, p.z, p.r * 1.15);
        gr.addColorStop(0, 'rgba(9, 9, 11, 0.95)');
        gr.addColorStop(0.65, 'rgba(88, 28, 135, 0.72)');
        gr.addColorStop(1, 'rgba(220, 38, 38, 0)');
        ctx.fillStyle = gr;
        ctx.beginPath(); ctx.ellipse(p.x, p.z, p.r * 1.15, p.r * 0.48, 0, 0, Math.PI * 2); ctx.fill();
        // 跳动黑炎舌
        for (let k = -2; k <= 2; k++) {
          const fx = p.x + k * 24;
          const fh = 34 + Math.sin(bgTime * 16 + k * 2) * 14;
          ctx.fillStyle = k % 2 === 0 ? '#09090b' : '#581c87';
          ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(fx - 12, p.z);
          ctx.quadraticCurveTo(fx - 6, p.z - fh * 0.7, fx, p.z - fh);
          ctx.quadraticCurveTo(fx + 6, p.z - fh * 0.7, fx + 12, p.z); ctx.closePath(); ctx.fill(); ctx.stroke();
        }
        ctx.restore();
      } else if (p.type === 'thunder') {
        const a = Math.min(1, p.life / 0.25);
        ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = '#fff';
        ctx.shadowColor = p.owner.charId === 'whu' ? '#facc15' : '#38bdf8'; ctx.shadowBlur = 24; ctx.lineWidth = 14 * a;
        ctx.beginPath(); ctx.moveTo(p.x, 0);
        for (let y = 80; y <= p.z; y += 75) ctx.lineTo(p.x + (Math.random() - 0.5) * 44, y);
        ctx.stroke();
        ctx.fillStyle = p.owner.charId === 'whu' ? 'rgba(250,204,21,0.32)' : 'rgba(125,211,252,0.34)';
        ctx.fillRect(p.x - 36, 0, 72, p.z);
        ctx.beginPath(); ctx.ellipse(p.x, p.z, 52, 16, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }
  }

  function render() {
    ctx.save();
    if (shakeTime > 0) ctx.translate((Math.random() - 0.5) * shakePower * 2, (Math.random() - 0.5) * shakePower * 2);
    drawBackground();
    if (ultDarkAlpha > 0) { ctx.fillStyle = `rgba(6,10,22,${ultDarkAlpha})`; ctx.fillRect(0, 0, W, H); }

    // 地面类技能（天照黑炎）画在角色脚下
    drawProjectiles();

    if (p1 && p2) {
      drawLogs(); drawShadow(p1); drawShadow(p2);
      for (const ai of afterimages) {
        ctx.save(); ctx.globalAlpha = (ai.life / ai.maxLife) * 0.48;
        if (ai.charId === 'squash') drawSquashBody(ai, true); else drawHumanoidBody(ai, true);
        ctx.restore();
      }
      if (p1.state === 'ult') { drawFighter(p2); drawFighter(p1); }
      else if (p2.state === 'ult') { drawFighter(p1); drawFighter(p2); }
      else if (p1.z <= p2.z) { drawFighter(p1); drawFighter(p2); }
      else { drawFighter(p2); drawFighter(p1); }
    }

    for (const pt of particles) {
      ctx.save(); ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color; ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    for (const ft of floatTexts) {
      ctx.save(); ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.font = `900 ${ft.size}px "Microsoft YaHei", sans-serif`; ctx.textAlign = 'center';
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,0.85)';
      ctx.strokeText(ft.text, ft.x, ft.y); ctx.fillStyle = ft.color; ctx.fillText(ft.text, ft.x, ft.y); ctx.restore();
    }
    if (screenFlash > 0) { ctx.fillStyle = `rgba(255,250,230,${screenFlash})`; ctx.fillRect(0, 0, W, H); }
    ctx.restore();
  }

  let lastTs = 0;
  function loop(ts) {
    const rawDt = Math.min(0.05, (ts - lastTs) / 1000 || 0.016);
    lastTs = ts; bgTime += rawDt;
    if (shakeTime > 0) shakeTime = Math.max(0, shakeTime - rawDt);
    if (screenFlash > 0) screenFlash = Math.max(0, screenFlash - rawDt * 2.4);

    if (hitstop > 0) hitstop = Math.max(0, hitstop - rawDt);
    else {
      if (phase === 'intro') {
        phaseTimer -= rawDt;
        if (phaseTimer <= 0.65 && announceText.textContent !== 'FIGHT!') showAnnounce('FIGHT!');
        if (phaseTimer <= 0) { hideAnnounce(); phase = 'fight'; }
      } else if (phase === 'fight') {
        if (virtualHeld.attack && p1) {
          holdAttackTimer -= rawDt;
          if (holdAttackTimer <= 0) { p1.clickQueue.attack = true; holdAttackTimer = 0.14; }
        }
        roundTime -= rawDt;
        if (roundTime <= 0) { roundTime = 0; triggerKO(p1.hp >= p2.hp ? p1 : p2); }
        updateFighter(p1, p2, rawDt); updateFighter(p2, p1, rawDt); updateProjectiles(rawDt);
      } else if (phase === 'ko') {
        phaseTimer -= rawDt;
        updateFighter(p1, p2, rawDt * 0.45); updateFighter(p2, p1, rawDt * 0.45);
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

  // 菜单背景展示两位新秀对峙
  p1 = createFighter('whu', 1, 300, Z_MID, 1, false);
  p2 = createFighter('sasuke', 2, W - 300, Z_MID, -1, true);
  requestAnimationFrame(loop);
})();
