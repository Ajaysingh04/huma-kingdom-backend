import https from 'https';

/**
 * Sends push notifications to mobile devices via the Expo Push Notification Service
 * @param {Array<string>|string} pushTokens - Target Expo/FCM push token(s)
 * @param {string} title - Notification title
 * @param {string} body - Notification description/body
 * @param {object} data - Custom payload data (e.g. { orderId, type: 'order', grandTotal })
 * @param {string} sound - Sound identifier ('default')
 * @param {string} channelId - Android notification channel ID ('restaurant-orders')
 */
export const sendExpoPushNotification = async ({
  pushTokens,
  title,
  body,
  data = {},
  sound = 'default',
  channelId = 'restaurant-orders'
}) => {
  if (!pushTokens) return null;

  const tokenList = Array.isArray(pushTokens) ? pushTokens : [pushTokens];
  const validTokens = tokenList.filter(
    (t) => typeof t === 'string' && t.trim().length > 5
  );

  if (validTokens.length === 0) {
    return null;
  }

  const messages = validTokens.map((to) => ({
    to,
    title,
    body,
    data,
    sound,
    channelId,
    priority: 'high',
    badge: 1,
    _displayInForeground: true
  }));

  try {
    const payloadData = JSON.stringify(messages);

    return new Promise((resolve) => {
      const req = https.request(
        {
          hostname: 'exp.host',
          path: '/--/api/v2/push/send',
          method: 'POST',
          headers: {
            'Accept': 'application/json',
            'Accept-encoding': 'gzip, deflate',
            'Content-Type': 'application/json',
            'Content-Length': Buffer.byteLength(payloadData)
          },
          timeout: 8000
        },
        (res) => {
          let responseData = '';
          res.on('data', (chunk) => {
            responseData += chunk;
          });
          res.on('end', () => {
            try {
              const parsed = JSON.parse(responseData);
              console.log('[Expo Push] Sent to', validTokens.length, 'devices:', parsed?.data?.length || 'ok');
              resolve(parsed);
            } catch (err) {
              resolve(null);
            }
          });
        }
      );

      req.on('error', (err) => {
        console.warn('[Expo Push] Request error:', err.message);
        resolve(null);
      });

      req.on('timeout', () => {
        req.destroy();
        resolve(null);
      });

      req.write(payloadData);
      req.end();
    });
  } catch (error) {
    console.warn('[Expo Push] Unexpected error:', error.message);
    return null;
  }
};

export default {
  sendExpoPushNotification
};
