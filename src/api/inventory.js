import { client } from './index'

export const adminInventoryApi = {
  summary:         ()       => client.get('/admin/inventory/summary'),
  warehouses:      (params) => client.get('/admin/inventory/warehouses', { params }),
  storeWarehouse:  (data)   => client.post('/admin/inventory/warehouses', data),
  updateWarehouse: (id, d)  => client.put(`/admin/inventory/warehouses/${id}`, d),
  warehouseStocks: (params) => client.get('/admin/inventory/warehouse-stocks', { params }),
  transfers:       (params) => client.get('/admin/inventory/transfers', { params }),
  logs:            (params) => client.get('/admin/inventory/logs', { params }),
}
