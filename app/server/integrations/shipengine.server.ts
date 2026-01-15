/**
 * ShipEngine Integration Module
 * Handles shipping carrier operations, rate calculation, label creation, and tracking
 */

interface ShipEngineConfig {
  apiKey: string;
  baseUrl?: string;
}

interface Carrier {
  carrier_id: string;
  carrier_code: string;
  account_status: string;
  friendly_name: string;
  primary: boolean;
}

interface RateQuote {
  rate_id: string;
  carrier_id: string;
  carrier_code: string;
  service_code: string;
  shipping_amount: {
    currency: string;
    amount: number;
  };
  insurance_amount: {
    currency: string;
    amount: number;
  };
  confirmation_amount: {
    currency: string;
    amount: number;
  };
  other_amount: {
    currency: string;
    amount: number;
  };
  zone: string;
  package_type: string;
  delivery_days: number;
  guaranteed_service: boolean;
  estimated_delivery_date: string;
  carrier_delivery_days: string;
  ship_date: string;
  negotiated_rate: boolean;
  service_type: string;
  validation_status: string;
  weight: {
    value: number;
    unit: string;
  };
}

interface ShipmentLabel {
  label_id: string;
  shipment_id: string;
  carrier_id: string;
  service_code: string;
  tracking_number: string;
  label_url: string;
  label_format: string;
  display_scheme: string;
  label_layout: string;
  voided: boolean;
  voided_at: string | null;
}

interface TrackingInfo {
  tracking_number: string;
  status_code: string;
  status_description: string;
  carrier_status_code: string;
  carrier_status_description: string;
  ship_date: string;
  estimated_delivery_date: string;
  actual_delivery_date: string | null;
  exception_description: string | null;
  events: Array<{
    occurred_at: string;
    carrier_occurred_at: string;
    description: string;
    city_locality: string;
    state_province: string;
    postal_code: string;
    country_code: string;
    event_code: string;
  }>;
}

export class ShipEngineClient {
  private apiKey: string;
  private baseUrl: string = 'https://api.shipengine.com/v1';
  private isProduction: boolean;

  constructor(config: ShipEngineConfig) {
    if (!config.apiKey) {
      throw new Error('ShipEngine API key is required');
    }

    // Validate API key format in production
    this.isProduction = process.env.NODE_ENV === 'production';

    if (this.isProduction && config.apiKey.includes('test')) {
      console.warn('⚠️  Warning: ShipEngine API key appears to be a test key in production environment');
    }

    this.apiKey = config.apiKey;
    if (config.baseUrl) {
      this.baseUrl = config.baseUrl;
    }

    console.log(`✅ ShipEngine client initialized (${this.isProduction ? 'production' : 'development'})`);
  }

  private async request<T>(
    method: string,
    endpoint: string,
    body?: Record<string, any>
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    const options: RequestInit = {
      method,
      headers: {
        'API-Key': this.apiKey,
        'Content-Type': 'application/json',
      },
    };

    if (body) {
      options.body = JSON.stringify(body);
    }

    const response = await fetch(url, options);

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(
        `ShipEngine API Error: ${response.status} - ${JSON.stringify(error)}`
      );
    }

    return response.json();
  }

  async validateApiKey(): Promise<boolean> {
    try {
      const response = await this.request<{ carriers: Carrier[] }>(
        'GET',
        '/carriers'
      );
      return response?.carriers !== undefined;
    } catch {
      return false;
    }
  }

  async getCarriers(): Promise<Carrier[]> {
    const response = await this.request<{ carriers: Carrier[] }>(
      'GET',
      '/carriers'
    );
    return response.carriers;
  }

  async getRates(
    shipmentDetails: Record<string, any>
  ): Promise<RateQuote[]> {
    const response = await this.request<{ rate_response: { rates: RateQuote[] } }>(
      'POST',
      '/rates/estimate',
      shipmentDetails
    );
    return response.rate_response.rates;
  }

  async createLabel(shipmentData: Record<string, any>): Promise<ShipmentLabel> {
    const response = await this.request<ShipmentLabel>(
      'POST',
      '/labels',
      shipmentData
    );
    return response;
  }

  async getTrackingInfo(trackingNumber: string): Promise<TrackingInfo> {
    const response = await this.request<TrackingInfo>(
      'GET',
      `/tracking?carrier_code=unknown&tracking_number=${trackingNumber}`
    );
    return response;
  }

  async handleWebhook(
    payload: Record<string, any>,
    signature: string
  ): Promise<boolean> {
    // In production, verify webhook signature
    // For now, just validate the payload structure
    return (
      payload.resource_type === 'tracking' || payload.event_code !== undefined
    );
  }
}

export async function validateShipEngineApiKey(apiKey: string): Promise<boolean> {
  const client = new ShipEngineClient({ apiKey });
  return client.validateApiKey();
}
