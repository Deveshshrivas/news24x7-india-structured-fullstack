import assert from "node:assert/strict";
import test from "node:test";
import {createServer} from 'node:http';
import {fileURLToPath} from 'node:url';

const developmentPreviewMeta =
  /<meta(?=[^>]*\bname=["']codex-preview["'])(?=[^>]*\bcontent=["']development["'])[^>]*>/i;

test("standard Next.js renders production Hindi HTML", async context => {
  process.env.NODE_ENV='production';
  // Isolated API fixture: migration tests never write to the production database.
  let articlePresent = true;
  let sitemapAvailable = true;
  const publishedAt = new Date(Date.now() - 60_000).toISOString();
  const api=createServer((request,response)=>{
    response.setHeader('Content-Type','application/json');
    if(request.url==='/articles/news-sitemap'){
      if(!sitemapAvailable){response.writeHead(503).end();return;}
      const items=articlePresent ? [{slug:'deleted-check-slug',title:'हिंदी समाचार & <शीर्षक>',publishedAt}] : [];
      response.end(JSON.stringify({items}));
      return;
    }
    if(request.url==='/articles/sitemap-count'){response.end('{"count":40001}');return;}
    if(request.url?.startsWith('/articles/sitemap?page=')){
      const page=request.url.split('=').at(-1);
      response.end(JSON.stringify({items:[{slug:`sitemap-page-${page}`,category:'खेल',publishedAt}]}));
      return;
    }
    if(request.url==='/auth/me'){response.statusCode=401;response.end('{"detail":"Not authenticated"}');return}
    if(request.url==='/ads'){
      response.end(JSON.stringify({items:[{id:'ad-mid',name:'Mid Ad',placement:'midArticle',imageUrl:'/mid-ad.webp',link:''},{id:'ad-bottom',name:'Bottom Ad',placement:'homeBottom',imageUrl:'/bottom-ad.webp',link:''}]}));
      return;
    }
    if(request.url?.startsWith('/articles/deleted-check-slug')){
      if(!articlePresent){response.statusCode=404;response.end('{"detail":"News not found"}');return}
      response.end(JSON.stringify({id:'test-id-1',slug:'deleted-check-slug',title:'Deleted Check Story Title',category:'देश-दुनिया',categories:['देश-दुनिया','जयपुर'],excerpt:'Excerpt text for deleted check story',body:'First paragraph for deleted check story.\n\nSecond paragraph so inline ad mounts cleanly.\n\nThird paragraph.\n\nFourth paragraph for article layout.',author:'Test Author',publishedAt:'2026-12-09T00:00:00.000Z',views:142,seoKeywords:'देश-दुनिया',imageUrl:'/logo.webp',media:[{id:'vid-1',type:'video',name:'clip.mp4',size:23757657,url:'/api/backend/articles/test-id-1/media/vid-1'}]}));
      return;
    }
    if(request.url?.startsWith('/articles?')){
      response.end(JSON.stringify({items:[
        {id:'test-id-1',slug:'deleted-check-slug',title:'Deleted Check Story Title',category:'देश-दुनिया',excerpt:'Current story',publishedAt:'2026-12-09T00:00:00.000Z'},
        {id:'trend-2',slug:'sample-trending-story',title:'Sample Trending Story Headline',category:'मध्य प्रदेश',excerpt:'Trending story excerpt',publishedAt:'2026-12-09T01:00:00.000Z',imageUrl:'/logo.webp'},
        {id:'trend-3',slug:'sample-related-story',title:'Sample Related Story Headline',category:'देश-दुनिया',excerpt:'Related story excerpt',publishedAt:'2026-12-09T02:00:00.000Z'},
        {id:'trend-4',slug:'sample-extra-story-4',title:'Sample Extra Story 4',category:'राजनीति',excerpt:'Extra 4',publishedAt:'2026-12-09T03:00:00.000Z'},
        {id:'trend-5',slug:'sample-extra-story-5',title:'Sample Extra Story 5',category:'अपराध',excerpt:'Extra 5',publishedAt:'2026-12-09T04:00:00.000Z'},
        {id:'trend-6',slug:'sample-extra-story-6',title:'Sample Extra Story 6',category:'कारोबार',excerpt:'Extra 6',publishedAt:'2026-12-09T05:00:00.000Z'},
        {id:'trend-7',slug:'sample-extra-story-7',title:'Sample Extra Story 7',category:'शिक्षा',excerpt:'Extra 7',publishedAt:'2026-12-09T06:00:00.000Z'},
        {id:'trend-8',slug:'sample-extra-story-8',title:'Sample Extra Story 8',category:'खेल',excerpt:'Extra 8',publishedAt:'2026-12-09T07:00:00.000Z'},
        {id:'trend-9',slug:'sample-extra-story-9',title:'Sample Extra Story 9',category:'मनोरंजन',excerpt:'Extra 9',publishedAt:'2026-12-09T08:00:00.000Z'}
      ],total:9}));
      return;
    }
    response.end(JSON.stringify(request.url==='/health'?{ok:true}:{items:[],total:0}));
  });
  await new Promise(resolve=>api.listen(0,'127.0.0.1',resolve));
  const previousBackend=process.env.BACKEND_URL;
  process.env.BACKEND_URL=`http://127.0.0.1:${api.address().port}`;
  context.after(async()=>{api.closeAllConnections();await new Promise(resolve=>api.close(resolve));if(previousBackend===undefined)delete process.env.BACKEND_URL;else process.env.BACKEND_URL=previousBackend});
  const {default:next}=await import('next');
  const app=next({dev:false,dir:fileURLToPath(new URL('../',import.meta.url))});
  await app.prepare();
  const server=createServer(app.getRequestHandler());
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  context.after(async()=>{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));await app.close()});
  const base=`http://127.0.0.1:${server.address().port}`;
  const response=await fetch(`${base}/`,{headers:{accept:'text/html'}});

  assert.equal(response.status, 200);
  assert.match(
    response.headers.get("content-type") ?? "",
    /^text\/html\b/i,
  );
  const html = await response.text();
    assert.match(html, /<html\s+lang="hi"/i);
    assert.match(html, /<title>NEWS24x7 INDIA \| देश, प्रदेश और दुनिया की ताज़ा हिंदी खबरें<\/title>/);
    assert.match(html, /<meta name="description" content="NEWS24x7 INDIA पर पढ़ें भारत, राज्यों और दुनिया की ताज़ा खबरें/);
    assert.doesNotMatch(html, /<title>[^<]*Deleted Check Story Title/);
    assert.match(html, /headerAdContainer/);
    assert.doesNotMatch(html, /siteAd-topBanner/);
    assert.match(html, /siteAd-header/);
    assert.match(html, /data-ad-slot="2080622323"/);
    assert.match(html, /data-ad-format="auto"/);
    assert.match(html, /data-full-width-responsive="true"/);
    assert.match(html, /<title>[^<]*NEWS24x7/i);
    assert.match(html, /application\/ld\+json/i);
    assert.doesNotMatch(html, developmentPreviewMeta);
    const css=html.match(/href="([^\"]+\.css[^\"]*)"/);
    assert.ok(css,'Next.js emits a stylesheet URL');
    assert.equal((await fetch(new URL(css[1].replaceAll('&amp;','&'),base))).status,200);
    assert.equal((await fetch(`${base}/login`)).status,200);
    const oldCallback=await fetch(`${base}/auth/callback?code=expired-flow`,{redirect:'manual'});
    assert.equal(oldCallback.status,303);
    assert.equal(oldCallback.headers.get('location'),'/login');
    assert.equal(oldCallback.headers.get('cache-control'),'no-store');
    assert.equal(await oldCallback.text(),'');
    const admin=await fetch(`${base}/admin`,{redirect:'manual'});
    assert.equal(admin.status,307);
    assert.match(admin.headers.get('location'),/\/login/);
    const health=await fetch(`${base}/api/backend/health`);
    assert.equal(health.status,200);
    assert.deepEqual(await health.json(),{ok:true});

    const robots=await fetch(`${base}/robots.txt`).then(response=>response.text());
    assert.match(robots,/Sitemap: https?:\/\/[^\n]+\/news-sitemap\.xml/);
    const groups=robots.trim().split(/\r?\n\r?\n/);
    const aiGroup=groups.find(group=>group.includes("User-Agent: GPTBot"));
    assert.match(aiGroup,/User-Agent: Google-Extended/);
    assert.match(aiGroup,/Disallow: \/(?:\r?\n|$)/);
    assert.match(groups.find(group=>group.includes("User-Agent: *")),/^User-Agent: \*\r?\nAllow: \/\r?\n/);
    const newsSitemap=await fetch(`${base}/news-sitemap.xml`);
    assert.equal(newsSitemap.status,200);
    assert.match(newsSitemap.headers.get('content-type'),/^application\/xml\b/);
    const newsXml=await newsSitemap.text();
    assert.match(newsXml,/<loc>https?:\/\/[^<]+\/news\/deleted-check-slug<\/loc>/);
    assert.match(newsXml,/<news:name>NEWS24x7 INDIA<\/news:name>/);
    assert.match(newsXml,/<news:language>hi<\/news:language>/);
    assert.ok(newsXml.includes(`<news:publication_date>${publishedAt}</news:publication_date>`));
    assert.match(newsXml,/<news:title>हिंदी समाचार &amp; &lt;शीर्षक&gt;<\/news:title>/);

    const sitemapPageZero=await fetch(`${base}/sitemap/0.xml`).then(response=>response.text());
    assert.match(sitemapPageZero,/<loc>https?:\/\/[^<]+\/latest<\/loc>/);
    assert.match(sitemapPageZero,/\/news\/sitemap-page-0<\/loc>/);
    const sitemapPageOne=await fetch(`${base}/sitemap/1.xml`).then(response=>response.text());
    assert.match(sitemapPageOne,/\/news\/sitemap-page-1<\/loc>/);

    const beforeDelete=await fetch(`${base}/news/deleted-check-slug`);
    assert.equal(beforeDelete.status,200);
    const articleHtml=await beforeDelete.text();
    assert.match(articleHtml,/Deleted Check Story Title/);
    const articleSchema=[...articleHtml.matchAll(/<script type="application\/ld\+json">([^<]+)<\/script>/g)]
      .flatMap(([,json])=>JSON.parse(json)['@graph'] ?? [])
      .find(node=>node['@type']==='NewsArticle');
    assert.match(articleSchema.image[0],/^https?:\/\/[^/]+\/logo\.webp$/);
    assert.match(articleSchema.publisher.logo.url,/\/icon\.png$/);
    assert.equal((await fetch(`${base}/icon.png`)).status,200);
    assert.match(articleHtml,/class="siteFooter"/);
    assert.match(articleHtml,/महत्वपूर्ण लिंक/);
    assert.match(articleHtml,/articleVideoCard/);
    assert.match(articleHtml,/articleVideoPreview/);
    assert.match(articleHtml,/articleVideoPlayBtn/);
    assert.match(articleHtml,/articleProgressTrack/);
    assert.doesNotMatch(articleHtml,/articleTools/);
    assert.doesNotMatch(articleHtml,/लिंक कॉपी करें/);
    assert.doesNotMatch(articleHtml,/बार पढ़ा गया/);
    assert.match(articleHtml,/data-ad-slot="2077139935"/);
    assert.match(articleHtml,/siteAd-articleInText/);
    assert.match(articleHtml,/data-ad-slot="3539229565"/);
    assert.match(articleHtml,/data-ad-format="fluid"/);
    assert.match(articleHtml,/data-ad-layout-key="-ht-e\+18-4h\+8r"/);
    assert.match(articleHtml,/siteAd-articleNextText/);
    assert.match(articleHtml,/data-ad-slot="1937986247"/);
    assert.match(articleHtml,/data-ad-layout-key="-gw-3\+1f-3d\+2z"/);
    assert.doesNotMatch(articleHtml,/siteAd-articleLeftTop/);
    assert.match(articleHtml,/<aside class="articleRail articleRailLeft"[^>]*><section class="railBox railTrending"/);
    assert.match(articleHtml,/siteAd-articleLeftMid/);
    assert.match(articleHtml,/siteAd-articleRightMid/);
    assert.match(articleHtml,/siteAd-articleLeftBottom/);
    assert.match(articleHtml,/siteAd-articleRightBottom/);
    assert.match(articleHtml,/railBottomZone/);
    assert.match(articleHtml,/railStickyDock/);
    assert.match(articleHtml,/और भी पढ़ें/);
    assert.match(articleHtml,/आज की ट्रेंडिंग/);
    assert.match(articleHtml,/ताज़ा खबरें/);
    assert.match(articleHtml,/सबसे ज़्यादा पढ़ी गई/);
    assert.match(articleHtml,/प्रमुख श्रेणियाँ/);
    assert.match(articleHtml,/संबंधित समाचार/);
    assert.match(articleHtml,/Sample Trending Story Headline/);
    assert.match(articleHtml,/जयपुर/);
    assert.match(articleHtml,/\/mid-ad\.webp/);
    assert.match(articleHtml,/\/bottom-ad\.webp/);

    articlePresent=false;
    const afterDelete=await fetch(`${base}/news/deleted-check-slug`);
    assert.equal(afterDelete.status,404);
    const emptySitemap=await fetch(`${base}/news-sitemap.xml`);
    assert.equal(emptySitemap.status,200);
    assert.doesNotMatch(await emptySitemap.text(),/<news:news>/);
    sitemapAvailable=false;
    assert.equal((await fetch(`${base}/news-sitemap.xml`)).status,503);

    const grievanceRes=await fetch(`${base}/grievance`);
    assert.equal(grievanceRes.status,200);
    const grievanceHtml=await grievanceRes.text();
    assert.match(grievanceHtml,/news@news24x7india\.com/);
    assert.doesNotMatch(grievanceHtml,/grievance@news24x7india\.com/);
    assert.match(grievanceHtml,/class="notice"/);
    assert.match(grievanceHtml,/class="contactForm"/);
    assert.match(grievanceHtml,/शिकायत दर्ज करें/);

    const contactRes=await fetch(`${base}/contact`);
    assert.equal(contactRes.status,200);
    const contactHtml=await contactRes.text();
    assert.match(contactHtml,/class="contactForm"/);
    assert.match(contactHtml,/news@news24x7india\.com/);
    assert.match(contactHtml,/फ़ोन नंबर/);

    const devRes=await fetch(`${base}/developer`);
    assert.equal(devRes.status,200);
    const devHtml=await devRes.text();
    assert.match(devHtml,/Devesh Shrivas/);
    assert.match(devHtml,/<iframe[^>]+src="https:\/\/deveshshrivas\.github\.io\/"/);
    assert.match(devHtml,/class="siteFooter"/);
    assert.match(devHtml,/href="\/developer"/);
    assert.doesNotMatch(devHtml,/adsbygoogle/);
    assert.doesNotMatch(devHtml,/googlesyndication/);
    assert.doesNotMatch(devHtml,/publicPageAd/);
    assert.doesNotMatch(devHtml,/siteAd/);
});
