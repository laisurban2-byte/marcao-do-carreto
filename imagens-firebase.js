import {db} from './firebase-base.js';
import {doc,setDoc,serverTimestamp} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';
export async function compactar(f){
 if(!f||!['image/jpeg','image/png','image/webp'].includes(f.type)||f.size>15*1024*1024)throw Error('Escolha JPG, PNG ou WebP de até 15 MB.');
 const url=URL.createObjectURL(f);try{const im=new Image();im.src=url;await im.decode();const c=document.createElement('canvas');for(const max of [1600,1200,900,650]){const r=Math.min(1,max/Math.max(im.width,im.height));c.width=Math.max(1,Math.round(im.width*r));c.height=Math.max(1,Math.round(im.height*r));const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(im,0,0,c.width,c.height);for(const q of [.85,.65,.45]){const data=c.toDataURL('image/jpeg',q);if(data.length<=600000)return data;}}throw Error('Imagem muito grande.');}finally{URL.revokeObjectURL(url);}
}
export async function enviar(id,slot,data){await setDoc(doc(db,'pedidos',id,'anexos',slot),{imagem:data,criado:serverTimestamp()});}
