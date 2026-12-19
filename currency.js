let serial=0
const hkd=[100000,50000,10000,5000,2000,1000,1000,500,200,100,50,20,10]
const units=['紙幣','硬幣','毫子']
const groupOf=i=>i<6?0:i<10?1:2
const labelOf=i=>i<10?'$'+(hkd[i]/100).toLocaleString('en-US')+' '+units[groupOf(i)]:['五毫','兩毫','一毫'][i-10]
const colors=['#f8c255','#d59a72','#f47880','#6bd5a7','#70bafa','#bd9bef']
const inks=['#603600','#55250e','#730b21','#004b39','#003877','#3c1968']
const diam=[24,27,28,25.5,22.5,19,17.5]
function currencyIcon(i){
 const paper=i<6,gold=i>=10,num=gold?hkd[i]:hkd[i]/100
 const size=paper?0:diam[i-6]
 const edge=(i===8||i===11)?Array.from({length:240},(_,j)=>{
 const t=j*Math.PI/120,r=47-(i===8?1.55:1.25)*(1+Math.cos(t*12))
 return (j?'L':'M')+(50+r*Math.cos(t)).toFixed(2)+' '+(50+r*Math.sin(t)).toFixed(2)
 }).join('')+'Z':'M3 50a47 47 0 1 0 94 0a47 47 0 1 0-94 0'
 const flower=Array.from({length:5},(_,j)=>'<path transform="rotate('+j*72+')" d="M0 0Q-12-10 1-17Q10-10 0 0"/>').join('')
 const dark=gold?'#604010':'#38404a'
 const stops=gold?['#af7921','#ffedac','#d7a543']:['#8f99a5','#f7f8fb','#afb8c3']
 const uid='money'+(++serial)
 const weave=Array.from({length:14},(_,j)=>'<path d="M0 '+(j*4+11)+'Q40 '+(j*2)+' 80 '+(j*4+10)+'T160 '+(j*4+10)+'" stroke="'+inks[i]+'" stroke-width=".65" fill="none" opacity=".26"/>').join('')
 const note='<rect width="160" height="78" rx="7" fill="'+colors[i]+'"/><path d="M0 0H75L44 78H0Z" fill="white" opacity=".29"/>'+weave+'<rect x="5" y="5" width="150" height="68" rx="5" stroke="'+inks[i]+'" stroke-opacity=".45" fill="none"/><path d="M93 0V78" stroke="#fff" opacity=".5" stroke-width="6" stroke-dasharray="8 4"/><g fill="'+inks[i]+'"><g transform="translate(126 39) scale(1.26)" opacity=".82">'+flower+'</g><text x="13" y="53" font-size="'+(i===0?33:39)+'">'+num+'</text></g>'
 const ridges=Array.from({length:56},(_,j)=>'<path transform="rotate('+j*360/56+' 50 50)" d="M50 9v2.4" stroke="'+dark+'" opacity=".4" stroke-width="1.1"/>').join('')
 const coin='<defs><linearGradient id="'+uid+'" x2=".7" y2="1">'+stops.map((c,j)=>'<stop offset="'+j/2+'" stop-color="'+c+'"/>').join('')+'</linearGradient></defs><path d="'+edge+'" fill="url(#'+uid+')" stroke="'+dark+'" stroke-opacity=".65" stroke-width="'+(i===7?5:2)+'"/><circle cx="50" cy="50" r="'+(i===6?34:39)+'" fill="'+(i===6?'#edc673':'none')+'" stroke="'+dark+'" stroke-opacity=".42" stroke-width="1.8"/>'+ridges+'<g text-anchor="middle" fill="'+dark+'"><text x="50" y="60" font-size="'+(gold?41:46)+'">'+num+'</text><text x="50" y="76" font-size="11">'+(gold?'CENTS':i===9?'DOLLAR':'DOLLARS')+'</text></g>'
 return '<svg class="moneyIcon" aria-hidden="true" viewBox="'+(paper?'0 0 160 78':'0 0 100 100')+'" style="width:'+(paper?82-i*3:size*1.82)+'px" font-family="Arial" font-weight="bold">'+(paper?note:coin)+'</svg>'
}
const cashOps=['收入','支出','盤點','轉移']
