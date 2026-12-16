import ctypes,sys,time
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent/'lib'))
import hid
native=ctypes.CDLL(hid.__file__)
native.hid_darwin_set_open_exclusive(0)
def guard(b):
    return bytes(b)+bytes([(85-sum(b))%256])
def send(d,c,a=0,data=b''):
    q=guard((bytes([8,c,0,a>>8,a%256,len(data) if c==7 else 10 if c in (8,22) else 2 if c==5 else 0])+data).ljust(16,b'\0'))
    for _ in range(1 if c in (7,9,5,22) else 3):
        if d.write(q)<0: raise ValueError('无法发送 HID 报告')
        end=time.monotonic()+(8 if c==9 else .45)
        while time.monotonic()<end:
            r=bytes(d.read(64,100))
            if len(r)==17 and r[:2]==q[:2] and sum(r)%256==85 and (c not in (7,8) or r[2:6]==q[2:6]):
                return r[6:16]
    raise ValueError('响应超时，请移动鼠标后重新读取')
def connect():
    ds=[i for i in hid.enumerate(13755) if i['product_id'] in (54267,54268) and i['usage_page']==0xff02]
    if len(ds)!=1: raise ValueError('请只连接一个接收器或有线鼠标')
    d=hid.device()
    d.open_path(ds[0]['path'])
    return d,ds[0]['product_id']
def read(d):
    if not send(d,3)[0]: raise ValueError('鼠标休眠中，请移动鼠标再读取')
    return b''.join(send(d,8,i) for i in range(0,256,10))[:256]


choices={0:[1,2,4,8],10:[1,2],169:range(1,21),171:[0,1],175:[0,1],177:[0,1],185:[0,1]}
def encode(n):
    if not 50<=n<=32000 or n%(50 if n<=6000 else 100): raise ValueError('6000 以内步进 50，以上步进 100，最高 32000 DPI')
    v=n//50-1 if n<=26000 else n//100
    return guard([v%256,v%256,(v>>8)*68+(34 if n>26000 else 0)])
import json,hashlib
choices.update({2:range(1,7),4:range(6),173:[6,30,60,90,120,150,180,210],181:[0,1],183:[3,6,12,30,60,90]})
backup_dir=Path(__file__).resolve().parent/'backups'
def check(cond,msg='配置参数不合法'):
    if not cond: raise ValueError(msg)
def chunk(d,a,n):
    return b''.join(send(d,8,a+i) for i in range(0,n,10))[:n]
def put(d,a,body):
    for j in range(0,len(body),10):send(d,7,a+j,body[j:j+10])
    check(chunk(d,a,len(body))==body,'写入后校验失败，请重读')
def pack(obj):
    return json.dumps(obj,ensure_ascii=False,separators=(',',':'))
def slot_addr(i,kind):
    return 256+i*32 if kind==5 else 768+i*384
def slot(d,i,kind):
    a=slot_addr(i,kind)
    macro=kind==6
    count=chunk(d,a+(31 if macro else 0),1)[0]
    check(2<=count<=(70 if macro else 6),'无效事件数')
    step=5 if macro else 3
    raw=chunk(d,a,(33 if macro else 2)+step*count)
    body=raw[31:] if macro else raw
    check(sum(body)%256==85 and body[0]==count,'事件校验失败')
    seq=[]
    for j in range(1,len(body)-1,step):
        h=body[j]
        check(h>>6 in (1,2))
        seq.append([h&15,int.from_bytes(body[j+1:j+3],'little'),int(h>>6==2),int.from_bytes(body[j+3:j+step],'big')])
    if macro:check(1<=raw[0]<=30)
    return [raw[1:1+raw[0]].decode('gb18030','replace') if macro else '',seq]
def fields(b,d=None):
    check(sum(b[2:4])%256==85 and 1<=b[2]<=6,'无法识别档位数')
    out={}
    for a,opts in choices.items():
        if sum(b[a:a+2])%256==85 and b[a] in opts:out[str(a)]=b[a]
    for i in range(6):
        a=12+4*i
        x,y,f,c=b[a:a+4]
        v=x+(f>>6)*256
        n=v*100 if f&3 else v*50+50
        if 50<=n<=32000 and n%(50 if n<=6000 else 100)==0 and encode(n)==b[a:a+4]:out[str(a)]=n
        a+=32
        if sum(b[a:a+4])%256==85:out[str(a)]='#'+b[a:a+3].hex()
    for i in range(5):
        a=96+4*i
        k,x,y,c=b[a:a+4]
        if (k+x+y+c)%256!=85:continue
        args=[k,x,y]
        if k in (5,6):
            if d is None:continue
            try:args+=slot(d,i,k)
            except ValueError:continue
        out[str(a)]=pack(args)
    return out

def binding(i,text):
    args=json.loads(text)
    k,x,y=args[:3]
    check(all(type(t)==int and 0<=t<=255 for t in (k,x,y)))
    payload=None
    if k in (5,6):
        name,events=args[3:]
        macro=k==6
        check((x==i and (1<=y<=250 or y in [253,254,255])) if macro else x==y==0)
        check(2<=len(events)<=(70 if macro else 6))
        held=set()
        body=bytearray([len(events)])
        for kind,code,down,delay in events:
            check(all(type(t)==int for t in (kind,code,down,delay)))
            check(down in (0,1) and 0<=delay<=65535)
            check((kind==0 and 1<=code<=255) or (kind==1 and 4<=code<=231) or
                  (kind==2 and code in [387,205,181,182,183,226,233,234,394,402,404,547,545,549,548,550,551,554]) or
                  (macro and kind==4 and code in (1,2,4,8,16)))
            key=(kind,code)
            check((key in held)!=bool(down),'按下与松开顺序不匹配')
            (held.add if down else held.remove)(key)
            body.extend([(128 if down else 64)|kind,code%256,code>>8])
            if macro:body.extend(delay.to_bytes(2,'big'))
            else:check(delay==0)
        check(not held,'请补全松开事件')
        payload=guard(body)
        if macro:
            label=name.encode('gb18030')
            check(1<=len(label)<=30,'宏名需为 1–30 字节')
            payload=(bytes([len(label)])+label).ljust(31,b'\xff')+payload
    elif k==4:check(10<=x<=255 and y<=3)
    else:
        check(k in {0,1,2,3,7,11} and x in {0:[0],1:[1,2,4,8,16],2:[1,2,3],3:[1,2],7:[0],11:[1,2]}[k] and y in (0,x))
    return guard([k,x,y]),payload

def snapshot(d,p):
    b=read(d)
    vals=fields(b,d)
    if p==54267:
        try:vals['range']=int(bool(send(d,23)[0]))
        except ValueError:pass
    tag=hashlib.sha256(b+pack(vals).encode()).hexdigest()
    return b,dict(id=str(p)+tag,values=vals,count=b[2],link='2.4 GHz' if p==54267 else 'USB')
def backup(b,state):
    backup_dir.mkdir(exist_ok=True)
    path=backup_dir/str(time.time_ns())
    path.with_suffix('.bin').write_bytes(b)
    path.with_suffix('.json').write_text(pack(dict(model='G3M-35BB',values=state['values'])))
def commit(d,p,b,state,req):
    old=state['values']
    edits={k:v for k,v in req['edits'].items() if v!=old.get(k)}
    check(edits.keys()<=old.keys())
    target=bytearray(b)
    writes=[]
    slots=[]
    for key,v in edits.items():
        if key=='range':
            check(type(v)==int and v in (0,1) and p==54267)
            continue
        a=int(key)
        if a in choices:
            check(type(v)==int and v in choices[a])
            data=guard([v])
        elif 12<=a<=32:
            check(type(v)==int)
            data=encode(v)
        elif 44<=a<=64:
            check(len(v)==7 and v[0]=='#')
            data=guard(bytes.fromhex(v[1:]))
            check(len(data)==4)
        else:
            i=(a-96)//4
            data,payload=binding(i,v)
            if payload:slots.append((slot_addr(i,data[0]),payload))
        target[a:a+len(data)]=data
        if data!=b[a:a+len(data)]:writes.append((a,data))
    check(target[4]<target[2],'当前档位超出范围')
    check(any(target[a:a+2]==b'\x01\x01' for a in range(96,116,4)),'至少保留一个主键')
    def order(item):
        a,data=item
        if a>=96 and a<=112 and data[:2]==b'\x01\x01':return -2
        if a==4 and target[2]<b[2]:return -1
        return a
    backup(b,state)
    for a,data in slots+sorted(writes,key=order):put(d,a,data)
    if 'range' in edits:
        check(send(d,22,0,bytes([edits['range']]))[0]==edits['range'],'远距离模式未生效')
    time.sleep(.12)
    actual,fresh=snapshot(d,p)
    check(actual==target and all(fresh['values'].get(k)==v for k,v in edits.items()),'回读不一致，请重新读取并检查备份')
    return fresh
def version(v):return 'v%d.%02d'%(v>>8,v%256)
def request(req):
    d,p=connect()
    try:
        action=req.get('action')
        if action=='pulse':
            if not send(d,3)[0]:return dict(offline='鼠标休眠或未连接')
            data=send(d,8,0)
            check(all(sum(data[j:j+2])%256==85 for j in (0,2,4)),'设备状态变化中')
            pulse=dict(stage=data[4],count=data[2],rate=data[0],pid=p)
            if req.get('battery'):
                bat=send(d,4)
                pulse.update(battery=bat[0],charging=bool(bat[1]),mv=int.from_bytes(bat[2:4],'big'))
            return pulse
        if action=='pair':
            check(p==54267 and req.get('confirm')=='PAIR','请仅连接 2.4G 接收器')
            send(d,5)
            for _ in range(100):
                time.sleep(.2)
                code=send(d,6)[0]
                if code==3:return {'paired':True}
                if code in (0,2):break
            raise ValueError('配对未完成，请检查接收器及鼠标模式')
        b,state=snapshot(d,p)
        if req:
            check(req.get('id')==state['id'],'配置已变化，请重新读取')
            if action=='reset':
                check(req.get('confirm')=='RESET')
                backup(b,state)
                backup_dir.joinpath(str(time.time_ns())+'.flash').write_bytes(chunk(d,0,0x1b00))
                send(d,9)
                time.sleep(.6)
                b,state=snapshot(d,p)
            else:state=commit(d,p,b,state,req)
        battery=send(d,4)
        state.update(battery=battery[0],charging=bool(battery[1]),mv=int.from_bytes(battery[2:4],'big'))
        try:state['firmware']=version(int.from_bytes(send(d,18)[:2],'big'))
        except ValueError:state['firmware']='未读取'
        if p==54267:state['receiver']=version(hid.enumerate(13755,p)[0]['release_number'])
        return state
    finally:d.close()
