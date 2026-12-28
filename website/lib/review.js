import { randomBytes } from 'node:crypto';
import path from 'node:path';

// Only the isolated play host serves staged files. Browser sessions are never forwarded there.
export function mountReview(app,{store,uploads,requireAdmin,requireCsrf,wrap,playBase}) {
  const tickets=new Map();
  const origin=/^https:\/\//.test(playBase)?new URL(playBase):null;
  const sweep=()=>{for(const [id,t] of tickets) if(t.until<=Date.now()) tickets.delete(id);};
  setInterval(sweep,60000).unref();
  app.post('/api/admin/works/:id/preview',requireAdmin,requireCsrf,wrap(async(req,res)=>{
    const w=store.get(req.params.id);
    if(!origin || origin.host===req.get('host')) return res.status(409).json({error:'需要独立的试玩域名'});
    if(w?.status!=='pending'||!w.stagingDemoPath) return res.sendStatus(404);
    const id=randomBytes(24).toString('hex');
    tickets.set(id,{work:w.id,until:Date.now()+600000});
    res.json({url:origin.origin+'/review/'+id+'/'});
  }));
  app.get('/review/:ticket/*',(req,res,next)=>{
    const ticket=tickets.get(req.params.ticket);
    if(!origin || req.get('host')!==origin.host || !ticket || ticket.until<=Date.now()) return res.sendStatus(404);
    const w=store.get(ticket.work);
    if(w?.status!=='pending'|| w.stagingDemoPath!=='u/'+w.id+'/') return res.sendStatus(404);
    res.set({'Cache-Control':'private,no-store','Referrer-Policy':'no-referrer',
      'Content-Security-Policy':"sandbox allow-scripts; default-src 'none'; script-src https://"+origin.host+" 'unsafe-inline' 'wasm-unsafe-eval' blob:; style-src https://"+origin.host+" 'unsafe-inline'; img-src https://"+origin.host+" blob: data:; connect-src https://"+origin.host+"; media-src https://"+origin.host+" blob:; font-src https://"+origin.host+" data:; frame-ancestors https://langyousaikyo.top",
      'Cross-Origin-Resource-Policy':'cross-origin','Access-Control-Allow-Origin':'null'});
    res.removeHeader('X-Frame-Options');
    res.sendFile(req.params[0]||'index.html',{root:path.join(uploads.stagingDir,'play','u',w.id),dotfiles:'deny',cacheControl:false},err=>{if(err) next(err);});
  });
}
