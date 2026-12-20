# How Swara identifies a raga

[Project overview](../README.md) · [Archive citations](sources.md) · [Training instructions](../ml/README.md)

A singer can choose any comfortable pitch for Sa. Two ragas can share all their notes. A tanpura can produce a steadier pitch than the singer. Each of these facts shaped the design. Swara considers several possible tonics, scores how the melody moves between notes and analyzes both the original sound and an estimated lead line.

## From a listening experiment to a browser app

We began with synthesized phrases whose pitches and tonic we knew. A waveform pitch detector recovered the notes, and a weighted set of rules ranked 16 ragas. These examples helped catch pitch and audio-format errors. Real performances introduced additional uncertainty from tuning, slides, drones and overlapping instruments.

We then fitted shared scoring weights on 137 archival excerpts, expanded to 197 with two dedicated pair comparisons, and assembled 507 excerpts across 70 ragas. That stage added a second pitch tracker and a second set of fitted weights. We subsequently added 68 Raga Junglism clips and retained all 70 labels. The two paths use the same musical profiles. The graph below separates work done during training from work done for each listener.

```mermaid
flowchart TD
  subgraph Offline["Offline training"]
    A["VPL catalogue and essay recordings"] --> B["Decode, label and deduplicate"]
    J["Raga Junglism clips"] --> B
    K["Pakad and chalan from Raga Junglism and the Rag table"] --> D
    C["Parrikar essays"] --> D["Hand-coded raga profiles"]
    B --> E["Extract mix and lead features"]
    D --> E
    E --> F["Fit and evaluate by performer group"]
    F --> G["Export JavaScript model weights"]
  end
  subgraph Local["Listener's browser"]
    H["Audio file"] --> I["Analyze first two minutes"]
    I --> J["Score raga and Sa candidates"]
    J --> K["Ranked suggestions and swaras"]
    I --> L["Pitch trace and audio tracks"]
  end
  G --> J
  D --> J
```

The static application lives in [dist](../dist/). Python fits the models offline. The training scripts call the same JavaScript feature functions used by the app. The browser loads the fitted parameters with the page and processes the listener’s file locally.

## Building the corpus

1. **Find recordings.** [collect.py](../ml/collect.py) reads the Hindustani section of the Vijaya Parrikar Library catalogue and follows artist pages. [audio.py](../ml/audio.py) also selects music examples linked by the essays. [expansion.py](../ml/expansion.py) maps specific filename suffixes to raga names. Selection is curated and capped, so this corpus covers only a portion of the archive.
2. **Normalize labels.** For example, Bhoop and Bhoopali map to Bhupali. The article context matters when a name has multiple forms. Swara’s Bibhas profile follows the Marwa variant discussed in [*The Marwa Matrix*](https://www.parrikar.org/hindustani/marwa/). Source labels and filename tags can contain errors.
3. **Standardize the signal.** FFmpeg converts each opening excerpt to mono, signed 16-bit PCM at 16 kHz. The original selection uses up to 90 seconds and most added labels use up to 60 seconds. The collector skips decodes shorter than ten seconds.
4. **Remove duplicates.** Some artist pages and essays link to identical performances. [train.py](../ml/train.py) compares SHA-256 hashes of the first 60 seconds of decoded samples, or all available samples for shorter clips. This removed 14 of the original 521 Parrikar excerpts. Different edits or encodings of one performance can still survive. The manifest records the full decoded excerpt hash.
5. **Preserve provenance.** The retained 10.87 hours comprise 120 catalogue excerpts, 387 essay-linked excerpts and 68 Raga Junglism examples. Of 73 directly linked MP3s, we excluded the alternate Bibhas form and four clips with fewer than six stable notes or fewer than four distinct pitch classes in the mix detector. We used the linked clips only and skipped embedded videos. The [source index](sources.md) gives page-level credits. The [manifest](../ml/evaluation.csv) connects each recording to a label, performer group and validation fold.

## Encoding musical knowledge

The essays informed the choice of features through manual reading. No text model ingests the prose. Each [profile](../dist/engine.js) contains a name, simplified ascending and descending movements, phrase cues, and where available resting notes and an essay link. These are deliberately compact approximations. Artists and schools can differ in how they render a raga.

The [outline references](sources.md#raga-outlines) informed a second review. In the library, ↓ indicates a lower octave and ↑ an upper octave. In the source these are prefixes `.` and `^`. Scoring strips the prefixes.

Swara uses the following internal notation in semitone order relative to Sa.

| Semitones | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Code | S | r | R | g | G | m | M | P | d | D | n | N |
| Swara | Sa | komal Re | Re | komal Ga | Ga | Ma | tivra Ma | Pa | komal Dha | Dha | komal Ni | Ni |

Check each essay’s notation before transcribing it. For example, [*Short Takes: Malkauns*](https://www.parrikar.org/hindustani/malkauns/) uses uppercase M for natural Ma and lowercase m for raised Ma. Swara uses the opposite case convention for Ma.

### Worked example: Bhupali and Deshkar

Both use Sa, Re, Ga, Pa and Dha. In [*Short Takes: Bhoopali and Deshkar*](https://www.parrikar.org/hindustani/bhoopali/), Parrikar describes the weight of Ga and Re in Bhoopali and the prominence of Dha in Deshkar. Swara asks which notes the performer holds, where they arrive from and whether the next movement reverses direction.

```mermaid
flowchart TD
  A["Shared swaras: Sa Re Ga Pa Dha"] --> B["Inspect successive pitch events"]
  B --> C["Long Ga or Re, rising approach to Pa"]
  B --> D["Prominent Dha, Dha to Ga, descending arrival on Pa"]
  C --> E["Evidence for Bhupali"]
  D --> F["Evidence for Deshkar"]
  E --> G["Compare with the general ranking"]
  F --> G
```

A single gesture is only one piece of evidence. In the other comparison, [*Des: Tunes from the Countryside*](https://www.parrikar.org/hindustani/des/) informs the emphasis on Re in Des and the characteristic return through Ga and Sa to lower Ni in Tilak Kamod. The main phrase matcher collapses octaves. The pair classifier retains the direction of individual intervals.

## From samples to pitch

[app.js](../dist/app.js) decodes the file with Web Audio and averages the channels for analysis. The [worker](../dist/track-worker.js) processes up to 120 seconds at 16 kHz. Original playback can continue beyond the analyzed segment.

```mermaid
flowchart TD
  A["Mono samples"] --> B["Waveform periodicity every 30 ms"]
  A --> C["Windowed spectrum every 10 ms"]
  A --> D["Persistent spectral peaks for tonic evidence"]
  B --> E["Stable mix notes"]
  C --> F["Harmonic candidates plus unvoiced state"]
  F --> Q["Continuous pitch path"]
  Q --> G["Neural octave check"]
  G --> R["Fractional pitch and temporal movement"]
  R --> T["Sa estimate"]
  D --> T
  R --> U["Combined ranking"]
  T --> U
  M --> U
  N --> U
  G --> H["Lead notes and slides"]
  G --> I["Soft harmonic mask"]
  A --> I
  I --> J["Estimated lead waveform"]
  A --> K["Subtract lead from mono input"]
  J --> K
  K --> L["Accompaniment estimate"]
  E --> M["Mix ranker"]
  H --> N["Lead ranker"]
  D --> M
  D --> N
```

### Original mix

The [waveform detector](../dist/engine.js) uses a YIN-style normalized difference function. It compares a short waveform with delayed copies, finds an early local minimum below 0.22 and refines the delay by parabolic interpolation. Frequency is sample rate divided by the estimated period. Three consecutive 30 ms observations in the same tuned semitone form the minimum stable run. Periodicity from accompaniment can dominate this estimate.

The algorithm draws on Alain de Cheveigné and Hideki Kawahara (2002), [“YIN, a fundamental frequency estimator for speech and music”](https://doi.org/10.1121/1.1458024), *Journal of the Acoustical Society of America*, 111(4), 1917–1930.

### Continuous lead and separation

[melody.js](../dist/melody.js) uses 1,024-sample Hann windows, 160 samples apart. Each estimate covers 64 ms of audio. A 10 ms step gives overlapping observations of slides and oscillations.

1. Average a subsample of spectra to estimate persistent energy. Attenuate persistent bins and mark regions that resemble only the background when the recording contains movement elsewhere.
2. Refine spectral peaks between FFT bins. Score candidate fundamentals using support from up to eight harmonics. Keep up to seven candidates and an unvoiced option.
3. Use dynamic programming to maximize cumulative evidence with a penalty for pitch jumps. Trace back through the best path. Export the unrounded frequencies to CSV with blank entries at gaps.
4. Apply a soft mask near up to 28 harmonics of the selected pitch. Preserve phase, invert the transform and normalize overlapping windows. Subtract the lead estimate from the mono input to obtain the residual accompaniment.
5. Group stable lead pitches lasting at least 80 ms for classification. A short transition with intermediate pitches can mark a slide. The classifier uses this pitch path directly, so offline training can skip waveform reconstruction.

The pitch trace captures finer motion than the stable-note representation. A single path cannot follow two soloists at once. Shared harmonics can leak across tracks, and the tracker can briefly follow percussion or a drone. The two signals reconstruct the input before WAV clipping and quantization.

## Scoring a recording

A frequency of 440 Hz maps to MIDI pitch 69. For any positive frequency `f`, Swara computes `69 + 12 × log₂(f / 440)`. A circular mean of fractional semitone positions estimates the recording’s tuning offset. After subtracting that offset and rounding, Swara tries all twelve pitch classes as Sa unless the listener supplies one. This produces up to **840 raga and tonic combinations**.

[features.js](../dist/features.js) builds 46 numbers per combination.

| Features | Count | Evidence |
| --- | ---: | --- |
| Profile match | 4 | Rule score, scale fit adjusted for scale size, directional steps and coverage |
| Spectral summaries | 18 | Six measures each for peak energy, persistence and bass energy, including Sa, Pa, Ma and energy outside the scale |
| Movement and duration | 6 | Resting notes, phrase pairs and triples, slide destinations, returns and phrase hits |
| Spectral contrast | 15 | Five measures per channel covering the scale, shared ascent and descent notes, resting notes, Sa and drone support |
| Additional movement patterns | 3 | Three-note pakad hits, three-note chalan hits and four-note matches in either collection |

We match contiguous pitch classes within a fragment, preserving note order. We divide each count by the valid transition count plus five. The [reference notes](sources.md#additional-listening-examples-and-phrase-references) describe the sources. Gaps and excessive leaps reset the match.

A step can occur in either outline in its written order because both can contain turns. A gap over 240 ms or leap over nine semitones breaks a phrase. Step matches are limited to six semitones.

The rule score weights scale fit by 40%, coverage by 19%, directional movement by 16%, phrase hits by 13%, Sa emphasis by 8% and ending on Sa by 4%. Square-root duration weighting reduces the influence of a single long note. Clips under ten seconds use this score directly.

### Learning the weights

The training label identifies the raga but does not specify Sa. The model learns a shared vector of weights across all profiles. For a feature vector `x`, its score is the dot product `w · x`. For each recording the training loss is

```text
logsumexp(scores for all ragas and tonics)
− logsumexp(scores for the labelled raga across all tonics)
```

This lets several possible tonics contribute during training. [train.py](../ml/train.py) scales features using the training fold, adds a squared-distance penalty toward a prior favoring the rule score and tonic energy, and optimizes with L-BFGS-B. The scale factors are absorbed into the exported weights. [lead_eval.py](../ml/lead_eval.py) fits a separate set on lead features.

The mix model blends 70% of the full linear weights with 30% from a fit using only the original 28 features. This limits the influence of spectral contrast in the presence of accompaniment. The lead model uses the full fit.

Each model also learns a pitch distribution per raga. We log-transform the three 12-bin histograms with a 0.003 offset, remove each channel mean and normalize the 36 values together to unit length. For each training excerpt we rotate these vectors to each possible Sa and average them using the softmax of the labelled raga’s tonic scores. We sum aligned vectors by raga and divide by the number of examples plus three to reduce the influence of sparse classes. Each candidate receives four times the dot product with its corresponding template. All templates are learned inside the training fold.

At inference the combined mode averages scores for the same raga and tonic, then adds the tonic and movement terms described below. Each raga’s strongest tonic determines its rank. Combined mode displays the lead notes and is available when both tracks have enough evidence and the clip lasts at least ten seconds. The note-overlap percentage describes scale fit. It is not a probability of correctness.

### Tonic and movement model

The [octave detector](../ml/octave.py) is an eight-unit neural classifier trained on 24,000 synthetic harmonic profiles. It checks an existing pitch candidate for evidence that its fundamental lies one octave lower. Correction requires sustained support for at least 100 ms. It runs before harmonic masking. It cannot choose between two simultaneous soloists.

The [trajectory extractor](../dist/trajectory.js) processes voiced pitch every 10 ms, even during short runs excluded from the stable-note list. It distributes fractional pitches between adjacent semitones. Nine histograms capture pitch, steady regions, glides, small reversals, four categories of motion over 300 ms and phrase endings. These are local indicators of ornaments. They do not classify named ornament techniques. Square-root normalization, rotation by each possible Sa and centering produce a 108-value vector. A dot product with a learned, regularized raga template contributes to the ranking.

The [dedicated Sa estimator](../ml/trajectory.py) scores 12 tonic candidates from spectral energy, persistence, bass, continuous pitch and steady regions. Training uses soft tonic estimates from the two rankers conditioned on the labelled raga within each training fold. At inference the Sa model uses audio alone. Its score is added to the joint ranking, leaving alternative tonics available. Manual selection restricts all candidates to one tonic. The app shows both estimates in combined mode. This is weak supervision because the 575 recordings lack verified tonic labels.

### Optional pair models

[contour.js](../dist/contour.js) measures signed intervals, direction of arrival, holds, turns and slide destinations. A gap longer than 350 ms or a jump larger than nine semitones breaks a local contour. [pairs.py](../ml/pairs.py) fits a separate class-balanced logistic regression for each pair. For Des and Tilak Kamod the contour vote is shown separately because combining it reduced correct choices from 26 to 23 in a previous 33-recording experiment. For Bhupali and Deshkar the comparison adds half the contour logit to the difference in general scores. This heuristic always chooses between the two names. It leaves the main ranking unchanged.

## Evaluation

Five-fold grouped cross-validation keeps recordings with the same normalized performer tag together. Each fold fits its own scales and weights on the other four folds. After evaluation the release models are refitted on all available examples. The archive tags approximate performer identity. Unrecognized aliases and related performances can cross folds.

| Input | Correct first | Correct within three |
| --- | ---: | ---: |
| Original mix | 178/575 (31.0%) | 329/575 (57.2%) |
| Lead melody | 199/575 (34.6%) | 323/575 (56.2%) |
| Combined | 213/575 (37.0%) | 348/575 (60.5%) |
| Parrikar subset, combined | 191/507 (37.7%) | 306/507 (60.4%) |
| Raga Junglism subset, combined | 22/68 (32.4%) | 42/68 (61.8%) |

Version 9 got 204 first choices and 340 top-three hits overall. On Parrikar the change was 180 to 191 first choices and 297 to 306 top-three hits. On Raga Junglism the change was 24 to 22 first choices and 43 to 42 top-three hits. We preserved their fold assignments and assigned new performer tags by a deterministic hash. The subset rows are grouped cross-validation results with both sources in training. They do not measure transfer to an entirely new archive. Model choices used these development folds. See [individual predictions](../ml/lead-evaluation.csv).

On the same 575 recordings the octave-corrected rankers alone reached 208 first and 337 top-three results. Adding only tonic evidence gave 209 and 347. Adding only movement gave 213 and 341. Combining both gave 213 and 348. These comparisons used the same development folds to select model settings.

### Independent audio check

For [five Saraga excerpts](../ml/saraga-evaluation.csv) outside the training corpus, both the dedicated and joint Sa estimates agreed with the supplied tonic pitch class on all five. Version 9 and the updated version each placed two first and four in the top three. The supplied tonic also gave two first choices. With only five performances by three artists these results cannot establish generalization.

Of 34,398 reference-voiced frames sampled at 10 ms, the new tracker agreed within 50 cents on 15,991 (46.5%), down from 16,250 (47.2%). Rounded pitch-class agreement relative to the supplied tonic was unchanged at 23,192 (67.4%). Unvoiced predictions count as misses. The reference pitch and tonic are automated estimates, so these are agreement figures. The synthetic weak-fundamental stress test improved from 0 to 2,256 of 2,400 frames within 50 cents. The competing-melody test stayed at 1,763. We used the weak-fundamental fixture in development.

With the correct pair supplied in advance, the pair models got 28 of 35 Des or Tilak Kamod examples and 24 of 30 Bhupali or Deshkar examples right. These are easier tasks than searching all 70 ragas. See [pair predictions](../ml/pair-evaluation.csv).

The archive supplies raga labels, but no isolated reference stems or frame-level pitch labels. [The synthetic test](../test-melody.js) therefore uses a known sliding tone with vibrato, drone and rhythmic noise. On that mixture, median absolute pitch error was about 2.3 cents and the estimated lead improved signal-to-noise ratio by about 11.5 dB. Those figures apply to that test signal only.

## Reproduction and release

For local playback, follow the [quick start](../README.md). For retraining, see [the offline workflow](../ml/README.md). Use recordings you have the right to process. The live archive can change, so compare the regenerated manifest and hashes with the committed evaluation before comparing scores.

The exported [mix model](../dist/model.js) and [lead model](../dist/lead-model.js) travel with the HTML and scripts. Serve only the static application directory. Keep audio caches outside the served directory. The following checks run without downloading archive recordings.

```sh
node test.js
node test-wav.js
node test-library.js
node test-contour.js
node test-melody.js
node test-listen.js
```
