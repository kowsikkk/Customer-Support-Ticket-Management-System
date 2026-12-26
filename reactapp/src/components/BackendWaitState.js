import React from 'react';
import { useBackendReadiness } from '../context/BackendReadinessContext';

const BackendWaitState = ({ resourceLabel = 'data' }) => {
    const { isUnavailable, status, attempt, retryConnection } = useBackendReadiness();
    const displayAttempt = Math.max(1, attempt || 1);
    const isDatabasePhase = status === 'checking_readiness';

    if (isUnavailable) {
        return (
            <div className="professional-card p-6 sm:p-8 text-center border border-red-200 bg-white">
                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-600">
                    <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                        />
                    </svg>
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    Backend temporarily unavailable. Please try again.
                </h3>
                <p className="text-sm text-gray-600 mb-5 max-w-md mx-auto">
                    Unable to load {resourceLabel} right now. Your session is preserved while the service recovers.
                </p>
                <button
                    type="button"
                    onClick={retryConnection}
                    className="btn-primary btn-sm inline-flex items-center justify-center"
                >
                    Retry Connection
                </button>
            </div>
        );
    }

    return (
        <div className="professional-card p-6 sm:p-8 text-center border border-primary-200 bg-white">
            <div
                className="mx-auto mb-4 h-10 w-10 rounded-full border-4 border-primary-100 border-t-primary-600 animate-spin"
                aria-hidden="true"
            />
            <h3 className="text-lg font-semibold text-primary-900 mb-1">
                Starting server. Please wait...
            </h3>
            <p className="text-sm text-primary-700 max-w-md mx-auto">
                {isDatabasePhase
                    ? `Database is initializing (attempt ${displayAttempt}). Your ${resourceLabel} will load automatically once ready.`
                    : `Waking up the backend service (attempt ${displayAttempt}). Your ${resourceLabel} will load automatically once ready.`}
            </p>
        </div>
    );
};

export default BackendWaitState;
