# Does a small text model improve Swara?

This offline experiment uses the same 575 recordings, 70 labels and five group folds as the lead evaluation. Each fold fits Swara on the training partition and estimates Sa for both partitions by maximizing its joint score over raga and tonic. Training examples therefore have in-sample tonic estimates. No reference tonic or test label is supplied to the encoder.

```text
Tracked pitches → subtract estimated Sa → pitch class
                                            ├─ note and adjacent pair counts → ridge classifier
                                            └─ spaced swara letters → frozen Pythia → ridge classifier
```

The [Pythia-14m](https://huggingface.co/EleutherAI/pythia-14m) arm maps ascending chromatic pitch classes to individual space-prefixed tokens in the order S r R g G m M P d D n N. A NumPy implementation of its six GPT-NeoX blocks processes non-overlapping windows of 128 notes. The classifier uses the mean and standard deviation of contextual states across the recording. The count arm uses square roots of normalized frequencies. Both arms center features on training means, normalize each recording to unit length and use linear kernel ridge with penalty 1. Blends add 0.25 times the probe score to Swara after standardizing each score vector across classes.

| Model | First choice | In first three |
|---|---:|---:|
| Swara | 233 | 369 |
| Counts | 149 | 255 |
| Pythia | 108 | 195 |
| Swara + counts | 236 | 383 |
| Swara + Pythia | 219 | 368 |

These are exploratory comparisons on existing folds. Both probes depend on Swara for Sa. They discard octave, timing, pitch bends and uncertainty. This tests symbolic alignment with a frozen text model, leaving learned audio projections and continuous pitch encoders untested. No browser deployment or latency measurement was performed.

[RagaLakshanaLLM](https://huggingface.co/sgattup/RagaLakshanaLLM) is a separate Llama 3.2 3B adapter. Its card describes 35+ instruction pairs and gives no held-out audio benchmark. It was reviewed but was not run here.

## Reproduction

Use the local feature cache for lead evaluation and install safetensors alongside the existing Python dependencies. Set MODEL to a snapshot directory containing model.safetensors and tokenizer.json from EleutherAI/pythia-14m revision cf967c0a9a04383db6f7b1108d86b2962634b4ac. From the repository root run

```sh
export OPENBLAS_NUM_THREADS=1
python ml/lead_eval.py "$CACHE" --probe-scores /tmp/fold_scores.npy
python ml/token_probe.py "$CACHE" "$MODEL" /tmp/fold_scores.npy
```

Regenerate scores whenever the cache or evaluation rows change. The score file contains training and test scores and must only be used with its corresponding fold masks.

## Paired changes relative to Swara

The counts blend corrected 39 first choices and broke 36 previously correct ones. It added the correct raga to 37 shortlists and displaced it from 23. The Pythia blend corrected 26 first choices and broke 40. It added 31 correct shortlist entries and displaced 32. The three net first-choice gains from counts are too few to justify a release on their own.
