class VoiceInput extends AudioWorkletProcessor {
  constructor() {
    super();
    this.block=new Float32Array(480);
    this.n=0;
  }
  process(inputs) {
    const samples=inputs[0]?.[0];
    if(samples)for(const value of samples){
      this.block[this.n++]=value;
      if(this.n===480){this.port.postMessage(this.block);this.n=0;}
    }
    return true;
  }
}
registerProcessor('voice-input',VoiceInput);
