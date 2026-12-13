# -*- coding: utf-8 -*-
"""
إعادة بناء فهرس البحث الداخلي (search.html)
يُشغَّل بعد أي تعديل على محتوى الصفحات:  python3 build_search_index.py
"""
import re, glob, json, html as H, os

SITE = os.environ.get('SITE_DIR', os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SKIP = {'search.html', 'complaint-received.html', 'edit-captions.html', '404.html'}

def strip_tags(s):
    s = re.sub(r'<script.*?</script>', ' ', s, flags=re.S)
    s = re.sub(r'<style.*?</style>', ' ', s, flags=re.S)
    s = re.sub(r'<!--.*?-->', ' ', s, flags=re.S)
    s = re.sub(r'<[^>]+>', ' ', s)
    s = re.sub(r'data:image[^\s"\')]+', ' ', s)
    return re.sub(r'\s+', ' ', H.unescape(s)).strip()

def main_body(h):
    """محتوى <main> مهما كانت خصائصه"""
    m = re.search(r'<main\b[^>]*>(.*?)</main>', h, re.S)
    return m.group(1) if m else h

index = []
for f in sorted(glob.glob(os.path.join(SITE, '*.html'))):
    fn = os.path.basename(f)
    if fn in SKIP:
        continue
    h = open(f, encoding='utf-8').read()
    t = re.search(r'<title>(.*?)</title>', h, re.S)
    title = H.unescape(t.group(1)).split('—')[0].strip() if t else fn
    cap = 5000 if fn.startswith('arch-') else (40000 if fn == 'scholarships.html' else 6000)
    index.append({'u': fn, 't': title, 'b': strip_tags(main_body(h))[:cap]})

sp = os.path.join(SITE, 'search.html')
s = open(sp, encoding='utf-8').read()
# بديل بدالة لا بنص: نص البديل في re.sub يفسّر الإفلاتات (\\\\ تصبح \\)
# فيفسد أي شرطة خلفية داخل المحتوى المفهرس.
payload = 'var IDX = ' + json.dumps(index, ensure_ascii=False) + ';\n'
s2, n = re.subn(r'var IDX = \[.*?\];\n', lambda m: payload, s, flags=re.S)
assert n == 1, 'لم يُعثر على مصفوفة الفهرس في search.html'
open(sp, 'w', encoding='utf-8').write(s2)

empty = [i['u'] for i in index if len(i['b']) < 40]
print(f'صفحات مفهرسة: {len(index)}')
print('صفحات بمحتوى فارغ:', empty if empty else 'لا يوجد ✓')
