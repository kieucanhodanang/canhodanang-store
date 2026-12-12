// Shared compact pagination for both static archive links and client-side filters.
export function paginationItems(current, total) {
  total = Math.max(1, Math.trunc(total) || 1);
  current = Math.min(total, Math.max(1, Math.trunc(current) || 1));
  if (total <= 7) return Array.from({length: total}, (_, i) => i + 1);
  const start = Math.max(2, Math.min(current - 2, total - 5));
  const end = Math.min(total - 1, start + 4);
  const pages = [1];
  if (start === 3) pages.push(2);
  else if (start > 3) pages.push('ellipsis');
  for (let n = start; n <= end; n++) pages.push(n);
  if (end === total - 2) pages.push(total - 1);
  else if (end < total - 2) pages.push('ellipsis');
  pages.push(total);
  return pages;
}
export function renderPagination(nav, current, total, onPage, hide = false) {
  if (!nav) return;
  nav.hidden = hide || total <= 1;
  nav.replaceChildren();
  if (nav.hidden) return;
  const button = (label, page, disabled = false, active = false, arrow = false) => {
    const node = document.createElement('button');
    node.type = 'button';
    node.textContent = label;
    node.className = 'site-page-item' + (arrow ? ' site-page-arrow' : '');
    node.disabled = disabled;
    node.setAttribute('aria-label', arrow ? (page < current ? 'Trang trước' : 'Trang sau') : 'Trang ' + page);
    if (active) node.setAttribute('aria-current', 'page');
    if (!disabled && !active) node.addEventListener('click', () => {
      onPage(page);
      nav.querySelector('[aria-current="page"]')?.focus({preventScroll:true});
    });
    nav.append(node);
  };
  button('‹ Trước', current - 1, current === 1, false, true);
  for (const n of paginationItems(current, total)) {
    if (n === 'ellipsis') {
      const gap = document.createElement('span');
      gap.className = 'site-page-gap';
      gap.textContent = '…';
      gap.setAttribute('aria-hidden', 'true');
      nav.append(gap);
    } else button(String(n), n, false, n === current);
  }
  button('Sau ›', current + 1, current === total, false, true);
}
