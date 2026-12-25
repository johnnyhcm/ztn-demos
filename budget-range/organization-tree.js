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
  const prefix = '#organizations=';
  const read = () => location.hash.startsWith(prefix) ? location.hash.slice(prefix.length).split(',') : null;
  const fragment = (ids) => ids ? prefix + ids.join(',') : '';

  function mount(container, apply, count) {
    const search = container.querySelector('input[type=search]');
    const tree = container.querySelector('.scope-tree');
    const all = container.querySelector('.scope-all input');
    const empty = tree.querySelector('.scope-empty');
    const nodes = [];
    const selected = new Set();
    let matches = [];

    function sync() {
      // Update children before their parents so partial selection propagates up the tree.
      for (const node of nodes.slice().reverse()) {
        if (node.children.length) {
          const full = node.children.every(child => selected.has(child));
          if (full) selected.add(node);
          else selected.delete(node);
          node.box.indeterminate = !full && node.children.some(child => selected.has(child) || child.box.indeterminate);
        }
        node.box.checked = selected.has(node);
      }
      const checked = matches.filter(node => selected.has(node)).length;
      all.disabled = !matches.length;
      all.checked = checked > 0 && checked === matches.length;
      all.indeterminate = !all.checked && matches.some(node => node.box.checked || node.box.indeterminate);
      if (count) count.textContent = selected.size;
      apply.disabled = !selected.size;
    }

    function setSelection(group, checked) {
      for (const node of group) {
        if (checked) selected.add(node);
        else selected.delete(node);
      }
      sync();
    }

    function filter() {
      const term = search.value.trim().toLowerCase();
      for (const node of nodes) {
        node.match = node.parent?.match || node.name.toLowerCase().includes(term);
        node.row.classList.toggle('path', !node.match);
        node.box.disabled = !node.match;
        node.toggle.disabled = Boolean(term);
        node.toggle.setAttribute('aria-expanded', String(Boolean(term) || node.expanded));
      }
      for (const node of nodes) {
        node.row.hidden = term ? !node.branch.some(child => child.match) :
          Boolean(node.parent && (node.parent.row.hidden || !node.parent.expanded));
      }
      matches = nodes.filter(node => node.match);
      empty.hidden = Boolean(matches.length);
      all.nextElementSibling.textContent = term ? '全部搜索结果' : '全部组织';
      sync();
    }

    function addNode([name, children = []], id, parent) {
      const row = document.createElement('div');
      row.className = 'scope-row';
      row.innerHTML = `
        <button type="button" class="toggle"><svg aria-hidden="true" viewBox="0 0 12 12">
          <path d="M4 2.5 8 6 4 9.5Z"/>
        </svg></button>
        <label><input type="checkbox"><span></span></label>`;
      const box = row.querySelector('input');
      const toggle = row.querySelector('.toggle');
      const depth = parent ? parent.depth + 1 : 0;
      const node = { id, name, parent, row, depth, box, toggle, expanded: false };
      row.querySelector('label span').textContent = name;
      row.style.setProperty('--depth', depth);
      toggle.setAttribute('aria-label', `展开或收起${name}`);
      nodes.push(node);
      tree.insertBefore(row, empty);
      node.children = children.map((child, index) => addNode(child, `${id}.${index}`, node));
      node.branch = [node, ...node.children.flatMap(child => child.branch)];
      box.onchange = () => setSelection(node.branch, box.checked);
      toggle.hidden = !children.length;
      toggle.onclick = () => {
        node.expanded = !node.expanded;
        filter();
      };
      return node;
    }

    departments.forEach((department, index) => addNode(department, String(index)));
    const leaves = nodes.filter(node => !node.children.length);
    all.onchange = () => setSelection(matches, all.checked);
    search.oninput = () => {
      filter();
      tree.scrollTop = 0;
    };
    return {
      reset(ids, collapse = false) {
        const requested = new Set(ids);
        const restored = ids && leaves.filter(node => requested.has(node.id));
        selected.clear();
        for (const node of restored?.length ? restored : leaves) selected.add(node);
        if (collapse) {
          for (const node of nodes) node.expanded = false;
        }
        search.value = '';
        tree.scrollTop = 0;
        filter();
      },
      snapshot() {
        return {
          ids: selected.size === nodes.length ? null : leaves.filter(node => selected.has(node)).map(node => node.id),
          names: nodes.filter(node => selected.has(node)).map(node => node.name),
        };
      },
    };
  }

  window.budgetOrganizationTree = { mount, read, fragment };
})();
