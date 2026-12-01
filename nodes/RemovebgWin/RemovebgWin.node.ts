import {
	NodeApiError,
	NodeConnectionTypes,
	type IDataObject,
	type IExecuteFunctions,
	type IHttpRequestOptions,
	type INodeExecutionData,
	type INodeType,
	type INodeTypeDescription,
	type JsonObject,
} from 'n8n-workflow';

const BASE_URL = 'https://api.removebg.win';
const MIME: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp' };

export class RemovebgWin implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'removebg.win',
		name: 'removebgWin',
		icon: 'file:removebgWin.svg',
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["operation"] === "getAccount" ? "Get credits" : "Remove background"}}',
		description: 'Remove image backgrounds. Compatible with the remove.bg API.',
		defaults: { name: 'removebg.win' },
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [{ name: 'removebgWinApi', required: true }],
		properties: [
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				options: [
					{ name: 'Remove Background', value: 'removeBackground', action: 'Remove the background of an image' },
					{ name: 'Get Credits', value: 'getAccount', action: 'Get the remaining credits' },
				],
				default: 'removeBackground',
			},
			{
				displayName: 'Image Source',
				name: 'source',
				type: 'options',
				options: [
					{ name: 'URL', value: 'url' },
					{ name: 'Binary File', value: 'binary' },
				],
				default: 'url',
				displayOptions: { show: { operation: ['removeBackground'] } },
			},
			{
				displayName: 'Image URL',
				name: 'imageUrl',
				type: 'string',
				default: '',
				required: true,
				placeholder: 'https://example.com/photo.jpg',
				displayOptions: { show: { operation: ['removeBackground'], source: ['url'] } },
			},
			{
				displayName: 'Input Binary Field',
				name: 'binaryPropertyName',
				type: 'string',
				default: 'data',
				required: true,
				hint: 'The name of the input binary field that holds the image',
				displayOptions: { show: { operation: ['removeBackground'], source: ['binary'] } },
			},
			{
				displayName: 'Output',
				name: 'output',
				type: 'options',
				options: [
					{ name: 'Binary File', value: 'binary', description: 'The result image as a binary file' },
					{ name: 'Hosted URL', value: 'url', description: 'A link to the result, valid for 24 hours' },
				],
				default: 'binary',
				displayOptions: { show: { operation: ['removeBackground'] } },
			},
			{
				displayName: 'Output Binary Field',
				name: 'outputBinaryPropertyName',
				type: 'string',
				default: 'data',
				displayOptions: { show: { operation: ['removeBackground'], output: ['binary'] } },
			},
			{
				displayName: 'Options',
				name: 'options',
				type: 'collection',
				placeholder: 'Add option',
				default: {},
				displayOptions: { show: { operation: ['removeBackground'] } },
				options: [
					{
						displayName: 'Background Color',
						name: 'bg_color',
						type: 'color',
						default: '',
						description: 'Fill the background with this color instead of making it transparent',
					},
					{
						displayName: 'Background Image URL',
						name: 'bg_image_url',
						type: 'string',
						default: '',
						description: 'Put the subject on this image. It is resized to cover the canvas.',
					},
					{
						displayName: 'Channels',
						name: 'channels',
						type: 'options',
						options: [
							{ name: 'RGBA (Cutout)', value: 'rgba' },
							{ name: 'Alpha (Mask Only)', value: 'alpha' },
						],
						default: 'rgba',
					},
					{
						displayName: 'Crop to Subject',
						name: 'crop',
						type: 'boolean',
						default: false,
						description: 'Whether to trim the empty space around the subject',
					},
					{
						displayName: 'Crop Margin',
						name: 'crop_margin',
						type: 'string',
						default: '',
						placeholder: '5%',
						description: 'Margin kept around the subject when cropping, for example 20px, 5% or 10px 20px',
					},
					{
						displayName: 'Format',
						name: 'format',
						type: 'options',
						options: [
							{ name: 'Auto', value: 'auto', description: 'PNG when transparent, JPG when a background is added' },
							{ name: 'JPG', value: 'jpg' },
							{ name: 'PNG', value: 'png' },
							{ name: 'WebP', value: 'webp' },
						],
						default: 'auto',
					},
				],
			},
		],
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const out: INodeExecutionData[] = [];

		for (let i = 0; i < items.length; i++) {
			try {
				const operation = this.getNodeParameter('operation', i) as string;
				if (operation === 'getAccount') {
					const res = await this.helpers.httpRequestWithAuthentication.call(this, 'removebgWinApi', {
						method: 'GET',
						url: `${BASE_URL}/v2/account`,
						json: true,
					});
					out.push({ json: res as IDataObject, pairedItem: { item: i } });
					continue;
				}

				const source = this.getNodeParameter('source', i) as string;
				const output = this.getNodeParameter('output', i) as string;
				const options = this.getNodeParameter('options', i, {}) as IDataObject;
				const body: IDataObject = { response: output === 'binary' ? 'b64' : 'url' };
				for (const [k, v] of Object.entries(options)) if (v !== '' && v !== undefined) body[k] = v;
				if (typeof body.bg_color === 'string') body.bg_color = body.bg_color.replace(/^#/, '');

				let fileName = 'image';
				if (source === 'url') {
					body.image_url = this.getNodeParameter('imageUrl', i) as string;
				} else {
					const prop = this.getNodeParameter('binaryPropertyName', i) as string;
					const meta = this.helpers.assertBinaryData(i, prop);
					fileName = (meta.fileName || 'image').replace(/\.[^.]+$/, '');
					body.image_file_b64 = (await this.helpers.getBinaryDataBuffer(i, prop)).toString('base64');
				}

				const req: IHttpRequestOptions = { method: 'POST', url: `${BASE_URL}/v2/remove`, body, json: true };
				const res = (await this.helpers.httpRequestWithAuthentication.call(this, 'removebgWinApi', req)) as IDataObject;

				if (output === 'binary') {
					const { result_b64, ...json } = res;
					const format = String(res.format || 'png');
					const prop = this.getNodeParameter('outputBinaryPropertyName', i) as string;
					const binary = await this.helpers.prepareBinaryData(
						Buffer.from(String(result_b64), 'base64'),
						`${fileName}-no-bg.${format}`,
						MIME[format] || 'image/png',
					);
					out.push({ json, binary: { ...(items[i].binary || {}), [prop]: binary }, pairedItem: { item: i } });
				} else {
					out.push({ json: res, pairedItem: { item: i } });
				}
			} catch (error) {
				if (this.continueOnFail()) {
					out.push({ json: { error: (error as Error).message }, pairedItem: { item: i } });
					continue;
				}
				throw error instanceof NodeApiError ? error : new NodeApiError(this.getNode(), error as JsonObject, { itemIndex: i });
			}
		}
		return [out];
	}
}
