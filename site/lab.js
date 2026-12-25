const labels=['Actinic keratoses / intraepithelial carcinoma','Basal cell carcinoma','Benign keratosis-like lesions','Dermatofibroma','Melanoma','Melanocytic nevi','Vascular lesions'];
const pct=n=>(100*n).toFixed(1)+'%';
let sample=null, requestId=0;
const note='<p class="notice">Research only. Use de-identified dermoscopy images. This model missed 50 of 111 melanoma examples in validation. Scores are not medical probabilities. Do not use this tool to diagnose or rule out cancer.</p>';
const info=()=>`<div class="caption"><strong>Live model · DermaLens MLP ensemble</strong> · DermaMNIST validation, 1,003 images · ${pct(MODEL.accuracy)} accuracy · ${pct(MODEL.macro)} macro F1. The six published benchmarks use different models.</div>`;
const preview=()=>`<div class="scan"><img src="${sample.url}" alt="Image selected for analysis"></div>`;
function resetLab(){
  requestId++;
  sample=null;
  active=-1;
  go(1);
}
function labPage(){
  return note+`<section><figure id="drop">
    <small>Local processing · No server upload</small>
    ${sample?preview():'<div class="empty">Drop a dermoscopic image here</div>'}
    <input type="file" accept="image/png,image/jpeg,image/webp" id="file" hidden>
    <button class="cta" id="choose" onclick="document.querySelector('#file').click()">${sample?'Replace':'Choose'} image ↑</button>
    <small>PNG, JPEG or WebP · 10 MB max</small>
    <span id="status" role="status"></span>
    ${sample?'<button onclick="resetLab()">Clear image and results</button>':''}
    </figure><div id="result">${sample?results():'<small>On-device analysis</small><h3>Compare seven class scores</h3><p>Select an image to preview it, then run the classifier. Images are resized to 28 × 28 pixels. Personal photos, screenshots and unrelated images can produce misleading scores.</p>'}</div></section>`+info();
}
function attachLab(){
  const picker=document.querySelector('#file'),zone=document.querySelector('#drop');
  picker.onchange=()=>{if(picker.files.length)readFile(picker.files[0]);picker.value=''};
  zone.ondragover=e=>e.preventDefault();
  zone.ondrop=e=>{e.preventDefault();readFile(e.dataTransfer.files[0])};
}
async function readFile(file){
  const id=++requestId;
  sample=null;
  active=-1;go(1);
  const status=document.querySelector('#status');
  status.textContent='Reading image…';
  let bmp;
  try{
    if(!file||!['image/jpeg','image/png','image/webp'].includes(file.type)||!file.size||file.size>10000000)
      throw Error('Select a JPEG, PNG or WebP smaller than 10 MB.');
    const h=new Uint8Array(await file.slice(0,12).arrayBuffer());
    if(!((h[0]===255&&h[1]===216)||(h[0]===137&&h[1]===80)||(String.fromCharCode(...h.slice(8))==='WEBP')))throw Error('Unrecognized image.');
    bmp=await createImageBitmap(file);
    if(id!==requestId||active!==1)return;
    const {width:w,height:hgt}=bmp;
    if(Math.min(w,hgt)<28||w*hgt>24000000)throw Error('Use an image at least 28 pixels per side and up to 24 megapixels.');
    const c=document.createElement('canvas'),ctx=c.getContext('2d');
    const scale=Math.min(1,900/Math.max(w,hgt));
    c.width=Math.round(w*scale);c.height=Math.round(hgt*scale);
    ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(bmp,0,0,c.width,c.height);
    const url=c.toDataURL('image/jpeg',.94);
    c.width=c.height=28;
    ctx.fillStyle='white';ctx.fillRect(0,0,28,28);ctx.imageSmoothingQuality='high';ctx.drawImage(bmp,0,0,28,28);
    const rgb=ctx.getImageData(0,0,28,28).data.filter((_,i)=>i%4!==3);
    const f=features(rgb);
    if(Math.max(...f.slice(6,9))<3)throw Error('Too little image detail to analyze.');
    sample={url,rgb};active=-1;go(1);
  }catch(e){status.textContent=e instanceof DOMException?'Cannot decode this image. Try another file.':e.message}
  finally{bmp?.close()}
}
function classify(){
  if(!sample)return;
  sample.scores=predict(sample.rgb);
  sample.best=sample.scores.indexOf(Math.max(...sample.scores));
  document.querySelector('#result').innerHTML=results();
}
function results(){
  if(!sample.scores)return '<small>Image ready</small><h3>Run the local model</h3><p>Only proceed with a de-identified dermoscopic image. The model cannot verify image type or suitability.</p><div class="actions"><button class="cta" onclick="classify()">Run prediction →</button></div>';
  const order=labels.map((_,i)=>i).sort((i,j)=>sample.scores[j]-sample.scores[i]);
  return '<small>Highest model score</small><h3>'+labels[sample.best]+'</h3>'+order.map(i=>`<div class="score"><span>${labels[i]}</span><b>${pct(sample.scores[i])}</b><div class="track"><div class="bar" style="width:${100*sample.scores[i]}%"></div></div></div>`).join('')+'<div class="actions"><button class="cta" onclick="go(2)">Explore sensitivity →</button></div>';
}
function explainPage(){
  if(!sample?.scores)return '<div class="panel"><h3>No image analyzed yet</h3><p>Run a prediction first to see how masking regions changes its score.</p><div class="actions"><button class="cta" onclick="go(1)">Open analysis lab →</button></div></div>';
  const {rgb,best,scores}=sample;
  const delta=sample.delta??=occlude(rgb,best,scores[best]);
  const max=Math.max(.000001,...delta.map(Math.abs));
  const tiles=delta.map(d=>`<span title="${(100*d).toFixed(2)} percentage points" style="background:${d>0?'#ff892b':'#3882ea'};opacity:${Math.abs(d)/max}"></span>`).join('');
  return note+`<section><figure><small>Occlusion sensitivity · 7 × 7</small>${preview().replace('</div>','<div id="tiles">'+tiles+'</div></div>')}
  <input type="range" aria-label="Overlay opacity" min="0" max="100" value="75" oninput="document.querySelector('#tiles').style.opacity=this.value/100"><small>Overlay opacity</small></figure>
  <div><small>Score changes for</small><h3>${labels[best]}</h3><p>Each tile is replaced with the image’s average color, one at a time. Orange means the score fell when masked. Blue means it rose. Stronger color marks a larger change within this image.</p>
  <p class="caption">Largest absolute change · ${(max*100).toFixed(2)} percentage points. This visualization measures model sensitivity and cannot outline a lesion.</p>
  <div class="actions"><button class="cta" onclick="go(1)">Back to results</button><button onclick="resetLab()">Clear image</button></div></div></section>`;
}
