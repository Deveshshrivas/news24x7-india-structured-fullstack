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
  const api=createServer((request,response)=>{
    response.setHeader('Content-Type','application/json');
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
        {id:'trend-3',slug:'sample-related-story',title:'Sample Related Story Headline',category:'देश-दुनिया',excerpt:'Related story excerpt',publishedAt:'2026-12-09T02:00:00.000Z'}
      ],total:3}));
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
    assert.match(html, /<title>[^<]*NEWS24x7/i);
    assert.match(html, /application\/ld\+json/i);
    assert.doesNotMatch(html, developmentPreviewMeta);
    const css=html.match(/href="([^\"]+\.css[^\"]*)"/);
    assert.ok(css,'Next.js emits a stylesheet URL');
    assert.equal((await fetch(new URL(css[1].replaceAll('&amp;','&'),base))).status,200);
    assert.equal((await fetch(`${base}/login`)).status,200);
    const admin=await fetch(`${base}/admin`,{redirect:'manual'});
    assert.equal(admin.status,307);
    assert.match(admin.headers.get('location'),/\/login/);
    const health=await fetch(`${base}/api/backend/health`);
    assert.equal(health.status,200);
    assert.deepEqual(await health.json(),{ok:true});

    const beforeDelete=await fetch(`${base}/news/deleted-check-slug`);
    assert.equal(beforeDelete.status,200);
    const articleHtml=await beforeDelete.text();
    assert.match(articleHtml,/Deleted Check Story Title/);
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
    assert.match(articleHtml,/siteAd-articleLeftMid/);
    assert.match(articleHtml,/siteAd-articleRightMid/);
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
});
