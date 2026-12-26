import React from 'react';
import { useBackendReadiness } from '../context/BackendReadinessContext';
import { READINESS_STATUS } from '../util/backendReadiness';

const BackendStatusBanner = () => {
    const { status, attempt, isReady, isUnavailable, retryConnection } = useBackendReadiness();

    if (isReady || status === READINESS_STATUS.IDLE) {
        return null;
    }

    const displayAttempt = Math.max(1, attempt || 1);
    const isDatabasePhase = status === READINESS_STATUS.CHECKING_READINESS;

    if (isUnavailable) {
        return (
            <div
                role="alert"
                aria-live="assertive"
                className="w-full bg-white border-b-2 border-red-400 shadow-sm relative z-50"
            >
                <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-3">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                        <div className="flex items-start sm:items-center gap-3 min-w-0">
                            <span
                                className="mt-0.5 sm:mt-0 inline-flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-red-100 text-red-700"
                                aria-hidden="true"
                            >
                                <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
                                    <path
                                        fillRule="evenodd"
                                        d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                                        clipRule="evenodd"
                                    />
                                </svg>
                            </span>
                            <div className="min-w-0 text-left">
                                <p className="m-0 text-left text-sm font-semibold text-gray-900 leading-snug break-words">
                                    Backend temporarily unavailable. Please try again.
                                </p>
                                <p className="m-0 text-left text-xs text-gray-600 leading-snug break-words mt-0.5">
                                    The server did not finish starting in time. Your entered data has been preserved.
                                </p>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={retryConnection}
                            className="w-full sm:w-auto flex-shrink-0 inline-flex items-center justify-center px-4 py-2 text-sm font-semibold rounded-lg text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 transition-colors"
                        >
                            Retry Connection
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div
            role="status"
            aria-live="polite"
            aria-atomic="true"
            className="w-full bg-primary-50 border-b border-primary-200 shadow-sm relative z-50"
        >
            <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-3">
                <div className="flex items-start sm:items-center gap-3 min-w-0">
                    <span
                        className="mt-0.5 sm:mt-0 inline-block h-5 w-5 flex-shrink-0 rounded-full border-2 border-primary-200 border-t-primary-600 animate-spin"
                        aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1 text-left">
                        <p className="m-0 text-left text-sm font-semibold text-primary-900 leading-snug break-words">
                            Starting server. Please wait...
                        </p>
                        <p className="m-0 text-left text-xs sm:text-sm text-primary-700 leading-snug break-words mt-0.5">
                            {isDatabasePhase
                                ? `Database is initializing and verifying readiness (attempt ${displayAttempt}). You can browse freely while it starts.`
                                : `Waking up the backend service (attempt ${displayAttempt}). You can browse freely while it starts.`}
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default BackendStatusBanner;
