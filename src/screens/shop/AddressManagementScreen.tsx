import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { WebView, WebViewMessageEvent } from 'react-native-webview';
import { FeedbackBanner } from '../../components/FeedbackBanner';
import { FormInput } from '../../components/FormInput';
import { PrimaryButton } from '../../components/PrimaryButton';
import { StatusBadge } from '../../components/StatusBadge';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../hooks/useAuth';
import {
  createUserAddress,
  fetchUserAddresses,
  removeUserAddress,
  setDefaultAddress,
} from '../../services/addressService';
import { Address } from '../../types';
import { validatePhone, validateRequiredText } from '../../utils/validation';

interface AddressManagementScreenProps {
  onSelectForCheckout?: (address: Address) => void;
}

const LEAFLET_HTML = `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <style>
    html, body, #map { margin: 0; padding: 0; width: 100%; height: 100%; font-family: sans-serif; }
    .hint { position: fixed; top: 10px; left: 10px; right: 10px; z-index: 999; background: rgba(15,23,42,0.86); color: #fff; padding: 8px 12px; border-radius: 8px; font-size: 12px; text-align: center; }
  </style>
</head>
<body>
  <div class="hint">Tap anywhere on OpenStreetMap to pin delivery coordinates</div>
  <div id="map"></div>
  <script>
    var map = L.map('map').setView([19.0760, 72.8777], 11);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap'
    }).addTo(map);
    var marker = L.marker([19.0760, 72.8777]).addTo(map);
    map.on('click', function(e) {
      marker.setLatLng(e.latlng);
      window.ReactNativeWebView.postMessage(JSON.stringify({
        lat: Number(e.latlng.lat.toFixed(6)),
        lng: Number(e.latlng.lng.toFixed(6))
      }));
    });
  </script>
</body>
</html>`;

export function AddressManagementScreen({
  onSelectForCheckout,
}: AddressManagementScreenProps) {
  const { firebaseUser, profile } = useAuth();
  const { colors } = useTheme();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [label, setLabel] = useState('Home');
  const [name, setName] = useState(profile?.name ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [addressLine, setAddressLine] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [instructions, setInstructions] = useState('');
  const [latitude, setLatitude] = useState<number>(19.076);
  const [longitude, setLongitude] = useState<number>(72.8777);

  const load = useCallback(async () => {
    if (!firebaseUser) {
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const list = await fetchUserAddresses(firebaseUser.uid);
      setAddresses(list);
      if (list.length === 0) {
        setShowForm(true);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load addresses.');
    } finally {
      setLoading(false);
    }
  }, [firebaseUser]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleMapMessage = async (event: WebViewMessageEvent) => {
    try {
      const coords = JSON.parse(event.nativeEvent.data) as {
        lat: number;
        lng: number;
      };
      setLatitude(coords.lat);
      setLongitude(coords.lng);

      // Reverse-geocode via free OpenStreetMap Nominatim API
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${coords.lat}&lon=${coords.lng}`,
        {
          headers: { 'User-Agent': 'CalifncoWaterPurifierApp/1.0' },
        }
      );
      if (res.ok) {
        const json = (await res.json()) as {
          display_name?: string;
          address?: {
            road?: string;
            suburb?: string;
            city?: string;
            town?: string;
            village?: string;
            state?: string;
            postcode?: string;
          };
        };
        const a = json.address;
        if (a) {
          if (!addressLine && (a.road || a.suburb)) {
            setAddressLine([a.road, a.suburb].filter(Boolean).join(', '));
          }
          setCity(a.city ?? a.town ?? a.village ?? city);
          setStateName(a.state ?? stateName);
          setPostalCode(a.postcode ?? postalCode);
        }
      }
    } catch {
      // Keep manual input usable if reverse geocoding is rate-limited.
    }
  };

  const handleSave = async () => {
    if (!firebaseUser) {
      return;
    }
    const err =
      validateRequiredText(name, 'Recipient name') ??
      validatePhone(phone) ??
      validateRequiredText(addressLine, 'Street address') ??
      validateRequiredText(city, 'City') ??
      validateRequiredText(stateName, 'State') ??
      (postalCode.trim().length < 5 ? 'Enter a valid postal code.' : null);

    if (err) {
      setError(err);
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const created = await createUserAddress(firebaseUser.uid, {
        label: label.trim() || 'Home',
        name: name.trim(),
        phone: phone.trim(),
        addressLine: addressLine.trim(),
        city: city.trim(),
        state: stateName.trim(),
        postalCode: postalCode.trim(),
        instructions: instructions.trim(),
        latitude,
        longitude,
        isDefault: addresses.length === 0,
      });
      setShowForm(false);
      await load();
      if (onSelectForCheckout) {
        onSelectForCheckout(created);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to save address.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.container}
    >
      <View style={styles.topRow}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>
          Delivery Addresses
        </Text>
        <Pressable onPress={() => setShowForm((s) => !s)}>
          <Text style={[styles.linkText, { color: colors.primary }]}>
            {showForm ? 'Close Form' : '+ Add New'}
          </Text>
        </Pressable>
      </View>

      <FeedbackBanner message={error} variant="error" />

      {showForm ? (
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
            Add Delivery Address
          </Text>

          <PrimaryButton
            title={`Pick Location on OpenStreetMap (${latitude.toFixed(4)}, ${longitude.toFixed(4)})`}
            variant="secondary"
            onPress={() => setMapOpen(true)}
          />

          <FormInput label="Label (Home / Office / Warehouse)" value={label} onChangeText={setLabel} />
          <FormInput label="Recipient Name" value={name} onChangeText={setName} />
          <FormInput
            label="Phone Number"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
          />
          <FormInput
            label="Address Line / Building / Street"
            value={addressLine}
            onChangeText={setAddressLine}
          />
          <FormInput label="City" value={city} onChangeText={setCity} />
          <FormInput label="State" value={stateName} onChangeText={setStateName} />
          <FormInput
            label="Postal Code"
            value={postalCode}
            onChangeText={setPostalCode}
            keyboardType="number-pad"
          />
          <FormInput
            label="Delivery Instructions (Optional)"
            value={instructions}
            onChangeText={setInstructions}
            placeholder="Near landmark, call on arrival..."
          />

          <PrimaryButton
            title="Save Address"
            onPress={() => void handleSave()}
            loading={saving}
          />
        </View>
      ) : null}

      {loading ? (
        <ActivityIndicator size="small" color={colors.primary} />
      ) : (
        addresses.map((addr) => (
          <View
            key={addr.id}
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={styles.topRow}>
              <Text style={[styles.addrTitle, { color: colors.textPrimary }]}>
                {addr.label} • {addr.name}
              </Text>
              {addr.isDefault ? (
                <StatusBadge label="Default" variant="success" />
              ) : null}
            </View>
            <Text style={[styles.addrText, { color: colors.textSecondary }]}>
              {addr.addressLine}, {addr.city}, {addr.state} - {addr.postalCode}
            </Text>
            <Text style={[styles.addrText, { color: colors.textSecondary }]}>
              Phone: {addr.phone}
            </Text>
            {addr.latitude && addr.longitude ? (
              <Text style={[styles.coords, { color: colors.primary }]}>
                Pin: {addr.latitude.toFixed(4)}, {addr.longitude.toFixed(4)}
              </Text>
            ) : null}

            <View style={styles.actionsRow}>
              {onSelectForCheckout ? (
                <View style={{ flex: 1 }}>
                  <PrimaryButton
                    title="Deliver Here"
                    onPress={() => onSelectForCheckout(addr)}
                  />
                </View>
              ) : null}
              {!addr.isDefault && firebaseUser ? (
                <Pressable
                  onPress={() =>
                    void setDefaultAddress(firebaseUser.uid, addr.id).then(load)
                  }
                  style={[styles.smallBtn, { borderColor: colors.border }]}
                >
                  <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '600' }}>
                    Set Default
                  </Text>
                </Pressable>
              ) : null}
              <Pressable
                onPress={() => void removeUserAddress(addr.id).then(load)}
                style={[styles.smallBtn, { borderColor: colors.border }]}
              >
                <Text style={{ color: colors.error, fontSize: 12, fontWeight: '600' }}>
                  Delete
                </Text>
              </Pressable>
            </View>
          </View>
        ))
      )}

      <Modal visible={mapOpen} animationType="slide" onRequestClose={() => setMapOpen(false)}>
        <View style={styles.mapModal}>
          <View style={[styles.mapHeader, { backgroundColor: colors.surface }]}>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
              OpenStreetMap Pin ({latitude.toFixed(4)}, {longitude.toFixed(4)})
            </Text>
            <Pressable onPress={() => setMapOpen(false)}>
              <Text style={[styles.linkText, { color: colors.primary }]}>Done</Text>
            </Pressable>
          </View>
          <WebView
            source={{ html: LEAFLET_HTML }}
            onMessage={(e) => void handleMapMessage(e)}
            javaScriptEnabled
          />
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    gap: 12,
    paddingBottom: 28,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
  },
  linkText: {
    fontSize: 14,
    fontWeight: '700',
  },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  addrTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  addrText: {
    fontSize: 13,
    lineHeight: 18,
  },
  coords: {
    fontSize: 11,
    fontWeight: '600',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  smallBtn: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  mapModal: {
    flex: 1,
  },
  mapHeader: {
    paddingHorizontal: 16,
    paddingTop: 48,
    paddingBottom: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});
