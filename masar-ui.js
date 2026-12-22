/* MASAR shared interface pieces: raised objects, icons, progress cells and the drawn road.
   Pictures live in assets/ui and are original renders made for this site. */
(function(){
'use strict';
const E=x=>String(x==null?'':x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const PATHS={
 go:'<path d="M19 12H5M10.5 6.5 5 12l5.5 5.5"/>',
 next:'<path d="m14.5 6-6 6 6 6"/>',
 down:'<path d="m6 9.500 6 6 6-6"/>',
 check:'<path d="m5 12.500 4.500 4.500L19 7.500"/>',
 x:'<path d="M6 6l12 12M18 6 6 18"/>',
 minus:'<path d="M6 12h12"/>',
 reset:'<path d="M4.500 12a7.500 7.500 0 1 1 2.300 5.400M4.500 20v-3.500H8"/>',
 time:'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.500 2M9.500 2.500h5"/>',
 mark:'<path d="M7 4h10v16l-5-4-5 4z"/>',
 edit:'<path d="M20 12v7a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h7M10 14l1-3.500L19 3l2 2-7.500 8z"/>',
 flag:'<path d="M6 21V4M6 5h12l-2.500 3.500L18 12H6"/>',
 book:'<path d="M5 4h13a1 1 0 0 1 1 1v15H7a2 2 0 0 1-2-2zM5 18a2 2 0 0 1 2-2h12"/>',
 road:'<path d="M8 3 4 21M16 3l4 18M12 4v3M12 11v3M12 18v3"/>',
 quiz:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
 play:'<path d="M16 5v14L6 12z"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400"/>',
 moon:'<path d="M20 14.500A8.500 8.500 0 0 1 9.500 4 8.500 8.500 0 1 0 20 14.500z"/>',
 warn:'<path d="m12 4 9 16H3zM12 10v4.500M12 17v.3"/>'
};
const icon=(name,size=18)=>'<svg class="m-ic" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(PATHS[name]||PATHS.go)+'</svg>';
/* Decorative object picture. The words beside it always carry the meaning. */
const obj=(name,cls='')=>'<img class="m-obj '+cls+'" src="./assets/ui/'+name+'.webp" width="420" height="420" alt="">';
/* One fitting object for each of the 48 lessons. */
const OBJECTS=['wheel','mirror','gauge','roadbit','roadbit','walkbit','signs','signs','cone','light','signs','walkbit','roadbit','roadbit','roadbit','signs','light','signs','roundbit','roundbit','walkbit','mirror','mirror','signs','gauge','followbit','followbit','cone','wheel','screen','parkbit','parkbit','parkbit','parkbit','parkbit','gauge','followbit','nightbit','nightbit','cone','gauge','cone','signs','roundbit','gauge','licence','wheel','licence'];
const lessonObject=n=>OBJECTS[n-1]||'book';
const plural=(n,one,two,few,many)=>n===1?one:n===2?two:n>=3&&n<=10?n+' '+few:n+' '+many;
/* 48 lessons as 16 columns of 3. tone(n) returns done, now or an empty string. */
function cells(tone,label,cls=''){
 let out='';
 for(let w=0;w<16;w++){out+='<span class="m-col">';for(let i=1;i<=3;i++)out+='<i class="m-cell '+(tone(w*3+i)||'')+'"></i>';out+='</span>'}
 return '<div class="m-cells '+cls+'" role="img" aria-label="'+E(label)+'">'+out+'</div>';
}
/* Drawn stages for the interactive lesson scenes. you/tag are percentages from the picture's left and top. */
const SCENES=/*SCENES*/{"lanes": [{"img": "lane1", "you": [42.3, 19.7]}, {"img": "lane2", "you": [42.3, 19.7]}, {"img": "lane3", "you": [42.3, 19.7], "tag": [84, 50, "ما تشوفينها بالمراية"]}, {"img": "lane4", "you": [33.3, 44.8]}], "markings": [{"img": "markings1", "you": [62.2, 19.7]}, {"img": "markings2", "you": [62.2, 19.7]}], "follow": [{"img": "follow1", "you": [61.5, 22.2]}, {"img": "follow2", "you": [69.4, 22.2]}, {"img": "follow3", "you": [77.6, 22.2]}], "intersection": [{"img": "intersection1", "you": [61.5, 83]}, {"img": "intersection2", "you": [61.5, 72]}, {"img": "intersection3", "you": [79.5, 33.9]}], "roundabout": [{"img": "roundabout1", "you": [92.1, 31.7]}, {"img": "roundabout2", "you": [90.0, 31.7]}, {"img": "roundabout3", "you": [61.1, 15.9]}], "parking": [{"img": "parking1", "you": [77.1, 61.1]}, {"img": "parking2", "you": [40.0, 53.6]}, {"img": "parking3", "you": [50.0, 46.7]}]}/*END*/;
function scene(item,step,label){
 const list=SCENES[item.type],s=list&&list[step];
 if(!s)return '';
 return '<figure class="m-scene"><img src="./assets/ui/'+s.img+'.webp" width="1280" height="496" alt="'+E(label)+'"><span class="m-tag" style="left:'+s.you[0]+'%;top:'+s.you[1]+'%" aria-hidden="true">أنتِ</span>'+(s.tag?'<span class="m-tag m-tag-red" style="left:'+s.tag[0]+'%;top:'+s.tag[1]+'%" aria-hidden="true">'+E(s.tag[2])+'</span>':'')+'</figure>';
}
const thumb=(item,step)=>{const s=SCENES[item.type]&&SCENES[item.type][step];return s?'<img src="./assets/ui/'+s.img+'.webp" width="1280" height="496" alt="">':''};
window.MasarUI=Object.freeze({icon,obj,lessonObject,plural,cells,scene,thumb});
})();
