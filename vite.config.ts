import {defineConfig} from 'vite';
import {catalogue} from './scripts/content.ts';
import {readFileSync} from 'node:fs';
export default defineConfig(({command})=>{
 const {deck,clips}=catalogue();
 return {publicDir:command==='build'?false:'public',define:{__DECK__:JSON.stringify(deck)},plugins:[{name:'approved-clips',apply:'build',generateBundle(){for(const id of clips)for(const n of [1,2]){const fileName=`audio/${n}/${id}.opus`;this.emitFile({type:'asset',fileName,source:readFileSync(`public/${fileName}`)})}}}],build:{reportCompressedSize:false}};
});
