import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {existsSync, mkdtempSync, readFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {shouldBlockAiCrawler} from '../crawler-policy.mjs';
const entry=fileURLToPath(new URL('../server.mjs',import.meta.url));
const gitignore=fileURLToPath(new URL('../.gitignore',import.meta.url));
for(const [port,apiPort] of [['8000','8000'],['invalid','8001'],['3000','65536'],['0','8000']]) {
  test(`rejects invalid public/private ports ${port}/${apiPort}`,()=>{
    const tempDir=mkdtempSync(join(tmpdir(),'news24-entry-'));
    try{
      const result=spawnSync(process.execPath,[entry],{cwd:tempDir,encoding:'utf8',env:{...process.env,PORT:port,API_INTERNAL_PORT:apiPort},timeout:5000});
      assert.notEqual(result.status,0);
      assert.match(result.stderr,/different valid TCP ports/);
      assert.equal(existsSync(join(tempDir,'env-dump.json')),false);
    }finally{
      rmSync(tempDir,{recursive:true,force:true});
    }
  });
}
test('server entry does not dump env secrets and gitignore ignores env-dump.json',()=>{
  assert.doesNotMatch(readFileSync(entry,'utf8'),/env-dump\.json/);
  assert.match(readFileSync(gitignore,'utf8'),/^env-dump\.json$/m);
});

test('AI crawler blocking covers content and the API while allowing robots.txt and search crawlers',()=>{
  assert.equal(shouldBlockAiCrawler('/news/test','Mozilla/5.0 (compatible; GPTBot/1.0)'),true);
  assert.equal(shouldBlockAiCrawler('/api/backend/articles','claude-searchbot/1.0'),true);
  assert.equal(shouldBlockAiCrawler('/','meta-webindexer/1.0'),true);
  assert.equal(shouldBlockAiCrawler('/','Mozilla/5.0 (compatible; PetalBot)'),true);
  assert.equal(shouldBlockAiCrawler('/robots.txt?refresh=1','GPTBot/1.0'),false);
  assert.equal(shouldBlockAiCrawler('/news-sitemap.xml','Googlebot/2.1'),false);
  assert.equal(shouldBlockAiCrawler('/','bingbot/2.0'),false);
  assert.equal(shouldBlockAiCrawler('/','ExampleGPTBot/1.0'),false);
  assert.equal(shouldBlockAiCrawler('/',undefined),false);
});
