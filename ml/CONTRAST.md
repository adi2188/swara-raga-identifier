# Tonic-normalized contrastive audio embeddings

The blend with Swara gained 12 correct first choices in 575 recordings. The otherwise identical blend without contrastive loss gained 11. The strongest result is the value of estimating Sa for this encoder. These repeated development folds cannot establish performance on new users' recordings.

| Model | First | First three |
|---|---:|---:|
| Swara | 233 | 369 |
| Absolute pitch | 41 | 83 |
| Relative to Sa | 131 | 246 |
| Relative with contrastive loss | 138 | 256 |
| Swara + absolute | 199 | 352 |
| Swara + relative | 244 | 367 |
| Swara + relative with contrastive loss | 245 | 371 |

## Paired first-choice changes

| Change | Corrected | Lost | Change in percentage points | 95% interval |
|---|---:|---:|---:|---:|
| Absolute to relative | 110 | 20 | +15.7 | +12.0 to +19.2 |
| Add contrastive loss to relative encoder | 18 | 11 | +1.2 | −0.7 to +3.3 |
| Add contrastive loss to relative blend | 8 | 7 | +0.2 | −1.2 to +1.7 |
| Swara to contrastive blend | 36 | 24 | +2.1 | −0.3 to +4.5 |

The contrastive blend gained 2, 2, 2, 2 and 4 first choices across folds. Among 35 Des and Tilak Kamod recordings, correct predictions rose from 21 to 22 but direct swaps rose from two to three. Among 30 Bhupali and Deshkar recordings, 15 correct and two direct swaps were unchanged. All 70 labels remained eligible. Intervals resample the 204 group tags with replacement 10,000 times on fixed predictions. They omit retraining and model selection uncertainty.

## Method

1. From 16 kHz PCM, take 200 ms Hann windows every 100 ms. Interpolate spectral peaks, weight by magnitude to power 1.4, estimate fractional tuning from circular pitch residuals and fold into 36 bins per octave. Smooth across pitch. This retains contributions from accompaniment and discards register.
2. Rotate by the tonic maximizing Swara's joint raga and tonic score within each fold. The absolute control skips rotation. The relative arms depend on Swara, including its in-sample tonic predictions on training data. Held-out labels never select the tonic. The gain from this step may include information from the supervised Swara model.
3. Sample eight evenly spaced 16-second windows. Encode pitch means, variation, absolute changes and directed transitions at a 300 ms lag. Standardize using training windows only. A two-layer network maps the 252 features through 128 hidden units into a 64-dimensional unit vector. These window summaries discard longer phrase order.
4. For each fold and arm, fit three matching seeds for 60 full-batch AdamW updates with one random window per training recording per step. Train a cosine classifier with label smoothing. The contrastive arm adds half the supervised contrastive loss at temperature 0.12. Positives share a label across different group tags. Other ragas are negatives. Exclude same-group same-label comparisons and omit anchors without positives from this loss.
5. Average window embeddings and normalize within a model. Average cosine scores across seeds. For blends, add a quarter of the standardized auxiliary scores to standardized Swara scores, using each recording's 70 classes for standardization. Embedding spaces are specific to the fold and seed.

## Reproduce

Run from the repository root with the existing PCM and lead evaluation cache, NumPy, SciPy and PyTorch 2.8 CPU. Use a fresh OUT directory. The CSV contains [held-out predictions](contrast-predictions.csv) keyed by evaluation hash.

```sh
export OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1
mkdir -p "$OUT"
python ml/lead_eval.py "$CACHE" --probe-scores "$OUT/scores.npy"
python ml/contrast.py "$CACHE" "$OUT"
python ml/contrast.py "$CACHE" "$OUT" "$OUT/scores.npy"
python ml/contrast_checks.py "$OUT"
python ml/probe_stats.py "$OUT/predictions.csv"
```
