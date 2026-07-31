// ============ 数据管家：状态 + 自动保存 ============
const Store = (() => {
  const DEFAULT_CATEGORIES = [
    { id: 'c-work', name: '工作', color: '#4a7cf7' },
    { id: 'c-study', name: '学习', color: '#3cb371' },
    { id: 'c-rest', name: '休息', color: '#f5a623' },
    { id: 'c-sport', name: '运动', color: '#e15b5b' }
  ];

  const state = {
    settings: {
      theme: 'minimal',        // minimal | wood | fancy
      handMode: 'normal',      // normal | real
      defaultReminder: true,
      reminderAsked: false,    // 是否已经问过"默认提醒吗"
      sound: 'ding'            // beep | ding | cuckoo | system
    },
    categories: [...DEFAULT_CATEGORIES],
    tasks: []
    // 任务结构: { id, name, categoryId, date:'YYYY-MM-DD', startMin, endMin,
    //            repeat:'none|daily|weekly|monthly', remind:bool }
  };

  let saveTimer = null;
  function save() {
    // 稍等片刻合并多次修改，再写入磁盘（自动保存）
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      window.hw.saveData(JSON.parse(JSON.stringify(state)));
    }, 300);
  }

  async function load() {
    const data = await window.hw.loadData();
    if (data) {
      if (data.settings) Object.assign(state.settings, data.settings);
      if (Array.isArray(data.categories) && data.categories.length) state.categories = data.categories;
      if (Array.isArray(data.tasks)) state.tasks = data.tasks;
    }
  }

  // ---------- 工具 ----------
  function uid() { return 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function todayStr(d = new Date()) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function getCategory(id) {
    return state.categories.find(c => c.id === id) || { id: '', name: '未分类', color: '#9e9e9e' };
  }

  // 判断某任务在指定日期是否出现（处理重复规则）
  function occursOn(task, dateStr) {
    if (task.date > dateStr) return false; // 创建日之前不出现
    if (task.repeat === 'daily') return true;
    const d = new Date(dateStr + 'T00:00:00');
    const t = new Date(task.date + 'T00:00:00');
    if (task.repeat === 'weekly') return d.getDay() === t.getDay();
    if (task.repeat === 'monthly') return d.getDate() === t.getDate();
    return task.date === dateStr; // none
  }

  function tasksOn(dateStr) {
    return state.tasks
      .filter(t => occursOn(t, dateStr))
      .sort((a, b) => a.startMin - b.startMin);
  }

  // ---------- 任务操作 ----------
  function addTask(t) {
    t.id = uid();
    state.tasks.push(t);
    save();
    return t;
  }
  function updateTask(id, patch) {
    const t = state.tasks.find(x => x.id === id);
    if (t) { Object.assign(t, patch); save(); }
    return t;
  }
  function deleteTask(id) {
    state.tasks = state.tasks.filter(t => t.id !== id);
    save();
  }

  // ---------- 类别操作 ----------
  function addCategory(name, color) {
    const c = { id: 'c' + Date.now().toString(36), name, color };
    state.categories.push(c);
    save();
    return c;
  }
  function updateCategory(id, patch) {
    const c = state.categories.find(x => x.id === id);
    if (c) { Object.assign(c, patch); save(); }
  }
  function deleteCategory(id) {
    state.categories = state.categories.filter(c => c.id !== id);
    // 使用该类别的任务改为"未分类"
    state.tasks.forEach(t => { if (t.categoryId === id) t.categoryId = ''; });
    save();
  }
  function tasksUsingCategory(id) {
    return state.tasks.filter(t => t.categoryId === id).length;
  }

  function setSetting(key, val) {
    state.settings[key] = val;
    save();
  }

  return {
    state, load, save, todayStr, getCategory, tasksOn, occursOn,
    addTask, updateTask, deleteTask,
    addCategory, updateCategory, deleteCategory, tasksUsingCategory,
    setSetting
  };
})();
