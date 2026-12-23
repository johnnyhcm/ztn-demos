(() => {
  const organizations = {
    '示例速运事业部': ['速运一部', '速运二部'],
    '示例仓储事业部': ['仓储一部', '仓储二部'],
  };
  const all = Object.entries(organizations).flatMap(([parent, children]) => [parent, ...children]);
  const toolbarButton = [...document.querySelectorAll('.ant-card-head-title button')]
    .find((button) => button.textContent.trim() === '预算测算');
  const tabs = [...document.querySelectorAll('.ant-segmented-item')];
  const tables = [...document.querySelectorAll('.ant-table-wrapper')].slice(0, 3);
  const [labor, nonLabor, bonus] = tables;

  const controls = document.createElement('span');
  controls.className = 'organization-scope';
  controls.innerHTML = `
    <button type="button" class="ant-btn ant-btn-default css-j7fkny"
      aria-expanded="false" aria-controls="organization-options">
      <span>组织范围</span><span class="organization-value">全部组织</span>
      <span class="anticon anticon-down" aria-hidden="true">⌄</span>
    </button>
    <div id="organization-options" role="group" aria-label="组织范围" hidden>
      <label><input type="checkbox" data-all>全部组织</label>
      ${Object.entries(organizations).map(([parent, children]) => `
        <div class="organization-branch">
          <label><input type="checkbox" data-organization="${parent}">${parent}</label>
          <div class="organization-children">
            ${children.map((child) => `<label><input type="checkbox" data-organization="${child}">${child}</label>`).join('')}
          </div>
        </div>`).join('')}
      <div class="organization-actions">
        <button type="button" class="ant-btn ant-btn-primary css-j7fkny">应用</button>
      </div>
    </div>`;
  toolbarButton.before(controls);
  toolbarButton.closest('.ant-card-head-title').classList.add('organization-scope-toolbar');
  const style = document.createElement('style');
  style.textContent = `
    .ant-card-head-title.organization-scope-toolbar { overflow: visible; }
    .organization-scope { display: inline-block; position: relative; margin-right: 5px; vertical-align: middle; }
    .organization-scope > button { display: inline-flex; align-items: center; gap: 5px; }
    .organization-value { max-width: 125px; overflow: hidden; text-overflow: ellipsis; }
    #organization-options { position: absolute; top: calc(100% + 4px); left: 0; z-index: 10;
      width: 210px; padding: 8px; border: 1px solid #eee; border-radius: 6px;
      background: #fff; box-shadow: 0 4px 12px rgb(0 0 0 / 12%); font-weight: normal; }
    #organization-options label { display: flex; align-items: center; gap: 7px;
      cursor: pointer; min-height: 28px; padding: 0 5px; border-radius: 4px; }
    #organization-options label:hover { background: #f5f7fd; }
    #organization-options input { margin: 0; accent-color: #405fff; }
    .organization-children { padding-left: 18px; }
    .organization-actions { display: flex; justify-content: flex-end;
      margin-top: 5px; padding-top: 6px; border-top: 1px solid #eee; }
    #app tr[hidden] { display: none; }
  `;
  document.head.append(style);

  const trigger = controls.querySelector('button');
  const panel = controls.querySelector('#organization-options');
  const value = trigger.querySelector('.organization-value');
  const selectAll = panel.querySelector('[data-all]');
  const options = new Map([...panel.querySelectorAll('[data-organization]')]
    .map((input) => [input.dataset.organization, input]));
  const apply = panel.querySelector('button');
  let selected = new Set(all);
  let draft = new Set(selected);

  function synchronizeOptions() {
    selectAll.checked = draft.size === all.length;
    selectAll.indeterminate = draft.size > 0 && !selectAll.checked;
    for (const [name, input] of options) {
      input.checked = draft.has(name);
      input.indeterminate = !input.checked && organizations[name]?.some((child) => draft.has(child)) === true;
    }
    apply.disabled = draft.size === 0;
  }

  function setOpen(open, focusTrigger = false) {
    panel.hidden = !open;
    trigger.setAttribute('aria-expanded', String(open));
    if (open) {
      draft = new Set(selected);
      synchronizeOptions();
      selectAll.focus();
    } else if (focusTrigger) {
      trigger.focus();
    }
  }

  trigger.addEventListener('click', () => setOpen(panel.hidden));
  document.addEventListener('click', (event) => {
    if (!panel.hidden && !controls.contains(event.target)) setOpen(false);
  });
  controls.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !panel.hidden) {
      event.stopPropagation();
      setOpen(false, true);
    }
  });
  panel.addEventListener('change', ({ target }) => {
    if (target === selectAll) {
      draft = new Set(target.checked ? all : []);
    } else {
      const name = target.dataset.organization;
      for (const member of [name, ...(organizations[name] ?? [])]) {
        if (target.checked) draft.add(member);
        else draft.delete(member);
      }
      if (!target.checked) {
        const parent = Object.keys(organizations).find((key) => organizations[key].includes(name));
        if (parent) draft.delete(parent);
      }
    }
    synchronizeOptions();
  });

  const rows = (table) => [...table.querySelectorAll('tbody tr.ant-table-row')];
  const cell = (row, index) => row.cells[index]?.textContent.trim();
  const normalize = (name) => name?.replace(/\s+/g, '');
  const amount = (row, index) => Number(cell(row, index)?.replace(/[,万]/g, '')) || 0;
  const sum = (list, index) => list.reduce((total, row) => total + amount(row, index), 0);
  const format = (number) => String(Number(number.toFixed(6)));

  function filterRows(table, getOrganization, hasSequence) {
    const tableRows = rows(table);
    const visible = tableRows.filter((row) => selected.has(normalize(getOrganization(row))));
    const visibleRows = new Set(visible);
    for (const row of tableRows) row.hidden = !visibleRows.has(row);
    if (hasSequence) visible.forEach((row, index) => { row.cells[0].textContent = index + 1; });
    let empty = table.querySelector('.ant-table-placeholder');
    if (!empty) {
      const body = table.querySelector('tbody');
      empty = body.insertRow();
      empty.className = 'ant-table-placeholder';
      const message = empty.insertCell();
      message.className = 'ant-table-cell';
      message.colSpan = table.querySelectorAll('thead th:not(.ant-table-cell-scrollbar)').length;
      message.textContent = '暂无数据';
    }
    empty.hidden = visible.length > 0;
    return visible;
  }

  function updateTotals(table, list, footerStart, bodyStart, count, suffix = '') {
    const footer = table.querySelector('tfoot tr');
    for (let index = 0; index < count; index += 1) {
      footer.cells[footerStart + index].textContent = format(sum(list, bodyStart + index)) + suffix;
    }
  }

  function render() {
    const laborRows = filterRows(labor, (row) => cell(row, 1), true);
    const nonLaborRows = filterRows(nonLabor, (row) => cell(row, 3) || cell(row, 2), true);
    filterRows(bonus, (row) => cell(row, 0), false);
    updateTotals(labor, laborRows, 1, 2, 13, '万');
    updateTotals(nonLabor, nonLaborRows, 2, 4, 6);

    const laborTotal = sum(laborRows, 14);
    const nonLaborTotal = sum(nonLaborRows, 4) / 10000;
    const amounts = [laborTotal + nonLaborTotal, laborTotal, nonLaborTotal,
      ...[5, 6, 7, 8].map((index) => sum(nonLaborRows, index) / 10000)];
    toolbarButton.closest('.ant-card').querySelectorAll('.ant-statistic-content-value')
      .forEach((element, index) => { element.textContent = format(amounts[index]); });

    const names = all.filter((name) => selected.has(name));
    value.textContent = names.length === all.length ? '全部组织' :
      names.length <= 2 ? names.join('、') : `已选 ${names.length} 个组织`;
    trigger.title = names.join('、');
  }

  apply.addEventListener('click', () => {
    selected = new Set(draft);
    render();
    setOpen(false, true);
  });
  tabs.forEach((tab, activeIndex) => {
    const input = tab.querySelector('input');
    input.name = 'budget-type';
    input.addEventListener('change', () => {
      tabs.forEach((item, index) => {
        item.classList.toggle('ant-segmented-item-selected', index === activeIndex);
        tables[index].style.display = index === activeIndex ? '' : 'none';
      });
    });
  });
  render();
})();
