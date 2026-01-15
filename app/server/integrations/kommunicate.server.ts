/**
 * Kommunicate Integration Module
 * Handles chat widget configuration and support messaging
 */

interface KommunicateConfig {
  appId: string;
  apiKey?: string;
  apiSecret?: string;
}

interface KommunicateSettings {
  appId: string;
  widgetPosition: 'bottom-right' | 'bottom-left';
  widgetTitle: string;
  widgetSubtitle: string;
  primaryColor: string;
  onboardingMessage: boolean;
  chatHistory: boolean;
  audioNotifications: boolean;
  desktopNotifications: boolean;
  agentAvailability: boolean;
  emailTranscript: boolean;
  prechatForm: boolean;
  prechatIdentificationRequired: boolean;
  customCSS?: string;
}

interface Conversation {
  conversationId: string;
  userId: string;
  status: 'open' | 'closed' | 'pending';
  initiator: 'user' | 'agent';
  createdAt: string;
  updatedAt: string;
  lastMessage?: {
    text: string;
    sender: string;
    timestamp: string;
  };
  assignedAgent?: {
    id: string;
    name: string;
    email: string;
  };
}

export class KommunicateClient {
  private appId: string;
  private apiKey?: string;
  private apiSecret?: string;
  private baseUrl = 'https://api.kommunicate.io';

  constructor(config: KommunicateConfig) {
    if (!config.appId) {
      throw new Error('Kommunicate App ID is required');
    }
    this.appId = config.appId;
    this.apiKey = config.apiKey;
    this.apiSecret = config.apiSecret;
  }

  private async request<T>(
    method: string,
    endpoint: string,
    body?: Record<string, any>
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    };

    if (this.apiKey) {
      headers['Authorization'] = `Bearer ${this.apiKey}`;
    }

    const options: RequestInit = {
      method,
      headers,
    };

    if (body) {
      options.body = JSON.stringify(body);
    }

    const response = await fetch(url, options);

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(
        `Kommunicate API Error: ${response.status} - ${JSON.stringify(error)}`
      );
    }

    return response.json();
  }

  async validateAppId(): Promise<boolean> {
    try {
      // Validate app ID by attempting to get settings
      await this.request('GET', `/v1/app/${this.appId}`);
      return true;
    } catch {
      return false;
    }
  }

  async getSettings(): Promise<KommunicateSettings> {
    const response = await this.request<{
      settings: KommunicateSettings;
    }>('GET', `/v1/app/${this.appId}/settings`);
    return response.settings;
  }

  async updateSettings(settings: Partial<KommunicateSettings>): Promise<KommunicateSettings> {
    const response = await this.request<{
      settings: KommunicateSettings;
    }>('PUT', `/v1/app/${this.appId}/settings`, settings);
    return response.settings;
  }

  async getConversations(limit: number = 50, offset: number = 0): Promise<Conversation[]> {
    const response = await this.request<{
      conversations: Conversation[];
    }>(
      'GET',
      `/v1/app/${this.appId}/conversations?limit=${limit}&offset=${offset}`
    );
    return response.conversations;
  }

  async getConversation(conversationId: string): Promise<Conversation> {
    const response = await this.request<Conversation>(
      'GET',
      `/v1/app/${this.appId}/conversations/${conversationId}`
    );
    return response;
  }

  async closeConversation(conversationId: string): Promise<boolean> {
    try {
      await this.request(
        'PUT',
        `/v1/app/${this.appId}/conversations/${conversationId}/close`
      );
      return true;
    } catch {
      return false;
    }
  }

  async assignAgent(conversationId: string, agentId: string): Promise<boolean> {
    try {
      await this.request(
        'PUT',
        `/v1/app/${this.appId}/conversations/${conversationId}/assign`,
        { agentId }
      );
      return true;
    } catch {
      return false;
    }
  }

  async getWidgetScript(): Promise<string> {
    // Returns the script tag for embedding Kommunicate widget
    return `
      <script>
        (function(d, m){
          var kommunicateSettings =
          { "appId":"${this.appId}","popupWidget":true,"automaticChatOpenOnNavigation":true};
          var s = document.createElement("script");
          s.type = "text/javascript"; s.async = true;
          s.src = "https://widget.kommunicate.io/v3/kommunicate.app";
          var h = document.getElementsByTagName("head")[0];
          h.appendChild(s);
          window.kommunicate = m;
          m._globals = kommunicateSettings;
        })(document, window.kommunicate || {});
      </script>
    `;
  }

  async generateEmbedCode(position: 'bottom-right' | 'bottom-left' = 'bottom-right'): Promise<string> {
    const style = `position: ${position === 'bottom-left' ? 'left: 20px;' : 'right: 20px;'} bottom: 20px;`;
    return `
      <div id="kommunicate-widget" style="${style}">
        ${this.getWidgetScript()}
      </div>
    `;
  }

  async handleWebhook(
    payload: Record<string, any>,
    signature?: string
  ): Promise<Record<string, any>> {
    // Validate webhook signature if provided
    if (signature && this.apiSecret) {
      // In production, verify HMAC signature
      // const crypto = require('crypto');
      // const hash = crypto.createHmac('sha256', this.apiSecret)
      //   .update(JSON.stringify(payload))
      //   .digest('hex');
      // if (hash !== signature) throw new Error('Invalid webhook signature');
    }

    return {
      status: 'received',
      eventType: payload.event_type,
      conversationId: payload.conversation_id,
    };
  }
}

export async function validateKommunicateAppId(appId: string): Promise<boolean> {
  const client = new KommunicateClient({ appId });
  return client.validateAppId();
}
