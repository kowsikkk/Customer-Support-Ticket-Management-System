import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useBackendReadiness } from '../context/BackendReadinessContext';
import { kbService } from '../util/kbService';
import { getErrorMessage } from '../util/errorMessages';
import DashboardLayout from '../components/DashboardLayout';
import BackendWaitState from '../components/BackendWaitState';

const KnowledgeBase = () => {
    const [articles, setArticles] = useState([]);
    const [filteredArticles, setFilteredArticles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [hasLoaded, setHasLoaded] = useState(false);
    const [error, setError] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedArticle, setSelectedArticle] = useState(null);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [newArticle, setNewArticle] = useState({ title: '', content: '' });
    const [creating, setCreating] = useState(false);
    const fetchingRef = useRef(false);
    const creatingRef = useRef(false);
    const { user } = useAuth();
    const { isReady } = useBackendReadiness();

    const fetchArticles = useCallback(async () => {
        if (!isReady || fetchingRef.current) return;
        fetchingRef.current = true;
        setLoading(true);
        setError('');
        try {
            const data = await kbService.getAllArticles();
            setArticles(data);
            setHasLoaded(true);
        } catch (err) {
            setError(getErrorMessage(err, 'Failed to load knowledge base articles. Please try again later.'));
        } finally {
            setLoading(false);
            fetchingRef.current = false;
        }
    }, [isReady]);

    useEffect(() => {
        if (isReady) {
            fetchArticles();
        }
    }, [isReady, fetchArticles]);

    useEffect(() => {
        if (!searchTerm) {
            setFilteredArticles(articles);
        } else {
            const filtered = articles.filter(article =>
                article.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                article.content.toLowerCase().includes(searchTerm.toLowerCase())
            );
            setFilteredArticles(filtered);
        }
    }, [articles, searchTerm]);

    const handleArticleClick = (article) => {
        setSelectedArticle(article);
    };

    const handleBackToList = () => {
        setSelectedArticle(null);
    };

    const handleCreateArticle = async (e) => {
        e.preventDefault();
        if (!isReady || creatingRef.current) return;
        if (!newArticle.title.trim() || !newArticle.content.trim()) {
            setError('Please fill in all fields');
            return;
        }

        creatingRef.current = true;
        setCreating(true);
        setError('');
        try {
            await kbService.createArticle(newArticle);
            setShowCreateModal(false);
            setNewArticle({ title: '', content: '' });
            await fetchArticles();
        } catch (err) {
            setError(getErrorMessage(err, 'Failed to create article. Please try again.'));
        } finally {
            setCreating(false);
            creatingRef.current = false;
        }
    };

    const handleCancelCreate = () => {
        setShowCreateModal(false);
        setNewArticle({ title: '', content: '' });
        setError('');
    };

    const renderArticleList = () => (
        <div className="space-y-6">
            {/* Search */}
            <div className="professional-card p-6">
                <div className="max-w-2xl mx-auto">
                    <div className="text-center mb-6">
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">Search Knowledge Base</h3>
                        <p className="text-gray-600">Find answers to your questions quickly</p>
                    </div>
                    <div className="relative">
                        <input
                            id="search"
                            className="input-field pr-10 text-base sm:text-lg py-3 sm:py-4"
                            placeholder="Search for articles, topics, or keywords..."
                            type="search"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                        {searchTerm && (
                            <button
                                onClick={() => setSearchTerm('')}
                                className="absolute inset-y-0 right-0 pr-4 flex items-center text-gray-400 hover:text-gray-600"
                            >
                                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {/* Articles Grid */}
            {filteredArticles.length === 0 ? (
                <div className="bg-white shadow rounded-lg p-12 text-center">
                    <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                    </svg>
                    <p className="text-gray-500 text-lg font-medium mt-4">
                        {searchTerm ? 'No articles found matching your search.' : 'No articles available.'}
                    </p>
                    {searchTerm && (
                        <button
                            onClick={() => setSearchTerm('')}
                            className="mt-4 btn-secondary"
                        >
                            Clear Search
                        </button>
                    )}
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredArticles.map((article) => (
                        <div key={article.id} className="professional-card cursor-pointer group" onClick={() => handleArticleClick(article)}>
                            <div className="p-6">
                                <div className="flex items-start justify-between mb-4">
                                    <div className="flex items-start space-x-3">
                                        <div className="flex-shrink-0">
                                            <div className="h-10 w-10 bg-gradient-to-r from-blue-500 to-emerald-500 rounded-lg flex items-center justify-center">
                                                <svg className="h-5 w-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                                </svg>
                                            </div>
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <h3 className="text-lg font-semibold text-gray-900 mb-2 line-clamp-2 group-hover:text-blue-600 transition-colors">
                                                {article.title}
                                            </h3>
                                        </div>
                                    </div>
                                    <svg className="w-5 h-5 text-gray-400 flex-shrink-0 group-hover:text-blue-500 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                    </svg>
                                </div>
                                <p className="text-sm text-gray-600 mb-4 line-clamp-3 leading-relaxed">
                                    {article.content.substring(0, 150)}...
                                </p>
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center space-x-2 text-xs text-gray-500">
                                    </div>
                                    <span className="text-blue-600 font-semibold text-sm group-hover:text-blue-700 transition-colors">Read Article</span>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Help Section */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
                <div className="flex items-start">
                    <div className="flex-shrink-0">
                        <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                    </div>
                    <div className="ml-4">
                        <h3 className="text-lg font-medium text-blue-900 mb-2">
                            Can't find what you're looking for?
                        </h3>
                        <p className="text-blue-700 mb-4">
                            If you can't find the answer to your question in our knowledge base, please create a support ticket and our team will help you.
                        </p>
                        {user?.role === 'CUSTOMER' && (
                            <Link
                                to="/create-ticket"
                                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 transition-colors"
                            >
                                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                                </svg>
                                Create Support Ticket
                            </Link>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );

    const renderArticleDetail = () => (
        <div className="bg-white shadow rounded-lg overflow-hidden">
            <div className="px-6 py-4 bg-gray-50 border-b border-gray-200">
                <div className="flex items-center justify-between">
                    <button
                        onClick={handleBackToList}
                        className="flex items-center text-blue-600 hover:text-blue-700 font-medium"
                    >
                        <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                        </svg>
                        Back to Articles
                    </button>
                </div>
            </div>
            <div className="p-6">
                <h1 className="text-2xl font-bold text-gray-900 mb-6">{selectedArticle.title}</h1>
                <div className="prose max-w-none">
                    <p className="text-gray-700 leading-relaxed whitespace-pre-line">{selectedArticle.content}</p>
                </div>
            </div>
            <div className="px-6 py-4 bg-gray-50 border-t border-gray-200">
                <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-500">Was this article helpful?</span>
                    <div className="flex space-x-2">
                        <button className="text-green-600 hover:text-green-700 text-sm font-medium">Yes</button>
                        <button className="text-red-600 hover:text-red-700 text-sm font-medium">No</button>
                    </div>
                </div>
            </div>
        </div>
    );

    const renderHeader = () => (
        <div className="professional-card p-5 sm:p-8">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-start sm:items-center space-x-3 sm:space-x-4 min-w-0">
                    <div className="h-11 w-11 sm:h-12 sm:w-12 bg-gradient-to-r from-emerald-600 to-blue-600 rounded-xl flex items-center justify-center flex-shrink-0">
                        <svg className="h-6 w-6 sm:h-7 sm:w-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                        </svg>
                    </div>
                    <div className="min-w-0">
                        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 break-words text-left m-0">
                            {selectedArticle ? selectedArticle.title : 'Knowledge Base'}
                        </h1>
                        <p className="text-gray-600 mt-1 text-sm sm:text-base text-left m-0">
                            {selectedArticle ? 'Detailed article information' : 'Find answers to common questions and get help instantly'}
                        </p>
                        {!selectedArticle && hasLoaded && (
                            <div className="flex items-center space-x-2 mt-2">
                                <span className="bg-emerald-100 text-emerald-800 px-2 py-1 rounded-full text-xs font-semibold">
                                    {filteredArticles.length} articles available
                                </span>
                            </div>
                        )}
                    </div>
                </div>
                {user?.role === 'ADMIN' && !selectedArticle && (
                    <button
                        onClick={() => setShowCreateModal(true)}
                        disabled={!isReady || creating}
                        className="w-full sm:w-auto btn-primary flex items-center justify-center space-x-2 whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed flex-shrink-0"
                    >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                        </svg>
                        <span>{!isReady ? 'Starting server...' : 'Add New Article'}</span>
                    </button>
                )}
            </div>
        </div>
    );

    if (!isReady && !hasLoaded) {
        return (
            <DashboardLayout>
                <div className="space-y-6">
                    {renderHeader()}
                    <BackendWaitState resourceLabel="knowledge base articles" />
                </div>
            </DashboardLayout>
        );
    }

    if (loading && !hasLoaded) {
        return (
            <DashboardLayout>
                <div className="flex items-center justify-center py-12">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                    <span className="ml-2 text-gray-600">Loading knowledge base...</span>
                </div>
            </DashboardLayout>
        );
    }

    return (
        <DashboardLayout>
            <div className="space-y-6">
                {renderHeader()}

                {/* Error Message */}
                {error && (
                    <div className="bg-yellow-50 border border-yellow-200 text-yellow-700 px-4 py-3 rounded-md flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center">
                            <svg className="w-5 h-5 mr-2 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                            </svg>
                            <span>{error}</span>
                        </div>
                        {isReady && (
                            <button type="button" onClick={fetchArticles} className="btn-secondary btn-sm flex-shrink-0">
                                Retry
                            </button>
                        )}
                    </div>
                )}

                {!hasLoaded && !error && <BackendWaitState resourceLabel="knowledge base articles" />}

                {/* Content */}
                {hasLoaded && (selectedArticle ? renderArticleDetail() : renderArticleList())}

                {/* Create Article Modal */}
                {showCreateModal && (
                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                        <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                            <div className="px-6 py-4 border-b border-gray-200">
                                <h3 className="text-lg font-semibold text-gray-900">Create New Article</h3>
                            </div>
                            <form onSubmit={handleCreateArticle} className="p-6 space-y-4">
                                <div>
                                    <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-2">
                                        Article Title
                                    </label>
                                    <input
                                        type="text"
                                        id="title"
                                        value={newArticle.title}
                                        onChange={(e) => setNewArticle({ ...newArticle, title: e.target.value })}
                                        className="input-field"
                                        placeholder="Enter article title"
                                        required
                                    />
                                </div>
                                <div>
                                    <label htmlFor="content" className="block text-sm font-medium text-gray-700 mb-2">
                                        Article Content
                                    </label>
                                    <textarea
                                        id="content"
                                        value={newArticle.content}
                                        onChange={(e) => setNewArticle({ ...newArticle, content: e.target.value })}
                                        className="input-field"
                                        rows={10}
                                        placeholder="Enter article content"
                                        required
                                    />
                                </div>
                                <div className="flex justify-end space-x-3 pt-4">
                                    <button
                                        type="button"
                                        onClick={handleCancelCreate}
                                        className="btn-secondary"
                                        disabled={creating}
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
                                        disabled={!isReady || creating}
                                    >
                                        {!isReady ? 'Starting server...' : creating ? 'Creating...' : 'Create Article'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}
            </div>
        </DashboardLayout>
    );
};

export default KnowledgeBase;
