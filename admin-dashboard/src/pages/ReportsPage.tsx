import React, { useMemo } from 'react';
import { AdminDataState } from '../services/adminService';

export function ReportsPage({ data }: { data: AdminDataState }) {
  const analytics = useMemo(() => {
    const activeOrders = data.orders.filter((o) => o.orderStatus !== 'CANCELLED');
    const retailRevenue = activeOrders
      .filter((o) => o.orderType === 'RETAIL')
      .reduce((s, o) => s + o.total, 0);
    const wholesaleRevenue = activeOrders
      .filter((o) => o.orderType === 'WHOLESALE')
      .reduce((s, o) => s + o.total, 0);
    const lowStock = data.products.filter((p) => p.stock <= 10);

    const byCategory: Record<string, number> = {};
    for (const o of activeOrders) {
      for (const item of o.items) {
        const prod = data.products.find((p) => p.id === item.productId);
        const cat = prod?.categoryName ?? 'Other';
        byCategory[cat] = (byCategory[cat] ?? 0) + item.lineTotal;
      }
    }

    return {
      retailRevenue,
      wholesaleRevenue,
      lowStock,
      byCategory: Object.entries(byCategory),
    };
  }, [data]);

  const exportCsv = () => {
    const header = 'OrderNumber,Customer,Type,Subtotal,Delivery,Total,Payment,Status\n';
    const rows = data.orders
      .map(
        (o) =>
          `"${o.orderNumber}","${o.customerName}","${o.orderType}",${o.subtotal},${o.deliveryCharge},${o.total},"${o.paymentStatus}","${o.orderStatus}"`
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `califnco-orders-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <div className="kpi-grid">
        <div className="card">
          <div className="kpi-label">Retail Revenue</div>
          <div className="kpi-value">
            ₹{Math.round(analytics.retailRevenue).toLocaleString('en-IN')}
          </div>
        </div>
        <div className="card">
          <div className="kpi-label">Wholesale Dealer Revenue</div>
          <div className="kpi-value">
            ₹{Math.round(analytics.wholesaleRevenue).toLocaleString('en-IN')}
          </div>
        </div>
        <div className="card">
          <div className="kpi-label">Low Stock Products (&le;10)</div>
          <div className="kpi-value">{analytics.lowStock.length}</div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Revenue by Category</h2>
          <button className="btn btn-primary btn-sm" onClick={exportCsv}>
            Export Orders CSV
          </button>
        </div>
        {analytics.byCategory.length === 0 ? (
          <p style={{ color: 'var(--muted)', fontSize: 13 }}>
            Category sales breakdown populates automatically as orders are created.
          </p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Category</th>
                <th>Revenue</th>
              </tr>
            </thead>
            <tbody>
              {analytics.byCategory.map(([cat, rev]) => (
                <tr key={cat}>
                  <td><strong>{cat}</strong></td>
                  <td>₹{Math.round(rev).toLocaleString('en-IN')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="card">
        <h2 className="card-title" style={{ marginBottom: 10 }}>
          Low Stock Inventory Alerts
        </h2>
        {analytics.lowStock.length === 0 ? (
          <p style={{ color: 'var(--muted)', fontSize: 13 }}>
            All products currently have healthy stock (&gt; 10 units).
          </p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Product</th>
                <th>SKU</th>
                <th>Remaining Stock</th>
              </tr>
            </thead>
            <tbody>
              {analytics.lowStock.map((p) => (
                <tr key={p.id}>
                  <td>{p.name}</td>
                  <td>{p.sku}</td>
                  <td><span className="badge badge-danger">{p.stock}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
