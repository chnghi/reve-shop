(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.ReveSession = api.browser(root);
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
    'use strict';
    const KEYS = {CUSTOMER:'reve_auth_customer_v1', ADMIN:'reve_auth_admin_v1'};
    const LEGACY = {
        CUSTOMER:['reve_customer_jwt','reve_user','reve_user_last_activity'],
        ADMIN:['reve_admin_current_user','reve_admin_active_grant_v1','reve_admin_last_activity',
            'reve_admin_scope_market','reve_admin_scope_branch','reve_admin_jwt','reve_admin_token']
    };
    function createSessionService({localStorage: local, sessionStorage: storage, config = {}, now = Date.now, decode = atob} = {}) {
        const mode = config.mode === 'DEMO' && config.allowDemo === true
            && ['development','test','demo'].includes(config.environment) ? 'DEMO' : 'INTEGRATED';
        const idleMs = 5 * 60 * 1000;
        const verified = new Map(), listeners = new Set();
        const key = context => { if (!KEYS[context]) throw new Error('INVALID_CONTEXT'); return KEYS[context]; };
        const revKey = context => key(context) + '_revision';
        const revision = context => local.getItem(revKey(context)) || '';
        const emit = context => listeners.forEach(fn => fn(context));
        function cleanLegacy(context) {
            for (const store of [local, storage]) for (const old of LEGACY[context]) store.removeItem(old);
        }
        function clearSession(context) {
            storage.removeItem(key(context)); cleanLegacy(context); verified.delete(context);
            local.setItem(revKey(context), now() + ':' + Math.random().toString(36).slice(2));
            emit(context);
        }
        function tokenExpired(token) {
            try {
                const parts = token.split('.');
                if (parts.length !== 3) return false; // Opaque tokens are verified only by the server.
                const payload = JSON.parse(decode(parts[1].replace(/-/g,'+').replace(/_/g,'/')));
                return Number.isFinite(payload.exp) && now() >= payload.exp * 1000;
            } catch (_) { return false; }
        }
        function read(context) {
            key(context);
            try {
                const raw = storage.getItem(KEYS[context]);
                // Legacy values are deliberately not promoted, even when they appear consistent.
                if (!raw) return null;
                const s = JSON.parse(raw);
                if (s.mode !== mode || s.revision !== revision(context) || !s.identityId
                    || !Number.isFinite(s.lastActivity) || now() - s.lastActivity >= idleMs
                    || (mode === 'INTEGRATED' && (!s.token || /^(mock|demo)[-:]/i.test(s.token) || tokenExpired(s.token)))) {
                    clearSession(context); return null;
                }
                return s;
            } catch (_) { return null; }
        }
        function capture(context) { const s = read(context); return {revision:revision(context), token:s?.token || ''}; }
        function isCurrent(context, stamp) { const s = read(context); return stamp.revision === revision(context) && stamp.token === (s?.token || ''); }
        function setSession(context, data, stamp) {
            key(context);
            if (stamp && !isCurrent(context,stamp)) throw new Error('STALE_AUTH_REQUEST');
            const token = mode === 'INTEGRATED' ? data.token : '';
            const identityId = context === 'CUSTOMER' ? data.customerId || data.id : data.id;
            if (!identityId || (mode === 'INTEGRATED' && (typeof token !== 'string' || !token.trim()
                || /\s/.test(token) || /^(mock|demo)[-:]/i.test(token) || tokenExpired(token)))) throw new Error('INVALID_AUTH_RESPONSE');
            cleanLegacy(context);
            const s = {mode, revision:revision(context), identityId:String(identityId), token,
                lastActivity:now(), authenticated:mode === 'INTEGRATED',
                id:context === 'CUSTOMER' ? 'CUST-' + identityId : identityId,
                customerId:context === 'CUSTOMER' ? identityId : undefined,
                username:typeof data.username === 'string' ? data.username : '',
                name:typeof data.fullName === 'string' ? data.fullName : data.name || '',
                fullName:typeof data.fullName === 'string' ? data.fullName : data.name || '',
                email:typeof data.email === 'string' ? data.email : '', phone:typeof data.phone === 'string' ? data.phone : ''};
            if (mode === 'DEMO' && context === 'ADMIN') {
                s.demoClaims = Object.fromEntries(['role','roleName','scopeType','scopeMarket','scopeBranch','status','permissions']
                    .filter(k=>data[k]!==undefined).map(k=>[k,data[k]]));
            }
            storage.setItem(KEYS[context],JSON.stringify(s)); verified.delete(context);
            return {...s};
        }
        function acceptAdmin(profile, stamp) {
            const s = read('ADMIN');
            if (!s || !isCurrent('ADMIN',stamp) || String(profile.id) !== s.identityId || profile.username !== s.username) throw new Error('INVALID_AUTH_RESPONSE');
            const safe=Object.fromEntries(['id','username','fullName','email','status','roleScopeId','role','roleName','scopeType',
                'marketId','marketCode','branchId','branchCode','scopeMarket','scopeBranch','permissions','roleScopes']
                .filter(k=>profile[k]!==undefined).map(k=>[k,profile[k]]));
            verified.set('ADMIN',{...safe,token:s.token,revision:s.revision,serverVerified:mode === 'INTEGRATED'});
            return getSession('ADMIN');
        }
        function getSession(context) {
            const s = read(context);
            if (!s) return null;
            if (context === 'ADMIN') {
                if (mode === 'DEMO') return {...s,...s.demoClaims};
                const account = verified.get(context);
                if (!account || account.revision !== s.revision) return null;
                return JSON.parse(JSON.stringify(account));
            }
            return {...s};
        }
        function touch(context) {
            const s = read(context); if (!s) return;
            s.lastActivity=now();storage.setItem(KEYS[context],JSON.stringify(s));
        }
        return Object.freeze({mode, KEYS, getSession, setSession, clearSession, capture, isCurrent, acceptAdmin, touch,
            getToken: context => mode === 'INTEGRATED' ? read(context)?.token || '' : '',
            isSessionValid: context => !!getSession(context),
            subscribe: fn => {listeners.add(fn);return ()=>listeners.delete(fn);},
            handleStorageEvent: event => {
                for (const context of Object.keys(KEYS)) if (event.key === revKey(context)) {
                    const s=read(context);if (!s) {verified.delete(context);emit(context);}
                }
            }});
    }
    function browser(root) {
        let service;
        const get = () => service || (service = createSessionService({localStorage:root.localStorage,
            sessionStorage:root.sessionStorage,config:root.REVE_AUTH_CONFIG || {}}));
        const api={};
        for (const name of ['getSession','getToken','setSession','clearSession','isSessionValid','capture','isCurrent','acceptAdmin','touch','subscribe']) api[name]=(...args)=>get()[name](...args);
        Object.defineProperty(api,'mode',{get:()=>get().mode});
        root.addEventListener('storage',event=>get().handleStorageEvent(event));
        return Object.freeze(api);
    }
    return {createSessionService,browser};
});
