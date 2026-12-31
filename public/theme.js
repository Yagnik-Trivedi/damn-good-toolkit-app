// Sets day or night before the page is drawn, so it never flashes. A file, because the server blocks inline scripts.
try {
  const { theme } = JSON.parse(localStorage.getItem('dgt.settings') || '{}')
  document.documentElement.dataset.theme = theme === 'dark' || (theme !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light'
} catch {
  document.documentElement.dataset.theme = 'light'
}
