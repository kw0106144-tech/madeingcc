import shutil, urllib.request, os, subprocess
W='/var/www/eafid'; im='/assets/news/newyear-2027.jpg'
os.makedirs(W+'/assets/news', exist_ok=True)
urllib.request.urlretrieve('https://raw.githubusercontent.com/kw0106144-tech/madeingcc/ny2027-posters/ny2027/eafid.jpg', W+im)
subprocess.run(['chown','--reference='+W+'/index.html', W+im]); os.chmod(W+im,0o644)
P={W+'/index.html':('أخبار الجمعية','1 يناير 2027','الجمعية المصرية للتنمية الصناعية تهنئكم بالعام الجديد 2027'),
   W+'/en/index.html':('Association news','1 January 2027','The Egyptian Association for Industrial Development wishes you a Happy New Year 2027')}
for f,(cat,d,t) in P.items():
  if not os.path.exists(f): print('missing',f); continue
  s=open(f,encoding='utf-8').read()
  if 'news-pinned' in s: print('already',f); continue
  k='<div class="news-grid">'
  if s.count(k)!=1: print('grid count',s.count(k),f); continue
  shutil.copy2(f,f+'.bak-ny2027')
  card=('<div class="news-grid news-pinned" style="margin-bottom:18px"><a class="news-item news-card" href="%s"><span class="nimg"><img src="%s" alt="%s" loading="lazy" width="400" height="400"></span><span class="ncat">%s</span><time datetime="2027-01-01">%s</time><h3>%s</h3></a></div>'
        % ('/en/' if '/en/' in f else '/', im, t, cat, d, t))
  s=s.replace(k, card+k,1); open(f,'w',encoding='utf-8').write(s); print('ok',f)
