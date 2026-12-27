# Swara

Swara suggests Hindustani classical ragas from a recording. It estimates **Sa** (the tonic), uses a neural network to track the lead melody and compares the resulting swaras and phrases with 70 raga profiles. You can listen to the estimated lead and accompaniment separately, adjust Sa, and export the pitch trace or audio tracks. Combined mode uses a trained sequence model to estimate which swara tends to follow the previous two in each raga. It shows the sequences supporting its suggestion. Analysis runs in your browser.

[Methodology and diagrams](docs/methodology.md) · [Source index](docs/sources.md) · [Training instructions](ml/README.md) · [Per-raga results](ml/sequence-evaluation.csv)

## Record directly in Swara

Choose **Record audio** and allow microphone access. Aim for 30–90 seconds of clear melody. Stop whenever you like, or let Swara stop at two minutes. Switching tabs or locking the device stops an active recording. Listen back, save a WAV, record again or choose **Analyze recording**. Save any take you want to keep before discarding it or leaving the page.

Microphone capture runs locally and requires HTTPS or localhost, a microphone and browser support for AudioWorklet. File upload remains available without microphone permission.

## Confidence and feedback

Open **Estimated confidence** under a result to see how often Swara got a similar prediction right in performer-grouped testing. An estimate requires automatic Sa and at least ten seconds of audio. See the [confidence table](ml/confidence.csv).

For uploaded and recorded audio, choose **Do you know the raga?** to confirm, correct or flag a raga outside the library. Only **Send feedback** submits a response. Swara records the suggested and reported labels, analysis mode, automatic or manual Sa setting, confidence if available, model version, timestamp and a random submission ID. The feedback database stores no audio, filename or pitch trace. Responses are unverified and do not automatically retrain the model.

The static local server below supports analysis. Feedback requires the [Worker and D1 database](hosting/README.md).

## Acknowledgements and citations

Swara owes most of its training data and much of its musical vocabulary to **Rajan P. Parrikar** and the [Rajan Parrikar Music Archive](https://www.parrikar.org/). We thank him for preserving these performances, placing them in context and explaining what to listen for. We also acknowledge the vocalists, instrumentalists, accompanists, composers, teachers and collectors whose work the archive documents.

- **Raga outlines.** The [reference notes](docs/sources.md#raga-outlines) credit Sharda, the Scribd compilation, George Howlett’s Raga Junglism and RAGATABLE and explain differences between variants.
- **Recordings.** The [Vijaya Parrikar Library of Indian Classical Music](https://www.parrikar.org/vpl/) and its [catalogue](https://www.parrikar.org/vpl/catalogue/) supplied 120 of the 575 retained excerpts. Another 387 came from listening examples linked in the archive’s [Vault essays](https://www.parrikar.org/vault/). George Howlett’s [Raga Junglism](https://ragajunglism.org/ragas/masterlist/) contributed [68 listening examples](ml/junglism.csv) and melodic patterns. The [recording manifest](ml/evaluation.csv) links each excerpt to its source page and audio file.
- **Musical analysis.** We translated selected discussions of *chalan* (characteristic movement), *nyasa* (resting notes) and melodic phrases into simplified rules. Two central references are Rajan P. Parrikar’s [*Des: Tunes from the Countryside*](https://www.parrikar.org/hindustani/des/) (2001) and [*Short Takes: Bhoopali and Deshkar*](https://www.parrikar.org/hindustani/bhoopali/) (2002). See the [full essay bibliography](docs/sources.md) for individual credits, dates and links.

Swara is an independent interpretation. Its classifications and errors are the project’s responsibility. The [repository license](LICENSE) covers the project code. It grants no rights to the archive’s recordings, essays or images. The repository includes source references and learned parameters. It does not distribute the archive audio or essay text.

## Try it locally

From the repository root, run the following command with Python 3. No model download or training is required.

```sh
python3 -m http.server 3000 --bind 127.0.0.1 --directory dist
```

Open [localhost:3000](http://localhost:3000) and try **Tilak Kamod with drone and percussion**. Switch **Listen to** between the three tracks. Change **Identify raga from** to compare estimates without changing playback. For your own recording, choose a clear 30–90 second passage. Swara analyzes at most the first two minutes.

## Interpreting results

In five-fold testing grouped by performer tags, combined scoring placed the labelled raga first on **233 of 575** excerpts and in the top three on **369 of 575**. Treat the suggestions as a listening aid. The displayed note-overlap percentage measures how much of the detected melody fits a scale. Several ragas can share that scale.

For a closer look, see [how evaluation works](docs/methodology.md#evaluation), [individual predictions](ml/lead-evaluation.csv) and [the two-raga comparisons](ml/pair-evaluation.csv).

## Recognition experiments

On the same 575 excerpts, the best offline blend placed the labelled raga first **245 times (42.6%)**, up from 233 (40.5%) for the browser model. It corrected 36 first choices and introduced 24 errors. The 95% interval for the change spans −0.3 to +4.5 percentage points. These experiments reuse the same folds, so the gain needs independent validation.

Aligning pitch to Sa helped the spectral encoder most. The blend without contrastive loss already reached 244 correct first choices. The browser model remains unchanged.

| Experiment | What we learned |
|---|---|
| [Swara tokens and Pythia](ml/TOKEN_PROBE.md) | Simple note and note-pair counts outperformed frozen language-model features. |
| [MERT and the contour transformer](ml/AUDIO_PROBE.md) | The contour blend gained five first choices. Frozen MERT features from short excerpts reduced accuracy. |
| [Tonic normalization and contrastive learning](ml/CONTRAST.md) | Aligning to Sa raised standalone encoder accuracy from 7.1% to 22.8%. Contrastive training brought it to 24.0%. |
| [Spectrogram CNN, hard negatives, Sa and VGGish](ml/SPECTRAL.md) | Hard negatives had mixed effects on similar ragas. The alternative tonic estimators did not beat the current one on ten annotated clips. |

To check the reported results without downloading audio or weights, run the following from the repository root with Python and NumPy.

```sh
for file in ml/*-predictions.csv; do
  python ml/probe_stats.py "$file"
done
```
