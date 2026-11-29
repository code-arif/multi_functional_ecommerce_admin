import { client } from './index'

export const cartApi = {
  list:           params       => client.get('/admin/carts', { params }),
  notifyCustomer: (uuid, data) => client.post(`/admin/carts/${uuid}/notify`, data),
  destroy:        uuid         => client.delete(`/admin/carts/${uuid}`),
}
