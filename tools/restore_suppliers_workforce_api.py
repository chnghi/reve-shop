# Restore FE-05M (Suppliers) and FE-05J (Workforce) API blocks cleanly into frontend/admin/admin-api.js

sup_src = open('tools/update_admin_api_suppliers.py', encoding='utf-8').read()
s1 = sup_src.find('suppliers_api_replacement = """') + len('suppliers_api_replacement = """')
s2 = sup_src.find('"""\n\nif suppliers_api_pattern', s1)
suppliers_block = sup_src[s1:s2]

wf_src = open('tools/update_admin_api_workforce.py', encoding='utf-8').read()
w1 = wf_src.find('new_workforce_api = """') + len('new_workforce_api = """')
w2 = wf_src.find('"""\n\ncontent = content[:section_start]', w1)
workforce_block = wf_src[w1:w2]

api_path = 'frontend/admin/admin-api.js'
api_text = open(api_path, encoding='utf-8').read()

marker = '        // ========================================================\n        // 11. BẢNG GIÁ ĐA THỊ TRƯỜNG & KÊNH BÁN (FE-05L)'
idx = api_text.find(marker)
if idx == -1:
    raise RuntimeError('Could not find FE-05L marker in admin-api.js')

# Guard against double-insert
if 'getSuppliers:' in api_text or 'getEmployees:' in api_text:
    raise RuntimeError('Suppliers or Employees already partially exists in admin-api.js!')

restored = (
    '        // ========================================================\n'
    '        // 9. QUẢN LÝ NHÀ CUNG CẤP ĐỐI TÁC (FE-05M)\n'
    '        // ========================================================\n'
    '        ' + suppliers_block + '\n\n'
    + workforce_block + '\n'
)

api_text = api_text[:idx] + restored + api_text[idx:]
open(api_path, 'w', encoding='utf-8').write(api_text)
print('Successfully restored FE-05M (Suppliers) and FE-05J (Workforce) into admin-api.js!')
