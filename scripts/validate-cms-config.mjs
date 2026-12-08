import { readFile } from 'node:fs/promises';
import { parseDocument } from 'yaml';

const path = 'public/admin/config.yml';
const doc = parseDocument(await readFile(path, 'utf8'), { merge: true, uniqueKeys: true });
if (doc.errors.length) throw new Error(doc.errors.map(error => error.message).join('\n'));
const config = doc.toJS({ maxAliasCount: 1000 });
const collections = config?.collections;
if (!Array.isArray(collections)) throw new Error('CMS: collections is missing');
const names = new Set();
for (const collection of collections) {
  if (!collection.name || names.has(collection.name)) throw new Error('CMS: duplicate or missing collection name: ' + collection.name);
  names.add(collection.name);
  const validateFields = (fields, context) => {
    if (!Array.isArray(fields)) return;
    const seen = new Set();
    for (const field of fields) {
      if (!field?.name || !field.widget) throw new Error('CMS: invalid field in ' + context);
      if (seen.has(field.name)) throw new Error('CMS: duplicate field ' + context + '.' + field.name);
      seen.add(field.name);
      if (field.pattern) {
        if (!Array.isArray(field.pattern) || field.pattern.length !== 2) throw new Error('CMS: invalid pattern for ' + context + '.' + field.name);
        new RegExp(field.pattern[0]);
      }
      validateFields(field.fields, context + '.' + field.name);
      if (field.types) validateFields(field.types, context + '.' + field.name + '.types');
      if (field.field) validateFields([field.field], context + '.' + field.name);
    }
  };
  validateFields(collection.fields, collection.name);
  for (const file of collection.files || []) validateFields(file.fields, collection.name + '.' + file.name);
}
for (const name of ['can-ho','nha-dat-tho-cu','du-an','bai-viet']) {
  const collection = collections.find(c => c.name === name);
  for (const field of ['title','image','contentVideoUrl','loanCalculator']) {
    if (!collection?.fields?.some(f => f.name === field)) throw new Error('CMS: missing ' + name + '.' + field);
  }
}
// Every apartment area option must match a district option and a supported Astro enum.
const apartments = collections.find(c => c.name === 'can-ho');
const areaOptions = apartments.fields.find(f => f.name === 'areaSlug').options;
const districtOptions = apartments.fields.find(f => f.name === 'district').options;
const slugify = value => String(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/\s+/g, '-');
const expectedAreas = districtOptions.map(o => slugify(o.value)).sort();
const configuredAreas = areaOptions.map(o => o.value).sort();
if (JSON.stringify(expectedAreas) !== JSON.stringify(configuredAreas)) throw new Error('CMS: apartment area options must match district options');
const contentSchema = await readFile('src/content.config.ts', 'utf8');
const enumMatch = contentSchema.match(/areaSlug:\s*z\.preprocess\([^\n]*\n\s*z\.enum\(\[([^\]]+)\]/);
const schemaAreas = [...(enumMatch?.[1] || '').matchAll(/'([^']+)'/g)].map(m => m[1]).sort();
if (JSON.stringify(schemaAreas) !== JSON.stringify(configuredAreas)) throw new Error('CMS: apartment area options must match Astro schema');
console.log('CMS apartment areas OK: ' + configuredAreas.length + ' options.');
console.log('CMS YAML OK: ' + collections.length + ' collections parsed and validated.');
