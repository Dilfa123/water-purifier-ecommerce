import React from 'react';
import { OrderRecord, UserRecord } from '../types';

export function CustomersPage({
  users,
  orders,
}: {
  users: UserRecord[];
  orders: OrderRecord[];
}) {
  const customers = users.filter((u) => u.role === 'CUSTOMER');

  return (
    <div className="card">
      <div className="card-header">
        <h2 className="card-title">Customers ({customers.length})</h2>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Phone</th>
              <th>Status</th>
              <th>Orders</th>
              <th>Total Spend</th>
            </tr>
          </thead>
          <tbody>
            {customers.map((c) => {
              const custOrders = orders.filter((o) => o.userId === c.uid);
              const spend = custOrders
                .filter((o) => o.orderStatus !== 'CANCELLED')
                .reduce((s, o) => s + (o.total ?? 0), 0);
              return (
                <tr key={c.uid}>
                  <td><strong>{c.name}</strong></td>
                  <td>{c.email}</td>
                  <td>{c.phone}</td>
                  <td>
                    <span className="badge badge-success">{c.accountStatus}</span>
                  </td>
                  <td>{custOrders.length}</td>
                  <td>₹{spend.toLocaleString('en-IN')}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
