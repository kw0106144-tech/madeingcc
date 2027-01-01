import json,os,shutil,subprocess,urllib.request
R='https://raw.githubusercontent.com/kw0106144-tech/madeingcc/ny2027-posters/ny2027/'
S={'ksa':('ksa-tenders','nat','منصة السعودية للمناقصات والموردين','Saudi Tenders & Suppliers Platform'),
 'uae':('uae-tenders','fed','منصة الإمارات للمناقصات والموردين','UAE Tenders & Suppliers Platform'),
 'qa':('qatar-tenders','qa','منصة قطر للمناقصات والموردين','Qatar Tenders & Suppliers Platform'),
 'om':('oman-tenders','nat','منصة عمان للمناقصات والموردين','Oman Tenders & Suppliers Platform'),
 'kw':('kuwait-tenders','kw','منصة الكويت للمناقصات والموردين','Kuwait Tenders & Suppliers Platform'),
 'bh':('bahrain-tenders','bh','منصة البحرين للمناقصات والموردين','Bahrain Tenders & Suppliers Platform'),
 'eg':('egypt-tenders','eg','منصة مصر للمناقصات والموردين','Egypt Tenders & Suppliers Platform')}
B='/root/ny2027-bak'; os.makedirs(B,exist_ok=True)
for cc,(k,ctry,ar,en) in S.items():
  root='/var/www/tenders/'+cc; nf=root+'/data/news.json'; im='assets/media/img/newyear-2027.jpg'
  os.makedirs(B+'/'+cc,exist_ok=True); shutil.copy2(nf,B+'/'+cc+'/news.json')
  os.makedirs(os.path.dirname(root+'/'+im),exist_ok=True)
  urllib.request.urlretrieve(R+k+'.jpg',root+'/'+im)
  subprocess.run(['chown','--reference='+nf,root+'/'+im]); os.chmod(root+'/'+im,0o644)
  d=json.load(open(nf,encoding='utf-8')); rec=d['records']
  rec=[x for x in rec if x.get('id')!='NW-NY-2027']
  dom=open(root+'/.domain').read().strip() if os.path.exists(root+'/.domain') else ''
  rec.insert(0,{'id':'NW-NY-2027','date':'2027-01-01','cc':rec[0].get('cc',cc) if rec else cc,'country':ctry,'sector':'services',
   'url':'/','srcAr':ar,'srcEn':en,
   'titleAr':ar+' تهنئكم بالعام الجديد 2027','titleEn':en+' wishes you a Happy New Year 2027',
   'sumAr':'تتقدم '+ar+' بأطيب التهاني إلى شركائها من الجهات والموردين والمشتركين بمناسبة حلول العام الجديد 2027، متمنية لهم عامًا مليئًا بالنجاح والفرص.',
   'sumEn':en+' extends its warmest wishes to its partners, suppliers and subscribers on the arrival of the New Year 2027, wishing them a year full of success and opportunity.',
   'img':im,'catAr':'أخبار المنصة','catEn':'Platform news'})
  d['records']=rec
  tmp=nf+'.tmp'; json.dump(d,open(tmp,'w',encoding='utf-8'),ensure_ascii=False); shutil.copystat(nf,tmp)
  subprocess.run(['chown','--reference='+nf,tmp]); os.replace(tmp,nf)
  print(cc,'ok',len(rec),os.path.getsize(root+'/'+im))
