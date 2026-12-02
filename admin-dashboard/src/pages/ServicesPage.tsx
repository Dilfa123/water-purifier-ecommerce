import React, { useState } from 'react';
import { updateServiceRequest } from '../services/adminService';
import { ServiceRequestRecord, ServiceStatus } from '../types';

const SERVICE_STATUSES: ServiceStatus[] = [
  'PENDING',
  'SCHEDULED',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED',
];

export function ServicesPage({ services }: { services: ServiceRequestRecord[] }) {
  const [techInputs, setTechInputs] = useState<Record<string, string>>({});

  return (
    <div className="card">
      <div className="card-header">
        <h2 className="card-title">Service Requests ({services.length})</h2>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Customer</th>
              <th>Service & Model</th>
              <th>Preferred Slot</th>
              <th>Address</th>
              <th>Technician</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {services.map((s) => {
              const techValue = techInputs[s.id] ?? s.technicianName ?? '';
              return (
                <tr key={s.id}>
                  <td>
                    <strong>{s.customerName}</strong>
                    <div style={{ fontSize: 11, color: 'var(--muted)' }}>{s.phone}</div>
                  </td>
                  <td>
                    <div>{s.serviceType.replace('_', ' ')}</div>
                    <div style={{ fontSize: 11, color: 'var(--muted)' }}>{s.productName}</div>
                  </td>
                  <td>{s.preferredDate} • {s.preferredSlot}</td>
                  <td>{s.addressText}</td>
                  <td>
                    <div className="row-actions">
                      <input
                        className="input"
                        style={{ width: 130 }}
                        placeholder="Technician"
                        value={techValue}
                        onChange={(e) =>
                          setTechInputs({ ...techInputs, [s.id]: e.target.value })
                        }
                      />
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() =>
                          void updateServiceRequest(s.id, s.status, techValue)
                        }
                      >
                        Assign
                      </button>
                    </div>
                  </td>
                  <td>
                    <select
                      className="select"
                      value={s.status}
                      onChange={(e) =>
                        void updateServiceRequest(
                          s.id,
                          e.target.value as ServiceStatus,
                          techValue
                        )
                      }
                    >
                      {SERVICE_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
