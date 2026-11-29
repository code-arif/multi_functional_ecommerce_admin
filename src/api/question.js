import { client } from './index'

export const questionApi = {
  list:             params             => client.get('/admin/questions', { params }),
  answer:           (uuid, data)       => client.post(`/admin/questions/${uuid}/answer`, data),
  toggleVisibility: (uuid, is_public)  => client.patch(`/admin/questions/${uuid}/visibility`, { is_public }),
  destroy:          uuid               => client.delete(`/admin/questions/${uuid}`),
}
