// Use the same viewport offset for navigation and scroll tracking.
export function toolOffset(headerHeight,barHeight){return Math.ceil(headerHeight)+Math.ceil(barHeight)+16;}
export function toolScrollY(scrollY,sectionTop,headerHeight,barHeight,maxY=Infinity){return Math.max(0,Math.min(maxY,scrollY+sectionTop-toolOffset(headerHeight,barHeight)));}
export function activeToolIndex(tops,headerHeight,barHeight,pending=-1){if(pending>=0&&pending<tops.length)return pending;const edge=toolOffset(headerHeight,barHeight)+8;let active=0;tops.forEach((top,i)=>{if(Number.isFinite(top)&&top<=edge)active=i;});return active;}
