// Store entries without recompressing media. Blob parts reference the original
// files, so building a package does not require buffering the entire directory.
(() => {
  const maxBytes = 600 * 1024 * 1024;
  const encoder = new TextEncoder();
  const table = Uint32Array.from({length:256}, (_,n) => {
    for (let i=0;i<8;i++) n=(n>>>1)^((n&1)?0xedb88320:0);
    return n;
  });
  async function checksum(file, signal) {
    let crc=0xffffffff;
    for (let i=0;i<file.size;i+=1024*1024) {
      signal.throwIfAborted();
      const chunk=new Uint8Array(await file.slice(i,i+1024*1024).arrayBuffer());
      for (let j=0;j<chunk.length;j++) crc=(crc>>>8)^table[(crc^chunk[j])&255];
    }
    return (crc^0xffffffff)>>>0;
  }
  // ZIP32, UTF-8 names, stored method, DOS date 1980-01-01.
  function record(...fields) {
    const buffer = new ArrayBuffer(fields.reduce((size,value)=>size+(Array.isArray(value)?4:2),0));
    const view = new DataView(buffer);
    let offset=0;
    for (const field of fields) {
      if (Array.isArray(field)) {view.setUint32(offset,field[0],true);offset+=4;}
      else {view.setUint16(offset,field,true);offset+=2;}
    }
    return buffer;
  }
  async function pack(files, signal, progress) {
    const parts=[], directory=[];
    let offset=0, size=0, count=0;
    for (const [key,file] of files) {
      signal.throwIfAborted();
      const name=encoder.encode(key);
      if (name.length>65535) throw Error('文件路径过长');
      const fields=[20,0x800,0,0,33,[await checksum(file,signal)],[file.size],[file.size],name.length,0];
      const header=record([0x04034b50],...fields);
      const info=record([0x02014b50],20,...fields,0,0,0,[0],[offset]);
      parts.push(header,name,file);
      directory.push(info,name);
      offset+=header.byteLength+name.length+file.size;
      size+=info.byteLength+name.length;
      progress(++count);
    }
    if (offset+size+22>maxBytes) throw Error('文件夹超出 600 MB，请先压缩成 ZIP 再上传。');
    return new File([...parts,...directory,record([0x06054b50],0,0,count,count,[size],[offset],0)],
      'project.zip',{type:'application/zip'});
  }

  for (const box of document.querySelectorAll('.folder-upload')) {
    const form=box.closest('form');
    const input=form.querySelector('[name="package"]');
    const picker=box.querySelector('input');
    const status=box.querySelector('output');
    const report=box.querySelector('details');
    const preview=input.parentElement.querySelector('.package');
    const initial=preview.innerHTML;
    let job, failed=false, assigning=false;
    function clear() {
      job?.abort();
      job=null;
      failed=false;
      status.textContent='';
      picker.value='';
      report.hidden=true;
      report.querySelector('pre').textContent='';
      preview.innerHTML=initial;
    }
    form.addEventListener('reset',clear);
    form.addEventListener('submit',e=>{
      if (job || failed) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (job) status.textContent='正在打包，请稍候再提交。';
        status.scrollIntoView({block:'center'});
      }
    },true);
    input.addEventListener('change',()=>{ if (!assigning) clear(); },true);
    box.querySelector('button').onclick=()=>picker.click();
    box.querySelector('[data-clear]').onclick=()=>{input.value='';clear();};
    picker.onchange=async ()=>{
      const selected=Array.from(picker.files);
      if (!selected.length) return;
      clear();
      input.value='';
      const task=job=new AbortController();
      try {
        const files=new Map(), seen=new Set(), skip=[];
        let bytes=0;
        for (const file of selected) {
          const path=file.webkitRelativePath.split('/').slice(1);
          const key=path.join('/');
          if (!key || path.some(p=>!p || p==='.' || p==='..' || /[\\:\x00-\x1f]/.test(p))) throw Error('文件路径无效，请手动选择 ZIP。');
          if (path.some(p=>/^(?:\.git|\.svn|\.hg|\.ssh|\.aws|\.deploy|\.idea|\.vscode|\.cache|\.venv|node_modules|__pycache__|__MACOSX|\.DS_Store|Thumbs\.db|\.npmrc|\.netrc|id_rsa|id_ed25519|credentials\.json|secrets?\.json|\.env(?!\.example$).*)$/i.test(p))
              || /\.(pem|pfx|key|pyc)$/i.test(key)) {
            skip.push(key); continue;
          }
          if (seen.has(key.toLowerCase())) throw Error('文件路径重名，请检查大小写。');
          seen.add(key.toLowerCase());
          files.set(key,file);
          bytes+=file.size;
        }
        if (!files.size) throw Error('没有可打包的文件。');
        if (files.size>5000) throw Error('每个作品最多 5000 个文件。');
        if (bytes>maxBytes) throw Error('文件夹超过 600 MB，请先压缩为 ZIP。');
        report.querySelector('pre').textContent=[...skip.map(k=>'跳过  '+k),...files.keys()].join('\n');
        report.hidden=false;
        const note='共 '+files.size+' 个文件，跳过 '+skip.length+' 个。请检查清单，确认没有私密资料。';
        status.textContent='正在打包…';
        const zip=await pack(files,task.signal,n=>{status.textContent='正在打包 '+n+' / '+files.size;});
        if (task.signal.aborted) return;
        const transfer=new DataTransfer();
        transfer.items.add(zip);
        input.files=transfer.files;
        assigning=true;
        input.dispatchEvent(new Event('change',{bubbles:true}));
        assigning=false;
        status.textContent=note;
      } catch (err) {
        if (!task.signal.aborted) {failed=true;status.textContent=err.message+' 请重新选择或清除。';}
      } finally {
        if (job===task) job=null;
      }
    };
  }
})();