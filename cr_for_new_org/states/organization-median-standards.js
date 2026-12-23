(() => {
  const fields = {
    domestic: {
      dimensions: ['城市级别', '职级', '职族', '职类'],
      salary: ['目标年收中位值', '绩效工资占比', '标准奖金月数', '基本工资', '岗位工资', '绩效工资', '月薪标准', '年终奖基数']
    },
    overseas: {
      dimensions: ['国家', '地区', '职级', '职族', '职类'],
      salary: ['计薪币种', '目标年收中位值', '基本工资', '绩效工资', '月薪标准', '年终奖基数', '度假金', '圣诞金']
    }
  };
  const classes = { '研发族': ['后端开发类', '测试类', '前端开发类'], '职能族': ['产品运营类', '人力资源类'], '产品族': ['产品管理类'] };
  const regions = { '中国': ['北京', '上海', '福建'], '日本': ['东京', '大阪'], '德国': ['巴伐利亚州/慕尼黑', '柏林'], '美国': ['加利福尼亚州', '纽约州'], '英国': ['伦敦'], '法国': ['巴黎'] };
  const levels = ['P2-1', 'P3-1', 'P3-2', 'P4-1', 'P4-2', 'P5-1', 'P6-1', 'M1'];
  const layouts = {};
  const currencies = { USD: '美元', EUR: '欧元', JPY: '日元', GBP: '英镑', CNY: '人民币', CAD: '加拿大元', AUD: '澳大利亚元' };
  const currencyLabel = code => currencies[code] ? `${currencies[code]}(${code})` : code;
  const icons = {
    search: '<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
    reset: '<path d="M3 11a9 9 0 1 1 3 8M3 4v7h7"/>',
    filter: '<path d="M2 4h20l-8 9v7l-4 1v-8z"/>',
    save: '<path d="M3 3h15l3 3v15H3zM7 3v6h10V3M7 21v-8h10v8"/>',
    controls: '<path d="M4 3v18M12 3v18M20 3v18M1 9h6M9 15h6M17 7h6"/>',
    add: '<path d="M12 5v14M5 12h14"/>',
    import: '<path d="M12 16V3m-5 5 5-5 5 5M4 16v4h16v-4"/>',
    export: '<path d="M12 3v13m-5-5 5 5 5-5M4 16v4h16v-4"/>',
    settings: '<path d="M12.2 2h-.4a2 2 0 0 0-2 2v.2a2 2 0 0 1-1 1.7l-.4.2a2 2 0 0 1-2 0l-.2-.1a2 2 0 0 0-2.7.7l-.2.4a2 2 0 0 0 .7 2.7l.2.1a2 2 0 0 1 1 1.7v.5a2 2 0 0 1-1 1.7l-.2.1a2 2 0 0 0-.7 2.7l.2.4a2 2 0 0 0 2.7.7l.2-.1a2 2 0 0 1 2 0l.4.2a2 2 0 0 1 1 1.7v.2a2 2 0 0 0 2 2h.4a2 2 0 0 0 2-2v-.2a2 2 0 0 1 1-1.7l.4-.2a2 2 0 0 1 2 0l.2.1a2 2 0 0 0 2.7-.7l.2-.4a2 2 0 0 0-.7-2.7l-.2-.1a2 2 0 0 1-1-1.7v-.5a2 2 0 0 1 1-1.7l.2-.1a2 2 0 0 0 .7-2.7l-.2-.4a2 2 0 0 0-2.7-.7l-.2.1a2 2 0 0 1-2 0l-.4-.2a2 2 0 0 1-1-1.7V4a2 2 0 0 0-2-2Z"/><circle cx="12" cy="12" r="3"/>',
    edit: '<path d="m16 4 4 4M4 20l4.6-1 11-11a2.8 2.8 0 0 0-4-4l-11 11L4 20Z"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 4H6a2 2 0 0 0-2 2v10"/>',
    delete: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5m4-5v5"/>',
    inbox: '<path d="m5 4-3 8v7h20v-7l-3-8H5Z"/><path d="M2 12h6l2 3h4l2-3h6"/>'
  };

  function icon(name) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true">' + icons[name] + '</svg>';
  }

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (char) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[char]);
  }

  function combinationKey(record, dimensions) {
    return JSON.stringify([record.orgId, ...dimensions.map(field => record[field] || '')]);
  }

  function validate(record, schema, combinations) {
    for (const field of schema.dimensions.filter(name => name !== '地区')) {
      if (!record[field]) return '请填写' + field;
    }
    if (schema.dimensions.includes('城市级别') && !['一线', '非一线'].includes(record['城市级别'])) {
      return '城市级别须为「一线」或「非一线」';
    }
    if (combinations.has(combinationKey(record, schema.dimensions))) return '此维度组合已存在';
    for (const field of schema.salary) {
      const value = record[field];
      if (field === '计薪币种') {
        if (!/^[a-z]{3}$/i.test(value)) return '请填写三位计薪币种代码，如 USD';
        record[field] = value.toUpperCase();
      } else {
        const precision = field === '标准奖金月数' ? 1 : 2;
        if (!/^\d+(?:\.\d+)?$/.test(value) || (value.split('.')[1]?.length || 0) > precision) {
          return field + '须为非负数，最多' + precision + '位小数';
        }
        if (schema === fields.overseas && value.split('.')[0].length > 19) return field + '整数部分最多19位';
      }
    }
    return '';
  }

  function openDialog(title, body, opener, submit, { confirmLabel = '确定', cancelLabel = '取消', danger = false, importing = false } = {}) {
    const dialog = document.createElement('dialog');
    dialog.className = 'median-dialog' + (importing ? ' median-import-dialog' : '');
    dialog.setAttribute('aria-labelledby', 'median-dialog-title');
    dialog.innerHTML = '<form><header><h3 id="median-dialog-title">' + title + '</h3>'
      + '<button type="button" class="median-close" aria-label="关闭">×</button></header>'
      + '<div class="median-dialog-body">' + body + '<p class="median-error" role="alert" hidden></p></div>'
      + '<footer><button type="button" class="median-action median-cancel">' + cancelLabel + '</button>'
      + '<button type="submit" class="median-action ' + (danger ? 'median-danger-primary' : 'median-primary')
      + '"' + (submit ? '' : ' disabled') + '>' + confirmLabel + '</button></footer></form>';
    const form = dialog.querySelector('form');
    const error = dialog.querySelector('.median-error');
    const confirm = form.querySelector('[type=submit]');
    const close = dialog.querySelector('.median-close');
    if (danger) {
      dialog.classList.add('median-delete-dialog');
      dialog.querySelector('.median-dialog-body p').id = 'median-delete-message';
      dialog.setAttribute('aria-describedby', 'median-delete-message');
      close.remove();
      confirm.autofocus = true;
    } else {
      close.onclick = () => dialog.close();
    }
    dialog.querySelector('.median-cancel').onclick = () => dialog.close();
    dialog.addEventListener('close', () => {
      dialog.remove();
      if (opener.isConnected) opener.focus();
    }, { once: true });
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!submit) return;
      error.hidden = true;
      confirm.disabled = true;
      try {
        const commit = await submit(new FormData(form));
        if (!dialog.open) return;
        dialog.close();
        commit();
      } catch (failure) {
        error.textContent = failure.message;
        error.hidden = false;
      } finally {
        confirm.disabled = false;
      }
    });
    document.body.append(dialog);
    dialog.showModal();
    return dialog;
  }

  function options(values, current, placeholder = '请选择', display = item => item) {
    const items = new Set(values);
    if (current) items.add(current);
    return '<option value="">' + placeholder + '</option>' + [...items].map(item =>
      '<option value="' + escapeHtml(item) + '"' + (item === current ? ' selected' : '') + '>' + escapeHtml(display(item)) + '</option>').join('');
  }

  function departmentPicker(paths, eligible, current, editing, filtering = false) {
    const picker = document.createElement('div');
    picker.className = 'median-org-picker';
    picker.innerHTML = (filtering ? '<span>部门</span>' : '<span><span class="median-required">* </span>部门</span>')
      + '<input type="hidden" name="orgId"><button type="button" aria-label="部门" aria-expanded="false"></button>'
      + '<div class="median-org-menu" hidden></div>';
    const button = picker.querySelector('button');
    const menu = picker.querySelector('.median-org-menu');
    const input = picker.querySelector('input');
    const selectable = new Set(eligible.map(([id]) => id));
    const visible = new Set(eligible.flatMap(([, path]) => path.map(node => node.id)));
    function toggle(open) {
      menu.hidden = !open;
      button.setAttribute('aria-expanded', open);
    }
    function choose(id) {
      const path = paths.get(id);
      input.value = id || '';
      button.classList.toggle('is-empty', !id);
      input.dispatchEvent(new Event('change', { bubbles: true }));
      button.textContent = path?.at(-1).name || '请选择部门';
      button.title = path?.map(node => node.name).join(' / ') || '';
      toggle(false);
    }
    function addChildren(parentId, parent) {
      for (const [id, path] of paths) {
        const node = path.at(-1);
        if (node.parentId !== parentId || !visible.has(id)) continue;
        const branch = document.createElement('details');
        branch.open = true;
        const summary = document.createElement('summary');
        const item = document.createElement('button');
        item.type = 'button';
        item.textContent = node.name;
        item.disabled = !selectable.has(id);
        item.onclick = event => {
          event.preventDefault();
          choose(id);
          button.focus();
        };
        summary.append(item);
        branch.append(summary);
        addChildren(id, branch);
        parent.append(branch.children.length > 1 ? branch : item);
      }
    }
    choose(selectable.has(current) || editing ? current : '');
    if (filtering) {
      const clear = document.createElement('button');
      clear.type = 'button';
      clear.textContent = '全部部门';
      clear.onclick = () => choose('');
      menu.append(clear);
      picker.setDepartment = choose;
    }
    button.disabled = editing;
    if (!editing) addChildren(null, menu);
    button.onclick = () => toggle(menu.hidden);
    picker.onfocusout = event => {
      if (!picker.contains(event.relatedTarget)) toggle(false);
    };
    picker.onkeydown = event => {
      if (event.key === 'Escape' && !menu.hidden) {
        event.preventDefault();
        toggle(false);
        button.focus();
      }
    };
    return picker;
  }

  function openEditor({ schema, label, paths, allowed, type, records, opener, update, mode, index }) {
    const current = records[index] || {};
    const editing = mode === 'edit';
    const domestic = type === 'domestic';
    const eligible = [...paths].filter(([id]) => allowed(type, id));
    const root = eligible[0]?.[1][0]?.name;
    const entries = domestic ? [] : eligible.map(([id, path]) => {
      const name = path.at(-1).name;
      return '<option value="' + escapeHtml(id) + '"' + (id === current.orgId ? ' selected' : '') + '>' + escapeHtml(name) + '</option>';
    });
    const choices = {
      '城市级别': ['一线', '非一线'], '国家': Object.keys(regions), '地区': regions[current['国家']] || [],
      '职级': levels, '职族': Object.keys(classes), '职类': classes[current['职族']] || [],
      '计薪币种': Object.keys(currencies)
    };
    function field(name, control) {
      const mark = name === '地区' ? '' : '<span class="median-required">* </span>';
      return '<label><span>' + mark + name + '</span>' + control + '</label>';
    }
    const locked = editing ? ' disabled' : '';
    const parent = domestic ? '' : field('二级部门', '<select name="parent" required' + locked + '>' + options(root ? [root] : [], current.orgId ? root : '') + '</select>');
    const org = domestic ? '<div data-picker></div>' : field('三级部门', '<select name="orgId" required' + locked + '><option value="">请选择</option>' + entries.join('') + '</select>');
    const inputs = [...schema.dimensions, ...schema.salary].map(name => {
      const attrs = ' name="' + name + '"' + (name === '地区' ? '' : ' required');
      if (choices[name]) {
        const disabled = (editing && schema.dimensions.includes(name)) || !choices[name].length;
        let placeholder = '请选择';
        if (name === '地区' && !current['国家']) placeholder = '请先选择国家';
        if (name === '职类' && !current['职族']) placeholder = '--';
        return field(name, '<select' + attrs + (disabled ? ' disabled' : '') + '>' + options(choices[name], current[name], placeholder, name === '计薪币种' ? currencyLabel : undefined) + '</select>');
      }
      const percent = name === '绩效工资占比' ? '<span class="median-percent">%</span>' : '';
      return field(name, '<input type="number" min="0" step="' + (name === '标准奖金月数' ? '0.1' : '0.01') + '"' + attrs
        + ' value="' + escapeHtml(current[name]) + '">' + percent);
    });
    const title = {add:'新建', copy:'复制', edit:'编辑'}[mode] + label + '薪酬中位值';
    const dialog = openDialog(title, '<div class="median-fields">' + parent + org + inputs.join('') + '</div>', opener, form => {
      const record = Object.fromEntries(form);
      if (editing) {
        record.orgId = current.orgId;
        for (const key of schema.dimensions) record[key] = current[key];
      }
      if (!allowed(type, record.orgId)) throw new Error('请选择当前任务范围内可维护的部门');
      const combinations = new Set(records.filter(row => !editing || row !== current).map(row => combinationKey(row, schema.dimensions)));
      const error = validate(record, schema, combinations);
      if (error) throw new Error(error);
      record['最后更新时间'] = new Date().toLocaleString('sv-SE');
      return () => {
        if (editing) Object.assign(current, record);
        else records.push(record);
        update(editing ? '中位值已更新' : '中位值已新增', !editing);
      };
    });
    if (domestic) dialog.querySelector('[data-picker]').replaceWith(departmentPicker(paths, eligible, current.orgId, editing));
    dialog.classList.add('median-editor');
    const editor = dialog.querySelector('form');
    editor.noValidate = true;
    const controls = editor.elements;
    function check(control) {
      const wrapper = control.closest('label, .median-org-picker');
      const visible = control.type === 'hidden' ? wrapper.querySelector('button') : control;
      let message = '';
      if (!control.value && (control.required || control.name === 'orgId')) message = '必填项不能为空';
      if (control.validity.rangeUnderflow) message = '请输入非负数';
      if (control.validity.stepMismatch) message = control.step === '0.1' ? '最多保留1位小数' : '最多保留2位小数';
      if (control.validity.badInput) message = '请输入有效数字';
      wrapper.querySelector('.median-hint')?.remove();
      visible.setAttribute('aria-invalid', String(!!message));
      if (!message) return;
      const hint = document.createElement('span');
      hint.className = 'median-hint';
      hint.setAttribute('role', 'alert');
      hint.textContent = message;
      wrapper.append(hint);
      return visible;
    }
    editor.addEventListener('submit', event => {
      const invalid = [...editor.querySelectorAll('.median-fields [name]')].map(check).find(Boolean);
      if (invalid) {
        event.preventDefault();
        event.stopImmediatePropagation();
        invalid.focus();
      }
    }, true);
    editor.addEventListener('input', event => {
      if (event.target.name) check(event.target);
      editor.querySelector('.median-error').hidden = true;
    });
    controls.orgId.onchange = () => check(controls.orgId);
    if (!domestic && !editing) {
      controls.orgId.disabled = !controls.parent.value;
      controls.parent.onchange = () => {
        controls.orgId.value = '';
        controls.orgId.disabled = !controls.parent.value;
      };
    }
    function link(parent, child, dictionary) {
      controls[parent].onchange = () => {
        const values = dictionary[controls[parent].value] || [];
        const empty = child === '地区' ? '请先选择国家' : '--';
        controls[child].innerHTML = options(values, '', values.length ? '请选择' : empty);
        controls[child].disabled = !values.length;
      };
    }
    link('职族', '职类', classes);
    if (!domestic) link('国家', '地区', regions);
  }

  function openImport(opener) {
    openDialog('导入', '<div class="median-import-fields">'
      + '<div class="median-file-picker">' + icon('inbox') + '<span>点击或拖动文件上传</span></div>'
      + '<span class="median-file-format">支持的文件格式：.xlsx, .xls</span>'
      + '<span class="median-download">请根据模板上传文件：下载模板.xlsx</span></div>',
    opener, null, { confirmLabel: '上传', cancelLabel: '关闭', importing: true });
  }

  function columnMinimum(column) {
    return { '部门全称': 248, '最后更新时间': 152, selection: 36, '序号': 46, '操作': 108 }[column] ?? Math.max(64, column.length * 12 + 28);
  }

  function mountColumnResize(table, layout) {
    let drag;
    function applyWidth(handle, width) {
      const column = handle.dataset.resizeColumn;
      const current = handle.closest('th').cellIndex;
      layout.widths[column] = Math.max(columnMinimum(column), Math.min(520, width));
      table.querySelectorAll('col')[current].style.width = layout.widths[column] + 'px';
      table.style.width = [...table.querySelectorAll('col')].reduce((sum, col) => sum + parseInt(col.style.width, 10), 0) + 'px';
    }
    table.addEventListener('pointerdown', (event) => {
      const handle = event.target.closest('[data-resize-column]');
      if (!handle || event.button !== 0) return;
      const width = handle.closest('th').getBoundingClientRect().width;
      drag = { handle, x: event.clientX, width, pointerId: event.pointerId };
      handle.setPointerCapture(event.pointerId);
      event.preventDefault();
    });
    table.addEventListener('pointermove', (event) => {
      if (!drag || drag.pointerId !== event.pointerId) return;
      const direction = drag.handle.dataset.resizeColumn === '操作' ? -1 : 1;
      applyWidth(drag.handle, drag.width + direction * (event.clientX - drag.x));
    });
    table.addEventListener('lostpointercapture', () => { drag = undefined; });
    table.addEventListener('keydown', (event) => {
      const handle = event.target.closest('[data-resize-column]');
      if (!handle || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      const direction = event.key === 'ArrowRight' ? 1 : -1;
      applyWidth(handle, handle.closest('th').getBoundingClientRect().width + direction * 8);
      event.preventDefault();
    });
  }

  window.renderOrganizationMedianStandards = (container, { type, paths, allowed, records, notify, save }) => {
    const schema = fields[type];
    const label = type === 'domestic' ? '国内' : '海外';
    const domestic = type === 'domestic';
    const departments = domestic ? ['部门全称'] : ['二级部门', '三级部门'];
    const layout = layouts[type] ??= {
      hidden: new Set(), widths: {}, index: true, bordered: false, presets: new Map(),
      columns: [...departments, ...schema.dimensions, ...schema.salary, '最后更新时间']
    };
    const columns = layout.columns;
    const area = domestic ? '<label>城市级别<select name="城市级别">' + options(['一线', '非一线']) + '</select></label>'
      : '<div class="median-area">国家/地区<details><summary>请选择</summary><div>'
        + Object.entries(regions).map(([country, places], i) => (i === 1 ? '<details><summary>非中国</summary>' : '') + `<details><summary><input type="checkbox" data-country="${country}">${country}</summary>`
          + places.map(place => `<label><input type="checkbox" name="area" value="${country}/${place}">${place}</label>`).join('') + '</details>').join('')
        + '</details></div></details></div>';
    const dictionaries = {职级:levels, 职类:Object.values(classes).flat(), 职族:Object.keys(classes)};
    const search = `<div class="median-query"><b>${icon('filter')}查询条件</b><select aria-label="查询方案"><option>标准方案</option></select>`
      + [['save','保存查询方案'],['settings','配置方案字段'],['delete','删除方案']].map(([key,text])=>`<button type="button" title="${text}" aria-label="${text}" data-preset="${key}" class="median-action">${icon(key)}</button>`).join('')
      + '</div><form class="median-filters"><div data-filter-org></div>' + area
      + Object.entries(dictionaries).map(([name,items]) => `<label${name==='职族'?' hidden':''}>${name}<input type="search" name="${name}" list="filter-${name}" placeholder="请输入关键字搜索"><datalist id="filter-${name}">${options(items)}</datalist></label>`).join('')
      + `<div class="median-query-actions"><button type="button" class="median-action" aria-expanded="false">${icon('controls')}<span>显示高级筛选</span></button>`
      + `<button class="median-action" type="reset">${icon('reset')}重置</button><button type="submit" class="median-action median-primary">${icon('search')}查询</button></div></form>`;
    const selected = new Set();
    const rowActions = [['edit', '编辑'], ['copy', '复制'], ['delete', '删除']];
    const toolbarButton = (action, caption) => '<button type="button" class="median-action median-primary" data-standard-action="'
      + action + '">' + icon(action) + caption + '</button>';
    container.innerHTML = search + '<div class="median-standards-toolbar"><div class="median-batch" hidden>'
      + '<span class="median-selected-count" role="status"></span>'
      + '<button type="button" class="median-action" data-standard-action="clear">取消选择</button>'
      + '<button type="button" class="median-action median-danger" data-standard-action="batch-delete">批量删除</button></div>'
      + '<div class="median-standard-controls">' + toolbarButton('add', '新增') + toolbarButton('import', '导入')
      + toolbarButton('export', '导出') + '<details class="median-column-settings">'
      + '<summary class="median-action median-settings-trigger" aria-label="列设置" title="列设置">' + icon('settings') + '</summary>'
      + '<div class="median-settings-menu"><div class="median-settings-options">'
      + '<label><input type="checkbox" data-column-option="all">列显示</label>'
      + '<label><input type="checkbox" data-column-option="index"' + (layout.index ? ' checked' : '') + '>序号列</label>'
      + '<label><input type="checkbox" data-column-option="bordered"' + (layout.bordered ? ' checked' : '') + '>边框</label></div>'
      + '<div class="median-settings-columns">' + columns.map((column) => '<label draggable="true"><span title="拖动排序">✥</span><input type="checkbox" data-column-name="'
        + column + '"' + (layout.hidden.has(column) ? '' : ' checked') + '>' + column + '</label>').join('')
      + '</div></div></details></div></div>'
      + '<div class="median-table-shell"><table class="median-table median-standards-table"></table></div><div class="median-pages"></div>';
    const table = container.querySelector('table');
    const settings = container.querySelector('.median-column-settings');
    let dragging;
    const order = settings.querySelector('.median-settings-columns');
    order.ondragstart = event => { dragging = event.target.closest('label'); };
    order.ondragover = event => event.preventDefault();
    order.ondrop = event => {
      event.preventDefault();
      const target = event.target.closest('label');
      if (!dragging || !target || target === dragging) return;
      if (dragging.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_FOLLOWING) target.after(dragging);
      else target.before(dragging);
      columns.splice(0, columns.length, ...Array.from(order.querySelectorAll('input'), el => el.dataset.columnName));
      update();
    };
    const summary = settings.querySelector('summary');
    const columnToggles = [...settings.querySelectorAll('[data-column-name]')];
    const allColumnsToggle = settings.querySelector('[data-column-option="all"]');
    const batch = container.querySelector('.median-batch');
    const count = batch.querySelector('.median-selected-count');
    const exportButton = container.querySelector('[data-standard-action="export"]');
    const visibleColumns = () => columns.filter((column) => !layout.hidden.has(column));
    const form = container.querySelector('.median-filters');
    const picker = departmentPicker(paths, [...paths].filter(([id])=>allowed(type,id)), '', false, true);
    form.querySelector('[data-filter-org]').replaceWith(picker);
    const advanced = form.querySelector('.median-query-actions button');
    const family = form.elements['职族'].closest('label');
    advanced.onclick = () => {
      family.hidden = !family.hidden;
      advanced.setAttribute('aria-expanded', String(!family.hidden));
      advanced.querySelector('span').textContent = family.hidden ? '显示高级筛选' : '隐藏高级筛选';
    };
    const areaMenu = form.querySelector('.median-area > details');
    function syncAreas() {
      if (!areaMenu) return;
      const labels = [];
      for (const parent of areaMenu.querySelectorAll('[data-country]')) {
        const children = [...parent.closest('details').querySelectorAll('[name=area]')];
        const active = children.filter(el=>el.checked);
        parent.checked = active.length === children.length;
        parent.indeterminate = active.length > 0 && !parent.checked;
        if (parent.checked) labels.push(parent.dataset.country);
        else labels.push(...active.map(el=>el.value));
      }
      areaMenu.firstElementChild.textContent = labels.join('、') || '请选择';
    }
    if (areaMenu) {
      areaMenu.onchange = event => {
        const input = event.target;
        if (input.dataset.country) input.closest('details').querySelectorAll('[name=area]').forEach(el=>{el.checked=input.checked;});
        syncAreas();
      };
      areaMenu.onfocusout = event => { if (!areaMenu.contains(event.relatedTarget)) areaMenu.open=false; };
    }
    const preset = container.querySelector('.median-query select');
    function refreshPresets(name='标准方案') {
      preset.replaceChildren(...['标准方案', ...layout.presets.keys()].map(key=>new Option(key,key)));
      preset.value = name;
      container.querySelector('[data-preset=delete]').disabled = !layout.presets.has(name);
    }
    refreshPresets();
    const filterNames = ['部门', domestic ? '城市级别' : '国家/地区', '职级', '职类', '职族'];
    const filterFields = [...form.children].slice(0, filterNames.length);
    let enabled = filterNames;
    function applyFields(names) {
      enabled = names;
      filterFields.forEach((field, i) => {
        const active = names.includes(filterNames[i]);
        if (field !== family || !active) field.hidden = !active;
        if (active) return;
        if (field === picker) picker.setDepartment('');
        else if (field.matches('.median-area')) {
          field.querySelectorAll('input').forEach(input => { input.checked = false; });
          syncAreas();
        } else field.querySelector('input,select').value = '';
      });
      advanced.hidden = !names.includes('职族');
      if (family.hidden) {
        advanced.setAttribute('aria-expanded','false');
        advanced.querySelector('span').textContent = '显示高级筛选';
      }
    }
    preset.onchange = () => {
      const name = preset.value;
      form.reset();
      refreshPresets(name);
      const saved = layout.presets.get(name);
      applyFields(saved?.fields || filterNames);
      for (const [key,text] of saved?.values || []) {
        if (key === 'orgId') picker.setDepartment(text);
        else if (key === 'area') [...form.querySelectorAll('[name=area]')].find(el=>el.value===text).checked=true;
        else form.elements[key].value=text;
      }
      if (family.hidden && form.elements['职族'].value) advanced.click();
      syncAreas();
      form.requestSubmit();
    };
    container.querySelectorAll('[data-preset]').forEach(button=>{
      button.onclick = () => {
        const mode=button.dataset.preset;
        const old=preset.value;
        if (mode === 'settings') {
          const fields = filterNames.map(name => `<label>${name}<input type="checkbox" role="switch" name="fields" value="${name}" ${enabled.includes(name)?'checked':''}></label>`);
          const config = openDialog(button.title, '<div class="median-field-config"><input type="search" placeholder="请输入"><output></output>' + fields.join('') + '</div>', button, data => {
            const names = data.getAll('fields');
            return () => {
              applyFields(names);
              form.requestSubmit();
            };
          }, {confirmLabel:'应用'});
          const list = config.querySelector('.median-field-config');
          list.oninput = () => {
            const term = list.querySelector('input').value.trim();
            list.querySelectorAll('label').forEach(label => { label.hidden = !label.textContent.includes(term); });
            list.querySelector('output').textContent = `已选中 ${list.querySelectorAll(':checked').length} 个字段`;
          };
          list.oninput();
          return;
        }
        if (mode==='delete') {
          openDialog('提示','<p>请确认是否删除该查询方案，删除后无法恢复。</p>',button,()=>()=>{
            layout.presets.delete(old);
            if (layout.defaultName === old) layout.defaultName = '';
            form.reset();
            applyFields(filterNames);
          },{danger:true,confirmLabel:'删除'});
          return;
        }
        const saved = layout.presets.get(old);
        const panel = openDialog(button.title,`<label class="median-preset-name">* 方案名称<input name="title" required maxlength="40" value="${escapeHtml(old)}"></label>
          <label class="median-preset-name">方案描述<textarea name="description" placeholder="请输入">${escapeHtml(saved?.description)}</textarea></label>
          <label><input type="checkbox" name="default" ${layout.defaultName===old?'checked':''}>设为默认方案</label>`,button,data=>{
          const name=data.get('title').trim();
          if (!name) throw new Error('必填项不能为空');
          if (name==='标准方案' || (layout.presets.has(name) && name!==old)) throw new Error('方案名称已存在');
          const again = panel.querySelector('[data-again]') === document.activeElement;
          return () => {
            layout.presets.set(name,{values:[...new FormData(form)], fields:enabled, description:data.get('description')});
            if (data.has('default')) layout.defaultName = name;
            else if (layout.defaultName === name) layout.defaultName = '';
            refreshPresets(name);
            notify('保存成功');
            if (again) {
              button.click();
              document.querySelector('.median-dialog[open] .median-preset-name input').value = '';
            }
          };
        }, {confirmLabel:'保存'});
        panel.querySelector('[type=submit]').insertAdjacentHTML('beforebegin','<button type="button" class="median-action" data-again>保存并新建</button>');
        panel.querySelector('[data-again]').onclick = () => panel.querySelector('form').requestSubmit();
      };
    });
    const value = (record, column) => {
      const path = paths.get(record.orgId) || [];
      if (column === '部门全称' || column === '部门') return path.map(node => node.name).join(' / ') || '超出维护范围';
      if (column === '二级部门') return path[0]?.name;
      if (column === '三级部门') return path.at(-1)?.name;
      if (column === '计薪币种') return currencyLabel(record[column]);
      if (column === '国家/地区') return [record['国家'], record['地区']].join('/');
      return record[column];
    };
    let criteria = [];
    let rows = [];
    let areas = [];
    let page = 1;
    let size = 20;
    let total = 0;
    const pages = container.querySelector('.median-pages');
    pages.onclick = event => {
      if (!event.target.dataset.page) return;
      page = Number(event.target.dataset.page);
      update();
    };
    pages.onchange = event => {
      if (event.target.tagName === 'SELECT') {
        size = Number(event.target.value);
        page = 1;
      } else page = Math.max(1, Math.floor(Number(event.target.value)) || 1);
      update();
    };
    form.onsubmit = event => {
      event.preventDefault();
      const data = new FormData(form);
      areas = data.getAll('area');
      data.delete('area');
      criteria = [...data].map(([key, text]) => [key, text.trim().toLowerCase()]);
      page = 1;
      selected.clear();
      update();
    };
    form.onreset = () => {
      picker.setDepartment('');
      refreshPresets();
      queueMicrotask(syncAreas);
      page = 1;
      areas = [];
      criteria = [];
      selected.clear();
      update();
    };

    function syncSelection() {
      batch.hidden = selected.size === 0;
      count.textContent = selected.size ? '已选 ' + selected.size + ' 条' : '';
      const all = table.querySelector('[data-select-all]');
      all.checked = rows.length > 0 && rows.every(row=>selected.has(row));
      all.indeterminate = rows.some(row=>selected.has(row)) && !all.checked;
      table.querySelectorAll('[data-select-row]').forEach((checkbox) => {
        checkbox.checked = selected.has(rows[Number(checkbox.dataset.selectRow)]);
        checkbox.closest('tr').classList.toggle('is-selected', checkbox.checked);
      });
    }

    function update(message, clearSearch = false) {
      if (clearSearch && criteria.length) form.reset();
      const filtered = records.filter(record => (!areas.length || areas.includes(value(record,'国家/地区')) ||
        regions[record['国家']]?.every(place=>areas.includes(record['国家']+'/'+place))) && criteria.every(([key, text]) => {
        if (!text) return true;
        if (key === 'orgId') return String(record.orgId).toLowerCase() === text;
        const actual = String(value(record, key) ?? '').toLowerCase();
        return key === '城市级别' ? actual === text : actual.includes(text);
      }));
      total = filtered.length;
      const last = Math.max(1, Math.ceil(total / size));
      page = Math.min(page,last);
      const offset = (page-1)*size;
      rows = filtered.slice(offset,offset+size);
      const pageNumbers = [];
      for (let n=Math.max(1,page-3); n<=Math.min(last,page+3); n++) {
        pageNumbers.push(`<button data-page="${n}" aria-current="${n===page}">${n}</button>`);
      }
      pages.innerHTML = `共${total}条数据<button aria-label="上一页" data-page="${page-1}" ${page===1?'disabled':''}>‹</button>${pageNumbers.join('')}`
        + `<button aria-label="下一页" data-page="${page+1}" ${page===last?'disabled':''}>›</button><select aria-label="每页条数">`
        + [10,20,50,100].map(n=>`<option value="${n}" ${size===n?'selected':''}>${n} 条/页</option>`).join('')
        + '</select>' + (last>1?`跳至<input type="number" min="1" max="${last}" aria-label="跳至页码">页`:'');
      const visible = visibleColumns();
      const displayed = ['selection', ...(layout.index ? ['序号'] : []), ...visible, '操作'];
      const widths = displayed.map((column) => layout.widths[column] ?? columnMinimum(column) + (visible.includes(column) ? 16 : 0));
      table.style.width = widths.reduce((total, width) => total + width, 0) + 'px';
      table.classList.toggle('is-bordered', layout.bordered);
      table.innerHTML = '<colgroup>' + widths.map((width) => '<col style="width:' + width + 'px">').join('')
        + '</colgroup><thead><tr>' + displayed.map((column) => {
          const caption = column === 'selection' ? '选择' : column;
          const header = column === 'selection' ? '<input type="checkbox" aria-label="全选当前列表" data-select-all'
            + (rows.length ? '' : ' disabled') + '>' : '<span title="' + caption + '">' + caption + '</span>';
          return '<th scope="col"' + (column === '操作' ? ' class="median-operations"' : '') + '>'
            + header + '<button type="button" class="median-column-resize" data-resize-column="' + column
            + '" aria-label="调整' + caption + '列宽" title="调整列宽"></button></th>';
        }).join('') + '</tr></thead><tbody>' + (rows.length ? rows.map((record, index) => {
          const number = offset + index + 1;
          return '<tr><td><input type="checkbox" data-select-row="' + index + '" aria-label="选择第 ' + number + ' 行"></td>'
            + (layout.index ? '<td>' + number + '</td>' : '')
            + visible.map(column => '<td>' + escapeHtml(value(record, column) || '--')
              + (column === departments[0] && !allowed(type, record.orgId) ? '<span class="median-error">（超出维护范围）</span>' : '') + '</td>').join('')
            + '<td class="median-operations"><div class="median-row-actions">'
            + rowActions.map(([action, caption]) => '<button type="button" class="median-action median-row-action'
              + (action === 'delete' ? ' median-danger' : '') + '" data-standard-action="' + action + '" data-index="'
              + index + '"' + (action === 'edit' && !allowed(type, record.orgId) ? ' disabled' : '')
              + ' title="' + caption + '" aria-label="' + caption + '第 ' + number + ' 条中位值记录">'
              + icon(action) + '</button>').join('') + '</div></td></tr>';
        }).join('') : '<tr><td class="median-standards-empty" colspan="' + displayed.length + '"><span>暂无中位值记录</span></td></tr>') + '</tbody>';
      exportButton.disabled = rows.length > 0 && visible.length === 0;
      allColumnsToggle.checked = visible.length === columns.length;
      allColumnsToggle.indeterminate = visible.length > 0 && !allColumnsToggle.checked;
      syncSelection();
      if (message) {
        save();
        notify(message);
      }
    }

    function confirmDelete(opener, targets) {
      openDialog('提示', '<p>请确认是否删除这 ' + targets.size + ' 条中位值记录，删除后无法恢复。</p>',
        opener, () => () => {
          for (let index = records.length - 1; index >= 0; index--) {
            const record = records[index];
            if (targets.has(record)) {
              records.splice(index, 1);
              selected.delete(record);
            }
          }
          update('已删除 ' + targets.size + ' 条中位值记录');
          (selected.size ? batch.querySelector('[data-standard-action="batch-delete"]') : container.querySelector('[data-standard-action="add"]')).focus();
        }, { confirmLabel: '删除', danger: true });
    }

    settings.addEventListener('focusout', (event) => {
      if (!settings.contains(event.relatedTarget)) settings.open = false;
    });
    settings.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && settings.open) {
        settings.open = false;
        summary.focus();
      }
    });
    settings.addEventListener('change', (event) => {
      const { checked, dataset: { columnName, columnOption } } = event.target;
      if (columnName) {
        if (checked) layout.hidden.delete(columnName);
        else layout.hidden.add(columnName);
      } else if (columnOption === 'all') {
        layout.hidden = new Set(checked ? [] : columns);
        columnToggles.forEach((toggle) => { toggle.checked = checked; });
      } else {
        layout[columnOption] = checked;
      }
      update();
    });
    table.addEventListener('change', (event) => {
      const checkbox = event.target;
      if (checkbox.hasAttribute('data-select-all')) {
        for (const record of rows) {
          if (checkbox.checked) selected.add(record);
          else selected.delete(record);
        }
      } else if (checkbox.hasAttribute('data-select-row')) {
        const record = rows[Number(checkbox.dataset.selectRow)];
        if (checkbox.checked) selected.add(record);
        else selected.delete(record);
      }
      syncSelection();
    });
    container.addEventListener('click', (event) => {
      if (!settings.contains(event.target)) settings.open = false;
      const opener = event.target.closest('[data-standard-action]');
      if (!opener) return;
      const { standardAction: mode, index: rowIndex } = opener.dataset;
      const index = Number(rowIndex ?? -1);
      const options = { schema, label, paths, allowed, type, records, opener, update, mode, index: records.indexOf(rows[index]) };
      switch (mode) {
        case 'import': openImport(opener); break;
        case 'export': notify(rows.length ? '导出文件格式：.xlsx' : '导出空模板格式：.xlsx'); break;
        case 'clear':
          selected.clear();
          syncSelection();
          table.querySelector('[data-select-all]').focus();
          break;
        case 'batch-delete': confirmDelete(opener, new Set(selected)); break;
        case 'delete': confirmDelete(opener, new Set([rows[index]])); break;
        default: openEditor(options);
      }
    });
    mountColumnResize(table, layout);
    if (layout.defaultName) {
      preset.value = layout.defaultName;
      preset.onchange();
    } else update();
  };
})();
