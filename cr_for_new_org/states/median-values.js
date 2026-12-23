(() => {
  const { organizations } = window.organizationViews;
  const byId = new Map(organizations.map(org => [org.id, org]));
  const paths = new Map();
  for (const org of organizations) {
    const path = [];
    for (let node = org; node; node = byId.get(node.parentId)) path.unshift(node);
    paths.set(org.id, path);
  }
  function allowed(type, id) {
    const path = paths.get(id);
    if (!path || !path.at(-1).isNew) return false;
    return type === 'domestic' ? path.length >= 2 : path.length === 2;
  }

  const storageKey = 'hrone-local-median-standards:86';
  function read(key) {
    try { return JSON.parse(sessionStorage.getItem(key)); } catch { return null; }
  }
  function load() {
    const saved = read(storageKey);
    if (saved) return saved;
    const legacy = read('hrone-local-median-standards');
    const data = { domestic: [], overseas: [] };
    for (const type of Object.keys(data)) {
      for (const org of organizations) {
        for (const record of legacy?.[org.id]?.[type]?.records || []) {
          data[type].push({ ...record, orgId: org.id });
        }
      }
    }
    return data;
  }
  const data = load();
  function notify(message) {
    const host = document.querySelector('.median-task[open]') || document.body;
    host.querySelector('.median-toast')?.remove();
    const toast = document.createElement('div');
    toast.className = 'median-toast';
    toast.setAttribute('role', 'status');
    toast.textContent = message;
    host.append(toast);
    setTimeout(() => toast.remove(), 2200);
  }
  function save() {
    try { sessionStorage.setItem(storageKey, JSON.stringify(data)); }
    catch { notify('浏览器存储不可用，记录仅保留在本页'); }
  }
  window.openTaskMedians = () => {
    const dialog = document.createElement('dialog');
    dialog.className = 'median-dialog median-task';
    dialog.setAttribute('aria-label', '维护新增组织中位值');
    dialog.innerHTML = '<header><h3>维护新增组织中位值</h3><button class="median-close" aria-label="关闭">×</button></header>'
      + '<div role="tablist"><button role="tab" data-type="domestic">国内中位值</button>'
      + '<button role="tab" data-type="overseas">海外中位值</button></div><section role="tabpanel"></section>';
    const panel = dialog.querySelector('section');
    const tabs = dialog.querySelectorAll('[role=tab]');
    function show(type) {
      for (const tab of tabs) tab.setAttribute('aria-selected', tab.dataset.type === type);
      const content = document.createElement('div');
      panel.replaceChildren(content);
      window.renderOrganizationMedianStandards(content, {
        type, paths, allowed, records: data[type], notify, save
      });
    }
    for (const tab of tabs) tab.onclick = () => show(tab.dataset.type);
    dialog.querySelector('.median-close').onclick = () => dialog.close();
    dialog.onclose = () => dialog.remove();
    document.body.append(dialog);
    show('domestic');
    dialog.showModal();
  };
  document.addEventListener('click', event => {
    if (event.target.closest('button')?.textContent.trim() !== '完成规划') return;
    save();
    const stale = organizations.some(org => org.isNew) && Object.keys(data).some(type => data[type].some(row => !allowed(type, row.orgId)));
    notify(stale ? '存在超出维护范围的中位值，请在维护新增组织中位值中处理' : '规划已保存');
  });
})();
