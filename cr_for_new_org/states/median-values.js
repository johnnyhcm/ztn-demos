(() => {
  const split = document.querySelector('.plan-split');
  if (!split) return;
  const supportedOrganizations = new Set(['new', 'new-2', 'new-3']);
  const storageKey = 'hrone-local-median-standards';
  let standards = {};
  try {
    standards = JSON.parse(sessionStorage.getItem(storageKey)) || {};
  } catch {
    // Direct file access can restrict browser storage.
  }
  let activeType;
  let observedWorkspace;
  let observerQueued = false;
  const workspaceObserver = new MutationObserver(() => {
    if (observerQueued) return;
    observerQueued = true;
    requestAnimationFrame(() => {
      observerQueued = false;
      if (getWorkspace() !== observedWorkspace) mount();
    });
  });
  workspaceObserver.observe(split, { childList: true, subtree: true });

  function text(element) {
    return element?.textContent.replace(/\s+/g, ' ').trim() || '';
  }

  function getWorkspace() {
    return split.querySelector('.plan-workspace');
  }

  function getOrganizationName(workspace) {
    return text(workspace.querySelector('.dept-heading h2'));
  }

  function organizationId() {
    return split.querySelector('[data-organization][aria-selected="true"]')?.dataset.organization;
  }

  function getStandard(type) {
    const organization = standards[organizationId()] ??= {};
    return organization[type] ??= { source: 'parent', records: [] };
  }

  function createTab(type, label) {
    const tab = document.createElement('div');
    tab.className = 'ant-tabs-tab median-tab';
    tab.dataset.medianTab = type;
    tab.innerHTML = '<div role="tab" aria-selected="false" tabindex="0" class="ant-tabs-tab-btn">'
      + label + '</div>';
    return tab;
  }

  function injectTabs(workspace) {
    const navList = workspace.querySelector('.plan-tabs .ant-tabs-nav-list');
    if (!navList) return;
    if (!navList.querySelector('[data-median-tab="domestic"]')) {
      const inkBar = navList.querySelector('.ant-tabs-ink-bar');
      navList.insertBefore(createTab('domestic', '国内中位值'), inkBar);
      navList.insertBefore(createTab('overseas', '海外中位值'), inkBar);
    }
    if (!workspace.querySelector('.median-panel')) {
      const panel = document.createElement('section');
      panel.className = 'median-panel';
      panel.setAttribute('aria-live', 'polite');
      workspace.querySelector('.plan-tabs').insertAdjacentElement('afterend', panel);
    }
  }

  function placeInkBar(workspace, activeTab) {
    const navList = workspace.querySelector('.plan-tabs .ant-tabs-nav-list');
    const inkBar = navList?.querySelector('.ant-tabs-ink-bar');
    if (!navList || !inkBar || !activeTab) return;
    const listRect = navList.getBoundingClientRect();
    const tabRect = activeTab.getBoundingClientRect();
    inkBar.style.left = (tabRect.left - listRect.left) + 'px';
    inkBar.style.width = tabRect.width + 'px';
    inkBar.style.transform = 'none';
  }

  function setActiveTab(workspace, type) {
    const panel = workspace?.querySelector('.median-panel');
    if (!workspace || !panel || !type) return;
    activeType = type;
    const tabs = [...workspace.querySelectorAll('.plan-tabs .ant-tabs-tab')];
    tabs.forEach((tab) => {
      const active = tab.dataset.medianTab === type;
      tab.classList.toggle('ant-tabs-tab-active', active);
      tab.querySelector('[role="tab"]')?.setAttribute('aria-selected', String(active));
    });
    workspace.classList.add('median-mode');
    panel.hidden = false;
    placeInkBar(workspace, workspace.querySelector('.median-tab.ant-tabs-tab-active'));
    renderPanel(workspace);
  }

  function resetToOriginalTabs(workspace, selectedTab) {
    activeType = undefined;
    workspace.classList.remove('median-mode');
    const panel = workspace.querySelector('.median-panel');
    if (panel) panel.hidden = true;
    if (!selectedTab) return;
    const tabs = [...workspace.querySelectorAll('.plan-tabs .ant-tabs-tab')];
    tabs.forEach((tab) => {
      const active = tab === selectedTab;
      tab.classList.toggle('ant-tabs-tab-active', active);
      tab.querySelector('[role="tab"]')?.setAttribute('aria-selected', String(active));
    });
    placeInkBar(workspace, selectedTab);
  }

  function showToast(message) {
    const toast = document.createElement('div');
    toast.className = 'median-toast';
    toast.textContent = message;
    document.body.append(toast);
    setTimeout(() => toast.remove(), 1800);
  }

  function renderPanel(workspace) {
    const panel = workspace.querySelector('.median-panel');
    if (!panel || !activeType) return;
    const type = activeType;
    const standard = getStandard(type);
    const options = [['parent', '采用二级组织基准'], ['own', '采用新三级组织专有基准']];
    panel.innerHTML = '<fieldset class="median-source-row" aria-label="中位值来源">'
      + '<span class="median-source-label" aria-hidden="true">中位值来源</span>'
      + options.map(([value, label]) => '<label class="median-source-option"><input type="radio" name="median-source" value="'
        + value + '"' + (standard.source === value ? ' checked' : '') + '>' + label + '</label>').join('')
      + '</fieldset><div class="median-content"></div>';
    const content = panel.querySelector('.median-content');
    function renderContent() {
      if (standard.source === 'own') {
        const table = document.createElement('div');
        content.replaceChildren(table);
        window.renderOrganizationMedianStandards(table, {
          type,
          parentOrganization: window.organizationViews.organizations.find(({ id }) => id === 'hqu')?.name,
          organization: getOrganizationName(workspace),
          records: standard.records,
          notify: showToast
        });
      } else {
        content.replaceChildren();
      }
    }
    panel.querySelector('.median-source-row').addEventListener('change', (event) => {
      standard.source = event.target.value;
      renderContent();
    });
    renderContent();
  }

  function mount() {
    const workspace = getWorkspace();
    if (!workspace) return;
    observedWorkspace = workspace;
    if (!supportedOrganizations.has(organizationId())) {
      resetToOriginalTabs(workspace);
      return;
    }
    injectTabs(workspace);
    if (activeType) {
      setActiveTab(workspace, activeType);
    } else {
      resetToOriginalTabs(workspace);
    }
  }

  split.addEventListener('click', (event) => {
    const medianTab = event.target.closest('[data-median-tab]');
    if (medianTab) {
      event.preventDefault();
      event.stopImmediatePropagation();
      const workspace = getWorkspace();
      setActiveTab(workspace, medianTab.dataset.medianTab);
      return;
    }
    const originalTab = event.target.closest('.plan-tabs .ant-tabs-tab');
    if (originalTab) resetToOriginalTabs(getWorkspace(), originalTab);
    const organization = event.target.closest('[data-organization]');
    if (organization) requestAnimationFrame(mount);
  }, true);

  document.addEventListener('click', (event) => {
    if (text(event.target.closest('button')) !== '完成规划') return;
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(standards));
    } catch {
      showToast('规划已保存至当前页面');
      return;
    }
    showToast('规划已保存');
  });

  window.addEventListener('resize', () => {
    const workspace = getWorkspace();
    if (workspace && activeType) {
      placeInkBar(workspace, workspace.querySelector('.median-tab.ant-tabs-tab-active'));
    }
  });

  requestAnimationFrame(mount);
})();
