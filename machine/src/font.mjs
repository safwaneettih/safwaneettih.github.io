// turns the letters we need into three.js typeface JSON
import opentype from 'opentype.js'; import {writeFileSync} from 'node:fs';
const f=opentype.loadSync(process.argv[2]), g={}; const r=Math.round;
for(const c of new Set('SAFWANEETTIH')){const G=f.charToGlyph(c); let o='';for(const p of G.path.commands){ if(p.type==='M')o+=`m ${r(p.x)} ${r(p.y)} `; if(p.type==='L')o+=`l ${r(p.x)} ${r(p.y)} `; if(p.type==='Q')o+=`q ${r(p.x)} ${r(p.y)} ${r(p.x1)} ${r(p.y1)} `; if(p.type==='C')o+=`b ${r(p.x)} ${r(p.y)} ${r(p.x1)} ${r(p.y1)} ${r(p.x2)} ${r(p.y2)} `;} g[c]={ha:G.advanceWidth,o:o.trim()};}
writeFileSync('src/letters.json',JSON.stringify({glyphs:g,familyName:'Bagel Fat One',ascender:f.ascender,descender:f.descender,underlinePosition:0,underlineThickness:0,boundingBox:{xMin:0,yMin:0,xMax:1000,yMax:1000},resolution:f.unitsPerEm,original_font_information:{}}));
console.log(Object.keys(g).join(''),f.unitsPerEm);
