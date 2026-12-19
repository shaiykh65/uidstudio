// UID Studio — repeatable material-swatch build. Source photographs and PBR maps are
// color-matched to the project reference palette, not scene crops or hand-drawn SVGs.
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const test=process.env.UID_SWATCH_TEST==='1';
const local=test?'/tmp/swatches':path.join(root,'assets/images/materials');
const dist=test?'/tmp/uid-photo-output':path.join(root,'dist');
const out=test?dist:path.join(dist,'assets/images/materials/photo');
const W=840,H=1200;
const specs={
  // The IIFF catalogue uses the supplied finishes directly, with framing handled by CSS.
  "iiff-picasso": { "src": "project:IIFF" },
  "iiff-gold-travertine": { "src": "project:IIFF" },
  "iiff-sottsass-grey": { "src": "project:IIFF" },
  "iiff-pablo-paisley": { "src": "project:IIFF" },
  "iiff-orion-yanki": { "src": "project:IIFF" },
  "iiff-s4005-y20r": { "src": "project:IIFF" },
  "pow-red-glass": {
    "src": "local:pow-red-glass",
    "crop": [
      0.1,
      0.08,
      0.86,
      0.92
    ]
  },
  "pow-steel": {
    "src": "local:pow-steel",
    "crop": [
      0.05,
      0.08,
      0.95,
      0.92
    ]
  },
  "pow-diffused-light": {
    "src": "local:pow-diffused-light",
    "crop": [
      0.25,
      0.24,
      0.77,
      0.64
    ],
    "target": "#eeeef0",
    "gain": 0.15
  },
  "pow-grid": {
    "src": "local:pow-grid",
    "crop": [
      0.09,
      0.1,
      0.9,
      0.9
    ]
  },
  "pow-floor": {
    "src": "ph:concrete_floor",
    "gain": 0.73,
    "target": "#555150"
  },
  "pow-paint": {
    "src": "ac:PaintedPlaster017",
    "gain": 0.12,
    "offset": [
      0.19,
      0.05
    ]
  },
  "mobiliyum-stone": {
    "src": "local:mobiliyum-stone"
  },
  "mobiliyum-wood": {
    "src": "ph:black_walnut_veneer_02",
    "rotate": 90,
    "gain": 0.88
  },
  "mobiliyum-teal": {
    "src": "ac:Fabric023",
    "gain": 0.95,
    "target": "#173c3d",
    "zoom": 0.37,
    "offset": [
      0.11,
      0.24
    ]
  },
  "mobiliyum-cream": {
    "src": "ac:Fabric030",
    "gain": 1.35,
    "target": "#d3c6b3",
    "offset": [
      0.45,
      0.34
    ],
    "zoom": 0.31
  },
  "mobiliyum-ceramic": {
    "src": "local:mobiliyum-ceramic",
    "crop": [
      0.1,
      0.1,
      0.9,
      0.9
    ]
  },
  "mobiliyum-paint": {
    "src": "ac:PaintedPlaster017",
    "gain": 0.13,
    "offset": [
      0.42,
      0.08
    ]
  },
  "datca-woven": {
    "src": "local:datca-woven",
    "crop": [
      0.15,
      0.15,
      0.85,
      0.85
    ]
  },
  "datca-timber": {
    "src": "local:datca-timber"
  },
  "datca-mineral": {
    "src": "local:datca-mineral"
  },
  "datca-cane": {
    "src": "local:datca-cane"
  },
  "datca-rug": {
    "src": "local:datca-rug"
  },
  "datca-paint": {
    "src": "ac:PaintedPlaster017",
    "gain": 0.16,
    "offset": [
      0.28,
      0.18
    ]
  },
  "manisa-marble": {
    "src": "local:manisa-marble"
  },
  "manisa-travertine": {
    "src": "local:manisa-travertine"
  },
  "manisa-mdf": {
    "src": "local:manisa-mdf"
  },
  "manisa-paint": {
    "src": "ac:PaintedPlaster017",
    "gain": 0.09,
    "offset": [
      0.12,
      0.13
    ]
  },
  "manisa-rose-gold": {
    "src": "local:manisa-rose-gold",
    "crop": [
      0.08,
      0.08,
      0.92,
      0.92
    ]
  },
  "manisa-rug": {
    "src": "local:manisa-rug"
  },
  "wave-oak": {
    "src": "ph:oak_veneer_01",
    "target": "#a58056",
    "gain": 1.1,
    "offset": [
      0.08,
      0.03
    ]
  },
  "wave-metal": {
    "src": "ac:Metal009",
    "target": "#d7d6d0",
    "gain": 0.68
  },
  "masaa-oak": {
    "src": "ph:oak_veneer_01",
    "target": "#bfa37e",
    "gain": 1.15,
    "offset": [
      0.23,
      0.22
    ],
    "zoom": 0.71
  },
  "masaa-perforated-steel": {
    "src": "ac:SheetMetal001",
    "target": "#d8d6ce",
    "perforated": true
  },
  "renders01-marble": {
    "src": "ac:Marble006"
  },
  "renders01-timber": {
    "src": "ph:smoked_walnut_veneer",
    "target": "#79543c",
    "rotate": 90,
    "gain": 0.93
  },
  "renders01-upholstery": {
    "src": "ph:poly_wool_herringbone",
    "target": "#a9a79a",
    "gain": 1.35,
    "zoom": 0.36,
    "offset": [
      0.26,
      0.22
    ]
  },
  "renders01-leather": {
    "src": "ph:leather_white",
    "target": "#b5aea0",
    "gain": 1.22,
    "zoom": 0.44,
    "offset": [
      0.18,
      0.27
    ]
  },
  "renders01-rug": {
    "src": "ac:Carpet016",
    "target": "#a99a84",
    "gain": 1.4,
    "zoom": 0.31,
    "offset": [
      0.16,
      0.25
    ]
  },
  "renders01-paint": {
    "src": "ac:PaintedPlaster017",
    "target": "#a69c8a",
    "gain": 0.13,
    "offset": [
      0.36,
      0.1
    ]
  },
  "renders02-oak": {
    "src": "ph:white_oak_veneer",
    "target": "#b69a76",
    "gain": 1.05
  },
  "renders02-upholstery": {
    "src": "ph:rough_linen",
    "target": "#d5cbbc",
    "gain": 1.4,
    "zoom": 0.32,
    "offset": [
      0.45,
      0.34
    ]
  },
  "renders02-chrome": {
    "src": "local:pow-steel",
    "target": "#b7b9ba",
    "gain": 1.1,
    "crop": [
      0.14,
      0.1,
      0.87,
      0.9
    ]
  },
  "renders02-glass": {
    "src": "local:pow-red-glass",
    "target": "#b8c2bf",
    "gain": 0.3,
    "crop": [
      0.19,
      0.15,
      0.83,
      0.85
    ],
    "mono": true
  },
  "renders02-rug": {
    "src": "ac:Carpet016",
    "target": "#9c9587",
    "gain": 1.35,
    "zoom": 0.32,
    "offset": [
      0.57,
      0.48
    ]
  },
  "renders02-paint": {
    "src": "ac:PaintedPlaster017",
    "target": "#c1bbae",
    "gain": 0.13,
    "offset": [
      0.08,
      0.19
    ]
  }
};
const cache=new Map();
const load=async(id)=>{
 if(!cache.has(id))cache.set(id,(async()=>{
  const [kind,n]=id.split(':');
  if(kind==='local')return fs.readFile(path.join(local,n+'.webp'));
  if(test)return fs.readFile(path.join('/tmp/maps',n+'.jpg'));
  const url=kind==='ph'?'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/'+n+'/'+n+'_diff_1k.jpg':'https://f003.backblazeb2.com/file/ambientCG-Web/media/surface-preview/'+n.replace('-opacity','')+'/'+n.replace('-opacity','')+'_SQ_'+(n.endsWith('-opacity')?'Opacity':'Color')+'.jpg';
  let error;
  for(let attempt=0;attempt<3;attempt++){try{
   const res=await fetch(url,{headers:{'User-Agent':'UID Studio portfolio material study/1.0'},signal:AbortSignal.timeout(35000)});
   if(!res.ok)throw Error(res.status+' '+url);
   const b=Buffer.from(await res.arrayBuffer());
   await sharp(b).metadata();return b;
  }catch(e){error=e;if(attempt<2)await new Promise(r=>setTimeout(r,750*(attempt+1)));}}
  throw error;
 })());
 return cache.get(id);
};
function mean(data){const s=[0,0,0];let n=0;for(let i=0;i<data.length;i+=3*11){s[0]+=data[i];s[1]+=data[i+1];s[2]+=data[i+2];n++;}return s.map(x=>x/n);}
const clamp=x=>Math.max(0,Math.min(255,Math.round(x)));
const hex=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16));
async function framed(b,o={}){
 let p=sharp(b).removeAlpha().toColourspace('srgb');
 if(o.rotate)p=p.rotate(o.rotate);
 let buf=await p.toBuffer();let meta=await sharp(buf).metadata();
 const [x,y]=o.offset||[0,0];const z=o.zoom||1;
 const cr=o.crop||[x,y,Math.min(1,x+z),Math.min(1,y+z)];
 if(cr[0]||cr[1]||cr[2]!==1||cr[3]!==1){
  let left=Math.floor(cr[0]*meta.width),top=Math.floor(cr[1]*meta.height);
  let width=Math.max(1,Math.floor(cr[2]*meta.width)-left),height=Math.max(1,Math.floor(cr[3]*meta.height)-top);
  buf=await sharp(buf).extract({left,top,width,height}).toBuffer();
 }
 return sharp(buf).resize(W,H,{fit:'cover',position:'centre',kernel:'lanczos3'}).removeAlpha().toColourspace('srgb').raw().toBuffer();
}
async function sample(n,o){
 if(o.src==='project:IIFF'){
  const src=path.join(local,'photo',n+'.webp');
  const file=path.join(out,n+'.webp');
  if(test)await fs.copyFile(src,file);
  const m=await sharp(file).metadata();
  if(!m.width||!m.height)throw Error('Invalid IIFF sample '+n);
  console.log(n,m.width,m.height);
  return;
 }
 let source=await framed(await load(o.src),o),avg=mean(source),target=null;
 if(o.target)target=hex(o.target);
 else if(!o.src.startsWith('local:')&&o.gain!=null){target=mean(await framed(await load('local:'+n)));}
 if(o.perforated){
  const mask=await framed(await load('ac:SheetMetal001-opacity'));
  for(let i=0;i<source.length;i+=3){
   const a=mask[i]/255;
   for(let c=0;c<3;c++)source[i+c]=clamp((target[c]+(source[i+c]-avg[c])*.23)*a+32*(1-a));
  }
 }else if(target){
  const gain=o.gain??1;
  for(let i=0;i<source.length;i+=3){
   if(o.mono){const l=(source[i]*.2126+source[i+1]*.7152+source[i+2]*.0722)-(avg[0]*.2126+avg[1]*.7152+avg[2]*.0722);for(let c=0;c<3;c++)source[i+c]=clamp(target[c]+l*gain);}
   else for(let c=0;c<3;c++)source[i+c]=clamp(target[c]+(source[i+c]-avg[c])*gain);
  }
 }
 const img=sharp(source,{raw:{width:W,height:H,channels:3}});
 await img.sharpen({sigma:.65,m1:.3,m2:.7}).webp({quality:88,effort:5}).toFile(path.join(out,n+'.webp'));
 const m=await sharp(path.join(out,n+'.webp')).metadata();
 if(m.width!==W||m.height!==H)throw Error('Incorrect output '+n);
 console.log(n,m.width,m.height);
}
if(!test){
 await fs.rm(dist,{recursive:true,force:true});
 await fs.mkdir(dist,{recursive:true});
 for(const ent of await fs.readdir(root,{withFileTypes:true})){
  if(ent.name.startsWith('.')||['dist','node_modules','scripts','package.json','package-lock.json','vercel.json'].includes(ent.name))continue;
  await fs.cp(path.join(root,ent.name),path.join(dist,ent.name),{recursive:true});
 }
}
await fs.mkdir(out,{recursive:true});
const names=Object.keys(specs);
for(let i=0;i<names.length;i+=5)await Promise.all(names.slice(i,i+5).map(n=>sample(n,specs[n])));
if(names.length!==46)throw Error('Expected all 46 independent swatches');
await fs.writeFile(path.join(out,'sources.json'),JSON.stringify({note:'IIFF uses supplied project samples. Other swatches are indicative colour studies.',licenses:{polyhaven:'https://polyhaven.com/license',ambientcg:'https://docs.ambientcg.com/license/'},samples:specs},null,2));
console.log('MATERIALS_READY',names.length);
