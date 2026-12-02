import React, { useMemo } from 'react';
import { AdminDataState } from '../services/adminService';

function formatINR(n: number) {
  return `₹${Math.round(n).toLocaleString('en-IN')}`;
}

export function OverviewPage({
  data,
  onNavigate,
}: {
  data: AdminDataState;
  onNavigate: (page: string) => void;
}) {
  const stats = useMemo(() => {
    const validOrders = data.orders.filter((o) => o.orderStatus !== 'CANCELLED');
    const totalRevenue = validOrders.reduce((s, o) => s + (o.total ?? 0), 0);
    const pendingOrders = data.orders.filter((o) => o.orderStatus === 'PENDING').length;
    const deliveredOrders = data.orders.filter((o) => o.orderStatus === 'DELIVERED').length;
    const totalCustomers = data.users.filter((u) => u.role === 'CUSTOMER').length;
    const totalDealers = data.users.filter((u) => u.role === 'DEALER').length;

    const productSales: Record<string, { name: string; qty: number; revenue: number }> = {};
    for (const order of validOrders) {
      for (const item of order.items ?? []) {
        const cur = productSales[item.productId] ?? {
          name: item.productName,
          qty: 0,
          revenue: 0,
        };
        cur.qty += item.quantity;
        cur.revenue += item.lineTotal;
        productSales[item.productId] = cur;
      }
    }

    const bestSelling = Object.entries(productSales)
      .map(([id, v]) => ({ id, ...v }))
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 6);

    return {
      totalOrders: data.orders.length,
      totalRevenue,
      totalCustomers,
      totalDealers,
      pendingOrders,
      deliveredOrders,
      bestSelling,
    };
  }, [data]);

  const recentOrders = useMemo(() => data.orders.slice(0, 6), [data.orders]);

  return (
    <>
      <div className="kpi-grid">
        <div className="card">
          <div className="kpi-label">Total Orders</div>
          <div className="kpi-value">{stats.totalOrders}</div>
          <div className="kpi-sub">Real-time Firestore sync</div>
        </div>
        <div className="card">
          <div className="kpi-label">Total Revenue</div>
          <div className="kpi-value">{formatINR(stats.totalRevenue)}</div>
          <div className="kpi-sub">Excludes cancelled orders</div>
        </div>
        <div className="card">
          <div className="kpi-label">Total Customers</div>
          <div className="kpi-value">{stats.totalCustomers}</div>
          <div className="kpi-sub">Registered retail accounts</div>
        </div>
        <div className="card">
          <div className="kpi-label">Total Dealers</div>
          <div className="kpi-value">{stats.totalDealers}</div>
          <div className="kpi-sub">
            {data.dealers.filter((d) => d.approvalStatus === 'PENDING').length} pending approval
          </div>
        </div>
        <div className="card">
          <div className="kpi-label">Pending Orders</div>
          <div className="kpi-value">{stats.pendingOrders}</div>
          <div className="kpi-sub">Awaiting confirmation</div>
        </div>
        <div className="card">
          <div className="kpi-label">Delivered Orders</div>
          <div className="kpi-value">{stats.deliveredOrders}</div>
          <div className="kpi-sub">Completed deliveries</div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Best-Selling Products (Live from Orders)</h2>
          <button className="btn btn-secondary btn-sm" onClick={() => onNavigate('reports')}>
            View Full Reports
          </button>
        </div>
        {stats.bestSelling.length === 0 ? (
          <p style={{ color: 'var(--muted)', fontSize: 13 }}>
            No completed or active order items yet. Best-selling analytics compute automatically as orders arrive.
          </p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Units Sold</th>
                  <th>Revenue</th>
                </tr>
              </thead>
              <tbody>
                {stats.bestSelling.map((p) => (
                  <tr key={p.id}>
                    <td><strong>{p.name}</strong></td>
                    <td>{p.qty}</td>
                    <td>{formatINR(p.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Recent Live Orders</h2>
          <button className="btn btn-secondary btn-sm" onClick={() => onNavigate('orders')}>
            Manage All Orders
          </button>
        </div>
        {recentOrders.length === 0 ? (
          <p style={{ color: 'var(--muted)', fontSize: 13 }}>
            Waiting for live mobile orders from Firestore...
          </p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Order #</th>
                  <th>Customer</th>
                  <th>Type</th>
                  <th>Total</th>
                  <th>Payment</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentOrders.map((o) => (
                  <tr key={o.id}>
                    <td><strong>{o.orderNumber}</strong></td>
                    <td>{o.customerName}</td>
                    <td>{o.orderType}</td>
                    <td>{formatINR(o.total)}</td>
                    <td>{o.paymentMethod} ({o.paymentStatus})</td>
                    <td>
                      <span
                        className={`badge ${
                          o.orderStatus === 'DELIVERED'
                            ? 'badge-success'
                            : o.orderStatus === 'CANCELLED'
                              ? 'badge-danger'
                              : 'badge-warning'
                        }`}
                      >
                        {o.orderStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
