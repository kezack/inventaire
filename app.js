{
const $=i=>document.getElementById(i),CLE='inventaire-maison-v1';
const CATS=[['menage','Ménage','spray'],['vaisselle','Vaisselle','plat'],['lessive','Lessive','liq'],['hygiene','Hygiène','gel']];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt()};`);
const norm=s=>String(s??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/œ/g,'oe');
const art=(k,w)=>`<svg viewBox="0 0 120 132" width="${w}" height="${Math.round(w*1.1)}" aria-hidden="true">${(DESSINS[k]||DESSINS.spray)[1]}</svg>`;
const ic=k=>`<svg class="i" aria-hidden="true"><use href="#${k}"/></svg>`;
const chip=(k,n,on)=>`<button type="button" class="chip ${k}" data-c="${k}" aria-pressed="${on}">${n}</button>`;

// Un produit : {id, code, nom, det, cat, des, n}
const propre=x=>({id:String(x.id||nid()),code:String(x.code||'').replace(/\D/g,''),nom:String(x.nom||'').slice(0,90),det:String(x.det||'').slice(0,30),cat:CATS.some(c=>c[0]==x.cat)?x.cat:'menage',des:Object.hasOwn(DESSINS,x.des)?x.des:'spray',n:Math.min(999,Math.max(0,Math.round(+x.n)||0))});
const nid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const lire=()=>{try{const a=JSON.parse(localStorage.getItem(CLE));return Array.isArray(a)?a.filter(x=>x&&x.nom).map(propre):[]}catch{return[]}};
let items=lire(),cat='';
const garder=()=>{try{localStorage.setItem(CLE,JSON.stringify(items))}catch{dire('Impossible d’enregistrer sur ce téléphone.')}};

let minut;
const dire=(t,action,f)=>{clearTimeout(minut);$('toast').textContent=t;if(action){const b=document.createElement('button');b.type='button';b.textContent=action;b.onclick=()=>{$('toast').textContent='';f()};$('toast').append(b)}minut=setTimeout(()=>$('toast').textContent='',6000)};

// Accueil
const dessiner=()=>{
const mots=norm($('q').value).split(/\s+/).filter(Boolean),ordre=k=>CATS.findIndex(c=>c[0]==k);
const vus=items.filter(x=>(!cat||x.cat==cat)&&mots.every(m=>(norm(x.nom+' '+x.det+' '+CATS[ordre(x.cat)][1])+' '+x.code).includes(m))).sort((a,b)=>ordre(a.cat)-ordre(b.cat)||a.nom.localeCompare(b.nom,'fr'));
$('chips').innerHTML=CATS.map(([k,n])=>chip(k,n,k==cat)).join('');
$('list').innerHTML=vus.map(x=>`<li class="${x.cat}${x.n?'':' zero'}" data-id="${esc(x.id)}"><button type="button" class="voir" aria-label="Modifier ${esc(x.nom)}"><span>${art(x.des,92)}</span><span class="txt"><span class="nom">${esc(x.nom)}</span><span class="det">${esc(x.det)}</span></span></button><div class="step"><button type="button" data-d="-1" aria-label="Un de moins : ${esc(x.nom)}">${ic('m')}</button><span class="n">${x.n}</span><button type="button" data-d="1" aria-label="Un de plus : ${esc(x.nom)}">${ic('p')}</button></div></li>`).join('');
$('empty').hidden=items.length>0;$('none').hidden=!items.length||vus.length>0;$('chips').hidden=!items.length};
$('q').addEventListener('input',dessiner);
$('chips').addEventListener('click',e=>{const b=e.target.closest('.chip');if(!b)return;cat=cat==b.dataset.c?'':b.dataset.c;dessiner();$('chips').querySelector(`.${b.dataset.c}`).focus()});
$('list').addEventListener('click',e=>{const li=e.target.closest('li'),x=li&&items.find(i=>i.id==li.dataset.id);if(!x)return;const d=e.target.closest('[data-d]');
if(d){x.n=Math.min(999,Math.max(0,x.n+ +d.dataset.d));garder();li.querySelector('.n').textContent=x.n;li.classList.toggle('zero',!x.n)}else if(e.target.closest('.voir'))ouvrir({...x},'','Enregistrer')});

// Fiche : ajout et modification
let f=null;
const rendre=()=>{$('ff').className=f.cat;$('apercu').innerHTML=art(f.des,100);$('fn').textContent=f.n;$('fcats').innerHTML=CATS.map(([k,n])=>chip(k,n,k==f.cat)).join('');
[...$('fdes').children].forEach(b=>b.setAttribute('aria-pressed',b.dataset.k==f.des))};
$('fdes').innerHTML=Object.entries(DESSINS).map(([k,[n]])=>`<button type="button" data-k="${k}" aria-label="${n}">${art(k,44)}</button>`).join('');
const haut=()=>{const t=$('fnom');t.style.height='auto';t.style.height=t.scrollHeight+4+'px'};
const ouvrir=(x,info,bouton,manque)=>{f=x;f.libre=!!manque;$('fnom').value=x.nom;$('fdet').value=x.det;$('fnom').classList.remove('err');$('info').textContent=info;$('info').className=manque?'non':'';$('ok').textContent=bouton;$('suppr').hidden=!items.some(i=>i.id==x.id);rendre();if(!$('fiche').open)$('fiche').showModal();haut();$('fiche').scrollTop=0;
if(manque)$('fnom').focus();else document.activeElement?.blur();$('fdes').querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'center'})};
$('fcats').addEventListener('click',e=>{const b=e.target.closest('.chip');if(!b)return;const avant=CATS.find(c=>c[0]==f.cat);f.cat=b.dataset.c;f.libre=false;if(f.des==avant[2])f.des=CATS.find(c=>c[0]==f.cat)[2];rendre();$('fcats').querySelector(`.${f.cat}`).focus()});
$('fdes').addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(b){f.des=b.dataset.k;f.libre=false;rendre()}});
$('fnom').addEventListener('input',()=>{haut();$('fnom').classList.remove('err');if(f.libre){Object.assign(f,deviner($('fnom').value));rendre()}});
$('fnom').addEventListener('keydown',e=>{if(e.key=='Enter'){e.preventDefault();e.target.blur()}});
const pas=d=>()=>{f.n=Math.min(999,Math.max(0,f.n+d));$('fn').textContent=f.n};
$('moins').onclick=pas(-1);$('pl').onclick=pas(1);
$('ff').addEventListener('submit',e=>{e.preventDefault();const nom=$('fnom').value.replace(/\s+/g,' ').trim();
if(!nom){$('fnom').classList.add('err');$('info').className='non';$('info').textContent='Donne un nom au produit.';$('fnom').focus();return}
const x=propre({...f,nom,det:$('fdet').value.trim()}),i=items.findIndex(y=>y.id==x.id);if(i<0)items.push(x);else items[i]=x;
garder();$('q').value='';cat='';$('fiche').close();if($('scan').open)$('scan').close();dessiner();dire(i<0?`${x.nom} ajouté.`:`${x.nom} enregistré.`);navigator.storage?.persist?.().catch(()=>{})});
$('suppr').onclick=()=>{const x=items.find(i=>i.id==f.id);items=items.filter(i=>i!=x);garder();$('fiche').close();if($('scan').open)$('scan').close();dessiner();dire(`${x.nom} supprimé.`,'Annuler',()=>{items.push(x);garder();dessiner()})};
document.addEventListener('click',e=>{const b=e.target.closest('[data-close]');if(b)$(b.dataset.close).close()});

// Catégorie et dessin d'après les mots du produit
const REGLES=[[/eponge|sponge/,'vaisselle','eponge'],[/(tablette|pastille|capsule|tablet).*(vaisselle|dish)|lave.?vaisselle|dishwasher/,'vaisselle','tab'],[/vaisselle|dishwash|washing.up/,'vaisselle','plat'],
[/adoucissant|assouplissant|softener/,'lessive','adou'],[/detachant|stain/,'lessive','tache'],[/lessive|laundry|detergent|linge/,'lessive','liq'],
[/shampo|apres.shampo/,'hygiene','sham'],[/savon|soap/,'hygiene','savon'],[/douche|shower|dentifrice|toothpaste|deodorant|bain|creme|beaute|rasage|corps/,'hygiene','gel'],
[/\bwc\b|toilet|canard/,'menage','wc'],[/\bsols?\b|floor|javel|bleach|vinaigre/,'menage','sol']];
const deviner=(t,type)=>{const s=norm(t).replace(/[-_:]/g,' '),r=REGLES.find(r=>r[0].test(s));return r?{cat:r[1],des:r[2]}:type=='beauty'?{cat:'hygiene',des:'gel'}:{cat:'menage',des:'spray'}};

// Nom du produit : bases ouvertes Open Food Facts, Open Products Facts et Open Beauty Facts
const CHAMPS='fields=product_name,product_name_fr,generic_name_fr,brands,quantity,product_type,categories_tags&lc=fr';
const demander=async u=>{const r=await fetch(u,{signal:AbortSignal.timeout(8000)});if(r.status==404)return null;if(!r.ok)throw Error(r.status);const p=(await r.json()).product;
const nom=p&&(p.product_name_fr||p.product_name||p.generic_name_fr);
const marque=String([].concat(p.brands||[])[0]||'').split(',')[0].replace(/^(none|unknown|inconnu)$/i,'').trim(),base=nom||marque;if(!base)return null;
return{nom:marque&&!norm(base).includes(norm(marque))?`${base} ${marque}`:base,det:(p.quantity||'').replace(/\s+e\s*$|\s*℮/i,''),...deviner(`${base} ${(p.categories_tags||[]).join(' ')}`,p.product_type)}};
const chercher=async code=>{let panne=0;for(const u of[`https://world.openfoodfacts.org/api/v3/product/${code}?product_type=all&${CHAMPS}`,`https://world.openproductsfacts.org/api/v2/product/${code}?${CHAMPS}`,`https://world.openbeautyfacts.org/api/v2/product/${code}?${CHAMPS}`]){try{const p=await demander(u);if(p)return p}catch{panne++}}return panne==3?'panne':null};

// Scan
let flux=null,tour=0,lecteur=null,occupe=false;
const etat=t=>$('etat').textContent=t;
const lit=()=>{if(!lecteur){BarcodeDetectionAPI.prepareZXingModule({overrides:{locateFile:(p,pre)=>p.endsWith('.wasm')?new URL('scan/zxing_reader.wasm',document.baseURI).href:pre+p}});lecteur=new BarcodeDetectionAPI.BarcodeDetector({formats:['ean_13','ean_8','upc_a','upc_e']})}return lecteur};
const eteindre=()=>{tour++;flux?.getTracks().forEach(t=>t.stop());flux=null};
const allumer=async()=>{eteindre();const moi=tour;occupe=false;etat('');
if(!navigator.mediaDevices?.getUserMedia){etat('Pas de caméra ici. Tape le code ou prends une photo.');return}
try{const s=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080}}});
if(moi!=tour){s.getTracks().forEach(t=>t.stop());return}flux=s;$('v').srcObject=s;await $('v').play()}
catch(e){if(moi==tour)etat(e.name=='NotAllowedError'?'La caméra est refusée. Autorise-la dans les réglages, ou tape le code.':'La caméra ne démarre pas. Tape le code ou prends une photo.');return}
let avant='';const c=document.createElement('canvas'),x=c.getContext('2d',{willReadFrequently:true});
while(moi==tour){const v=$('v');if(v.readyState>1&&!occupe&&v.videoWidth){
// Partie centrale de l'image, un peu plus large que le cadre
const k=Math.max(v.clientWidth/v.videoWidth,v.clientHeight/v.videoHeight)||1,w=Math.min(v.videoWidth,v.clientWidth/k),h=Math.min(v.videoHeight,w*.8),z=Math.min(1,1100/w);
c.width=w*z;c.height=h*z;x.drawImage(v,(v.videoWidth-w)/2,(v.videoHeight-h)/2,w,h,0,0,c.width,c.height);
try{const r=await lit().detect(c);const t=r[0]?.rawValue||'';if(t&&t==avant&&moi==tour&&!occupe)trouver(t);avant=t}catch{etat('Le lecteur ne démarre pas. Vérifie la connexion, ou tape le code.')}}
await new Promise(r=>setTimeout(r,120))}};
const sans0=c=>c.replace(/^0+/,'');
const trouver=async code=>{if(occupe)return;occupe=true;navigator.vibrate?.(60);$('v').pause();
const deja=items.find(x=>x.code&&sans0(x.code)==sans0(code));
if(deja){ouvrir({...deja,n:deja.n+1},`Déjà dans l’inventaire. Tu en avais ${deja.n}.`,'Enregistrer');return}
const moi=tour;etat('Je cherche le nom du produit…');const p=await chercher(code);if(moi!=tour||!$('scan').open)return;etat('');const neuf={id:nid(),code,n:1};
if(p&&p!='panne')ouvrir({...neuf,...p},'Produit trouvé','Ajouter à l’inventaire');
else ouvrir({...neuf,nom:'',det:'',cat:'menage',des:'spray'},p=='panne'?'Pas de connexion. Écris son nom.':'Code inconnu. Écris son nom.','Ajouter à l’inventaire',true)};
$('plus').onclick=()=>{$('code').value='';$('scan').showModal();allumer()};
$('scan').addEventListener('close',eteindre);
$('fiche').addEventListener('close',()=>{if($('scan').open){occupe=false;etat('');if(flux)$('v').play().catch(()=>{});else allumer()}});
$('fcode').addEventListener('submit',e=>{e.preventDefault();const c=$('code').value.replace(/\D/g,'');if(c.length<8){etat('Le code fait 8 à 13 chiffres.');return}$('code').blur();trouver(c)});
$('sans').onclick=()=>{occupe=true;ouvrir({id:nid(),code:'',nom:'',det:'',cat:'menage',des:'spray',n:1},'','Ajouter à l’inventaire',true)};
$('photo').addEventListener('change',async e=>{const p=e.target.files[0];e.target.value='';if(!p)return;etat('Je lis la photo…');try{const r=await lit().detect(p);if(r[0])trouver(r[0].rawValue);else etat('Pas de code lisible sur la photo. Rapproche-toi du code.')}catch{etat('Cette photo ne se lit pas. Tape le code.')}});
document.addEventListener('visibilitychange',()=>{if(!$('scan').open)return;if(document.hidden)eteindre();else if(!$('fiche').open)allumer()});

// Sauvegarde
$('exp').onclick=()=>{const d=new Date(),j=[d.getFullYear(),d.getMonth()+1,d.getDate()].map(n=>String(n).padStart(2,'0')).join('-'),a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(items,null,1)],{type:'application/json'}));a.download=`inventaire-${j}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)};
$('imp').addEventListener('change',async e=>{const p=e.target.files[0];e.target.value='';if(!p)return;try{const a=JSON.parse(await p.text());if(!Array.isArray(a))throw 0;const neuf=a.filter(x=>x&&x.nom).map(propre);if(!neuf.length)throw 0;const avant=items;items=neuf;garder();dessiner();dire(`${neuf.length} produits restaurés.`,'Annuler',()=>{items=avant;garder();dessiner()})}catch{dire('Ce fichier n’est pas une copie de l’inventaire.')}});
addEventListener('storage',e=>{if(e.key==CLE){items=lire();dessiner()}});
$('hero').innerHTML=art('spray',74)+art('gel',62)+art('plat',70);dessiner();
}
