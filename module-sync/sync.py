"""Run with Python 3.10+. Upstream files are data, never imported or executed."""
import concurrent.futures, hashlib, json, re, sys, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent
MIRROR = {'pdd','wetalk','appleflow','awa','mail','script-hub'}
def sha(data):
    return hashlib.sha256(data).hexdigest()

def download(path):
    if not re.fullmatch(r'[a-zA-Z0-9_./-]+', path) or '..' in path:
        raise ValueError('invalid path')
    with urllib.request.urlopen('https://raw.githubusercontent.com/'+path,timeout=20) as response:
        data=response.read(1500001)
        if len(data)>1500000 or not response.url.startswith('https://raw.githubusercontent.com/'):
            raise ValueError('size or origin')
    return data

def inspect(data):
    text=data.decode('utf-8-sig')
    name=re.search(r'^#!name\s*=\s*(.+)$',text,re.M)
    if not name or not re.search(r'^\[.+?\]\s*$',text,re.M) or '\x00' in text:
        raise ValueError('invalid module')
    lines=[x.strip() for x in text.splitlines() if x.strip() and not x.lstrip().startswith(('#',';','//'))]
    return dict(sha256=sha(data),name=name[1].strip(),rules_hash=sha('\n'.join(lines).encode()),
        parameters_hash=sha('\n'.join(x for x in text.splitlines() if x.startswith('#!arguments')).encode()))

def check(key,path,old):
    data=download(path)
    meta=inspect(data)
    result={}
    if old and old['name']!=meta['name']:
        raise ValueError('module renamed')
    if key in MIRROR:
        dest='modules/'+key+'.sgmodule'
        target=ROOT/dest
        if old and (not target.is_file() or sha(target.read_bytes())!=old['sha256']):
            raise ValueError('local changes or missing mirror')
        if not old and target.exists():
            raise ValueError('untracked mirror')
        if old and any(old[x]!=meta[x] for x in ('rules_hash','parameters_hash')):
            raise ValueError('functional or parameter change requires review')
        if key not in ('pdd','wetalk'):
            license_path='/'.join(path.split('/')[:3])+'/LICENSE'
            license_data=download(license_path)
            if (b'MIT License' if key=='appleflow' else b'GNU GENERAL PUBLIC LICENSE') not in license_data[:120]:
                raise ValueError('license mismatch')
            meta['license_sha256']=sha(license_data)
            if old and meta['license_sha256']!=old.get('license_sha256'):
                raise ValueError('license changed')
            result['licenses/'+key+'.txt']=license_data
        result[dest]=data
    meta['mode']='mirror' if key in MIRROR else 'track'
    return meta,result

def main():
    sources=json.loads((ROOT/'sources.json').read_text())
    lock=ROOT/'lock.json'
    old=json.loads(lock.read_text()) if lock.exists() else {}
    if set(old)-set(sources):
        sys.exit('Removed source requires review')
    pending={}
    state=old.copy()
    failed=[]
    with concurrent.futures.ThreadPoolExecutor(4) as pool:
        jobs={k:pool.submit(check,k,v,old.get(k)) for k,v in sources.items()}
        for k,job in jobs.items():
            try:
                meta,files=job.result()
                state[k]=meta
                pending.update(files)
                if old.get(k)!=meta: print('updated',k,meta['mode'])
            except Exception as e:
                print('blocked',k,str(e))
                failed.append(k)
    if failed and not old:
        sys.exit('Incomplete initial snapshot')
    pending['lock.json']=(json.dumps(state,ensure_ascii=False,indent=2,sort_keys=True)+'\n').encode()
    for path,data in pending.items():
        dest=ROOT/path
        if not dest.exists() or dest.read_bytes()!=data:
            dest.parent.mkdir(exist_ok=True)
            tmp=dest.with_suffix('.tmp')
            tmp.write_bytes(data)
            tmp.replace(dest)
    print(len(state),'sources,',len(failed),'blocked')
    return int(bool(failed))

if __name__=='__main__':
    sys.exit(main())
