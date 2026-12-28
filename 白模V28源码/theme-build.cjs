/* Reuse the light palette and supply dark colors for existing CSS declarations. */
const paintProperties=/^(?:color|background(?:-color|-image)?|border(?:-(?:top|right|bottom|left))?(?:-color)?|outline(?:-color)?|fill|stroke|box-shadow|text-shadow|text-decoration-color|caret-color)$/;
function channels(hex){
 const raw=hex.slice(1);
 if(![3,4,6,8].includes(raw.length))return null;
 const str=raw.length<5?[...raw].map(char=>char+char).join(''):raw;
 return {rgb:[0,2,4].map(i=>parseInt(str.slice(i,i+2),16)),alpha:str.slice(6)};
}
function darkColor(property,source){
 const parsed=channels(source);
 if(!parsed)return source;
 const {rgb:[r,g,b],alpha}=parsed;
 if(alpha==='00')return source;
 const value=(.2126*r+.7152*g+.0722*b);
 const fresh=Math.max(r,g,b)-Math.min(r,g,b)>24;
 const warm=r>g+12&&g>b+8;
 const rose=r>g+22&&r>b+12&&!warm;
 const isText=['color','fill','stroke','text-decoration-color','caret-color'].includes(property);
 const isBorder=/^(outline|border)/.test(property);
 const isShadow=property.endsWith('shadow');
 let rgb;
 if(isText){
  if(value>225 && !fresh)return source;
  if(value>190 && alpha && parseInt(alpha,16)<155)return source;
  if(rose)rgb=[245,158,153];
  else if(warm)rgb=[239,187,123];
  else if(fresh&&g>r+10)rgb=[149,208,189];
  else if(fresh&&b>r+13)rgb=[167,192,222];
  else rgb=value<85?[226,233,236]:value<145?[182,196,205]:[153,172,182];
 }else if(isShadow){
  rgb=[0,0,0];
 }else if(isBorder){
  if(value>180)rgb=[56,71,78];
  else if(fresh&&g>r+10)rgb=[71,122,108];
  else if(rose)rgb=[117,65,67];
  else if(warm)rgb=[104,80,49];
  else rgb=[72,87,95];
 }else{
  if(value>239)rgb=[26,35,41];
  else if(value>218)rgb=[32,44,49];
  else if(value>192)rgb=[40,53,60];
  else if(rose)rgb=[79,39,42];
  else if(warm)rgb=[68,51,33];
  else if(fresh&&g>r+10)rgb=[18,65,57];
  else rgb=[24,35,46];
 }
 return '#'+rgb.map(channel=>channel.toString(16).padStart(2,'0')).join('')+alpha;
}
module.exports=function withDarkPalette(css){
 return css.replace(/(^|[;{])(\s*)([a-z][a-z-]*)(\s*:\s*)([^{};]+)/gim,
  (decl,boundary,space,property,colon,value)=>{
   if(!paintProperties.test(property)||value.includes('url(')||value.includes('light-dark('))return decl;
   const paint=color=>{
    const source=/^white$/i.test(color)?'#ffffff':/^black$/i.test(color)?'#000000':color;
    const target=darkColor(property,source);
    return source===target?color:'light-dark('+color+', '+target+')';
   };
   const mapped=value.replace(/#[\da-f]{3,8}\b|\b(?:white|black)\b/gi,paint);
   return boundary+space+property+colon+mapped;
  });
};

