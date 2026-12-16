import assert from 'node:assert/strict';
import {houseCardSummary} from '../src/utils/houseCard.mjs';
assert.equal(houseCardSummary({area:'61,7',frontage:'3,8',bedrooms:3,floors:2}),'61,7 m² · Ngang 3,8 m · 3 PN');
assert.equal(houseCardSummary({areaValue:50,frontage:'6.95 m',bedrooms:3,floors:1.5}),'50 m² · Ngang 6,95 m · 3 PN');
assert.equal(houseCardSummary({area:'72 m²',frontage:'5,5m',bedrooms:0}),'72 m² · Ngang 5,5 m');
assert.equal(houseCardSummary({areaValue:88,roadWidth:5}),'88 m² · Ngang —');
console.log('House card fields verified');
