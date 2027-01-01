// ============================================================
// 决斗场：暴躁窝瓜 VS 蓝衣忍徒 （火影忍者手游风横版格斗）
// ============================================================
(() => {
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');

  const W = 1280;
  const H = 720;
  const GROUND_Y = 582;
  const LEFT_WALL = 72;
  const RIGHT_WALL = W - 72;
  const GRAVITY = 2150;
  const MAX_HP = 1000;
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

  // 角色设定数据
  const CHAR_DATA = {
    squash: {
      id: 'squash',
      name: '暴躁窝瓜',
      avatar: 'assets/squash_avatar.png',
      color: '#84cc16',
      accent: '#facc15',
      speed: 355,
      jumpVel: -760,
      width: 96,
      height: 112,
      sk1: { name: '泰山压顶', icon: '压', cd: 6.5 },
      sk2: { name: '重瓜连滚', icon: '滚', cd: 7.5 },
      scroll: { name: '霸体', icon: '盾', cd: 16 },
      ult: { name: '巨瓜灭世陨落', short: '巨瓜陨落', icon: '奥', sub: '奥 义 · 怒 瓜 降 临' }
    },
    ninja: {
      id: 'ninja',
      name: '蓝衣忍徒',
      avatar: 'assets/ninja_avatar.png',
      color: '#38bdf8',
      accent: '#60a5fa',
      speed: 410,
      jumpVel: -820,
      width: 78,
      height: 132,
      sk1: { name: '蓝影瞬步', icon: '瞬', cd: 5.5 },
      sk2: { name: '螺旋气弹', icon: '弹', cd: 6.5 },
      scroll: { name: '雷电击', icon: '雷', cd: 15 },
      ult: { name: '苍蓝八门终结', short: '苍蓝终结', icon: '奥', sub: '奥 义 · 疾 风 爆 发' }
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
  let logs = []; // 替身木桩
  let afterimages = [];
  let floatTexts = [];
  let groundCracks = [];
  let petals = [];

  // 初始化飘落花瓣/叶片
  for (let i = 0; i < 22; i++) {
    petals.push({
      x: Math.random() * W,
      y: Math.random() * GROUND_Y,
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
    attack: 'KeyJ', sub: 'KeyK', scroll: 'KeyL',
    skill1: 'KeyU', skill2: 'KeyI', ult: 'KeyO'
  };
  const P2_MAP = {
    left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown',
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
    if (!keys[e.code]) {
      justPressed[e.code] = true;
    }
    keys[e.code] = true;
    if (e.code === 'Space') justPressed['KeyW'] = true;
  });
  window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
  });

  const virtualHeld = { left: false, right: false, up: false, down: false, attack: false };
  const virtualJust = { up: false, attack: false };

  function isHeld(player, action) {
    if (player.isAI) return !!player.aiInput[action];
    if (player.slot === 1 && virtualHeld[action]) return true;
    const map = player.slot === 1 ? P1_MAP : P2_MAP;
    if (keys[map[action]]) return true;
    if (player.slot === 1 && action === 'up' && keys['Space']) return true;
    if (player.slot === 2 && P2_ALT[action] && keys[P2_ALT[action]]) return true;
    return false;
  }

  function isJust(player, action) {
    if (player.isAI) return !!player.aiJust[action];
    if (player.slot === 1 && virtualJust[action]) return true;
    const map = player.slot === 1 ? P1_MAP : P2_MAP;
    if (justPressed[map[action]] || player.clickQueue[action]) return true;
    if (player.slot === 2 && P2_ALT[action] && justPressed[P2_ALT[action]]) return true;
    return false;
  }

  // 创建战士对象
  function createFighter(charId, slot, x, facing, isAI) {
    const d = CHAR_DATA[charId];
    return {
      slot,
      charId,
      data: d,
      isAI,
      x,
      y: GROUND_Y,
      vx: 0,
      vy: 0,
      facing,
      hp: MAX_HP,
      maxHp: MAX_HP,
      beans: 1, // 开局自带 1 颗豆（更快进入节奏）
      state: 'idle', // idle | walk | jump | guard | attack | sk1 | sk2 | ult | hurt | knockdown | dead
      stateTime: 0,
      attackStep: 0,
      comboWindow: 0,
      attackDidHit: false,
      attackBuffer: 0,
      hitstun: 0,
      invuln: 0,
      armorTime: 0, // 霸体时间
      protectDmg: 0, // 连击保护累计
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
      sk2Hits: 0,
      clickQueue: {},
      aiInput: {},
      aiJust: {},
      aiDecisionTimer: 0
    };
  }

  // UI DOM 引用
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
  $('btn-back-menu').addEventListener('click', () => {
    phase = 'menu';
    resultOverlay.classList.add('hidden');
    hud.classList.add('hidden');
    $('btn-menu-mini').classList.add('hidden');
    startOverlay.classList.remove('hidden');
  });
  $('btn-menu-mini').addEventListener('click', () => {
    phase = 'menu';
    resultOverlay.classList.add('hidden');
    hud.classList.add('hidden');
    $('btn-menu-mini').classList.add('hidden');
    startOverlay.classList.remove('hidden');
  });
  $('btn-mute').addEventListener('click', () => {
    const m = window.sound.toggleMute();
    $('btn-mute').textContent = m ? '🔇' : '🔊';
  });

  // 全屏切换（手机横屏更沉浸）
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

  // 首次触摸自动解锁音频 + 阻止手机端长按菜单
  window.addEventListener('pointerdown', () => window.sound.ensure(), { once: true });
  $('game-shell').addEventListener('contextmenu', (e) => e.preventDefault());

  // 手机竖屏检测 & 一键强制横屏（无视系统竖屏锁定 / 微信内置浏览器限制）
  let rotateDismissed = false;
  let forceLandscape = false;
  const gameShell = $('game-shell');

  function setForceLandscape(on) {
    forceLandscape = on;
    gameShell.classList.toggle('force-landscape', on);
    $('btn-rotate-toggle').textContent = on ? '↺' : '↻';
    if (on) {
      $('rotate-overlay').classList.add('hidden');
      // 顺带尝试原生方向锁定（支持的安卓浏览器会直接系统横屏）
      if (screen.orientation && screen.orientation.lock) {
        screen.orientation.lock('landscape').then(() => {
          // 如果真横过来了就关闭 CSS 模拟旋转，避免转两次
          if (window.innerWidth > window.innerHeight) {
            forceLandscape = false;
            gameShell.classList.remove('force-landscape');
          }
        }).catch(() => {});
      }
    }
    resetJoy();
  }

  function checkOrientation() {
    const isPortrait = window.innerHeight > window.innerWidth;
    if (!isPortrait && forceLandscape) {
      // 用户真的把手机横过来了，自动取消 CSS 模拟旋转防止画面歪掉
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
  $('btn-rotate-toggle').addEventListener('click', () => {
    setForceLandscape(!forceLandscape);
  });
  $('btn-dismiss-rotate').addEventListener('click', () => {
    rotateDismissed = true;
    $('rotate-overlay').classList.add('hidden');
  });
  window.addEventListener('resize', checkOrientation);
  window.addEventListener('orientationchange', checkOrientation);
  checkOrientation();

  // 底部技能按钮鼠标/触屏施法（P1，支持多指同时操作 + 按住普攻连打！）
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

  // 左下角虚拟摇杆（鼠标拖拽 + 触屏，支持左/右/上跳/下防）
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
    // 若开启 CSS 90° 强制横屏，将屏幕触摸偏移逆变换回游戏内部坐标系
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
    const prevUp = virtualHeld.up;
    virtualHeld.left = nx < -0.26;
    virtualHeld.right = nx > 0.26;
    virtualHeld.up = ny < -0.45;
    virtualHeld.down = ny > 0.45;
    if (virtualHeld.up && !prevUp) virtualJust.up = true;

    joyArrows.left.classList.toggle('active', virtualHeld.left);
    joyArrows.right.classList.toggle('active', virtualHeld.right);
    joyArrows.up.classList.toggle('active', virtualHeld.up);
    joyArrows.down.classList.toggle('active', virtualHeld.down);
  }

  function resetJoy() {
    joyPointerId = null;
    joyKnob.style.transform = 'translate(0px, 0px)';
    virtualHeld.left = virtualHeld.right = virtualHeld.up = virtualHeld.down = false;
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

    p1 = createFighter(selectedP1, 1, 290, 1, false);
    p2 = createFighter(p2Char, 2, W - 290, -1, gameMode === 'ai');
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
    phaseTimer = 1.65;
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

    $('p1-sk1-icon').textContent = p1.data.sk1.icon;
    $('p1-sk1-name').textContent = p1.data.sk1.name;
    $('p1-sk2-icon').textContent = p1.data.sk2.icon;
    $('p1-sk2-name').textContent = p1.data.sk2.name;
    $('p1-scroll-icon').textContent = p1.data.scroll.icon;
    $('p1-scroll-name').textContent = p1.data.scroll.name;
    $('p1-ult-icon').textContent = p1.data.ult.icon;
    $('p1-ult-name').textContent = p1.data.ult.short;

    // 刷新回合灯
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
    // 防止同位置多条飘字重叠，自动向上错层
    let adjY = y;
    for (const ft of floatTexts) {
      if (Math.abs(ft.x - x) < 110 && Math.abs(ft.y - adjY) < 28) {
        adjY = Math.min(adjY, ft.y - 28);
      }
    }
    floatTexts.push({ x, y: adjY, text, color, size, vy: -92, life: 0.72, maxLife: 0.72 });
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
      x: f.x, y: f.y, facing: f.facing,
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
      addFloatText(f.x, f.y - f.data.height - 22, '+1 奥义点', '#fbbf24', 18);
    }
  }

  // 伤害与受击结算（含火影核心：连击浮空保护、防御、霸体、奥义豆）
  function applyHit(attacker, defender, opts) {
    if (defender.state === 'dead' || phase !== 'fight') return false;
    if (defender.invuln > 0) return false;
    if (defender.protectFlash > 0 && !opts.ignoreProtect) return false;

    const {
      dmg = 40,
      kbX = 180,
      kbY = -120,
      hitstun = 0.36,
      hitstopDur = 0.045,
      heavy = false,
      grantBean = false,
      unblockable = false,
      color = attacker.data.color,
      knockdown = false
    } = opts;

    const hitX = (attacker.x + defender.x) / 2;
    const hitY = defender.y - defender.data.height * 0.55;

    // 判定防御
    const guarding = defender.state === 'guard' && !unblockable && !defender.vy;
    if (guarding) {
      const chip = Math.round(dmg * 0.2);
      defender.hp = Math.max(1, defender.hp - chip);
      defender.vx = Math.sign(defender.x - attacker.x || attacker.facing) * (kbX * 0.45);
      hitstop = Math.max(hitstop, 0.03);
      spawnBurst(hitX, hitY, '#e2e8f0', 8, 180, 4);
      addFloatText(defender.x, defender.y - defender.data.height - 10, `防御 -${chip}`, '#93c5fd', 18);
      window.sound.guard();
      return true;
    }

    // 计算霸体减伤
    const hasArmor = defender.armorTime > 0;
    const finalDmg = Math.round(hasArmor ? dmg * 0.55 : dmg);
    defender.hp = Math.max(0, defender.hp - finalDmg);
    attacker.totalDealt += finalDmg;

    // 连击统计
    attacker.comboCount += 1;
    attacker.comboDmg += finalDmg;
    attacker.comboTimer = 1.65;
    attacker.maxCombo = Math.max(attacker.maxCombo, attacker.comboCount);

    if (grantBean && !attacker.attackDidHit) {
      gainBean(attacker, 1);
    }

    // 打击特效
    hitstop = Math.max(hitstop, hitstopDur);
    addShake(heavy ? 12 : 5, heavy ? 0.22 : 0.09);
    spawnBurst(hitX, hitY, heavy ? '#fef08a' : color, heavy ? 20 : 11, heavy ? 390 : 250, heavy ? 7 : 5);
    addFloatText(
      defender.x + (Math.random() - 0.5) * 28,
      defender.y - defender.data.height - 8,
      `-${finalDmg}`,
      heavy ? '#fbbf24' : '#ffffff',
      heavy ? 30 : 22
    );
    window.sound.hit(heavy);

    // 死亡判定
    if (defender.hp <= 0) {
      defender.state = 'dead';
      defender.vx = Math.sign(defender.x - attacker.x || attacker.facing) * 380;
      defender.vy = -520;
      triggerKO(attacker);
      return true;
    }

    // 霸体不产生硬直与击飞
    if (hasArmor) {
      return true;
    }

    // 连击保护机制（单套超过 440 伤害进入保护倒地闪烁）
    defender.protectDmg += finalDmg;
    if (defender.protectDmg >= 440 && !opts.ignoreProtect) {
      defender.protectDmg = 0;
      defender.protectFlash = 1.05;
      defender.invuln = 0.75;
      defender.state = 'knockdown';
      defender.stateTime = 0;
      defender.vx = Math.sign(defender.x - attacker.x || attacker.facing) * 360;
      defender.vy = -480;
      addFloatText(defender.x, defender.y - defender.data.height - 34, '保护!', '#fde047', 22);
      return true;
    }

    defender.state = knockdown ? 'knockdown' : 'hurt';
    defender.stateTime = 0;
    defender.hitstun = Math.max(defender.hitstun, hitstun);
    const dir = Math.sign(defender.x - attacker.x || attacker.facing);
    defender.vx = dir * kbX;
    if (kbY < 0 || defender.y < GROUND_Y) {
      defender.vy = Math.min(defender.vy, kbY);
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

  // 技能释放逻辑
  function tryUseSubstitution(f, opp) {
    if (f.cds.sub > 0 || f.state === 'dead' || f.state === 'ult') return false;
    // 在受击硬直、倒地或常态下皆可发动（火影灵魂机制！）
    f.cds.sub = 15;
    logs.push({ x: f.x, y: Math.min(f.y, GROUND_Y) - 24, life: 1.4, maxLife: 1.4 });
    spawnSmoke(f.x, f.y, 16);
    window.sound.sub();

    // 瞬移到对手身后
    const behindX = opp.x - opp.facing * 125;
    f.x = Math.max(LEFT_WALL + 20, Math.min(RIGHT_WALL - 20, behindX));
    f.y = GROUND_Y;
    f.vx = 0; f.vy = 0;
    f.facing = opp.x >= f.x ? 1 : -1;
    f.state = 'idle';
    f.hitstun = 0;
    f.invuln = 0.75;
    f.protectDmg = 0;
    spawnSmoke(f.x, f.y, 10);
    addFloatText(f.x, f.y - f.data.height - 22, '替身术!', '#f8fafc', 22);
    return true;
  }

  function tryUseScroll(f, opp) {
    if (f.cds.scroll > 0) return false;
    if (!['idle', 'walk', 'jump', 'guard', 'attack'].includes(f.state)) return false;
    f.cds.scroll = f.data.scroll.cd;

    if (f.charId === 'squash') {
      // 霸体·不动如山
      f.armorTime = 5.0;
      spawnBurst(f.x, f.y - 50, '#fbbf24', 20, 240, 6);
      addFloatText(f.x, f.y - f.data.height - 24, '霸体·不动如山!', '#fbbf24', 22);
      window.sound.armor();
    } else {
      // 秘卷·雷电击
      const tx = opp.x;
      projectiles.push({
        type: 'thunder',
        owner: f,
        x: tx,
        y: 0,
        vx: 0, vy: 0,
        w: 84, h: GROUND_Y,
        life: 0.42,
        maxLife: 0.42,
        didHit: false
      });
      addFloatText(tx, 160, '秘卷·雷电击!', '#7dd3fc', 22);
      window.sound.thunder();
      addShake(9, 0.25);
    }
    return true;
  }

  function startAttack(f) {
    if (f.state === 'attack') {
      f.attackBuffer = 0.22;
      return;
    }
    if (!['idle', 'walk', 'jump'].includes(f.state)) return;
    f.state = 'attack';
    f.stateTime = 0;
    f.attackDidHit = false;
    f.attackStep = f.comboWindow > 0 ? (f.attackStep % 4) + 1 : 1;
    f.comboWindow = 0.52;
    f.vx = f.facing * (f.attackStep === 4 ? 320 : 185);
    if (f.attackStep === 3 && f.charId === 'squash' && f.y >= GROUND_Y - 2) {
      f.vy = -340;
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
    f.invuln = 0.3;
    window.sound.whoosh();
    if (f.charId === 'squash') {
      addFloatText(f.x, f.y - f.data.height - 20, '嗯?!', '#bef264', 28);
    } else {
      addFloatText(f.x, f.y - f.data.height - 18, '蓝影瞬步!', '#7dd3fc', 20);
      f.vx = f.facing * 920;
    }
    return true;
  }

  function startSkill2(f) {
    if (f.cds.sk2 > 0) return false;
    if (!['idle', 'walk', 'jump', 'attack'].includes(f.state)) return false;
    f.cds.sk2 = f.data.sk2.cd;
    f.state = 'sk2';
    f.stateTime = 0;
    f.attackDidHit = false;
    f.sk2Hits = 0;
    if (f.charId === 'squash') {
      f.armorTime = Math.max(f.armorTime, 0.72);
      f.vx = f.facing * 690;
      addFloatText(f.x, f.y - f.data.height - 18, '重瓜连滚!', '#bef264', 20);
      window.sound.whoosh();
    } else {
      f.vx = -f.facing * 120;
      addFloatText(f.x, f.y - f.data.height - 18, '苍蓝螺旋气弹!', '#7dd3fc', 20);
      projectiles.push({
        type: 'orb',
        owner: f,
        x: f.x + f.facing * 54,
        y: f.y - 72,
        vx: f.facing * 640,
        vy: 0,
        r: 28,
        life: 1.5,
        maxLife: 1.5,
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
    f.vx = 0;
    f.vy = 0;
    f.facing = opp.x >= f.x ? 1 : -1;
    ultDarkAlpha = 0.78;
    hitstop = 0.25;
    triggerUltCutin(f);
    return true;
  }

  // AI 决策（下忍 / 上忍 / 影级）
  function updateAI(ai, opp, dt) {
    ai.aiJust = {};
    ai.aiDecisionTimer -= dt;
    const dist = Math.abs(opp.x - ai.x);
    const dirToOpp = opp.x >= ai.x ? 1 : -1;

    const rate = aiDiff === 'easy' ? 0.34 : aiDiff === 'normal' ? 0.16 : 0.08;
    const aggro = aiDiff === 'easy' ? 0.42 : aiDiff === 'normal' ? 0.72 : 0.92;
    const subChance = aiDiff === 'easy' ? 0.08 : aiDiff === 'normal' ? 0.26 : 0.48;

    // 替身术：被连击时尝试脱身
    if ((ai.state === 'hurt' || ai.state === 'knockdown') && ai.cds.sub <= 0) {
      if (ai.aiDecisionTimer <= 0 && Math.random() < subChance) {
        ai.aiJust.sub = true;
        ai.aiDecisionTimer = 0.5;
      }
      return;
    }

    if (ai.aiDecisionTimer > 0) return;
    ai.aiDecisionTimer = rate + Math.random() * 0.14;

    ai.aiInput = {};
    // 满4豆且距离合适直接开奥义
    if (ai.beans >= 4 && dist < 440 && Math.random() < aggro * 0.85) {
      ai.aiJust.ult = true;
      return;
    }
    // 秘卷
    if (ai.cds.scroll <= 0 && dist < 380 && Math.random() < 0.22 * aggro) {
      ai.aiJust.scroll = true;
      return;
    }
    // 远程或中距离起手技能
    if (dist > 140 && dist < 460 && Math.random() < 0.45 * aggro) {
      if (ai.cds.sk1 <= 0 && Math.random() < 0.55) {
        ai.aiJust.skill1 = true;
        return;
      }
      if (ai.cds.sk2 <= 0) {
        ai.aiJust.skill2 = true;
        return;
      }
    }
    // 防御
    if ((opp.state === 'attack' || opp.state === 'sk1' || opp.state === 'sk2') && dist < 175 && Math.random() < 0.35 * aggro) {
      ai.aiInput.down = true;
      return;
    }
    // 近身连段
    if (dist < 118) {
      if (Math.random() < aggro) {
        ai.aiJust.attack = true;
      } else {
        ai.aiInput[dirToOpp > 0 ? 'left' : 'right'] = true;
      }
      if (ai.comboCount >= 2 && ai.cds.sk1 <= 0 && Math.random() < 0.5) {
        ai.aiJust.skill1 = true;
      }
    } else {
      ai.aiInput[dirToOpp > 0 ? 'right' : 'left'] = true;
      if (dist > 260 && Math.random() < 0.14) ai.aiInput.up = true;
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
    if (f.protectFlash > 0) f.protectFlash = Math.max(0, f.protectFlash - dt);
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

    // 替身术可随时打断硬直
    if (phase === 'fight' && isJust(f, 'sub')) {
      tryUseSubstitution(f, opp);
    }

    // 状态机更新
    if (f.state === 'dead') {
      f.vx *= Math.pow(0.25, dt);
    } else if (f.state === 'hurt' || f.state === 'knockdown') {
      f.hitstun -= dt;
      f.vx *= Math.pow(0.08, dt);
      if (f.y >= GROUND_Y - 1 && f.hitstun <= 0) {
        f.state = 'idle';
        f.protectDmg = 0;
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
      // 常规移动/跳跃/防御
      f.facing = opp.x >= f.x ? 1 : -1;
      const moveL = isHeld(f, 'left');
      const moveR = isHeld(f, 'right');
      const guarding = isHeld(f, 'down') && f.y >= GROUND_Y - 2;

      if (guarding) {
        f.state = 'guard';
        f.vx *= Math.pow(0.02, dt);
      } else {
        if (moveL && !moveR) {
          f.vx = -f.data.speed;
          if (f.y >= GROUND_Y - 2) f.state = 'walk';
        } else if (moveR && !moveL) {
          f.vx = f.data.speed;
          if (f.y >= GROUND_Y - 2) f.state = 'walk';
        } else {
          f.vx *= Math.pow(0.005, dt);
          if (f.y >= GROUND_Y - 2) f.state = 'idle';
        }
        if ((isJust(f, 'up') || isHeld(f, 'up')) && f.y >= GROUND_Y - 2) {
          f.vy = f.data.jumpVel;
          f.state = 'jump';
          f.squashX = 0.85;
          f.squashY = 1.18;
          window.sound.jump();
        }
      }

      if (isJust(f, 'ult')) startUlt(f, opp);
      else if (isJust(f, 'skill1')) startSkill1(f, opp);
      else if (isJust(f, 'skill2')) startSkill2(f);
      else if (isJust(f, 'scroll')) tryUseScroll(f, opp);
      else if (isJust(f, 'attack')) startAttack(f);
    } else {
      f.vx *= Math.pow(0.01, dt);
      f.state = f.state === 'dead' ? 'dead' : 'idle';
    }

    // 物理积分
    f.x += f.vx * dt;
    if (!(f.state === 'sk1' && f.charId === 'squash' && f.sk1Phase === 1) &&
        !(f.state === 'ult' && f.charId === 'squash' && f.ultPhase === 0)) {
      f.vy += GRAVITY * dt;
    }
    f.y += f.vy * dt;

    // 落地与弹地
    if (f.y > GROUND_Y) {
      const impact = f.vy;
      f.y = GROUND_Y;
      if (f.state === 'knockdown' && impact > 360) {
        f.vy = -impact * 0.36;
        addShake(5, 0.08);
        spawnSmoke(f.x, GROUND_Y, 4);
      } else {
        f.vy = 0;
        if (impact > 420) {
          f.squashX = 1.24;
          f.squashY = 0.78;
        }
        if (f.state === 'jump') f.state = 'idle';
      }
    }

    // 墙体边界 & 轻微弹墙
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

    // 角色间软碰撞防完全重叠
    if (f.state !== 'sk1' && f.state !== 'sk2' && f.state !== 'ult' && opp.state !== 'sk1' && opp.state !== 'sk2') {
      const minDist = 54;
      const dx = opp.x - f.x;
      if (Math.abs(dx) < minDist && Math.abs(opp.y - f.y) < 70) {
        const push = (minDist - Math.abs(dx)) * 0.5;
        const s = dx >= 0 ? 1 : -1;
        f.x -= s * push;
        opp.x += s * push;
      }
    }

    f.clickQueue = {};
  }

  function updateAttackState(f, opp, dt) {
    const dur = f.attackStep === 4 ? 0.34 : 0.24;
    f.vx *= Math.pow(0.08, dt);

    // 命中帧
    if (!f.attackDidHit && f.stateTime >= 0.06 && f.stateTime <= 0.19) {
      const reach = f.charId === 'squash' ? 112 : 118;
      if (Math.abs(opp.x - f.x) < reach && Math.sign(opp.x - f.x || f.facing) === f.facing && Math.abs(opp.y - f.y) < 120) {
        const isLast = f.attackStep === 4;
        f.attackDidHit = applyHit(f, opp, {
          dmg: isLast ? 58 : 34 + f.attackStep * 4,
          kbX: isLast ? 330 : 120,
          kbY: isLast ? -520 : (f.attackStep === 3 ? -310 : -110),
          hitstun: isLast ? 0.56 : 0.36,
          heavy: isLast,
          hitstopDur: isLast ? 0.08 : 0.038
        });
      }
    }

    // 技能取消普攻（火影经典丝滑手感！）
    if (f.stateTime >= 0.1 && phase === 'fight') {
      if (isJust(f, 'ult') && startUlt(f, opp)) return;
      if (isJust(f, 'skill1') && startSkill1(f, opp)) return;
      if (isJust(f, 'skill2') && startSkill2(f)) return;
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
      // 怒目锁定 · 泰山压顶
      if (f.sk1Phase === 0) {
        f.vx = 0;
        f.squashX = 1.18; f.squashY = 0.84;
        if (f.stateTime >= 0.16) {
          f.sk1Phase = 1;
          f.stateTime = 0;
          f.sk1TargetX = opp.x;
          f.invuln = 0.45;
          window.sound.jump();
        }
      } else if (f.sk1Phase === 1) {
        // 高空弧线锁定飞扑
        const t = Math.min(1, f.stateTime / 0.38);
        f.x += (f.sk1TargetX - f.x) * Math.min(1, dt * 10);
        f.y = GROUND_Y - Math.sin(t * Math.PI) * 320;
        f.vy = 0;
        if (t > 0.6) spawnAfterimage(f, 'rgba(163,230,53,0.45)');
        if (t >= 1) {
          f.y = GROUND_Y;
          f.sk1Phase = 2;
          f.stateTime = 0;
          f.squashX = 1.48; f.squashY = 0.56;
          window.sound.slam();
          addShake(15, 0.28);
          groundCracks.push({ x: f.x, w: 150, life: 4.5 });
          spawnBurst(f.x, GROUND_Y - 12, '#a3e635', 24, 380, 7);
          spawnSmoke(f.x, GROUND_Y, 10);
          if (Math.abs(opp.x - f.x) < 165 && Math.abs(opp.y - GROUND_Y) < 140) {
            applyHit(f, opp, {
              dmg: 118, kbX: 280, kbY: -620, hitstun: 0.7,
              heavy: true, unblockable: true, grantBean: true, hitstopDur: 0.09
            });
            f.attackDidHit = true;
          }
        }
      } else {
        if (f.stateTime >= 0.24) f.state = 'idle';
      }
    } else {
      // 蓝影瞬步斩（高速突进多段斩）
      f.vx = f.facing * 880;
      if (Math.random() < 0.7) spawnAfterimage(f, 'rgba(56,189,248,0.55)');
      if (f.stateTime >= 0.05 && f.stateTime <= 0.30) {
        if (Math.abs(opp.x - f.x) < 92 && Math.abs(opp.y - f.y) < 120 && Math.floor(f.stateTime / 0.09) > f.sk1Phase) {
          f.sk1Phase = Math.floor(f.stateTime / 0.09);
          applyHit(f, opp, {
            dmg: 46, kbX: 190, kbY: -360, hitstun: 0.52,
            heavy: f.sk1Phase >= 2, grantBean: !f.attackDidHit, hitstopDur: 0.045
          });
          f.attackDidHit = true;
        }
      }
      if (f.stateTime >= 0.34) {
        f.vx = 0;
        f.state = 'idle';
      }
    }
  }

  function updateSkill2State(f, opp, dt) {
    if (f.charId === 'squash') {
      // 重瓜连滚（霸体冲撞）
      f.vx = f.facing * 650;
      if (Math.random() < 0.5) spawnAfterimage(f, 'rgba(250,204,21,0.45)');
      if (Math.abs(opp.x - f.x) < 100 && Math.abs(opp.y - f.y) < 110 && f.sk2Hits < 2 && f.stateTime > f.sk2Hits * 0.2) {
        f.sk2Hits++;
        applyHit(f, opp, {
          dmg: 54, kbX: 340, kbY: -440, hitstun: 0.52,
          heavy: f.sk2Hits === 2, grantBean: !f.attackDidHit, hitstopDur: 0.055
        });
        f.attackDidHit = true;
      }
      if (f.stateTime >= 0.56) {
        f.vx *= 0.2;
        f.state = 'idle';
      }
    } else {
      // 发射苍蓝螺旋气弹后的硬直
      f.vx *= Math.pow(0.05, dt);
      if (f.stateTime >= 0.28) f.state = 'idle';
    }
  }

  function updateUltState(f, opp, dt) {
    ultDarkAlpha = Math.max(0.45, ultDarkAlpha - dt * 0.35);
    if (f.charId === 'squash') {
      // 终极·巨瓜灭世陨落
      if (f.ultPhase === 0) {
        f.y = Math.max(120, f.y - 720 * dt);
        f.squashX = 1.65; f.squashY = 1.65;
        if (f.stateTime >= 0.48) {
          f.ultPhase = 1;
          f.stateTime = 0;
          f.x = opp.x;
        }
      } else if (f.ultPhase === 1) {
        f.y += 1900 * dt;
        f.squashX = 1.85; f.squashY = 1.6;
        if (f.stateTime > 0.06 && f.ultHits < 2) {
          // 震落冲击波
          if (Math.floor(f.stateTime / 0.14) > f.ultHits) {
            f.ultHits++;
            addShake(10, 0.12);
            spawnBurst(opp.x, opp.y - 60, '#bef264', 18, 360, 7);
            applyHit(f, opp, { dmg: 65, kbX: 60, kbY: -420, hitstun: 0.7, heavy: true, unblockable: true, ignoreProtect: true });
          }
        }
        if (f.y >= GROUND_Y) {
          f.y = GROUND_Y;
          f.ultPhase = 2;
          f.stateTime = 0;
          f.squashX = 2.1; f.squashY = 0.7;
          window.sound.slam();
          addShake(24, 0.5);
          screenFlash = 0.65;
          groundCracks.push({ x: f.x, w: 290, life: 7 });
          spawnBurst(f.x, GROUND_Y - 20, '#fde047', 42, 540, 9);
          spawnSmoke(f.x, GROUND_Y, 16);
          if (Math.abs(opp.x - f.x) < 280) {
            applyHit(f, opp, {
              dmg: 220, kbX: 380, kbY: -760, hitstun: 0.9,
              heavy: true, unblockable: true, ignoreProtect: true, knockdown: true, hitstopDur: 0.14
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
      // 奥义·苍蓝八门终结
      if (f.ultPhase === 0) {
        if (f.stateTime >= 0.25) {
          f.ultPhase = 1;
          f.stateTime = 0;
          spawnBurst(f.x, f.y - 60, '#38bdf8', 32, 480, 7);
        }
      } else if (f.ultPhase === 1) {
        // 连续闪现打击
        if (f.stateTime >= f.ultHits * 0.13 && f.ultHits < 6) {
          f.ultHits++;
          f.x = opp.x + (f.ultHits % 2 === 0 ? -92 : 92);
          f.x = Math.max(LEFT_WALL, Math.min(RIGHT_WALL, f.x));
          f.facing = opp.x >= f.x ? 1 : -1;
          spawnAfterimage(f, 'rgba(56,189,248,0.85)');
          applyHit(f, opp, {
            dmg: 40, kbX: 40, kbY: -360, hitstun: 0.65,
            heavy: false, unblockable: true, ignoreProtect: true, hitstopDur: 0.03
          });
        }
        if (f.ultHits >= 6 && f.stateTime >= 0.92) {
          f.ultPhase = 2;
          f.stateTime = 0;
          window.sound.slam();
          addShake(22, 0.45);
          screenFlash = 0.7;
          spawnBurst(opp.x, opp.y - 70, '#7dd3fc', 48, 560, 9);
          applyHit(f, opp, {
            dmg: 145, kbX: 460, kbY: -720, hitstun: 0.9,
            heavy: true, unblockable: true, ignoreProtect: true, knockdown: true, hitstopDur: 0.13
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

  // 更新飞行道具与秘卷
  function updateProjectiles(dt) {
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const p = projectiles[i];
      p.life -= dt;
      const opp = p.owner.slot === 1 ? p2 : p1;

      if (p.type === 'orb') {
        p.x += p.vx * dt;
        p.hitTimer -= dt;
        if (Math.random() < 0.75) {
          particles.push({
            x: p.x + (Math.random() - 0.5) * 20,
            y: p.y + (Math.random() - 0.5) * 20,
            vx: -p.vx * 0.15, vy: (Math.random() - 0.5) * 80,
            size: 5 + Math.random() * 5,
            color: '#7dd3fc',
            life: 0.2, maxLife: 0.2, grav: 0
          });
        }
        if (p.hitTimer <= 0 && p.hits < 3 && Math.abs(opp.x - p.x) < p.r + 42 && Math.abs((opp.y - 60) - p.y) < 76) {
          p.hits++;
          p.hitTimer = 0.14;
          p.vx *= 0.55;
          if (p.hits === 1) gainBean(p.owner, 1);
          applyHit(p.owner, opp, {
            dmg: 38, kbX: 110, kbY: -340, hitstun: 0.48,
            heavy: p.hits === 3, grantBean: false, color: '#38bdf8'
          });
          if (p.hits >= 3) {
            spawnBurst(p.x, p.y, '#7dd3fc', 22, 320, 6);
            p.life = 0;
          }
        }
      } else if (p.type === 'thunder') {
        if (!p.didHit && p.maxLife - p.life >= 0.08) {
          p.didHit = true;
          spawnBurst(p.x, GROUND_Y - 40, '#bae6fd', 24, 340, 6);
          if (Math.abs(opp.x - p.x) < 76) {
            applyHit(p.owner, opp, {
              dmg: 85, kbX: 40, kbY: -500, hitstun: 0.65,
              heavy: true, unblockable: false, color: '#7dd3fc'
            });
          }
        }
      }

      if (p.life <= 0 || p.x < -80 || p.x > W + 80) {
        projectiles.splice(i, 1);
      }
    }
  }

  // 更新粒子、替身木桩、残影、飘字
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
      if (pl.x < -20 || pl.y > GROUND_Y + 30) {
        pl.x = W + 20 + Math.random() * 120;
        pl.y = Math.random() * 260;
      }
    }
  }

  // 更新 HUD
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

    document.querySelectorAll('#p1-beans .bean').forEach((b, i) => b.classList.toggle('lit', i < p1.beans));
    document.querySelectorAll('#p2-beans .bean').forEach((b, i) => b.classList.toggle('lit', i < p2.beans));

    $('p1-armor-badge').classList.toggle('hidden', p1.armorTime <= 0);
    $('p2-armor-badge').classList.toggle('hidden', p2.armorTime <= 0);

    const tEl = $('timer-val');
    tEl.textContent = String(Math.ceil(roundTime)).padStart(2, '0');
    tEl.classList.toggle('urgent', roundTime <= 15);

    updateComboBox('p1-combo', p1);
    updateComboBox('p2-combo', p2);

    // 更新底部技能冷却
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
    // 黄昏决斗场天空（火影风）
    const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    sky.addColorStop(0, '#1e2c4a');
    sky.addColorStop(0.45, '#59425a');
    sky.addColorStop(0.78, '#c96f4a');
    sky.addColorStop(1, '#f4b56a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, GROUND_Y);

    // 巨大落日
    const sunGrad = ctx.createRadialGradient(W * 0.5, 340, 20, W * 0.5, 340, 220);
    sunGrad.addColorStop(0, 'rgba(255, 244, 196, 0.96)');
    sunGrad.addColorStop(0.35, 'rgba(253, 186, 116, 0.65)');
    sunGrad.addColorStop(1, 'rgba(253, 186, 116, 0)');
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(W * 0.5, 340, 220, 0, Math.PI * 2);
    ctx.fill();

    // 漂浮云层
    ctx.fillStyle = 'rgba(255, 220, 180, 0.14)';
    for (let i = 0; i < 4; i++) {
      const cx = ((i * 360 + bgTime * (10 + i * 3)) % (W + 300)) - 150;
      const cy = 120 + (i % 2) * 58;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 130, 22, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 远山剪影
    ctx.fillStyle = '#2c2944';
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y);
    ctx.lineTo(0, 390);
    ctx.lineTo(180, 270);
    ctx.lineTo(360, 360);
    ctx.lineTo(540, 250);
    ctx.lineTo(740, 355);
    ctx.lineTo(940, 260);
    ctx.lineTo(1140, 345);
    ctx.lineTo(W, 290);
    ctx.lineTo(W, GROUND_Y);
    ctx.closePath();
    ctx.fill();

    // 近处木叶森林剪影
    ctx.fillStyle = '#1b2833';
    for (let x = -20; x < W + 40; x += 64) {
      const h = 95 + Math.sin(x * 0.08) * 24;
      ctx.beginPath();
      ctx.arc(x, GROUND_Y - h * 0.55, 48, 0, Math.PI * 2);
      ctx.fill();
    }

    // 鸟居剪影（中央背景地标）
    ctx.fillStyle = '#5c1f25';
    const tx = W * 0.5;
    ctx.fillRect(tx - 110, 340, 22, 195);
    ctx.fillRect(tx + 88, 340, 22, 195);
    ctx.fillRect(tx - 155, 336, 310, 18);
    ctx.fillRect(tx - 132, 378, 264, 13);
    ctx.fillStyle = '#8b2630';
    ctx.fillRect(tx - 165, 326, 330, 12);

    // 演习场木桩装饰
    drawStake(160, GROUND_Y - 12);
    drawStake(W - 160, GROUND_Y - 12);

    // 决斗场木地板/石板地面
    const gGrad = ctx.createLinearGradient(0, GROUND_Y - 12, 0, H);
    gGrad.addColorStop(0, '#6e523a');
    gGrad.addColorStop(0.18, '#533b28');
    gGrad.addColorStop(1, '#261a12');
    ctx.fillStyle = gGrad;
    ctx.fillRect(0, GROUND_Y - 12, W, H - GROUND_Y + 12);

    // 顶部亮边
    ctx.fillStyle = '#9c7853';
    ctx.fillRect(0, GROUND_Y - 12, W, 6);

    // 透视地砖线
    ctx.strokeStyle = 'rgba(30, 18, 10, 0.45)';
    ctx.lineWidth = 2;
    for (let x = 0; x <= W; x += 120) {
      ctx.beginPath();
      ctx.moveTo(x, GROUND_Y - 6);
      ctx.lineTo((x - W / 2) * 1.38 + W / 2, H);
      ctx.stroke();
    }

    // 地面裂纹（重砸后残留）
    for (const c of groundCracks) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, c.life / 2);
      ctx.strokeStyle = '#18100a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(c.x - c.w * 0.5, GROUND_Y);
      ctx.lineTo(c.x - c.w * 0.25, GROUND_Y + 10);
      ctx.lineTo(c.x - c.w * 0.05, GROUND_Y - 3);
      ctx.lineTo(c.x + c.w * 0.2, GROUND_Y + 14);
      ctx.lineTo(c.x + c.w * 0.5, GROUND_Y + 2);
      ctx.stroke();
      ctx.restore();
    }

    // 樱花花瓣/落叶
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
    ctx.fillRect(x - 14, y - 92, 28, 92);
    ctx.fillStyle = '#291c12';
    ctx.fillRect(x - 14, y - 92, 28, 12);
    ctx.fillStyle = '#d9b583';
    ctx.beginPath();
    ctx.arc(x, y - 55, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 绘制替身木桩
  function drawLogs() {
    for (const l of logs) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, l.life);
      ctx.translate(l.x, l.y);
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
      ctx.strokeStyle = '#5c3818';
      ctx.beginPath();
      ctx.moveTo(-6, -12); ctx.lineTo(-4, 20);
      ctx.moveTo(7, -8); ctx.lineTo(5, 18);
      ctx.stroke();
      ctx.restore();
    }
  }

  // 绘制角色阴影
  function drawShadow(f) {
    const alt = Math.max(0, GROUND_Y - f.y);
    const scale = Math.max(0.32, 1 - alt / 460);
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.ellipse(f.x, GROUND_Y + 4, 48 * scale, 12 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 绘制窝瓜
  function drawSquashBody(f, tintOnly = false) {
    const im = images.squash;
    const h = 114;
    const w = im.width ? (im.width / im.height) * h : 102;
    const bob = f.state === 'idle' ? Math.sin(f.animTime * 5) * 4 : 0;
    const roll = f.state === 'sk2' ? f.stateTime * 19 : 0;

    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.scale(f.facing * f.squashX, f.squashY);

    if (f.state === 'dead' || f.state === 'knockdown') {
      ctx.translate(0, -40);
      ctx.rotate(-1.35);
      ctx.translate(0, 40);
    } else if (f.state === 'sk2') {
      ctx.translate(0, -h * 0.45);
      ctx.rotate(roll);
      ctx.translate(0, h * 0.45);
    } else if (f.state === 'attack') {
      const lean = f.attackStep % 2 === 0 ? 0.25 : 0.16;
      ctx.rotate(lean);
      ctx.translate(10, 0);
    } else if (f.state === 'walk') {
      ctx.rotate(Math.sin(f.animTime * 14) * 0.08 + 0.06);
      ctx.translate(0, -Math.abs(Math.sin(f.animTime * 14)) * 12);
    } else if (f.state === 'hurt') {
      ctx.rotate(-0.22);
    }

    // 霸体金光圈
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

    // 飘动绿色忍者围巾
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
    } else {
      ctx.fillStyle = '#9db36b';
      ctx.beginPath();
      ctx.ellipse(0, -h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 防御护盾
    if (!tintOnly && f.state === 'guard') {
      ctx.strokeStyle = 'rgba(190, 242, 100, 0.9)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(36, -55, 48, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.stroke();
    }

    // 普攻挥击弧光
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

  // 绘制蓝衣忍徒（使用上传头像 + 关节动画火影风蓝衣忍者身体）
  function drawNinjaBody(f, tintOnly = false) {
    const im = images.ninjaHead;
    const t = f.animTime;
    const walking = f.state === 'walk';
    const attacking = f.state === 'attack';
    const legSwing = walking ? Math.sin(t * 16) * 20 : 0;
    const armSwing = walking ? Math.sin(t * 16) * 16 : 0;
    const bob = f.state === 'idle' ? Math.sin(t * 5) * 3 : (walking ? -Math.abs(Math.sin(t * 16)) * 6 : 0);

    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.scale(f.facing * f.squashX, f.squashY);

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

    // 霸体金光
    if (!tintOnly && f.armorTime > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.9)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(0, -68, 46, 72, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 飘动蓝色查克拉丝带（火影风护额尾带）
    const ribWave = Math.sin(t * 12) * 8;
    ctx.strokeStyle = tintOnly ? '#38bdf8' : '#1d4ed8';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-18, -110);
    ctx.quadraticCurveTo(-48, -112 + ribWave, -76, -100 - ribWave * 0.6);
    ctx.stroke();

    // 后腿
    ctx.strokeStyle = '#172554';
    ctx.lineWidth = 15;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, -42);
    ctx.lineTo(-10 - legSwing, -6);
    ctx.stroke();

    // 前腿（普攻第3段踢腿动作！）
    ctx.strokeStyle = '#1e3a8a';
    ctx.beginPath();
    ctx.moveTo(8, -42);
    if (attacking && f.attackStep === 3) {
      ctx.lineTo(58, -56);
    } else if (attacking && f.attackStep === 2) {
      ctx.lineTo(50, -34);
    } else {
      ctx.lineTo(12 + legSwing, -6);
    }
    ctx.stroke();

    // 忍者鞋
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

    // 蓝色上衣躯干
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

    // 白色护腰/绑带
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(-21, -50, 42, 9);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(-21, -46, 42, 3);

    // 上传的真实头像头部
    if (im.complete && im.naturalWidth > 0) {
      ctx.drawImage(im, -28, -142, 56, 56);
    } else {
      ctx.fillStyle = '#e5b899';
      ctx.beginPath();
      ctx.arc(0, -114, 24, 0, Math.PI * 2);
      ctx.fill();
    }

    // 忍者护额（额头蓝色布带 + 金属牌，略上移避免遮住眉毛）
    if (!tintOnly) {
      ctx.fillStyle = '#1e3a8a';
      ctx.fillRect(-23, -135, 46, 8);
      ctx.fillStyle = '#cbd5e1';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.5;
      ctx.fillRect(0, -134, 17, 6);
      ctx.strokeRect(0, -134, 17, 6);
    }

    // 前臂与拳套（普攻出拳/螺旋气弹姿势！）
    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(12, -80);
    if (attacking && f.attackStep === 1) {
      ctx.lineTo(62, -78);
    } else if (attacking && f.attackStep === 4) {
      ctx.lineTo(44, -114);
    } else if (f.state === 'sk2') {
      ctx.lineTo(54, -72);
    } else if (f.state === 'guard') {
      ctx.lineTo(26, -98);
    } else {
      ctx.lineTo(34 + armSwing * 0.6, -66);
    }
    ctx.stroke();

    // 拳头与查克拉光效
    let fx = 34 + armSwing * 0.6, fy = -66;
    if (attacking && f.attackStep === 1) { fx = 62; fy = -78; }
    else if (attacking && f.attackStep === 4) { fx = 44; fy = -114; }
    else if (f.state === 'sk2') { fx = 54; fy = -72; }
    else if (f.state === 'guard') { fx = 26; fy = -98; }
    ctx.fillStyle = '#eab897';
    ctx.beginPath();
    ctx.arc(fx, fy, 8, 0, Math.PI * 2);
    ctx.fill();

    // 普攻蓝光拳风
    if (!tintOnly && attacking && f.stateTime >= 0.04 && f.stateTime <= 0.19) {
      ctx.strokeStyle = f.attackStep === 4 ? '#fef08a' : '#38bdf8';
      ctx.lineWidth = f.attackStep === 4 ? 12 : 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(38, -68, f.attackStep === 4 ? 62 : 48, -0.9, 0.85);
      ctx.stroke();
    }

    // 防御蓝色查克拉盾
    if (!tintOnly && f.state === 'guard') {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.92)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(32, -68, 52, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawFighter(f) {
    if (f.invuln > 0 && Math.floor(f.animTime * 18) % 2 === 0 && f.state !== 'ult') {
      ctx.save();
      ctx.globalAlpha = 0.55;
      if (f.charId === 'squash') drawSquashBody(f);
      else drawNinjaBody(f);
      ctx.restore();
      return;
    }
    if (f.protectFlash > 0 && Math.floor(f.animTime * 16) % 2 === 0) {
      ctx.save();
      ctx.globalAlpha = 0.5;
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
        ctx.save();
        ctx.translate(p.x, p.y);
        const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, p.r * 1.45);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.35, '#7dd3fc');
        grad.addColorStop(0.75, 'rgba(37, 99, 235, 0.78)');
        grad.addColorStop(1, 'rgba(37, 99, 235, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, p.r * 1.45, 0, Math.PI * 2);
        ctx.fill();
        // 旋转气环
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
        for (let y = 80; y <= GROUND_Y; y += 80) {
          ctx.lineTo(p.x + (Math.random() - 0.5) * 44, y);
        }
        ctx.stroke();
        ctx.fillStyle = 'rgba(125,211,252,0.35)';
        ctx.fillRect(p.x - 36, 0, 72, GROUND_Y);
        ctx.restore();
      }
    }
  }

  function render() {
    ctx.save();
    if (shakeTime > 0) {
      const sx = (Math.random() - 0.5) * shakePower * 2;
      const sy = (Math.random() - 0.5) * shakePower * 2;
      ctx.translate(sx, sy);
    }

    drawBackground();

    // 奥义暗场
    if (ultDarkAlpha > 0) {
      ctx.fillStyle = `rgba(6, 10, 22, ${ultDarkAlpha})`;
      ctx.fillRect(0, 0, W, H);
    }

    if (p1 && p2) {
      drawLogs();
      drawShadow(p1);
      drawShadow(p2);

      // 残影
      for (const ai of afterimages) {
        ctx.save();
        ctx.globalAlpha = (ai.life / ai.maxLife) * 0.48;
        if (ai.charId === 'squash') drawSquashBody(ai, true);
        else drawNinjaBody(ai, true);
        ctx.restore();
      }

      // 奥义施放者置顶
      if (p1.state === 'ult') { drawFighter(p2); drawFighter(p1); }
      else { drawFighter(p1); drawFighter(p2); }
    }

    drawProjectiles();

    // 粒子
    for (const pt of particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 飘字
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

    // 屏幕闪白
    if (screenFlash > 0) {
      ctx.fillStyle = `rgba(255, 250, 230, ${screenFlash})`;
      ctx.fillRect(0, 0, W, H);
    }

    ctx.restore();
  }

  // 主循环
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
        if (phaseTimer <= 0.65 && announceText.textContent !== 'FIGHT!') {
          showAnnounce('FIGHT!');
        }
        if (phaseTimer <= 0) {
          hideAnnounce();
          phase = 'fight';
        }
      } else if (phase === 'fight') {
        // 按住鼠标/触屏普攻按钮自动衔接连段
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
          const winner = p1.hp >= p2.hp ? p1 : p2;
          triggerKO(winner);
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
          if (p1Wins >= 2 || p2Wins >= 2) {
            showResult();
          } else {
            roundNum++;
            initRound();
          }
        }
      }
      updateEffects(rawDt);
    }

    if (phase !== 'menu') updateHud();
    render();

    // 清除单帧按键
    for (const k of Object.keys(justPressed)) delete justPressed[k];
    virtualJust.up = false;
    virtualJust.attack = false;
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
  p1 = createFighter('squash', 1, 290, 1, false);
  p2 = createFighter('ninja', 2, W - 290, -1, true);
  requestAnimationFrame(loop);
})();
