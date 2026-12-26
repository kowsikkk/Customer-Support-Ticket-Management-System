import axios from 'axios';

export const EXPECTED_SERVICE_NAME = 'CustomerSupportTicketManagementSystem';

export const READINESS_CONFIG = {
    INITIAL_RETRY_DELAY_MS: 3000,
    BACKOFF_MULTIPLIER: 1.5,
    MAX_RETRY_DELAY_MS: 15000,
    PROBE_TIMEOUT_MS: 15000,
    MAX_STARTUP_WAIT_MS: 360000, // 6 minutes
    FRESHNESS_WINDOW_MS: 240000, // 4 minutes
};

export const READINESS_STATUS = {
    IDLE: 'idle',
    CHECKING_LIVENESS: 'checking_liveness',
    CHECKING_READINESS: 'checking_readiness',
    READY: 'ready',
    UNAVAILABLE: 'unavailable',
};

export const getApiBaseUrl = () =>
    (process.env.REACT_APP_API_URL || 'http://localhost:8080').replace(/\/+$/, '');

// Dedicated unauthenticated health client with no JWT or custom headers.
export const createHealthClient = (baseURL = getApiBaseUrl()) =>
    axios.create({
        baseURL,
        timeout: READINESS_CONFIG.PROBE_TIMEOUT_MS,
        withCredentials: false,
        headers: {},
    });

const isPlainJsonObject = (value) =>
    value !== null && typeof value === 'object' && !Array.isArray(value);

const isHtmlResponse = (response) => {
    const contentType = String(
        response?.headers?.['content-type'] || response?.headers?.['Content-Type'] || ''
    ).toLowerCase();
    if (contentType.includes('text/html')) {
        return true;
    }
    if (typeof response?.data === 'string') {
        const trimmed = response.data.trim().toLowerCase();
        return trimmed.startsWith('<!doctype html') || trimmed.startsWith('<html') || trimmed.startsWith('<');
    }
    return false;
};

export const isValidLivenessResponse = (response) => {
    if (!response || response.status !== 200) return false;
    if (isHtmlResponse(response)) return false;
    if (!isPlainJsonObject(response.data)) return false;
    return response.data.status === 'UP';
};

export const isValidReadinessResponse = (response) => {
    if (!response || response.status !== 200) return false;
    if (isHtmlResponse(response)) return false;
    if (!isPlainJsonObject(response.data)) return false;
    return (
        response.data.status === 'UP' &&
        response.data.database === 'UP' &&
        response.data.service === EXPECTED_SERVICE_NAME
    );
};

export const calculateNextDelay = (attemptNumber, config = READINESS_CONFIG) => {
    const exponent = Math.max(0, attemptNumber - 1);
    const delay = config.INITIAL_RETRY_DELAY_MS * Math.pow(config.BACKOFF_MULTIPLIER, exponent);
    return Math.min(config.MAX_RETRY_DELAY_MS, Math.round(delay));
};

const createInitialState = () => ({
    status: READINESS_STATUS.IDLE,
    attempt: 0,
    databaseStatus: 'UNKNOWN',
    lastCheckedAt: null,
    lastError: null,
    deadlineAt: null,
});

const defaultSleep = (ms, signal) =>
    new Promise((resolve, reject) => {
        if (signal?.aborted) {
            const abortErr = new Error('Aborted');
            abortErr.name = 'AbortError';
            reject(abortErr);
            return;
        }
        const timerId = setTimeout(() => {
            if (signal) {
                signal.removeEventListener('abort', onAbort);
            }
            resolve();
        }, ms);

        const onAbort = () => {
            clearTimeout(timerId);
            const abortErr = new Error('Aborted');
            abortErr.name = 'AbortError';
            reject(abortErr);
        };

        if (signal) {
            signal.addEventListener('abort', onAbort, { once: true });
        }
    });

export const createBackendReadinessManager = (options = {}) => {
    const config = { ...READINESS_CONFIG, ...(options.config || {}) };
    const healthClient = options.healthClient || createHealthClient(options.baseURL);
    const now = options.now || (() => Date.now());
    const sleep = options.sleep || defaultSleep;

    let state = createInitialState();
    let listeners = new Set();
    let activePromise = null;
    let activeAbortController = null;
    let activeCycleId = 0;

    const notify = () => {
        const snapshot = getState();
        listeners.forEach((listener) => listener(snapshot));
    };

    const setState = (patch) => {
        state = { ...state, ...patch };
        notify();
    };

    const getState = () => ({
        ...state,
        isReady: state.status === READINESS_STATUS.READY,
        isChecking:
            state.status === READINESS_STATUS.CHECKING_LIVENESS ||
            state.status === READINESS_STATUS.CHECKING_READINESS,
        isUnavailable: state.status === READINESS_STATUS.UNAVAILABLE,
    });

    const isFresh = () => {
        if (state.status !== READINESS_STATUS.READY || state.lastCheckedAt === null) {
            return false;
        }
        return now() - state.lastCheckedAt < config.FRESHNESS_WINDOW_MS;
    };

    const isStale = () => !isFresh();

    const subscribe = (listener) => {
        listeners.add(listener);
        listener(getState());
        return () => {
            listeners.delete(listener);
        };
    };

    const cancelActive = () => {
        activeCycleId += 1;
        if (activeAbortController) {
            activeAbortController.abort();
            activeAbortController = null;
        }
        activePromise = null;
    };

    const runProbe = async (path, validator, signal) => {
        const response = await healthClient.get(path, {
            signal,
            timeout: config.PROBE_TIMEOUT_MS,
            // Treat 503 as a normal response so we can inspect structured database status safely.
            validateStatus: () => true,
        });

        if (validator(response)) {
            return { ok: true, response };
        }

        const isHtml = isHtmlResponse(response);
        const status = response?.status;
        const dbDown =
            path === '/health/ready' &&
            isPlainJsonObject(response?.data) &&
            response.data.database === 'DOWN';

        return {
            ok: false,
            status,
            isHtml,
            dbDown,
            reason: isHtml
                ? 'Received an HTML startup page instead of JSON readiness status.'
                : dbDown
                    ? 'Database is still initializing.'
                    : `Unexpected health response (HTTP ${status ?? 'unknown'}).`,
        };
    };

    const startWarmUp = ({ force = false, initialError = null } = {}) => {
        if (!force && isFresh()) {
            return Promise.resolve(true);
        }

        // Deduplicate concurrent warm-up calls so only one probe loop runs at a time.
        if (activePromise && !force) {
            return activePromise;
        }

        if (force) {
            cancelActive();
        }

        const cycleId = ++activeCycleId;
        const controller = new AbortController();
        activeAbortController = controller;

        const deadlineAt = now() + config.MAX_STARTUP_WAIT_MS;
        let livenessVerified = false;
        let attempt = 0;

        setState({
            status: READINESS_STATUS.CHECKING_LIVENESS,
            attempt: 1,
            databaseStatus: 'UNKNOWN',
            lastError: initialError,
            deadlineAt,
        });

        const loopPromise = (async () => {
            try {
                while (cycleId === activeCycleId && !controller.signal.aborted) {
                    attempt += 1;

                    if (!livenessVerified) {
                        setState({
                            status: READINESS_STATUS.CHECKING_LIVENESS,
                            attempt,
                        });

                        let livenessResult;
                        try {
                            livenessResult = await runProbe(
                                '/health',
                                isValidLivenessResponse,
                                controller.signal
                            );
                        } catch (error) {
                            if (controller.signal.aborted || cycleId !== activeCycleId) {
                                return false;
                            }
                            livenessResult = {
                                ok: false,
                                isHtml: false,
                                reason:
                                    error?.code === 'ECONNABORTED' || error?.code === 'ETIMEDOUT'
                                        ? 'Health check timed out.'
                                        : 'Backend is still waking up.',
                            };
                        }

                        if (controller.signal.aborted || cycleId !== activeCycleId) {
                            return false;
                        }

                        if (livenessResult.ok) {
                            livenessVerified = true;
                        } else {
                            setState({
                                lastError: livenessResult.reason,
                                databaseStatus: 'UNKNOWN',
                            });
                        }
                    }

                    if (livenessVerified) {
                        setState({
                            status: READINESS_STATUS.CHECKING_READINESS,
                            attempt,
                        });

                        let readinessResult;
                        try {
                            readinessResult = await runProbe(
                                '/health/ready',
                                isValidReadinessResponse,
                                controller.signal
                            );
                        } catch (error) {
                            if (controller.signal.aborted || cycleId !== activeCycleId) {
                                return false;
                            }
                            livenessVerified = false;
                            readinessResult = {
                                ok: false,
                                dbDown: false,
                                reason:
                                    error?.code === 'ECONNABORTED' || error?.code === 'ETIMEDOUT'
                                        ? 'Database readiness check timed out.'
                                        : 'Lost connection while checking database readiness.',
                            };
                        }

                        if (controller.signal.aborted || cycleId !== activeCycleId) {
                            return false;
                        }

                        if (readinessResult.ok) {
                            setState({
                                status: READINESS_STATUS.READY,
                                databaseStatus: 'UP',
                                lastCheckedAt: now(),
                                lastError: null,
                                deadlineAt: null,
                                attempt,
                            });
                            return true;
                        }

                        if (!readinessResult.dbDown) {
                            // 502/504/HTML or invalid payload indicates the service itself may be restarting.
                            livenessVerified = false;
                        }

                        setState({
                            databaseStatus: readinessResult.dbDown ? 'DOWN' : 'UNKNOWN',
                            lastError: readinessResult.reason,
                        });
                    }

                    const remainingMs = deadlineAt - now();
                    if (remainingMs <= 0) {
                        setState({
                            status: READINESS_STATUS.UNAVAILABLE,
                            deadlineAt: null,
                            lastError:
                                state.lastError ||
                                'Backend temporarily unavailable. Please try again.',
                        });
                        return false;
                    }

                    const delayMs = Math.min(calculateNextDelay(attempt, config), remainingMs);
                    await sleep(delayMs, controller.signal);
                }

                return false;
            } catch (error) {
                if (controller.signal.aborted || cycleId !== activeCycleId) {
                    return false;
                }
                setState({
                    status: READINESS_STATUS.UNAVAILABLE,
                    deadlineAt: null,
                    lastError: 'Backend temporarily unavailable. Please try again.',
                });
                return false;
            } finally {
                if (cycleId === activeCycleId) {
                    activePromise = null;
                    activeAbortController = null;
                }
            }
        })();

        activePromise = loopPromise;
        return loopPromise;
    };

    const ensureReady = () => {
        if (isFresh()) {
            return Promise.resolve(true);
        }
        return startWarmUp({ force: false });
    };

    const recheckIfStale = () => {
        if (state.status === READINESS_STATUS.READY && isStale()) {
            return startWarmUp({ force: false });
        }
        return null;
    };

    const reportBackendUnavailable = (reason) => {
        if (activePromise) {
            return activePromise;
        }
        return startWarmUp({
            force: true,
            initialError: reason || 'Connection to server lost. Reconnecting...',
        });
    };

    const retry = () => startWarmUp({ force: true });

    const cancel = () => {
        cancelActive();
    };

    const reset = () => {
        cancelActive();
        state = createInitialState();
        notify();
    };

    return {
        getState,
        subscribe,
        isFresh,
        isStale,
        startWarmUp,
        ensureReady,
        recheckIfStale,
        reportBackendUnavailable,
        retry,
        cancel,
        reset,
    };
};

// Shared singleton manager used across the app and Axios response interceptor.
export const backendReadinessManager = createBackendReadinessManager();
