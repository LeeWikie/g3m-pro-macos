import '@material/web/switch/switch.js'
import '@material/web/slider/slider.js'
import '@material/web/ripple/ripple.js'
import {mdiMouseOutline,mdiTuneVariant,mdiKeyboardOutline,mdiCogOutline,mdiFolderOutline,mdiHelpCircleOutline,mdiCheck,mdiRotate3dVariant} from '@mdi/js'
function icon(path){
 return '<svg aria-hidden="true" class="symbol" viewBox="0 0 24 24"><path fill="currentColor" d="'+path+'"/></svg>'
}
const symbols=[mdiMouseOutline,mdiTuneVariant,mdiKeyboardOutline,mdiCogOutline]
document.querySelectorAll('nav button').forEach((b,i)=>b.insertAdjacentHTML('afterbegin',icon(symbols[i])))
document.querySelector('#profiles').insertAdjacentHTML('afterbegin',icon(mdiFolderOutline))
document.querySelector('#help').innerHTML=icon(mdiHelpCircleOutline)
document.querySelector('#angle').innerHTML=icon(mdiRotate3dVariant)
window.materialize=()=>{
 document.querySelectorAll('button.switch').forEach(b=>{
 const sw=document.createElement('md-switch')
 sw.selected=b.getAttribute('aria-checked')==='true'
 sw.disabled=b.disabled
 sw.setAttribute('aria-label',b.getAttribute('aria-label'))
 sw.dataset.key=b.dataset.key
 sw.dataset.val=b.dataset.val
 sw.showOnlySelectedIcon=true
 b.replaceWith(sw)
 })
 document.querySelectorAll('.group button.active').forEach(b=>b.insertAdjacentHTML('afterbegin',icon(mdiCheck)))
 document.querySelectorAll('nav button, .btn,.primary,.group button,.pick,.icon').forEach(b=>{
 if(!b.querySelector('md-ripple'))b.append(document.createElement('md-ripple'))
 })
}
