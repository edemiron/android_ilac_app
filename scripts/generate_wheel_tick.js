const fs = require('fs');
const path = require('path');

function generateWheelTickWav() {
  const sampleRate = 44100;
  const durationSec = 0.022; // 22 ms
  const numSamples = Math.floor(sampleRate * durationSec);
  const buffer = Buffer.alloc(44 + numSamples * 2);

  // RIFF header
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + numSamples * 2, 4);
  buffer.write('WAVE', 8);

  // fmt subchunk
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16); // SubChunk1Size (16 for PCM)
  buffer.writeUInt16LE(1, 20);  // AudioFormat (1 = PCM)
  buffer.writeUInt16LE(1, 22);  // NumChannels (1 = Mono)
  buffer.writeUInt32LE(sampleRate, 24); // SampleRate
  buffer.writeUInt32LE(sampleRate * 2, 28); // ByteRate (SampleRate * NumChannels * BitsPerSample/8)
  buffer.writeUInt16LE(2, 32);  // BlockAlign (NumChannels * BitsPerSample/8)
  buffer.writeUInt16LE(16, 34); // BitsPerSample (16 bits)

  // data subchunk
  buffer.write('data', 36);
  buffer.writeUInt32LE(numSamples * 2, 40);

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate; // time in seconds
    
    // Attack-Decay Envelope
    // 0.4ms attack, rapid exponential decay
    const attack = Math.min(1.0, t / 0.0004);
    const decay = Math.exp(-t / 0.0038); // ~4ms half-life for snappy transient
    const env = attack * decay;

    // Component 1: High frequency snap (mechanical impact at 3800 Hz)
    const snap = Math.sin(2 * Math.PI * 3800 * t);
    
    // Component 2: Metallic body tone (wheel ratchet tooth resonance at 1950 Hz)
    const bodyDecay = Math.exp(-t / 0.0065);
    const body = 0.6 * Math.sin(2 * Math.PI * 1950 * t) * bodyDecay;

    // Component 3: Secondary acoustic click harmonic at 5200 Hz (crisp "çıt" bite)
    const harmonicDecay = Math.exp(-t / 0.002);
    const harmonic = 0.45 * Math.sin(2 * Math.PI * 5200 * t) * harmonicDecay;

    // Subtle noise burst for tactile mechanical friction texture
    const noise = (Math.random() * 2 - 1) * Math.exp(-t / 0.0015) * 0.35;

    let sample = (snap * 0.55 + body + harmonic + noise) * env;

    // Clamp to 16-bit range
    sample = Math.max(-1, Math.min(1, sample * 0.9));
    const intSample = Math.floor(sample * 32767);
    buffer.writeInt16LE(intSample, 44 + i * 2);
  }

  const outDir = path.join(__dirname, '..', 'mobile', 'android', 'app', 'src', 'main', 'res', 'raw');
  if (!fs.existsSync(outDir)) {
    fs.mkdirSync(outDir, { recursive: true });
  }
  const outFile = path.join(outDir, 'wheel_tick.wav');
  fs.writeFileSync(outFile, buffer);
  console.log(`Generated ${outFile} (${buffer.length} bytes)`);
}

generateWheelTickWav();
