/**
 * Which permission an admin SPA route needs.
 *
 * The list mirrors the `permission:` middleware on the admin API routes, so the
 * panel stops compiling and mounting a page whose every request is going to be
 * refused with a 403. Each rule is an "any of these" set, because the API gates
 * most list endpoints that way (`permission:products.view,products.manage`).
 *
 * Matching is on path prefixes, longest first, so `/products/:uuid` and
 * `/products/moderation` inherit the `products` rule without repeating it.
 * A path with no rule is open to every signed-in admin (the dashboard).
 */
const RULES = [
  { prefix: 'products', anyOf: ['products.view', 'products.manage'] },
  { prefix: 'wishlists', anyOf: ['products.view', 'products.manage'] },
  { prefix: 'questions', anyOf: ['products.view', 'products.manage'] },
  { prefix: 'carts', anyOf: ['orders.view', 'orders.manage', 'products.view'] },

  { prefix: 'orders', anyOf: ['orders.view', 'orders.manage'] },
  { prefix: 'returns', anyOf: ['orders.view', 'orders.manage'] },
  { prefix: 'invoices', anyOf: ['orders.view', 'orders.manage', 'finance.view'] },
  { prefix: 'transactions', anyOf: ['payments.view', 'finance.view', 'finance.manage'] },

  { prefix: 'shipping', anyOf: ['shipping.view', 'shipping.manage'] },

  { prefix: 'categories', anyOf: ['categories.view', 'categories.manage'] },
  { prefix: 'brands', anyOf: ['brands.view', 'brands.manage'] },
  { prefix: 'coupons', anyOf: ['coupons.view', 'coupons.manage'] },
  { prefix: 'reviews', anyOf: ['reviews.view', 'reviews.moderate'] },
  { prefix: 'campaigns', anyOf: ['promotions.view', 'promotions.manage', 'affiliate.view'] },
  { prefix: 'affiliate', anyOf: ['affiliate.view', 'affiliate.manage'] },

  { prefix: 'finance', anyOf: ['finance.view', 'finance.manage'] },
  { prefix: 'vendors', anyOf: ['vendors.view', 'vendors.manage'] },
  { prefix: 'shops', anyOf: ['vendors.view', 'vendors.manage'] },
  { prefix: 'vendor-payouts', anyOf: ['finance.payouts', 'finance.view', 'finance.manage'] },

  { prefix: 'users', anyOf: ['users.view', 'users.manage'] },
  { prefix: 'admins', anyOf: ['users.view', 'users.create', 'users.manage'] },
  { prefix: 'roles', anyOf: ['roles.view', 'roles.manage'] },
  { prefix: 'permissions', anyOf: ['permissions.view', 'permissions.manage'] },

  { prefix: 'cms', anyOf: ['cms.view', 'cms.manage'] },
  { prefix: 'banners', anyOf: ['banners.view', 'banners.manage'] },

  { prefix: 'emails', anyOf: ['notifications.view', 'notifications.send', 'notifications.manage'] },
  { prefix: 'notifications/manage', anyOf: ['notifications.manage', 'notifications.send'] },
  { prefix: 'notifications', anyOf: ['notifications.view', 'notifications.send', 'notifications.manage'] },
  { prefix: 'messages', anyOf: ['chat.view', 'chat.manage'] },
  { prefix: 'chat-dashboard', anyOf: ['chat.view', 'chat.manage'] },

  { prefix: 'activity-log', anyOf: ['logs.view', 'logs.export', 'logs.clean'] },
  { prefix: 'operations', anyOf: ['reports.view', 'reports.sales', 'reports.financial'] },
  { prefix: 'search/insights', anyOf: ['search.view', 'search.manage'] },
  { prefix: 'support', anyOf: ['chat.view', 'chat.manage'] },
  { prefix: 'reports', anyOf: ['reports.view', 'reports.sales', 'reports.financial'] },

  { prefix: 'settings', anyOf: ['settings.view', 'settings.edit', 'settings.manage'] },
]

const ordered = [...RULES].sort((a, b) => b.prefix.length - a.prefix.length)

function matches(path, prefix) {
  const base = `/${prefix}`
  return path === base || path.startsWith(`${base}/`)
}

/**
 * @param {string} path
 * @returns {string[]|null} the permissions that open this page, or null when it
 *   needs none beyond being signed in.
 */
export function requiredFor(path) {
  const clean = path.replace(/\/+$/, '') || '/'
  const rule = ordered.find((r) => matches(clean, r.prefix))
  return rule ? rule.anyOf : null
}

/**
 * Whether the signed-in admin may open a path.
 * @param {{ canAny: (perms: string[]) => boolean }} auth
 */
export function canVisit(auth, path) {
  const required = requiredFor(path)
  return !required || auth.canAny(required)
}
