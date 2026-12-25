'use strict';
const art=(()=>{
 const paths={
  book:'M12 6Q7 2 2 5V20Q7 17 12 21Q17 17 22 20V5Q17 2 12 6V21',
  camera:'M2 7H6L9 4H15L18 7H22V20H2ZM16 13A4 4 0 1 0 8 13A4 4 0 1 0 16 13',
  menu:'M3 6H21M3 12H21M3 18H21',
  close:'M5 5L19 19M5 19L19 5',next:'M3 12H21L14 5M21 12L14 19',
  undo:'M9 5L3 11L9 17M3 11H14Q21 11 21 20',plus:'M4 12H20M12 4V20',minus:'M4 12H20',
  center:'M2 12H6M18 12H22M12 2V6M12 18V22M20 12A8 8 0 1 1 4 12A8 8 0 1 1 20 12M14 12A2 2 0 1 1 10 12A2 2 0 1 1 14 12',
  top:'M2 9L12 3L22 9L12 15ZM2 15L12 21L22 15',
  download:'M12 2V16M7 11L12 16L17 11M3 16V21H21V16',
  moon:'M20 16A9 9 0 0 1 8 4A9 9 0 1 0 20 16Z',
  sun:'M17 12A5 5 0 1 1 7 12A5 5 0 1 1 17 12M12 1V4M12 20V23M1 12H4M20 12H23M4 4L6 6M18 18L20 20M4 20L6 18M18 6L20 4',
  storm:'M5 15C-1 13 2 6 6 7C9 0 18 2 18 8C24 8 24 15 19 15H16M6 18L4 22M13 11L10 16H14L11 22M19 18L17 22',
  ship:'M3 14L12 10L21 14L18 20L12 18L6 20ZM6 12V6H18V12M10 6V3H14V6M12 11V18',
  flag:'M5 21V3M5 4Q8 2 13 4T21 4V14Q17 16 13 14T5 14',
  check:'M4 12L9 17L20 6',list:'M4 4H9V9H4ZM15 4H20V9H15ZM4 15H9V20H4ZM15 15H20V20H15Z'
 };
 const images={
  wood:'<g transform="rotate(-32 24 24)"><rect x="9" y="8" width="31" height="15" rx="6" fill="#995139"/><rect x="11" y="10" width="27" height="5" rx="2" fill="#db8a4b"/><ellipse cx="10" cy="15.5" rx="6" ry="7.5" fill="#ffd08a"/><ellipse cx="10" cy="15.5" rx="3" ry="4" fill="#bd663b"/><rect x="9" y="22" width="32" height="16" rx="6" fill="#984d2b"/><path d="M14 26H36M16 31H27" stroke="#df8b4c" stroke-width="3"/><ellipse cx="11" cy="30" rx="6" ry="8" fill="#ffce85"/><ellipse cx="11" cy="30" rx="3" ry="4" fill="#b46235"/></g>',
  food:'<path fill="#65a34e" d="M23 18Q21 4 39 4Q37 18 23 18"/><path d="M24 18L18 6" stroke="#824733" stroke-width="4"/><path d="M24 15C7 6 1 23 12 38Q16 45 24 41Q32 45 36 38C49 17 35 8 24 15" fill="#df573b"/><path d="M12 24Q12 17 18 18" fill="none" stroke="#ffab6e" stroke-width="4"/>',
  charge:'<path d="M27 4L8 28H21L17 45L41 17H27L32 4Z" fill="#e59321"/><path d="M25 3L7 25H22L17 40L36 16H24L31 3Z" fill="#ffca35"/>',
  pop:'<circle cx="31" cy="15" r="8" fill="#eb985d"/><path fill="#dd7546" d="M19 39V31C19 17 45 17 45 31V39Z"/><circle cx="16" cy="14" r="10" fill="#60b4aa"/><path fill="#208879" d="M2 40V34C2 17 32 17 32 34V40Z"/>',
  home:'<path fill="#bb7342" d="M8 20L22 8L40 19V38L27 44L8 37Z"/><path fill="#ffdd9e" d="M7 20L17 9L28 25V44L7 36Z"/><path fill="#a7382c" d="M2 23L16 6L35 10L46 26L27 30L16 14L6 26Z"/><path fill="#ef5e38" d="M16 6L34 9L46 24L28 28Z"/><path fill="#663c37" d="M31 11V4H36V14Z"/><path fill="#325565" d="M14 39V27L21 29V41ZM31 32L36 30V36L31 38Z"/><circle cx="17" cy="21" r="3" fill="#ea923b"/>',
  farm:'<path d="M2 27L21 15L46 26V32L27 45L2 33Z" fill="#9b603b"/><path fill="#b8c85c" d="M1 26L20 13L46 25L27 39Z"/><path d="M8 27L25 16M16 31L33 20M24 35L41 24" stroke="#815536" stroke-width="4"/>'+[0,1,2].map(i=>'<g transform="translate('+(i*8)+','+(i*4)+')"><path fill="#357855" d="M13 24Q3 22 4 12Q12 11 13 17Q13 8 22 9Q24 19 13 24"/><circle cx="14" cy="20" r="5" fill="#f8aa23"/></g>').join(''),
  yard:'<path fill="#b36c39" d="M5 16L26 9L42 18V38L22 44L5 36Z"/><path fill="#ffbd64" d="M5 16L23 20V43L5 36Z"/><path fill="#27546c" d="M1 18L12 5L34 9L46 23L22 28L11 13L5 21Z"/><path fill="#4387a0" d="M12 5L34 9L46 22L23 25Z"/><path fill="#5b392b" d="M9 37V26L17 28V40Z"/><g fill="#f4ca85" stroke="#9c5127" stroke-width="2"><circle cx="29" cy="37" r="5"/><circle cx="39" cy="37" r="5"/><circle cx="34" cy="29" r="5"/></g>',
  dock:'<path fill="#50b6ca" d="M1 38Q9 33 16 37T32 37T47 37V42Q39 39 32 43T16 43T1 43Z"/><path fill="#bd4939" d="M3 24L38 27L46 21L39 35L12 37Z"/><path fill="#244f67" d="M8 32L40 30L37 37L13 38Z"/><path fill="#f6ca84" d="M9 24V12H32V26Z"/><path d="M6 11H34M22 4V12" stroke="#284453" stroke-width="4"/><path fill="#396475" d="M12 15H19V22H12ZM22 15H29V22H22Z"/>',
  mill:'<path d="M12 40L17 16H31L37 41L25 45Z" fill="#ffda96"/><path fill="#ab5a36" d="M21 44V34A4 4 0 0 1 29 34V44Z"/><path d="M12 18L24 6L36 18Z" fill="#d55334"/>'+[0,90,180,270].map(d=>'<path transform="rotate('+d+' 24 20)" d="M23 21L6 9L11 3L20 12L17 15L25 19Z" fill="#588890" stroke="#305b65" stroke-width="1.6"/>').join('')+'<circle cx="24" cy="20" r="4.5" fill="#faae3b"/>',
  tower:'<path d="M9 44H39L33 18H15Z" fill="#f0c483"/><path d="M13 27H35L33 18H15ZM9 44H39L37 35H11Z" fill="#de5336"/><path d="M11 17H37L24 3Z" fill="#da4b32"/><path fill="#ffc442" d="M16 11H32V18H16Z"/><path d="M10 19H38M24 3V7" stroke="#2f5c67" stroke-width="4"/>'
 };
 return id=>images[id]?'<svg class="art" viewBox="0 0 48 48" aria-hidden="true">'+images[id]+'</svg>':'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[id]+'"/></svg>'
})();
