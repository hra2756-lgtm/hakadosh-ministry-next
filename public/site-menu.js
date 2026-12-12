// Native disclosure menus also work before JavaScript loads.
(() => {
  const menus = () => document.querySelectorAll('[data-header-menu]')
  function markCurrent() {
    for (const link of document.querySelectorAll('.site-navigation a')) {
      if (link.pathname === location.pathname) link.setAttribute('aria-current', 'page')
      else link.removeAttribute('aria-current')
    }
  }
  document.addEventListener('click', event => {
    for (const menu of menus()) {
      if (menu.open && (!menu.contains(event.target) || event.target.closest('a[href]'))) menu.open = false
    }
  })
  document.addEventListener('focusout', event => {
    const menu = event.target.closest?.('[data-header-menu]')
    if (menu?.open && event.relatedTarget && !menu.contains(event.relatedTarget)) menu.open = false
  })
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return
    for (const menu of menus()) {
      if (!menu.open) continue
      menu.open = false
      menu.querySelector('summary').focus()
    }
  })
  document.addEventListener('ministry:page-ready', markCurrent)
  markCurrent()
})()
