export const healthPath = '/health';
export const healthBody = { status: 'ok' } as const;
export const healthSchema = {
  type: 'object',
  required: ['status'],
  additionalProperties: false,
  properties: { status: { type: 'string', const: healthBody.status } },
} as const;
