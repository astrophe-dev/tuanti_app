import {useState,useEffect,useRef,type ReactNode} from 'react';
import {getAllEntries,KV_STORE,putRecord} from './idb';
import {merge,EventSchema,type Log,type Entry} from './events';
export function Journal({owner,children}:{owner:string,children:(log:Log)=>ReactNode}){
 const [events,set]=useState<Entry[]|null>(null);const [warning,warn]=useState('');
 const path=`${owner}/`;const channel=useRef<BroadcastChannel|null>(null);
 useEffect(()=>{let live=true;
 const receive=(e:MessageEvent)=>{const valid=EventSchema.safeParse(e.data);if(valid.success)set(prev=>merge(prev??[],[valid.data]))};
 if(typeof BroadcastChannel!=='undefined'){channel.current=new BroadcastChannel('grove:'+owner);channel.current.onmessage=receive}
 getAllEntries<Entry>(KV_STORE).then(items=>{const local=items.filter(row=>String(row.key).startsWith(path)).map(row=>EventSchema.parse(row.value)); if(live)set(prev=>merge(local,prev??[]))}).catch(()=>{if(live){warn('Storage unavailable. This session may not be saved.');set([])}});
 return ()=>{live=false;channel.current?.close()};},[owner,path]);
 function record(event:Entry){set(prev=>merge(prev??[],[event]));void putRecord(KV_STORE,event,path+event.id).then(()=>channel.current?.postMessage(event)).catch(()=>warn('Save failed. Keep this tab open and check browser storage.'))}
 return <>{warning&&<aside role="alert">{warning}</aside>}{events?children({events,record}):<main>Opening your grove…</main>}</>
}
