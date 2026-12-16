import cookie from '@fastify/cookie';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { consumeRateLimit } from './rate-limit-repository.js';

const minute = 60_000;
const authenticationRateLimitMessage = 'Muitas tentativas. Aguarde e tente novamente.';

// Never serialize URLs, headers, bodies, upstream errors or redirect Location.
export const safeLogger = {
  serializers: {
    req: (req: { method?: string }) => ({ method: req.method }),
    res: (res: { statusCode?: number }) => ({ statusCode: res.statusCode }),
    err: () => ({ type: 'Error', message: 'Request failed', stack: '' }),
  },
  redact: ['req.headers', 'req.body', 'res.headers', 'body', 'headers'],
};

type KeyGenerator = (request: FastifyRequest) => string;

function sharedLimit(scope: string, max: number, windowMs: number, keyGenerator: KeyGenerator) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    const result = await consumeRateLimit(scope, keyGenerator(request), max, windowMs);
    if (!result.allowed) {
      return reply.header('Retry-After', result.retryAfterSeconds).status(429)
        .send({ message: authenticationRateLimitMessage });
    }
  };
}

export function ipLimit(scope: string, max: number, windowMs: number) {
  return sharedLimit(scope, max, windowMs, request => request.ip);
}

export function accountLimit() {
  return sharedLimit('account', 10, 15 * minute, request => {
    const email = (request.body as { email?: unknown } | undefined)?.email;
    return typeof email === 'string' ? email.trim().toLowerCase() : request.ip;
  });
}

export const authIpLimits = {
  register: () => ipLimit('register-ip', 5, 15 * minute),
  login: () => ipLimit('login-ip', 30, 15 * minute),
  googleStart: () => ipLimit('google-start-ip', 10, minute),
  googleCallback: () => ipLimit('google-callback-ip', 30, minute),
  googleExchange: () => ipLimit('google-exchange-ip', 20, minute),
};

export async function installAuthSecurity(app: FastifyInstance) {
  await app.register(cookie);
  app.addHook('onRequest', async (_request, reply) => {
    reply.header('Cache-Control', 'no-store').header('Referrer-Policy', 'no-referrer');
  });
  app.setErrorHandler((error, request, reply) => {
    const code = typeof error === 'object' && error !== null && 'statusCode' in error ? error.statusCode : undefined;
    const status = typeof code === 'number' && code >= 400 && code < 500 ? code : 500;
    request.log.warn({ event: 'auth_request_rejected', status }, 'Authentication request rejected');
    reply.status(status).send({ message: status === 429 ? authenticationRateLimitMessage : status === 400 ? 'Dados de autenticação inválidos.' : status === 401 ? 'Sessão inválida ou expirada.' : 'Não foi possível autenticar. Tente novamente.' });
  });
}
