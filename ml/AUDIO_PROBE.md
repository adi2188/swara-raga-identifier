# Audio and contour benchmark

The experiment uses the 575 rows of evaluation.csv, with performers grouped by the existing group tags across five folds. Predictions are over all 70 labels, including in the two pair breakdowns. Prior experiments used these same folds. These are exploratory results, with no new independent test set.

## Inputs and training

* Frozen [MERT-v1-95M](https://huggingface.co/m-a-p/MERT-v1-95M) receives three two-second excerpts starting at 15%, 50% and 85% of the possible start range. Each is resampled from 16 kHz to 24 kHz and standardized. Layers 3, 6, 9 and 12 contribute per-channel means and standard deviations across all excerpt frames. A linear kernel ridge classifier uses these 6,144 features after training-set centering and row normalization, with penalty 1. This arm needs no tonic, transcription or Swara scores. The upstream pretraining corpus was not audited for overlap. This checkpoint uses standard HuBERT operations with the custom CQT, deepnorm and attention relaxation options disabled. All weights load strictly.
* Contour uses the cached 10 ms melody track and the tonic maximizing Swara's joint scores for each recording. Each fold uses its own Swara fit, so training tracks have in-sample tonic predictions. The short control uses the same approximate positions as MERT, with the benefit of whole-track pitch tracking and tonic estimation. The longer model uses six evenly spaced 16-second excerpts which can overlap. Neither receives a reference tonic.
* Every 500 ms, average soft pitch class memberships with 0.45 semitone Gaussian width. Unvoiced frames contribute zero. This retains some fractional pitch information but loses octave and fine timing within each half second. A three-tap convolution feeds a 48-dimensional, three-head transformer block with learned positions. Mean pooling and a linear classifier predict the label. AdamW trains for 40 epochs with one random window per training recording per epoch, learning rate 0.003, batch size 64, label smoothing 0.05 and seed 123 plus fold. Average logits over windows at inference.
* For each hybrid, standardize each model's scores across classes per recording. Add a quarter of each auxiliary model's standardized scores to Swara. All uses the longer contour model and MERT. The intervals resample whole performer groups 10,000 times on fixed paired predictions. They omit retraining variance and model selection effects.

## Reproduction

Run from the repository root with a fresh OUT directory for each corpus or model change. Use the existing lead evaluation cache including PCM and .hz files. MODEL contains config.json and pytorch_model.bin from m-a-p/MERT-v1-95M revision 12af15fef9d0ac838c3f475bfbbf26d2060dd4f5. Tested with torch 2.8.0 CPU, transformers 4.46.3, NumPy and SciPy.

```sh
export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1
mkdir -p "$OUT"
python ml/lead_eval.py "$CACHE" --probe-scores "$OUT/scores.npy"
python ml/audio_probe.py audio "$CACHE" "$MODEL" "$OUT"
for mode in contour short evaluate
do
  python ml/audio_probe.py "$mode" "$CACHE" "$MODEL" "$OUT" "$OUT/scores.npy"
done
python ml/probe_stats.py "$OUT/predictions.csv"
```

## Results

The best top-1 blend corrected 31 errors and introduced 26. The paired 95% interval across 204 groups includes zero. Adding MERT reduced first-choice accuracy in every fold. Keep the production system unchanged. A longer sequence model operating on tonic-relative audio features could test whether absolute pitch and pooling over time explain these losses. The experiment cannot isolate either cause.

[Per-recording top three predictions](audio-predictions.csv) are keyed by evaluation hash. The first 14 lines below give rank cutoff, model, hits, percent accuracy, change in percentage points versus Swara and paired 95% interval. For each pair the header gives the recording count, then each row gives correct first choices and direct swaps between the two labels. Remaining misses went to other ragas.

```text
204 groups
1 Swara 233 40.5 0.0 (0.0, 0.0)
1 Contour 109 19.0 -21.6 (-25.7, -17.4)
1 Swara+Contour 238 41.4 0.9 (-1.8, 3.5)
1 ShortContour 47 8.2 -32.3 (-36.4, -28.1)
1 MERT 21 3.7 -36.9 (-40.9, -32.7)
1 Swara+MERT 201 35.0 -5.6 (-8.9, -2.4)
1 All 213 37.0 -3.5 (-6.8, -0.3)
3 Swara 369 64.2 0.0 (0.0, 0.0)
3 Contour 213 37.0 -27.1 (-31.3, -22.8)
3 Swara+Contour 368 64.0 -0.2 (-2.0, 1.7)
3 ShortContour 93 16.2 -48.0 (-52.3, -43.5)
3 MERT 54 9.4 -54.8 (-59.0, -50.4)
3 Swara+MERT 349 60.7 -3.5 (-6.3, -0.6)
3 All 354 61.6 -2.6 (-5.2, 0.0)
('Des', 'Tilak Kamod') 35
Swara 21 2
Contour 13 1
Swara+Contour 21 3
ShortContour 12 3
MERT 3 3
Swara+MERT 14 3
All 18 3
('Bhupali', 'Deshkar') 30
Swara 15 2
Contour 10 6
Swara+Contour 16 4
ShortContour 4 5
MERT 2 2
Swara+MERT 14 3
All 15 4
```
