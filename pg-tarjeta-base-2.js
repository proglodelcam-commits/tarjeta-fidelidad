
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js?v=18').then(reg => {
      console.log('PG del Campo SW registrado:', reg.scope);
    }).catch(err => console.warn('SW error:', err));
  });
}
