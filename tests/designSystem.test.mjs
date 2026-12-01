import {test} from 'node:test';
import assert from 'node:assert/strict';
import {colors} from '../src/theme/colors.ts';
import {typography} from '../src/theme/typography.ts';
function luminance(hex){const v=hex.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4);return v[0]*.2126+v[1]*.7152+v[2]*.0722;}
function ratio(a,b){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
test('design text and semantic foreground pairs meet 4.5:1 contrast in both themes',()=>{
 for(const [mode,p] of Object.entries(colors))for(const [a,b] of [['textPrimary','background'],['textSecondary','surface'],['textTertiary','surfaceElevated'],['textInverse','accent'],['textInverse','error'],['accent','accentLight'],['success','successLight'],['warning','warningLight'],['error','errorLight']])assert.ok(ratio(p[a],p[b])>=4.5,mode+' '+a+'/'+b);
});
test('semantic typography has enough line height and minimum 12-point labels except overline',()=>{
 for(const [name,s] of Object.entries(typography.styles)){assert.ok(s.lineHeight>=s.fontSize*1.1,name);if(name!=='overline')assert.ok(s.fontSize>=12,name);}
});

import {readFileSync} from 'node:fs';
import {inflateSync} from 'node:zlib';
test('configured brand PNG assets have correct dimensions, pixel data and iOS opaque RGB',()=>{
 const config=JSON.parse(readFileSync(new URL('../app.json',import.meta.url),'utf8')).expo;
 for(const [path,size,type] of [[config.icon,1024,2],[config.android.adaptiveIcon.foregroundImage,1024,6],[config.web.favicon,64,2],['./assets/splash-icon.png',512,6]]){
  const data=readFileSync(new URL('../'+path,import.meta.url));assert.equal(data.subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert.equal(data.readUInt32BE(16),size);assert.equal(data.readUInt32BE(20),size);assert.equal(data[24],8);assert.equal(data[25],type);
  const chunks=[];for(let i=8;i<data.length;){const n=data.readUInt32BE(i),name=data.toString('ascii',i+4,i+8);if(name==='IDAT')chunks.push(data.subarray(i+8,i+8+n));i+=n+12;}const pixels=inflateSync(Buffer.concat(chunks));assert.equal(pixels.length,size*(1+size*(type===2?3:4)));assert.ok(pixels.some(n=>n!==0));
 }
 assert.equal('splash' in config,false,'obsolete Expo splash config must not be used');assert.equal(config.android.adaptiveIcon.backgroundColor,colors.dark.background);
});
