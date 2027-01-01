import type {Entry} from './events.ts';
export const waveSize=12;
export const goal=5*waveSize;
export const stages=[{name:'The tones',tips:['Follow the pitch: level, rise, dip, fall.','Now trust your ears. A rise ends higher than it starts.','New voice, new syllable. Listen for the same shapes.','A light dot marks the short, neutral tone.','Mix them up. Catch the contour, not the speaker.'],groups:['ma1 ma2 ma3 ma4','ba1 ba2 ba3 ba4','shi1 shi2 shi3 shi4','ma1 ma2 ma3 ma4 ma5','ba1 ba2 ba3 ba4 ba5','shi1 shi2 shi3 shi4 shi5']}];
export const tips=['Stay high and level.','Slide upward.','Dip low, then turn up in isolation.','Drop quickly from high to low.','Short and light. Its pitch depends on context.'];
export function marked(id:string){
 const text=id.slice(0,-1).replace('v','ü'); const vowel=text.includes('a')?'a':text.includes('e')?'e':text.includes('ou')?'o':[...text].reverse().find(c=>'iouü'.includes(c))!;
 const mark=['','\u0304','\u0301','\u030c','\u0300',''][Number(id.at(-1))];return text.replace(vowel,(vowel+mark).normalize('NFC'));
}
export function history(events:Entry[],stage:number){
 const log=events.filter((e):e is Extract<Entry,{kind:'catch'}>=>e.kind==='catch'&&e.stage===stage);
 const hits=log.filter(e=>e.result!=='miss');const solved=hits.length%goal;
 const trouble=new Map<string,number>();let streak=0;
 for(const e of log){trouble.set(e.sound,Math.max(0,(trouble.get(e.sound)??0)+(e.result==='miss'?3:-1)));streak=e.result==='miss'?0:streak+1}
 return {log,hits,solved,streak,trouble,wave:Math.floor(solved/waveSize),clears:Math.floor(hits.length/goal),sparks:hits.filter(e=>e.result==='spark').length};
}
export function round(stage:number,state:ReturnType<typeof history>,random=Math.random){
 const {solved,wave,trouble,log}=state;const groups=stages[stage].groups.map(s=>s.split(' '));
 const pool=stage===0?(wave<3?groups.slice(0,wave+1):groups.slice(3)):groups.slice(0,Math.ceil(groups.length*(wave+1)/5));
 const last=log.at(-1);const retry=last?.result==='miss'&&groups.some(g=>g.includes(last.sound));
 const weak=[...trouble].filter(([s,n])=>n>0&&groups.some(g=>g.includes(s))&&s!==last?.sound).sort((a,b)=>b[1]-a[1]);
 const focus=retry?last!.sound:solved%4===3?weak[0]?.[0]:undefined;
 const group=groups.find(g=>focus&&g.includes(focus))??pool[solved%waveSize<5?pool.length-1:Math.floor(random()*pool.length)];
 const fresh=group.filter(s=>!log.some(e=>e.sound===s&&e.result!=='miss'));
 const options=fresh.length?fresh:group.filter(s=>s!==last?.sound);
 const answer=focus??options[Math.floor(random()*options.length)];
 return {answer,group,hint:fresh.includes(answer)||retry,wave,voice:random()<.5?1:2};
}
