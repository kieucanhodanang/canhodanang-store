/* CMS-only URL policy. Never rename an existing entry or content file. */
(function (root) {
  'use strict';
  var supported = ['can-ho','nha-dat-tho-cu','du-an','bai-viet'];
  var newsCategories = ["phong-thuy","thi-truong","du-an","ha-tang-quy-hoach","dau-tu","phap-ly","kinh-nghiem","can-ho","tho-cu"];
  var valid = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
  var placeholder = /^(?:draft|untitled|ban-nhap|bai-moi|new|test|chua-co-tieu-de)(?:-\d+)?$/;
  function slugify(value) {
    return String(value || '').toLowerCase().replace(/đ/g,'d').replace(/m²/g,'m2')
      .normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');
  }
  function autoSlug(collection, data) {
    var slug = slugify(data.title);
    if (collection === 'du-an') {
      return slug.replace(/^du-an-/,'').replace(/-da-nang$/,'') || slug;
    }
    if (collection === 'bai-viet') return slug;
    var rent = /^cho-thue(?:-ngay)?$/.test(data.transaction || '') ||
      (!data.transaction && /^cho-thue-/.test(slug));
    if (rent) {
      slug = slug.replace(/^cho-thue(?:-theo-ngay|-dai-han|-ngay)?-/, '');
      if (collection === 'can-ho') slug = slug.replace(/^(?:can-ho|chung-cu)(?:-chung-cu)?-/, '');
      if (collection === 'nha-dat-tho-cu') slug = slug.replace(/^nha(?:-nguyen-can)?-/, '');
      slug = slug.replace(/^\d+-tang-(?=mat-tien-|kiet-)/, '');
    } else if (collection === 'can-ho') {
      slug = slug.replace(/^ban-(?:can-ho|chung-cu)-/, '').replace(/^(?:can-ho|chung-cu)-/, '');
    }
    // Remove volatile prices and trailing sales slogans, not locations or unit codes.
    slug = slug.replace(/(?:^|-)(?:gia-)?\d+(?:-\d+)?-(?:ty|trieu|nghin)(?:-dong)?(?:-(?:thang|ngay))?(?=-|$)/g, '')
      .replace(/-(?:gia-re|gia-tot|sieu-pham|cuc-dep|gia-uu-dai)(?:-.*)?$/, '')
      .replace(/^-+|-+$/g,'');
    if (slug.length > 110) {
      var shortened = slug.slice(0,111);
      var boundary = shortened.lastIndexOf('-');
      if (boundary > 0) slug = shortened.slice(0,boundary);
    }
    return slug;
  }
  function matchesSaved(actual, expected) {
    return actual === expected || (actual.indexOf(expected+'-') === 0 && /^\d+$/.test(actual.slice(expected.length+1)));
  }
  function prepareEntry(entry) {
    var collection = entry.get('collection');
    var data = entry.get('data');
    if (supported.indexOf(collection) === -1 || !data) return data;
    var project = collection === 'du-an';
    var field = project ? 'slug' : 'customSlug';
    var custom = String(data.get(field) || '').trim();
    var actual = String(entry.get('slug') || '').trim();
    if (!entry.get('newRecord')) {
      // Filename and URL are immutable after the first save; old data is untouched.
      if (custom && actual && !(project ? custom === actual : matchesSaved(actual,custom))) {
        throw new Error('Slug đã được cố định khi lưu lần đầu: '+actual+'. Không đổi slug của bài đã lưu.');
      }
      if (project && actual && !custom) {
        // Project slug already existed as a required field. Do not allow its removal.
        throw new Error('Giữ nguyên slug dự án đã lưu: '+actual+'.');
      }
      return data;
    }
    var values = {title:data.get('title'),transaction:data.get('transaction')};
    var chosen = custom || autoSlug(collection,values);
    if (!valid.test(chosen) || placeholder.test(chosen)) {
      throw new Error('Slug chưa hợp lệ. Nhập tiêu đề rõ ràng hoặc slug chữ thường không dấu, có gạch ngang.');
    }
    // Do not use Astro's reserved frontmatter slug for listings/news:
    // Decap may append a collision suffix to their filename.
    if (collection === 'bai-viet') {
      var category = String(data.get('category') || '').trim();
      if (newsCategories.indexOf(category) === -1) throw new Error('Chọn danh mục bài viết trước khi xuất bản để cố định URL.');
      data = data.set('newsUrlCategory',category);
    }
    return project ? data.set('slug',chosen) : data.set('cmsGeneratedSlug',chosen);
  }
  root.CNDSlugPolicy = {slugify:slugify,autoSlug:autoSlug,prepareEntry:prepareEntry,matchesSaved:matchesSaved};
  if (root.CMS) root.CMS.registerEventListener({name:'preSave',handler:function(event){return prepareEntry(event.entry);}});
})(window);
