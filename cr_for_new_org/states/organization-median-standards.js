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
  const regions = { '日本': ['东京', '大阪'], '德国': ['巴伐利亚州/慕尼黑', '柏林'], '美国': ['加利福尼亚州', '纽约州'], '英国': ['伦敦'], '法国': ['巴黎'] };
  const levels = ['P2-1', 'P3-1', 'P3-2', 'P4-1', 'P4-2', 'P5-1', 'P6-1', 'M1'];
  const layouts = {};
  const icons = {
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
    dialog.querySelector('.median-close').onclick = () => dialog.close();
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

  function options(values, current, placeholder = '请选择') {
    const items = new Set(values);
    if (current) items.add(current);
    return '<option value="">' + placeholder + '</option>' + [...items].map(item =>
      '<option' + (item === current ? ' selected' : '') + '>' + escapeHtml(item) + '</option>').join('');
  }

  function departmentPicker(paths, eligible, current, editing) {
    const picker = document.createElement('div');
    picker.className = 'median-org-picker';
    picker.innerHTML = '<span><span class="median-required">* </span>部门</span>'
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
      '计薪币种': ['USD', 'EUR', 'JPY', 'GBP', 'CNY', 'CAD', 'AUD']
    };
    function field(name, control) {
      const mark = name === '地区' ? '' : '<span class="median-required">* </span>';
      return '<label><span>' + mark + name + '</span>' + control + '</label>';
    }
    const locked = editing ? ' disabled' : '';
    const parent = domestic ? '' : field('二级部门', '<select disabled><option>' + escapeHtml(root) + '</option></select>');
    const org = domestic ? '<div data-picker></div>' : field('三级部门', '<select name="orgId" required' + locked + '><option value="">请选择部门</option>' + entries.join('') + '</select>');
    const inputs = [...schema.dimensions, ...schema.salary].map(name => {
      const attrs = ' name="' + name + '"' + (name === '地区' ? '' : ' required');
      if (choices[name]) {
        const disabled = (editing && schema.dimensions.includes(name)) || !choices[name].length;
        const placeholder = name === '地区' && !current['国家'] ? '请先选择国家' : '请选择';
        return field(name, '<select' + attrs + (disabled ? ' disabled' : '') + '>' + options(choices[name], current[name], placeholder) + '</select>');
      }
      const percent = name === '绩效工资占比' ? '<span class="median-percent">%</span>' : '';
      return field(name, '<input type="number" min="0" step="' + (name === '标准奖金月数' ? '0.1' : '0.01') + '"' + attrs
        + ' value="' + escapeHtml(current[name]) + '">' + percent);
    });
    const title = (editing ? '编辑' : '新建') + label + '薪酬中位值';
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
    else dialog.classList.add('median-overseas');
    const controls = dialog.querySelector('form').elements;
    function link(parent, child, dictionary) {
      controls[parent].onchange = () => {
        const values = dictionary[controls[parent].value] || [];
        controls[child].innerHTML = options(values);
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
    const columns = [...departments, ...schema.dimensions, ...schema.salary, '最后更新时间'];
    const filters = ['部门', domestic ? '城市级别' : '国家/地区', '职级', '职类', '职族'];
    const search = '<form class="median-filters">' + filters.map(name => {
      const control = name === '城市级别' ? '<select name="城市级别">' + options(['一线', '非一线']) + '</select>'
        : '<input type="search" name="' + name + '" placeholder="请输入关键字搜索">';
      return '<label>' + name + control + '</label>';
    }).join('')
      + '<div><button class="median-action" type="reset">重置</button> <button class="median-action median-primary">查询</button></div></form>';
    const layout = layouts[type] ??= { hidden: new Set(), widths: {}, index: true, bordered: false };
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
      + '<label><input type="checkbox" data-column-option="all">列展示</label>'
      + '<label><input type="checkbox" data-column-option="index"' + (layout.index ? ' checked' : '') + '>序号列</label>'
      + '<label><input type="checkbox" data-column-option="bordered"' + (layout.bordered ? ' checked' : '') + '>边框</label></div>'
      + '<div class="median-settings-columns">' + columns.map((column) => '<label><input type="checkbox" data-column-name="'
        + column + '"' + (layout.hidden.has(column) ? '' : ' checked') + '>' + column + '</label>').join('')
      + '</div></div></details></div></div>'
      + '<div class="median-table-shell"><table class="median-table median-standards-table"></table></div>';
    const table = container.querySelector('table');
    const settings = container.querySelector('details');
    const summary = settings.querySelector('summary');
    const columnToggles = [...settings.querySelectorAll('[data-column-name]')];
    const allColumnsToggle = settings.querySelector('[data-column-option="all"]');
    const batch = container.querySelector('.median-batch');
    const count = batch.querySelector('.median-selected-count');
    const exportButton = container.querySelector('[data-standard-action="export"]');
    const visibleColumns = () => columns.filter((column) => !layout.hidden.has(column));
    const form = container.querySelector('.median-filters');
    const value = (record, column) => {
      const path = paths.get(record.orgId) || [];
      if (column === '部门全称' || column === '部门') return path.map(node => node.name).join(' / ') || '超出维护范围';
      if (column === '二级部门') return path[0]?.name;
      if (column === '三级部门') return path.at(-1)?.name;
      if (column === '国家/地区') return [record['国家'], record['地区']].join('/');
      return record[column];
    };
    let criteria = [];
    let rows = [];
    form.onsubmit = event => {
      event.preventDefault();
      criteria = [...new FormData(form)].map(([key, text]) => [key, text.trim().toLowerCase()]);
      selected.clear();
      update();
    };
    form.onreset = () => {
      criteria = [];
      selected.clear();
      update();
    };

    function syncSelection() {
      batch.hidden = selected.size === 0;
      count.textContent = selected.size ? '已选 ' + selected.size + ' 条' : '';
      const all = table.querySelector('[data-select-all]');
      all.checked = rows.length > 0 && selected.size === rows.length;
      all.indeterminate = selected.size > 0 && !all.checked;
      table.querySelectorAll('[data-select-row]').forEach((checkbox) => {
        checkbox.checked = selected.has(rows[Number(checkbox.dataset.selectRow)]);
        checkbox.closest('tr').classList.toggle('is-selected', checkbox.checked);
      });
    }

    function update(message, clearSearch = false) {
      if (clearSearch && criteria.length) form.reset();
      rows = records.filter(record => criteria.every(([key, text]) => {
        if (!text) return true;
        const actual = String(value(record, key) ?? '').toLowerCase();
        return key === '城市级别' ? actual === text : actual.includes(text);
      }));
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
          const number = index + 1;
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
      openDialog('删除中位值记录', '<p class="median-delete-message">确定删除这 ' + targets.size + ' 条中位值记录？</p>',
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
        selected.clear();
        if (checkbox.checked) rows.forEach((record) => selected.add(record));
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
    update();
  };
})();
