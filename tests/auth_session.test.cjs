'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {createClient}=require('../frontend/js/services/api-client.js');
const {createSessionService}=require('../frontend/js/services/session.js');
const {createAuthService,safeRedirect}=require('../frontend/js/services/auth-service.js');
const access=require('../frontend/admin/admin-access.js');
const root=path.join(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
function storage(){const map=new Map();return {map,getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,String(v)),removeItem:k=>map.delete(k),clear:()=>{throw Error('forbidden');}};}
const customer={customerId:7,fullName:'Demo Fixture',email:'fixture@example.com',phone:'0900000000',currentPoints:0,token:'customer-synthetic'};
const admin={id:2,username:'fixture-admin',fullName:'Admin fixture',status:'ACTIVE',role:'OPS_MANAGER',scopeType:'MARKET',marketCode:'HCM',permissions:['ORDERS.VIEW'],token:'admin-synthetic'};
const response=(data,status=200)=>new Response(JSON.stringify({code:status,data}),{status,headers:{'content-type':'application/json'}});
function fixture(responder,config={}){
    const local=storage(),tab=storage();let clock=1000000;const calls=[];
    const session=createSessionService({localStorage:local,sessionStorage:tab,config,now:()=>clock});
    const client=context=>createClient({baseUrl:'https://api.example.com',retries:0,timeoutMs:30,tokenProvider:()=>session.getToken(context),
        fetch:async(url,options)=>{calls.push({url,options,context});return responder?responder(url,options,context):response(context==='ADMIN'?admin:customer);}});
    const auth=createAuthService({session,customerClient:client('CUSTOMER'),adminClient:client('ADMIN')});
    return {local,tab,session,auth,calls,tick:ms=>{clock+=ms;}};
}
test('default integrated mode cannot be enabled by local data; explicit non-production demo config required',()=>{
    for(const config of [{},{mode:'DEMO'},{mode:'DEMO',allowDemo:true,environment:'production'}])assert.equal(fixture(null,config).session.mode,'INTEGRATED');
    assert.equal(fixture(null,{mode:'DEMO',allowDemo:true,environment:'development'}).session.mode,'DEMO');
});
test('customer login uses exact contract and canonical token accessor; never stores password or old aliases',async()=>{
    const f=fixture();const result=await f.auth.loginCustomer('fixture@example.com','synthetic-password');
    assert.equal(result.customerId,7);assert.equal(f.session.getToken('CUSTOMER'),customer.token);
    assert.equal(f.session.getToken('ADMIN'),'');assert.equal(f.calls[0].options.method,'POST');
    assert.deepEqual(JSON.parse(f.calls[0].options.body),{identifier:'fixture@example.com',password:'synthetic-password'});
    assert.equal(f.local.getItem('reve_customer_jwt'),null);assert.equal(f.tab.getItem('reve_user'),null);
    assert.doesNotMatch(JSON.stringify([...f.local.map,...f.tab.map]),/synthetic-password|password/);
});
for(const status of [400,401,403,500])test(`integrated login HTTP${status} creates no session and no demo fallback`,async()=>{
    const f=fixture(()=>response(null,status));await assert.rejects(f.auth.loginCustomer('x','test'));
    assert.equal(f.session.getSession('CUSTOMER'),null);assert.equal(f.calls.length,1);
});
test('network and timeout login failures never create a session',async()=>{
    for(const fetch of [()=>{throw Error('offline');},()=>new Promise(()=>{})]){
        const f=fixture(fetch);await assert.rejects(f.auth.loginCustomer('x','test'));assert.equal(f.session.getSession('CUSTOMER'),null);assert.equal(f.calls.length,1);
    }
});
test('malformed, missing token, missing customer identity or demo token fail closed',async()=>{
    for(const data of [{...customer,token:undefined},{...customer,customerId:undefined},{...customer,fullName:''},{...customer,token:'mock-jwt-token-forged'},null]){
        const f=fixture(()=>response(data));await assert.rejects(f.auth.loginCustomer('x','test'));assert.equal(f.session.getSession('CUSTOMER'),null);
    }
    const f=fixture(()=>new Response('{bad',{headers:{'content-type':'application/json'}}));
    await assert.rejects(f.auth.loginCustomer('x','test'));assert.equal(f.session.getToken('CUSTOMER'),'');
});
test('register exact DTO, server response before success, no local account/password persistence',async()=>{
    let finish;const f=fixture(()=>new Promise(resolve=>{finish=resolve;}));
    const payload={fullName:'Fixture',phone:'0900000000',email:'fixture@example.com',password:'synthetic-password'};
    const pending=f.auth.registerCustomer(payload);await new Promise(r=>setImmediate(r));
    assert.equal(f.session.getSession('CUSTOMER'),null);assert.deepEqual(JSON.parse(f.calls[0].options.body),payload);
    finish(response(customer));await pending;assert.ok(f.session.getSession('CUSTOMER'));
    assert.equal(f.local.getItem('reve_registered_customers'),null);assert.doesNotMatch(JSON.stringify([...f.tab.map]),/synthetic-password/);
});
for(const status of [400,409,500])test(`register HTTP${status} has no false success, local account or POST retry`,async()=>{
    const f=fixture(()=>response(null,status));await assert.rejects(f.auth.registerCustomer({}));
    assert.equal(f.session.getSession('CUSTOMER'),null);assert.equal(f.local.getItem('reve_registered_customers'),null);assert.equal(f.calls.length,1);
});
test('login/register double submit is rejected without an extra request',async()=>{
    let finish;const f=fixture(()=>new Promise(r=>{finish=r;}));const first=f.auth.registerCustomer({});
    await assert.rejects(f.auth.registerCustomer({}),/AUTH_BUSY/);await new Promise(r=>setImmediate(r));
    finish(response(customer));await first;assert.equal(f.calls.length,1);
});
test('register response without contract token does not invent activation or login',async()=>{
    const f=fixture(()=>response({...customer,token:null}));await assert.rejects(f.auth.registerCustomer({}),/INVALID_AUTH_RESPONSE/);assert.equal(f.session.getSession('CUSTOMER'),null);
});
test('legacy session conflict cannot elevate demo/local accounts into integrated identity',()=>{
    const f=fixture();f.local.setItem('reve_customer_jwt','legacy-token');f.local.setItem('reve_user',JSON.stringify({id:1,token:'other'}));
    f.tab.setItem('reve_user',JSON.stringify({id:2,token:'mock-jwt-token-demo'}));
    f.local.setItem('reve_admin_current_user',JSON.stringify({role:'SUPER_ADMIN',token:'legacy-admin'}));
    assert.equal(f.session.getSession('CUSTOMER'),null);assert.equal(f.session.getToken('CUSTOMER'),'');assert.equal(f.session.getSession('ADMIN'),null);
});
test('customer/admin isolation and logout preserve guest cart, voucher and other identity',async()=>{
    const f=fixture();await f.auth.loginCustomer('x','test');await f.auth.loginAdmin('x','test');
    f.local.setItem('reve_cart_items','cart-bytes');f.local.setItem('reve_applied_voucher','voucher-bytes');
    await f.auth.logout('CUSTOMER');assert.ok(f.session.getSession('ADMIN'));assert.equal(f.session.getToken('CUSTOMER'),'');
    assert.equal(f.local.getItem('reve_cart_items'),'cart-bytes');assert.equal(f.local.getItem('reve_applied_voucher'),'voucher-bytes');
    await f.auth.loginCustomer('x','test');await f.auth.logout('ADMIN');assert.ok(f.session.getSession('CUSTOMER'));
    assert.ok(f.calls.some(c=>c.url.endsWith('/api/admin/auth/logout')));
});
test('demo sessions are tagged, cannot call Backend, and do not expose fixture passwords',async()=>{
    const f=fixture(null,{mode:'DEMO',allowDemo:true,environment:'test'});
    const demo=f.auth.demoSession('CUSTOMER',{id:'demo-id',name:'Demo',password:'never-store'});
    assert.equal(demo.authenticated,false);assert.equal(f.session.getToken('CUSTOMER'),'');
    await assert.rejects(f.auth.request('CUSTOMER','/api/v1/account/profile'),/DEMO_API_DISABLED/);
    await assert.rejects(f.auth.loginCustomer('x','test'),/DEMO_API_DISABLED/);assert.equal(f.calls.length,0);
    assert.doesNotMatch(JSON.stringify([...f.tab.map]),/never-store|password/);
});
test('idle deadline invalidates only affected identity; activity refreshes canonical timestamp',async()=>{
    const f=fixture();await f.auth.loginCustomer('x','test');await f.auth.loginAdmin('x','test');
    f.tick(240000);f.session.touch('ADMIN');f.tick(60000);
    assert.equal(f.session.isSessionValid('CUSTOMER'),false);assert.equal(f.session.isSessionValid('ADMIN'),true);
});
test('expired JWT is rejected client-side without claiming cryptographic verification',()=>{
    const f=fixture();const token='header.'+Buffer.from(JSON.stringify({exp:1})).toString('base64url')+'.signature';
    assert.throws(()=>f.session.setSession('CUSTOMER',{...customer,token}),/INVALID_AUTH_RESPONSE/);
});
test('cross-tab logout revision invalidates copied session without sharing login/token',async()=>{
    const f=fixture();await f.auth.loginCustomer('x','test');const otherTab=storage();
    for(const [k,v]of f.tab.map)otherTab.setItem(k,v);
    const other=createSessionService({localStorage:f.local,sessionStorage:otherTab,now:()=>1000000});
    assert.ok(other.getSession('CUSTOMER'));let events=0;other.subscribe(()=>events++);
    f.session.clearSession('CUSTOMER');other.handleStorageEvent({key:'reve_auth_customer_v1_revision'});
    assert.equal(other.getToken('CUSTOMER'),'');assert.ok(events>0);
});
test('pending login after logout cannot recreate session or overwrite a newer identity',async()=>{
    let finish;let n=0;const f=fixture(()=>++n===1?new Promise(r=>{finish=r;}):response({...customer,customerId:8}));
    const old=f.auth.loginCustomer('old','test');const rejected=assert.rejects(old,/STALE_AUTH_REQUEST/);await new Promise(r=>setImmediate(r));
    await f.auth.logout('CUSTOMER');await f.auth.loginCustomer('new','test');
    finish(response(customer));await rejected;assert.equal(f.session.getSession('CUSTOMER').customerId,8);
});
test('authenticated401 clears only matching context;403 preserves sessions and never falls back',async()=>{
    let status=200;const f=fixture((url,opts,context)=>status===200?response(context==='ADMIN'?admin:customer):response(null,status));
    await f.auth.loginCustomer('x','test');await f.auth.loginAdmin('x','test');
    status=403;await assert.rejects(f.auth.request('CUSTOMER','/api/private'));assert.ok(f.session.getSession('CUSTOMER'));assert.ok(f.session.getSession('ADMIN'));
    status=401;await assert.rejects(f.auth.request('CUSTOMER','/api/private'));assert.equal(f.session.getSession('CUSTOMER'),null);assert.ok(f.session.getSession('ADMIN'));
});
test('wrong login401 never logs out the other identity',async()=>{
    const f=fixture((url,opts,ctx)=>ctx==='ADMIN'?response(url.endsWith('/me')?admin:admin):response(null,401));
    await f.auth.loginAdmin('x','test');await assert.rejects(f.auth.loginCustomer('x','bad'));assert.ok(f.session.getSession('ADMIN'));
});
test('stale401 from an old request cannot clear a newer login',async()=>{
    let finish;const f=fixture((url)=>url.endsWith('/private')?new Promise(r=>{finish=r;}):response(customer));
    await f.auth.loginCustomer('x','test');const old=f.auth.request('CUSTOMER','/private');const rejected=assert.rejects(old);
    await new Promise(r=>setImmediate(r));await f.auth.logout('CUSTOMER');await f.auth.loginCustomer('x','test');finish(response(null,401));await rejected;
    assert.ok(f.session.getSession('CUSTOMER'));
});
test('Admin requires auth/me identity match and exact role/scope/permission fields',async()=>{
    for(const me of [{...admin,id:99},{...admin,username:'other'},{...admin,permissions:undefined},{...admin,scopeType:undefined},{...admin,role:'UNKNOWN'},null]){
        const f=fixture(url=>response(url.endsWith('/me')?me:admin));await assert.rejects(f.auth.loginAdmin('x','test'));assert.equal(f.session.getSession('ADMIN'),null);
    }
    const denied=fixture(url=>url.endsWith('/me')?response(null,403):response(admin));await assert.rejects(denied.auth.loginAdmin('x','test'));assert.equal(denied.session.getSession('ADMIN'),null);
});
test('cached Admin session cannot supply permissions before server /me verification on reload',async()=>{
    const f=fixture(url=>response(url.endsWith('/me')?admin:admin));await f.auth.loginAdmin('x','test');
    assert.equal(f.session.getSession('ADMIN').serverVerified,true);
    const reload=createSessionService({localStorage:f.local,sessionStorage:f.tab,now:()=>1000000});
    assert.equal(reload.getSession('ADMIN'),null);assert.equal(reload.getToken('ADMIN'),admin.token);
    assert.doesNotMatch(f.tab.getItem('reve_auth_admin_v1'),/permissions|SUPER_ADMIN|role/);
});
test('integrated Admin guards ignore local matrices and prohibit fake active-grant switch',()=>{
    const ctx=access.contextFor(admin,{OPS_MANAGER:{SYSTEM:{view:true},ORDERS:{view:true,edit:true}}});ctx.serverVerified=true;
    assert.equal(access.can(ctx,'ORDERS','view'),true);assert.equal(access.can(ctx,'ORDERS','edit'),false);assert.equal(access.canRoute(ctx,'accounts'),false);
    assert.throws(()=>access.selectGrant(ctx,ctx.active.id,storage(),storage()),/ACTIVE_GRANT_API_UNAVAILABLE/);
});
test('safe redirect allows only current internal routes and rejects external/encoded/path traversal destinations',()=>{
    for(const value of ['https://evil.example','//evil.example','/\\evil','/%2f%2fevil','/admin/orders','/tai-khoan/../admin/','/tai-khoan/#x'])assert.equal(safeRedirect(value),'/');
    assert.equal(safeRedirect('/tai-khoan/?tab=profile'),'/tai-khoan/?tab=profile');
    assert.equal(safeRedirect('/gio-hang/'),'/gio-hang/');
});
test('actual browser scripts load with real session/auth services without live requests',()=>{
    const local=storage(),tab=storage();let calls=0;
    const ctx=vm.createContext({URL,URLSearchParams,Headers,Response,AbortController,setTimeout,clearTimeout,setInterval:()=>{},atob,
        localStorage:local,sessionStorage:tab,location:{origin:'https://shop.example.com',pathname:'/dang-nhap/',search:''},
        addEventListener:()=>{},document:{readyState:'loading',addEventListener:()=>{},querySelectorAll:()=>[]},fetch:()=>{calls++;throw Error('unexpected');}});
    ctx.window=ctx;
    for(const f of ['api-client','session','auth-service','storage'])vm.runInContext(read('frontend/js/services/'+f+'.js'),ctx);
    vm.runInContext(read('frontend/js/pages/auth.js'),ctx);assert.equal(calls,0);assert.equal(ctx.getLoggedInUser(),null);
    vm.runInContext(read('frontend/admin/admin-api.js'),ctx);assert.equal(ctx.ReveAdminAPI.getCurrentAdmin(),null);assert.equal(calls,0);
});
test('account integrated entry bypasses demo seeding and all unsupported writers have explicit guards',()=>{
    const html=read('frontend/pages/account.html');
    assert.match(html,/if \(window.ReveSession.mode === 'INTEGRATED'\) return initIntegratedAccount\(\)/);
    for(const name of ['ensureInitialMockData','handleSaveAddress','renderAccountOrders','renderAccountLoyalty'])
        assert.match(html,new RegExp("function "+name+"\\([^\\n]*\\)\\s*\\{\\s*if \\(window.ReveSession.mode === 'INTEGRATED'\\) return;"));
    assert.ok(html.includes('window.ReveAuth.customerProfile()'));
});
function formBrowser(f) {
    const values={loginEmail:'fixture@example.com',loginPassword:'synthetic-password',regName:'Fixture User',regPhone:'0900000000',
        regEmail:'fixture@example.com',regPassword:'synthetic-password',regConfirmPassword:'synthetic-password'};
    const nodes=new Map(Object.entries(values).map(([k,value])=>[k,{value}]));
    for(const id of ['btnLoginSubmit','btnRegisterSubmit'])nodes.set(id,{innerHTML:'Submit',disabled:false});
    const notices=[];
    const ctx=vm.createContext({URL,URLSearchParams,setTimeout,clearTimeout,setInterval:()=>{},location:{origin:'https://shop.example.com',pathname:'/dang-nhap/',search:'?redirect=https://evil.example'},
        addEventListener:()=>{},localStorage:f.local,sessionStorage:f.tab,ReveSession:f.session,ReveAuth:f.auth,
        document:{addEventListener:()=>{},querySelectorAll:()=>[],getElementById:id=>nodes.get(id)||null}});
    ctx.window=ctx;vm.runInContext(read('frontend/js/services/storage.js'),ctx);vm.runInContext(read('frontend/js/pages/auth.js'),ctx);
    ctx.notice=(...args)=>notices.push(args);
    vm.runInContext('clearAlertMessage=()=>{};setFieldError=()=>{};clearFieldError=()=>{};showAlertMessage=(...args)=>notice(...args);',ctx);
    return {ctx,nodes,notices};
}
test('real customer login caller keeps inputs and never creates session/fake success after API errors',async()=>{
    for(const status of [400,401,403,500]) {
        const f=fixture(()=>response(null,status));const ui=formBrowser(f);
        await ui.ctx.handleLoginSubmit({preventDefault(){}});
        assert.equal(f.session.getSession('CUSTOMER'),null);assert.equal(ui.notices.some(x=>x[2]==='success'),false);
        assert.equal(ui.nodes.get('loginEmail').value,'fixture@example.com');assert.equal(ui.nodes.get('btnLoginSubmit').disabled,false);
    }
});
test('real customer login caller accepts only validated session and uses safe redirect',async()=>{
    const f=fixture();const ui=formBrowser(f);await ui.ctx.handleLoginSubmit({preventDefault(){}});
    assert.ok(f.session.getSession('CUSTOMER'));assert.equal(ui.ctx.location.href,'/');assert.ok(ui.notices.some(x=>x[2]==='success'));
});
test('real register caller prevents duplicate submission, waits for response and clears password inputs on success',async()=>{
    let finish;const f=fixture(()=>new Promise(r=>{finish=r;}));const ui=formBrowser(f);
    const first=ui.ctx.handleRegisterSubmit({preventDefault(){}});await new Promise(r=>setImmediate(r));
    assert.equal(ui.nodes.get('btnRegisterSubmit').disabled,true);assert.equal(ui.notices.length,0);
    await ui.ctx.handleRegisterSubmit({preventDefault(){}});assert.equal(f.calls.length,1);
    finish(response(customer));await first;
    assert.equal(ui.nodes.get('regPassword').value,'');assert.ok(ui.notices.some(x=>x[2]==='success'));
    assert.doesNotMatch(JSON.stringify([...f.local.map,...f.tab.map]),/synthetic-password/);
});
test('account integrated runtime uses verified profile, never seeds local history/address/loyalty',async()=>{
    const f=fixture(url=>response(url.endsWith('/account/profile')?{id:7,full_name:'Server Name',email:'server@example.com',phone:'',status:'ACTIVE'}:customer));
    await f.auth.loginCustomer('x','test');for(const key of ['reve_orders','reve_addresses','reve_loyalty'])f.local.setItem(key,'legacy-domain-bytes');
    const node=()=>({hidden:false,classList:{toggle(){}},textContent:'',addEventListener(){},append(){},replaceChildren(){}});
    const ids=new Map(['panelProfile','panelOrders','panelAddresses','panelPassword','panelLoyalty','sidebarUserName','headerUserNameText','sidebarUserContact','sidebarOrderCount','sidebarPointsBadge','accName','accEmail','accPhone'].map(id=>[id,{...node(),id}]));
    const panels=[...ids.values()].filter(x=>x.id.startsWith('panel'));
    const ctx=vm.createContext({URL,URLSearchParams,setTimeout,clearTimeout,
        localStorage:f.local,sessionStorage:f.tab,ReveSession:f.session,ReveAuth:f.auth,getLoggedInUser:()=>f.session.getSession('CUSTOMER'),
        location:{pathname:'/tai-khoan/',search:'',replace(){}},document:{addEventListener(){},getElementById:id=>ids.get(id)||null,
            querySelectorAll:selector=>selector==='.account-panel-card'?panels:[],createElement:()=>node()}});
    ctx.window=ctx;const script=read('frontend/pages/account.html').match(/<script>\s*([\s\S]*?)<\/script>/)[1];vm.runInContext(script,ctx);
    await ctx.initAccountPage();assert.equal(ids.get('sidebarUserName').textContent,'Server Name');
    for(const key of ['reve_orders','reve_addresses','reve_loyalty'])assert.equal(f.local.getItem(key),'legacy-domain-bytes');
    assert.equal(ids.get('sidebarOrderCount').textContent,'—');assert.ok(panels.every(x=>x.hidden===false));
});
test('all8 existing roles and3 scopes accept only explicit server context; missing branch/market fails',async()=>{
    for(const role of access.ROLES.map(x=>x.code))for(const scopeType of ['GLOBAL','MARKET','BRANCH']){
        const p={...admin,role,scopeType,branchCode:scopeType==='BRANCH'?'HCM-01':null};
        const f=fixture(()=>response(p));await f.auth.loginAdmin('x','test');assert.equal(f.session.getSession('ADMIN').role,role);
    }
    const f=fixture(()=>response({...admin,scopeType:'BRANCH',branchCode:null}));
    await assert.rejects(f.auth.loginAdmin('x','test'));assert.equal(f.session.getSession('ADMIN'),null);
});
test('real Admin API permission/scope helpers ignore forged local matrix and saved active grant',async()=>{
    const f=fixture();await f.auth.loginAdmin('x','test');
    f.local.setItem('reve_admin_current_user',JSON.stringify({...admin,role:'SUPER_ADMIN'}));
    f.tab.setItem('reve_admin_active_grant_v1',JSON.stringify({grantId:'SUPER_ADMIN:GLOBAL::'}));
    const ctx=vm.createContext({localStorage:f.local,sessionStorage:f.tab,ReveSession:f.session,ReveAuth:f.auth,ReveAdminAccess:access,
        location:{replace(){},href:''},setTimeout,clearTimeout});ctx.window=ctx;
    vm.runInContext(read('frontend/admin/admin-api.js'),ctx);
    assert.equal(ctx.ReveAdminAPI.hasPermission('accounts','view'),false);
    assert.equal(ctx.ReveAdminAPI.hasPermission('orders','view'),true);
    assert.equal(ctx.ReveAdminAPI.hasPermission('orders','edit'),false);
    assert.equal(ctx.ReveAdminAPI.getUserScopeConstraint().scopeType,'MARKET');
    assert.equal(ctx.ReveAdminAPI.getUserScopeConstraint().marketCode,'HCM');
});
