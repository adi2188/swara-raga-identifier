# Swara training and evaluation

Run from the site checkout with Node 24, Python 3, NumPy, SciPy, scikit-learn 1.8, curl and FFmpeg. The private source includes a manifest and individual out-of-fold predictions in evaluation.csv. Only dist is served. No training audio is bundled. Check applicable rights before further reuse.

1. Create a fresh working directory for cached inputs with python ml/collect.py. It reads the Hindustani section of the [VPL catalogue](https://www.parrikar.org/vpl/catalogue/) and selected [essays](https://www.parrikar.org/vault/).
2. Run python ml/audio.py to take at most 90 seconds per selected recording. The new labels in expansion.py use 60-second clips. Up to six matching essay clips per added label supplement available VPL excerpts. To add further labels, update both the archive mappings and the templates in dist/engine.js, then regenerate the feature files. VPL labels come from link text. Article selections use matching filename suffixes and may contain label noise. The inputs change if the archive changes.
3. Run node ml/export.js corpus/*.pcm for pitch tracking and features. Use a clean cache after feature changes.
4. Run node ml/contours.js corpus/*.notes to prepare contour vectors. Run python ml/train.py corpus to create dist/model.js and ml/evaluation.csv. Run node test-library.js and node test.js and node test-wav.js and node test-contour.js. To inspect an individual 16 kHz mono PCM file run node ml/check.js corpus/FILENAME.pcm.

## Musical features

The article slugs in dist/engine.js link to manually interpreted phrase and resting-note cues. The archive uses M for natural Ma and m for raised Ma in many essays. Swara uses m for natural and M for raised. For example, the Des essay distinguishes repose on Re from the characteristic return to lower Ni in Tilak Kamod. Phrase matching uses pitch classes and therefore loses some register information. The app includes simplified templates and does not attempt complete transcriptions.

The scorer tests 70 ragas and 12 tonic hypotheses. It uses YIN pitches, FFT peaks and persistence, note and transition measures, a short-slide heuristic and return motion. A regularized log-linear model fits shared weights by marginalizing the unknown tonic. Inference ranks by the strongest joint tonic and raga score. Scores are uncalibrated. Clips under ten seconds use the rules baseline. Bilawal uses the Shuddha Bilawal recordings. Bibhas refers to the Marwa variant.

## Evaluation

The model reports five-fold out-of-fold results. Grouping uses performer tags from filenames with some aliases normalized. These are approximate identities. Identical first minutes of decoded audio are deduplicated across sources. The resulting 507 excerpts span 70 labels and 10.15 hours. Of these, 120 come from the catalogue and the remainder from the essays. See coverage.csv for sample counts, approximate performer counts and out-of-fold hits per raga. Each fold fits weights and scaling on its training portion only. The rules baseline uses the same revised templates. The deployed model is refit on all rows. This small, imbalanced evaluation does not establish performance on independent collections or improvement for any specific ornament. No audio or article text is sent to the client.

## Pair comparisons

The [Des essay](https://www.parrikar.org/hindustani/des/) describes the return to lower Ni in Tilak Kamod and the importance of Re in Des. The [Bhoopali essay](https://www.parrikar.org/hindustani/bhoopali/) contrasts emphasis on Ga and Re with Deshkar's Dha–Ga coupling and descending approach to Pa. The cues in dist/contour.js encode these distinctions through directed transitions, holding times, turns and slide indicators. Intervals retain their sign across octave boundaries. Gaps over 350 ms and jumps above nine semitones break the contour. This approximates movement between stable pitches and misses some fast ornaments.

Each pair has a separate class-balanced logistic regression. For each outer fold, the general model estimates Sa under the pair restriction. Training-fold means and scales are absorbed into the exported weights. The combined decision adds twice the contour logit to the difference of general scores. This is a ranking heuristic. It does not estimate calibrated probabilities. The main result remains separate.

The comparison rows use the same five grouped folds as the general evaluation. Each row assumes the correct pair is already known.

| Pair | General restricted to pair | Contour only | Combined |
| --- | ---: | ---: | ---: |
| Des / Tilak Kamod | 26/33 | 23/33 | 26/33 |
| Bhupali / Deshkar | 21/28 | 22/28 | 22/28 |

See pair-evaluation.csv for individual predictions. Full-library top-one accuracy was 148/507, with 263/507 in the first three. The prior dataset and candidate set differed, so past accuracy figures are not a controlled comparison. Run node ml/verify.js corpus/*.pcm to check browser feature parity.
