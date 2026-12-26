const BACKEND_UNAVAILABLE_STATUSES = new Set([502, 503, 504]);

export const isRequestCanceled = (error) => {
    if (!error) return false;
    return error.code === 'ERR_CANCELED' || error.name === 'CanceledError' || error.name === 'AbortError';
};

export const isTimeoutError = (error) => {
    if (!error) return false;
    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
        return true;
    }
    const message = String(error.message || '').toLowerCase();
    return message.includes('timeout') || message.includes('timed out');
};

export const isNetworkError = (error) => {
    if (!error || isRequestCanceled(error) || isTimeoutError(error)) {
        return false;
    }
    return !error.response && (error.code === 'ERR_NETWORK' || error.isAxiosError || Boolean(error.request));
};

export const isBackendUnavailableError = (error) => {
    if (!error || isRequestCanceled(error)) {
        return false;
    }
    const status = error.status ?? error.response?.status;
    if (BACKEND_UNAVAILABLE_STATUSES.has(status)) {
        return true;
    }
    return isTimeoutError(error) || isNetworkError(error);
};

export const isAuthEndpoint = (url) => {
    if (!url || typeof url !== 'string') return false;
    return url.includes('/auth/login') || url.includes('/auth/register');
};

export const extractServerMessage = (data) => {
    if (!data) return null;
    if (typeof data === 'string') {
        const trimmed = data.trim();
        if (!trimmed) return null;
        // Avoid surfacing raw HTML error pages from reverse proxies.
        if (trimmed.startsWith('<') || trimmed.toLowerCase().includes('<!doctype html')) {
            return null;
        }
        return trimmed;
    }
    if (typeof data === 'object') {
        if (typeof data.message === 'string' && data.message.trim()) {
            return data.message.trim();
        }
        if (typeof data.error === 'string' && data.error.trim()) {
            return data.error.trim();
        }
    }
    return null;
};

export const getErrorMessage = (error, fallback = 'An unexpected error occurred. Please try again.') => {
    if (!error) return fallback;
    if (typeof error === 'string') return error;
    if (isRequestCanceled(error)) {
        return 'Request was canceled.';
    }

    const status = error.status ?? error.response?.status;
    const serverMessage = extractServerMessage(error.response?.data ?? error.data);

    if (status === 502) {
        return 'The server is waking up or temporarily unreachable (502 Bad Gateway). Please wait a moment and try again.';
    }
    if (status === 503) {
        return 'The server or database is temporarily unavailable (503 Service Unavailable). Please wait a moment and try again.';
    }
    if (status === 504) {
        return 'The server took too long to respond (504 Gateway Timeout). Please try again shortly.';
    }
    if (isTimeoutError(error)) {
        return 'The request timed out while waiting for the server. Please try again.';
    }
    if (isNetworkError(error)) {
        return 'Unable to reach the server. Please check your internet connection or wait while the server starts up.';
    }

    if (status === 400) {
        return serverMessage || 'Invalid request. Please check your input and try again.';
    }
    if (status === 401) {
        return serverMessage || 'Authentication failed. Please check your credentials or sign in again.';
    }
    if (status === 403) {
        return serverMessage || 'You do not have permission to perform this action.';
    }
    if (status === 404) {
        return serverMessage || 'The requested resource was not found.';
    }
    if (status === 409) {
        return serverMessage || 'This operation conflicts with existing data.';
    }

    if (serverMessage) {
        return serverMessage;
    }

    if (typeof error.message === 'string' && error.message.trim()) {
        return error.message.trim();
    }

    return fallback;
};

export const normalizeApiError = (error, fallbackMessage) => {
    if (!error) {
        const normalized = new Error(fallbackMessage || 'An unexpected error occurred.');
        normalized.status = undefined;
        normalized.isBackendUnavailable = false;
        normalized.isTimeout = false;
        normalized.isNetworkError = false;
        normalized.isCanceled = false;
        return normalized;
    }

    const status = error.status ?? error.response?.status;
    const timeout = isTimeoutError(error);
    const network = isNetworkError(error);
    const canceled = isRequestCanceled(error);
    const unavailable = isBackendUnavailableError(error);
    const message = getErrorMessage(error, fallbackMessage);

    // Mutate/enrich error when it is an Error object so Axios metadata remains intact.
    if (error instanceof Error) {
        error.status = status;
        error.data = error.response?.data ?? error.data;
        error.isTimeout = timeout;
        error.isNetworkError = network;
        error.isCanceled = canceled;
        error.isBackendUnavailable = unavailable;
        error.userMessage = message;
        return error;
    }

    const wrapped = new Error(message);
    wrapped.status = status;
    wrapped.code = error.code;
    wrapped.response = error.response;
    wrapped.data = error.response?.data ?? error.data;
    wrapped.isTimeout = timeout;
    wrapped.isNetworkError = network;
    wrapped.isCanceled = canceled;
    wrapped.isBackendUnavailable = unavailable;
    wrapped.userMessage = message;
    return wrapped;
};
