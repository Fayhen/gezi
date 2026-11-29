// Aprimoramento da galeria: sem este script todos os cartões aparecem em A4.
function countText(status: HTMLElement, count: number): string {
  const rule = new Intl.PluralRules(document.documentElement.lang).select(count);
  const template = (rule === 'one' ? status.dataset.one : status.dataset.other) ?? '';
  return template.replace(
    '{count}',
    new Intl.NumberFormat(document.documentElement.lang).format(count),
  );
}

function setUpFilter(group: HTMLElement, items: HTMLElement[], status: HTMLElement): void {
  const chips = [...group.querySelectorAll<HTMLButtonElement>('button[data-family]')];
  for (const chip of chips) {
    chip.addEventListener('click', () => {
      const family = chip.dataset.family ?? '';
      for (const other of chips) other.setAttribute('aria-pressed', String(other === chip));
      let shown = 0;
      for (const item of items) {
        const visible = family === '' || item.dataset.family === family;
        item.hidden = !visible;
        if (visible) shown++;
      }
      status.textContent = countText(status, shown);
    });
  }
  group.hidden = false;
}

function setUpPaperSwitch(switcher: HTMLFieldSetElement): void {
  const show = (paper: string) => {
    for (const element of document.querySelectorAll<HTMLElement>('.gz-cards [data-paper]')) {
      element.hidden = element.dataset.paper !== paper;
    }
  };
  switcher.addEventListener('change', (event) => {
    const input = event.target as HTMLInputElement;
    if (input.checked) show(input.value);
  });
  switcher.hidden = false;
}

export function setUpGallery(): void {
  const group = document.querySelector<HTMLElement>('[data-gallery-filter]');
  const status = document.querySelector<HTMLElement>('[data-gallery-count]');
  const items = [...document.querySelectorAll<HTMLElement>('.gz-cards > li')];
  if (group && status) setUpFilter(group, items, status);
  const switcher = document.querySelector<HTMLFieldSetElement>('[data-gallery-paper]');
  if (switcher) setUpPaperSwitch(switcher);
}
