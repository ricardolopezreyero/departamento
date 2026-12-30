// Recibe los avisos aunque la app esté cerrada. No guarda páginas ni datos: solo enseña el aviso y abre el rooftop al tocarlo
self.addEventListener('push', (e) => {
  let d = {}; try { d = e.data.json(); } catch {}
  e.waitUntil(self.registration.showNotification(d.titulo || 'Departamento Ideal', { body: d.texto || 'Tienes un aviso en tu app.', icon: '/icono-512.png', tag: 'rooftop', lang: 'es-MX' }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((l) => { const c = l.find((x) => new URL(x.url).pathname === '/app'); return c ? c.focus() : self.clients.openWindow('/app#rooftop'); }));
});
