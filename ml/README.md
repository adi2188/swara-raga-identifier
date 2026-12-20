# Swara training and evaluation

[Project overview](../README.md) · [Methodology and diagrams](../docs/methodology.md) · [Recording credits and essay citations](../docs/sources.md)

Run from the site checkout with Node 24, Python 3, NumPy, SciPy, scikit-learn 1.8, curl and FFmpeg. The private source includes a manifest and individual out-of-fold predictions in evaluation.csv. Only dist is served. No training audio is bundled. Check applicable rights before further reuse.

1. Create a fresh working directory for cached inputs with python ml/collect.py. It reads the Hindustani section of the [VPL catalogue](https://www.parrikar.org/vpl/catalogue/) and selected [essays](https://www.parrikar.org/vault/).
2. Run python ml/audio.py to take at most 90 seconds per selected recording. The new labels in expansion.py use 60-second clips. Up to six matching essay clips per added label supplement available VPL excerpts. To add further labels, update both the archive mappings and the templates in dist/engine.js, then regenerate the feature files. VPL labels come from link text. Article selections use matching filename suffixes and may contain label noise. The inputs change if the archive changes.
3. Run node ml/export.js corpus/*.pcm for pitch tracking and features. Use a clean cache after feature changes.
4. Run node ml/contours.js corpus/*.notes to prepare contour vectors. Run python ml/train.py corpus to create dist/model.js and ml/evaluation.csv. Run node test-library.js and node test.js and node test-wav.js and node test-contour.js. To inspect an individual 16 kHz mono PCM file run node ml/check.js corpus/FILENAME.pcm.

## Musical features

The article slugs in dist/engine.js link to manually interpreted phrase and resting-note cues. The archive uses M for natural Ma and m for raised Ma in many essays. Swara uses m for natural and M for raised. For example, the Des essay distinguishes repose on Re from the characteristic return to lower Ni in Tilak Kamod. Phrase matching uses pitch classes and therefore loses some register information. The app includes simplified templates and does not attempt complete transcriptions.

The scorer tests 70 ragas and 12 tonic hypotheses. It uses YIN pitches, FFT peaks and persistence, note and transition measures, a short-slide heuristic and return motion. A regularized log-linear model fits shared weights by marginalizing the unknown tonic. Inference ranks by the strongest joint tonic and raga score. Scores are uncalibrated. Clips under ten seconds use the rules baseline. Bilawal uses the Shuddha Bilawal recordings. Bibhas refers to the Marwa variant.

## Evaluation

The model reports five-fold out-of-fold results. Grouping uses performer tags from filenames with some aliases normalized. These are approximate identities. Identical first minutes of decoded audio are deduplicated across sources. The 575 excerpts span 70 labels and 10.87 hours. Of these, 120 come from the catalogue, 387 from the essays and 68 from the Raga Junglism manifest. Run `python ml/check_sources.py` to check sources, performer folds and first-choice metrics. See [sequence-evaluation.csv](sequence-evaluation.csv) for the previous and current combined first choices and the new extractor without learned sequences. See coverage.csv for original mix sample counts, approximate performer counts and out-of-fold hits per raga. Each fold fits weights and scaling on its training portion only. The rules baseline uses the same revised templates. The deployed model is refit on all rows. This small, imbalanced evaluation does not establish performance on independent collections or improvement for any specific ornament. No audio or article text is sent to the client.

## Pair comparisons

The [Des essay](https://www.parrikar.org/hindustani/des/) describes the return to lower Ni in Tilak Kamod and the importance of Re in Des. The [Bhoopali essay](https://www.parrikar.org/hindustani/bhoopali/) contrasts emphasis on Ga and Re with Deshkar's Dha–Ga coupling and descending approach to Pa. The cues in dist/contour.js encode these distinctions through directed transitions, holding times, turns and slide indicators. Intervals retain their sign across octave boundaries. Gaps over 350 ms and jumps above nine semitones break the contour. This approximates movement between stable pitches and misses some fast ornaments.

Each pair has a separate class-balanced logistic regression. For each outer fold, the general model estimates Sa under the pair restriction. Training-fold means and scales are absorbed into the exported weights. For Des and Tilak Kamod we display the contour separately and use the general decision. For Bhupali and Deshkar the combined decision adds half the contour logit to the difference of general scores. This is a ranking heuristic. It does not estimate calibrated probabilities. The main result remains separate.

The comparison rows use the same five grouped folds as the general evaluation. Each row assumes the correct pair is already known.

| Pair | General restricted to pair | Contour only | Combined |
| --- | ---: | ---: | ---: |
| Des / Tilak Kamod | 28/35 | 25/35 | 28/35 |
| Bhupali / Deshkar | 24/30 | 23/30 | 24/30 |

See pair-evaluation.csv for individual predictions. Full-library top-one accuracy was 178/575, with 329/575 in the first three. The latest profile revision reused the same folds and recordings. These development results informed the feature and pair weighting choices. Run node ml/verify.js corpus/*.pcm to check browser feature parity.

## Continuous pitch and lead separation

The browser decodes up to two minutes of analysis input into 16 kHz mono. Playback of the original retains the full file. The worker runs dist/melody.js with centered 1,024-sample Hann windows and a 160-sample hop. Peak interpolation and harmonic support propose fundamentals from roughly 75 Hz to 1.2 kHz. A dynamic program selects a continuous path with an unvoiced state. A background estimate suppresses persistent peaks, and a low-novelty check allows gaps during a steady drone. The pitch CSV has one row per 10 ms and a blank frequency for gaps. The analysis window spans 64 ms, so adjacent estimates overlap substantially.

The lead waveform uses soft masks around the tracked harmonics and overlap-add synthesis with the original phase. The backing track is the residual. The two sum to the mono input before WAV quantization and clipping. These are estimates. Coincident harmonics, loud moving accompaniment, missing fundamentals and sustained tones can cause leakage or incorrect pitch selection. A single pitch path cannot follow multiple independent soloists.

The neural candidate model scores competing pitches before path decoding. The lead classifier uses stable runs of at least 80 ms from the continuous track. It retains the original spectral summary for drone and tonic evidence. The CSV and graph preserve the unrounded path. Combined mode adds tonic, sequence and trajectory evidence to the mean score for each raga and tonic. It uses lead notes for swara and phrase displays. The original mix option preserves the previous analysis. Short clips under ten seconds use the selected note source with the rules scorer. Pair classifiers train on the original mix and should be considered exploratory on lead notes.

The shipped neural extractor can be rebuilt with the following commands. Its training signal comes from deterministic synthetic mixtures. The phrase model learns from the archive after extracting the new pitch tracks. Neither uses Saraga for training.

```sh
node ml/mixtures.js /tmp/swara-candidates.f32
OPENBLAS_NUM_THREADS=1 python ml/predominant.py /tmp/swara-candidates.f32
node ml/mixtures.js --evaluate
```

After the main training run, reproduce lead training from the same PCM cache with the following commands.

```sh
node ml/cache-track.js corpus/*.pcm
node ml/paths.js corpus/*.pcm
node ml/rescore.js corpus/*.pcm
OPENBLAS_NUM_THREADS=1 python ml/lead_eval.py corpus
python ml/verify_phrases.py corpus
node test-phrases.js
node test-melody.js
node test-listen.js
```

The first command skips waveform rendering while retaining the same pitch estimates. The path and rescoring commands save trajectory features and both ranker inputs. The Python command uses the exact fold assignments from evaluation.csv, checks the original predictions, writes lead-evaluation.csv and refits dist/lead-model.js and dist/phrases.js. Test clips with insufficient stable lead notes fall back to mix predictions. These tests use raga labels only. They cannot establish separation quality or pitch accuracy on the archive because it has no reference stems or frame-level pitch annotations.

On the 575 deduplicated recordings, all had enough lead notes. The existing performer-grouped evaluation returned the following counts. Combined is the default for recordings of at least ten seconds when both tracks are usable. The same evaluation informed that default, so these are development results.

| Source | First choice | First three |
| --- | ---: | ---: |
| Original mix | 178/575 (31.0%) | 329/575 (57.2%) |
| Lead melody | 205/575 (35.7%) | 325/575 (56.5%) |
| Combined | 233/575 (40.5%) | 369/575 (64.2%) |
| Parrikar subset, combined | 207/507 (40.8%) | 326/507 (64.3%) |
| Raga Junglism subset, combined | 26/68 (38.2%) | 43/68 (63.2%) |

To reproduce the v10 tracker comparison, use a separate cache with the v10 .tracked, .hz, .path, .fit and .lead observations from commit c8f3697. Run the current lead_eval.py on that cache in a separate checkout so its exports stay separate. The without_phrases column is the first choice before adding the Markov scores. The model weights and phrase scores use only training-fold recordings for each evaluation row.

The six-second synthetic regression test combines a sliding tone with vibrato, a two-tone drone and rhythmic noise. The pitch test measures absolute cents error against the known instantaneous fundamental. The waveform gain is ten times the base-10 log of the original squared error divided by the separated squared error, using the known dry melody as reference. The separate pause and sustained-tone tests exercise unvoiced detection.

## Re-evaluating outline changes

For repeated experiments with unchanged recordings and pitch extractors, run `node ml/cache-track.js corpus/*.pcm` after the mix export, then `node ml/rescore.js corpus/*.pcm` after each profile change. This reuses saved notes and spectra for both tracks. Run both training scripts again. Regenerate all observations and curves whenever the audio or pitch extractors change. [Methodology](../docs/methodology.md) describes the 46 features and fold-specific pitch distributions.

## Pitch and independent checks

Run `node test-pitch.js` to exercise clean, ornamented, drone, weak-fundamental and competing-melody signals at three tonics. The shipped octave weights are generated by `OPENBLAS_NUM_THREADS=1 python ml/octave.py`. Regenerate the pitch cache and path files if these weights change. Columns ending in _pc in lead-evaluation.csv use C = 0 through B = 11.

Run `node ml/independent.js DIRECTORY/*.pcm` on the [independent excerpts](../docs/sources.md#independent-evaluation-audio). Name each mono signed 16-bit little-endian PCM file after its raga, with sibling .tonic (Hz) and .pitch (225 Hz tab-separated timestamp and Hz) files. The script reports the top three unique ragas, the first choice using the reference Sa and agreement counts. The reference tonic is only used for comparison and the manual-Sa run.
