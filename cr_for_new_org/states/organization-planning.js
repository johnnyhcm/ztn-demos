(() => {
  const { tree, organizations } = window.organizationViews;
  const split = document.querySelector('.plan-split');
  const initialWorkspace = split.querySelector('.plan-workspace');
  const initialName = initialWorkspace.querySelector('.dept-heading h2').textContent.trim();
  const rootId = 'hqu';
  const parentId = 'new';
  const childId = 'new-child';
  let selected = organizations.find(({ name }) => name === initialName)?.id || rootId;
  let tab = initialWorkspace.querySelector('.ant-tabs-tab-active [id$="-people"]')
    ? 'people' : 'establishment';
  let workspace = initialWorkspace;
  let rootExpanded = true;
  let parentExpanded = selected === childId;
  const tableObserver = new ResizeObserver(() => syncTableColumns());

  split.querySelector('.org-panel-tree').outerHTML = tree;
  const treeElement = split.querySelector('.org-panel-tree');
  const nodes = new Map(organizations.map(({ id, name }) => {
    const label = [...treeElement.querySelectorAll('.org-node-title > :first-child')]
      .find((element) => element.textContent.trim() === name);
    const wrapper = label.closest('.ant-tree-node-content-wrapper');
    wrapper.dataset.organization = id;
    wrapper.tabIndex = 0;
    wrapper.setAttribute('role', 'treeitem');
    return [id, { wrapper, row: wrapper.closest('.ant-tree-treenode') }];
  }));

  function updateTree() {
    for (const [id, { wrapper, row }] of nodes) {
      const active = id === selected;
      row.classList.toggle('ant-tree-treenode-selected', active);
      wrapper.classList.toggle('ant-tree-node-selected', active);
      wrapper.setAttribute('aria-selected', active);
      row.style.display = id === rootId || (rootExpanded && (id !== childId || parentExpanded))
        ? '' : 'none';
    }
    for (const [id, expanded] of [[rootId, rootExpanded], [parentId, parentExpanded]]) {
      const { row, wrapper } = nodes.get(id);
      const switcher = row.querySelector('.ant-tree-switcher');
      switcher.dataset.branch = id;
      switcher.classList.toggle('ant-tree-switcher_open', expanded);
      switcher.classList.toggle('ant-tree-switcher_close', !expanded);
      row.classList.toggle('ant-tree-treenode-switcher-open', expanded);
      row.classList.toggle('ant-tree-treenode-switcher-close', !expanded);
      wrapper.setAttribute('aria-expanded', expanded);
    }
  }

  function syncTableColumns() {
    for (const container of workspace.querySelectorAll('.ant-table-container')) {
      const header = container.querySelector(':scope > .ant-table-header');
      const body = container.querySelector(':scope > .ant-table-body');
      const headerTable = header?.querySelector('table');
      const bodyTable = body?.querySelector('table');
      const width = bodyTable?.getBoundingClientRect().width;
      if (!headerTable || !width) continue;

      const headerCols = [...headerTable.querySelectorAll(':scope > colgroup > col')];
      const bodyCols = [...bodyTable.querySelectorAll(':scope > colgroup > col')];
      const hasGutter = headerCols.length === bodyCols.length + 1;
      if (!bodyCols.length || (!hasGutter && headerCols.length !== bodyCols.length)) continue;

      const gutter = hasGutter ? body.offsetWidth - body.clientWidth : 0;
      const widths = bodyCols.map((column) => column.getBoundingClientRect().width);
      headerTable.style.width = `${width + gutter}px`;
      headerTable.style.minWidth = '0';
      widths.forEach((columnWidth, index) => {
        headerCols[index].style.width = `${columnWidth}px`;
      });
      if (hasGutter) headerCols[bodyCols.length].style.width = `${gutter}px`;
      header.scrollLeft = body.scrollLeft;
    }
  }

  function renderWorkspace(focusTab = false) {
    tableObserver.disconnect();
    const view = organizations.find(({ id }) => id === selected);
    workspace.outerHTML = view[tab];
    workspace = split.querySelector('.plan-workspace');

    const unsupported = new Set([
      '导入', '拉取最新员工及编制', '新增编制', '批量编辑编制',
      '批量停用', '批量人员调整', '批量移出人员'
    ]);
    for (const button of workspace.querySelectorAll('button')) {
      if (unsupported.has(button.textContent.trim())) button.disabled = true;
    }
    for (const item of workspace.querySelectorAll(
      '.ant-pagination-item:not(.ant-pagination-item-active), .ant-pagination-next, ' +
      '.ant-pagination-jump-next, .ant-pagination-jump-prev'
    )) {
      item.title = '本地版仅保存原页面第一页';
      item.setAttribute('aria-disabled', 'true');
      item.removeAttribute('tabindex');
      item.style.pointerEvents = 'none';
      for (const button of item.querySelectorAll('button')) button.disabled = true;
    }
    for (const control of workspace.querySelectorAll('.ant-pagination-options input')) {
      control.disabled = true;
    }
    for (const body of workspace.querySelectorAll('.ant-table-body')) {
      tableObserver.observe(body);
      body.addEventListener('scroll', () => {
        const header = body.previousElementSibling;
        if (header?.classList.contains('ant-table-header')) header.scrollLeft = body.scrollLeft;
      }, { passive: true });
    }
    syncTableColumns();
    if (focusTab) workspace.querySelector('.ant-tabs-tab-active [role="tab"]')?.focus();
  }

  function selectOrganization(id) {
    if (id === selected) return;
    selected = id;
    updateTree();
    renderWorkspace();
  }

  treeElement.addEventListener('click', (event) => {
    const switcher = event.target.closest('[data-branch]');
    if (switcher) {
      if (switcher.dataset.branch === rootId) rootExpanded = !rootExpanded;
      else parentExpanded = !parentExpanded;
      updateTree();
      return;
    }
    const node = event.target.closest('[data-organization]');
    if (node) selectOrganization(node.dataset.organization);
  });

  treeElement.addEventListener('keydown', (event) => {
    const node = event.target.closest('[data-organization]');
    if (!node) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      selectOrganization(node.dataset.organization);
    }
    if ((event.key === 'ArrowLeft' || event.key === 'ArrowRight') && node.hasAttribute('aria-expanded')) {
      event.preventDefault();
      if (node.dataset.organization === rootId) rootExpanded = event.key === 'ArrowRight';
      else parentExpanded = event.key === 'ArrowRight';
      updateTree();
    }
  });

  split.addEventListener('click', (event) => {
    const clickedTab = event.target.closest('.plan-workspace .ant-tabs-tab');
    if (!clickedTab) return;
    const next = clickedTab.querySelector('[id$="-people"]') ? 'people' : 'establishment';
    if (tab === next) return;
    tab = next;
    renderWorkspace(true);
  });

  updateTree();
  renderWorkspace();
})();
