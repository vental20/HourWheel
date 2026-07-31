// ============ 界面交互：弹窗、滚轮选择器、类别、设置 ============
const UI = (() => {
  const $ = (id) => document.getElementById(id);
  const mask = () => $('modalMask');

  const PALETTE = [
    '#4a7cf7', '#3cb371', '#f5a623', '#e15b5b', '#9b59b6', '#1abc9c',
    '#e67e22', '#e84393', '#34495e', '#795548', '#00bcd4', '#8bc34a'
  ];

  // ---------- 弹窗开关（带动画） ----------
  let openModalEl = null;
  function openModal(id) {
    const m = mask();
    m.hidden = false;
    document.querySelectorAll('.modal').forEach(x => { x.hidden = true; x.classList.remove('show'); });
    const modal = $(id);
    modal.hidden = false;
    openModalEl = modal;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      m.classList.add('show');
      modal.classList.add('show');
    }));
  }
  function closeModal() {
    const m = mask();
    m.classList.remove('show');
    if (openModalEl) openModalEl.classList.remove('show');
    setTimeout(() => {
      m.hidden = true;
      document.querySelectorAll('.modal').forEach(x => (x.hidden = true));
      openModalEl = null;
    }, 280);
  }

  // 通用确认框
  let confirmCb = null;
  function confirmDialog(title, text, cb) {
    $('confirmTitle').textContent = title;
    $('confirmText').textContent = text;
    confirmCb = cb;
    openModal('confirmModal');
  }

  // ---------- 时间滚轮 ----------
  function buildWheel(id, values, format) {
    const w = $(id);
    w.replaceChildren();
    const padTop = document.createElement('div');
    padTop.className = 'pad';
    w.appendChild(padTop);
    values.forEach((v) => {
      const item = document.createElement('div');
      item.className = 'w-item';
      item.textContent = format(v);
      item.dataset.val = v;
      item.addEventListener('click', () => setWheel(id, v, true));
      w.appendChild(item);
    });
    const padBot = document.createElement('div');
    padBot.className = 'pad';
    w.appendChild(padBot);

    let scrollTimer = null;
    w.addEventListener('scroll', () => {
      clearTimeout(scrollTimer);
      scrollTimer = setTimeout(() => highlightWheel(id), 80);
    });
  }
  function setWheel(id, val, smooth) {
    const w = $(id);
    const items = [...w.querySelectorAll('.w-item')];
    const idx = items.findIndex(x => Number(x.dataset.val) === val);
    if (idx < 0) return;
    w.scrollTo({ top: idx * 34, behavior: smooth ? 'smooth' : 'auto' });
    items.forEach((x, i) => x.classList.toggle('sel', i === idx));
  }
  function getWheel(id) {
    const w = $(id);
    const idx = Math.round(w.scrollTop / 34);
    const items = [...w.querySelectorAll('.w-item')];
    const item = items[Math.max(0, Math.min(idx, items.length - 1))];
    return Number(item.dataset.val);
  }
  function highlightWheel(id) {
    const w = $(id);
    const idx = Math.round(w.scrollTop / 34);
    [...w.querySelectorAll('.w-item')].forEach((x, i) => x.classList.toggle('sel', i === idx));
    validateTime();
  }

  const HOURS = Array.from({ length: 24 }, (_, i) => i);
  const MINS = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];
  const fmt2 = (v) => String(v).padStart(2, '0');

  function getStartMin() { return getWheel('startHourWheel') * 60 + getWheel('startMinWheel'); }
  function getEndMin() { return getWheel('endHourWheel') * 60 + getWheel('endMinWheel'); }
  function validateTime() {
    const bad = getEndMin() <= getStartMin();
    $('timeError').hidden = !bad;
    $('btnSaveTask').disabled = bad;
    $('btnSaveTask').style.opacity = bad ? 0.5 : 1;
    return !bad;
  }

  // ---------- 任务弹窗 ----------
  let editingTaskId = null;   // null = 新建
  let selectedCatId = null;
  let selectedRepeat = 'none';

  function renderCatChips() {
    const box = $('catChips');
    box.replaceChildren();
    Store.state.categories.forEach(c => {
      const chip = document.createElement('button');
      chip.className = 'cat-chip' + (c.id === selectedCatId ? ' active' : '');
      chip.type = 'button';
      const dot = document.createElement('span');
      dot.className = 'dot';
      dot.style.background = c.color;
      chip.appendChild(dot);
      chip.appendChild(document.createTextNode(c.name));
      chip.addEventListener('click', () => { selectedCatId = c.id; renderCatChips(); });
      box.appendChild(chip);
    });
    const manage = document.createElement('button');
    manage.className = 'cat-chip manage';
    manage.type = 'button';
    manage.textContent = '⚙ 管理…';
    manage.addEventListener('click', () => openCategories(true));
    box.appendChild(manage);
  }

  function setRepeat(val) {
    selectedRepeat = val;
    document.querySelectorAll('#repeatSeg .seg-btn').forEach(b => b.classList.toggle('active', b.dataset.val === val));
  }

  // 打开"新建任务"（startMin 为点击表盘得到的时间）
  function openTaskCreate(startMin) {
    const doOpen = () => {
      editingTaskId = null;
      $('taskModalTitle').textContent = '新建任务';
      $('btnSaveTask').textContent = '创建';
      $('btnDeleteTask').hidden = true;
      $('taskName').value = '';
      selectedCatId = Store.state.categories[0] ? Store.state.categories[0].id : null;
      renderCatChips();
      setRepeat('none');
      $('taskRemind').checked = Store.state.settings.defaultReminder;
      openModal('taskModal');
      const end = Math.min(startMin + 60, 1439);
      requestAnimationFrame(() => {
        setWheel('startHourWheel', Math.floor(startMin / 60));
        setWheel('startMinWheel', startMin % 60);
        setWheel('endHourWheel', Math.floor(end / 60));
        setWheel('endMinWheel', end % 60 - (end % 60) % 5);
        validateTime();
      });
      setTimeout(() => $('taskName').focus(), 320);
    };

    // 第一次创建任务：先问默认提醒偏好
    if (!Store.state.settings.reminderAsked) {
      pendingAfterAsk = doOpen;
      openModal('firstAskModal');
    } else {
      doOpen();
    }
  }

  // 打开"编辑任务"
  function openTaskEdit(taskId) {
    const t = Store.state.tasks.find(x => x.id === taskId);
    if (!t) return;
    editingTaskId = taskId;
    $('taskModalTitle').textContent = '编辑任务';
    $('btnSaveTask').textContent = '保存';
    $('btnDeleteTask').hidden = false;
    $('taskName').value = t.name;
    selectedCatId = t.categoryId;
    renderCatChips();
    setRepeat(t.repeat);
    $('taskRemind').checked = t.remind;
    openModal('taskModal');
    requestAnimationFrame(() => {
      setWheel('startHourWheel', Math.floor(t.startMin / 60));
      setWheel('startMinWheel', t.startMin % 60 - (t.startMin % 60) % 5);
      setWheel('endHourWheel', Math.floor(t.endMin / 60));
      setWheel('endMinWheel', t.endMin % 60 - (t.endMin % 60) % 5);
      validateTime();
    });
  }

  function saveTask() {
    if (!validateTime()) return;
    const data = {
      name: $('taskName').value.trim() || '未命名任务',
      categoryId: selectedCatId,
      startMin: getStartMin(),
      endMin: getEndMin(),
      repeat: selectedRepeat,
      remind: $('taskRemind').checked
    };
    if (editingTaskId) {
      Store.updateTask(editingTaskId, data);
    } else {
      data.date = Store.todayStr();
      Store.addTask(data);
    }
    closeModal();
    App.refresh();
  }

  // ---------- 首次提醒询问 ----------
  let pendingAfterAsk = null;
  function answerFirstAsk(yes) {
    Store.setSetting('defaultReminder', yes);
    Store.setSetting('reminderAsked', true);
    closeModal();
    if (pendingAfterAsk) {
      const fn = pendingAfterAsk;
      pendingAfterAsk = null;
      setTimeout(fn, 300);
    }
  }

  // ---------- 类别管理 ----------
  let catBackToTask = false; // 从任务弹窗进来的，关闭后回到任务弹窗
  function openCategories(fromTask = false) {
    catBackToTask = fromTask === true;
    renderCatList();
    openModal('catModal');
  }

  function renderCatList() {
    const list = $('catList');
    list.replaceChildren();
    Store.state.categories.forEach(c => {
      const row = document.createElement('div');
      row.className = 'cat-row';
      const dot = document.createElement('span');
      dot.className = 'dot';
      dot.style.background = c.color;
      const name = document.createElement('span');
      name.className = 'c-name';
      name.textContent = c.name;
      const btnEdit = document.createElement('button');
      btnEdit.className = 'btn mini';
      btnEdit.textContent = '编辑';
      btnEdit.addEventListener('click', () => openCatEdit(c.id));
      const btnDel = document.createElement('button');
      btnDel.className = 'btn mini';
      btnDel.style.color = 'var(--danger)';
      btnDel.textContent = '删除';
      btnDel.addEventListener('click', () => {
        const n = Store.tasksUsingCategory(c.id);
        const msg = n > 0
          ? `有 ${n} 个任务正在使用「${c.name}」，删除后这些任务会变成灰色的"未分类"。确定删除吗？`
          : `确定删除类别「${c.name}」吗？`;
        confirmDialog('删除类别', msg, () => {
          Store.deleteCategory(c.id);
          renderCatList();
          openModal('catModal');
          App.refresh();
        });
      });
      row.append(dot, name, btnEdit, btnDel);
      list.appendChild(row);
    });
  }

  // ---------- 类别编辑 ----------
  let editingCatId = null;
  let selectedColor = PALETTE[0];

  function renderPalette() {
    const box = $('colorPalette');
    box.replaceChildren();
    PALETTE.forEach(color => {
      const sw = document.createElement('button');
      sw.className = 'color-swatch' + (color === selectedColor ? ' sel' : '');
      sw.type = 'button';
      sw.style.background = color;
      sw.addEventListener('click', () => { selectedColor = color; renderPalette(); });
      box.appendChild(sw);
    });
    $('catCustomColor').value = selectedColor;
  }

  function openCatEdit(catId) {
    editingCatId = catId || null;
    if (catId) {
      const c = Store.state.categories.find(x => x.id === catId);
      $('catEditTitle').textContent = '编辑类别';
      $('catEditName').value = c.name;
      selectedColor = c.color;
    } else {
      $('catEditTitle').textContent = '新建类别';
      $('catEditName').value = '';
      selectedColor = PALETTE[Math.floor(Math.random() * PALETTE.length)];
    }
    renderPalette();
    openModal('catEditModal');
    setTimeout(() => $('catEditName').focus(), 320);
  }

  function saveCatEdit() {
    const name = $('catEditName').value.trim();
    if (!name) { $('catEditName').focus(); return; }
    if (editingCatId) {
      Store.updateCategory(editingCatId, { name, color: selectedColor });
    } else {
      Store.addCategory(name, selectedColor);
    }
    renderCatList();
    openModal('catModal');
    App.refresh();
  }

  // ---------- 设置 ----------
  function openSettings() {
    const s = Store.state.settings;
    document.querySelectorAll('#themeCards .theme-card').forEach(b => b.classList.toggle('active', b.dataset.theme === s.theme));
    document.querySelectorAll('#handModeSeg .seg-btn').forEach(b => b.classList.toggle('active', b.dataset.val === s.handMode));
    $('setDefaultRemind').checked = s.defaultReminder;
    $('defaultRemindText').textContent = s.defaultReminder ? '默认开启提醒' : '默认不提醒';
    document.querySelectorAll('#soundList .sound-item').forEach(item => {
      const isSel = item.dataset.val === s.sound;
      item.classList.toggle('active', isSel);
      item.querySelector('input').checked = isSel;
    });
    openModal('settingsModal');
  }

  // ---------- 事件绑定 ----------
  function bind() {
    buildWheel('startHourWheel', HOURS, fmt2);
    buildWheel('startMinWheel', MINS, fmt2);
    buildWheel('endHourWheel', HOURS, fmt2);
    buildWheel('endMinWheel', MINS, fmt2);

    // 遮罩点击关闭（点弹窗本身不关）
    mask().addEventListener('mousedown', (e) => { if (e.target === mask()) closeModal(); });

    // 任务弹窗
    $('btnCancelTask').addEventListener('click', closeModal);
    $('btnSaveTask').addEventListener('click', saveTask);
    $('btnDeleteTask').addEventListener('click', () => {
      const t = Store.state.tasks.find(x => x.id === editingTaskId);
      confirmDialog('删除任务', `确定删除「${t ? t.name : ''}」吗？${t && t.repeat !== 'none' ? '（重复任务会一并删除所有重复安排）' : ''}`, () => {
        Store.deleteTask(editingTaskId);
        closeModal();
        App.refresh();
      });
    });
    document.querySelectorAll('#repeatSeg .seg-btn').forEach(b => {
      b.addEventListener('click', () => setRepeat(b.dataset.val));
    });

    // 首次询问
    $('btnFirstYes').addEventListener('click', () => answerFirstAsk(true));
    $('btnFirstNo').addEventListener('click', () => answerFirstAsk(false));

    // 确认框
    $('btnConfirmYes').addEventListener('click', () => {
      const cb = confirmCb; confirmCb = null;
      if (cb) cb(); else closeModal();
    });
    $('btnConfirmNo').addEventListener('click', () => {
      confirmCb = null;
      if (catBackToTask || openModalEl === $('confirmModal')) closeModal();
    });

    // 类别管理
    $('btnCategories').addEventListener('click', () => openCategories(false));
    $('btnCloseCat').addEventListener('click', () => {
      if (catBackToTask) { catBackToTask = false; openModal('taskModal'); renderCatChips(); }
      else closeModal();
    });
    $('btnAddCat').addEventListener('click', () => openCatEdit(null));
    $('btnCancelCatEdit').addEventListener('click', () => { renderCatList(); openModal('catModal'); });
    $('btnSaveCatEdit').addEventListener('click', saveCatEdit);
    $('catCustomColor').addEventListener('input', (e) => { selectedColor = e.target.value; renderPalette(); });

    // 设置
    $('btnSettings').addEventListener('click', openSettings);
    $('btnCloseSettings').addEventListener('click', closeModal);
    document.querySelectorAll('#themeCards .theme-card').forEach(b => {
      b.addEventListener('click', () => {
        Store.setSetting('theme', b.dataset.theme);
        document.querySelectorAll('#themeCards .theme-card').forEach(x => x.classList.toggle('active', x === b));
        App.refresh(true);
      });
    });
    document.querySelectorAll('#handModeSeg .seg-btn').forEach(b => {
      b.addEventListener('click', () => {
        Store.setSetting('handMode', b.dataset.val);
        document.querySelectorAll('#handModeSeg .seg-btn').forEach(x => x.classList.toggle('active', x === b));
        App.refresh();
      });
    });
    $('setDefaultRemind').addEventListener('change', (e) => {
      Store.setSetting('defaultReminder', e.target.checked);
      $('defaultRemindText').textContent = e.target.checked ? '默认开启提醒' : '默认不提醒';
    });
    document.querySelectorAll('#soundList .sound-item input').forEach(r => {
      r.addEventListener('change', () => {
        Store.setSetting('sound', r.value);
        document.querySelectorAll('#soundList .sound-item').forEach(item => item.classList.toggle('active', item.dataset.val === r.value));
      });
    });
    document.querySelectorAll('.play-btn').forEach(b => {
      b.addEventListener('click', (e) => {
        e.preventDefault();
        Sounds.play(b.dataset.sound);
      });
    });

    // ESC 关闭弹窗
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !mask().hidden) closeModal();
    });
  }

  return { bind, openTaskCreate, openTaskEdit, openCategories, closeModal };
})();
