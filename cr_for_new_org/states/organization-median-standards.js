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
  const requiredDimensions = (dimensions) => dimensions.filter((field) => field !== '地区');
  const departmentColumns = ['二级部门', '三级部门'];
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
    return JSON.stringify(dimensions.map((field) => record[field] || ''));
  }

  function validate(record, schema, combinations) {
    for (const field of requiredDimensions(schema.dimensions)) {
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
      } else if (value && (!/^\d+(?:\.\d+)?$/.test(value) || !Number.isFinite(Number(value)))) {
        return field + '须为大于或等于 0 的数字';
      }
    }
    return '';
  }

  function parseCsv(content) {
    const source = content.replace(/^\uFEFF/, '');
    const rows = [];
    const cellPattern = /(?:"((?:[^"]|"")*)"|([^,\r\n"]*))(,|\r\n|\r|\n|$)/y;
    let row = [];
    let line = 1;
    let rowLine = 1;
    while (cellPattern.lastIndex < source.length) {
      const cell = cellPattern.exec(source);
      if (!cell) throw new Error('第 ' + line + ' 行 CSV 格式错误');
      row.push((cell[1]?.replace(/""/g, '"') ?? cell[2]).trim());
      line += (cell[0].match(/\r\n|\r|\n/g) || []).length;
      if (cell[3] === ',' && cellPattern.lastIndex < source.length) continue;
      if (cell[3] === ',') row.push('');
      if (row.some(Boolean)) rows.push({ line: rowLine, cells: row });
      row = [];
      rowLine = line;
    }
    return rows;
  }

  function importRecords(content, schema, records) {
    const [header, ...rows] = parseCsv(content);
    const columns = [...schema.dimensions, ...schema.salary];
    if (!header || header.cells.length !== columns.length || columns.some((field, index) => header.cells[index] !== field)) {
      throw new Error('表头与当前页签模板不一致，请下载模板。');
    }
    if (!rows.length) throw new Error('文件中没有基准记录。');
    const combinations = new Set(records.map((record) => combinationKey(record, schema.dimensions)));
    return rows.map(({ line, cells }) => {
      if (cells.length !== columns.length) throw new Error('第 ' + line + ' 行的列数与模板不一致。');
      const record = Object.fromEntries(columns.map((field, index) => [field, cells[index]]));
      const error = validate(record, schema, combinations);
      if (error) throw new Error('第 ' + line + ' 行，' + error);
      combinations.add(combinationKey(record, schema.dimensions));
      return record;
    });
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
      + '">' + confirmLabel + '</button></footer></form>';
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

  function fieldMarkup(field, value, { readonly = false, required = false, number = false } = {}) {
    const attributes = ' name="' + field + '"' + (required ? ' required' : '') + (readonly ? ' readonly' : '');
    const escaped = escapeHtml(value);
    const control = field === '城市级别' && !readonly
      ? '<select' + attributes + '><option value="">请选择</option>' + ['一线', '非一线'].map((level) =>
        '<option' + (value === level ? ' selected' : '') + '>' + level + '</option>').join('') + '</select>'
      : '<input' + attributes + ' value="' + escaped + '"' + (number ? ' inputmode="decimal"' : '')
        + (field === '计薪币种' ? ' maxlength="3" placeholder="如 USD"' : '') + '>';
    return '<label><span>' + (required ? '<span class="median-required" aria-hidden="true">*</span> ' : '')
      + field + (field === '绩效工资占比' ? '（%）' : '') + '</span>' + control + '</label>';
  }

  function openEditor({ schema, label, departments, records, index, opener, update, mode }) {
    const current = records[index];
    const editing = mode === 'edit';
    const table = opener.closest('table');
    const dimensionInputs = schema.dimensions.map((field) => fieldMarkup(field, current?.[field], {
      readonly: editing, required: field !== '地区'
    }));
    const salaryInputs = schema.salary.map((field) => fieldMarkup(field, current?.[field], {
      required: field === '计薪币种', number: field !== '计薪币种'
    }));
    const operation = { add: '新增', edit: '编辑', copy: '复制' }[mode];
    openDialog(operation + label + '专有基准', '<div class="median-fields">'
      + departmentColumns.map((field) => fieldMarkup(field, departments[field], { readonly: true })).join('') + dimensionInputs.join('')
      + salaryInputs.join('') + '</div>', opener, (form) => {
      const record = Object.fromEntries([
        ...schema.dimensions.map((field) => [field, editing ? current[field] : form.get(field).trim()]),
        ...schema.salary.map((field) => [field, form.get(field).trim()])
      ]);
      const combinations = new Set(records.filter((entry) => !editing || entry !== current)
        .map((entry) => combinationKey(entry, schema.dimensions)));
      const error = validate(record, schema, combinations);
      if (error) throw new Error(error);
      return () => {
        if (editing) Object.assign(current, record);
        else records.push(record);
        update({ edit: '中位值已更新', add: '中位值已新增', copy: '中位值已复制' }[mode]);
        table?.querySelector('[data-standard-action="' + mode + '"][data-index="' + index + '"]')?.focus();
      };
    });
  }

  function downloadCsv(name, columns, rows = []) {
    const encode = (value) => {
      const text = String(value ?? '');
      const safe = /^[\s]*[=+@-]/.test(text) ? "'" + text : text;
      return '"' + safe.replace(/"/g, '""') + '"';
    };
    const content = [columns, ...rows].map((row) => row.map(encode).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob(['\uFEFF' + content + '\r\n'], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = name + '.csv';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function downloadImportTemplate(label, schema) {
    downloadCsv(label + '专有基准导入模板', [...schema.dimensions, ...schema.salary]);
  }

  function openImport({ schema, label, records, opener, update }) {
    let file;
    const dialog = openDialog('导入', '<div class="median-import-fields">'
      + '<button type="button" class="median-file-picker">' + icon('inbox')
      + '<span class="median-file-name">点击或拖动文件上传</span></button>'
      + '<input type="file" accept=".csv,text/csv" hidden>'
      + '<span class="median-file-format">支持的文件格式：.csv</span>'
      + '<button type="button" class="median-download">下载模板.csv</button></div>',
    opener, async () => {
      if (!file || !/\.csv$/i.test(file.name)) throw new Error('请选择 CSV 文件。');
      const additions = importRecords(await file.text(), schema, records);
      return () => {
        records.push(...additions);
        update('已导入 ' + additions.length + ' 条中位值记录');
      };
    }, { confirmLabel: '上传', cancelLabel: '关闭', importing: true });
    const input = dialog.querySelector('input[type=file]');
    const dropArea = dialog.querySelector('.median-import-fields');
    const upload = dialog.querySelector('[type=submit]');
    function setFile(selectedFile) {
      file = selectedFile;
      dialog.querySelector('.median-file-name').textContent = file?.name || '点击或拖动文件上传';
      dialog.querySelector('.median-error').hidden = true;
      upload.disabled = !file;
    }
    upload.disabled = true;
    dialog.querySelector('.median-file-picker').onclick = () => input.click();
    input.addEventListener('change', () => setFile(input.files[0]));
    dropArea.addEventListener('dragover', (event) => {
      event.preventDefault();
      dropArea.classList.add('is-dragging');
    });
    dropArea.addEventListener('dragleave', (event) => {
      if (!dropArea.contains(event.relatedTarget)) dropArea.classList.remove('is-dragging');
    });
    dropArea.addEventListener('drop', (event) => {
      event.preventDefault();
      dropArea.classList.remove('is-dragging');
      setFile(event.dataTransfer.files[0]);
    });
    dialog.querySelector('.median-download').onclick = () => downloadImportTemplate(label, schema);
  }

  function columnMinimum(column) {
    return { selection: 36, '序号': 46, '操作': 108 }[column] ?? Math.max(64, column.length * 12 + 28);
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

  window.renderOrganizationMedianStandards = (container, { type, parentOrganization, organization, records, notify }) => {
    const schema = fields[type];
    const label = type === 'domestic' ? '国内' : '海外';
    const departments = { '二级部门': parentOrganization, '三级部门': organization };
    const columns = [...departmentColumns, ...schema.dimensions, ...schema.salary];
    const layout = layouts[type] ??= { hidden: new Set(), widths: {}, index: true, bordered: false };
    const selected = new Set();
    const rowActions = [['edit', '编辑'], ['copy', '复制'], ['delete', '删除']];
    const toolbarButton = (action, caption) => '<button type="button" class="median-action median-primary" data-standard-action="'
      + action + '">' + icon(action) + caption + '</button>';
    container.innerHTML = '<div class="median-standards-toolbar"><div class="median-batch" hidden>'
      + '<span class="median-selected-count" role="status"></span>'
      + '<button type="button" class="median-action" data-standard-action="clear">取消选择</button>'
      + '<button type="button" class="median-action median-danger" data-standard-action="batch-delete">批量删除</button></div>'
      + '<div class="median-standard-controls">' + toolbarButton('add', '新增中位值') + toolbarButton('import', '导入中位值')
      + toolbarButton('export', '导出中位值') + '<details class="median-column-settings">'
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
    const value = (record, column) => departments[column] ?? record[column] ?? '';

    function syncSelection() {
      batch.hidden = selected.size === 0;
      count.textContent = selected.size ? '已选 ' + selected.size + ' 条' : '';
      const all = table.querySelector('[data-select-all]');
      all.checked = records.length > 0 && selected.size === records.length;
      all.indeterminate = selected.size > 0 && !all.checked;
      table.querySelectorAll('[data-select-row]').forEach((checkbox) => {
        checkbox.checked = selected.has(records[Number(checkbox.dataset.selectRow)]);
        checkbox.closest('tr').classList.toggle('is-selected', checkbox.checked);
      });
    }

    function update(message) {
      const visible = visibleColumns();
      const displayed = ['selection', ...(layout.index ? ['序号'] : []), ...visible, '操作'];
      const widths = displayed.map((column) => layout.widths[column] ?? columnMinimum(column) + (visible.includes(column) ? 16 : 0));
      table.style.width = widths.reduce((total, width) => total + width, 0) + 'px';
      table.classList.toggle('is-bordered', layout.bordered);
      table.innerHTML = '<colgroup>' + widths.map((width) => '<col style="width:' + width + 'px">').join('')
        + '</colgroup><thead><tr>' + displayed.map((column) => {
          const caption = column === 'selection' ? '选择' : column;
          const header = column === 'selection' ? '<input type="checkbox" aria-label="全选当前列表" data-select-all'
            + (records.length ? '' : ' disabled') + '>' : '<span title="' + caption + '">' + caption + '</span>';
          return '<th scope="col"' + (column === '操作' ? ' class="median-operations"' : '') + '>'
            + header + '<button type="button" class="median-column-resize" data-resize-column="' + column
            + '" aria-label="调整' + caption + '列宽" title="调整列宽"></button></th>';
        }).join('') + '</tr></thead><tbody>' + (records.length ? records.map((record, index) => {
          const number = index + 1;
          return '<tr><td><input type="checkbox" data-select-row="' + index + '" aria-label="选择第 ' + number + ' 行"></td>'
            + (layout.index ? '<td>' + number + '</td>' : '')
            + visible.map((column) => '<td>' + escapeHtml(value(record, column) || '--') + '</td>').join('')
            + '<td class="median-operations"><div class="median-row-actions">'
            + rowActions.map(([action, caption]) => '<button type="button" class="median-action median-row-action'
              + (action === 'delete' ? ' median-danger' : '') + '" data-standard-action="' + action + '" data-index="'
              + index + '" title="' + caption + '" aria-label="' + caption + '第 ' + number + ' 条中位值记录">'
              + icon(action) + '</button>').join('') + '</div></td></tr>';
        }).join('') : '<tr><td class="median-standards-empty" colspan="' + displayed.length + '"><span>暂无中位值记录</span></td></tr>') + '</tbody>';
      exportButton.disabled = records.length > 0 && visible.length === 0;
      allColumnsToggle.checked = visible.length === columns.length;
      allColumnsToggle.indeterminate = visible.length > 0 && !allColumnsToggle.checked;
      syncSelection();
      if (message) notify(message);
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
        if (checkbox.checked) records.forEach((record) => selected.add(record));
      } else if (checkbox.hasAttribute('data-select-row')) {
        const record = records[Number(checkbox.dataset.selectRow)];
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
      const options = { schema, label, departments, records, opener, update, mode, index };
      switch (mode) {
        case 'import': openImport(options); break;
        case 'export': {
          if (records.length === 0) {
            downloadImportTemplate(label, schema);
          } else {
            const visible = visibleColumns();
            downloadCsv(organization + '·' + label + '中位值', visible, records.map((record) => visible.map((column) => value(record, column))));
          }
          break;
        }
        case 'clear':
          selected.clear();
          syncSelection();
          table.querySelector('[data-select-all]').focus();
          break;
        case 'batch-delete': confirmDelete(opener, new Set(selected)); break;
        case 'delete': confirmDelete(opener, new Set([records[index]])); break;
        default: openEditor(options);
      }
    });
    mountColumnResize(table, layout);
    update();
  };
})();
