import axios from 'axios';

let capturedResponseErrorHandler;
let capturedRequestHandler;

jest.mock('axios', () => {
    const instance = {
        interceptors: {
            request: {
                use: jest.fn((onFulfilled) => {
                    capturedRequestHandler = onFulfilled;
                }),
            },
            response: {
                use: jest.fn((_, onRejected) => {
                    capturedResponseErrorHandler = onRejected;
                }),
            },
        },
        get: jest.fn(),
        post: jest.fn(),
        put: jest.fn(),
        delete: jest.fn(),
    };
    return {
        __esModule: true,
        create: jest.fn(() => instance),
        default: { create: jest.fn(() => instance) },
    };
});

const { configureApiHandlers, API_REQUEST_TIMEOUT_MS } = require('./api');

describe('api Axios interceptors', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        localStorage.clear();
    });

    test('configures bounded request timeout', () => {
        expect(API_REQUEST_TIMEOUT_MS).toBe(20000);
        expect(typeof axios.create).toBe('function');
    });

    test('attaches Bearer token and triggers stale readiness check on requests', () => {
        const checkStale = jest.fn();
        configureApiHandlers({ onCheckStaleReadiness: checkStale });
        localStorage.setItem('token', 'jwt-123');

        const config = capturedRequestHandler({ url: '/api/tickets/my', headers: {} });
        expect(config.headers.Authorization).toBe('Bearer jwt-123');
        expect(checkStale).toHaveBeenCalledTimes(1);
    });

    test('triggers recovery and preserves auth on 502/503/504/timeout/network failures', async () => {
        const onUnauthorized = jest.fn();
        const onBackendUnavailable = jest.fn();
        configureApiHandlers({ onUnauthorized, onBackendUnavailable });
        localStorage.setItem('token', 'jwt-123');

        const errors = [
            { response: { status: 502 }, config: { url: '/api/tickets/my' } },
            { response: { status: 503 }, config: { url: '/api/tickets/my' } },
            { response: { status: 504 }, config: { url: '/api/tickets/my' } },
            { code: 'ECONNABORTED', message: 'timeout of 20000ms exceeded', config: { url: '/api/tickets', method: 'post' } },
            { code: 'ERR_NETWORK', isAxiosError: true, config: { url: '/api/tickets/my' } },
        ];

        for (const err of errors) {
            await expect(capturedResponseErrorHandler(err)).rejects.toMatchObject({
                isBackendUnavailable: true,
            });
        }

        expect(onBackendUnavailable).toHaveBeenCalledTimes(5);
        expect(onUnauthorized).not.toHaveBeenCalled();
        expect(localStorage.getItem('token')).toBe('jwt-123');
    });

    test('does not log out on 401 from /auth/login or /auth/register', async () => {
        const onUnauthorized = jest.fn();
        const onBackendUnavailable = jest.fn();
        configureApiHandlers({ onUnauthorized, onBackendUnavailable });
        localStorage.setItem('token', 'jwt-123');

        const loginErr = {
            response: { status: 401, data: { message: 'Invalid email or password' } },
            config: { url: '/auth/login', method: 'post' },
        };

        await expect(capturedResponseErrorHandler(loginErr)).rejects.toMatchObject({
            status: 401,
        });
        expect(onUnauthorized).not.toHaveBeenCalled();
        expect(onBackendUnavailable).not.toHaveBeenCalled();
    });

    test('logs out on genuine 401 from authenticated API endpoint', async () => {
        const onUnauthorized = jest.fn();
        const onBackendUnavailable = jest.fn();
        configureApiHandlers({ onUnauthorized, onBackendUnavailable });
        localStorage.setItem('token', 'expired-jwt');

        const apiErr = {
            response: { status: 401, data: { message: 'Unauthorized' } },
            config: { url: '/api/tickets/my', method: 'get' },
        };

        await expect(capturedResponseErrorHandler(apiErr)).rejects.toMatchObject({
            status: 401,
        });
        expect(onUnauthorized).toHaveBeenCalledTimes(1);
        expect(onBackendUnavailable).not.toHaveBeenCalled();
    });

    test('preserves 400, 403, and 409 status without triggering outage recovery or logout', async () => {
        const onUnauthorized = jest.fn();
        const onBackendUnavailable = jest.fn();
        configureApiHandlers({ onUnauthorized, onBackendUnavailable });

        for (const status of [400, 403, 409]) {
            await expect(
                capturedResponseErrorHandler({
                    response: { status, data: { message: `Status ${status}` } },
                    config: { url: '/api/users/insertUsersdata', method: 'post' },
                })
            ).rejects.toMatchObject({ status });
        }

        expect(onUnauthorized).not.toHaveBeenCalled();
        expect(onBackendUnavailable).not.toHaveBeenCalled();
    });
});
