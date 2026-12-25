(() => {
  const config = JSON.parse(document.getElementById('local-actions').textContent);
  const overlayMessage = 'hrone-local-close';
  let overlay;
  let activeOverlayId;
  let opener;

  const matches = (element, rule) => {
    const control = element.closest(rule.selector);
    return control && (rule.text === undefined || control.textContent.trim() === rule.text);
  };

  for (const field of config.fields) {
    const control = document.querySelectorAll(field.selector)[field.index];
    if (!control) continue;
    if (field.checked !== undefined) control.checked = field.checked;
    else if (field.selected !== undefined) {
      Array.from(control.options).forEach((option, index) => {
        option.selected = field.selected.includes(index);
      });
    } else control.value = field.value;
  }

  for (const rule of config.inactive) {
    for (const control of document.querySelectorAll(rule.selector)) {
      if (!matches(control, rule) || config.entries.some((entry) => matches(control, entry.trigger))) continue;
      if ('disabled' in control) control.disabled = true;
      else control.setAttribute('aria-disabled', 'true');
    }
  }

  function returnToParent() {
    const back = config.back;
    if (window.parent !== window && (back.kind === 'modal' || back.kind === 'drawer')) {
      window.parent.postMessage({ type: overlayMessage, id: back.id }, '*');
    } else {
      location.replace(back.target + window.budgetOrganizationTree.fragment(window.budgetOrganizationTree.read()));
    }
  }

  function showOverlay(entry, control) {
    opener = control;
    activeOverlayId = entry.id;
    overlay = document.createElement('dialog');
    overlay.setAttribute('aria-label', entry.label);
    overlay.style.cssText = 'margin:0;padding:0;border:0;width:100vw;height:100vh;max-width:none;max-height:none;overflow:hidden';
    const frame = document.createElement('iframe');
    frame.title = entry.label;
    frame.style.cssText = 'display:block;border:0;width:100%;height:100%';
    frame.src = entry.target;
    overlay.append(frame);
    overlay.addEventListener('close', () => {
      overlay.remove();
      overlay = undefined;
      activeOverlayId = undefined;
      opener?.focus();
    }, { once: true });
    document.body.append(overlay);
    overlay.showModal();
  }

  window.addEventListener('message', (event) => {
    if (overlay && event.source === overlay.firstElementChild.contentWindow
        && event.data?.type === overlayMessage && event.data.id === activeOverlayId) {
      overlay.close();
    }
  });

  document.addEventListener('submit', (event) => event.preventDefault());
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && (config.back?.kind === 'modal' || config.back?.kind === 'drawer')) {
      if (overlay?.open) overlay.close();
      else returnToParent();
    }
  });
  document.addEventListener('click', (event) => {
    const control = event.target;
    if (!(control instanceof Element)) return;
    if (control.closest(':disabled,[aria-disabled="true"]')) {
      event.preventDefault();
      return;
    }
    if (config.back?.triggers.some((trigger) => matches(control, trigger))) {
      event.preventDefault();
      returnToParent();
      return;
    }
    const entry = config.entries.find((item) => matches(control, item.trigger));
    if (!entry) {
      if (control.closest('a[href]')) event.preventDefault();
      return;
    }
    event.preventDefault();
    if (entry.kind === 'page') location.assign(entry.target);
    else if (entry.kind === 'new-tab') window.open(entry.target, '_blank', 'noopener');
    else showOverlay(entry, control.closest(entry.trigger.selector));
  });
})();
