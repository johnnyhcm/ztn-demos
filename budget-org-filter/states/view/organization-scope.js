(() => {
  const organizations = {
    '示例速运事业部': ['速运一部', '速运二部'],
    '示例仓储事业部': ['仓储一部', '仓储二部'],
  };
  const all = Object.entries(organizations).flatMap(([parent, children]) => [parent, ...children]);
  const toolbarButton = [...document.querySelectorAll('.ant-card-head-title button')]
    .find((button) => button.textContent.trim() === '预算测算');
  const calculationActions = toolbarButton.parentElement;
  const currency = calculationActions.nextElementSibling;
  const tabs = [...document.querySelectorAll('.ant-segmented-item')];
  const tables = [...document.querySelectorAll('.ant-table-wrapper')].slice(0, 3);
  const [labor, nonLabor, bonus] = tables;
  const details = labor.closest('.ant-card');
  const summary = [...document.querySelectorAll('.ant-card-head-title')]
    .find((title) => title.textContent.trim() === '基本信息').closest('.ant-card').parentElement;
  const summaryTable = summary.querySelector('.ant-table-wrapper');
  const exportButton = summary.querySelector('button');
  const [calculationStep, summaryStep] = document.querySelectorAll('.ant-steps-item');
  const footer = document.querySelector('.batch-footer');
  const footerCard = footer.closest('.affix-foot');
  const footerSpacer = footerCard.previousElementSibling;
  const alignFooter = () => {
    const bounds = footerSpacer.getBoundingClientRect();
    footerCard.style.width = `${bounds.width}px`;
    footerCard.style.right = `${window.innerWidth - bounds.right}px`;
  };
  alignFooter();
  const footerObserver = new ResizeObserver(alignFooter);
  footerObserver.observe(footerSpacer);
  window.addEventListener('resize', alignFooter);
  const next = [...footer.querySelectorAll('button')].find((button) => button.textContent.trim() === '下一步');
  const previous = next.cloneNode(false);
  previous.textContent = '返回上一步';
  previous.hidden = true;
  footer.querySelector('.left').append(previous);
  const submit = next.cloneNode(false);
  submit.textContent = '预算提交';
  submit.disabled = true;
  submit.hidden = true;
  next.after(submit);

  const controls = document.createElement('span');
  controls.className = 'organization-scope';
  controls.innerHTML = `
    <button type="button" class="ant-btn ant-btn-default css-j7fkny"
      aria-expanded="false" aria-controls="organization-options">
      <span>组织范围</span><span class="organization-value">全部组织</span>
      <span class="anticon anticon-down" aria-hidden="true">⌄</span>
    </button>
    <div id="organization-options" role="group" aria-label="组织范围" hidden>
      <input type="search" class="ant-input css-j7fkny organization-search"
        aria-label="搜索组织名称" placeholder="搜索组织名称">
      <label><input type="checkbox" data-all>全部组织</label>
      <div class="organization-list">
      ${Object.entries(organizations).map(([parent, children], index) => `
        <div class="organization-branch">
          <div class="organization-parent">
            <button type="button" class="organization-toggle" aria-label="${parent}的下级部门"
              aria-expanded="false" aria-controls="organization-children-${index}">
              <svg aria-hidden="true" width="12" height="12" viewBox="0 0 12 12" fill="currentColor">
                <path d="M4 2.5 8 6 4 9.5Z"/>
              </svg>
            </button>
            <label><input type="checkbox" data-organization="${parent}"><span>${parent}</span></label>
            <button type="button" class="organization-only" aria-label="仅选当前：${parent}">仅选当前</button>
          </div>
          <div id="organization-children-${index}" class="organization-children" hidden>
            ${children.map((child) => `<label><input type="checkbox" data-organization="${child}">${child}</label>`).join('')}
          </div>
        </div>`).join('')}
      <div class="organization-empty" role="status" hidden>未找到匹配的组织</div>
      </div>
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
      width: min(300px, calc(100vw - 24px)); padding: 8px; border: 1px solid #eee; border-radius: 6px;
      background: #fff; box-shadow: 0 4px 12px rgb(0 0 0 / 12%); font-weight: normal; }
    #organization-options label { display: flex; align-items: center; gap: 7px;
      cursor: pointer; min-height: 28px; padding: 0 5px; border-radius: 4px; }
    #organization-options label:hover { background: #f5f7fd; }
    #organization-options input[type="checkbox"] { margin: 0; accent-color: #405fff; }
    .organization-search { margin-bottom: 5px; }
    .organization-empty { padding: 8px 5px; color: #888; }
    #organization-options [hidden] { display: none; }
    .organization-list { max-height: min(280px, 40vh); overflow-y: auto; }
    .organization-parent { display: flex; align-items: center; }
    .organization-parent label { flex: 1; min-width: 0; }
    .organization-parent label span { white-space: normal; overflow-wrap: anywhere; }
    .organization-only { flex: none; padding: 4px; border: 0; background: transparent;
      color: #405fff; cursor: pointer; white-space: nowrap; }
    .organization-only:hover { text-decoration: underline; }
    @media (hover: hover) and (pointer: fine) {
      .organization-parent:not(:hover):not(:has(:focus-visible)) .organization-only {
        opacity: 0; pointer-events: none;
      }
    }
    .organization-toggle { display: inline-flex; flex: 0 0 22px; align-items: center; justify-content: center;
      height: 28px; padding: 0; border: 0; border-radius: 4px; background: transparent; cursor: pointer; }
    .organization-toggle:hover { background: #f5f7fd; }
    .organization-toggle[aria-expanded="true"] svg { transform: rotate(90deg); }
    .organization-children { padding-left: 36px; }
    .organization-actions { display: flex; justify-content: flex-end;
      margin-top: 5px; padding-top: 6px; border-top: 1px solid #eee; }
    #app tr[hidden], .batch-footer button[hidden] { display: none; }
  `;
  document.head.append(style);

  const trigger = controls.querySelector('button');
  const panel = controls.querySelector('#organization-options');
  const value = trigger.querySelector('.organization-value');
  const selectAll = panel.querySelector('[data-all]');
  const search = panel.querySelector('.organization-search');
  const branches = [...panel.querySelectorAll('.organization-branch')];
  const emptySearch = panel.querySelector('.organization-empty');
  const options = new Map([...panel.querySelectorAll('[data-organization]')]
    .map((input) => [input.dataset.organization, input]));
  const apply = panel.querySelector('.organization-actions button');
  const expanded = new Set();
  let selected = new Set(all);
  let draft = new Set(selected);

  function synchronizeOptions() {
    selectAll.checked = draft.size === all.length;
    selectAll.indeterminate = draft.size > 0 && !selectAll.checked;
    for (const [name, input] of options) {
      input.checked = draft.has(name);
    }
    apply.disabled = draft.size === 0;
  }

  function filterOptions() {
    const keyword = search.value.trim().toLowerCase();
    selectAll.parentElement.hidden = Boolean(keyword);
    for (const branch of branches) {
      const parent = branch.querySelector('[data-organization]').dataset.organization;
      const matchesParent = parent.toLowerCase().includes(keyword);
      for (const child of organizations[parent]) {
        options.get(child).parentElement.hidden = !matchesParent && !child.toLowerCase().includes(keyword);
      }
      branch.hidden = !matchesParent && organizations[parent].every((child) => options.get(child).parentElement.hidden);
      setExpanded(branch, keyword ? !branch.hidden : expanded.has(parent));
    }
    emptySearch.hidden = branches.some((branch) => !branch.hidden);
  }

  function setExpanded(branch, open) {
    branch.querySelector('.organization-toggle').setAttribute('aria-expanded', String(open));
    branch.querySelector('.organization-children').hidden = !open;
  }

  function setOpen(open, focusTrigger = false) {
    panel.hidden = !open;
    trigger.setAttribute('aria-expanded', String(open));
    if (open) {
      draft = new Set(selected);
      search.value = '';
      filterOptions();
      synchronizeOptions();
      search.focus();
    } else if (focusTrigger) {
      trigger.focus();
    }
  }

  trigger.addEventListener('click', () => setOpen(panel.hidden));
  search.addEventListener('input', filterOptions);
  for (const branch of branches) {
    const toggle = branch.querySelector('.organization-toggle');
    const only = branch.querySelector('.organization-only');
    const parent = branch.querySelector('[data-organization]').dataset.organization;
    toggle.addEventListener('click', () => {
      const open = toggle.getAttribute('aria-expanded') === 'false';
      setExpanded(branch, open);
      if (!search.value.trim()) {
        if (open) expanded.add(parent);
        else expanded.delete(parent);
      }
    });
    only.addEventListener('click', () => {
      draft.add(parent);
      for (const child of organizations[parent]) draft.delete(child);
      synchronizeOptions();
    });
  }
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
    } else if (target.dataset.organization) {
      const name = target.dataset.organization;
      for (const member of [name, ...(organizations[name] ?? [])]) {
        if (target.checked) draft.add(member);
        else draft.delete(member);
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

  function showSummary(active) {
    if (!panel.hidden) setOpen(false);
    details.style.display = active ? 'none' : '';
    summary.style.display = active ? '' : 'none';
    if (active) currency.before(controls);
    else toolbarButton.before(controls);
    calculationActions.style.display = active ? 'none' : 'inline-block';
    next.hidden = active;
    previous.hidden = !active;
    submit.hidden = !active;
    calculationStep.classList.toggle('ant-steps-item-process', !active);
    calculationStep.classList.toggle('ant-steps-item-active', !active);
    calculationStep.classList.toggle('ant-steps-item-finish', active);
    calculationStep.querySelector('.ant-steps-icon').textContent = active ? '✓' : '1';
    summaryStep.classList.toggle('ant-steps-item-wait', !active);
    summaryStep.classList.toggle('ant-steps-item-process', active);
    summaryStep.classList.toggle('ant-steps-item-active', active);
    calculationStep.querySelector('[role="button"]').setAttribute('aria-current', active ? 'false' : 'step');
    summaryStep.querySelector('[role="button"]').setAttribute('aria-current', active ? 'step' : 'false');
  }

  next.addEventListener('click', () => showSummary(true));
  previous.addEventListener('click', () => showSummary(false));
  [calculationStep, summaryStep].forEach((step, index) => {
    const button = step.querySelector('[role="button"]');
    button.addEventListener('click', () => showSummary(index === 1));
    button.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        showSummary(index === 1);
      }
    });
  });

  exportButton.addEventListener('click', () => {
    const headers = [...summaryTable.querySelectorAll('thead th:not(.ant-table-cell-scrollbar)')];
    const totals = summaryTable.querySelector('tfoot tr');
    const includedRows = rows(summaryTable).filter((row) => !row.hidden);
    const records = [headers, ...[totals, ...includedRows].map((row) => [...row.cells].slice(0, headers.length))];
    const csv = records.map((record) => record.map((field) =>
      '"' + field.textContent.trim().replaceAll('"', '""') + '"').join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = '预算汇总.csv';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  function render() {
    const laborRows = filterRows(labor, (row) => cell(row, 1), true);
    const nonLaborRows = filterRows(nonLabor, (row) => cell(row, 3) || cell(row, 2), true);
    filterRows(bonus, (row) => cell(row, 0), false);
    const summaryRows = filterRows(summaryTable, (row) => cell(row, 3) || cell(row, 2), true);
    updateTotals(labor, laborRows, 1, 2, 13, '万');
    updateTotals(nonLabor, nonLaborRows, 2, 4, 6);
    updateTotals(summaryTable, summaryRows, 4, 4, 19, '万');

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
  showSummary(false);
})();
