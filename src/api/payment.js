import { client } from './index'

export const paymentGatewayApi = {
  list:         ()         => client.get('/admin/payments/gateways'),
  trashed:      ()         => client.get('/admin/payments/gateways/trashed'),
  show:         (id)       => client.get(`/admin/payments/gateways/${id}`),
  store:        (data)     => client.post('/admin/payments/gateways', data),
  update:       (id, data) => client.put(`/admin/payments/gateways/${id}`, data),
  toggle:       (id)       => client.patch(`/admin/payments/gateways/${id}/toggle`),
  restore:      (id)       => client.post(`/admin/payments/gateways/${id}/restore`),
  reorder:      (order)    => client.post('/admin/payments/gateways/reorder', { order }),
  destroy:      (id)       => client.delete(`/admin/payments/gateways/${id}`),
  transactions: (params)   => client.get('/admin/payments/transactions', { params }),
}
