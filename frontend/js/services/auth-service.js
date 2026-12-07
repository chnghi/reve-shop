(function (root, factory) {
    const api=factory();
    if (typeof module === 'object' && module.exports) module.exports=api;
    else root.ReveAuth=api.browser(root);
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
    'use strict';
    const ROLES=['SUPER_ADMIN','OPS_MANAGER','STORE_MANAGER','SHIFT_LEADER','BARISTA','CASHIER','INVENTORY_STAFF','ACCOUNTANT'];
    const positiveId=id=>Number.isSafeInteger(id) && id>0;
    const text=s=>typeof s==='string' && s.trim().length>0;
    function safeRedirect(value) {
        try {
            if (typeof value!=='string' || !value.startsWith('/') || value.startsWith('//') || /[\\%\u0000-\u0020\u007f]/.test(value)) return '/';
            const url=new URL(value,'https://route.example');
            const allowed=['/','/tai-khoan/','/gio-hang/','/thanh-toan/','/thuc-don/','/lien-he/','/gioi-thieu/'];
            return url.origin==='https://route.example' && allowed.includes(url.pathname) && !url.hash ? url.pathname+url.search : '/';
        } catch (_) {return '/';}
    }
    function createAuthService({session,customerClient,adminClient}) {
        const clients={CUSTOMER:customerClient,ADMIN:adminClient};
        const busy=new Map();
        function invalid(){throw new Error('INVALID_AUTH_RESPONSE');}
        function validateCustomer(data) {
            if (!data || !positiveId(data.customerId) || !text(data.fullName) || !text(data.token)
                || /^(mock|demo)[-:]/i.test(data.token)) invalid();
            return data;
        }
        function validateAdmin(p) {
            if (!p || !positiveId(p.id) || !text(p.username) || p.status!=='ACTIVE' || !ROLES.includes(p.role)
                || !['GLOBAL','MARKET','BRANCH'].includes(p.scopeType) || !Array.isArray(p.permissions)
                || !p.permissions.every(x=>typeof x==='string')
                || (p.scopeType!=='GLOBAL' && !text(p.marketCode)) || (p.scopeType==='BRANCH' && !text(p.branchCode))) invalid();
            return p;
        }
        async function request(context,path,options={}) {
            if (session.mode!=='INTEGRATED') throw new Error('DEMO_API_DISABLED');
            const stamp=session.capture(context);
            try {
                const result=await clients[context].request(path,options);
                if (!session.isCurrent(context,stamp)) throw new Error('STALE_AUTH_REQUEST');
                return result;
            } catch (error) {
                if (stamp.token && error.status===401 && session.isCurrent(context,stamp)) session.clearSession(context);
                throw error;
            }
        }
        async function authenticate(context,path,payload) {
            if (busy.get(context) === session.capture(context).revision) throw new Error('AUTH_BUSY');
            if (session.mode!=='INTEGRATED') throw new Error('DEMO_API_DISABLED');
            session.clearSession(context);
            const stamp=session.capture(context);
            busy.set(context,stamp.revision);
            try {
                const data=await clients[context].request(path,{method:'POST',json:payload});
                if (!session.isCurrent(context,stamp)) throw new Error('STALE_AUTH_REQUEST');
                if (context==='CUSTOMER') {
                    validateCustomer(data);session.setSession(context,data,stamp);
                    return session.getSession(context);
                }
                validateAdmin(data);
                session.setSession(context,data,stamp);
                return await adminProfile();
            } catch (error) {
                // Do not erase a newer identity while handling an older pending request.
                const current=session.capture(context);
                if (current.revision===stamp.revision) session.clearSession(context);
                throw error;
            } finally {if(busy.get(context)===stamp.revision) busy.delete(context);}
        }
        async function adminProfile() {
            const stamp=session.capture('ADMIN');
            if (!stamp.token) throw new Error('AUTH_REQUIRED');
            const p=validateAdmin(await request('ADMIN','/api/admin/auth/me'));
            return session.acceptAdmin(p,stamp);
        }
        async function customerProfile() {
            const stamp=session.capture('CUSTOMER');
            const p=await request('CUSTOMER','/api/v1/account/profile');
            const s=session.getSession('CUSTOMER');
            if (!s || !session.isCurrent('CUSTOMER',stamp) || !positiveId(p?.id) || String(p.id)!==s.identityId || !text(p.full_name) || p.status!=='ACTIVE') invalid();
            return p;
        }
        async function switchAdminRole(roleScopeId) {
            if (session.mode!=='INTEGRATED') throw new Error('DEMO_API_DISABLED');
            const stamp=session.capture('ADMIN');
            if (!stamp.token) throw new Error('AUTH_REQUIRED');
            const data=await request('ADMIN','/api/admin/auth/switch-role',{method:'POST',json:{roleScopeId:Number(roleScopeId)}});
            if (!session.isCurrent('ADMIN',stamp)) throw new Error('STALE_AUTH_REQUEST');
            validateAdmin(data);
            session.setSession('ADMIN',data,stamp);
            return await adminProfile();
        }
        async function logout(context) {
            const token=session.getToken(context);session.clearSession(context);
            if (context==='ADMIN' && token && session.mode==='INTEGRATED') {
                try {await adminClient.request('/api/admin/auth/logout',{method:'POST',tokenProvider:()=>token});} catch (_) { /* Local logout remains final. */ }
            }
        }
        return {request,adminProfile,customerProfile,switchAdminRole,logout,safeRedirect,
            loginCustomer:(identifier,password)=>authenticate('CUSTOMER','/api/v1/auth/login',{identifier,password}),
            registerCustomer:payload=>authenticate('CUSTOMER','/api/v1/auth/register',payload),
            loginAdmin:(username,password)=>authenticate('ADMIN','/api/admin/auth/login',{username,password}),
            demoSession:(context,fixture)=>{
                if(session.mode!=='DEMO') throw new Error('DEMO_DISABLED');
                session.clearSession(context);session.setSession(context,fixture);
                if(context==='ADMIN') session.acceptAdmin(fixture,session.capture(context));
                return session.getSession(context);
            }};
    }
    function browser(root) {
        let auth;
        const clients={};
        const client=context=>({request:(...args)=>{
            if (!clients[context]) clients[context]=root.ReveApiClient.createBrowserClient({tokenProvider:()=>root.ReveSession.getToken(context)});
            return clients[context].request(...args);
        }});
        const get=()=>auth || (auth=createAuthService({session:root.ReveSession,
            customerClient:client('CUSTOMER'),adminClient:client('ADMIN')}));
        const api={safeRedirect};
        for(const name of ['request','adminProfile','customerProfile','switchAdminRole','logout','loginCustomer','registerCustomer','loginAdmin','demoSession']) api[name]=(...args)=>get()[name](...args);
        return Object.freeze(api);
    }
    return {createAuthService,safeRedirect,browser};
});
