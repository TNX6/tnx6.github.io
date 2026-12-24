import {mkdirSync,cpSync,writeFileSync,existsSync,realpathSync,rmSync,lstatSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {standalone} from './standalone.mjs';

// Each public URL receives a complete new document. Keep only the original API feeds and support tools.
for(const name of ['user_mailbox','user_inventory'])if(existsSync('dist/api/'+name+'.json'))throw Error('Unexpected account file');
// Keep the archived source art and licences out of the public Pages artifact.
const oldArt = resolve('dist/assets/dungeon-overlay');
if (existsSync(oldArt)) {
  if (realpathSync(oldArt) !== oldArt || !lstatSync(oldArt).isDirectory()) throw Error('Unexpected build path');
  rmSync(oldArt, {recursive:true});
}
const {values,id}=standalone();
cpSync('standalone/assets','dist/tnx/assets',{recursive:true});
for(const [file,data] of values){
  const dest='dist/'+file;
  mkdirSync(dirname(dest),{recursive:true});
  writeFileSync(dest,data);
}
console.log('TNX6 standalone',id);
