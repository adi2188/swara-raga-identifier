# Spectrogram and tonic experiments

The 575 recordings, 70 categories and five folds match the previous experiments. Group tags never overlap between training and evaluation in a fold. This is repeated development-set evaluation with one fixed seed per fold for CNNs. The models are offline experiments. The pretrained model's original corpus was not checked for overlap.

## How the models differ

* CNN uses 200 ms Hann frames every 100 ms with a 4096-point FFT at 16 kHz. Interpolated spectral peaks estimate fractional tuning. Project magnitudes to a log-frequency grid with 50-cent spacing, normalize each frame and compress logarithmically. Eight evenly spaced 96-frame crops retain seven octaves starting at the selected Sa above or at MIDI 36. Octaves are separate channels. Crops preserve time and register within the selected range, with gaps on long recordings. The tonic comes from the fold's Swara model and is in-sample for training records.
* Three convolutional layers, temporal mean and max pooling and a 64-dimensional unit embedding feed a cosine classifier. Each fold trains for 40 full-batch AdamW steps with a random crop per recording. Average all eight crop embeddings at inference. Loss combines smoothed classification and half-weight supervised contrastive loss. Positive examples have the same raga and different group tags.
* Hard adds two extra copies of the five most similar negative embeddings per anchor to the contrastive denominator, plus four extra copies of each Des versus Tilak Kamod and Bhupali versus Deshkar rival. Matches in both groups receive both weights. PeakCNN adds two channels of local spectral peaks summed over register, raw and normalized. This follow-up was prompted by the weak initial CNN.
* Drone adds 0.75 times the standardized prominence of persistent low-register peaks to the Swara joint score for each Sa. Fifth only rewards joint evidence at Sa and Pa. RevisedCNN uses the drone-adjusted best tonic in the trained Hard model. MultiCNN averages its scores for three tonic hypotheses with softmax weights from the revised best raga score per tonic. Blends standardize model scores across classes and add 0.25 times the auxiliary score to Swara or the revised baseline.
* [TensorFlow VGGish](https://github.com/tensorflow/models/tree/master/research/audioset/vggish) uses 64 mel bands from 125 to 7500 Hz. The probe uses [converted weights](https://github.com/harritaylor/torchvggish/releases/download/v0.1/vggish-10086976.pth) with SHA-256 verification, six evenly spaced 96-frame patches per recording, 25 ms periodic Hann frames, 10 ms hop, 512-point FFT, and pre-activation 128-D outputs without PCA or quantization. The classifier uses patch mean and standard deviation, training-fold centering, row normalization and linear kernel ridge with penalty 1. This tests frozen general-audio features without Sa. It does not evaluate fine-tuning or full-track VGGish inference.

## Reproduction

Use the existing lead evaluation cache, an empty output directory, Python with NumPy, SciPy and PyTorch 2.8 CPU, Node and the converted weights above. Run from the project root.

```sh
export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1
mkdir -p "$OUT/peaks"
python ml/lead_eval.py "$CACHE" --probe-scores "$OUT/scores.npy"
python ml/spectral.py "$CACHE" "$OUT/spec"
python ml/spectral_cnn.py "$OUT/spec" "$OUT/scores.npy" "$OUT" normal
python ml/spectral_cnn.py "$OUT/spec" "$OUT/scores.npy" "$OUT" hard
cp "$OUT/cnn.npy" "$OUT/peaks/"
python ml/spectral_cnn.py "$OUT/spec" "$OUT/scores.npy" "$OUT/peaks" hard --peaks
python ml/vgg_probe.py "$CACHE" "$WEIGHTS" "$OUT"
python ml/spectral_report.py "$OUT/spec" "$OUT/scores.npy" "$OUT" "$OUT/peaks"
python ml/probe_stats.py "$OUT/combined.csv"
node ml/sa_scores.js "$SARAGA"/*.pcm > "$OUT/sa.jsonl"
python ml/sa_check.py "$OUT/sa.jsonl"
python ml/test_spectral.py
```

## Findings

The previous contrastive blend remains ahead at 245 first choices and 371 top-three hits. Hard negatives changed standalone top-one hits from 50 to 51 but lost four top-three hits. Direct swaps dropped from three to two for Des and Tilak Kamod and rose from two to three for Bhupali and Deshkar. The peak channels helped standalone classification but hurt blended first choices. Frozen VGGish was ineffective in this setup.

Drone changed 30 tonic decisions in the 575-recording benchmark. There are no reference tonics for those recordings. On the [ten annotated excerpts](sa-check.csv), original Swara got nine pitch classes right, the drone alone three, Swara with drone eight, Swara with fifth eight, and marginalizing Swara scores over ragas eight. The top three drone-adjusted hypotheses covered all ten. The follow-ups used the same small set and cannot establish generalization. Keep production unchanged.

[Per-recording ranks](spectral-predictions.csv) use the original evaluation hashes. Below each row gives rank cutoff, model, hits, accuracy percent, percentage-point difference from Swara and paired 95% interval from resampling 204 groups. Pair sections give hits and direct swaps under full 70-way classification.

```text
204 groups
1 Swara 233 40.5 0.0 (0.0, 0.0)
1 CNN 50 8.7 -31.8 (-36.4, -27.3)
1 Hard 51 8.9 -31.7 (-36.3, -27.0)
1 Drone 236 41.0 0.5 (-0.5, 1.7)
1 RevisedCNN 51 8.9 -31.7 (-36.3, -26.9)
1 MultiCNN 51 8.9 -31.7 (-36.3, -26.9)
1 Swara+CNN 216 37.6 -3.0 (-6.0, 0.0)
1 Swara+Hard 217 37.7 -2.8 (-5.8, 0.2)
1 Revised+Hard 216 37.6 -3.0 (-6.1, 0.2)
1 Multi 212 36.9 -3.7 (-6.7, -0.6)
1 Fifth 235 40.9 0.3 (-0.8, 1.4)
1 PeakCNN 62 10.8 -29.7 (-33.7, -26.0)
1 Swara+Peak 211 36.7 -3.8 (-6.5, -1.2)
1 VGGish 16 2.8 -37.7 (-41.7, -33.7)
1 Swara+VGGish 194 33.7 -6.8 (-9.9, -3.9)
3 Swara 369 64.2 0.0 (0.0, 0.0)
3 CNN 91 15.8 -48.3 (-53.0, -43.6)
3 Hard 87 15.1 -49.0 (-53.7, -44.2)
3 Drone 365 63.5 -0.7 (-1.9, 0.6)
3 RevisedCNN 88 15.3 -48.9 (-53.5, -44.0)
3 MultiCNN 91 15.8 -48.3 (-52.8, -43.6)
3 Swara+CNN 354 61.6 -2.6 (-4.8, -0.4)
3 Swara+Hard 352 61.2 -3.0 (-5.2, -0.7)
3 Revised+Hard 349 60.7 -3.5 (-6.1, -0.8)
3 Multi 348 60.5 -3.7 (-6.3, -0.9)
3 Fifth 371 64.5 0.3 (-0.6, 1.3)
3 PeakCNN 129 22.4 -41.7 (-46.2, -37.2)
3 Swara+Peak 364 63.3 -0.9 (-3.3, 1.6)
3 VGGish 48 8.3 -55.8 (-59.9, -51.6)
3 Swara+VGGish 350 60.9 -3.3 (-6.3, -0.2)
('Des', 'Tilak Kamod') 35
Swara 21 2
CNN 4 3
Hard 4 2
Drone 21 2
RevisedCNN 4 2
MultiCNN 5 1
Swara+CNN 22 3
Swara+Hard 22 3
Revised+Hard 22 3
Multi 21 3
Fifth 21 2
PeakCNN 11 3
Swara+Peak 22 3
VGGish 3 1
Swara+VGGish 18 3
('Bhupali', 'Deshkar') 30
Swara 15 2
CNN 5 2
Hard 4 3
Drone 15 2
RevisedCNN 4 4
MultiCNN 4 4
Swara+CNN 14 5
Swara+Hard 15 5
Revised+Hard 15 4
Multi 15 4
Fifth 15 2
PeakCNN 6 5
Swara+Peak 14 4
VGGish 3 2
Swara+VGGish 14 4
```
