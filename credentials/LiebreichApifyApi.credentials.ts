import type {
  IAuthenticateGeneric,
  ICredentialTestRequest,
  ICredentialType,
  INodeProperties,
} from 'n8n-workflow';

export class LiebreichApifyApi implements ICredentialType {
  name = 'liebreichApifyApi';

  displayName = 'Liebreich Software (Apify API Token)';

  documentationUrl = 'https://liebreichsoftware.com/integrations.html';

  properties: INodeProperties[] = [
    {
      displayName: 'Apify API Token',
      name: 'apiToken',
      type: 'string',
      typeOptions: {
        password: true,
      },
      default: '',
      required: true,
      description:
        'Your Apify API token (starts with "apify_api_..."). Create one at https://console.apify.com/settings/integrations',
    },
    {
      displayName: 'Base URL',
      name: 'baseUrl',
      type: 'string',
      default: 'https://api.apify.com/v2',
      required: true,
      description: 'Apify API base URL. Only change for self-hosted or proxied Apify API gateways.',
    },
  ];

  authenticate: IAuthenticateGeneric = {
    type: 'generic',
    properties: {
      headers: {
        Authorization: '=Bearer {{$credentials.apiToken}}',
      },
    },
  };

  test: ICredentialTestRequest = {
    request: {
      baseURL: '={{$credentials.baseUrl}}',
      url: '/users/me',
      method: 'GET',
    },
  };
}
