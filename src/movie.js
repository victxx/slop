import {
  Output,
  BufferTarget,
  Mp4OutputFormat,
  WebMOutputFormat,
  VideoSample,
  VideoSampleSource,
  AudioBufferSource,
  canEncodeVideo,
  canEncodeAudio,
} from 'mediabunny';

export async function begin(track, mix, failed, countBytes) {
  if (!window.MediaStreamTrackProcessor || !window.VideoEncoder || !window.AudioEncoder) return null;
  const { width, height } = track.getSettings();
  const picture = { width: width || 1920, height: height || 1080, bitrate: 10000000, frameRate: 30 };
  const sound = { sampleRate: 48000, numberOfChannels: 1, bitrate: 128000 };
  async function supported(v, a) {
    return (await canEncodeVideo(v, picture)) && (await canEncodeAudio(a, sound));
  }
  const mp4 = await supported('avc', 'aac');
  if (!mp4 && !(await supported('vp8', 'opus'))) return null;
  const target = new BufferTarget();
  const output = new Output({
    format: mp4 ? new Mp4OutputFormat({ fastStart: 'in-memory' }) : new WebMOutputFormat(),
    target,
  });
  const video = new VideoSampleSource({
    codec: mp4 ? 'avc' : 'vp8',
    bitrate: picture.bitrate,
    sizeChangeBehavior: 'contain',
    latencyMode: 'realtime',
    onEncodedPacket: (packet) => countBytes(packet.byteLength),
  });
  const audio = new AudioBufferSource({ codec: mp4 ? 'aac' : 'opus', bitrate: sound.bitrate });
  output.addVideoTrack(video);
  output.addAudioTrack(audio);
  let reader;
  try {
    await output.start();
    reader = new MediaStreamTrackProcessor({ track, maxBufferSize: 1 }).readable.getReader();
  } catch (error) {
    await output.cancel().catch(() => {});
    throw error;
  }
  let origin,
    clock = Infinity,
    last = -1,
    closed = false;
  const events = [],
    pending = [];
  // VideoFrame timestamps are monotonic but don't share performance.now()'s
  // origin. The shortest delivery time excludes stalls in the JS event loop.
  async function capture() {
    while (!closed) {
      const { done, value: frame } = await reader.read();
      if (done) break;
      try {
        origin ??= frame.timestamp;
        const time = (frame.timestamp - origin) / 1e6;
        if (time <= last) continue;
        clock = Math.min(clock, performance.now() / 1000 - time);
        while (pending.length && pending[0].paint <= clock + time) {
          const { tones } = pending.shift();
          events.push({ time, tones });
        }
        const sample = new VideoSample(frame, { timestamp: time, duration: 1 / 30 });
        try {
          await video.add(sample);
        } finally {
          sample.close();
        }
        last = time;
      } finally {
        frame.close();
      }
    }
  }
  const running = capture();
  running.catch((e) => {
    if (!closed) failed(e);
  });
  const cues = [];
  return {
    state: 'recording',
    cue(tones) {
      cues.push(tones);
    },
    painted() {
      const paint = performance.now() / 1000;
      for (const tones of cues) pending.push({ paint, tones });
      cues.length = 0;
    },
    async stop() {
      closed = true;
      this.state = 'inactive';
      try {
        await reader.cancel();
        await running;
        if (last < 0) throw Error('Missing video frames');
        video.close();
        await mix(audio, events, last + 1 / 30);
        audio.close();
        await output.finalize();
        return new Blob([target.buffer], { type: mp4 ? 'video/mp4' : 'video/webm' });
      } catch (error) {
        await output.cancel().catch(() => {});
        throw error;
      }
    },
    cancel() {
      closed = true;
      reader.cancel().catch(() => {});
      output.cancel().catch(() => {});
    },
  };
}
