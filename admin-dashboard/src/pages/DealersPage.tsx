import React, { useState } from 'react';
import { reviewDealer } from '../services/adminService';
import { DealerApplication, OrderRecord, UserRecord } from '../types';

export function DealersPage({
  dealers,
  users,
  orders,
}: {
  dealers: DealerApplication[];
  users: UserRecord[];
  orders: OrderRecord[];
}) {
  const [historyDealer, setHistoryDealer] = useState<DealerApplication | null>(
    null
  );
  const [busyId, setBusyId] = useState<string | null>(null);

  const handleAction = async (
    userId: string,
    decision: 'APPROVED' | 'REJECTED' | 'SUSPENDED'
  ) => {
    setBusyId(userId);
    try {
      await reviewDealer(userId, decision);
    } finally {
      setBusyId(null);
    }
  };

  const dealerOrders = historyDealer
    ? orders.filter((o) => o.userId === historyDealer.userId)
    : [];

  return (
    <>
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Dealer Applications & Accounts ({dealers.length})</h2>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Business Name</th>
                <th>Contact</th>
                <th>Approval</th>
                <th>Account Status</th>
                <th>Orders</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {dealers.map((d) => {
                const userRec = users.find((u) => u.uid === d.userId);
                const count = orders.filter((o) => o.userId === d.userId).length;
                return (
                  <tr key={d.userId}>
                    <td><strong>{d.businessName}</strong></td>
                    <td>
                      <div>{d.email}</div>
                      <div style={{ fontSize: 11, color: 'var(--muted)' }}>{d.phone}</div>
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          d.approvalStatus === 'APPROVED'
                            ? 'badge-success'
                            : d.approvalStatus === 'REJECTED'
                              ? 'badge-danger'
                              : 'badge-warning'
                        }`}
                      >
                        {d.approvalStatus}
                      </span>
                    </td>
                    <td>{userRec?.accountStatus ?? 'PENDING'}</td>
                    <td>{count}</td>
                    <td>
                      <div className="row-actions">
                        {d.approvalStatus !== 'APPROVED' ? (
                          <button
                            className="btn btn-primary btn-sm"
                            disabled={busyId === d.userId}
                            onClick={() => void handleAction(d.userId, 'APPROVED')}
                          >
                            Approve
                          </button>
                        ) : null}
                        {d.approvalStatus === 'PENDING' ? (
                          <button
                            className="btn btn-danger btn-sm"
                            disabled={busyId === d.userId}
                            onClick={() => void handleAction(d.userId, 'REJECTED')}
                          >
                            Reject
                          </button>
                        ) : null}
                        {userRec?.accountStatus !== 'SUSPENDED' ? (
                          <button
                            className="btn btn-danger btn-sm"
                            disabled={busyId === d.userId}
                            onClick={() => void handleAction(d.userId, 'SUSPENDED')}
                          >
                            Suspend
                          </button>
                        ) : null}
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => setHistoryDealer(d)}
                        >
                          Orders
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {historyDealer ? (
        <div className="modal-backdrop">
          <div className="modal-card">
            <div className="card-header" style={{ marginBottom: 0 }}>
              <h3 style={{ margin: 0 }}>
                Orders for {historyDealer.businessName}
              </h3>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => setHistoryDealer(null)}
              >
                Close
              </button>
            </div>
            {dealerOrders.length === 0 ? (
              <p style={{ color: 'var(--muted)', fontSize: 13 }}>
                No wholesale orders placed by this dealer yet.
              </p>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Order #</th>
                    <th>Items</th>
                    <th>Total</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {dealerOrders.map((o) => (
                    <tr key={o.id}>
                      <td>{o.orderNumber}</td>
                      <td>{o.items.length}</td>
                      <td>₹{o.total.toLocaleString('en-IN')}</td>
                      <td>{o.orderStatus}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      ) : null}
    </>
  );
}
