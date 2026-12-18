import { defineMiddleware } from 'astro:middleware';
import { currentAdmin } from '@/lib/auth';

// Every admin page and form POST goes through here, so handlers can rely on locals.admin.
export const onRequest = defineMiddleware((ctx, next) => {
  const path = ctx.url.pathname;
  if (path.startsWith('/admin') && path !== '/admin/login') {
    const admin = currentAdmin(ctx.cookies);
    if (!admin) return ctx.redirect('/admin/login');
    ctx.locals.admin = admin;
  }
  return next();
});
