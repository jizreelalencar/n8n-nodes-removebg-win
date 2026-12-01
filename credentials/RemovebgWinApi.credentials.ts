import type { IAuthenticateGeneric, ICredentialTestRequest, ICredentialType, INodeProperties, Icon } from 'n8n-workflow';

export class RemovebgWinApi implements ICredentialType {
	name = 'removebgWinApi';
	displayName = 'removebg.win API';
	icon: Icon = 'file:removebgWin.svg';
	documentationUrl = 'https://removebg.win/docs';
	properties: INodeProperties[] = [
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			required: true,
			description: 'Create a key at https://removebg.win/app. New accounts get 10 free credits.',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: { headers: { 'X-Api-Key': '={{$credentials.apiKey}}' } },
	};

	test: ICredentialTestRequest = {
		request: { baseURL: 'https://api.removebg.win', url: '/v2/account' },
	};
}
