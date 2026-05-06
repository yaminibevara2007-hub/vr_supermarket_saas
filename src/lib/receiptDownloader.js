/**
 * Receipt Downloader Utility
 * 
 * Generates a professional HTML receipt/invoice and triggers a download.
 * Works in-browser without external dependencies.
 */
export const downloadReceipt = (order) => {
  if (!order) return;

  const { orderId, date, customer, items, subtotal, deliveryFee, taxes, total, paymentMethod } = order;

  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Receipt - ${orderId}</title>
      <style>
        body { font-family: sans-serif; padding: 40px; color: #333; line-height: 1.6; }
        .header { border-bottom: 2px solid #1a6b3c; padding-bottom: 20px; margin-bottom: 30px; display: flex; justify-content: space-between; align-items: center; }
        .logo { font-size: 24px; font-bold; color: #1a6b3c; }
        .invoice-title { font-size: 28px; font-weight: bold; }
        .details-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; margin-bottom: 40px; }
        .section-title { font-size: 12px; font-weight: bold; color: #888; text-transform: uppercase; margin-bottom: 10px; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 40px; }
        th { text-align: left; border-bottom: 1px solid #eee; padding: 12px; color: #888; font-size: 12px; text-transform: uppercase; }
        td { padding: 12px; border-bottom: 1px solid #eee; }
        .total-section { float: right; width: 300px; }
        .total-row { display: flex; justify-content: space-between; padding: 8px 0; }
        .grand-total { font-size: 20px; font-weight: bold; color: #1a6b3c; border-top: 2px solid #1a6b3c; margin-top: 10px; padding-top: 10px; }
        .footer { margin-top: 100px; text-align: center; font-size: 12px; color: #aaa; border-top: 1px solid #eee; padding-top: 20px; }
      </style>
    </head>
    <body>
      <div class="header">
        <div class="logo">VR SUPERMARKET</div>
        <div class="invoice-title">INVOICE</div>
      </div>

      <div class="details-grid">
        <div>
          <div class="section-title">Billed To</div>
          <div style="font-weight: bold;">${customer.name}</div>
          <div>${customer.email}</div>
          <div>${customer.phone}</div>
          <div style="margin-top: 10px; font-size: 14px; color: #666;">${customer.address}</div>
        </div>
        <div style="text-align: right;">
          <div class="section-title">Order Details</div>
          <div><strong>Order ID:</strong> ${orderId}</div>
          <div><strong>Date:</strong> ${date}</div>
          <div><strong>Payment Method:</strong> ${paymentMethod.toUpperCase()}</div>
          <div><strong>Status:</strong> PAID</div>
        </div>
      </div>

      <table>
        <thead>
          <tr>
            <th>Item</th>
            <th>Quantity</th>
            <th>Price</th>
            <th style="text-align: right;">Total</th>
          </tr>
        </thead>
        <tbody>
          ${items.map(item => `
            <tr>
              <td>${item.name}</td>
              <td>${item.quantity}</td>
              <td>₹${item.price}</td>
              <td style="text-align: right;">₹${item.price * item.quantity}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>

      <div class="total-section">
        <div class="total-row">
          <span>Subtotal</span>
          <span>₹${subtotal}</span>
        </div>
        <div class="total-row">
          <span>Delivery Fee</span>
          <span>${deliveryFee === 0 ? 'FREE' : `₹${deliveryFee}`}</span>
        </div>
        <div class="total-row">
          <span>Taxes (5%)</span>
          <span>₹${taxes}</span>
        </div>
        <div class="total-row grand-total">
          <span>Grand Total</span>
          <span>₹${total}</span>
        </div>
      </div>

      <div style="clear: both;"></div>

      <div class="footer">
        <p>Thank you for shopping with VR Supermarket!</p>
        <p>This is a computer generated invoice and does not require a signature.</p>
      </div>
    </body>
    </html>
  `;

  const blob = new Blob([htmlContent], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `receipt-${orderId}.html`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};
