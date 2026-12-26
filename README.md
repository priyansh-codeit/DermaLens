# DermaLens · PY

A local dermoscopy research viewer for Priyansh Yadav. Explore seven-class predictions, inspect image sensitivity and compare published model results. A procedural Three.js skin cross-section opens the six-page interface.

**Educational use only.** On the supplied validation split the classifier missed 50 of 111 melanoma examples. Do not use it to decide whether a lesion is safe, to diagnose cancer or to delay professional care.

## Run

Open [site/index.html](site/index.html) in a modern browser, or run from the repository root

```sh
python -m http.server 8000 --directory site
```

Open [localhost](http://localhost:8000). For static deployment, set the publish directory to `site` with no build command. All assets and weights are bundled. No API key, GPU or Python server is required for inference.

1. Open **Analysis lab** and select or drop a de-identified dermoscopic image. JPEG, PNG and WebP files up to 10 MB, 28 pixels per side minimum and 24 megapixels maximum are supported.
2. Select **Run prediction**. Inspect the ranking of all seven uncalibrated model scores.
3. Select **Explore sensitivity**. Each of 49 tiles is replaced with the image mean in a separate forward pass. Orange shows where masking reduced the leading score. Blue shows where masking increased it. The colors scale independently per image. Use the slider to reveal the original.
4. Clear the image and results to discard the in-memory sample. The app has no image upload endpoint, persistent browser storage or analytics. Navigating between pages retains the current selection until cleared or reloaded.
5. **Model arena**, **Dataset** and **Research** present historical comparisons, HAM10000 class frequencies and the original research workflow. The six benchmark networks are reference results only. The Research page links to the [DermaLens EDA notebook](notebooks/EDA.ipynb), benchmark figures and local occlusion code.

## Live model

The browser downsamples to 28 × 28 RGB. A 108-value vector describes channel statistics over the full image and three radial zones, adjacent pixel differences and reflection asymmetry. Training-set statistics standardize features. Five independently seeded 64/32-unit multilayer perceptrons use square-root inverse-frequency weighting and internal early stopping. The output averages seven-way softmax scores. The sensitivity view uses occlusion because these models lack a convolutional activation layer.

The model was fitted from a 7,007-image training split. Early stopping reserved 12% internally per fit. The separate 1,003-image validation split yielded the following results.

| Metric | Validation |
|---|---:|
| Accuracy | 74.38% |
| Majority-class accuracy | 66.90% |
| Balanced accuracy | 58.44% |
| Macro F1 | 56.63% |
| Melanoma recall | 54.95% |

[Full metrics and confusion matrix](metrics.json) use the following class order by index, with true labels on rows and predictions on columns.

| ID | Label |
|---|---|
| 0 | Actinic keratoses and intraepithelial carcinoma |
| 1 | Basal cell carcinoma |
| 2 | Benign keratosis-like lesions |
| 3 | Dermatofibroma |
| 4 | Melanoma |
| 5 | Melanocytic nevi |
| 6 | Vascular lesions |

These are image-level validation metrics. There was no independent clinical, patient-level, external or hidden-test evaluation. Different photographs of the same lesion could span splits. The classifier cannot verify that the input is dermoscopy. Unrelated photos, devices, skin tones and acquisition conditions outside the training distribution can produce misleading scores. Browser resampling can vary. The original study’s reported 90.08% accuracy belongs to a separate model and protocol.

## Published results and architecture

Both figures come from [Kollipara and Kollipara’s transfer learning study](https://github.com/Defcon27/Skin-Cancer-Classification-using-Transfer-Learning). DermaLens runs a separate MLP ensemble whose validation results appear above.

### Accuracy and F1 score

![Bar chart comparing accuracy and F1 scores across six study models](docs/results.webp)

Modified Inception-ResNetV2 led the study with 90.08% accuracy and an F1 score of 89%. The chart rounds both metrics to whole percentages.

### Modified Inception-ResNetV2

![Architecture diagram showing a dermoscopic image passing through the network to seven output classes](docs/architecture.webp)

## Reproduce

Download [DermaMNIST.zip from the pinned teaching dataset](https://github.com/MedCraft-ShanghaiTech/dermamnist-practice/blob/de367b18dddb4ce69a59adf8aa556bb53f391488/DermaMNIST.zip). Keep the archive outside the public site. The training script checks SHA-256 before loading the training and validation PNGs. Hidden test labels are unavailable.

```sh
python -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt
OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 python train.py /path/to/DermaMNIST.zip
node test.cjs
```

On Windows PowerShell, activate the environment with `.\.venv\Scripts\Activate.ps1`, then set `$env:OPENBLAS_NUM_THREADS = '1'` and `$env:OMP_NUM_THREADS = '1'` before running `python train.py` with the archive path.

The training command regenerates site/weights.js and metrics.json. Floating point differences can alter the fitted model. The inference smoke test uses synthetic inputs and needs only Node.js. The supplied browser implementation was compared with the Python ensemble on twelve validation arrays. The maximum absolute score difference was below 0.000001.

## Sources and terms

- Original benchmark and notebook links from [Hemanth Kollipara and Pavithra Kollipara](https://github.com/Defcon27/Skin-Cancer-Classification-using-Transfer-Learning). Their notebooks and weights are not redistributed here.
- [MedMNIST v2](https://medmnist.com/) by Yang et al., DermaMNIST, based on [HAM10000](https://doi.org/10.7910/DVN/DBW86T) by Tschandl, Rosendahl and Kittler. Training used the PNG teaching distribution linked above. DermaMNIST is marked [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). This project is for noncommercial research and education. The training dataset is excluded from the repository.
- Three.js retains its MIT license in site/three.js.
