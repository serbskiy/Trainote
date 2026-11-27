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
