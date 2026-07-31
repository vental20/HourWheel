// ============ 总指挥：启动、AM/PM 切换、走针、提醒 ============
const App = (() => {
  const $ = (id) => document.getElementById(id);
  let period = 'AM';          // 当前查看的盘
  let firedReminders = new Set(); // 今天已提醒过的，避免重复响

  // ---------- 顶栏日期 ----------
  function renderTodayInfo() {
    const now = new Date();
    const week = ['日', '一', '二', '三', '四', '五', '六'][now.getDay()];
    $('todayInfo').textContent = `${now.getFullYear()} 年 ${now.getMonth() + 1} 月 ${now.getDate()} 日 · 星期${week}`;
  }

  // ---------- AM/PM 切换（翻转动画） ----------
  let flipping = false;
  function switchPeriod(p, animate = true) {
    if (p === period) return;
    if (flipping) return;
    period = p;
    $('ampmToggle').classList.toggle('pm', p === 'PM');
    document.querySelectorAll('.ampm-btn').forEach(b => b.classList.toggle('active', b.dataset.period === p));

    const wrap = $('dialWrap');
    if (!animate) { Dial.render(period); return; }
    flipping = true;
    wrap.classList.add('flip-out');
    setTimeout(() => {
      Dial.render(period);
      wrap.classList.remove('flip-out');
      wrap.classList.add('flip-in');
      requestAnimationFrame(() => requestAnimationFrame(() => {
        wrap.style.transition = 'transform 0.3s cubic-bezier(0.34,1.3,0.64,1), opacity 0.3s';
        wrap.classList.remove('flip-in');
        setTimeout(() => { wrap.style.transition = ''; flipping = false; }, 320);
      }));
    }, 300);
  }

  // ---------- 任务列表 ----------
  const REPEAT_LABEL = { none: '', daily: '每天', weekly: '每周', monthly: '每月' };
  function fmtMin(min) {
    return String(Math.floor(min / 60)).padStart(2, '0') + ':' + String(min % 60).padStart(2, '0');
  }

  function renderTaskList() {
    const list = $('taskList');
    list.replaceChildren();
    const tasks = Store.tasksOn(Store.todayStr());
    if (!tasks.length) {
      const empty = document.createElement('div');
      empty.className = 'task-empty';
      empty.textContent = '今天还没有安排～\n点击表盘上的时间开始规划吧！';
      empty.style.whiteSpace = 'pre-line';
      list.appendChild(empty);
      return;
    }
    tasks.forEach((t, i) => {
      const cat = Store.getCategory(t.categoryId);
      const item = document.createElement('div');
      item.className = 'task-item';
      item.style.animationDelay = (i * 0.04) + 's';

      const dot = document.createElement('span');
      dot.className = 'dot';
      dot.style.background = cat.color;

      const name = document.createElement('span');
      name.className = 't-name';
      name.textContent = t.name;

      const time = document.createElement('span');
      time.className = 't-time';
      time.textContent = fmtMin(t.startMin) + '–' + fmtMin(t.endMin);

      item.append(dot, name, time);
      if (t.repeat !== 'none') {
        const badge = document.createElement('span');
        badge.className = 't-badge';
        badge.textContent = REPEAT_LABEL[t.repeat];
        item.appendChild(badge);
      }
      if (t.remind) {
        const bell = document.createElement('span');
        bell.className = 't-badge';
        bell.textContent = '🔔';
        item.appendChild(bell);
      }
      item.addEventListener('click', () => UI.openTaskEdit(t.id));
      list.appendChild(item);
    });
  }

  // ---------- 表盘点击 ----------
  function onDialClick(e) {
    // 点在已有扇形上 → 编辑该任务
    const sector = e.target.closest ? e.target.closest('.task-sector') : null;
    if (sector && sector.dataset.taskId) {
      UI.openTaskEdit(sector.dataset.taskId);
      return;
    }
    const min = Dial.clickToMinutes(e, period);
    if (min === null) return;
    UI.openTaskCreate(min);
  }

  // ---------- 走针 ----------
  function tick() {
    Dial.updateHands(period);
    requestAnimationFrame(tick);
  }

  // ---------- 提醒检查（每 10 秒查一次） ----------
  function checkReminders() {
    const now = new Date();
    const nowMin = now.getHours() * 60 + now.getMinutes();
    const dateStr = Store.todayStr();
    Store.tasksOn(dateStr).forEach(t => {
      if (!t.remind) return;
      const key = dateStr + '|' + t.id;
      if (firedReminders.has(key)) return;
      if (t.startMin === nowMin) {
        firedReminders.add(key);
        fireReminder(t);
      }
    });
    // 跨天时清空已提醒记录
    if (nowMin === 0) firedReminders.clear();
  }

  let bannerTimer = null;
  function fireReminder(task) {
    Sounds.play(Store.state.settings.sound);
    window.hw.notify('时针日程提醒', `「${task.name}」的时间到啦！（${fmtMin(task.startMin)}–${fmtMin(task.endMin)}）`);
    // 应用内横幅
    $('remindTaskName').textContent = '「' + task.name + '」';
    const banner = $('remindBanner');
    banner.hidden = false;
    requestAnimationFrame(() => banner.classList.add('show'));
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(hideBanner, 12000);
  }
  function hideBanner() {
    const banner = $('remindBanner');
    banner.classList.remove('show');
    setTimeout(() => (banner.hidden = true), 500);
  }

  // ---------- 刷新（数据变化后重画） ----------
  function refresh() {
    Dial.render(period);
    renderTaskList();
  }

  // ---------- 启动 ----------
  async function init() {
    await Store.load();
    UI.bind();
    renderTodayInfo();

    // 默认显示当前时段的盘
    period = new Date().getHours() < 12 ? 'AM' : 'PM';
    $('ampmToggle').classList.toggle('pm', period === 'PM');
    document.querySelectorAll('.ampm-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.period === period);
      b.addEventListener('click', () => switchPeriod(b.dataset.period));
    });

    Dial.render(period);
    renderTaskList();
    $('dialSvg').addEventListener('click', onDialClick);
    $('btnRemindClose').addEventListener('click', hideBanner);

    requestAnimationFrame(tick);
    setInterval(checkReminders, 10000);
    checkReminders();
    setInterval(renderTodayInfo, 60000);

    // 跨天自动刷新（比如熬夜到零点，表盘自动换到新一天）
    let lastDate = Store.todayStr();
    setInterval(() => {
      const d = Store.todayStr();
      if (d !== lastDate) { lastDate = d; firedReminders.clear(); refresh(); renderTodayInfo(); }
    }, 30000);
  }

  document.addEventListener('DOMContentLoaded', init);

  return { refresh, switchPeriod };
})();
