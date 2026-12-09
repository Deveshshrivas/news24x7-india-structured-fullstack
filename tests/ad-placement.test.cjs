const {test, after} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
const {renderToStaticMarkup} = require('react-dom/server');
const React = require('react');

const originalLoader = require.extensions['.tsx'];
require.extensions['.tsx'] = (module, filename) => {
 const source = fs.readFileSync(filename, 'utf8');
 module._compile(ts.transpileModule(source, {compilerOptions:{module:ts.ModuleKind.CommonJS, jsx:ts.JsxEmit.ReactJSX, esModuleInterop:true}}).outputText, filename);
};
const AdPlacement = require('../app/ads/AdPlacement.tsx').default;
const AdUnit = require('../app/ads/AdUnit.tsx').default;
const originalFetch = global.fetch;
after(() => {global.fetch = originalFetch; require.extensions['.tsx'] = originalLoader;});

async function header(items) {
 global.fetch = async () => ({ok:true,json:async()=>({items})});
 return renderToStaticMarkup(await AdPlacement({placement:'homeTop',header:true}));
}
test('header uses uploaded campaign without mounting Google slot', async () => {
 const html = await header([{placement:'homeTop',imageUrl:'/banner.png',name:'Campaign'}]);
 assert.match(html, /headerCampaign/);
 assert.match(html, /banner.png/);
 assert.doesNotMatch(html, /adsbygoogle/);
});
test('header uses responsive auto AdSense slot 2080622323 without a matching banner', async () => {
 for(const items of [[],[{placement:'sidebar',imageUrl:'/sidebar.png'}],[{placement:'homeTop',imageUrl:''}]]) {
  const html = await header(items);
  assert.match(html, /adsbygoogle/);
  assert.match(html, /data-ad-slot="2080622323"/);
  assert.match(html, /data-ad-format="auto"/);
  assert.match(html, /data-full-width-responsive="true"/);
 }
});
test('incomplete campaign does not mask an older valid header banner', async () => {
 const html = await header([{placement:'homeTop',imageUrl:''},{placement:'homeTop',imageUrl:'/valid.png'}]);
 assert.match(html, /valid.png/);
 assert.doesNotMatch(html, /adsbygoogle/);
});
test('campaign service failure keeps Google fallback available', async () => {
 global.fetch = async () => {throw Error('offline')};
 assert.match(renderToStaticMarkup(await AdPlacement({placement:'homeTop',header:true})), /adsbygoogle/);
});
test('separate top banner renders independently of uploaded header campaign', async () => {
 const html = renderToStaticMarkup(React.createElement(AdUnit,{client:'ca-pub-1979035915333459',slot:'6277887241',placement:'topBanner'})) + await header([{placement:'homeTop',imageUrl:'/banner.png'}]);
 assert.equal((html.match(/class="adsbygoogle"/g)||[]).length, 1);
 assert.match(html, /headerCampaign/);
 assert.match(html, /siteAd-topBanner/);
});
test('articleInline and articleBottom show uploaded midArticle and homeBottom campaigns', async () => {
 global.fetch = async () => ({ok:true,json:async()=>({items:[{placement:'midArticle',imageUrl:'/mid.png',name:'Mid'},{placement:'homeBottom',imageUrl:'/bottom.png',name:'Bottom'}]})});
 const midHtml = renderToStaticMarkup(await AdPlacement({placement:'articleInline'}));
 const bottomHtml = renderToStaticMarkup(await AdPlacement({placement:'articleBottom'}));
 assert.match(midHtml, /\/mid\.png/);
 assert.match(bottomHtml, /\/bottom\.png/);
});
test('articleInText AdUnit renders fluid layout-key attributes without full-width-responsive', () => {
 const html = renderToStaticMarkup(React.createElement(AdUnit, {
  client: 'ca-pub-1979035915333459',
  slot: '3539229565',
  placement: 'articleInText',
  format: 'fluid',
  layoutKey: '-ht-e+18-4h+8r',
 }));
 assert.match(html, /siteAd-articleInText/);
 assert.match(html, /data-ad-slot="3539229565"/);
 assert.match(html, /data-ad-format="fluid"/);
 assert.match(html, /data-ad-layout-key="-ht-e\+18-4h\+8r"/);
 assert.doesNotMatch(html, /data-full-width-responsive/);
});
test('articleLeftTop does not duplicate single primary sidebar banner while articleRightTop shows it', async () => {
 global.fetch = async () => ({ok:true,json:async()=>({items:[{placement:'sidebar',imageUrl:'/primary-sidebar.png',name:'Primary'}]})});
 const leftTop = renderToStaticMarkup(await AdPlacement({placement:'articleLeftTop'}));
 const rightTop = renderToStaticMarkup(await AdPlacement({placement:'articleRightTop'}));
 const leftBottom = renderToStaticMarkup(await AdPlacement({placement:'articleLeftBottom'}));
 const rightBottom = renderToStaticMarkup(await AdPlacement({placement:'articleRightBottom'}));
 assert.doesNotMatch(leftTop, /primary-sidebar\.png/);
 assert.match(rightTop, /primary-sidebar\.png/);
 assert.match(leftBottom, /siteAd-articleLeftBottom/);
 assert.match(leftBottom, /data-ad-slot="2077139935"/);
 assert.match(rightBottom, /siteAd-articleRightBottom/);
 assert.match(rightBottom, /data-ad-slot="2077139935"/);
});
