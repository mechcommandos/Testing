import numpy as np

def loudness(samples):
    # BS.1770 K-weighting for a periodic mono signal at 48 kHz.
    z=np.exp(-2j*np.pi*np.fft.rfftfreq(len(samples)))
    response=np.ones_like(z)
    for b,a in [([1.53512485958697,-2.69169618940638,1.19839281085285],[1,-1.69065929318241,.73248077421585]),([1,-2,1],[1,-1.99004745483398,.99007225036621])]:
        response*=np.polynomial.polynomial.polyval(z,b)/np.polynomial.polynomial.polyval(z,a)
    filtered=np.fft.irfft(np.fft.rfft(samples)*response,n=len(samples))
    blocks=np.array([np.mean(filtered[i:i+19200]**2) for i in range(0,len(samples)-19199,4800)])
    absolute=blocks[blocks>10**((-70+.691)/10)]
    gated=absolute[absolute>=absolute.mean()*.1]
    return float(-.691+10*np.log10(gated.mean()))
