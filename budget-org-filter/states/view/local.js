(() => {
  for (const container of document.querySelectorAll('.ant-table-container')) {
    const header = container.querySelector(':scope > .ant-table-header');
    const body = container.querySelector(':scope > .ant-table-body');
    const headerTable = header?.querySelector('table');
    const bodyTable = body?.querySelector('table');
    if (!headerTable || !bodyTable) continue;

    const headerGroup = headerTable.querySelector(':scope > colgroup');
    const bodyCols = [...bodyTable.querySelectorAll(':scope > colgroup > col')];
    if (!bodyCols.length || !headerGroup) continue;
    if (!headerGroup.children.length) {
      headerGroup.append(...bodyCols.map((col) => col.cloneNode(false)));
      if (headerTable.querySelector('thead .ant-table-cell-scrollbar')) {
        headerGroup.append(document.createElement('col'));
      }
    }
    const headerCols = [...headerGroup.children];
    const hasGutter = headerCols.length === bodyCols.length + 1;
    if (!hasGutter && headerCols.length !== bodyCols.length) continue;

    const syncColumns = () => {
      const width = bodyTable.getBoundingClientRect().width;
      if (!width) return;
      const widths = bodyCols.map((col) => col.getBoundingClientRect().width);
      const gutter = hasGutter ? body.offsetWidth - body.clientWidth : 0;
      headerTable.style.width = `${width + gutter}px`;
      headerTable.style.minWidth = '0';
      widths.forEach((colWidth, index) => {
        headerCols[index].style.width = `${colWidth}px`;
      });
      if (hasGutter) headerCols[bodyCols.length].style.width = `${gutter}px`;
      header.scrollLeft = body.scrollLeft;
      headerTable.style.removeProperty('visibility');
    };
    syncColumns();
    const observer = new ResizeObserver(syncColumns);
    observer.observe(body);
    observer.observe(bodyTable);
    body.addEventListener('scroll', () => { header.scrollLeft = body.scrollLeft; }, { passive: true });
  }

  for (const node of document.querySelectorAll(
    '.ant-pagination-item:not(.ant-pagination-item-active), .ant-pagination-next, ' +
    '.ant-pagination-jump-next, .ant-pagination-jump-prev'
  )) {
    node.setAttribute('title', '本地版仅保存原页面第一页');
    node.setAttribute('aria-disabled', 'true');
    node.removeAttribute('tabindex');
    for (const button of node.querySelectorAll('button')) button.disabled = true;
    node.style.opacity = '0.45';
    node.style.pointerEvents = 'none';
  }
  for (const input of document.querySelectorAll('.ant-pagination-options input')) input.disabled = true;
})();
