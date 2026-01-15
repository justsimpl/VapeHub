import { format } from 'fast-csv';

export interface OrderExportRow {
  orderId: string;
  customerName: string;
  email: string;
  date: string;
  status: string;
  fulfillmentType: string;
  subtotal: string;
  tax: string;
  shippingCost: string;
  total: string;
  paymentMethod: string;
  trackingNumber: string;
  itemsCount: string;
}

export async function generateOrdersCSV(orders: OrderExportRow[]): Promise<string> {
  return new Promise((resolve, reject) => {
    const output: string[] = [];
    const stream = format({
      headers: [
        'Order ID',
        'Customer Name',
        'Email',
        'Date',
        'Status',
        'Fulfillment Type',
        'Subtotal',
        'Tax',
        'Shipping',
        'Total',
        'Payment Method',
        'Tracking Number',
        'Items Count',
      ],
      transform: (row: OrderExportRow) => ({
        'Order ID': row.orderId,
        'Customer Name': row.customerName,
        Email: row.email,
        Date: row.date,
        Status: row.status,
        'Fulfillment Type': row.fulfillmentType,
        Subtotal: row.subtotal,
        Tax: row.tax,
        Shipping: row.shippingCost,
        Total: row.total,
        'Payment Method': row.paymentMethod,
        'Tracking Number': row.trackingNumber,
        'Items Count': row.itemsCount,
      }),
    });

    stream.on('data', (chunk: any) => {
      output.push(chunk.toString());
    });

    stream.on('end', () => {
      resolve(output.join(''));
    });

    stream.on('error', reject);

    // Write all rows
    orders.forEach((order) => stream.write(order));
    stream.end();
  });
}
