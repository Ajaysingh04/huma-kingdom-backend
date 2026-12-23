import nodemailer from 'nodemailer';

/**
 * Generate a modern, highly-compatible branded HTML email template for OTP Verification
 * Uses inline styles and table layout for 100% compatibility across Gmail, Apple Mail, Outlook & Yahoo.
 */
export const generateOtpEmailHtml = ({ name, otp, type = 'Account Verification' }) => {
  return `<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">
<html xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta http-equiv="Content-Type" content="text/html; charset=UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Huma Kingdom OTP Verification</title>
</head>
<body style="margin: 0; padding: 20px 0; background-color: #f4f6f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
  <table border="0" cellpadding="0" cellspacing="0" width="100%">
    <tr>
      <td align="center" style="padding: 0 10px;">
        <table border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 540px; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 8px 30px rgba(0,0,0,0.08); border: 1px solid #e5e7eb;">
          
          <!-- Header Banner -->
          <tr>
            <td align="center" style="background: linear-gradient(135deg, #ff5722 0%, #ea580c 50%, #c2410c 100%); background-color: #ff5722; padding: 36px 20px; text-align: center;">
              <table border="0" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="center" style="background-color: rgba(255,255,255,0.22); width: 60px; height: 60px; border-radius: 30px; font-size: 32px; line-height: 60px; text-align: center;">
                    🍽️
                  </td>
                </tr>
                <tr>
                  <td align="center" style="padding-top: 12px;">
                    <h1 style="margin: 0; color: #ffffff; font-size: 26px; font-weight: 900; letter-spacing: 0.5px; text-transform: uppercase;">Huma Kingdom</h1>
                    <p style="margin: 4px 0 0 0; color: #ffedd5; font-size: 13px; font-weight: 600; letter-spacing: 0.5px;">THE ROYAL TASTE OF NATURE</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Main Content -->
          <tr>
            <td style="padding: 32px 28px 24px 28px;">
              <table border="0" cellpadding="0" cellspacing="0" width="100%">
                <tr>
                  <td>
                    <h2 style="margin: 0 0 12px 0; color: #111827; font-size: 20px; font-weight: 800;">
                      Hello ${name || 'Valued Foodie'} 👋
                    </h2>
                    <p style="margin: 0 0 20px 0; color: #4b5563; font-size: 14.5px; line-height: 1.6;">
                      Thank you for choosing <strong>Huma Kingdom</strong>! Use the 6-digit verification code below to complete your <strong>${type}</strong>:
                    </p>
                  </td>
                </tr>

                <!-- OTP Box -->
                <tr>
                  <td align="center" style="padding: 10px 0 20px 0;">
                    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #fff7ed; border: 2px dashed #f97316; border-radius: 12px; text-align: center;">
                      <tr>
                        <td style="padding: 22px 16px;">
                          <div style="color: #9a3412; font-size: 11px; font-weight: 800; letter-spacing: 1.5px; text-transform: uppercase; margin-bottom: 8px;">
                            YOUR 6-DIGIT VERIFICATION CODE
                          </div>
                          <div style="color: #ea580c; font-size: 38px; font-weight: 900; letter-spacing: 8px; font-family: 'Courier New', Courier, monospace, Arial; line-height: 1.2; margin: 4px 0;">
                            ${otp}
                          </div>
                          <div style="color: #dc2626; font-size: 12px; font-weight: 700; margin-top: 10px;">
                            ⏱️ Code expires in 10 minutes
                          </div>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>

                <!-- Security Note -->
                <tr>
                  <td style="padding-top: 8px;">
                    <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #f9fafb; border-left: 4px solid #f97316; border-radius: 6px; padding: 12px 16px;">
                      <tr>
                        <td style="color: #6b7280; font-size: 12.5px; line-height: 1.5;">
                          🔒 <strong>Security Warning:</strong> Never share this OTP with anyone. Appsica Food representatives will never ask for your code or password.
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color: #f8fafc; border-top: 1px solid #e5e7eb; padding: 22px 24px; text-align: center;">
              <p style="margin: 0; color: #475569; font-size: 12.5px; font-weight: 700;">
                © 2026 <span style="color: #ea580c;">Huma Kingdom</span>
              </p>
              <p style="margin: 4px 0 0 0; color: #94a3b8; font-size: 11.5px;">
                Delivering hot & tasty food to your doorstep with love 🍕🍔🚀
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
};

/**
 * Generate a modern, highly-compatible HTML email template for Welcome Email
 */
export const generateWelcomeEmailHtml = ({ name, role = 'customer' }) => {
  return `<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">
<html xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta http-equiv="Content-Type" content="text/html; charset=UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Welcome to Appsica Food</title>
</head>
<body style="margin: 0; padding: 20px 0; background-color: #f4f6f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
  <table border="0" cellpadding="0" cellspacing="0" width="100%">
    <tr>
      <td align="center" style="padding: 0 10px;">
        <table border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 540px; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 8px 30px rgba(0,0,0,0.08); border: 1px solid #e5e7eb;">
          
          <!-- Header Banner -->
          <tr>
            <td align="center" style="background: linear-gradient(135deg, #ff5722 0%, #ea580c 100%); background-color: #ff5722; padding: 36px 20px; text-align: center;">
              <div style="font-size: 40px; margin-bottom: 8px;">🎉</div>
              <h1 style="margin: 0; color: #ffffff; font-size: 24px; font-weight: 900; letter-spacing: 0.5px;">Welcome to Appsica Food!</h1>
              <p style="margin: 4px 0 0 0; color: #ffedd5; font-size: 13px; font-weight: 600;">YOUR CULINARY JOURNEY STARTS HERE</p>
            </td>
          </tr>

          <!-- Main Content -->
          <tr>
            <td style="padding: 32px 28px 24px 28px;">
              <h2 style="margin: 0 0 12px 0; color: #111827; font-size: 20px; font-weight: 800;">
                Hey ${name || 'Foodie'} 👋
              </h2>
              <p style="margin: 0 0 20px 0; color: #4b5563; font-size: 14.5px; line-height: 1.6;">
                Your account is fully verified and ready! You can now explore menus from the best restaurants around you, track orders in real-time, and get meals delivered at lightning speed.
              </p>

              <!-- Special Offer Coupon -->
              <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #fff7ed; border: 2px dashed #f97316; border-radius: 12px; margin: 20px 0; text-align: center;">
                <tr>
                  <td style="padding: 20px 16px;">
                    <div style="color: #c2410c; font-size: 13px; font-weight: 800; letter-spacing: 1px;">🎁 EXCLUSIVE FIRST-ORDER OFFER</div>
                    <div style="color: #ea580c; font-size: 26px; font-weight: 900; letter-spacing: 3px; margin: 8px 0;">WELCOME50</div>
                    <div style="color: #9a3412; font-size: 12.5px; font-weight: 600;">Get Flat 50% OFF up to ₹100 on your first food order!</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color: #f8fafc; border-top: 1px solid #e5e7eb; padding: 20px 24px; text-align: center;">
              <p style="margin: 0; color: #475569; font-size: 12.5px; font-weight: 700;">
                © 2026 <span style="color: #ea580c;">Huma Kingdom</span>
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
};

export const sendEmail = async (options) => {
  try {
    const user = process.env.EMAIL_USER;
    const pass = process.env.EMAIL_PASS;
    const host = process.env.EMAIL_HOST || 'smtp.gmail.com';
    const port = parseInt(process.env.EMAIL_PORT || '465', 10);

    if (!user || !pass) {
      console.warn('[Email Skipped] EMAIL_USER or EMAIL_PASS not configured in environment.');
      return false;
    }

    const isGmail = host.includes('gmail') || user.endsWith('@gmail.com');
    const transporter = nodemailer.createTransport(
      isGmail
        ? {
            service: 'gmail',
            auth: {
              user,
              pass
            }
          }
        : {
            host,
            port,
            secure: port === 465,
            auth: {
              user,
              pass
            }
          }
    );

    const mailOptions = {
      from: `"Huma Kingdom" <${user}>`,
      to: options.email,
      subject: options.subject,
      text: options.text || '',
      html: options.html || options.message
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`[Email Success] MessageId: ${info.messageId} sent to ${options.email}`);
    return true;
  } catch (error) {
    console.error('[Email Error] Failed to send email to', options.email, ':', error.message);
    return false;
  }
};

export default sendEmail;
