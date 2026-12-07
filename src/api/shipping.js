import { client } from './index'

export const shippingApi = {
  // SLA Summary
  summary: () => client.get('/admin/shipping/summary'),

  // Shipments & Tracking
  shipments:            params     => client.get('/admin/shipping/shipments', { params }),
  showShipment:         uuid       => client.get(`/admin/shipping/shipments/${uuid}`),
  createShipment:       data       => client.post('/admin/shipping/shipments', data),
  assignCourier:        (uuid, d)  => client.post(`/admin/shipping/shipments/${uuid}/assign-courier`, d),
  updateShipmentStatus: (uuid, d)  => client.post(`/admin/shipping/shipments/${uuid}/status`, d),
  bulkShipmentStatus:   data       => client.post('/admin/shipping/shipments/bulk-status', data),
  shipmentAwb:          uuid       => client.get(`/admin/shipping/shipments/${uuid}/awb`, { responseType: 'blob' }),
  shipmentPackingSlip:  uuid       => client.get(`/admin/shipping/shipments/${uuid}/packing-slip`, { responseType: 'blob' }),

  // Pickup Requests
  pickups:        params => client.get('/admin/shipping/pickups', { params }),
  schedulePickup: uuid   => client.post(`/admin/shipping/pickups/${uuid}/schedule`),
  markPickedUp:   uuid   => client.post(`/admin/shipping/pickups/${uuid}/picked-up`),

  // Couriers
  couriers:      params     => client.get('/admin/shipping/couriers', { params }),
  createCourier: data       => client.post('/admin/shipping/couriers', data),
  updateCourier: (uuid, d)  => client.put(`/admin/shipping/couriers/${uuid}`, d),
  deleteCourier: uuid       => client.delete(`/admin/shipping/couriers/${uuid}`),

  // Zones
  zones:      params     => client.get('/admin/shipping/zones', { params }),
  createZone: data       => client.post('/admin/shipping/zones', data),
  updateZone: (uuid, d)  => client.put(`/admin/shipping/zones/${uuid}`, d),
  deleteZone: uuid       => client.delete(`/admin/shipping/zones/${uuid}`),

  // Rates & Calculator
  rates:         params     => client.get('/admin/shipping/rates', { params }),
  createRate:    data       => client.post('/admin/shipping/rates', data),
  updateRate:    (uuid, d)  => client.put(`/admin/shipping/rates/${uuid}`, d),
  deleteRate:    uuid       => client.delete(`/admin/shipping/rates/${uuid}`),
  calculateRate: data       => client.post('/admin/shipping/rates/calculate', data),
}
