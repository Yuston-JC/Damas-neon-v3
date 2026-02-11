
class AudioService {
  private ctx: AudioContext | null = null;

  private init() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  private osc(freq: number, type: OscillatorType, startTime: number, duration: number, volume: number) {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    
    gain.gain.setValueAtTime(0, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(startTime);
    osc.stop(startTime + duration);
  }

  playMove() {
    this.init();
    const now = this.ctx!.currentTime;
    this.osc(600, 'sine', now, 0.1, 0.1);
    this.osc(300, 'sine', now, 0.15, 0.05);
  }

  playCapture() {
    this.init();
    const now = this.ctx!.currentTime;
    this.osc(800, 'square', now, 0.05, 0.05);
    this.osc(400, 'square', now + 0.05, 0.15, 0.05);
  }

  playWin() {
    this.init();
    const now = this.ctx!.currentTime;
    [440, 554.37, 659.25].forEach((f, i) => {
      this.osc(f, 'sine', now + i * 0.1, 0.5, 0.1);
    });
  }

  playLose() {
    this.init();
    const now = this.ctx!.currentTime;
    [220, 196, 174.61].forEach((f, i) => {
      this.osc(f, 'sawtooth', now + i * 0.15, 0.6, 0.05);
    });
  }

  playNotify() {
    this.init();
    const now = this.ctx!.currentTime;
    this.osc(1000, 'sine', now, 0.1, 0.05);
    this.osc(1200, 'sine', now + 0.1, 0.1, 0.05);
  }
}

export const audio = new AudioService();
