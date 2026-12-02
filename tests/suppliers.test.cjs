const fs = require('fs');
const path = require('path');
const assert = require('assert');

console.log('====================================================');
console.log('🧪 TEST SUITE: QUẢN LÝ NHÀ CUNG CẤP');
console.log('====================================================\n');

let passCount = 0;
let failCount = 0;

function it(desc, fn) {
    try {
        fn();
        console.log(`  ✅ PASS: ${desc}`);
        passCount++;
    } catch (err) {
        console.error(`  ❌ FAIL: ${desc}`);
        console.error(`     Error: ${err.message}`);
        failCount++;
    }
}

// Supplier and purchase-order data contracts.
it('supplier catalog and purchase orders use the final source identities', () => {
    const suppliers = JSON.parse(fs.readFileSync(path.join(__dirname, '../frontend/admin/data/suppliers_master.json'), 'utf8'));
    const inventory = JSON.parse(fs.readFileSync(path.join(__dirname, '../frontend/admin/data/inventory_master.json'), 'utf8'));
    assert.strictEqual(suppliers.length, 4);
    assert.deepStrictEqual(suppliers.map(s => s.code), ['SUP-COFFEE-01', 'SUP-TEA-01', 'SUP-DAIRY-01', 'SUP-PACKAGING-01']);
    const byId = new Map(suppliers.map(s => [s.id, s]));
    assert.strictEqual(byId.size, suppliers.length);
    for (const supplier of suppliers) {
        assert.ok(supplier.name);
        assert.ok(Array.isArray(supplier.items_supplied));
        for (const item of supplier.items_supplied) {
            assert.ok(item.material_code && item.material_name && item.purchase_unit);
            assert.ok(item.conversion_factor > 0);
            assert.ok(item.current_price > 0);
            assert.ok(Array.isArray(item.price_history) && item.price_history.length > 0);
        }
    }
    for (const po of inventory.purchase_orders) {
        const supplier = byId.get(po.supplier_id);
        assert.ok(supplier, 'Unknown supplier on PO ' + po.po_code);
        assert.strictEqual(po.supplier_name, supplier.name);
        assert.ok(Number.isFinite(Number(po.total_amount)) && Number(po.total_amount) >= 0);
    }
    assert.strictEqual(new Set(inventory.purchase_orders.map(p => p.po_code)).size, inventory.purchase_orders.length);
    assert.deepStrictEqual(inventory.suppliers.map(s => [s.id, s.code, s.name]), suppliers.map(s => [s.id, s.code, s.name]));
});
if (failCount) process.exitCode = 1;

const test = require('node:test');
const vm = require('node:vm');
const {webcrypto} = require('node:crypto');
const apiSource = fs.readFileSync(path.join(__dirname,'../frontend/admin/admin-api.js'),'utf8');
const migrationSource = apiSource.slice(apiSource.indexOf('    // Refresh only the packaged supplier catalog'),apiSource.indexOf('    // Quy trình trạng thái đơn hàng chuẩn'));
const storageKeys = vm.runInNewContext('('+apiSource.match(/const STORAGE_KEYS = (\{[\s\S]*?\n    \});/)[1]+')');
function migrationFixture({failFetch=false,failWrite=false}={}) {
    const sourceSuppliers = ['SUP-COFFEE-01','SUP-TEA-01','SUP-DAIRY-01','SUP-PACKAGING-01'].map((code,i)=>({
        id:i+1,code,name:'Supplier demo '+(i+1),contact_name:'Demo',phone:'',email:'supplier'+(i+1)+'@example.com',address:'',items_supplied:[]
    }));
    const packaged = {...sourceSuppliers[0],contact_name:'Old demo contact',phone:'old-demo-phone',email:'old@example.com',address:'Old demo address'};
    const edited = {...sourceSuppliers[1],email:'local-user@example.com',note:'Local business edit',credit_limit:123};
    const retired = {id:5,code:'SUP-SYRUP-05',name:'Retired demo'};
    const custom = {id:7,code:'SUP-LOCAL-DEMO',name:'Local supplier',email:'local@example.com'};
    const legacyOrder = {id:10,po_code:'PO-DEMO-BASE',supplier_id:5,total_amount:50,status:'RECEIVED'};
    const uneditedOrder = {id:11,po_code:'PO-DEMO-EDIT',supplier_id:1,total_amount:70,status:'RECEIVED'};
    const editedOrder = {...uneditedOrder,total_amount:73,note:'Local edit'};
    const customOrder = {id:90,po_code:'PO-DEMO-LOCAL',supplier_id:7,total_amount:99,status:'PENDING'};
    const sourceOrders = [{...legacyOrder,supplier_id:1,total_amount:60},{...uneditedOrder,total_amount:80}];
    const state = new Map(Object.entries({
        reve_suppliers:JSON.stringify([packaged,edited,retired,custom]),
        reve_purchase_orders:JSON.stringify([legacyOrder,editedOrder,customOrder]),
        reve_admin_data_version_v2:'previous',
        reve_orders:'USER_ORDER_BYTES',reve_cart:'USER_CART_BYTES',reve_admin_current_user:'IDENTITY_BYTES',
        reve_admin_users:'ACCOUNT_BYTES',reve_admin_active_grant_v1:'GRANT_BYTES',
        reve_branch_inventory:JSON.stringify([{branch_id:1,item_code:'LOCAL_STOCK',available_qty:9}]),
        reve_stock_transfers:JSON.stringify([{id:'LOCAL_TRANSFER'}])
    }));
    const original = new Map(state);
    let shouldFailWrite=failWrite,fetches=0;
    const storage = {
        getItem:k=>state.get(k)??null,
        setItem:(k,v)=>{
            if (shouldFailWrite && k==='reve_purchase_orders') {shouldFailWrite=false;throw new Error('Test storage quota');}
            state.set(k,String(v));
        },
        removeItem:k=>state.delete(k),
        clear:()=>{throw new Error('localStorage.clear is forbidden');}
    };
    const master = {purchase_orders:sourceOrders,branch_inventory:[{branch_id:1,item_code:'SOURCE_STOCK'}],
        stock_transfers:[],stock_audits:[],batches:[],recipes:[]};
    const ctx = vm.createContext({localStorage:storage,STORAGE_KEYS:storageKeys,crypto:webcrypto,TextEncoder,console,
        fetch:async url=>{fetches++;if(failFetch)throw new Error('Test network failure');return {ok:true,json:async()=>url.includes('suppliers_master')?sourceSuppliers:master};}});
    vm.runInContext(migrationSource+`
        globalThis.runSync=ensureSyncedDataCacheVersion;
        globalThis.seedSnapshots=async(suppliers,orders,contacts)=>{
            for(const x of suppliers)KNOWN_SUPPLIER_SNAPSHOTS.add(await cacheSnapshotDigest(x));
            for(const x of orders)KNOWN_PO_SNAPSHOTS.add(await cacheSnapshotDigest(x));
            for(const x of contacts)KNOWN_CONTACT_VALUES.add(await cacheSnapshotDigest(x));
        };`,ctx);
    return {ctx,state,original,packaged,edited,retired,custom,legacyOrder,uneditedOrder,editedOrder,customOrder,sourceSuppliers,sourceOrders,
        fetchCount:()=>fetches};
}
test('supplier refresh preserves user records, identity and unrelated caches and retires old demo suppliers',async()=>{
    const f=migrationFixture();
    await f.ctx.seedSnapshots([f.packaged],[f.legacyOrder,f.uneditedOrder],Object.values(f.packaged).filter(v=>typeof v==='string'));
    await f.ctx.runSync();
    const suppliers=JSON.parse(f.state.get('reve_suppliers')),orders=JSON.parse(f.state.get('reve_purchase_orders'));
    assert.equal(suppliers.length,5);
    assert.equal(suppliers.some(s=>['SUP-SYRUP-05','SUP-EQ-06'].includes(s.code)),false);
    assert.deepEqual(suppliers.find(s=>s.id===1),f.sourceSuppliers[0]);
    assert.deepEqual(suppliers.find(s=>s.id===2),f.edited);
    assert.deepEqual(suppliers.find(s=>s.id===7),f.custom);
    assert.deepEqual(orders,[f.sourceOrders[0],f.editedOrder,f.customOrder]);
    for(const key of ['reve_orders','reve_cart','reve_admin_current_user','reve_admin_users','reve_admin_active_grant_v1','reve_branch_inventory','reve_stock_transfers'])
        assert.equal(f.state.get(key),f.original.get(key),key);
    const backup=JSON.parse(f.state.get('reve_admin_supplier_sync_backup_v3'));
    assert.equal(backup.suppliers,f.original.get('reve_suppliers'));
    assert.equal(backup.purchaseOrders,f.original.get('reve_purchase_orders'));
    const after=new Map(f.state);await f.ctx.runSync();
    assert.deepEqual(f.state,after);assert.equal(f.fetchCount(),2);
});
test('supplier refresh retries safely after a fetch failure without writing any cache',async()=>{
    const f=migrationFixture({failFetch:true});
    await assert.rejects(f.ctx.runSync(),/network failure/);
    assert.deepEqual(f.state,f.original);
});
test('supplier refresh rolls back related caches if a write fails',async()=>{
    const f=migrationFixture({failWrite:true});
    await assert.rejects(f.ctx.runSync(),/storage quota/);
    for(const [k,v] of f.original)assert.equal(f.state.get(k),v,k);
    assert.ok(f.state.has('reve_admin_supplier_sync_backup_v3'));
});
test('supplier refresh detects a concurrent cache edit and does not overwrite it',async()=>{
    const f=migrationFixture();
    vm.runInContext(`const originalDigest=cacheSnapshotDigest;
        cacheSnapshotDigest=async value=>{
            localStorage.setItem('reve_purchase_orders','[{"po_code":"CONCURRENT-LOCAL"}]');
            return originalDigest(value);
        };`,f.ctx);
    await assert.rejects(f.ctx.runSync(),/Cache vừa được cập nhật/);
    assert.equal(f.state.get('reve_purchase_orders'),'[{"po_code":"CONCURRENT-LOCAL"}]');
    assert.equal(f.state.get('reve_suppliers'),f.original.get('reve_suppliers'));
    assert.equal(f.state.get('reve_admin_data_version_v2'),'previous');
});
test('inventory initialization preserves existing stock, transfers and new purchase orders',async()=>{
    const f=migrationFixture();
    const start=apiSource.indexOf('        ensureInventoryLoaded: async function () {');
    const end=apiSource.indexOf('        getInventory: async function',start);
    vm.runInContext('globalThis.inventoryAPI=({'+apiSource.slice(start,end)+'});',f.ctx);
    await f.ctx.inventoryAPI.ensureInventoryLoaded();
    for(const key of ['reve_branch_inventory','reve_stock_transfers'])
        assert.equal(f.state.get(key),f.original.get(key),key);
    assert.deepEqual(JSON.parse(f.state.get('reve_purchase_orders')),[f.legacyOrder,f.editedOrder,f.customOrder]);
});
test('packaged supplier contacts use reserved demo email addresses and empty phone/address fields',()=>{
    for(const filename of ['suppliers_master.json','inventory_master.json']){
        const data=JSON.parse(fs.readFileSync(path.join(__dirname,'../frontend/admin/data',filename),'utf8'));
        for(const s of Array.isArray(data)?data:data.suppliers){
            assert.match(s.email,/^supplier[1-4]@example\.com$/);
            assert.match(s.contact_name,/^Đầu mối demo [1-4]$/);
            assert.equal(s.phone,'');assert.equal(s.address,'');
        }
    }
});

