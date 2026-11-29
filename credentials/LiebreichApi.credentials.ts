import type {
  IAuthenticateGeneric,
  ICredentialTestRequest,
  ICredentialType,
  INodeProperties,
} from 'n8n-workflow';

export class LiebreichApi implements ICredentialType {
  name = 'liebreichApi';

  displayName = 'Liebreich Software Direct API (Optional)';

  documentationUrl = 'https://liebreichsoftware.com/agents/';

  properties: INodeProperties[] = [
    {
      displayName: 'Liebreich API Key',
      name: 'apiKey',
      type: 'string',
      typeOptions: {
        password: true,
      },
      default: '',
      required: false,
      description:
        'Optional API key (starts with "lb_live_...") for 120 req/min & unmasked fixes/contacts. Leave blank for free public demo tier (8 req/min). Get 500 prepaid calls (€19 one-time, never expires): https://liebreichsoftware.com/pricing/?plan=agent-credits-19',
    },
    {
      displayName: 'API Base URL',
      name: 'baseUrl',
      type: 'string',
      default: 'https://liebreichsoftware.com/api/v1',
      required: true,
      description: 'Liebreich Software REST API base URL.',
    },
  ];

  authenticate: IAuthenticateGeneric = {
    type: 'generic',
    properties: {
      headers: {
        'X-Liebreich-Api-Key': '={{$credentials.apiKey}}',
      },
    },
  };

  test: ICredentialTestRequest = {
    request: {
      baseURL: '={{$credentials.baseUrl}}',
      url: '/health',
      method: 'GET',
    },
  };
}
