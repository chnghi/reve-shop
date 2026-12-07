'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {createClient, ApiError} = require('../frontend/js/services/api-client.js');
const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), {
    status, headers: {'content-type': 'application/json', ...headers}
});
function fixture(responder = () => json({code: 200, data: {ok: true}}), settings = {}) {
    const calls = [];
    const client = createClient({baseUrl: 'https://api.example.com', retries: 0, retryDelayMs: 0,
        ...settings, fetch: async (url, options) => { calls.push({url, options}); return responder(url, options, calls.length); }});
    return {client, calls};
}
function error(category, status) {
    return e => e instanceof ApiError && e.category === category && (status === undefined || e.status === status);
}

test('query parameters, repeated values, null omission and existing query', async () => {
    const f = fixture();
    await f.client.get('/api/items?old=yes&page=9', {query: {page: 0, q: 'trà & cà phê', tag: ['a', 'b'], empty: '', no: null}});
    const u = new URL(f.calls[0].url);
    assert.equal(u.origin, 'https://api.example.com');
    assert.equal(u.searchParams.get('q'), 'trà & cà phê');
    assert.equal(u.searchParams.get('page'), '0');
    assert.deepEqual(u.searchParams.getAll('tag'), ['a', 'b']);
    assert.equal(u.searchParams.get('old'), 'yes'); assert.equal(u.searchParams.has('no'), false);
});
test('all methods, JSON body, custom headers and token provider', async () => {
    let token = 'synthetic-token';
    const f = fixture(undefined, {tokenProvider: () => token});
    for (const method of ['post', 'put', 'patch']) {
        await f.client[method]('/api/items', {quantity: 2}, {headers: {'x-demo': 'yes'}});
        const opts = f.calls.at(-1).options;
        assert.equal(opts.method, method.toUpperCase()); assert.equal(opts.body, '{"quantity":2}');
        assert.equal(opts.headers.get('content-type'), 'application/json');
        assert.equal(opts.headers.get('authorization'), 'Bearer synthetic-token');
    }
    token = '';
    await f.client.delete('/api/items'); assert.equal(f.calls.at(-1).options.method, 'DELETE');
    assert.equal(f.calls.at(-1).options.headers.has('authorization'), false);
});
test('request accepts legacy JSON strings and Headers objects', async () => {
    const f = fixture();
    await f.client.request('/api/items', {method: 'POST', body: '{"x":1}', headers: new Headers({'x-demo': 'ok'})});
    assert.equal(f.calls[0].options.headers.get('x-demo'), 'ok');
    assert.equal(f.calls[0].options.headers.get('content-type'), 'application/json');
    await f.client.get('/api/items?q=coffee%2Ftea');
    assert.equal(new URL(f.calls[1].url).searchParams.get('q'), 'coffee/tea');
});
test('envelope unwrap preserves all pagination metadata; raw JSON remains raw', async () => {
    const page = {items: [{id: 7}], page: 2, size: 20, totalItems: 51, totalPages: 3};
    const f = fixture(() => json({code: 200, message: 'OK', data: page}));
    assert.deepEqual(await f.client.get('/api/items'), page);
    assert.deepEqual(await fixture(() => json(page)).client.get('/api/items'), page);
});
test('body code201 is success even if actual HTTP status is200; no-data envelope is valid', async () => {
    assert.deepEqual(await fixture(() => json({code: 201, data: {id: 1}})).client.post('/api/items', {}), {id: 1});
    assert.equal(await fixture(() => json({code: 200, message: 'OK'})).client.get('/api/items'), undefined);
});
test('204/205 are valid empty responses; empty200 JSON is invalid', async () => {
    for (const status of [204, 205]) assert.equal(await fixture(() => new Response(null, {status})).client.delete('/api/items'), null);
    await assert.rejects(fixture(() => new Response('', {headers: {'content-type': 'application/json'}})).client.get('/api/items'), error('INVALID_RESPONSE'));
});
test('binary Blob and ArrayBuffer downloads', async () => {
    const f = fixture(() => new Response('binary-fixture', {headers: {'content-type': 'application/octet-stream'}}));
    assert.equal(await (await f.client.get('/api/export', {responseType: 'blob'})).text(), 'binary-fixture');
    assert.equal(new TextDecoder().decode(await f.client.get('/api/export', {responseType: 'arrayBuffer'})), 'binary-fixture');
});
test('binary mode does not turn JSON application errors or placeholder envelopes into downloads', async () => {
    await assert.rejects(fixture(()=>json({code:409,message:'internal'})).client.get('/api/export',{responseType:'blob'}),error('CONFLICT',200));
    await assert.rejects(fixture(()=>json({code:200,data:{exportReady:true}})).client.get('/api/export',{responseType:'blob'}),error('INVALID_RESPONSE'));
});
test('malformed JSON and unexpected content type do not become empty objects or mock data', async () => {
    for (const response of [new Response('{broken', {headers: {'content-type': 'application/json'}}), new Response('<html>internal</html>', {headers: {'content-type': 'text/html'}})]) {
        const f = fixture(() => response);
        await assert.rejects(f.client.get('/api/items'), error('INVALID_RESPONSE')); assert.equal(f.calls.length, 1);
    }
});
test('application errors retain code and HTTP status without raw server messages', async () => {
    const f = fixture(() => json({code: 409, message: 'private-details', requestId: 'req-42'}));
    await assert.rejects(f.client.post('/api/items', {}), e => error('CONFLICT', 200)(e)
        && e.applicationCode === 409 && e.requestId === 'req-42' && !e.message.includes('private-details'));
});
for (const [status, category] of [[400,'VALIDATION_ERROR'],[401,'AUTHENTICATION_ERROR'],[403,'PERMISSION_ERROR'],[404,'NOT_FOUND'],[409,'CONFLICT'],[429,'RATE_LIMIT'],[500,'SERVER_ERROR'],[503,'SERVER_ERROR']]) {
    test(`HTTP${status} is ${category} with safe structured errors`, async () => {
        const f = fixture(() => json({code: status, message: 'SELECT password_hash secret-demo',
            fieldErrors: [{field: 'email', message: 'credential-demo'}]}, status, {'x-request-id': 'req-123'}));
        await assert.rejects(f.client.get('/api/items'), e => {
            assert.ok(error(category, status)(e)); assert.equal(e.applicationCode, status);
            assert.equal(e.requestId, 'req-123'); assert.equal(e.fieldErrors[0].field, 'email');
            assert.doesNotMatch(JSON.stringify(e) + e.stack, /SELECT|password_hash|secret-demo|credential-demo/);
            assert.equal(e.retryable, [429,500,503].includes(status)); return true;
        });
    });
}
test('non-JSON or malformed error bodies retain HTTP error category', async () => {
    for (const type of ['text/html', 'application/json']) {
        await assert.rejects(fixture(() => new Response('bad-body', {status:503,headers:{'content-type':type}})).client.get('/api/items'), error('SERVER_ERROR',503));
    }
});
test('network error is safe, has no raw cause, and has no fallback', async () => {
    const f = fixture(() => { throw new Error('Authorization credential-demo https://internal.example'); });
    await assert.rejects(f.client.get('/api/items'), e => error('NETWORK_ERROR')(e) && !e.cause && !e.stack.includes('credential-demo'));
    assert.equal(f.calls.length,1);
});
test('GET retries network/transient failures up to configured limit', async () => {
    const f = fixture((url, opts, n) => n===1 ? Promise.reject(new Error('offline')) : n===2 ? json({code:503},503) : json({code:200,data:'done'}), {retries:2});
    assert.equal(await f.client.get('/api/items'),'done'); assert.equal(f.calls.length,3);
    const fail = fixture(() => json({code:429},429), {retries:2});
    await assert.rejects(fail.client.get('/api/items'),error('RATE_LIMIT')); assert.equal(fail.calls.length,3);
});
test('GET never retries 400/401/403/404/409', async () => {
    for (const status of [400,401,403,404,409]) {
        const f=fixture(()=>json({code:status},status),{retries:3});
        await assert.rejects(f.client.get('/api/items')); assert.equal(f.calls.length,1);
    }
});
test('POST/PUT/PATCH/DELETE never retry even when retries option is supplied', async () => {
    for (const method of ['POST','PUT','PATCH','DELETE']) {
        const f=fixture(()=>json({code:503},503),{retries:3});
        await assert.rejects(f.client.request('/api/items',{method,retries:3}),e=>!e.retryable);
        assert.equal(f.calls.length,1);
    }
});
test('timeout aborts ignored fetch signal and has a distinct category', async () => {
    const f=fixture(()=>new Promise(()=>{}),{timeoutMs:15,retries:2});
    await assert.rejects(f.client.get('/api/items'),error('TIMEOUT'));
    assert.equal(f.calls.length,1); assert.equal(f.calls[0].options.signal.aborted,true);
});
test('caller cancellation discards stale results and never retries', async () => {
    let finish; const abort=new AbortController();
    const f=fixture(()=>new Promise(resolve=>{finish=resolve;}),{retries:2});
    const old=f.client.get('/api/items',{signal:abort.signal});
    const rejected=assert.rejects(old,error('ABORTED'));
    await new Promise(resolve=>setImmediate(resolve)); abort.abort('private-reason'); await rejected;
    finish(json({code:200,data:'stale'}));
    assert.equal(await fixture(()=>json({code:200,data:'new'})).client.get('/api/items'),'new');
    assert.equal(f.calls.length,1);
});
test('pre-aborted signal sends no request; timeout also covers slow token provider', async () => {
    const abort=new AbortController();abort.abort();const f=fixture();
    await assert.rejects(f.client.get('/api/items',{signal:abort.signal}),error('ABORTED'));assert.equal(f.calls.length,0);
    const slow=fixture(undefined,{tokenProvider:()=>new Promise(()=>{}),timeoutMs:15});
    await assert.rejects(slow.client.get('/api/items'),error('TIMEOUT'));assert.equal(slow.calls.length,0);
});
test('cancellation during body parsing and retry delay prevents late success/new attempts', async () => {
    const abort=new AbortController();
    const f=fixture(()=>({ok:true,status:200,headers:new Headers({'content-type':'application/json'}),text:()=>{abort.abort();return Promise.resolve('{"data":"late"}');}}));
    await assert.rejects(f.client.get('/api/items',{signal:abort.signal}),error('ABORTED'));
    const a=new AbortController(); const retry=fixture(()=>{setTimeout(()=>a.abort(),5);return json({code:503},503);},{retries:2,retryDelayMs:100});
    await assert.rejects(retry.client.get('/api/items',{signal:a.signal}),error('ABORTED'));assert.equal(retry.calls.length,1);
});
test('untrusted, credentialed, protocol-relative and malformed URLs are rejected before token access', async () => {
    let tokens=0;const f=fixture(undefined,{tokenProvider:()=>{tokens++;return 'synthetic';}});
    for (const url of ['https://evil.example/api','//evil.example/api','https://u:p@api.example.com/api','/\\evil','/api#fragment','/api%2f%2fevil','/api\nsecret','api/items']) {
        await assert.rejects(f.client.get(url),error('CONFIGURATION_ERROR'));
    }
    assert.equal(f.calls.length,0);assert.equal(tokens,0);
});
test('trusted absolute URL allowed; fetch redirects blocked and cookies omitted', async () => {
    const f=fixture();await f.client.get('https://api.example.com/api/items');
    assert.equal(f.calls[0].options.redirect,'error');assert.equal(f.calls[0].options.credentials,'omit');
    assert.equal(f.calls[0].options.referrerPolicy,'no-referrer');
    await assert.rejects(fixture(()=>new Response(null,{status:302,headers:{location:'https://evil.example'}})).client.get('/api/items'),error('INVALID_RESPONSE'));
    await assert.rejects(fixture(()=>({ok:true,status:200,redirected:true,url:'https://evil.example'})).client.get('/api/items'),error('INVALID_RESPONSE'));
});
test('configuration is bounded, requires explicit Node fetch and no default backend', async () => {
    assert.throws(()=>createClient(),error('CONFIGURATION_ERROR'));
    assert.throws(()=>createClient({baseUrl:'https://api.example.com'}),error('CONFIGURATION_ERROR'));
    for(const config of [{baseUrl:'file:///demo'},{baseUrl:'https://u:p@example.com'},{baseUrl:'https://example.com/path'},{retries:99},{timeoutMs:0}])
        assert.throws(()=>fixture(undefined,config),error('CONFIGURATION_ERROR'));
});
function browser(settings={}) {
    const calls=[];const ctx=vm.createContext({URL,Headers,AbortController,setTimeout,clearTimeout,
        location:{origin:'https://shop.example.com'},REVE_API_CONFIG:settings,
        fetch:async(url,options)=>{calls.push({url,options});return json({code:200,data:{id:1}});}});
    ctx.window=ctx;vm.runInContext(read('frontend/js/services/api-client.js'),ctx);
    // Transport-only fixture: identity lifecycle is covered with the real services in auth_session.test.cjs.
    // Keep the original02A URL/header/error assertions while injecting the new session/auth dependency.
    ctx.ReveSession={mode:'INTEGRATED',getToken:context=>{
        const token=context==='CUSTOMER' ? ctx.localStorage?.getItem('reve_customer_jwt')
            : JSON.parse(ctx.localStorage?.getItem('reve_admin_current_user') || 'null')?.token;
        return token && !token.startsWith('mock-jwt-token-') ? token : '';
    },capture:context=>({token:ctx.ReveSession.getToken(context)}),isCurrent:()=>true};
    ctx.ReveAuth={request:(context,route,options)=>ctx.ReveApiClient.createBrowserClient({
        tokenProvider:()=>ctx.ReveSession.getToken(context)
    }).request(route,options)};
    return {ctx,calls};
}
test('browser same-origin and explicit configured origin share one mechanism, no eager requests', async () => {
    const f=browser();assert.equal(f.calls.length,0);
    await f.ctx.ReveApiClient.createBrowserClient().get('/api/items');assert.equal(new URL(f.calls[0].url).origin,'https://shop.example.com');
    const configured=browser({baseUrl:'https://api.example.com'});
    await configured.ctx.ReveApiClient.createBrowserClient().get('/api/items');assert.equal(new URL(configured.calls[0].url).origin,'https://api.example.com');
    const legacy=browser();legacy.ctx.REVE_API_BASE='https://legacy.example.com';
    await legacy.ctx.ReveApiClient.createBrowserClient().get('/api/items');assert.equal(new URL(legacy.calls[0].url).origin,'https://legacy.example.com');
});
test('storage and admin migrated wrappers retain signatures and token isolation', async () => {
    const f=browser({baseUrl:'https://api.example.com',retries:0});
    const data=new Map([['reve_customer_jwt','customer-synthetic'],['reve_admin_current_user',JSON.stringify({token:'admin-synthetic'})],['reve_cart_items','cart-unchanged']]);
    f.ctx.localStorage={getItem:k=>data.get(k)??null};
    const storage=read('frontend/js/services/storage.js');
    vm.runInContext(storage,f.ctx);
    assert.equal((await f.ctx.reveApiFetch('/api/v1/account/profile')).id,1);
    assert.equal(f.calls[0].options.headers.get('authorization'),'Bearer customer-synthetic');
    const source=read('frontend/admin/admin-api.js');
    const section=source.slice(source.indexOf('    function getAdminJwtToken()'),source.indexOf('    const _qs ='));
    const admin=browser({baseUrl:'https://api.example.com',retries:0});admin.ctx.localStorage=f.ctx.localStorage;
    admin.ctx.STORAGE_KEYS={CURRENT_ADMIN:'reve_admin_current_user'};
    let logouts=0;admin.ctx.ReveAdminAPI={handleApiAuthResponse:()=>{logouts++;}};
    vm.runInContext(section,admin.ctx);
    assert.equal((await admin.ctx.adminBackendFetch('/api/admin/users')).id,1);
    assert.equal(admin.calls[0].options.headers.get('authorization'),'Bearer admin-synthetic');
    data.set('reve_admin_current_user',JSON.stringify({token:'mock-jwt-token-demo'}));
    await admin.ctx.adminBackendFetch('/api/admin/users');assert.equal(admin.calls[1].options.headers.has('authorization'),false);
    assert.equal(logouts,0);assert.equal(data.get('reve_cart_items'),'cart-unchanged');
});
test('migrated wrappers propagate parsing errors and preserve only the admin-scoped401 handler', async () => {
    const store=browser({retries:0});store.ctx.localStorage={getItem:()=>''};
    store.ctx.fetch=async()=>new Response('broken',{headers:{'content-type':'application/json'}});
    const storage=read('frontend/js/services/storage.js');
    vm.runInContext(storage.slice(0,storage.indexOf('async function apiLoginCustomer')),store.ctx);
    await assert.rejects(store.ctx.reveApiFetch('/api/v1/account/profile'),e=>e.category==='INVALID_RESPONSE');
    const admin=browser({retries:0});let count=0;
    admin.ctx.STORAGE_KEYS={CURRENT_ADMIN:'reve_admin_current_user'};
    admin.ctx.localStorage={getItem:()=>JSON.stringify({token:'admin-synthetic'})};
    admin.ctx.ReveAdminAPI={handleApiAuthResponse:status=>{assert.equal(status,401);count++;}};
    admin.ctx.fetch=async()=>json({code:401,message:'internal'},401);
    const source=read('frontend/admin/admin-api.js');
    vm.runInContext(source.slice(source.indexOf('    function getAdminJwtToken()'),source.indexOf('    const _qs =')),admin.ctx);
    await assert.rejects(admin.ctx.adminBackendFetch('/api/admin/users'),e=>e.category==='AUTHENTICATION_ERROR');
    assert.equal(count,1);
});
test('every Storefront/Admin consumer loads client first; explicit demo fixture code remains available', () => {
    let count=0;
    function walk(dir){for(const ent of fs.readdirSync(dir,{withFileTypes:true})){const file=path.join(dir,ent.name);if(ent.isDirectory())walk(file);else if(file.endsWith('.html')){
        const html=fs.readFileSync(file,'utf8');for(const script of ['/js/services/storage.js','/admin/admin-api.js'])if(html.includes('src="'+script+'"')){
            assert.ok(html.indexOf('src="/js/services/api-client.js"')>=0 && html.indexOf('src="/js/services/api-client.js"')<html.indexOf('src="'+script+'"'));count++;
        }
    }}}
    walk(path.join(root,'frontend'));assert.equal(count,16);
    const auth=read('frontend/js/pages/auth.js');assert.ok(auth.includes("await reveApiFetch('/api/v1/auth/login'"));
    assert.equal(auth.includes("await fetch('/api/v1/auth/login'"),false);assert.ok(auth.includes('GIẢ LẬP ĐĂNG NHẬP'));
});
test('full classic scripts load together without eager API requests or browser reference errors', () => {
    const f=browser();
    f.ctx.document={readyState:'loading',addEventListener:()=>{},querySelectorAll:()=>[]};
    f.ctx.addEventListener=()=>{};
    f.ctx.sessionStorage={getItem:()=>null};
    f.ctx.localStorage={getItem:()=>null};
    vm.runInContext(read('frontend/js/services/storage.js'),f.ctx);
    vm.runInContext(read('frontend/js/pages/auth.js'),f.ctx);
    assert.equal(typeof f.ctx.reveApiFetch,'function');assert.equal(typeof f.ctx.handleLoginSubmit,'function');
    const admin=browser();const state=new Map();
    admin.ctx.localStorage={getItem:k=>state.get(k)??null,setItem:(k,v)=>state.set(k,String(v)),removeItem:k=>state.delete(k)};
    vm.runInContext(read('frontend/admin/admin-api.js'),admin.ctx);
    assert.equal(typeof admin.ctx.ReveAdminAPI.login,'function');
    assert.equal(f.calls.length,0);assert.equal(admin.calls.length,0);
});
