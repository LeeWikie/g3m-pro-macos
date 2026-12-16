from pathlib import Path
import sys,tempfile
sys.dont_write_bytecode=True
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import mouse as m
raw=bytearray([255]*256)
for a,v in {0:1,2:6,4:3,10:1,169:8,171:1,173:6,175:0,177:0,181:0,183:6,185:0}.items():
    raw[a:a+2]=m.guard([v])
for i,v in enumerate([400,800,1600,3200,6400,12000]):
    raw[12+4*i:16+4*i]=m.encode(v)
    raw[44+4*i:48+4*i]=m.guard([i,100,255])
for i in range(5):
    raw[96+4*i:100+4*i]=m.guard([1,1<<i,0])
class Virtual:
    def __init__(self):
        self.b=bytearray(raw+b'\xff'*6800)
        self.radio=0
        self.writes=[]
    def write(self,q):
        assert len(q)==17 and sum(q)%256==85
        c=q[1];a=int.from_bytes(q[3:5],'big');n=q[5]
        r=bytearray(q[:16])
        if c==3:r[6]=1
        elif c==8:r[6:]=self.b[a:a+10]
        elif c==7:self.b[a:a+n]=q[6:6+n];self.writes.append(a)
        elif c==23:r[6]=self.radio
        elif c==22:self.radio=r[6]
        elif c==6:r[6]=3
        elif c==9:self.b[:256]=raw
        self.r=m.guard(r)
        return 17
    def read(self,*args):return self.r
    def close(self):pass
d=Virtual()
m.connect=lambda:(d,54267)
m.hid.enumerate=lambda *a:[dict(release_number=272)]
with tempfile.TemporaryDirectory() as tmp:
    m.backup_dir=Path(tmp)
    state=m.request({})
    def apply(edits):
        global state
        state=m.request(dict(id=state['id'],edits=edits))
        assert all(state['values'][k]==v for k,v in edits.items())
    def reject(edits):
        before=bytes(d.b)
        try:apply(edits)
        except ValueError:pass
        else:raise AssertionError('invalid allowed')
        assert bytes(d.b)==before
    apply({'4':0})
    assert d.writes==[4]
    apply({'4':3});assert d.b[:256]==raw
    reject({'96':'[0,0,0]'});reject({'2':2});reject({'0':16});reject({'12':6050})
    apply({'2':1,'4':0,'44':'#1956dd','12':32000,'183':90,'173':120,'181':1,'185':1,'range':1})
    apply({'2':6,'4':5,'0':8,'10':2,'171':0,'175':1,'177':1,'169':5})
    apply({'108':m.pack([5,0,0,'',[[2,205,1,0],[2,205,0,0]]]),'112':m.pack([6,4,254,'切换',[[1,4,1,100],[1,4,0,40]]])})
    apply({'104':m.pack([5,0,0,'',[[0,8,1,0],[1,6,1,0],[1,6,0,0],[0,8,0,0]]]),'108':'[4,30,2]'})
    reject({'112':m.pack([6,4,1,'bad',[[1,4,1,40],[1,5,0,40]]])})
    apply({'96':'[1,2,0]','100':'[1,1,0]'})
    assert d.writes[-2:]==[100,96]
    assert m.request({'action':'pulse'})['stage']==5
    assert m.request(dict(action='pair',confirm='PAIR'))['paired']
    m.request(dict(id=state['id'],action='reset',confirm='RESET'))
    assert d.b[:256]==raw
    assert next(Path(tmp).glob('*.flash')).stat().st_size==6912
print('DRIVER PASS')
