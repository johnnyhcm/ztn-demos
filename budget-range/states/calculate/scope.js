(() => {
  const departments = [
    ['示例速运事业部', [
      ['速运一部', [['示例小组 01'], ['示例小组 02']]],
      ['速运二部', [['示例小组 03'], ['示例小组 04']]],
      ['示例小组 05', [
        ['示例小组 06', [['示例小组 07'], ['示例小组 08'], ['示例小组 09']]],
        ['示例小组 10', [['示例小组 11'], ['示例小组 12'], ['示例小组 13'], ['示例小组 14'], ['示例小组 15'], ['示例小组 16'], ['示例小组 17']]],
      ]],
      ['示例小组 18'], ['示例小组 19'], ['示例小组 20'], ['示例小组 21'], ['示例小组 22'],
      ['示例小组 23'], ['示例小组 24'], ['示例小组 25'], ['示例小组 26'], ['示例小组 27'],
      ['示例小组 28'], ['示例小组 29'], ['示例小组 30'], ['示例小组 31'], ['示例小组 32'], ['示例小组 33'],
    ]],
    ['示例仓储事业部', [['仓储一部'], ['仓储二部']]],
  ];
  const dialog = document.querySelector('#scope');
  const search = dialog.querySelector('input[type=search]');
  const tree = dialog.querySelector('.scope-tree');
  const all = dialog.querySelector('.scope-all input');
  const start = dialog.querySelector('.ant-btn-primary');
  const count = dialog.querySelector('footer b');
  const nodes = [];
  const selected = new Set();
  let matches = [];

  function sync() {
    for (const node of nodes) node.box.checked = selected.has(node);
    const checked = matches.filter(node => selected.has(node)).length;
    all.disabled = !matches.length;
    all.checked = checked > 0 && checked === matches.length;
    all.indeterminate = checked > 0 && !all.checked;
    count.textContent = selected.size;
    start.disabled = !selected.size;
  }

  function setSelection(group, checked) {
    for (const node of group) {
      if (checked) selected.add(node);
      else selected.delete(node);
    }
    sync();
  }

  function addNode([name, children = []], parent) {
    const row = document.createElement('div');
    row.className = 'scope-row';
    row.innerHTML = `
      <button class="toggle" aria-label="展开或收起${name}"><svg aria-hidden="true"><use href="#icon-arrow-right-filling"/></svg></button>
      <label><input type="checkbox"><span>${name}</span></label>
      <button class="only" aria-label="仅选当前：${name}">仅选当前</button>`;
    const node = {
      name, parent, row, depth: parent ? parent.depth + 1 : 0,
      box: row.querySelector('input'), toggle: row.querySelector('.toggle'),
    };
    row.style.setProperty('--depth', node.depth);
    nodes.push(node);
    tree.append(row);
    node.branch = [node, ...children.flatMap(child => addNode(child, node))];
    node.box.onchange = () => setSelection(node.branch, node.box.checked);
    const only = row.querySelector('.only');
    if (!children.length) {
      node.toggle.hidden = only.hidden = true;
    } else {
      node.toggle.onclick = () => {
        node.expanded = !node.expanded;
        filter();
      };
      only.onclick = () => {
        selected.add(node);
        setSelection(node.branch.slice(1), false);
      };
    }
    return node.branch;
  }

  function filter() {
    const term = search.value.trim().toLowerCase();
    // 搜索命中上级时包含整棵子树；仅供定位的祖先不纳入全选。
    for (const node of nodes) {
      node.match = node.parent?.match || node.name.toLowerCase().includes(term);
      node.row.hidden = term ? !node.branch.some(child => child.match) :
        !!node.parent && (node.parent.row.hidden || !node.parent.expanded);
      node.row.classList.toggle('path', !node.match);
      node.box.disabled = !node.match;
      node.toggle.disabled = !!term;
      node.toggle.setAttribute('aria-expanded', String(!!term || node.expanded));
    }
    matches = nodes.filter(node => node.match);
    tree.querySelector('.scope-empty').hidden = !!matches.length;
    all.nextElementSibling.textContent = term ? '全部搜索结果' : '全部组织';
    sync();
  }

  departments.forEach(dept => addNode(dept, null));
  all.onchange = () => setSelection(matches, all.checked);
  search.oninput = () => {
    filter();
    tree.scrollTop = 0;
  };
  const result = document.querySelector('#scope-result');
  let resultTimer;
  dialog.querySelector('.ant-modal-close').onclick = () => dialog.close();
  dialog.querySelector('.ant-btn-default').onclick = () => dialog.close();
  search.onkeydown = event => {
    if (event.key !== 'Escape' || event.isComposing) return;
    event.preventDefault();
    dialog.close();
  };
  function resetScope() {
    search.value = '';
    for (const node of nodes) {
      node.expanded = false;
      selected.add(node);
    }
    filter();
    tree.scrollTop = 0;
  }
  dialog.onclose = resetScope;
  start.onclick = () => {
    const names = [...selected].map(node => node.name);
    result.textContent = `模拟测算：${names.length <= 2 ? names.join('、') : `已选 ${names.length} 个部门`}`;
    dialog.close();
    result.hidden = false;
    clearTimeout(resultTimer);
    resultTimer = setTimeout(() => { result.hidden = true; }, 1500);
  };
  resetScope();
  if (location.hash === '#calculate') {
    history.replaceState(null, '', location.href.split('#')[0]);
    dialog.showModal();
  }
})();
