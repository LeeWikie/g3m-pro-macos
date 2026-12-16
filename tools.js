const titles=['左键','右键','中键','后退','前进'],media={387:'播放器',205:'播放 / 暂停',181:'下一曲',182:'上一曲',183:'停止播放',226:'静音',233:'音量加',234:'音量减',394:'邮件',402:'计算器',404:'我的电脑',547:'主页',545:'搜索',549:'网页前进',548:'网页后退',550:'停止加载',551:'刷新',554:'收藏夹'}
const basic={'1:1':'主键','1:2':'次键','1:4':'中键','1:8':'后退','1:16':'前进','2:1':'DPI 循环','2:2':'DPI +','2:3':'DPI −','7:0':'回报率循环','11:1':'上滚','11:2':'下滚','3:1':'左滚','3:2':'右滚','0:0':'禁用'}
const mods={1:'Control',2:'Shift',4:'Option',8:'Command',16:'右 Control',32:'右 Shift',64:'右 Option',128:'右 Command'}
const codes={Enter:40,Escape:41,Backspace:42,Tab:43,Space:44,Minus:45,Equal:46,BracketLeft:47,BracketRight:48,Backslash:49,Semicolon:51,Quote:52,Backquote:53,Comma:54,Period:55,Slash:56,CapsLock:57,PrintScreen:70,ScrollLock:71,Pause:72,Insert:73,Home:74,PageUp:75,Delete:76,End:77,PageDown:78,ArrowRight:79,ArrowLeft:80,ArrowDown:81,ArrowUp:82,NumLock:83,NumpadDivide:84,NumpadMultiply:85,NumpadSubtract:86,NumpadAdd:87,NumpadEnter:88,Numpad0:98,NumpadDecimal:99}
for(let i=0;i<26;i++)codes['Key'+String.fromCharCode(65+i)]=4+i
for(let i=0;i<10;i++){codes['Digit'+i]=i?29+i:39;if(i)codes['Numpad'+i]=88+i}
for(let i=1;i<=24;i++)codes['F'+i]=i<=12?57+i:91+i
const letters=Object.fromEntries(Object.entries(codes).map(([k,v])=>[v,k.replace(/^(Key|Digit)/,'')]))
const esc=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const opts=(pairs,v)=>pairs.map(([n,t])=>'<option value="'+esc(n)+'" '+(String(v)===String(n)?'selected':'')+'>'+esc(t)+'</option>').join('')
const duration=v=>v===3?'30 秒':v/6+' 分钟'
const safeColor=v=>/^#[0-9a-f]{6}$/i.test(v)?v:'#e2eae8'
const timer=(n,arr)=>'<label class="row spread item">'+names[n]+'<select data-time="'+n+'" '+(n in draft?'':'disabled')+'>'+opts(arr.map(v=>[v,duration(v)]),draft[n])+'</select></label>'
function fieldName(k){k=+k;if(k>=96&&k<=112)return titles[(k-96)/4];if(k>=44&&k<=64)return '档位 '+((k-44)/4+1)+' 指示色'}
function eventLabel([t,c]){return (t===0?mods[c]:t===1?letters[c]:t===2?media[c]:titles[Math.log2(c)])||'HID '+c}
function describe(text){
 if(!text)return '未读取'
 const [k,x,y,label,events]=JSON.parse(text)
 if(k===6)return '宏 · '+label+' / '+(y>250?({253:'再按停止',254:'松开停止',255:'任意键停止'})[y]:y+' 次')
 if(k===5)return events.filter(e=>e[2]).map(eventLabel).join(' + ')
 if(k===4)return '连点 '+(y||'连续')+' · '+x
 return basic[k+':'+x]||'原始分配 '+k
}
function initTools(){
 library=readStore('macro-lib')||[];macro=readStore('editor')||macro
 Object.assign(names,{2:'启用档位',173:'鼠标休眠',181:'火力全开',183:'传感器休眠',range:'远距离模式'})
 const labels=['极光白','武士黑','璀璨红','冰川蓝','暗夜灵能版']
 let color=readStore('finish')||0,angle=readStore('angle')??1
 function show(){
 $('photo').src='/assets/p'+(color*2+angle)+'.png'
 document.documentElement.style.setProperty('--preview','url('+ $('photo').src +')');positionPins()
 $('photo').alt='G3M Pro 升级版 · '+labels[color]
 $('colors').innerHTML=['#fff','#282d35','#e24348','#6be4dd','#605991'].map((v,i)=>'<button class="'+(i===color?'chosen':'')+'" aria-label="'+labels[i]+'" title="'+labels[i]+'" aria-pressed="'+(i===color)+'" style="background:'+v+'"></button>').join('')+'<span>'+labels[color]+'</span>'
 $('colors').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{color=i;store('finish',i);show()})
 }
 $('angle').onclick=()=>{angle=1-angle;store('angle',angle);show()};show()
 new ResizeObserver(positionPins).observe($('photo'));$('photo').onload=positionPins
 window.addEventListener('blur',stopRecording)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopRecording()})
}
function devicePanel(p){
 p.innerHTML='<div class="stack"><h2>设备信息</h2><div class="tile stack">'+[['连接方式',live?base.link:'离线'],['鼠标固件',base.firmware||'—'],['接收器固件',base.receiver||'—'],['电池',live?base.battery+'% · '+base.mv+' mV'+(base.charging?' · 充电中':''):'—']].map(([k,v])=>'<div class="row spread"><span class="mut">'+k+'</span><b>'+esc(v)+'</b></div>').join('')+'</div>'+
 timer(173,[6,30,60,90,120,150,180,210])+
 '<div class="item row spread"><div><b>远距离模式</b><p>'+('range' in draft?'增强无线连接范围，会增加功耗。':'连接 2.4G 接收器后读取。')+'</p></div><button role="switch" aria-label="远距离模式" aria-checked="'+!!draft.range+'" class="switch '+(draft.range?'active':'')+'" data-key="range" data-val="'+(draft.range?0:1)+'" '+('range' in draft?'':'disabled')+'></button></div>'+
 '<div class="row flow"><button id="pair" class="btn">配对接收器</button><button class="btn warning" id="reset" '+(live?'':'disabled')+'>恢复出厂设置</button></div><div class="row flow"><a href="https://www.edifier.com/cn/product/support-789.html" target="_blank" rel="noopener">官方说明书 ↗</a><a href="x-apple.systempreferences:com.apple.Mouse-Settings.extension">macOS 鼠标设置 ↗</a></div><p>社区版 · 产品图源自 <a target="_blank" rel="noopener" href="https://www.edifier.com/cn/product/product-789.html">漫步者官网</a>。离线时显示最近读取的固件信息。</p></div>'
 $('pair').onclick=()=>review('重新配对接收器',['可能中断现有连接。只插入一个接收器，切至 2.4G，开始后同时按住左键、中键和右键约 3 秒，等待黄灯快闪。'],'开始配对',()=>sync(false,'pair'))
 $('reset').onclick=()=>review('恢复出厂设置？',['这会清除鼠标设置、按键映射和宏，并丢弃当前草稿。系统将先备份板载数据，原始镜像无法在页面直接还原。'],'继续',()=>review('最后确认',['恢复期间请勿断开连接。'],'清除并重置',()=>sync(true,'reset')))
}
function download(name,obj){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(obj,null,2)],{type:'application/json'}));a.download=name+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
function unpack(b){
 if(b.length!==256)throw Error()
 const values={}
 for(const key of Object.keys(base.values)){
 const k=+key;if(key==='range')continue
 const len=k>=12&&k<=112?4:2
 if(b.slice(k,k+len).reduce((s,v)=>s+v,0)%256!==85)continue
 let n=b[k]
 if(k>=96&&k<=112){if(n===5||n===6)continue;n=JSON.stringify([...b.slice(k,k+3)])}
 else if(k>=44&&k<=64)n='#'+Array.from(b.slice(k,k+3),x=>x.toString(16).padStart(2,'0')).join('')
 else if(k>=12&&k<=32){const f=b[k+2],r=n+256*(f>>6);n=f&3?r*100:r*50+50}
 values[key]=n
 }
 return values
}
function checkedProfile(values){
 if(!values||typeof values!=='object'||Array.isArray(values))throw Error()
 let result={}
 for(const [k,v] of Object.entries(values)){
 if(!Object.hasOwn(base.values,k))continue
 const a=+k
 if(a>=96&&a<=112){const [t,x,y,l,events]=JSON.parse(v);if(![t,x,y].every(Number.isInteger)||![0,1,2,3,4,5,6,7,11].includes(t))throw Error()
 if([5,6].includes(t)&&(!checkEvents(events)||typeof l!=='string'))throw Error()}
 else if(a>=44&&a<=64){if(typeof v!=='string'||safeColor(v)!==v)throw Error()}
 else if(a>=12&&a<=32){if(!valid(v))throw Error()}
 else if(!Number.isInteger(v)||!({0:[1,2,4,8],2:[1,2,3,4,5,6],4:[0,1,2,3,4,5],10:[1,2],169:Array.from({length:20},(_,i)=>i+1),173:[6,30,60,90,120,150,180,210],183:[3,6,12,30,60,90]}[a]||[0,1]).includes(v))throw Error()
 result[k]=v
 }
 if(!Object.keys(result).length||(result[4]??base.values[4])>=(result[2]??base.count))throw Error()
 return result
}
function profileTools(p){
 const exportBtn=document.createElement('button');exportBtn.className='btn';exportBtn.textContent='导出当前配置';exportBtn.onclick=()=>download('G3M-Pro',{model:'G3M-35BB',values:draft})
 p.append(document.createElement('br'),exportBtn)
 p.querySelectorAll('#list .item').forEach((el,i)=>{
 const b=document.createElement('button');b.className='btn';b.textContent='更新'
 b.onclick=()=>review('更新方案？',['用当前草稿覆盖「'+profiles[i].name+'」'],'更新',()=>{profiles[i].values={...draft};store('profiles',profiles);render()})
 el.lastChild.prepend(b)
 const rename=document.createElement('button');rename.className='btn';rename.textContent='改名';rename.onclick=()=>{const value=prompt('方案名称',profiles[i].name)?.trim();if(!value||value.length>32||profiles.some(x=>x.name===value))return;profiles[i].name=value;store('profiles',profiles);render()};el.lastChild.prepend(rename)
 })
}
let selected=0,library=[]
function keysPanel(p){
 requestAnimationFrame(positionPins)
 const addr=96+selected*4,cur=JSON.parse(draft[addr]||'[0,0,0]'),[k,x,y]=cur
 const kind=k===6?'macro':k===5?(cur[4][0][0]===2?'media':'combo'):k===4?'fire':'basic'
 p.innerHTML='<div class="stack"><h2>按键分配</h2><div class="keygrid">'+titles.map((t,i)=>'<button class="btn '+(selected===i?'active':'')+'" '+(draft[96+4*i]?'':'disabled')+'>'+t+'<p>'+esc(describe(draft[96+i*4]))+'</p></button>').join('')+'</div><label class="row spread item">功能类型<select id="kind">'+opts([['basic','鼠标与 DPI'],['combo','键盘组合键'],['media','多媒体'],['fire','连点'],['macro','宏']],kind)+'</select></label><div id="params" class="stack"></div><div class="row flow"><button class="primary" id="assign">分配到'+titles[selected]+'</button><button class="btn" id="restoreKey">还原此键</button></div><p>至少保留一个主键。分配后点击下方「应用到鼠标」才会写入。部分多媒体指令由系统决定是否响应。</p></div>'
 p.querySelectorAll('.keygrid button').forEach((b,i)=>b.onclick=()=>{selected=i;render()})
 const select=(id,arr,v)=>'<select aria-label="'+id+'" id="'+id+'">'+opts(arr,v)+'</select>'
 function show(){
 const t=$('kind').value,area=$('params')
 $('assign').disabled=!draft[addr]
 if(t==='basic')area.innerHTML=select('basic',Object.entries(basic),k+':'+x)
 if(t==='media')area.innerHTML=select('media',Object.entries(media),kind==='media'?cur[4][0][1]:205)
 if(t==='fire')area.innerHTML='<label>次数　<input id="times" type="number" min="0" max="3" value="'+(k===4?y:2)+'">　0 表示连续</label><label>间隔　<input id="interval" type="number" min="10" max="255" value="'+(k===4?x:50)+'">　10–255</label>'
 if(t==='combo'){
 const seq=kind==='combo'?cur[4].filter(e=>e[2]):[],keys=seq.filter(e=>e[0]===1)
 area.innerHTML='<div class="row flow">'+select('modifier',[[0,'无修饰键'],...Object.entries(mods)],seq.find(e=>e[0]===0)?.[1]||0)+' + '+select('keyA',Object.entries(letters),keys[0]?.[1]||4)+' + '+select('keyB',[[0,'可选第二键'],...Object.entries(letters)],keys[1]?.[1]||0)+'</div>'
 }
 if(t==='macro'){
 if(!library.length){area.innerHTML='<p>请先到「宏管理」创建并保存一个宏。</p>'; $('assign').disabled=true;return}
 area.innerHTML=select('pick',library.map((m,i)=>[i,m.name]),library.findIndex(m=>m.name===cur[3]))+select('loop',[[1,'指定次数'],[254,'松开停止'],[253,'再次按下停止'],[255,'任意按键停止']],k===6&&y>250?y:1)+'<label id="repeatLabel">次数　<input id="repeat" type="number" min="1" max="250" value="'+(k===6&&y<=250?y:1)+'"></label>'
 $('loop').onchange=()=>$('repeatLabel').hidden=$('loop').value!='1';$('loop').onchange()
 }
 }
 $('kind').onchange=show;show()
 function assign(args){
 const text=JSON.stringify(args)
 if(!titles.some((_,i)=>JSON.parse(i===selected?text:draft[96+4*i]||'[]').slice(0,2).join()==='1,1'))return message('请先将另一个按键设为主键',true)
 change(addr,text)
 }
 $('restoreKey').disabled=!draft[addr];$('restoreKey').onclick=()=>assign([1,1<<selected,0])
 $('assign').onclick=()=>{
 const val=id=>Number($(id).value),t=$('kind').value
 if(t==='basic')return assign([...$('basic').value.split(':').map(Number),0])
 if(t==='media')return assign([5,0,0,'',[[2,val('media'),1,0],[2,val('media'),0,0]]])
 if(t==='fire'){if(!$('times').checkValidity()||!$('interval').checkValidity()||val('interval')<10)return message('请检查连点参数',true);return assign([4,val('interval'),val('times')])}
 if(t==='combo'){
 if(val('keyA')===val('keyB'))return message('不能重复选择同一按键',true)
 const keys=[[0,val('modifier')],[1,val('keyA')],[1,val('keyB')]].filter(r=>r[1])
 return assign([5,0,0,'',[...keys.map(r=>[...r,1,0]),...keys.reverse().map(r=>[...r,0,0])]])
 }
 const m=library[val('pick')],n=val('loop')===1?val('repeat'):val('loop')
 if(!Number.isInteger(n)||n<1||(val('loop')===1&&n>250))return message('播放次数为 1–250',true)
 assign([6,selected,n,m.name,m.events])
 }
}
let macro={name:'',events:[]},recording=false,lastTime=0
const catalog=[...Object.entries(mods).map(([k,v])=>['0:'+k,v]),...Object.entries(letters).map(([k,v])=>['1:'+k,v]),...titles.map((t,i)=>['4:'+(1<<i),'鼠标 · '+t])]
function checkEvents(es){
 if(!Array.isArray(es)||es.length<2||es.length>70)return false
 const held=new Set()
 for(const row of es){
 if(!Array.isArray(row)||row.length!==4||!row.every(Number.isInteger))return false
 const [t,c,d,ms]=row,k=t+':'+c
 if(ms<0||ms>65535||![0,1].includes(d)||held.has(k)===!!d||!(catalog.some(a=>a[0]===k)||(t===2&&media[c])))return false
 d?held.add(k):held.delete(k)
 }
 return !held.size
}
function stopRecording(){
 if(!recording)return
 recording=false
 for(const ev of ['keydown','keyup'])document.removeEventListener(ev,recordKey,true)
 if($('record')){$('record').textContent='开始录制';$('record').className='btn'}
}
function recordKey(e){
 if(!recording)return
 e.preventDefault();e.stopPropagation()
 if(e.repeat)return
 const mod=['ControlLeft','ShiftLeft','AltLeft','MetaLeft','ControlRight','ShiftRight','AltRight','MetaRight'].indexOf(e.code)
 const code=mod>=0?1<<mod:codes[e.code]
 if(!code)return
 const now=performance.now()
 if(lastTime&&$('auto').checked)macro.events.at(-1)[3]=Math.min(65535,Math.round(now-lastTime))
 lastTime=now
 appendEvents([[mod>=0?0:1,code,Number(e.type==='keydown'),delay()]])
 if(macro.events.length>=70)stopRecording()
}
function delay(){return Math.min(65535,Math.max(0,Math.round(+$('delay').value||0)))}
function appendEvents(rows){
 if(macro.events.length+rows.length>70)return message('最多 70 个事件',true)
 macro.events.push(...rows);drawEvents();$('events').scrollTop=$('events').scrollHeight
}
function drawEvents(){
 store('editor',macro)
 const box=$('events')
 $('len').textContent=macro.events.length+' / 70'
 box.innerHTML=macro.events.map(([t,c,d,ms],i)=>'<div class="event"><small>'+(i+1)+'</small><select aria-label="事件键">'+opts(catalog,t+':'+c)+'</select><select aria-label="动作">'+opts([[1,'按下'],[0,'松开']],d)+'</select><input aria-label="事件延时 ms" type="number" min="0" max="65535" value="'+ms+'"><button title="上移，Shift 置顶">↑</button><button title="下移，Shift 置底">↓</button><button title="删除事件">×</button></div>').join('')||'<p>录制键盘操作，或在上方插入键盘和鼠标事件。</p>'
 ;[...box.children].forEach((el,i)=>{
 if(!macro.events[i])return
 const [key,action,ms,up,down,del]=el.querySelectorAll('select,input,button')
 key.onchange=()=>{macro.events[i].splice(0,2,...key.value.split(':').map(Number));drawEvents()}
 action.onchange=()=>{macro.events[i][2]=+action.value;drawEvents()}
 ms.onchange=()=>{macro.events[i][3]=Math.min(65535,Math.max(0,Math.round(+ms.value)));drawEvents()}
 function move(pos){macro.events.splice(pos,0,macro.events.splice(i,1)[0]);drawEvents()}
 up.onclick=e=>move(e.shiftKey?0:Math.max(0,i-1))
 down.onclick=e=>move(e.shiftKey?macro.events.length:i+1)
 del.onclick=()=>{macro.events.splice(i,1);drawEvents()}
 })
}
function macroPanel(p){
 p.innerHTML='<div class="stack"><div class="row spread"><h2>宏管理</h2><small id="len"></small></div><div class="row flow"><select aria-label="宏库" id="lib"><option value="">选择已保存的宏</option>'+opts(library.map((m,i)=>[i,m.name]),library.findIndex(m=>m.name===macro.name))+'</select><button class="btn" id="new">新建</button><button class="btn" id="rename">改名</button><button class="btn" id="remove">删除</button></div><div class="row flow"><input id="mname" placeholder="宏名称" maxlength="20" aria-label="宏名称"><button class="primary" id="keep">保存宏</button><button class="btn" id="record">开始录制</button></div><div class="tile stack"><div class="row flow"><label><input type="checkbox" id="auto" checked> 录制实际间隔</label><label>默认延时 <input id="delay" type="number" value="50" min="0" max="65535"> ms</label></div><div class="row flow"><select aria-label="插入键" id="insertKey">'+opts(catalog,'1:4')+'</select><select aria-label="插入动作" id="action"><option value="2">单击</option><option value="1">按下</option><option value="0">松开</option></select><button class="btn" id="insert">插入事件</button></div></div><div id="events" class="events"></div><p>延时单位为 ms。按住 Shift 点击上下箭头可置顶或置底。录制只在此页面生效，失焦自动停止。保存后在「按键」中绑定。</p><div class="row flow"><button class="btn" id="clear">清空事件</button><button class="btn" id="importMacro">导入宏</button><input hidden type="file" id="macroFile" accept=".json"><button class="btn" id="exportMacro">导出宏</button></div><div id="board" class="row flow"></div></div>'
 $('mname').value=macro.name;$('mname').oninput=e=>{macro.name=e.target.value;store('editor',macro)}
 drawEvents()
 function edit(m){macro=structuredClone(m);render()}
 $('new').onclick=()=>edit({name:'',events:[]})
 $('lib').onchange=e=>{if(e.target.value!=='')edit(library[+e.target.value])}
 $('record').onclick=()=>{
 if(recording)return stopRecording()
 if(macro.events.length>=70)return message('最多 70 个事件',true)
 $('record').focus();recording=true;lastTime=0
 $('record').textContent='停止录制';$('record').className='btn on'
 for(const ev of ['keydown','keyup'])document.addEventListener(ev,recordKey,true)
 }
 $('insert').onclick=()=>{
 const act=+$('action').value
 appendEvents((act===2?[1,0]:[act]).map(d=>[...$('insertKey').value.split(':').map(Number),d,delay()]))
 }
 $('clear').onclick=()=>review('清空编辑区？',['不会删除已保存的宏。'],'清空',()=>{macro.events=[];drawEvents()})
 const validName=n=>/^[a-zA-Z0-9一-龥 _-]{1,20}$/.test(n)&&n.replace(/[一-龥]/g,'xx').length<=30&&n.trim()
 $('keep').onclick=()=>{
 stopRecording()
 const m=structuredClone(macro);m.name=m.name.trim()
 if(!validName(m.name))return message('请输入有效宏名，最多 20 个字符、30 字节',true)
 if(!checkEvents(m.events))return message('需 2–70 个事件，按下与松开必须配对',true)
 const i=library.findIndex(x=>x.name===m.name)
 const save=()=>{if(i<0)library.push(m);else library[i]=m;if(store('macro-lib',library)){edit(m);message('宏已保存，前往按键页绑定到鼠标')}}
 if(i<0)save();else review('更新同名宏？',['已分配的按键需重新绑定才会更新。'],'更新',save)
 }
 $('rename').onclick=()=>{
 if(!$('lib').value)return message('请先选择一个宏',true)
 const i=+$('lib').value,name=prompt('新名称',library[i].name)?.trim()
 if(!name)return
 if(!validName(name)||library.some(m=>m.name===name))return message('名称重复或无效',true)
 library[i].name=name;store('macro-lib',library);edit(library[i])
 }
 $('remove').onclick=()=>{
 if(!$('lib').value)return message('请先选择一个宏',true)
 const i=+$('lib').value
 review('删除本地宏？',['不影响已绑定到鼠标的宏。'],'删除',()=>{library.splice(i,1);store('macro-lib',library);edit({name:'',events:[]})})
 }
 $('importMacro').onclick=()=>$('macroFile').click()
 $('macroFile').onchange=async e=>{try{
 const file=e.target.files[0];if(file.size>32000)throw Error()
 const m=JSON.parse(await file.text());if(typeof m.name!=='string'||!validName(m.name)||!checkEvents(m.events)||m.events.some(r=>r[0]===2))throw Error()
 edit({name:m.name,events:m.events})
 }catch{message('宏文件格式或事件顺序无效',true)}}
 $('exportMacro').onclick=()=>{if(!checkEvents(macro.events)||!validName(macro.name))return message('请先完成宏名称与事件',true);download(macro.name,macro)}
 titles.forEach((t,i)=>{const [type,,,name,events]=JSON.parse(draft[96+4*i]||'[]')
 if(type===6){const btn=document.createElement('button');btn.className='btn';btn.textContent='提取'+t+'宏';btn.onclick=()=>edit({name,events});$('board').append(btn)}})
}
function removeStage(index){
 if(invalid||draft[2]<2)return
 const count=draft[2],current=draft[4]
 for(let i=index;i<count-1;i++){
 for(const start of [12,44])draft[start+4*i]=draft[start+4*i+4]
 }
 draft[4]=current>index?current-1:Math.min(current,count-2)
 change(2,count-1)
}
function addStage(){
 if(invalid||draft[2]>=6)return
 const n=draft[2],a=12+4*n
 if(!(a in base.values)||!(a+32 in base.values))return message('此档位数据无效，请重新读取',true)
 const used=Array.from({length:n},(_,i)=>draft[12+4*i])
 const next=[400,800,1600,3200,6400,12000,24000].find(v=>!used.includes(v))
 draft[a]=next;draft[a+32]=['#ff0000','#00ff00','#00ff96','#ff6400','#0000ff','#ff00ff','#12afaa'][[400,800,1600,3200,6400,12000,24000].indexOf(next)]
 draft[4]=n;draft[2]=n+1;sortEditedStages();change(2,n+1);$('dpi').select()
}
function positionPins(){
 document.querySelectorAll('.pin').forEach(el=>el.remove())
 if(tab!==2)return
 const box=document.querySelector('.art'),img=$('photo')
 const size=Math.min(img.offsetWidth,img.offsetHeight)
 const points=/p[13579]\.png/.test(img.src)?[[.38,.27],[.56,.22],[.46,.255],[.39,.51],[.36,.409]]:[[.41,.31],[.6,.31],[.5,.30],[.321,.54],[.32,.43]]
 points.forEach(([x,y],i)=>{
 const b=document.createElement('button');b.className='pin'+(i===selected?' active':'')
 b.textContent=i+1;b.title=titles[i];b.setAttribute('aria-label','选择'+titles[i])
 b.style.cssText='left:calc(50% + '+Math.round((x-.5)*size)+'px);top:calc(50% + '+Math.round((y-.5)*size)+'px);translate:-50% -50%'
 b.onclick=()=>{selected=i;render()};box.append(b)
 })
}
let quick=null
async function selectStage(i){
 if((busy&&quick===null&&!reason.includes('切换档位'))||!live||i>=base.count||draft[12+4*i]!==base.values[12+4*i]||draft[2]!==base.count){
 change(4,i);message('草稿档位 · 保存档位修改后生效');return
 }
 quick=i
 if(busy)return
 busy=true
 try{
 while(quick!==null){
 const n=quick;quick=null
 draft[4]=n;reason='正在切换档位…';render()
 if(n!==base.values[4]){
 const data=await post({id:base.id,edits:{4:n}},8000)
 if(data.values[4]!==n)throw Error('档位回读不符')
 base=data;store('last',base)
 }
 store('pending',edits());reason='已切换至 '+base.values[12+4*n]+' DPI'
 }
 }catch(e){
 quick=null;draft[4]=base.values[4];live=false;reason='切换未确认，正在自动同步'
 }finally{busy=false;render()}
}
async function post(body,ms){
 const res=await fetch('/mouse',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(ms)})
 const data=await res.json();if(data.error||data.offline)throw Error(data.error||data.offline)
 return data
}
function startPulse(){
 let tick=0,polling=false,miss=0
 async function pulse(){
 if(polling||busy||document.hidden)return
 polling=true
 const last=base
 try{
 const info=await post({action:'pulse',battery:tick++%6===0},3000)
 if(busy||base!==last)return
 miss=0
 if(info.stage===undefined)return
 const changed=!live||base.values[4]!==info.stage||base.values[0]!==info.rate||base.count!==info.count||!base.id.startsWith(String(info.pid))
 if(changed||tick%18===0){
 const data=await post({},6000)
 if(busy||base!==last)return
 if(!live||data.id!==base.id){
 if($('modal').open&&$('heading').textContent==='确认写入鼠标')$('modal').close()
 const pending=edits()
 base=data
 draft={...base.values,...Object.fromEntries(Object.entries(pending).filter(([k,v])=>k in base.values))}
 if(draft[4]>=draft[2])draft[4]=Math.min(base.values[4],draft[2]-1)
 live=true;reason=Object.keys(edits()).length?'已自动同步 · 保留了未应用的修改':''
 store('last',base);store('pending',edits())
 if(!recording&&!invalid&&[0,2,4].includes(tab)&&!document.activeElement.matches('#dpi:focus,#params input,#params select'))render()
 else {status();if(tab===2)positionPins()}
 return
 }
 }
 if(info.battery!==undefined&&(base.battery!==info.battery||base.charging!==info.charging||base.mv!==info.mv)){
 Object.assign(base,{battery:info.battery,charging:info.charging,mv:info.mv})
 const prev=$('msg').textContent;status();$('msg').textContent=prev
 if(tab===4&&!$('modal').open)render()
 }
 }catch(e){
 if(busy||base!==last)return
 if(++miss<2)return
 const next=(resolvable(e.message)?e.message:'本地服务不可用')+' · 自动重连中'
 if(live||reason!==next){live=false;reason=next;status();if(tab===4&&!$('modal').open)render()}
 }finally{polling=false}
 }
 setInterval(pulse,850);document.addEventListener('visibilitychange',pulse);window.addEventListener('focus',pulse)
}
function dpiOrder(values){
 return Array.from({length:values[2]},(_,i)=>i).sort((a,b)=>(values[12+4*a]??Infinity)-(values[12+4*b]??Infinity)||a-b)
}
function arrangeCards(){
 const bank=document.querySelector('.bank')
 if(!bank)return
 const order=dpiOrder(draft)
 order.forEach((i,pos)=>{
 const pick=bank.querySelector('[data-val="'+i+'"]'),card=pick.parentElement
 if(bank.children[pos]!==card)bank.insertBefore(card,bank.children[pos])
 pick.querySelector('small').lastChild.nodeValue='0'+(pos+1)
 pick.setAttribute('aria-label','档位 '+(pos+1)+'，'+draft[12+4*i]+' DPI')
 const del=card.querySelector('.remove')
 del.title='删除第 '+(pos+1)+' 档';del.setAttribute('aria-label',del.title)
 })
 const label=document.querySelector('.adjust b')
 if(label)label.textContent='档位 0'+(order.indexOf(draft[4])+1)
}
function sortEditedStages(){
 const order=dpiOrder(draft)
 if(order.every((i,j)=>i===j)||order.some(i=>!(12+4*i in draft)||!(44+4*i in draft)))return
 const before={...draft}
 order.forEach((i,j)=>{for(const a of [12,44])draft[a+4*j]=before[a+4*i]})
 draft[4]=order.indexOf(before[4])
}
