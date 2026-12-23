(() => {
  const views = window.organizationViews;
  if (!views || views.organizations.some(({ name }) => name === '新增组织 3')) return;

  const source = views.organizations.find(({ name }) => name === '新增组织');
  if (!source) return;
  const secondOrganizationName = '新增组织 2';
  const emptyOrganizationName = '新增组织 3';

  const definitions = [
    {
      code: '202612110001', job: '产品运营主管', family: '职能族', jobClass: '产品运营类',
      level: 'P3-1', overseas: '国内', location: '中国/广东省/深圳市', costType: '职能',
      abc: 'A', collar: '白领'
    },
    {
      code: '202612110002', job: '产品运营主管', family: '职能族', jobClass: '产品运营类',
      level: 'P3-1', overseas: '国内', location: '中国/广东省/深圳市', costType: '职能',
      abc: 'A', collar: '白领'
    },
    {
      code: '202612110003', job: '人力资源业务伙伴', family: '职能族', jobClass: '人力资源类',
      level: 'P3-2', overseas: '国内', location: '中国/四川省/成都市', costType: '职能',
      abc: 'B', collar: '白领'
    },
    {
      code: '202612110004', job: '后端开发工程师', family: '研发族', jobClass: '后端开发类',
      level: 'P4-1', overseas: '海外', location: '非中国/日本/东京', costType: '研发',
      abc: 'B', collar: '白领'
    },
    {
      code: '202612110005', job: '产品经理', family: '产品族', jobClass: '产品管理类',
      level: 'P4-2', overseas: '海外', location: '非中国/德国/慕尼黑', costType: '产品',
      abc: 'A', collar: '白领'
    }
  ];

  function parse(html) {
    const template = document.createElement('template');
    template.innerHTML = html;
    return template;
  }

  function renameView(html, name, count) {
    const template = parse(html);
    const section = template.content.firstElementChild;
    section.querySelector('.dept-heading h2').textContent = name;
    section.querySelector('.dept-heading-count').textContent = `在职 0 · 空编 ${count}`;
    const establishmentTab = section.querySelector('[id$="-tab-establishment"]');
    if (establishmentTab) establishmentTab.textContent = `编制列表(${count})`;
    for (const total of section.querySelectorAll('.ant-pagination-total-text')) {
      total.textContent = `共${count}条数据`;
    }
    return { template, section };
  }

  function findTemplateRow(section, overseas) {
    return [...section.querySelectorAll('.table-main .ant-table-body tbody tr[data-row-key]')]
      .find((row) => row.querySelector(':scope > td:nth-child(14)')?.textContent.trim() === overseas);
  }

  function setCell(row, index, value) {
    const cell = row.querySelector(`:scope > td:nth-child(${index + 1})`);
    if (cell) cell.textContent = value;
  }

  function applyDefinition(row, organizationName, definition) {
    row.dataset.rowKey = definition.code;
    const codeLink = row.querySelector(':scope > td:nth-child(2) a');
    if (codeLink) codeLink.textContent = definition.code;
    const values = {
      2: organizationName,
      3: definition.job,
      4: definition.family,
      5: definition.jobClass,
      6: definition.level,
      7: '空编',
      8: '--',
      9: '--',
      10: '--',
      11: '--',
      12: '2026-12-31',
      13: definition.overseas,
      14: definition.location,
      15: definition.costType,
      16: definition.abc,
      17: '正式编制',
      18: '--',
      19: 'HQU-100%',
      20: definition.collar
    };
    for (const [index, value] of Object.entries(values)) setCell(row, Number(index), value);
  }

  const sourceTemplate = parse(source.establishment);
  const sourceSection = sourceTemplate.content.firstElementChild;
  const sourceDomesticRow = findTemplateRow(sourceSection, '国内');
  if (sourceDomesticRow) setCell(sourceDomesticRow, 14, '中国/北京市/北京市');
  source.establishment = sourceSection.outerHTML;

  const establishment = renameView(source.establishment, secondOrganizationName, definitions.length);
  const domesticTemplate = findTemplateRow(establishment.section, '国内');
  const overseasTemplate = findTemplateRow(establishment.section, '海外');
  const body = domesticTemplate?.parentElement;
  if (!domesticTemplate || !overseasTemplate || !body) return;

  for (const row of body.querySelectorAll('tr[data-row-key]')) row.remove();
  for (const definition of definitions) {
    const row = definition.overseas === '海外'
      ? overseasTemplate.cloneNode(true)
      : domesticTemplate.cloneNode(true);
    applyDefinition(row, secondOrganizationName, definition);
    body.append(row);
  }

  const people = renameView(source.people, secondOrganizationName, definitions.length);
  const orgView = {
    id: 'new-2',
    name: secondOrganizationName,
    establishment: establishment.template.innerHTML,
    people: people.template.innerHTML
  };

  const emptyEstablishment = renameView(source.establishment, emptyOrganizationName, 0);
  for (const row of emptyEstablishment.section.querySelectorAll(
    '.table-main .ant-table-body tbody tr[data-row-key]'
  )) row.remove();
  const emptyBody = emptyEstablishment.section.querySelector('.table-main .ant-table-body tbody');
  const emptyPlaceholder = parse(source.people).content.querySelector('.ant-table-placeholder');
  if (emptyBody && emptyPlaceholder) {
    const placeholder = emptyPlaceholder.cloneNode(true);
    placeholder.querySelector('td')?.setAttribute('colspan', '22');
    emptyBody.append(placeholder);
  }
  const emptyPeople = renameView(source.people, emptyOrganizationName, 0);
  const emptyOrgView = {
    id: 'new-3',
    name: emptyOrganizationName,
    establishment: emptyEstablishment.template.innerHTML,
    people: emptyPeople.template.innerHTML
  };

  const sourceIndex = views.organizations.findIndex(({ id }) => id === 'new');
  views.organizations.splice(sourceIndex + 2, 0, orgView, emptyOrgView);

  const tree = parse(views.tree);
  const treeRows = [...tree.content.querySelectorAll('.ant-tree-treenode')];
  const sourceRow = treeRows.find((row) =>
    row.querySelector('.org-node-title > :first-child')?.textContent.trim() === '新增组织');
  const childRow = treeRows.find((row) =>
    row.querySelector('.org-node-title > :first-child')?.textContent.trim() === '新增四级组织');
  if (sourceRow && childRow) {
    let insertionPoint = childRow;
    for (const name of [secondOrganizationName, emptyOrganizationName]) {
      const row = sourceRow.cloneNode(true);
      row.classList.remove('ant-tree-treenode-selected', 'ant-tree-treenode-leaf-last');
      const label = row.querySelector('.org-node-title > :first-child');
      if (label) label.textContent = name;
      const wrapper = row.querySelector('.ant-tree-node-content-wrapper');
      wrapper?.classList.remove('ant-tree-node-selected');
      wrapper?.removeAttribute('aria-expanded');
      const switcher = row.querySelector('.ant-tree-switcher');
      if (switcher) {
        switcher.className = 'ant-tree-switcher ant-tree-switcher-noop';
        switcher.replaceChildren();
      }
      insertionPoint.after(row);
      insertionPoint = row;
    }
  }
  // 已有部门随上级划入新增组织，保留原组织身份。
  let previous = childRow;
  for (const [id, name, depth] of [['moved', '应用研发部', 4], ['moved-team', '平台研发组', 5]]) {
    const row = childRow.cloneNode(true);
    row.querySelector('.org-node-title').textContent = '';
    const title = row.querySelector('.org-node-title');
    title.append(document.createElement('span'));
    title.firstChild.textContent = name;
    if (depth === 4) row.querySelector('.ant-tree-switcher').replaceWith(sourceRow.querySelector('.ant-tree-switcher').cloneNode(true));
    else row.querySelector('.ant-tree-indent').append(row.querySelector('.ant-tree-indent-unit').cloneNode());
    previous.after(row);
    previous = row;
    const view = { id, name };
    for (const field of ['establishment', 'people']) {
      const page = renameView(emptyOrgView[field], name, 0);
      page.section.querySelector('.dept-heading .ant-tag')?.remove();
      view[field] = page.template.innerHTML;
    }
    views.organizations.splice(sourceIndex + depth - 2, 0, view);
  }
  views.tree = tree.innerHTML;
  const parents = { 'new-child': 'new', moved: 'new', 'moved-team': 'moved' };
  for (const org of views.organizations) {
    org.parentId = org.id === 'hqu' ? null : parents[org.id] || 'hqu';
    org.isNew = ['new', 'new-child', 'new-2', 'new-3'].includes(org.id);
  }
})();
