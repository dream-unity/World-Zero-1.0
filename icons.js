const paths={
 converse:'M3 5q0-2 2-2h14q2 0 2 2v11q0 2-2 2H9l-6 4ZM7 8h10M7 12h6',
 distil:'M3 4h18l-7 8v6l-4 3v-9Z',
 more:'M4 11a1 1 0 1 1 0 2 1 1 0 1 1 0-2M12 11a1 1 0 1 1 0 2 1 1 0 1 1 0-2M20 11a1 1 0 1 1 0 2 1 1 0 1 1 0-2',
 copy:'M8 8h13v13H8ZM15 4V3H3v12h1',
 upload:'M12 16V3M7 8l5-5 5 5M4 15v6h16v-6',
 
 return:'M18 6a9 9 0 1 1-6-2M18 2v5h-5',
 experiences:'M5 3h14v18H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM7 3v18M10 8h6M10 12h4',
 wisdom:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
 worlds:'M19 8a8 8 0 1 1-2-2M5 11c-8 6-3 9 8 4s12-10 6-9',
 architecture:'M9 5a3 3 0 1 0 6 0 3 3 0 1 0-6 0M2 18a3 3 0 1 0 6 0 3 3 0 1 0-6 0M16 18a3 3 0 1 0 6 0 3 3 0 1 0-6 0M8 18h8M6 15l4-7m4 0 4 7',
 generate:'M21 3 14 21l-4-8-8-4ZM10 13 21 3',
 plus:'M5 12h14M12 5v14',close:'M6 6l12 12M18 6 6 18',
 arrow:'M4 12h16m-6-6 6 6-6 6', diagonal:'M5 19 19 5M6 5h13v13',
 back:'M20 12H4m6-6-6 6 6 6', tick:'m4 12 5 5L20 6',
 calendar:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M7 3v4m10-4v4M3 10h18',
 search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M16 16l5 5',
 guide:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 0 1 19 0M9 9a3 3 0 1 1 4 3q-1 .4-1 2M12 17h.01',
 settings:'M4 6h8m4 0h4M4 12h2m4 0h10M4 18h10m4 0h2M12 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0M6 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0M14 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
 lock:'M6 10h12q2 0 2 2v7q0 2-2 2H6q-2 0-2-2v-7q0-2 2-2ZM7 10V7a5 5 0 1 1 10 0v3M12 14v3',
 mic:'M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0ZM5 10v1a7 7 0 0 0 14 0v-1M12 18v4M9 22h6',
 pause:'M8 5v14m8-14v14', circle:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0',
 spark:'M10 4Q11 13 19 13Q11 14 10 22Q9 14 2 13Q9 12 10 4ZM19 2v6M16 5h6',
 refresh:'M20 10a8 8 0 0 0-14-4L3 9M3 4v5h5m-4 5a8 8 0 0 0 14 4l3-3m0 5v-5h-5',
 pen:'M4 16 16 4a3 3 0 0 1 4 4L8 20l-6 2ZM14 6l4 4',
 menu:'M4 6h16M4 12h16M4 18h16'
}
export const icon=n=>`<svg class="ico" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.65"><path d="${paths[n]||paths.spark}"/></svg>`
export function illustration(n) {
 const art=[
 `<g transform="rotate(-12 40 35)"><rect x="24" y="15" width="37" height="46" rx="5"/><rect x="18" y="10" width="37" height="46" rx="5" fill="#193735"/>
 <path d="M35 19q1.5 11 12 12-10.5 1-12 13-1-12-11-13 10-1 11-12Z" fill="currentColor" fill-opacity=".25"/><path d="M28 49h14M43 18h5m-2.5-2.5v5"/></g>`,
 `<circle cx="40" cy="35" r="23" fill="currentColor" fill-opacity=".1"/>
 <g transform="rotate(-27 40 35)"><path d="M17 31C-15 38 13 49 44 45S97 34 63 31M17 29C-9 38 17 43 44 39S86 31 63 29M19 25q8-5 21 0t21 0M28 16q13 5 22 1M24 51q11-5 29 2" /><circle cx="70" cy="16" r="3.5"/></g>`,
 `<circle cx="40" cy="36" r="24" fill="currentColor" fill-opacity=".08"/><circle cx="40" cy="36" r="20" stroke-dasharray="1 5.28"/><path d="M40 9v7m0 40v7M13 36h7m40 0h7M53 21 44 40 27 51l9-19Z"/><path d="m53 21-17 11 8 8Z" fill="currentColor" fill-opacity=".7"/>`
 ]
 return `<svg viewBox="0 0 84 72" class="art" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round">${art[n]}<path d="M70 6v9m-4.5-4.5h9M9 50v7m-3.5-3.5h7"/><g fill="currentColor" stroke="none"><circle cx="10" cy="18" r="1.5"/><circle cx="74" cy="48" r="1.6"/><circle cx="22" cy="65" r="1.1"/><circle cx="59" cy="4" r=".9"/></g></svg>`
}
