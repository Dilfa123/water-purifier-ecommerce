import React, { useEffect, useState } from 'react';
import { loadStoreSettings, saveStoreSettings } from '../services/adminService';
import { StoreSettings } from '../types';

export function SettingsPage() {
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    void loadStoreSettings().then(setSettings);
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSavedMsg(null);
    setErr(null);
    try {
      await saveStoreSettings(settings);
      setSavedMsg('Store settings saved to Firestore (settings/store).');
    } catch (error) {
      setErr(error instanceof Error ? error.message : 'Unable to save settings.');
    }
  };

  if (!settings) {
    return <div className="card">Loading settings...</div>;
  }

  return (
    <form className="card" onSubmit={(e) => void handleSave(e)}>
      <h2 className="card-title" style={{ marginBottom: 14 }}>
        Store & Delivery Settings
      </h2>
      {savedMsg ? <div className="alert alert-success">{savedMsg}</div> : null}
      {err ? <div className="alert alert-error">{err}</div> : null}

      <div className="form-grid" style={{ marginTop: 10 }}>
        <div className="field">
          <label>Store Name</label>
          <input
            className="input"
            value={settings.storeName}
            onChange={(e) =>
              setSettings({ ...settings, storeName: e.target.value })
            }
          />
        </div>
        <div className="field">
          <label>Support Email</label>
          <input
            className="input"
            value={settings.supportEmail}
            onChange={(e) =>
              setSettings({ ...settings, supportEmail: e.target.value })
            }
          />
        </div>
        <div className="field">
          <label>Support Phone</label>
          <input
            className="input"
            value={settings.supportPhone}
            onChange={(e) =>
              setSettings({ ...settings, supportPhone: e.target.value })
            }
          />
        </div>
        <div className="field">
          <label>Retail Delivery Fee (₹)</label>
          <input
            className="input"
            type="number"
            value={settings.retailDeliveryFee}
            onChange={(e) =>
              setSettings({
                ...settings,
                retailDeliveryFee: Number(e.target.value),
              })
            }
          />
        </div>
        <div className="field">
          <label>Retail Free Delivery Threshold (₹)</label>
          <input
            className="input"
            type="number"
            value={settings.retailFreeThreshold}
            onChange={(e) =>
              setSettings({
                ...settings,
                retailFreeThreshold: Number(e.target.value),
              })
            }
          />
        </div>
        <div className="field">
          <label>Wholesale Free Delivery Threshold (₹)</label>
          <input
            className="input"
            type="number"
            value={settings.wholesaleFreeThreshold}
            onChange={(e) =>
              setSettings({
                ...settings,
                wholesaleFreeThreshold: Number(e.target.value),
              })
            }
          />
        </div>
      </div>

      <div style={{ marginTop: 16 }}>
        <button type="submit" className="btn btn-primary">
          Save Settings
        </button>
      </div>
    </form>
  );
}
