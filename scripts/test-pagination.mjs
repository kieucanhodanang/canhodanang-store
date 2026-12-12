import assert from 'node:assert/strict';
import { paginationItems } from '../src/utils/pagination.mjs';
assert.deepEqual(paginationItems(1, 1), [1]);
assert.deepEqual(paginationItems(2, 3), [1,2,3]);
assert.deepEqual(paginationItems(7, 9555), [1,'ellipsis',5,6,7,8,9,'ellipsis',9555]);
assert.deepEqual(paginationItems(1, 20), [1,2,3,4,5,6,'ellipsis',20]);
assert.deepEqual(paginationItems(20, 20), [1,'ellipsis',15,16,17,18,19,20]);
for(let total=1;total<=100;total++)for(let current=1;current<=total;current++){
  const items=paginationItems(current,total), numbers=items.filter(n=>typeof n==='number');
  assert.equal(numbers[0],1);assert.equal(numbers.at(-1),total);
  assert.ok(numbers.includes(current));assert.equal(new Set(numbers).size,numbers.length);
  assert.ok(numbers.every((n,i)=>i===0||n>numbers[i-1]));
  assert.ok(items.length<=9);
  items.forEach((n,i)=>{if(n==='ellipsis')assert.ok(typeof items[i-1]==='number'&&typeof items[i+1]==='number'&&items[i+1]-items[i-1]>2);});
}
console.log('Shared pagination passed');
