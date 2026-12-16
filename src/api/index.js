import axios from 'axios'
import { useToast } from 'vue-toastification'
import { askForCode } from '@ecom/ui/composables/useTwoFactorChallenge.js'

const BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1'

export const client = axios.create({ baseURL: BASE, headers: { Accept: 'application/json' }, timeout: 20000 })

client.interceptors.request.use(cfg => {
  const t = localStorage.getItem('admin_token')
  if (t) cfg.headers.Authorization = `Bearer ${t}`
  return cfg
})

// SEC-10: a bearer token lives 480 minutes by default. On a 401, swap it for a
// fresh one once and replay the request. Requests that fail at the same time
// share one refresh call, so only one token rotation happens.
let refreshing = null

function refreshToken() {
  if (!refreshing) {
    refreshing = client
      .post('/auth/refresh', null, { _skipAuthRefresh: true })
      .then(res => {
        const t = res.data?.data?.token
        if (!t) throw new Error('Refresh returned no token.')
        localStorage.setItem('admin_token', t)
        return t
      })
      .finally(() => { refreshing = null })
  }
  return refreshing
}

function clearSession() {
  localStorage.removeItem('admin_token')
  if (window.location.pathname !== '/login') {
    window.location.href = '/login'
  }
}

client.interceptors.response.use(r => r, async err => {
  const url = err.config?.url || ''
  const isLoginReq = url.includes('/auth/admin/login')
  const isRefreshReq = url.includes('/auth/refresh')
  if (err.response?.status === 401 && !isLoginReq) {
    if (!isRefreshReq && !err.config?._retried && localStorage.getItem('admin_token')) {
      try {
        await refreshToken()
        err.config._retried = true
        return client.request(err.config)
      } catch (refreshErr) {
        // A 401 on refresh already cleared the session. Any other failure (a
        // 500, a network drop) keeps the token and reports the first error.
        if (refreshErr?.response?.status !== 401) return Promise.reject(err)
      }
    }
    clearSession()
  }
  if (err.response?.status === 403 && !isLoginReq)  useToast().error(err.response?.data?.message || 'Access denied.')
  if (err.response?.status === 500)  useToast().error('Server error. Please try again.')

  // A money action wants a two-factor code: ask, then replay it once with the
  // code in the header. The server remembers the confirmation for its window.
  if (
    err.response?.status === 423
    && err.response?.data?.code === 'two_factor_required'
    && !err.config?._twoFactorRetry
  ) {
    const code = await askForCode(err.response.data.message)
    if (code) {
      err.config._twoFactorRetry = true
      err.config.headers = { ...(err.config.headers || {}), 'X-2FA-Code': code }
      return client.request(err.config)
    }
  }

  return Promise.reject(err)
})

// Auth
export const authApi = {
  login:         d  => client.post('/auth/admin/login', d),
  logout:        () => client.post('/auth/logout'),
  me:            () => client.get('/auth/me'),
  myPermissions: () => client.get('/auth/my-permissions'),
}

// Two-factor (P4.6)
export const twoFactorApi = {
  status:   () => client.get('/auth/2fa/status'),
  enrol:    () => client.post('/auth/2fa/enrol'),
  confirm:  code => client.post('/auth/2fa/confirm', { code }),
  challenge: code => client.post('/auth/2fa/challenge', { code }),
  disable:  password => client.delete('/auth/2fa', { data: { password } }),
}

// Dashboard
export const dashboardApi = { stats: () => client.get('/admin/dashboard') }

// Products
export const productApi = {
  list:        p => client.get('/admin/products', { params: p }),
  show:        uuid => client.get(`/admin/products/${uuid}`),
  store:       d => client.post('/admin/products', d, { headers: { 'Content-Type': 'multipart/form-data' } }),
  update:       (uuid,d) => client.post(`/admin/products/${uuid}?_method=PUT`, d, { headers: { 'Content-Type': 'multipart/form-data' } }),
  updateStatus: (uuid,d) => client.patch(`/admin/products/${uuid}/status`, d),
  moderation:   p => client.get('/admin/products/moderation', { params: p }),
  approve:      uuid => client.post(`/admin/products/${uuid}/approve`),
  reject:       (uuid,d) => client.post(`/admin/products/${uuid}/reject`, d),
  destroy:      uuid => client.delete(`/admin/products/${uuid}`),
  uploadImage: f => client.post('/admin/products/upload-image', f, { headers: { 'Content-Type': 'multipart/form-data' } }),
  uploadVideo: f => client.post('/admin/products/upload-video', f, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 120000 }),
  import: d => client.post('/admin/products/import', d),
  submitForReview: d => client.post('/admin/products/submit-for-review', d),
}

// Categories
export { categoryApi } from './category'

// Brands
export const brandApi = {
  list:    p  => client.get('/admin/brands', { params: p }),
  show:    uuid => client.get(`/admin/brands/${uuid}`),
  store:   d  => client.post('/admin/brands/store', d, { headers: { 'Content-Type': 'multipart/form-data' } }),
  update:  (id,d) => client.post(`/admin/brands/${id}/update?_method=PUT`, d, { headers: { 'Content-Type': 'multipart/form-data' } }),
  approve: uuid => client.post(`/admin/brands/${uuid}/approve`),
  reject:  (uuid, d = {}) => client.post(`/admin/brands/${uuid}/reject`, d),
  destroy: id => client.delete(`/admin/brands/${id}/delete`),
}

// Orders
export const orderApi = {
  list:         p      => client.get('/admin/orders', { params: p }),
  stats:        p      => client.get('/admin/orders/stats', { params: p }),
  show:         id     => client.get(`/admin/orders/${id}`),
  updateStatus: (id,d) => client.patch(`/admin/orders/${id}/status`, d),
  bulkStatus:   d      => client.post('/admin/orders/bulk-status', d),
  updateNote:   (id,d) => client.patch(`/admin/orders/${id}/note`, d),
  dispatch:     (id,d) => client.post(`/admin/orders/${id}/dispatch`, d),
  packingSlip:  id     => client.get(`/admin/orders/${id}/packing-slip`),
}

// Returns & COD Collections
export const returnApi = {
  list:      p      => client.get('/admin/returns', { params: p }),
  show:      id     => client.get(`/admin/returns/${id}`),
  arbitrate: (id,d) => client.patch(`/admin/returns/${id}/arbitrate`, d),
  submitQc:  (id,d) => client.post(`/admin/returns/${id}/qc`, d),
}

export const codCollectionApi = {
  list:   p      => client.get('/admin/finance/cod-collections', { params: p }),
  remit:  (id,d) => client.post(`/admin/finance/cod-collections/${id}/remit`, d),
  settle: id     => client.post(`/admin/finance/cod-collections/${id}/settle`),
}

// Finance console (P5): commissions, payouts, settlements, COD
// Route keys are uuids: every finance model binds by its public uuid.
export const financeApi = {
  commissions:        p  => client.get('/admin/finance/commissions', { params: p }),
  approveCommission:  id => client.post(`/admin/finance/commissions/${id}/approve`),

  payouts:        p   => client.get('/admin/finance/payouts', { params: p }),
  payoutSummary:  ()  => client.get('/admin/finance/payouts/summary'),
  approvePayout:  id  => client.post(`/admin/finance/payouts/${id}/approve`),
  rejectPayout:   (id, d) => client.post(`/admin/finance/payouts/${id}/reject`, d),
  completePayout: id  => client.post(`/admin/finance/payouts/${id}/complete`),

  settlements:        p => client.get('/admin/finance/settlements', { params: p }),
  generateSettlement: d => client.post('/admin/finance/settlements/generate', d),
  finalizeSettlement: id => client.post(`/admin/finance/settlements/${id}/finalize`),

  codCollections: p => client.get('/admin/finance/cod-collections', { params: p }),
  remitCod:  (id, d) => client.post(`/admin/finance/cod-collections/${id}/remit`, d),
  settleCod: id     => client.post(`/admin/finance/cod-collections/${id}/settle`),
}

// Coupons
export const couponApi = {
  list:    p      => client.get('/admin/coupons', { params: p }),
  store:   d      => client.post('/admin/coupons', d),
  update:  (id,d) => client.put(`/admin/coupons/${id}`, d),
  destroy: id     => client.delete(`/admin/coupons/${id}`),
}

// Reviews
export const reviewApi = {
  list:    p  => client.get('/admin/reviews', { params: p }),
  approve: id => client.post(`/admin/reviews/${id}/approve`),
  reject:  id => client.post(`/admin/reviews/${id}/reject`),
  destroy: id => client.delete(`/admin/reviews/${id}`),
}

// Banners (Modules/Cms)
export const bannerApi = {
  list:       p => client.get('/admin/banners', { params: p }),
  show:       id => client.get(`/admin/banners/${id}`),
  store:      d  => client.post('/admin/banners', d, { headers: { 'Content-Type': 'multipart/form-data' } }),
  update:     (id,d) => client.post(`/admin/banners/${id}?_method=PUT`, d, { headers: { 'Content-Type': 'multipart/form-data' } }),
  toggle:     id => client.post(`/admin/banners/${id}/toggle`),
  bulkStatus: d  => client.post('/admin/banners/bulk-status', d),
  destroy:    id => client.delete(`/admin/banners/${id}`),
}

// Affiliate
export const affiliateApi = {
  list: p => client.get('/admin/affiliate-products', { params: p }),
  store: d => client.post('/admin/affiliate-products/store', d, { headers: { 'Content-Type': 'multipart/form-data' } }),
  update: (id,d) => client.post('/admin/affiliate-products/'+id+'/update', d, { headers: { 'Content-Type': 'multipart/form-data' } }),
  destroy: id => client.delete('/admin/affiliate-products/'+id+'/delete'),
}

// CMS Pages (Modules/Cms)
export const cmsApi = {
  list:       p => client.get('/admin/pages', { params: p }),
  show:       id => client.get(`/admin/pages/${id}`),
  store:      d  => client.post('/admin/pages', d),
  update:     (id,d) => client.put(`/admin/pages/${id}`, d),
  toggle:     id => client.post(`/admin/pages/${id}/toggle`),
  bulkStatus: d  => client.post('/admin/pages/bulk-status', d),
  destroy:    id => client.delete(`/admin/pages/${id}`),
}

// Settings
export const settingsApi = {
  list:   ()    => client.get('/admin/settings'),
  update: d     => client.post('/admin/settings', d),
  upload: (k,f) => { const fd=new FormData(); fd.append('key',k); fd.append('file',f); return client.post('/admin/settings/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } }) },
}

// Customers / Users (Modules/Customer)
export const customerApi = {
  list:         p        => client.get('/admin/customers', { params: p }),
  stats:        ()       => client.get('/admin/customers/stats'),
  show:         id       => client.get(`/admin/customers/${id}`),
  store:        d        => client.post('/admin/customers', d),
  update:       (id, d)  => client.put(`/admin/customers/${id}`, d),
  updateStatus: (id, s)  => client.patch(`/admin/customers/${id}/status`, { status: s }),
  destroy:      id       => client.delete(`/admin/customers/${id}`),
}

export const userApi = customerApi

// Reports
export const reportApi = {
  sales:          p => client.get('/admin/reports/sales', { params: p }),
  topProducts:    p => client.get('/admin/reports/top-products', { params: p }),
  ordersByStatus: () => client.get('/admin/reports/orders-by-status'),
  customerGrowth: p => client.get('/admin/reports/customer-growth', { params: p }),
}

// Invoices
export const invoiceApi = {
  saleList:      p => client.get('/admin/invoices/sales', { params: p }),
  saleShow:      id => client.get(`/admin/invoices/sales/${id}`),
  saleStore:     d => client.post('/admin/invoices/sales', d),
  saleUpdate:    (id,d) => client.put(`/admin/invoices/sales/${id}`, d),
  purchaseList:  p => client.get('/admin/invoices/purchases', { params: p }),
  purchaseShow:  id => client.get(`/admin/invoices/purchases/${id}`),
  purchaseStore: d => client.post('/admin/invoices/purchases', d),
  purchaseUpdate: (id,d) => client.put(`/admin/invoices/purchases/${id}`, d),
}

// Chat
export const chatApi = {
  rooms:       p       => client.get('/admin/chat/rooms', { params: p }),
  messages:    (id,p)  => client.get(`/admin/chat/room/${id}/messages`, { params: p }),
  send:        (id,d)  => client.post(`/admin/chat/room/${id}/messages`, d),
  close:       id      => client.post(`/admin/chat/room/${id}/close`),
}

// Audit trail (P5)
export const activityApi = {
  list: p => client.get('/admin/logs', { params: p }),
  show: uuid => client.get(`/admin/logs/${uuid}`),
}

// Support operations (P5): routing, priority, canned replies
export const supportOpsApi = {
  tickets:  p => client.get('/admin/support/tickets', { params: p }),
  show:     uuid => client.get(`/admin/support/tickets/${uuid}`),
  assign:   (uuid, userId) => client.patch(`/admin/support/tickets/${uuid}/assign`, { assigned_to: userId }),
  priority: (uuid, priority) => client.patch(`/admin/support/tickets/${uuid}/priority`, { priority }),
  status:   (uuid, status) => client.patch(`/admin/support/tickets/${uuid}/status`, { status }),
  reply:    (uuid, message) => client.post(`/admin/support/tickets/${uuid}/messages`, { message }),
  canned:   p => client.get('/admin/support/canned-responses', { params: p }),
  createCanned: d => client.post('/admin/support/canned-responses', d),
  updateCanned: (id, d) => client.put(`/admin/support/canned-responses/${id}`, d),
  deleteCanned: id => client.delete(`/admin/support/canned-responses/${id}`),
}

// Search insights (P6): analytics, zero-result report, engine status, reindex
export const searchApi = {
  analytics:   p => client.get('/admin/search/analytics', { params: p }),
  zeroResults: p => client.get('/admin/search/zero-results', { params: p }),
  popular:     p => client.get('/admin/search/popular', { params: p }),
  status:      () => client.get('/admin/search/status'),
  reindex:     () => client.post('/admin/search/reindex'),
}

// Notifications & RBAC
export { notificationApi } from './notification'
export { vendorApi } from './vendor'
export { wishlistApi } from './wishlist'
export { cartApi } from './cart'
export { questionApi } from './question'
export { shippingApi } from './shipping'
export { adminInventoryApi } from './inventory'
export { paymentGatewayApi } from './payment'
export { roleApi, adminStaffApi } from './role'
export { permissionApi } from './permission'
