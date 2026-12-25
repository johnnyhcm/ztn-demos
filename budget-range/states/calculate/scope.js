(() => {
  const { mount, read, fragment } = window.budgetOrganizationTree;
  const calculate = document.querySelector('#scope');
  const view = calculate.cloneNode(true);
  view.id = 'view-scope';
  view.setAttribute('aria-labelledby', 'view-scope-heading');
  const heading = view.querySelector('strong');
  heading.id = 'view-scope-heading';
  heading.textContent = '选择查看范围';
  const viewButton = view.querySelector('.ant-btn-primary');
  viewButton.textContent = '查看详情';
  calculate.after(view);

  function setup(dialog, initialScope) {
    const search = dialog.querySelector('input[type=search]');
    const tree = mount(dialog, dialog.querySelector('.ant-btn-primary'), dialog.querySelector('footer b'));
    dialog.querySelector('.ant-modal-close').onclick = () => dialog.close();
    dialog.querySelector('.ant-btn-default').onclick = () => dialog.close();
    search.onkeydown = event => {
      if (event.key !== 'Escape' || event.isComposing) return;
      event.preventDefault();
      dialog.close();
    };
    dialog.onclose = () => tree.reset(initialScope(), true);
    tree.reset(initialScope(), true);
    return tree;
  }

  const calculateTree = setup(calculate, () => null);
  const viewTree = setup(view, read);
  const result = document.querySelector('#scope-result');
  let resultTimer;
  calculate.querySelector('.ant-btn-primary').onclick = () => {
    const { names } = calculateTree.snapshot();
    result.textContent = `模拟测算：${names.length <= 2 ? names.join('、') : `已选 ${names.length} 个部门`}`;
    calculate.close();
    result.hidden = false;
    clearTimeout(resultTimer);
    resultTimer = setTimeout(() => { result.hidden = true; }, 1500);
  };
  viewButton.onclick = () => {
    location.assign('states/view/index.html' + fragment(viewTree.snapshot().ids));
  };
  if (location.hash === '#calculate') {
    history.replaceState(null, '', location.href.split('#')[0]);
    calculate.showModal();
  }
})();
