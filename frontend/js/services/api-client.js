/* Shared REST transport. No domain mapping, storage, logout or mock fallback. */
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.ReveApiClient = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
    'use strict';
    const messages = {
        VALIDATION_ERROR: 'Dữ liệu gửi lên không hợp lệ.',
        AUTHENTICATION_ERROR: 'Vui lòng đăng nhập lại.',
        PERMISSION_ERROR: 'Bạn không có quyền thực hiện thao tác này.',
        NOT_FOUND: 'Không tìm thấy dữ liệu yêu cầu.',
        CONFLICT: 'Dữ liệu đã thay đổi hoặc bị trùng. Vui lòng kiểm tra lại.',
        RATE_LIMIT: 'Có quá nhiều yêu cầu. Vui lòng thử lại sau.',
        SERVER_ERROR: 'Dịch vụ tạm thời không khả dụng.',
        NETWORK_ERROR: 'Không thể kết nối dịch vụ.',
        TIMEOUT: 'Yêu cầu đã quá thời gian chờ.',
        ABORTED: 'Yêu cầu đã được hủy.',
        INVALID_RESPONSE: 'Phản hồi dịch vụ không hợp lệ.',
        CONFIGURATION_ERROR: 'Cấu hình kết nối dịch vụ không hợp lệ.'
    };
    class ApiError extends Error {
        constructor(category, details = {}) {
            super(messages[category] || messages.INVALID_RESPONSE);
            this.name = 'ApiError';
            this.category = category;
            this.status = details.status || 0;
            this.applicationCode = details.applicationCode ?? null;
            this.retryable = Boolean(details.retryable);
            this.requestId = details.requestId || null;
            this.fieldErrors = details.fieldErrors || null;
        }
    }
    function categoryFor(status) {
        return ({400: 'VALIDATION_ERROR', 401: 'AUTHENTICATION_ERROR', 403: 'PERMISSION_ERROR',
            404: 'NOT_FOUND', 409: 'CONFLICT', 423: 'PERMISSION_ERROR', 429: 'RATE_LIMIT'})[status]
            || (status >= 500 ? 'SERVER_ERROR' : 'INVALID_RESPONSE');
    }
    const transient = status => [429, 500, 502, 503, 504].includes(status);
    function numeric(value, fallback, min, max) {
        const n = value === undefined ? fallback : value;
        if (!Number.isFinite(n) || n < min || n > max) throw new ApiError('CONFIGURATION_ERROR');
        return n;
    }
    function originURL(value) {
        try {
            const url = new URL(value);
            if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password
                || url.search || url.hash || url.pathname !== '/') throw new Error();
            return url;
        } catch (_) { throw new ApiError('CONFIGURATION_ERROR'); }
    }
    function createClient(config = {}) {
        const base = originURL(config.baseUrl);
        // Node must explicitly inject fetch: never connect to a default backend in tests.
        if (typeof config.fetch !== 'function') throw new ApiError('CONFIGURATION_ERROR');
        const defaults = {
            timeoutMs: numeric(config.timeoutMs, 15000, 1, 300000),
            retries: numeric(config.retries, 1, 0, 3),
            retryDelayMs: numeric(config.retryDelayMs, 250, 0, 10000)
        };
        if (!Number.isInteger(defaults.retries)) throw new ApiError('CONFIGURATION_ERROR');
        async function request(path, options = {}) {
            const method = String(options.method || 'GET').toUpperCase();
            if (!['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) throw new ApiError('CONFIGURATION_ERROR');
            let url;
            try {
                if (typeof path !== 'string' || /[\\\u0000-\u0020\u007f]/.test(path)
                    || path.startsWith('//') || /%(?:2f|5c|0[ad])/i.test(path.split(/[?#]/)[0])) throw new Error();
                if (!path.startsWith('/') && !/^https?:\/\//i.test(path)) throw new Error();
                url = new URL(path, base);
                if (url.origin !== base.origin || url.username || url.password || url.hash) throw new Error();
                for (const [key, value] of Object.entries(options.query || {})) {
                    if (value === undefined || value === null) continue;
                    url.searchParams.delete(key);
                    for (const item of Array.isArray(value) ? value : [value]) url.searchParams.append(key, String(item));
                }
            } catch (_) { throw new ApiError('CONFIGURATION_ERROR'); }
            const timeoutMs = numeric(options.timeoutMs, defaults.timeoutMs, 1, 300000);
            const retries = method === 'GET' ? numeric(options.retries, defaults.retries, 0, 3) : 0;
            if (!Number.isInteger(retries)) throw new ApiError('CONFIGURATION_ERROR');
            const responseType = options.responseType || 'json';
            if (!['json', 'blob', 'arrayBuffer'].includes(responseType)) throw new ApiError('CONFIGURATION_ERROR');
            const controller = new AbortController();
            let timedOut = false;
            const abortError = () => new ApiError(timedOut ? 'TIMEOUT' : 'ABORTED');
            const checkCancelled = () => { if (controller.signal.aborted) throw abortError(); };
            const cancel = () => controller.abort();
            if (options.signal) {
                if (options.signal.aborted) cancel();
                else options.signal.addEventListener('abort', cancel, {once: true});
            }
            const timer = setTimeout(() => { timedOut = true; controller.abort(); }, timeoutMs);
            // Race even when a provider/mock/body reader ignores AbortSignal; late results are discarded.
            async function interruptible(operation) {
                checkCancelled();
                let onAbort;
                const aborted = new Promise((_, reject) => {
                    onAbort = () => reject(abortError());
                    controller.signal.addEventListener('abort', onAbort, {once: true});
                });
                try { return await Promise.race([Promise.resolve().then(operation), aborted]); }
                finally { controller.signal.removeEventListener('abort', onAbort); }
            }
            async function delay(ms) {
                let handle;
                try { await interruptible(() => new Promise(resolve => { handle = setTimeout(resolve, ms); })); }
                finally { clearTimeout(handle); }
            }
            function failure(status, payload, response) {
                const appCode = payload && Number.isInteger(payload.code) ? payload.code : null;
                const effective = status >= 400 ? status : appCode;
                let requestId = response.headers.get('x-request-id') || (payload && payload.requestId);
                if (typeof requestId !== 'string' || !/^[\w-]{1,100}$/.test(requestId)) requestId = null;
                const rawFields = payload && payload.fieldErrors;
                const fields = Array.isArray(rawFields) ? rawFields.map(x => x && x.field)
                    : rawFields && typeof rawFields === 'object' ? Object.keys(rawFields) : [];
                const fieldErrors = fields.filter(x => typeof x === 'string' && /^[a-zA-Z][\w.[\]-]{0,79}$/.test(x))
                    .slice(0, 50).map(field => ({field, message: messages.VALIDATION_ERROR}));
                return new ApiError(categoryFor(effective), {status, applicationCode: appCode,
                    retryable: method === 'GET' && transient(effective), requestId,
                    fieldErrors: fieldErrors.length ? fieldErrors : null});
            }
            try {
                const headers = new Headers(options.headers || {});
                const provider = options.tokenProvider || config.tokenProvider;
                const token = provider ? await interruptible(() => provider()) : '';
                checkCancelled();
                if (token) headers.set('Authorization', 'Bearer ' + token);
                let body = options.body;
                if (Object.prototype.hasOwnProperty.call(options, 'json')) {
                    try { body = JSON.stringify(options.json); }
                    catch (_) { throw new ApiError('CONFIGURATION_ERROR'); }
                    headers.set('Content-Type', 'application/json');
                } else if (typeof body === 'string' && !headers.has('Content-Type')) {
                    headers.set('Content-Type', 'application/json');
                }
                if ((method === 'GET') && body !== undefined) throw new ApiError('CONFIGURATION_ERROR');
                if (!headers.has('Accept')) headers.set('Accept', responseType === 'json' ? 'application/json' : 'application/octet-stream');
                for (let attempt = 0; ; attempt++) {
                    checkCancelled();
                    try {
                        const response = await interruptible(() => config.fetch(url.href, {
                            method, headers, body, signal: controller.signal,
                            redirect: 'error', credentials: 'omit', referrerPolicy: 'no-referrer'
                        }));
                        checkCancelled();
                        if (response.redirected || (response.url && new URL(response.url).origin !== base.origin)
                            || (response.status >= 300 && response.status < 400)) throw new ApiError('INVALID_RESPONSE', {status: response.status});
                        if (response.ok && [204, 205].includes(response.status)) return null;
                        const contentType = (response.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
                        const isJson = contentType === 'application/json' || /^application\/[\w.+-]+\+json$/.test(contentType);
                        if (response.ok && responseType !== 'json' && !isJson) {
                            const data = await interruptible(() => response[responseType]());
                            checkCancelled();
                            return data;
                        }
                        let payload;
                        if (isJson) {
                            const text = await interruptible(() => response.text());
                            checkCancelled();
                            try { payload = JSON.parse(text); }
                            catch (_) {
                                if (response.ok) throw new ApiError('INVALID_RESPONSE', {status: response.status});
                            }
                        }
                        if (!response.ok) throw failure(response.status, payload, response);
                        if (!isJson) throw new ApiError('INVALID_RESPONSE', {status: response.status});
                        if (payload && typeof payload === 'object' && !Array.isArray(payload)
                            && Object.prototype.hasOwnProperty.call(payload, 'code')) {
                            if (!Number.isInteger(payload.code)) throw new ApiError('INVALID_RESPONSE', {status: response.status});
                            if (payload.code < 200 || payload.code >= 300) throw failure(response.status, payload, response);
                            if (responseType !== 'json') throw new ApiError('INVALID_RESPONSE', {status: response.status});
                            checkCancelled();
                            return payload.data;
                        }
                        if (responseType !== 'json') throw new ApiError('INVALID_RESPONSE', {status: response.status});
                        checkCancelled();
                        return payload;
                    } catch (cause) {
                        checkCancelled();
                        const error = cause instanceof ApiError ? cause : new ApiError('NETWORK_ERROR', {retryable: method === 'GET'});
                        if (attempt >= retries || !error.retryable) throw error;
                        await delay(defaults.retryDelayMs * (attempt + 1));
                    }
                }
            } catch (cause) {
                checkCancelled();
                throw cause instanceof ApiError ? cause : new ApiError('CONFIGURATION_ERROR');
            } finally {
                clearTimeout(timer);
                if (options.signal) options.signal.removeEventListener('abort', cancel);
            }
        }
        return Object.freeze({request,
            get: (path, options) => request(path, {...options, method: 'GET'}),
            post: (path, json, options) => request(path, {...options, method: 'POST', json}),
            put: (path, json, options) => request(path, {...options, method: 'PUT', json}),
            patch: (path, json, options) => request(path, {...options, method: 'PATCH', json}),
            delete: (path, options) => request(path, {...options, method: 'DELETE'})});
    }
    function createBrowserClient(options = {}) {
        if (typeof window === 'undefined') throw new ApiError('CONFIGURATION_ERROR');
        const settings = window.REVE_API_CONFIG || {};
        // Legacy REVE_API_BASE remains supported in one place only.
        return createClient({...settings, baseUrl: settings.baseUrl || window.REVE_API_BASE || window.location.origin,
            ...options, fetch: options.fetch || window.fetch.bind(window)});
    }
    return Object.freeze({ApiError, createClient, createBrowserClient});
});
