{
const $=i=>document.getElementById(i),CLE='inventaire-maison-v1',CLEC='inventaire-maison-categories',JOUR=864e5;
// Catégories : [clé, nom, dessin par défaut, couleur]. Les catégories ajoutées sont enregistrées à part.
const BASE=[['menage','Ménage','spray','menage'],['vaisselle','Vaisselle','plat','vaisselle'],['lessive','Lessive','liq','lessive'],['hygiene','Hygiène','gel','hygiene'],['bebe','Bébé','lait','bebe'],['boisson','Boissons','eau','boisson']];
const COUL=[['c1','Vert d’eau'],['c2','Corail'],['c3','Sable'],['c4','Tilleul'],['c5','Turquoise']];
const json=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}};
const propresCats=a=>(Array.isArray(a)?a:[]).filter(c=>c&&/^x[a-z0-9]+$/.test(c.k)&&c.n).map(c=>({k:c.k,n:String(c.n).slice(0,18),c:COUL.some(x=>x[0]==c.c)?c.c:'c1'}));
let perso=propresCats(json(CLEC));
const cats=()=>[...BASE,...perso.map(c=>[c.k,c.n,'spray',c.c])];
// Lait et Eaux ont été deux catégories à part avant d'être réunies dans Boissons
const ANCIENNES={lait:'boisson',eau:'boisson'};
const laCat=k=>cats().find(c=>c[0]==k)||BASE[0];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt()};`);
const norm=s=>String(s??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/œ/g,'oe');
const art=(k,w)=>`<svg viewBox="0 0 120 132" width="${w}" height="${Math.round(w*1.1)}" aria-hidden="true">${(DESSINS[k]||DESSINS.spray)[1]}</svg>`;
// Photo : adresse d'une base Open Food Facts, ou photo prise avec le téléphone ; '' = aucune, null = pas encore cherchée
const okPhoto=u=>typeof u=='string'&&(/^https:\/\/images\.open(food|products|beauty|petfood)facts\.org\/[\w./%-]+$/.test(u)||(u.length<150000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(u)));
const vue=(x,w)=>x.im&&!x.nd?`<img class="ph${x.im[0]=='d'?' moi':''}" src="${esc(x.im)}" alt="" data-des="${x.des}" data-w="${w}">`:art(x.des,w);
document.addEventListener('error',e=>{const i=e.target;if(i.matches?.('img.ph'))i.outerHTML=art(i.dataset.des,+i.dataset.w)},true);
const ic=k=>`<svg class="i" aria-hidden="true"><use href="#${k}"/></svg>`;
const chip=(k,n,on)=>`<button type="button" class="chip ${laCat(k)[3]}" data-c="${k}" aria-pressed="${on}">${esc(n)}</button>`;

// Un produit : {id, code, nom, det, cat, des, n, s, j, t, o, h}
// s : minimum à garder ; j : durée choisie en jours, 0 pour la calculer ; t : date de départ de cette durée ;
// o : début du produit en cours, 0 si inconnu ; h : produits finis, [date, durée ou -1 si inconnue]
const borne=(v,max=999)=>Math.min(max,Math.max(0,Math.round(+v)||0));
const propre=x=>({id:String(x.id||nid()),code:String(x.code||'').replace(/\D/g,''),nom:String(x.nom||'').slice(0,90),det:String(x.det||'').slice(0,30),cat:laCat(ANCIENNES[x.cat]||x.cat)[0],des:Object.hasOwn(DESSINS,x.des)?x.des:'spray',n:borne(x.n),
im:okPhoto(x.im)?x.im:x.im===''?'':null,nd:!!x.nd,
s:x.s==null?1:borne(x.s,99),j:borne(x.j),t:+x.t||Date.now(),o:+x.o||0,h:(Array.isArray(x.h)?x.h:[]).filter(v=>Array.isArray(v)&&v.every(Number.isFinite)&&v.length==2).slice(-20)});
const nid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const nets=a=>(Array.isArray(a)?a:[]).filter(x=>x&&x.nom).map(propre);
// Une catégorie « Boissons » déjà créée à la main rejoint celle de l'app
const rejoindre=a=>{for(const c of[...perso]){if(/^boissons?$/.test(norm(c.n).trim())){perso=perso.filter(x=>x!=c);a=a.map(x=>x?.cat==c.k?{...x,cat:'boisson'}:x)}}return a};
const charger=a=>nets(rejoindre(Array.isArray(a)?a:[]));
let items=charger(json(CLE)).filter(x=>x.n||x.s),cat='';
const garder=()=>{try{localStorage.setItem(CLE,JSON.stringify(items));localStorage.setItem(CLEC,JSON.stringify(perso))}catch{dire('Impossible d’enregistrer sur ce téléphone.')}};

// Quantités : chaque « moins » note combien de temps le produit a duré.
// Avec les boutons, un plus et un moins à moins d'une minute s'annulent : c'est une correction.
const ajouts=new Map();
const bouge=(x,d,corrige=true)=>{const la=Date.now(),recent=t=>corrige&&la-t<60000;
for(;d<0&&x.n>0;d++){x.n--;const a=ajouts.get(x.id)||[];if(recent(a.at(-1)?.t)){x.o=a.pop().o;continue}x.h=[...x.h,[la,x.o?la-x.o:-1]].slice(-20);x.o=x.n?la:0}
for(;d>0&&x.n<999;d--){x.n++;const f=x.h.at(-1);if(f&&recent(f[0])){x.h=x.h.slice(0,-1);x.o=f[1]<0?0:f[0]-f[1];continue}const a=ajouts.get(x.id)||[];a.push({t:la,o:x.o});ajouts.set(x.id,a);if(x.n==1){x.o=la;x.t=la}}};
// Durée d'un produit : la durée choisie, sinon la moyenne d'au moins deux produits finis
const appris=x=>{const d=x.h.map(v=>v[1]).filter(v=>v>=0),s=d.reduce((a,b)=>a+b,0);return d.length>1&&s>=2*JOUR?{m:s/d.length,s,nb:d.length}:null};
const reste=x=>{const a=x.j?null:appris(x);if(!x.n||!(x.j||a))return null;const e=Date.now()-(x.o||x.t);let m=x.j?x.j*JOUR:a.m;if(a&&e>m)m=(a.s+e)/(a.nb+1);return Math.max(0,x.n*m-e)};
const duree=ms=>{const j=Math.max(1,Math.round(ms/JOUR));return j<14?`${j} jour${j>1?'s':''}`:j<60?`${Math.round(j/7)} semaines`:`${Math.round(j/30.4)} mois`};
const manque=x=>x.s>x.n?x.s-x.n:0;
const bientot=x=>{const r=reste(x);return x.s>0&&r!=null&&r<=7*JOUR};
const racheter=x=>manque(x)>0||bientot(x);
const detail=x=>{const r=reste(x),a=manque(x)?`à racheter : ${manque(x)}`:bientot(x)?(r<JOUR?'sûrement bientôt fini':`fini dans ${duree(r)}`):'';
return[x.det&&esc(x.det),a?`<span class="alerte">${a}</span>`:r!=null?`reste ${duree(r)}`:''].filter(Boolean).join(' · ')};

let minut;
const dire=(t,action,f)=>{clearTimeout(minut);$('toast').textContent=t;if(action){const b=document.createElement('button');b.type='button';b.textContent=action;b.onclick=()=>{$('toast').textContent='';f()};$('toast').append(b)}minut=setTimeout(()=>$('toast').textContent='',6000)};

// Accueil
const puces=()=>{const n=items.filter(racheter).length,g=$('chips').scrollLeft;$('chips').innerHTML=`<button type="button" class="chip rach" data-c="rach" aria-pressed="${cat=='rach'}">À racheter ${n}</button>`+cats().map(([k,n])=>chip(k,n,k==cat)).join('')+'<button type="button" class="chip neuf" data-c="neuf">+ Catégorie</button>';$('chips').scrollLeft=g};
const pasDe=(x,d)=>`<button type="button" data-d="${d}" aria-label="Un de ${d<0?'moins':'plus'} : ${esc(x.nom)}">${ic(d<0?'m':'p')}</button>`;
const etapes=x=>`<div class="step">${pasDe(x,-1)}<span class="n">${x.n}</span>${pasDe(x,1)}</div>`;
const dessiner=()=>{
const mots=norm($('q').value).split(/\s+/).filter(Boolean),ordre=k=>cats().findIndex(c=>c[0]==k);
const vus=items.filter(x=>(!cat||(cat=='rach'?racheter(x):x.cat==cat))&&(x.n||cat=='rach'||mots.length)&&mots.every(m=>(norm(x.nom+' '+x.det+' '+laCat(x.cat)[1])+' '+x.code).includes(m))).sort((a,b)=>ordre(a.cat)-ordre(b.cat)||a.nom.localeCompare(b.nom,'fr'));
puces();
$('list').innerHTML=vus.map(x=>`<li class="${laCat(x.cat)[3]}${x.n?'':' zero'}" data-id="${esc(x.id)}"><button type="button" class="voir" aria-label="Modifier ${esc(x.nom)}"><span>${vue(x,40)}</span><span class="txt"><span class="nom">${esc(x.nom)}</span><span class="det">${detail(x)}</span></span></button>${etapes(x)}</li>`).join('');
$('empty').hidden=items.length>0||!!cat;$('none').hidden=vus.length>0||!$('empty').hidden;$('none').firstChild.textContent=cat=='rach'&&!mots.length?'Rien à racheter pour l’instant.':!cat&&!mots.length?'Tout est fini. Regarde dans « À racheter ».':'Aucun produit trouvé.';$('modcat').hidden=!perso.some(c=>c.k==cat)};
$('q').addEventListener('input',dessiner);
$('chips').addEventListener('click',e=>{const b=e.target.closest('.chip');if(!b)return;const k=b.dataset.c;if(k=='neuf'){ouvrirCat();return}cat=cat==k?'':k;dessiner();$('chips').querySelector(`[data-c="${k}"]`).focus()});
// La ligne reste en place même si le produit n'est plus à racheter, pour ne pas décaler le doigt
$('list').addEventListener('click',e=>{const li=e.target.closest('li'),x=li&&items.find(i=>i.id==li.dataset.id);if(!x)return;const d=e.target.closest('[data-d]');
if(d){bouge(x,+d.dataset.d);garder();li.querySelector('.n').textContent=x.n;li.querySelector('.det').innerHTML=detail(x);li.classList.toggle('zero',!x.n);puces()}else if(e.target.closest('.voir'))ouvrir({...x},'','Enregistrer')});

// Catégories ajoutées
let ec=null,versFiche=false;
const couleurs=()=>$('coul').innerHTML=COUL.map(([k,n])=>`<button type="button" class="${k}" data-k="${k}" aria-label="${n}" aria-pressed="${k==ec.c}"></button>`).join('');
const ouvrirCat=(c,fiche=false)=>{versFiche=fiche;ec=c?{...c}:{k:'x'+nid(),n:'',c:COUL[perso.length%COUL.length][0]};$('tcat').textContent=c?'Modifier la catégorie':'Nouvelle catégorie';$('ncat').value=ec.n;$('ecat').textContent='';$('scat').hidden=!c;couleurs();$('dcat').showModal();if(!c)$('ncat').focus()};
$('ncat').addEventListener('input',()=>$('ecat').textContent='');
$('modcat').onclick=()=>ouvrirCat(perso.find(c=>c.k==cat));
$('coul').addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(b){ec.c=b.dataset.k;couleurs();$('coul').querySelector(`.${ec.c}`).focus()}});
$('fcat').addEventListener('submit',e=>{e.preventDefault();const n=$('ncat').value.replace(/\s+/g,' ').trim();
if(!n||cats().some(c=>c[0]!=ec.k&&norm(c[1])==norm(n))){$('ecat').textContent=n?'Cette catégorie existe déjà.':'Donne un nom à la catégorie.';$('ncat').focus();return}
ec.n=n;const i=perso.findIndex(c=>c.k==ec.k);if(i<0)perso.push(ec);else perso[i]=ec;garder();$('dcat').close();if(versFiche){f.cat=ec.k;f.libre=false;rendre()}else cat=ec.k;dessiner();if(!versFiche)$('chips').querySelector(`[data-c="${ec.k}"]`).scrollIntoView({block:'nearest',inline:'center'})});
$('scat').onclick=()=>{const i=perso.findIndex(c=>c.k==ec.k),c=perso[i],dedans=items.filter(x=>x.cat==c.k);perso.splice(i,1);dedans.forEach(x=>x.cat='menage');cat='';garder();$('dcat').close();dessiner();
dire(`${c.n} supprimée.${dedans.length?' Ses produits sont dans Ménage.':''}`,'Annuler',()=>{perso.splice(i,0,c);dedans.forEach(x=>x.cat=c.k);garder();dessiner()})};

document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!document.querySelector('dialog[open]'))dessiner()});

// Fiche : ajout et modification
let f=null;
const rendre=()=>{$('ff').className=laCat(f.cat)[3];$('fs').textContent=f.s;$('apercu').innerHTML=vue(f,100);$('tphoto').textContent=f.im?'Changer la photo':'Prendre une photo';$('fn').textContent=f.n;$('fcats').innerHTML=cats().map(([k,n])=>chip(k,n,k==f.cat)).join('')+'<button type="button" class="chip neuf" data-c="neuf">+ Catégorie</button>';
const v=$('fdes').firstElementChild;v.hidden=!f.im;if(f.im)v.innerHTML=vue({...f,nd:false},44);[...$('fdes').children].forEach(b=>b.setAttribute('aria-pressed',b.dataset.k=='photo'?!!f.im&&!f.nd:b.dataset.k==f.des&&(!f.im||f.nd)))};
$('fdes').innerHTML='<button type="button" data-k="photo" aria-label="Photo"></button>'+Object.entries(DESSINS).map(([k,[n]])=>`<button type="button" data-k="${k}" aria-label="${n}">${art(k,44)}</button>`).join('');
const haut=()=>{const t=$('fnom');t.style.height='auto';t.style.height=t.scrollHeight+4+'px'};
// À 0, « Enregistrer » enlève le produit. S'il était déjà à 0, il attend dans « À racheter » : il s'enlève quand le minimum passe à 0.
let depart=null;
const enleve=()=>depart!=null&&!f.n&&(depart>0||!f.s);
const bouton=()=>{$('ok').textContent=enleve()?'Supprimer':f.bouton;$('aide').textContent=enleve()?'À 0, le produit est supprimé de l’inventaire.':depart===0&&!f.n?'Mets le minimum à 0 pour le supprimer.':''};
const DUREES=[[0,'Calcul auto'],[7,'1 semaine'],[14,'2 semaines'],[21,'3 semaines'],[30,'1 mois'],[45,'6 semaines'],[60,'2 mois'],[90,'3 mois'],[180,'6 mois'],[365,'1 an']];
$('fj').innerHTML=DUREES.map(([v,n])=>`<option value="${v}">${n}</option>`).join('');
const dureeInfo=()=>{const a=appris(f);$('appris').textContent=+$('fj').value?'':a?`D’après tes habitudes, un produit dure environ ${duree(a.m)}.`:'L’app l’apprendra après quelques produits finis.'};
$('fj').addEventListener('change',dureeInfo);
const ouvrir=(x,info,action,manque)=>{f=propre(x);x=f;f.libre=!!manque;$('fj').value=DUREES.some(d=>d[0]==f.j)?f.j:0;dureeInfo();$('fnom').value=x.nom;$('fdet').value=x.det;$('fnom').classList.remove('err');$('info').textContent=info;$('info').className=manque?'non':'';f.bouton=action;depart=items.find(i=>i.id==x.id)?.n??null;bouton();rendre();if(!$('fiche').open)$('fiche').showModal();haut();$('fiche').scrollTop=0;
if(manque)$('fnom').focus();else document.activeElement?.blur();$('fdes').querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'center'})};
$('fcats').addEventListener('click',e=>{const b=e.target.closest('.chip');if(!b)return;if(b.dataset.c=='neuf'){ouvrirCat(null,true);return}const avant=laCat(f.cat);f.cat=b.dataset.c;f.libre=false;if(f.des==avant[2])f.des=laCat(f.cat)[2];rendre();$('fcats').querySelector(`[data-c="${f.cat}"]`).focus()});
$('fdes').addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(!b)return;if(b.dataset.k=='photo')f.nd=false;else{f.des=b.dataset.k;f.nd=true;f.libre=false}rendre()});
// Photo prise avec le téléphone, réduite pour tenir dans la mémoire du navigateur
$('fphoto').addEventListener('change',async e=>{const p=e.target.files[0],pour=f;e.target.value='';if(!p)return;const u=URL.createObjectURL(p);
try{const i=new Image();i.src=u;await i.decode();const c=document.createElement('canvas'),k=Math.min(1,300/Math.max(i.naturalWidth,i.naturalHeight));c.width=Math.max(1,i.naturalWidth*k);c.height=Math.max(1,i.naturalHeight*k);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(i,0,0,c.width,c.height);const d=c.toDataURL('image/jpeg',.72);
if(!okPhoto(d))throw 0;pour.im=d;pour.nd=false;if(f==pour&&$('fiche').open)rendre()}catch{$('info').className='non';$('info').textContent='Cette photo ne se lit pas.'}finally{URL.revokeObjectURL(u)}});
$('fnom').addEventListener('input',()=>{haut();$('fnom').classList.remove('err');if(f.libre){Object.assign(f,deviner($('fnom').value));rendre()}});
$('fnom').addEventListener('keydown',e=>{if(e.key=='Enter'){e.preventDefault();e.target.blur()}});
const pas=d=>()=>{f.n=Math.min(999,Math.max(0,f.n+d));$('fn').textContent=f.n;bouton()};
const pasS=d=>()=>{f.s=borne(f.s+d,99);$('fs').textContent=f.s;bouton()};$('smoins').onclick=pasS(-1);$('spl').onclick=pasS(1);
$('moins').onclick=pas(-1);$('pl').onclick=pas(1);
$('ff').addEventListener('submit',e=>{e.preventDefault();if(enleve()){supprimer();return}const nom=$('fnom').value.replace(/\s+/g,' ').trim();
if(!nom){$('fnom').classList.add('err');$('info').className='non';$('info').textContent='Donne un nom au produit.';$('fnom').focus();return}
const j=+$('fj').value,i=items.findIndex(y=>y.id==f.id),vieux=items[i];
// La quantité passe par bouge() pour que les produits finis comptent dans l'estimation
const x=propre({...f,...(vieux?{n:vieux.n,o:vieux.o,h:vieux.h}:{}),nom,det:$('fdet').value.trim(),j,t:j!=f.j?Date.now():f.t});
if(vieux){bouge(x,f.n-vieux.n);items[i]=x}else items.push(x);
garder();$('q').value='';cat='';if($('scan').open)montrer(x,'Ajouté');$('fiche').close();dessiner();if(!$('scan').open)dire(vieux?`${x.nom} enregistré.`:`${x.nom} ajouté.`);navigator.storage?.persist?.().catch(()=>{})});
const supprimer=()=>{const x=items.find(i=>i.id==f.id);items=items.filter(i=>i!=x);garder();$('fiche').close();dessiner();dire(`${x.nom} supprimé.`,'Annuler',()=>{items.push(x);garder();dessiner()})};
document.addEventListener('click',e=>{const b=e.target.closest('[data-close]');if(b)$(b.dataset.close).close()});

// Catégorie et dessin d'après les mots du produit
const REGLES=[[/\bcouches?\b|couches.culottes|diaper|nappies|pampers/,'bebe','couche'],[/(lingette|wipes?).*(bebe|baby)|(bebe|baby).*(lingette|wipes?)/,'bebe','lingette'],[/lingette|\bwipes?\b/,'menage','lingette'],[/infantile|infant|nourrisson|lait.*(croissance|bebe|\bage\b)|baby.milk|(1er|2e|2eme|3e|3eme) age/,'bebe','lait'],
[/eponge|sponge/,'vaisselle','eponge'],[/(tablette|pastille|capsule|tablet).*(vaisselle|dish)|lave.?vaisselle|dishwasher/,'vaisselle','tab'],[/vaisselle|dishwash|washing.up/,'vaisselle','plat'],
[/adoucissant|assouplissant|softener/,'lessive','adou'],[/detachant|stain/,'lessive','tache'],[/lessive|laundry|detergent|linge/,'lessive','liq'],
[/\bbebes?\b|\bbaby\b|liniment/,'bebe','gel'],[/shampo|apres.shampo/,'hygiene','sham'],[/savon|soap/,'hygiene','savon'],[/douche|shower|dentifrice|toothpaste|deodorant|bain|\bcremes?\b|beaute|rasage|corps|corporel|micellaire|demaquill|eau de toilette/,'hygiene','gel'],
[/\bwc\b|toilet|canard/,'menage','wc'],[/\bsols?\b|floor|javel|bleach|vinaigre/,'menage','sol']];
const LIQUIDES=[[/\blaits?\b|\bmilks?\b/,'boisson','brique'],[/\beaux?\b|\bwaters?\b/,'boisson','eau'],[/boisson|beverage|\bjus\b|juice|soda|\bsirop|syrup|limonade|lemonade/,'boisson','eau']];
const deviner=(t,type)=>{const s=norm(t).replace(/[-_:]/g,' ').replace(/plant based foods and beverages/g,''),r=(type=='food'&&[...REGLES.slice(0,4),...LIQUIDES].find(r=>r[0].test(s)))||REGLES.find(r=>r[0].test(s))||(type!='beauty'&&type!='product'&&LIQUIDES.find(r=>r[0].test(s)));return r?{cat:r[1],des:r[2]}:type=='beauty'?{cat:'hygiene',des:'gel'}:{cat:'menage',des:'spray'}};

// Nom du produit : bases ouvertes Open Food Facts, Open Products Facts et Open Beauty Facts
const CHAMPS='fields=product_name,product_name_fr,generic_name_fr,brands,quantity,product_type,categories_tags,image_front_small_url&lc=fr';
const demander=async u=>{const r=await fetch(u,{signal:AbortSignal.timeout(8000)});if(r.status==404)return null;if(!r.ok)throw Error(r.status);const p=(await r.json()).product;
const nom=p&&(p.product_name_fr||p.product_name||p.generic_name_fr);
const marque=String([].concat(p.brands||[])[0]||'').split(',')[0].replace(/^(none|unknown|inconnu)$/i,'').trim(),base=nom||marque;const im=okPhoto(p?.image_front_small_url)?p.image_front_small_url:'';if(!base)return im?{nom:'',det:'',cat:'menage',des:'spray',im}:null;
return{im,nom:marque&&!norm(base).includes(norm(marque))?`${base} ${marque}`:base,det:(p.quantity||'').replace(/\s+e\s*$|\s*℮/i,''),...deviner(`${base} ${(p.categories_tags||[]).join(' ')}`,p.product_type)}};
const chercher=async code=>{let panne=0;for(const u of[`https://world.openfoodfacts.org/api/v3/product/${code}?product_type=all&${CHAMPS}`,`https://world.openproductsfacts.org/api/v2/product/${code}?${CHAMPS}`,`https://world.openbeautyfacts.org/api/v2/product/${code}?${CHAMPS}`]){try{const p=await demander(u);if(p)return p}catch{panne++}}return panne==3?'panne':null};

// Scan
let mode=1,vu={code:'',t:0},eclat,derId='';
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
try{const r=await lit().detect(c);const t=r[0]?.rawValue||'';if(t&&t==vu.code&&Date.now()-vu.t<2000)vu.t=Date.now();else if(t&&t==avant&&moi==tour&&!occupe){vu={code:t,t:Date.now()};trouver(t)}avant=t}catch{etat('Le lecteur ne démarre pas. Vérifie la connexion, ou tape le code.')}}
await new Promise(r=>setTimeout(r,120))}};
const sans0=c=>c.replace(/^0+/,'');
// Un même code ne compte qu'une fois tant qu'il reste devant la caméra
const montrer=(x,titre)=>{derId=x.id;const d=$('dernier');d.hidden=false;d.className=laCat(x.cat)[3];d.innerHTML=`<span>${vue(x,42)}</span><span class="txt"><span class="nom">${esc(x.nom)}</span><span class="det">${titre}</span></span>${etapes(x)}`};
$('dernier').addEventListener('click',e=>{const b=e.target.closest('[data-d]'),x=b&&items.find(i=>i.id==derId);if(!x)return;bouge(x,+b.dataset.d);garder();dessiner();$('dernier').querySelector('.n').textContent=x.n});
const trouver=async code=>{if(occupe)return;etat('');const x=items.find(x=>x.code&&sans0(x.code)==sans0(code));
if(x||mode<0){if(!x){etat('Ce produit n’est pas dans l’inventaire.');return}if(mode<0&&!x.n){montrer(x,'Déjà à 0');return}
bouge(x,mode,false);garder();dessiner();montrer(x,mode<0?(racheter(x)?'<span class="alerte">Fini, à racheter</span>':'Un de moins'):'Un de plus');
navigator.vibrate?.(60);const c=$('scan').querySelector('.cam');c.classList.add('bon');clearTimeout(eclat);eclat=setTimeout(()=>c.classList.remove('bon'),500);return}
occupe=true;navigator.vibrate?.(60);$('v').pause();const moi=tour;etat('Je cherche le nom du produit…');const p=await chercher(code);if(moi!=tour||!$('scan').open)return;etat('');const neuf={id:nid(),code,n:1};
if(p?.nom)ouvrir({...neuf,...p},'Produit trouvé','Ajouter à l’inventaire');
else ouvrir({...neuf,nom:'',det:'',cat:'menage',des:'spray',im:p=='panne'?null:p?.im||''},p?.im?'Photo trouvée, mais pas le nom. Écris-le.':p=='panne'?'Pas de connexion. Écris son nom.':'Code inconnu. Écris son nom.','Ajouter à l’inventaire',true)};
const choisir=m=>{mode=m;$('scan').classList.toggle('moins',m<0);$('ts').textContent=m<0?'Scanne les emballages vides':'Scanne ce que tu ranges';$('sans').hidden=m<0;etat('');$('scan').querySelectorAll('[data-m]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m==m))};
$('scan').addEventListener('click',e=>{const b=e.target.closest('[data-m]');if(b){choisir(+b.dataset.m);vu.code=''}});
$('plus').onclick=()=>{$('code').value='';$('dernier').hidden=true;vu={code:'',t:0};choisir(1);$('scan').showModal();allumer()};
$('scan').addEventListener('close',eteindre);
$('fiche').addEventListener('close',()=>{if($('scan').open){occupe=false;vu.t=Date.now();etat('');const v=flux?.getVideoTracks()[0];if(v?.readyState=='live'&&!v.muted)$('v').play().catch(()=>{});else allumer()}});
$('fcode').addEventListener('submit',e=>{e.preventDefault();const c=$('code').value.replace(/\D/g,'');if(c.length<8){etat('Le code fait 8 à 13 chiffres.');return}$('code').value='';$('code').blur();trouver(c)});
$('sans').onclick=()=>{occupe=true;ouvrir({id:nid(),code:'',nom:'',det:'',cat:'menage',des:'spray',n:1,im:''},'','Ajouter à l’inventaire',true)};
$('photo').addEventListener('change',async e=>{const p=e.target.files[0];e.target.value='';if(!p)return;etat('Je lis la photo…');try{const r=await lit().detect(p);if(r[0])trouver(r[0].rawValue);else etat('Pas de code lisible sur la photo. Rapproche-toi du code.')}catch{etat('Cette photo ne se lit pas. Tape le code.')}});
document.addEventListener('visibilitychange',()=>{if(!$('scan').open)return;if(document.hidden)eteindre();else if(!$('fiche').open)allumer()});

// Sauvegarde
$('exp').onclick=()=>{const d=new Date(),j=[d.getFullYear(),d.getMonth()+1,d.getDate()].map(n=>String(n).padStart(2,'0')).join('-'),a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({version:2,categories:perso,produits:items},null,1)],{type:'application/json'}));a.download=`inventaire-${j}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)};
$('imp').addEventListener('change',async e=>{const p=e.target.files[0];e.target.value='';if(!p)return;try{const a=JSON.parse(await p.text()),avant=items,avantC=perso,neufC=Array.isArray(a)?perso:propresCats(a?.categories);
// Les premières copies étaient une simple liste de produits
perso=neufC;const neuf=charger(Array.isArray(a)?a:a?.produits);if(!neuf.length){perso=avantC;throw 0}items=neuf;cat='';garder();dessiner();dire(`${neuf.length} produits restaurés.`,'Annuler',()=>{items=avant;perso=avantC;cat='';garder();dessiner()})}catch{dire('Ce fichier n’est pas une copie de l’inventaire.')}});
addEventListener('storage',e=>{if(e.key==CLE||e.key==CLEC){perso=propresCats(json(CLEC));items=charger(json(CLE));dessiner()}});
$('hero').innerHTML=art('spray',60)+art('gel',50)+art('plat',57);dessiner();
// Photos des produits enregistrés avant que l'app sache les chercher, ou ajoutés sans connexion
(async()=>{for(const {id} of items.filter(x=>x.code&&x.im==null)){const x=items.find(x=>x.id==id);if(!x)continue;const p=await chercher(x.code);if(p=='panne')return;const y=items.find(x=>x.id==id);if(y&&y.im==null){y.im=p?.im||'';garder();const c=$('list').querySelector(`[data-id="${CSS.escape(id)}"] .voir>span`);if(c)c.innerHTML=vue(y,40)}await new Promise(r=>setTimeout(r,1000))}})();
}
