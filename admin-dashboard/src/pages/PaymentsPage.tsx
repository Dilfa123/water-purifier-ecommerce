import React from 'react';
import { PaymentRecord } from '../types';

export function PaymentsPage({ payments }: { payments: PaymentRecord[] }) {
  return (
    <div className="card">
      <div className="card-header">
        <h2 className="card-title">Payment Transactions ({payments.length})</h2>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Order #</th>
              <th>Method</th>
              <th>Amount</th>
              <th>Status</th>
              <th>Razorpay Order ID</th>
              <th>Razorpay Payment ID</th>
            </tr>
          </thead>
          <tbody>
            {payments.map((p) => (
              <tr key={p.id}>
                <td><strong>{p.orderNumber}</strong></td>
                <td>{p.method}</td>
                <td>₹{p.amount.toLocaleString('en-IN')}</td>
                <td>
                  <span
                    className={`badge ${
                      p.status === 'PAID'
                        ? 'badge-success'
                        : p.status === 'FAILED'
                          ? 'badge-danger'
                          : 'badge-warning'
                    }`}
                  >
                    {p.status}
                  </span>
                </td>
                <td>{p.razorpayOrderId ?? '—'}</td>
                <td>{p.razorpayPaymentId ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
