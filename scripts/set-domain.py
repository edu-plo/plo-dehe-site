# -*- coding: utf-8 -*-
"""
تغيير نطاق الموقع في جميع الملفات دفعة واحدة.

الاستخدام:
    python3 scripts/set-domain.py https://النطاق-الجديد

مثال:
    python3 scripts/set-domain.py https://education.plo.ps

يعدّل: روابط canonical ووسوم المشاركة (Open Graph / Twitter)
       وملف sitemap.xml وملف robots.txt والبيانات المنظمة (JSON-LD).
"""
import sys, os, glob, re

OLD = 'https://dehe.plo.ps'

if len(sys.argv) != 2 or not sys.argv[1].startswith(('http://', 'https://')):
    print(__doc__)
    sys.exit(1)

NEW = sys.argv[1].rstrip('/')
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
targets = (glob.glob(os.path.join(ROOT, '*.html'))
           + [os.path.join(ROOT, f) for f in ('sitemap.xml', 'robots.txt')])

changed = 0
for path in targets:
    if not os.path.exists(path):
        continue
    s = open(path, encoding='utf-8').read()
    if OLD in s:
        open(path, 'w', encoding='utf-8').write(s.replace(OLD, NEW))
        changed += 1

print(f'النطاق القديم : {OLD}')
print(f'النطاق الجديد : {NEW}')
print(f'ملفات محدَّثة : {changed}')
print('\nملاحظة: راجع أيضاً اسم النطاق داخل ملفات server-config/ عند استخدامها.')
