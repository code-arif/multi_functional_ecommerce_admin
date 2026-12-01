import { client } from './index'

export const cartApi = {
  list:           params       => client.get('/admin/carts', { params }),
  notifyCustomer: (uuid, data) => client.post(`/admin/carts/${uuid}/notify`, data),
  bulkNotify:     data         => client.post('/admin/carts/bulk-notify', data),
  bulkDestroy:    data         => client.post('/admin/carts/bulk-delete', data),
  destroy:        uuid         => client.delete(`/admin/carts/${uuid}`),
}
