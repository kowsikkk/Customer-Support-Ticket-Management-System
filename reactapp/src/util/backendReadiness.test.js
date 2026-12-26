import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import {
    createBackendReadinessManager,
    createHealthClient,
    calculateNextDelay,
    isValidLivenessResponse,
    isValidReadinessResponse,
    READINESS_CONFIG,
    READINESS_STATUS,
    EXPECTED_SERVICE_NAME,
} from './backendReadiness';
import { getErrorMessage, isBackendUnavailableError } from './errorMessages';
import { BackendReadinessProvider } from '../context/BackendReadinessContext';
import BackendStatusBanner from '../components/BackendStatusBanner';
import Login from '../pages/Login';
import Register from '../pages/Register';
import CustomerDashboard from '../pages/CustomerDashboard';

jest.mock('axios', () => {
    const createClient = (config = {}) => ({
        defaults: {
            ...config,
            headers: config.headers || {},
        },
        get: jest.fn(),
        post: jest.fn(),
        put: jest.fn(),
        delete: jest.fn(),
        interceptors: {
            request: { use: jest.fn() },
            response: { use: jest.fn() },
        },
    });
    return {
        __esModule: true,
        create: createClient,
        default: { create: createClient },
    };
});

jest.mock('./api', () => ({
    __esModule: true,
    default: {
        get: jest.fn(),
        post: jest.fn(),
        put: jest.fn(),
        delete: jest.fn(),
        interceptors: {
            request: { use: jest.fn() },
            response: { use: jest.fn() },
        },
    },
    configureApiHandlers: jest.fn(),
}));

const mockApi = require('./api').default;

jest.mock(
    'react-router-dom',
    () => ({
        Link: ({ to, children, ...rest }) => (
            <a href={to} {...rest}>
                {children}
            </a>
        ),
        useNavigate: () => jest.fn(),
        useLocation: () => ({ pathname: '/' }),
        useParams: () => ({ id: '1' }),
    }),
    { virtual: true }
);

const mockLogin = jest.fn();
const mockRegister = jest.fn();
const mockLogout = jest.fn();

jest.mock('../context/AuthContext', () => ({
    useAuth: () => ({
        user: { id: 1, email: 'customer@example.test', role: 'CUSTOMER' },
        login: mockLogin,
        register: mockRegister,
        logout: mockLogout,
        isAuthenticated: true,
        loading: false,
    }),
}));

const createMockHealthClient = (handler) => ({
    get: jest.fn(handler),
});

const livenessOk = () => ({
    status: 200,
    headers: { 'content-type': 'application/json' },
    data: { status: 'UP' },
});

const readinessOk = () => ({
    status: 200,
    headers: { 'content-type': 'application/json' },
    data: {
        status: 'UP',
        service: EXPECTED_SERVICE_NAME,
        database: 'UP',
    },
});

const readinessDbDown = () => ({
    status: 503,
    headers: { 'content-type': 'application/json' },
    data: {
        status: 'DOWN',
        service: EXPECTED_SERVICE_NAME,
        database: 'DOWN',
    },
});

const htmlLoadingPage = () => ({
    status: 200,
    headers: { 'content-type': 'text/html; charset=utf-8' },
    data: '<!DOCTYPE html><html><body>Starting service...</body></html>',
});

describe('backendReadiness unit and recovery tests', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        localStorage.clear();
    });

    test('uses separate unauthenticated health client with no JWT or custom headers', () => {
        localStorage.setItem('token', 'secret-jwt-token');
        const client = createHealthClient('https://customer-support-backend-yjmo.onrender.com');
        expect(client.defaults.baseURL).toBe('https://customer-support-backend-yjmo.onrender.com');
        expect(client.defaults.timeout).toBe(READINESS_CONFIG.PROBE_TIMEOUT_MS);
        expect(client.defaults.withCredentials).toBe(false);
        expect(client.defaults.headers.Authorization).toBeUndefined();
        expect(client.defaults.headers.common?.Authorization).toBeUndefined();
    });

    test('rejects Render HTML loading pages and unexpected JSON payloads', () => {
        expect(isValidLivenessResponse(htmlLoadingPage())).toBe(false);
        expect(isValidReadinessResponse(htmlLoadingPage())).toBe(false);
        expect(isValidLivenessResponse({ status: 200, data: { status: 'DOWN' } })).toBe(false);
        expect(isValidReadinessResponse({ status: 200, data: { status: 'UP', database: 'DOWN', service: EXPECTED_SERVICE_NAME } })).toBe(false);
        expect(isValidReadinessResponse({ status: 200, data: { status: 'UP', database: 'UP', service: 'OtherService' } })).toBe(false);
        expect(isValidLivenessResponse(livenessOk())).toBe(true);
        expect(isValidReadinessResponse(readinessOk())).toBe(true);
    });

    test('calculates exponential backoff with 1.5x multiplier and 15s cap', () => {
        expect(calculateNextDelay(1)).toBe(3000);
        expect(calculateNextDelay(2)).toBe(4500);
        expect(calculateNextDelay(3)).toBe(6750);
        expect(calculateNextDelay(4)).toBe(10125);
        expect(calculateNextDelay(5)).toBe(15000);
        expect(calculateNextDelay(10)).toBe(15000);
    });

    test('executes liveness then readiness flow and marks ready', async () => {
        const calls = [];
        const healthClient = createMockHealthClient(async (path) => {
            calls.push(path);
            if (path === '/health') return livenessOk();
            if (path === '/health/ready') return readinessOk();
            throw new Error('Unexpected path');
        });

        const manager = createBackendReadinessManager({ healthClient, sleep: async () => {} });
        const result = await manager.startWarmUp();

        expect(result).toBe(true);
        expect(calls).toEqual(['/health', '/health/ready']);
        expect(manager.getState().status).toBe(READINESS_STATUS.READY);
        expect(manager.getState().isReady).toBe(true);
        expect(manager.getState().databaseStatus).toBe('UP');
    });

    test('recovers from 502, 503, 504, HTML page, and timeout failures', async () => {
        let livenessCall = 0;
        let readinessCall = 0;
        const delays = [];

        const healthClient = createMockHealthClient(async (path) => {
            if (path === '/health') {
                livenessCall += 1;
                if (livenessCall === 1) return { status: 502, data: 'Bad Gateway' };
                if (livenessCall === 2) return htmlLoadingPage();
                if (livenessCall === 3) {
                    const err = new Error('timeout of 15000ms exceeded');
                    err.code = 'ECONNABORTED';
                    throw err;
                }
                return livenessOk();
            }
            if (path === '/health/ready') {
                readinessCall += 1;
                if (readinessCall === 1) return readinessDbDown();
                if (readinessCall === 2) return { status: 504, data: 'Gateway Timeout' };
                return readinessOk();
            }
            throw new Error('Unexpected path');
        });

        const manager = createBackendReadinessManager({
            healthClient,
            sleep: async (ms) => {
                delays.push(ms);
            },
        });

        const result = await manager.startWarmUp();
        expect(result).toBe(true);
        expect(manager.getState().isReady).toBe(true);
        expect(delays).toEqual([3000, 4500, 6750, 10125, 15000]);
    });

    test('expires at 6-minute deadline and supports manual retry', async () => {
        let currentTime = 1000;
        let shouldSucceed = false;

        const healthClient = createMockHealthClient(async (path) => {
            if (!shouldSucceed) {
                return { status: 503, data: { status: 'DOWN' } };
            }
            return path === '/health' ? livenessOk() : readinessOk();
        });

        const manager = createBackendReadinessManager({
            healthClient,
            now: () => currentTime,
            sleep: async (ms) => {
                currentTime += ms;
            },
        });

        const firstResult = await manager.startWarmUp();
        expect(firstResult).toBe(false);
        expect(manager.getState().status).toBe(READINESS_STATUS.UNAVAILABLE);
        expect(manager.getState().isUnavailable).toBe(true);

        shouldSucceed = true;
        const retryResult = await manager.retry();
        expect(retryResult).toBe(true);
        expect(manager.getState().status).toBe(READINESS_STATUS.READY);
        expect(manager.getState().attempt).toBe(1);
    });

    test('deduplicates concurrent warm-up calls into a single probe loop', async () => {
        let resolveHealth;
        const healthClient = createMockHealthClient(
            (path) =>
                new Promise((resolve) => {
                    if (path === '/health') {
                        resolveHealth = () => resolve(livenessOk());
                    } else {
                        resolve(readinessOk());
                    }
                })
        );

        const manager = createBackendReadinessManager({ healthClient, sleep: async () => {} });
        const p1 = manager.startWarmUp();
        const p2 = manager.startWarmUp();
        const p3 = manager.ensureReady();

        expect(healthClient.get).toHaveBeenCalledTimes(1);
        resolveHealth();

        const results = await Promise.all([p1, p2, p3]);
        expect(results).toEqual([true, true, true]);
        expect(healthClient.get).toHaveBeenCalledTimes(2); // 1x /health, 1x /health/ready
    });

    test('cancels abandoned requests safely', async () => {
        let capturedSignal;
        const healthClient = createMockHealthClient(
            (path, config) =>
                new Promise((_, reject) => {
                    capturedSignal = config.signal;
                    config.signal.addEventListener('abort', () => {
                        const err = new Error('canceled');
                        err.name = 'AbortError';
                        reject(err);
                    });
                })
        );

        const manager = createBackendReadinessManager({ healthClient, sleep: async () => {} });
        const promise = manager.startWarmUp();
        manager.cancel();

        const result = await promise;
        expect(result).toBe(false);
        expect(capturedSignal.aborted).toBe(true);
    });

    test('rechecks stale readiness after 4-minute freshness window', async () => {
        let currentTime = 0;
        const healthClient = createMockHealthClient(async (path) =>
            path === '/health' ? livenessOk() : readinessOk()
        );

        const manager = createBackendReadinessManager({
            healthClient,
            now: () => currentTime,
            sleep: async () => {},
        });

        await manager.startWarmUp();
        expect(healthClient.get).toHaveBeenCalledTimes(2);
        expect(manager.recheckIfStale()).toBeNull();

        currentTime += READINESS_CONFIG.FRESHNESS_WINDOW_MS + 1;
        expect(manager.isStale()).toBe(true);

        await manager.recheckIfStale();
        expect(healthClient.get).toHaveBeenCalledTimes(4);
    });

    test('formats distinct error messages without blaming CORS for network failures', () => {
        expect(getErrorMessage({ response: { status: 502 } })).toMatch(/502/);
        expect(getErrorMessage({ response: { status: 503 } })).toMatch(/503/);
        expect(getErrorMessage({ response: { status: 504 } })).toMatch(/504/);
        expect(getErrorMessage({ code: 'ECONNABORTED', message: 'timeout' })).toMatch(/timed out/i);
        expect(getErrorMessage({ code: 'ERR_NETWORK', isAxiosError: true })).not.toMatch(/cors/i);
        expect(getErrorMessage({ response: { status: 400, data: { message: 'Bad field' } } })).toBe('Bad field');
        expect(getErrorMessage({ response: { status: 401, data: { message: 'Invalid email or password' } } })).toBe('Invalid email or password');
        expect(getErrorMessage({ response: { status: 403 } })).toMatch(/permission/i);
        expect(getErrorMessage({ response: { status: 409, data: { message: 'Email already exists' } } })).toBe('Email already exists');

        expect(isBackendUnavailableError({ response: { status: 503 } })).toBe(true);
        expect(isBackendUnavailableError({ response: { status: 401 } })).toBe(false);
        expect(isBackendUnavailableError({ response: { status: 403 } })).toBe(false);
    });

    test('preserves auth state during backend outage recovery', async () => {
        localStorage.setItem('token', 'valid-user-token');
        const healthClient = createMockHealthClient(async (path) =>
            path === '/health' ? livenessOk() : readinessOk()
        );
        const manager = createBackendReadinessManager({ healthClient, sleep: async () => {} });

        await manager.reportBackendUnavailable('502 Bad Gateway');

        expect(localStorage.getItem('token')).toBe('valid-user-token');
        expect(mockLogout).not.toHaveBeenCalled();
    });
});

describe('UI readiness integration tests', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    test('banner shows startup progress, database phase, hides on ready, and supports retry', async () => {
        let resolveHealth;
        let resolveReady;
        let callCount = 0;

        const healthClient = createMockHealthClient((path) => {
            callCount += 1;
            if (path === '/health') {
                return new Promise((resolve) => {
                    resolveHealth = () => resolve(livenessOk());
                });
            }
            return new Promise((resolve) => {
                resolveReady = () => resolve(readinessOk());
            });
        });

        const manager = createBackendReadinessManager({ healthClient, sleep: async () => {} });

        render(
            <BackendReadinessProvider manager={manager}>
                <BackendStatusBanner />
            </BackendReadinessProvider>
        );

        expect(screen.getByText(/Starting server\. Please wait\.\.\./i)).toBeInTheDocument();
        expect(screen.getByText(/Waking up the backend service \(attempt 1\)/i)).toBeInTheDocument();

        await act(async () => {
            resolveHealth();
        });

        expect(await screen.findByText(/Database is initializing/i)).toBeInTheDocument();

        await act(async () => {
            resolveReady();
        });

        await waitFor(() => {
            expect(screen.queryByText(/Starting server\. Please wait\.\.\./i)).not.toBeInTheDocument();
        });
        expect(callCount).toBe(2);
    });

    test('login allows typing during startup, disables submit, and preserves values until ready', async () => {
        let resolveHealth;
        const healthClient = createMockHealthClient((path) => {
            if (path === '/health') {
                return new Promise((resolve) => {
                    resolveHealth = () => resolve(livenessOk());
                });
            }
            return Promise.resolve(readinessOk());
        });

        const manager = createBackendReadinessManager({ healthClient, sleep: async () => {} });
        mockLogin.mockResolvedValue({ id: 1, email: 'alice@example.test', role: 'CUSTOMER' });

        render(
            <BackendReadinessProvider manager={manager}>
                <BackendStatusBanner />
                <Login />
            </BackendReadinessProvider>
        );

        const emailInput = screen.getByLabelText(/email address/i);
        const passwordInput = screen.getByLabelText(/password/i);
        const button = screen.getByRole('button', { name: /starting server/i });

        expect(button).toBeDisabled();

        fireEvent.change(emailInput, { target: { value: 'alice@example.test' } });
        fireEvent.change(passwordInput, { target: { value: 'StrongPass#1' } });
        fireEvent.click(button);

        expect(mockLogin).not.toHaveBeenCalled();

        await act(async () => {
            resolveHealth();
        });

        const readyButton = await screen.findByRole('button', { name: /sign in/i });
        expect(readyButton).not.toBeDisabled();
        expect(emailInput.value).toBe('alice@example.test');
        expect(passwordInput.value).toBe('StrongPass#1');

        // Double click should not trigger duplicate login submissions
        fireEvent.click(readyButton);
        fireEvent.click(readyButton);
        await waitFor(() => {
            expect(mockLogin).toHaveBeenCalledTimes(1);
        });
    });

    test('register disables submit during startup and preserves entered form values', async () => {
        let resolveHealth;
        const healthClient = createMockHealthClient((path) => {
            if (path === '/health') {
                return new Promise((resolve) => {
                    resolveHealth = () => resolve(livenessOk());
                });
            }
            return Promise.resolve(readinessOk());
        });

        const manager = createBackendReadinessManager({ healthClient, sleep: async () => {} });

        render(
            <BackendReadinessProvider manager={manager}>
                <Register />
            </BackendReadinessProvider>
        );

        const nameInput = screen.getByLabelText(/full name/i);
        const emailInput = screen.getByLabelText(/email address/i);
        const button = screen.getByRole('button', { name: /starting server/i });

        expect(button).toBeDisabled();
        fireEvent.change(nameInput, { target: { value: 'Alice' } });
        fireEvent.change(emailInput, { target: { value: 'alice@example.test' } });

        await act(async () => {
            resolveHealth();
        });

        await waitFor(() => {
            expect(screen.getByRole('button', { name: /create account/i })).not.toBeDisabled();
        });
        expect(nameInput.value).toBe('Alice');
        expect(emailInput.value).toBe('alice@example.test');
    });

    test('customer dashboard gates loading on readiness and auto-loads when ready', async () => {
        let resolveHealth;
        const healthClient = createMockHealthClient((path) => {
            if (path === '/health') {
                return new Promise((resolve) => {
                    resolveHealth = () => resolve(livenessOk());
                });
            }
            return Promise.resolve(readinessOk());
        });

        mockApi.get.mockResolvedValue({
            data: [
                {
                    id: 10,
                    title: 'Printer offline',
                    description: 'Cannot print from floor 2',
                    status: 'New',
                    createdAt: '2026-01-01T10:00:00Z',
                },
            ],
        });

        const manager = createBackendReadinessManager({ healthClient, sleep: async () => {} });

        render(
            <BackendReadinessProvider manager={manager}>
                <CustomerDashboard />
            </BackendReadinessProvider>
        );

        expect(screen.getByText(/Starting server\. Please wait\.\.\./i)).toBeInTheDocument();
        expect(screen.queryByText(/No tickets yet/i)).not.toBeInTheDocument();
        expect(mockApi.get).not.toHaveBeenCalled();

        await act(async () => {
            resolveHealth();
        });

        expect(await screen.findByText(/Printer offline/i)).toBeInTheDocument();
        expect(mockApi.get).toHaveBeenCalledTimes(1);
    });
});
