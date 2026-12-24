(() => {
  const config = JSON.parse(document.getElementById('local-actions').textContent);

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

  document.addEventListener('submit', (event) => event.preventDefault());
  document.addEventListener('click', (event) => {
    const control = event.target;
    if (!(control instanceof Element)) return;
    if (control.closest(':disabled,[aria-disabled="true"]')) {
      event.preventDefault();
      return;
    }
    if (config.back?.triggers.some((trigger) => matches(control, trigger))) {
      event.preventDefault();
      location.replace(config.back.target);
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
    else if (entry.kind === 'modal') document.querySelector(entry.target).showModal();
  });
})();
