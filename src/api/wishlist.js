import { client } from './index'

export const wishlistApi = {
  list:           params       => client.get('/admin/wishlists', { params }),
  notifyCustomer: (uuid, data) => client.post(`/admin/wishlists/${uuid}/notify`, data),
  destroy:        uuid         => client.delete(`/admin/wishlists/${uuid}`),
}
