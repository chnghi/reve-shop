'use strict';
// Policy tests only: no browser storage, network, database or real credentials.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const access = require('../frontend/admin/admin-access.js');
const source = fs.readFileSync(path.join(__dirname,'../frontend/admin/admin-api.js'),'utf8');
const protectedNoDelete = vm.runInNewContext('(' + source.match(/const PROTECTED_NO_DELETE_MODULES = (\[[\s\S]*?\]);/)[1] + ')');
const modules = vm.runInNewContext('(' + source.match(/const RBAC_MODULES = (\[[\s\S]*?\n    \]);/)[1] + ')');
const matrix = vm.runInNewContext('(' + source.match(/const DEFAULT_ROLE_PERMISSIONS = (\{[\s\S]*?\n    \});/)[1] + ')',{RBAC_MODULES:modules,PROTECTED_NO_DELETE_MODULES:protectedNoDelete});
const account = (role,scopeBranch='ALL',extra={}) => ({id:1,username:'synthetic',status:'ACTIVE',role,scopeBranch,...extra});
const ctx = (role,branch='ALL',extra={}) => access.contextFor(account(role,branch,extra),matrix);
function store() {
    const map=new Map();
    return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
}
test('official catalog defines exactly 8 roles including ACCOUNTANT',()=>{
    assert.equal(access.ROLES.length,8);
    assert.equal(access.ROLES.some(r=>r.code==='ACCOUNTANT'),true);
    assert.equal(access.ROLES.some(r=>['ORDER_MANAGER','WAREHOUSE_MANAGER','MARKET_MANAGER','BRANCH_MANAGER'].includes(r.code)),false);
});
test('legacy ORDER_MANAGER and WAREHOUSE_MANAGER are removed and fail closed',()=>{
    assert.equal(ctx('WAREHOUSE_MANAGER').valid,false);
    assert.equal(ctx('ORDER_MANAGER').valid,false);
});
test('ACCOUNTANT has view/export on finance & operational reports, no access to customers/employees/system',()=>{
    const c=ctx('ACCOUNTANT','ALL');
    assert.equal(c.valid,true);
    assert.equal(access.defaultRoute(c),'costs');
    assert.equal(access.canRoute(c,'costs'),true);
    assert.equal(access.canRoute(c,'reports'),true);
    assert.equal(access.can(c,'FINANCE_BI','create'),true);
    assert.equal(access.can(c,'FINANCE_BI','edit'),true);
    assert.equal(access.can(c,'FINANCE_BI','delete'),false);
    assert.equal(access.can(c,'ORDERS','edit'),false);
    assert.equal(access.canRoute(c,'customers'),false);
    assert.equal(access.canRoute(c,'employees'),false);
    assert.equal(access.canRoute(c,'accounts'),false);
});
test('all 16 known routes require a module grant; unknown route denied even for super admin',()=>{
    const c=ctx('SUPER_ADMIN');
    assert.equal(Object.keys(access.ROUTES).length,16);
    assert.ok(Object.keys(access.ROUTES).every(r=>access.canRoute(c,r)));
    assert.equal(access.canRoute(c,'pos'),false);
});
test('protected historical modules cannot be deleted even by SUPER_ADMIN',()=>{
    const c=ctx('SUPER_ADMIN');
    for (const mod of ['ORDERS','FINANCE_BI','SYSTEM','CUSTOMERS','INVENTORY']) {
        assert.equal(access.can(c,mod,'delete'),false);
        assert.equal(matrix.SUPER_ADMIN[mod].delete,false);
    }
});
test('unknown role, locked account and missing non-super scope fail closed',()=>{
    assert.equal(ctx('UNKNOWN_ROLE').valid,false);
    assert.equal(access.contextFor(account('STORE_MANAGER','HCM-01',{status:'LOCKED'}),matrix).valid,false);
    assert.equal(access.contextFor({id:1,status:'ACTIVE',role:'CASHIER'},matrix).valid,false);
});
test('explicit empty and inactive assignments do not fall back to legacy super role',()=>{
    assert.equal(ctx('SUPER_ADMIN','ALL',{roleScopes:[]}).valid,false);
    assert.equal(ctx('SUPER_ADMIN','ALL',{roleScopes:[{roleCode:'SUPER_ADMIN',scopeType:'GLOBAL',isActive:false}]}).valid,false);
});
test('branch scope denies another branch and unknown record scope',()=>{
    const c=ctx('STORE_MANAGER','HCM-01');
    assert.equal(access.inScope(c,{branchCode:'HCM-01'}),true);
    assert.equal(access.inScope(c,{branchCode:'HN-01'}),false);
    assert.equal(access.inScope(c,{orderCode:'synthetic'}),false);
});
test('market scope includes only the granted market',()=>{
    const c=ctx('OPS_MANAGER','ALL',{roleScopes:[{roleCode:'OPS_MANAGER',scopeType:'MARKET',marketId:'HCM'}]});
    assert.equal(access.inScope(c,{marketId:'HCM',branchCode:'HCM-01'}),true);
    assert.equal(access.inScope(c,{marketId:'HN'}),false);
    assert.equal(access.roleLabel(c.active),'Quản lý thị trường');
});
test('switching grants changes permissions and scope, not only color',()=>{
    const a=account('STORE_MANAGER','HCM-01',{roleScopes:[
        {roleCode:'STORE_MANAGER',scopeType:'BRANCH',branchId:'HCM-01'},
        {roleCode:'CASHIER',scopeType:'BRANCH',branchId:'HN-01'}]});
    const c=access.contextFor(a,matrix);
    const second=access.contextFor(a,matrix,c.grants[1].id);
    assert.equal(access.canRoute(c,'inventory'),true);
    assert.equal(access.canRoute(second,'inventory'),false);
    assert.equal(access.inScope(second,{branchCode:'HCM-01'}),false);
    assert.equal(access.inScope(second,{branchCode:'HN-01'}),true);
});
test('stale/revoked selected assignment falls back to a currently granted assignment',()=>{
    const c=access.contextFor(account('CASHIER','HN-01'),matrix,'SUPER_ADMIN:GLOBAL::ALL');
    assert.equal(c.active.role,'CASHIER');
});
test('refund, payment confirmation and inventory transfer need explicit capabilities',()=>{
    assert.equal(access.canOperation(ctx('OPS_MANAGER'),'orders.payment.confirm'),false);
    assert.equal(access.canOperation(ctx('OPS_MANAGER'),'orders.refund'),false);
    assert.equal(access.canOperation(ctx('INVENTORY_STAFF','HCM-01'),'inventory.transfer'),false);
    assert.equal(access.canOperation(ctx('OPS_MANAGER','ALL',{permissions:['PAYMENT_CONFIRM']}),'orders.payment.confirm'),true);
});
test('export applies permission, row scope and sensitive-field projection',()=>{
    const c=ctx('STORE_MANAGER','HCM-01');
    const rows=[{branchCode:'HCM-01',totalPayment:100,costPrice:20,password:'synthetic',items:[{unit_cost:10,name:'Tea'}]},
        {branchCode:'HN-01',totalPayment:999}];
    const exported=access.exportRows(c,'ORDERS',rows);
    assert.equal(exported.length,1);
    assert.equal(exported[0].totalPayment,100);
    assert.equal('costPrice' in exported[0],false);
    assert.equal('password' in exported[0],false);
    assert.equal('unit_cost' in exported[0].items[0],false);
    assert.throws(()=>access.exportRows(ctx('CASHIER','HN-01'),'ORDERS',rows));
});
test('secrets are excluded even from super admin projections',()=>{
    const row=access.projectFields(ctx('SUPER_ADMIN'),{token:'synthetic',nested:{password_hash:'synthetic',total:10}});
    assert.equal('token' in row,false);
    assert.equal('password_hash' in row.nested,false);
});
test('API operation requires both action grant and row ownership',()=>{
    assert.throws(()=>access.assertOperation(ctx('STORE_MANAGER','HCM-01'),'orders.confirm',{branchCode:'HN-01'}));
    assert.equal(access.assertOperation(ctx('STORE_MANAGER','HCM-01'),'orders.confirm',{branchCode:'HCM-01'}),true);
});
test('session cleanup removes identity/grant/scope without touching business data',()=>{
    const local=store(),session=store();
    for(const s of [local,session]){for(const key of Object.values(access.KEYS))s.setItem(key,'synthetic');s.setItem('reve_orders','keep');}
    access.clearSession(local,session);
    for(const s of [local,session]){for(const key of Object.values(access.KEYS))assert.equal(s.getItem(key),null);assert.equal(s.getItem('reve_orders'),'keep');}
});
test('ungranted role selection is rejected; granted selection clears stale scope',()=>{
    const local=store(),session=store(),c=ctx('CASHIER','HN-01');
    assert.throws(()=>access.selectGrant(c,'SUPER_ADMIN:GLOBAL::ALL',session,local));
    local.setItem(access.KEYS.market,'HCM');
    access.selectGrant(c,c.active.id,session,local);
    assert.equal(local.getItem(access.KEYS.market),null);
});
test('context comes from account assignments, never forged session role or another user saved choice',async()=>{
    const session=store();session.setItem(access.KEYS.grant,JSON.stringify({accountId:'different',grantId:'SUPER_ADMIN:GLOBAL::ALL'}));
    const c=await access.loadContext({
        getCurrentAdmin:()=>({id:1,username:'synthetic',role:'SUPER_ADMIN'}),
        getAdminUsers:async()=>[account('CASHIER','HN-01')],
        getAdminRolesAndMatrix:async()=>({matrix})
    },session);
    assert.equal(c.active.role,'CASHIER');
});
test('existing authentication is called once and failed login clears previous scope',async()=>{
    const local=store(),session=store();let calls=0;
    local.setItem(access.KEYS.market,'HCM');
    await assert.rejects(access.signIn({
        login:async()=>{calls++;throw Error('synthetic failure');}
    },'synthetic','invalid',local,session));
    assert.equal(calls,1);
    assert.equal(local.getItem(access.KEYS.market),null);
});

test('fine-grained capability from one assignment must not leak to another role',()=>{
    const a=account('OPS_MANAGER','ALL',{permissions:['REFUND_APPROVE'],roleScopes:[
        {roleCode:'OPS_MANAGER',scopeType:'GLOBAL',permissions:['REFUND_APPROVE']},
        {roleCode:'CASHIER',scopeType:'BRANCH',branchId:'HN-01'}]});
    const first=access.contextFor(a,matrix);
    const second=access.contextFor(a,matrix,first.grants[1].id);
    assert.equal(access.canOperation(first,'orders.refund'),true);
    assert.equal(access.canOperation(second,'orders.refund'),false);
});
test('FE-05D.2: customer profile editing is denied for every admin role including SUPER_ADMIN while lock follows CUSTOMERS.edit',()=>{
    const superCtx=access.contextFor(account('SUPER_ADMIN','ALL'),matrix);
    const opsCtx=access.contextFor(account('OPS_MANAGER','ALL'),matrix);
    const storeCtx=access.contextFor(account('STORE_MANAGER','HCM-01'),matrix);
    assert.equal(access.canOperation(superCtx,'customers.profile.edit'),false);
    assert.equal(access.canOperation(opsCtx,'customers.profile.edit'),false);
    assert.equal(access.canOperation(storeCtx,'customers.profile.edit'),false);
    assert.equal(access.canOperation(superCtx,'customers.lock'),true);
    assert.equal(access.canOperation(opsCtx,'customers.lock'),true);
    assert.equal(access.canOperation(storeCtx,'customers.lock'),false);
});
