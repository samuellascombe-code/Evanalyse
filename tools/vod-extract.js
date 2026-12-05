await new Promise(r=>setTimeout(r,2500));
window.__run=async()=>{
const v=document.querySelector('video'); v.pause(); v.muted=true;
try{document.getElementById('movie_player').setPlaybackQualityRange('hd1080','hd1080');}catch(e){}
try{document.getElementById('movie_player').unloadModule('captions');}catch(e){}
const pr=window.ytInitialPlayerResponse, DUR=+pr.videoDetails.lengthSeconds;
const seek=t=>new Promise(res=>{const d=()=>{v.removeEventListener('seeked',d);setTimeout(res,DUR>9000?700:300);};v.addEventListener('seeked',d);v.currentTime=t;setTimeout(res,5000);});
const c=document.createElement('canvas'); c.width=320;c.height=180; const g=c.getContext('2d',{willReadFrequently:true});
const px=(x0,y0,x1,y1,f)=>{const d=g.getImageData(x0,y0,x1-x0,y1-y0).data; let k=0; for(let i=0;i<d.length;i+=4) if(f(d[i],d[i+1],d[i+2])) k++; return k;};
/* orange (scrims) ou jaune (diffusions Challenger League / Summit) en haut, bleu en bas */
const OR=(r,gg,b)=>r>170&&gg>60&&b<110, BL=(r,gg,b)=>b>160&&r<130&&gg>70&&gg<220;
const isEnd=()=>{g.drawImage(v,0,0,320,180); const o=px(5,62,75,75,OR), b=px(5,97,75,110,BL); return (o>5&&b>20)||(o>20&&b>5);};
const spec=pr.storyboards.playerStoryboardSpecRenderer.spec.split('|'); const L=spec[4].split('#'); const n=+L[2], step=DUR/n;
const imgs=await Promise.all([...Array(Math.ceil(n/9)).keys()].map(s=>new Promise(r=>{const im=new Image(); im.crossOrigin='anonymous'; im.onload=()=>r(im); im.onerror=()=>r(null); im.src=spec[0].replace('$L','3').replace('$N','M'+s)+'&sigh='+L[7];})));
let cand=[]; for(let i=0;i<n;i++){const im=imgs[Math.floor(i/9)], k=i%9; if(!im) continue; g.drawImage(im,(k%3)*320,Math.floor(k/3)*180,320,180,0,0,320,180); const o=px(5,62,75,75,OR), b=px(5,97,75,110,BL); if(o>=2&&b>=8) cand.push(i*step);}
cand=cand.filter((t,i)=>!i||t-cand[i-1]>60);
window.__st={phase:'confirm',cand:cand.map(Math.round)};
const confirm=async t=>{for(const d of [0,3,-3,6,-6,9,-9,12,-12,15,18,-15,21,24]){await seek(Math.max(0,t+d)); if(isEnd()) return t+d;} return null;};
const ends=[]; for(const t of cand){const e=await confirm(t); if(e!=null) ends.push(e);}
window.__st.phase='fill'; window.__st.confirmed=ends.map(Math.round);
/* chaque trou de plus de 780 s est fouillé une seule fois, en sautant 300 s après chaque fin trouvée */
/* VOD de diffusion (> 2 h 30) : pas de fouille des trous, trop long ; l'écran de fin passe à l'antenne 15-20 s et le storyboard le voit */
const pts=DUR>9000?[]:[0,...ends,DUR].sort((x,y)=>x-y);
for(let i=1;i<pts.length;i++){let a=pts[i-1]+(i>1?300:120); const b=pts[i]-120; if(pts[i]-pts[i-1]<=780) continue;
 for(let t=a;t<b;t+=6){await seek(t); window.__st.at=Math.round(t); if(isEnd()){ends.push(t); t+=300;}}}
ends.sort((x,y)=>x-y); window.__ends=ends.map(Math.round); window.__st.phase='sheets'; window.__st.ends=window.__ends;
const sheets=[]; const K=v.videoWidth/1920||1; const dv=(gg,sx,sy,sw,sh,dx,dy,dw,dh)=>gg.drawImage(v,sx*K,sy*K,sw*K,sh*K,dx,dy,dw,dh); const H=270;
for(let s=0;s<ends.length;s+=3){const cv=document.createElement('canvas'); const part=ends.slice(s,s+3); cv.width=1100; cv.height=H*part.length; const gg=cv.getContext('2d'); gg.fillStyle='#000'; gg.fillRect(0,0,cv.width,cv.height); gg.font='bold 20px sans-serif';
 for(let i=0;i<part.length;i++){await seek(part[i]+1); const y=i*H;
  dv(gg,380,370,1540,215,160,y+24,940,131); dv(gg,0,420,380,120,0,y+40,160,50); dv(gg,380,840,1540,175,160,y+157,940,107); dv(gg,0,620,380,110,0,y+170,160,46);
  gg.fillStyle='#000'; gg.fillRect(860,y,240,24); dv(gg,1640,30,280,70,880,y,200,50);
  gg.fillStyle='#ff0'; gg.fillText('G'+(s+i+1)+' · '+Math.round(part[i]),4,y+20); gg.fillStyle='#444'; gg.fillRect(0,y+H-3,1100,3);}
 sheets.push(cv.toDataURL('image/jpeg',.93));}
window.__sheets=sheets;
let img=document.getElementById('__sheet'); if(!img){img=document.createElement('img');img.id='__sheet';img.style.cssText='position:fixed;top:0;left:0;z-index:999999;width:100vw;background:#000';document.body.appendChild(img);}
img.src=sheets[0]||''; window.__st.phase='done'; window.__st.title=pr.videoDetails.title; window.__st.dur=DUR;};
window.__t0=Date.now(); __run().catch(e=>window.__st={err:String(e)});
await new Promise(r=>setTimeout(r,35000)); ({st:window.__st, s:Math.round((Date.now()-__t0)/1000)})