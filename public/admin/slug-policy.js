/* CMS URL policy. Existing saved URLs are immutable. Listings and articles use Decap's title-derived slug. */
(function (root) {
  'use strict';
  var newsCategories = ["phong-thuy","thi-truong","du-an","ha-tang-quy-hoach","dau-tu","phap-ly","kinh-nghiem","can-ho","tho-cu"];
  function prepareEntry(entry) {
    var collection = entry.get('collection');
    var data = entry.get('data');
    if (!data) return data;
    if (collection === 'du-an') {
      var actual = String(entry.get('slug') || '').trim();
      var saved = String(data.get('slug') || '').trim();
      if (!entry.get('newRecord')) {
        if (actual && saved && actual !== saved) throw new Error('Giữ nguyên slug dự án đã lưu: '+actual+'.');
        return data;
      }
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(saved)) throw new Error('Nhập Slug dự án bằng chữ thường không dấu, số và gạch ngang.');
    }
    if (collection === 'bai-viet' && entry.get('newRecord')) {
      var category = String(data.get('category') || '').trim();
      if (newsCategories.indexOf(category) === -1) throw new Error('Chọn danh mục bài viết trước khi lưu để cố định URL.');
      data = data.set('newsUrlCategory', category);
    }
    return data;
  }
  root.CNDSlugPolicy = {prepareEntry:prepareEntry};
  if (root.CMS) root.CMS.registerEventListener({name:'preSave',handler:function(event){return prepareEntry(event.entry);}});
})(window);
