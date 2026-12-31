// Recibe los avisos aunque la app esté cerrada: rooftop, tickets y mudanzas. No guarda páginas ni datos: enseña el aviso y abre su parte al tocarlo
self.addEventListener('push', (e) => {
  let d = {}; try { d = e.data.json(); } catch {}
  e.waitUntil(self.registration.showNotification(d.titulo || 'Departamento Ideal', { body: d.texto || 'Tienes un aviso en tu app.', icon: '/icono-512.png', tag: d.tag || 'rooftop', data: d.ruta || '/app#rooftop', lang: 'es-MX' }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close(); const ruta = /^\/(app|equipo)#[a-z]+$/.test(e.notification.data) ? e.notification.data : '/app#rooftop', casa = ruta.split('#')[0];
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (l) => { const c = l.find((x) => new URL(x.url).pathname === casa); if (!c) return self.clients.openWindow(ruta); await c.focus(); c.postMessage({ ruta }); }));
});
