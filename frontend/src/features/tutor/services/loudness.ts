/** How loud a sound is right now, from 0 to 1 (root mean square). */
export function loudness(analyser: AnalyserNode): number {
  const samples = new Uint8Array(analyser.fftSize);
  analyser.getByteTimeDomainData(samples);
  const sum = samples.reduce((total, sample) => total + ((sample - 128) / 128) ** 2, 0);
  return Math.sqrt(sum / samples.length);
}
