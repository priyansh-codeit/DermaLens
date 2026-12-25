const names=['Overview','Analysis lab','Sensitivity','Model arena','Dataset','Research'],main=document.querySelector('main'),nav=document.querySelector('nav'),src='https://github.com/Defcon27/Skin-Cancer-Classification-using-Transfer-Learning',foot='<div class="caption">Research only · No medical diagnosis &nbsp; / &nbsp; <a href="'+src+'">Original research by Hemanth & Pavithra Kollipara →</a></div>';
nav.innerHTML=names.map((n,i)=>'<button onclick="go('+i+')">'+n+'</button>').join('');
let paused=matchMedia('(prefers-reduced-motion: reduce)').matches,active=-1;
const pause=document.querySelector('#pause');function sync(){pause.textContent=paused?'▷  Play motion':'Ⅱ  Pause motion'}sync();
pause.onclick=()=>{paused=!paused;sync();if(!paused&&window.frame)frame()};

function go(i){
if(i===active)return;if(active===1)requestId++;active=i;document.body.className=i?'':'home';main.hidden=!i;scrollTo(0,0);
[...nav.children].forEach((b,j)=>b.setAttribute('aria-current',j===i));
if(!i){main.replaceChildren();if(window.frame)frame();return}
const title=['','Analysis lab','Image sensitivity','Model arena','Inside HAM10000','From image to prediction'][i];
main.innerHTML='<small>0'+(i+1)+' / 06 &nbsp; • &nbsp; '+names[i]+'</small><h2>'+title+'</h2>'+['',
i===1?labPage():"",
i===2?explainPage():"",
'<p>Published results · HAM10000 · Select a model to compare its reported scores with the baseline.</p>' + info() + '<div id="bench"></div><div class="caption">Scores from the original study. The authors report 90.08% accuracy for Inception-ResNetV2 and round the other chart values to whole percentages.</div>',
'<p>10,015 dermoscopic images across seven classes. Select a class to explore its share.</p><section><figure><small>Class distribution</small><div class="ring"><div id="ringText"></div></div><span id="className"></span></figure><div id="keys"></div></section><div class="caption">Nearly two thirds of the images belong to one class. Check class-level performance alongside overall accuracy.</div>',
'<p>Explore the original study workflow. The local classifier uses color, texture and symmetry features with five neural networks and an occlusion map.</p>' + info() + '<section><figure id="steps"></figure><div><label id="stage"></label><h3 id="what"></h3><p id="why"></p><div class="actions"><a class="cta" id="link">Open source notebook →</a></div></div></section><div class="caption">PY edition · Interactive visualization of existing research. The reported results have not been independently reproduced.</div>'][i]+foot;
if(i===1)attachLab();
if(i===3)arena(0);if(i===4)showClass(0);if(i===5)stageView(0)}
function arena(m,idx=0){
const data=[['Inception-ResNetV2',90.08,89],['ResNet50',87,87],['EfficientNetB4',87,86],['DenseNet121',81,81],['VGG16',79,78],['Baseline CNN',71,71]];
const metric=m?'F1 score':'Accuracy',other=m?'Accuracy':'F1 score',v=data[idx][1+m],rank=x=>1+data.filter(a=>a[1+m]>x).length;
const old=document.activeElement.id;
document.getElementById('bench').innerHTML=`
<div id="board"><div class="flex"><h3>Model rankings</h3><div class="tabs">${['Accuracy','F1 score'].map((x,j)=>`<button id="metric${j}" aria-pressed="${j===m}" class="${j===m?'on':''}" onclick="arena(${j},${idx})">${x}</button>`).join('')}</div></div>
<div class="band head"><span>#</span><span>Architecture</span><span>0 – 100%</span><span>${m?'F1':'Acc.'}</span><span>${m?'Acc.':'F1'}</span></div>
${data.map(([name,a,f],j)=>`<button id="net${j}" class="band" aria-label="${name}, accuracy ${a}%, F1 ${f}%" aria-pressed="${idx===j}" onclick="arena(${m},${j})"><em>0${rank(m?f:a)}</em><span>${name}</span><div class="track"><div class="bar" style="width:${m?f:a}%"></div></div><b>${m?f:a}%</b><span>${m?a:f}%</span></button>`).join('')}
<p>${m?'ResNet50 scores one F1 point higher than EfficientNetB4.':'ResNet50 and EfficientNetB4 tie at 87% on rounded accuracy.'}</p></div>
<div id="details" aria-live="polite"><div><small>Rank 0${rank(v)} / 06 &nbsp; · &nbsp; ${idx===5?'Baseline':'Transfer learning'}</small><h3>${data[idx][0]}</h3></div>
<svg viewBox="0 0 300 165" role="img" aria-label="${metric} ${v}%"><g fill="none" stroke-width="11" stroke-linecap="round"><path d="M31 136 A119 119 0 0 1 269 136" stroke="#ffffff22"/><path d="M31 136 A119 119 0 0 1 269 136" stroke="#ffb28b" pathLength="100" stroke-dasharray="${v} 100"/></g><g fill="#fff3e6" text-anchor="middle"><text x="150" y="107" font-family="Georgia" font-size="45">${v}%</text><text x="150" y="133" font-size="14">${metric}</text></g></svg>
<div class="flex"><span>${other}</span><b>${data[idx][2-m]}%</b></div>
<p>${idx===5?'The baseline CNN scored 71% on both metrics.':metric+' is about '+Math.round(v-71)+' percentage points above the baseline CNN.'}</p></div>`;
if(/^(metric|net)\d$/.test(old))document.getElementById(old).focus({preventScroll:true})
}

function showClass(i){const labels=['Melanocytic nevi','Melanoma','Benign keratosis-like lesions','Basal cell carcinoma','Actinic keratoses / intraepithelial carcinoma','Vascular lesions','Dermatofibroma'],counts=[6705,1113,1099,514,327,142,115],colors=['#ffb38b','#e06858','#a26088','#96c9ba','#ebc24e','#ab9878','#ddd8cf'];let total=0;document.querySelector('.ring').style.background='conic-gradient('+counts.map((v,j)=>colors[j]+' '+total/100.15+'% '+(total+=v)/100.15+'%').join(',')+')';document.querySelector('#ringText').innerHTML=(counts[i]/100.15).toFixed(1)+'%<small>of images</small>';document.querySelector('#className').textContent=labels[i];document.querySelector('#keys').innerHTML=labels.map((l,j)=>'<button class="key" style="font-weight:'+(i===j?700:400)+'" onclick="showClass('+j+')"><span style="flex-shrink:0;background:'+colors[j]+'"></span>'+l+'<b>'+counts[j].toLocaleString('en-US')+'</b></button>').join('')}
function stageView(i){let a=['Explore the dataset','Build a baseline','Apply transfer learning','Inspect activations'];document.querySelector('#steps').innerHTML=a.map((v,j)=>'<button class="step '+(i===j?'on':'')+'" onclick="stageView('+j+')">0'+(j+1)+' &nbsp; '+v+'</button>').join('');document.querySelector('#stage').textContent='Stage 0'+(i+1);document.querySelector('#what').textContent=['Start with class balance','Set a reference point','Reuse learned features','Check the model’s focus'][i];document.querySelector('#why').textContent=['The study explores HAM10000 images and their labels. The large differences in class frequency matter when interpreting scores.','The baseline convolutional network gives the five pretrained architectures a common reference for comparison.','The authors adapted Inception-ResNetV2 for seven lesion categories. It achieved the highest reported accuracy in this comparison.','Grad-CAM uses gradients and feature maps to show which regions contributed to a class score. The local model uses occlusion instead.'][i];document.querySelector('#link').href=src+'/blob/master/Skin Cancer '+['- EDA','Prediction Baseline','Prediction InceptionResNetV2','Prediction GradCam Visualization'][i]+'.ipynb'}
go(0)
