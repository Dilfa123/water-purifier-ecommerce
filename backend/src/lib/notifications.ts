export async function sendExpoPush(
  expoPushToken: string,
  title: string,
  body: string,
  data?: Record<string, string>
): Promise<{ sent: boolean; reason?: string }> {
  if (!expoPushToken) {
    return { sent: false, reason: 'No Expo push token for user.' };
  }
  const res = await fetch('https://exp.host/--/api/v2/push/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      to: expoPushToken,
      sound: 'default',
      title,
      body,
      data: data ?? {},
    }),
  });
  return res.ok
    ? { sent: true }
    : { sent: false, reason: `Expo push HTTP ${res.status}` };
}

export async function sendEmailViaEmailJs(params: {
  toEmail: string;
  toName: string;
  subject: string;
  message: string;
}): Promise<{ sent: boolean; reason?: string }> {
  const serviceId = process.env.EMAILJS_SERVICE_ID;
  const templateId = process.env.EMAILJS_TEMPLATE_ID;
  const userId = process.env.EMAILJS_PUBLIC_KEY;
  const accessToken = process.env.EMAILJS_PRIVATE_KEY;

  if (!serviceId || !templateId || !userId || !accessToken) {
    return { sent: false, reason: 'EmailJS credentials not configured.' };
  }

  const res = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      service_id: serviceId,
      template_id: templateId,
      user_id: userId,
      accessToken,
      template_params: {
        to_email: params.toEmail,
        to_name: params.toName,
        subject: params.subject,
        message: params.message,
      },
    }),
  });

  return res.ok
    ? { sent: true }
    : { sent: false, reason: `EmailJS HTTP ${res.status}` };
}

export async function sendSmsViaTextBee(params: {
  phone: string;
  message: string;
}): Promise<{ sent: boolean; reason?: string }> {
  const apiKey = process.env.TEXTBEE_API_KEY;
  const deviceId = process.env.TEXTBEE_DEVICE_ID;

  if (!apiKey || !deviceId) {
    return { sent: false, reason: 'TextBee SMS credentials not configured.' };
  }

  const normalizedPhone = params.phone.startsWith('+')
    ? params.phone
    : `+91${params.phone.replace(/\D/g, '').slice(-10)}`;

  const res = await fetch(
    `https://api.textbee.dev/api/v1/gateway/devices/${deviceId}/send-sms`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
      },
      body: JSON.stringify({
        recipients: [normalizedPhone],
        message: params.message,
      }),
    }
  );

  return res.ok
    ? { sent: true }
    : { sent: false, reason: `TextBee HTTP ${res.status}` };
}
