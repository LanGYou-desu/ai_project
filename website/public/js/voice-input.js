// 10 ms analysis, 20 ms look-ahead for consonants and a soft gate for both transports.
class VoiceInput extends AudioWorkletProcessor {
  constructor({processorOptions:options}) {
    super();
    this.step=Math.round(sampleRate/100);
    this.delay=new Float32Array(2*this.step);
    this.frame=new Float32Array(4*this.step);
    this.pos=0;
    this.total=0;
    this.ticks=0;
    this.sum=0;
    this.gain=0;
    this.noise=.0005;
    this.floor=1;
    this.high=0;
    this.hold=0;
    this.enabled=true;
    this.fill=0;
    this.configure(options);
    this.port.onmessage=({data})=>this.configure(data);
  }
  configure(data) {
    if(data.threshold!=null)this.minimum=10**(data.threshold/20);
    if(data.denoise!=null)this.denoise=data.denoise;
    if(data.relay!=null)this.relay=data.relay;
    if(data.enabled!=null)this.enabled=data.enabled;
    if(!this.enabled) {
      this.delay.fill(0);
      this.gain=this.hold=this.total=this.pos=0;
    }
    if(!this.enabled || !this.relay){this.frame.fill(0);this.fill=0;this.voiced=false;}
  }
  detect(){
    const rms=Math.sqrt(this.total/this.step);
    this.total=0;
    this.floor=Math.min(this.floor,rms);
    this.high=Math.max(this.high,rms);
    this.sum+=rms;
    // Estimate stationary noise from quiet windows, not from voice peaks.
    if(++this.ticks%30===0){
      const average=this.sum/30;
      this.sum=0;
      if(average<this.noise || (this.high<.018 && this.high<average*1.6 && this.floor>average*.55)){
        this.noise+=(average-this.noise)*.8;
      }
      this.floor=1;
      this.high=0;
    }
    const gate=this.denoise?Math.max(this.minimum,Math.min(.016,this.noise*2.4)):this.minimum;
    if(rms>=(this.hold?gate*.68:gate))this.hold=23;
    else if(this.hold)this.hold--;
    this.peak=Math.max(this.peak||0,rms);
    if(this.ticks%10===0){
      this.port.postMessage({level:this.peak,gate,open:this.hold>0||this.gain>0});
      this.peak=0;
    }
  }
  process(inputs,outputs) {
    const samples=inputs[0]?.[0],out=outputs[0]?.[0];
    if(!samples||!out||!this.enabled)return true;
    for(let i=0;i<samples.length;i++){
      const sample=samples[i];
      const delayed=this.delay[this.pos];
      this.delay[this.pos]=sample;
      this.total+=sample*sample;
      if(++this.pos%this.step===0)this.detect();
      if(this.pos===this.delay.length)this.pos=0;
      this.gain=this.hold?Math.min(1,this.gain+1/(sampleRate*.003)):Math.max(0,this.gain-1/(sampleRate*.025));
      out[i]=delayed*this.gain;
      if(!this.relay)continue;
      this.frame[this.fill++]=out[i];
      if(this.gain>0)this.voiced=true;
      if(this.fill===this.frame.length){
        if(this.voiced)this.port.postMessage(this.frame);
        this.fill=0;
        this.voiced=false;
      }
    }
    return true;
  }
}
registerProcessor('voice-input',VoiceInput);
