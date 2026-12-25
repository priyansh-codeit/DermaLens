"""Train and export the local DermaLens classifier. Run from the repo root."""
import csv, hashlib, io, json, sys, zipfile
from pathlib import Path
import numpy as np
from PIL import Image
from sklearn.neural_network import MLPClassifier
from sklearn.metrics import classification_report, confusion_matrix, balanced_accuracy_score

def features(rgb):
    r,g,b=rgb.transpose(3,0,1,2)
    a=np.stack([r,g,b,r-g,g-b,(r+g+b)/3],axis=-1)
    y,x=np.mgrid[:28,:28]-13.5
    d=x*x+y*y
    out=[]
    for mask in [d>=0,d<36,(d>=36)&(d<121),d>=121]:
        z=a[:,mask,:]
        out.extend([z.mean(1),z.std(1),np.quantile(z,.1,axis=1,method='lower'),np.quantile(z,.9,axis=1,method='lower')])
    for z in [np.abs(a[:,1:]-a[:,:-1]),np.abs(a[:,::-1]-a)]:
        out.append((z.mean((1,2))+np.abs(np.diff(a,axis=2) if z.shape[1]==27 else a[:,:,::-1]-a).mean((1,2)))/2)
    return np.concatenate(out,axis=1)

def load(archive,split):
    path='DermaMNIST/'+split+'/'
    rows=list(csv.DictReader(io.StringIO(archive.read(path+'labels.csv').decode('utf-8-sig'))))
    images=np.stack([np.asarray(Image.open(io.BytesIO(archive.read(path+r['filename']))).convert('RGB')) for r in rows])
    return np.vstack([features(batch.astype(float)) for batch in np.array_split(images,40)]),np.array([int(r['label']) for r in rows]),images

if __name__=='__main__':
    data=Path(sys.argv[1]).read_bytes()
    if hashlib.sha256(data).hexdigest()!='d2c4b40e11ceb42df14f9baeb74881d622e2dd330cc2ef45d780b2ecd06ee068':
        raise ValueError('Unexpected archive')
    with zipfile.ZipFile(io.BytesIO(data)) as archive:
        X,y,_=load(archive,'train')
        V,t,_=load(archive,'val')
    mean=X.mean(0);std=X.std(0)
    X=(X-mean)/std
    V=(V-mean)/std
    model=dict(mean=mean.tolist(),std=std.tolist(),nets=[])
    scores=[]
    for seed in range(5):
        net=MLPClassifier(hidden_layer_sizes=(64,32),alpha=.1,early_stopping=True,validation_fraction=.12,n_iter_no_change=14,max_iter=150,random_state=seed)
        net.fit(X,y,sample_weight=(len(y)/(7*np.bincount(y)[y]))**.5)
        scores.append(net.predict_proba(V))
        model['nets'].append([dict(w=w.round(8).tolist(),b=b.round(8).tolist()) for w,b in zip(net.coefs_,net.intercepts_)])
    probs=np.mean(scores,axis=0)
    pred=probs.argmax(1)
    metrics=classification_report(t,pred,output_dict=True,zero_division=0)
    metrics.update(balanced_accuracy=balanced_accuracy_score(t,pred),confusion=confusion_matrix(t,pred).tolist(),majority_accuracy=float(np.mean(t==5)))
    print(metrics,flush=True)
    Path('metrics.json').write_text(json.dumps(metrics,indent=2))
    model['accuracy']=metrics['accuracy']
    model['macro']=metrics['macro avg']['f1-score']
    Path('site/weights.js').write_text('const MODEL='+json.dumps(model,separators=(',',':'))+';\n')
