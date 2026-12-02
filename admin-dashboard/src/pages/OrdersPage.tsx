import React, { useState } from 'react';
import { updateOrderStatus } from '../services/adminService';
import { OrderRecord, OrderStatus } from '../types';

const STATUSES: OrderStatus[] = [
  'PENDING',
  'CONFIRMED',
  'PROCESSING',
  'SHIPPED',
  'DELIVERED',
  'CANCELLED',
];

export function OrdersPage({ orders }: { orders: OrderRecord[] }) {
  const [selected, setSelected] = useState<OrderRecord | null>(null);
  const [filter, setFilter] = useState<string>('ALL');

  const visible =
    filter === 'ALL' ? orders : orders.filter((o) => o.orderStatus === filter);

  return (
    <>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Real-Time Orders ({visible.length})</h2>
          <select
            className="select"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="ALL">All Statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Order #</th>
                <th>Customer / Dealer</th>
                <th>Type</th>
                <th>Total</th>
                <th>Payment</th>
                <th>Order Status</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((o) => (
                <tr key={o.id}>
                  <td><strong>{o.orderNumber}</strong></td>
                  <td>
                    <div>{o.customerName}</div>
                    <div style={{ fontSize: 11, color: 'var(--muted)' }}>
                      {o.customerPhone} • {o.customerEmail}
                    </div>
                  </td>
                  <td>{o.orderType}</td>
                  <td><strong>₹{o.total.toLocaleString('en-IN')}</strong></td>
                  <td>{o.paymentMethod} ({o.paymentStatus})</td>
                  <td>
                    <select
                      className="select"
                      value={o.orderStatus}
                      onChange={(e) =>
                        void updateOrderStatus(o.id, e.target.value as OrderStatus)
                      }
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => setSelected(o)}
                    >
                      Inspect
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {selected ? (
        <div className="modal-backdrop">
          <div className="modal-card">
            <div className="card-header" style={{ marginBottom: 0 }}>
              <h3 style={{ margin: 0 }}>Order {selected.orderNumber}</h3>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => setSelected(null)}
              >
                Close
              </button>
            </div>
            <div style={{ fontSize: 13 }}>
              <strong>Recipient:</strong> {selected.deliveryAddress?.name} ({selected.deliveryAddress?.phone})
              <br />
              <strong>Address:</strong> {selected.deliveryAddress?.addressLine},{' '}
              {selected.deliveryAddress?.city}, {selected.deliveryAddress?.state} -{' '}
              {selected.deliveryAddress?.postalCode}
            </div>
            <table>
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Qty</th>
                  <th>Unit ₹</th>
                  <th>Line ₹</th>
                </tr>
              </thead>
              <tbody>
                {selected.items.map((it) => (
                  <tr key={it.productId}>
                    <td>{it.productName}</td>
                    <td>{it.quantity}</td>
                    <td>₹{it.unitPrice}</td>
                    <td>₹{it.lineTotal}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div style={{ textAlign: 'right', fontSize: 14 }}>
              Subtotal: ₹{selected.subtotal} • Delivery: ₹{selected.deliveryCharge} •{' '}
              <strong>Total: ₹{selected.total}</strong>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
