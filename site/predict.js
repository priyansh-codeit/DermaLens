// Match train.py on an interleaved 28 x 28 RGB image.
function features(rgb) {
  const groups=Array.from({length:4},()=>Array.from({length:6},()=>[]));
  const pixels=[];
  for(let i=0;i<784;i++){
    const j=i*3, r=rgb[j],g=rgb[j+1],b=rgb[j+2];
    const channels=[r,g,b,r-g,g-b,(r+g+b)/3];
    pixels.push(channels);
    const d=(i%28-13.5)**2+(Math.floor(i/28)-13.5)**2;
    channels.forEach((v,k)=>{
      groups[0][k].push(v);
      groups[d<36?1:d<121?2:3][k].push(v);
    });
  }
  const out=[];
  for(const group of groups){
    const means=group.map(a=>a.reduce((s,v)=>s+v,0)/a.length);
    out.push(...means,...group.map((a,k)=>Math.sqrt(a.reduce((s,v)=>s+(v-means[k])**2,0)/a.length)));
    group.forEach(a=>a.sort((x,y)=>x-y));
    for(const q of [.1,.9])out.push(...group.map(a=>a[Math.floor((a.length-1)*q)]));
  }
  for(const mirror of [false,true]){
    const sum=Array(6).fill(0);
    pixels.forEach((a,i)=>{
      const x=i%28,y=Math.floor(i/28);
      const top=mirror?pixels[(27-y)*28+x]:pixels[i-28];
      const left=mirror?pixels[i+27-2*x]:x?pixels[i-1]:null;
      for(let k=0;k<6;k++)sum[k]+=(top?Math.abs(a[k]-top[k]):0)+(left?Math.abs(a[k]-left[k]):0);
    });
    out.push(...sum.map(v=>v/(2*28*(mirror?28:27))));
  }
  return out;
}

function predict(rgb){
  const input=features(rgb).map((v,i)=>(v-MODEL.mean[i])/MODEL.std[i]);
  const result=Array(7).fill(0);
  for(const net of MODEL.nets){
    let x=input;
    net.forEach(({w,b},i)=>{
      const y=b.slice();
      x.forEach((v,j)=>{for(let k=0;k<y.length;k++)y[k]+=v*w[j][k]});
      x=i===net.length-1?y:y.map(v=>Math.max(0,v));
    });
    const peak=Math.max(...x),e=x.map(v=>Math.exp(v-peak)),z=e.reduce((s,v)=>s+v);
    e.forEach((v,k)=>result[k]+=v/z/MODEL.nets.length);
  }
  return result;
}

// Replace one tile at a time by the image mean and measure score changes.
function occlude(rgb,cls,base){
  const means=[0,0,0],delta=[];
  rgb.forEach((v,i)=>means[i%3]+=v/784);
  for(let i=0;i<49;i++){
    const mask=rgb.slice();
    for(let j=0;j<16;j++){
      const p=3*((Math.floor(i/7)*4+Math.floor(j/4))*28+i%7*4+j%4);
      means.forEach((m,k)=>mask[p+k]=Math.round(m));
    }
    delta.push(base-predict(mask)[cls]);
  }
  return delta;
}
