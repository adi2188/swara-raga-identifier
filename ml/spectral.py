"""Unfolded, tuning-corrected log frequency spectra for Swara."""
import csv
import hashlib
import sys
from pathlib import Path
import numpy as np
from scipy.fft import rfft
from scipy.sparse import csr_matrix


def spectrum(path):
    pcm = np.fromfile(path,'<i2').astype('f')
    x = np.lib.stride_tricks.sliding_window_view(pcm,3200)[::1600]
    mag = abs(rfft(x*np.hanning(3200).astype('f'),4096))
    midi = 69+12*np.log2(np.arange(1,2049)*16000/4096/440)
    # Estimate fractional tuning from interpolated spectral maxima.
    i,j = np.where((mag[:,1:-1]>mag[:,:-2]) & (mag[:,1:-1]>mag[:,2:]))
    j += 1
    use = (j>25)&(j<400)&(mag[i,j]>.1*mag[:,26:400].max(1)[i])
    i,j = i[use],j[use]
    a,b,c = np.log1p(mag[i,j-1]),np.log1p(mag[i,j]),np.log1p(mag[i,j+1])
    f = j+.5*(a-c)/np.minimum(a-2*b+c,-1e-6)
    offset = np.angle(np.sum(mag[i,j]*np.exp(2j*np.pi*12*np.log2(f*16000/4096/440))))/(2*np.pi)
    centers = np.arange(36,132,.5)+offset
    bank = np.maximum(0,1-abs(centers[:,None]-midi)*2)
    bank /= bank.sum(1,keepdims=True).clip(1e-6)
    power = (csr_matrix(bank.astype('f'))@mag[:,1:].T).T
    return np.log1p(100*power/power.max(1,keepdims=True).clip(1))


def drone(x):
    # Persistent narrow peaks from four low octaves, relative to local floor.
    p = np.quantile(x[:,:96],.25,axis=0).reshape(4,24).mean(0)
    d = (p-.5*(np.roll(p,2)+np.roll(p,-2)))[::2]
    return (d-d.mean())/d.std().clip(1e-6)


def key(row):
    return hashlib.sha256(row['url'].encode()).hexdigest()[:14]


if __name__=='__main__':
    root,out = map(Path,sys.argv[1:])
    out.mkdir(exist_ok=True)
    for i,r in enumerate(csv.DictReader(open('ml/evaluation.csv'))):
        x = spectrum(root/(key(r)+'.pcm'))
        assert np.isfinite(x).all() and len(x)>=96
        np.save(out/(key(r)+'.npy'),x)
        if i%100==0:
            print(i,flush=True)


def fifth(d):
    # Require evidence at both Sa and Pa to boost a candidate.
    return np.minimum(np.maximum(d,0),np.maximum(np.roll(d,-7,axis=-1),0))
