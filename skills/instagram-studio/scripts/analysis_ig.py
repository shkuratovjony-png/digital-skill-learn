"""Compare comparable posts. JSON array on stdin, one observation per source and horizon."""
import json
import math
import sys
from collections import Counter
from statistics import median
from hookscore import classify, load_base, run

def number(val, name):
    if val is None:
        return None
    if isinstance(val, bool) or not isinstance(val,(int,float)) or not math.isfinite(val) or val < 0:
        raise ValueError(name + ': нужно неотрицательное число или null')
    return val

def ratio(num,den,scale=1):
    if num is not None and den:
        return round(num*scale/den,4)
    return None

def compare(posts):
    if not isinstance(posts,list) or not posts:
        raise ValueError("Нужен непустой массив публикаций")
    base=load_base()
    if base is None:
        raise ValueError('Не найдена база хуков')
    seen=set()
    result=[]
    for p in posts:
        if not isinstance(p,dict) or any(not isinstance(p.get(k),str) or not p[k].strip() for k in ['account','id']):
            raise ValueError("Укажи account и id")
        key=(p["account"].strip().lstrip('@').lower(),p["id"].strip())
        if not key[0] or key in seen:
            raise ValueError("Пустой аккаунт или повторная запись " + str(key))
        seen.add(key)
        row=dict(id=key[1],account=key[0])
        for field in ('views','reach','starts','held3','sends','follows','leads','orders','revenue'):
            val=number(p.get(field),field)
            if field!='revenue' and val is not None and int(val)!=val:
                raise ValueError(field + ': количество должно быть целым')
            row[field]=val
        if row['starts'] is not None and row['held3'] is not None and row['held3']>row['starts']:
            raise ValueError("held3 больше starts")
        history=p.get('history')
        if history is not None:
            if not isinstance(history,list) or any(number(x,'history') is None or int(x)!=x for x in history):
                raise ValueError('history должна содержать целые числа просмотров')
            if p.get('median') is not None:
                raise ValueError('Передай history или median')
            baseline=median(history) if history else None
            n=len(history)
        else:
            baseline=number(p.get('median'),'median')
            n=number(p.get('n'),'n')
            if n is not None and int(n)!=n:
                raise ValueError("n должно быть целым")
        row.update(median=baseline,n=n,relative_views=ratio(row['views'],baseline) if n!=0 else None)
        row['caution']='нет базы' if not baseline or n==0 else 'размер базы неизвестен' if n is None else 'малая база' if n<10 else None
        for num,den,name,scale in [('held3','starts','hold3_pct',100),('sends','reach','sends_pct',100),
                                    ('follows','reach','follows_pct',100),('leads','reach','leads_per_1k',1000),
                                    ('orders','leads','orders_pct',100),('revenue','reach','revenue_per_1k',1000)]:
            row[name]=ratio(row[num],row[den],scale)
        hook=p.get('hook') or ''
        row['group']=classify(hook,base)['group_name'] if hook else None
        row['text_score']=round(run(hook)[1],1) if hook else None
        result.append(row)
    ranked=sorted([r for r in result if r['relative_views'] is not None],key=lambda r:r['relative_views'],reverse=True)
    size=len(ranked)//3
    def groups(rows):
        return dict(Counter(r['group'] for r in rows if r['group']))
    thirds=None
    if size>=2 and ranked[size-1]['relative_views']>ranked[size]['relative_views'] and ranked[-size]['relative_views']<ranked[-size-1]['relative_views']:
        thirds={'top':groups(ranked[:size]),'bottom':groups(ranked[-size:]),'size':size}
    return {'ranked':ranked,'unranked':[r for r in result if r['relative_views'] is None],
            'thirds':thirds,'accounts':len({r['account'] for r in ranked})}

if __name__=='__main__':
    try:
        print(json.dumps(compare(json.load(sys.stdin)),ensure_ascii=False,indent=2,allow_nan=False))
    except (ValueError,TypeError,OverflowError) as exc:
        sys.exit('Проверь данные. '+str(exc))
