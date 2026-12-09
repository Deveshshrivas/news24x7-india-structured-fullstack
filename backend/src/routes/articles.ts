import {Readable} from "node:stream";
import {Router} from "express";
import {optimizeImage} from "../optimize-image.js";
import {uploadArticleMedia,validateArticleMedia,prepareGallery,streamArticleMedia} from "../article-media.js";
import {ObjectId,type Document,type WithId} from "mongodb";
import {articleImages,db} from "../database.js";
import {articleResponse} from "../serializers.js";
import {getCurrentUser,requirePermission,rolePermissions} from "../security.js";
import type {AuthedRequest} from "../types.js";
import {AppError,asyncRoute,escapeRegex,objectId,routeParam,slugifyTitle} from "../utils.js";
import {chooseArticleSlug} from "../article-slug.js";
import {articleSchema} from "../validation.js";
import {restrictArticle,assertArticleAccess} from '../article-access.js';
import {sitemapArticles, sitemapArticleCount, invalidateSitemapCache, newsSitemapArticles} from '../sitemap-data.js';
import {broadcastNotification} from './notifications.js';

export const articlesRouter=Router();
articlesRouter.get('/sitemap',asyncRoute(async(req,res)=>{const page = parseInt(req.query.page as string) || 0; res.set('Cache-Control','public, max-age=60').json({items:await sitemapArticles(page)});}));
articlesRouter.get('/sitemap-count',asyncRoute(async(_req,res)=>{res.set('Cache-Control','public, max-age=600').json({count:await sitemapArticleCount()});}));
articlesRouter.get('/news-sitemap', asyncRoute(async (_request, response) => {
  response.set('Cache-Control', 'no-store').json({items: await newsSitemapArticles()});
}));
function parseBody(body:Record<string,unknown>){return articleSchema.parse({...body,featured:body.featured===true||body.featured==="true"||body.featured==="on"})}
articlesRouter.get('/fix-db', asyncRoute(async(req,res)=>{const cursor = db.collection('articles').find({}); let count = 0; for await (const doc of cursor) { let cat = doc.category; let modified = false; if (Array.isArray(cat)) { cat = cat.map(c => { if (typeof c === 'string' && c.startsWith('[') && c.endsWith(']')) { try { const parsed = JSON.parse(c); modified = true; return parsed; } catch(e){} } return c; }).flat(); } else if (typeof cat === 'string' && cat.startsWith('[') && cat.endsWith(']')) { try { cat = JSON.parse(cat); modified = true; } catch (e) {} } if (modified) { await db.collection('articles').updateOne({_id: doc._id}, {$set: {category: cat}}); count++; } } res.json({fixed: count});}));
async function saveImage(file:Express.Multer.File, slug?:string){file = await optimizeImage(file);let finalName = file.originalname; if(slug) { const ext = finalName.includes(".") ? finalName.substring(finalName.lastIndexOf(".")) : ""; finalName = slug + ext; } const stream=articleImages.openUploadStream(finalName,{contentType:file.mimetype});await new Promise<void>((resolve,reject)=>Readable.from(file.buffer).pipe(stream).once("error",reject).once("finish",()=>resolve()));return stream.id}
articlesRouter.get("/",asyncRoute(async(request:AuthedRequest,response)=>{
  if(request.query.sort==='engagement'){
    const limit=Math.min(20,Math.max(1,Number(request.query.limit)||15));
    const items=await db.collection('articles').aggregate<WithId<Document>>([
      {$match:{status:'published'}},
      {$project:{title:1,slug:1,excerpt:1,category:1,image_url:1,image_file_id:1,author_name:1,published_at:1,views:1,reading_seconds:1,score:{$add:[{$ifNull:['$views',0]},{$divide:[{$ifNull:['$reading_seconds',0]},60]}]}}},
      {$sort:{score:-1,published_at:-1,_id:-1}},{$limit:limit}
    ]).toArray();
    response.set("Cache-Control", "no-store").json({items:items.map(item=>articleResponse(item))});return;
  }
  const bounded=(value:unknown,fallback:number,max:number)=>{const n=Number(value);return Number.isFinite(n)?Math.max(1,Math.min(max,Math.floor(n)||fallback)):fallback};
  const page=bounded(request.query.page,1,10000),limit=bounded(request.query.limit,12,50);const query:Record<string,unknown>={};
  if(request.query.admin==="true"){const user=await getCurrentUser(request);const allowed=rolePermissions[user.role]??new Set();if(!allowed.has("*")&&!allowed.has("articles"))throw new AppError(403,"Insufficient permission");if(user.role==='reporter')query.author_id=user._id;if(request.query.status)query.status=String(request.query.status)}else query.status="published";
  if(request.query.category)query.category=String(request.query.category);
  const search=String(request.query.q||"").trim().slice(0,120);if(search){const escaped=escapeRegex(search),slugTerm=escapeRegex(search.replace(/[\s_]+/g,"-"));query.$or=["title","excerpt","category","author_name","seo_keywords"].map(field=>({[field]:{$regex:escaped,$options:"i"}})).concat([{slug:{$regex:slugTerm,$options:"i"}}])}
  const sort:Record<string,1|-1>=request.query.sort==="views"?{views:-1,published_at:-1,_id:-1}:{published_at:-1,_id:-1};
  const collection=db.collection("articles");
  if(request.query.compact==="true"&&request.query.admin!=="true"){
    const items=await collection.find(query,{projection:{body:0,legacy_html:0,legacy_image_urls:0,media:0}}).sort(sort).skip((page-1)*limit).limit(limit).toArray();
    response.set("Cache-Control","no-store").json({items:items.map(item=>articleResponse(item)),page,limit});return;
  }
  const [total,items,categories]=await Promise.all([collection.countDocuments(query),collection.find(query).sort(sort).skip((page-1)*limit).limit(limit).toArray(),collection.distinct("category",{status:"published"})]);
  response.set("Cache-Control", "no-store").json({items:items.map(item=>articleResponse(item,request.query.admin==="true")),page,limit,total,pages:Math.max(1,Math.ceil(total/limit)),categories});
}));
articlesRouter.get("/:itemId/image",asyncRoute(async(request:AuthedRequest,response)=>{const row=await db.collection("articles").findOne({_id:objectId(routeParam(request.params.itemId)),image_file_id:{$exists:true}});if(!row?.image_file_id)throw new AppError(404,"Image not found");if(row.status!=="published"){const user=await getCurrentUser(request);const allowed=rolePermissions[user.role]??new Set();if(!allowed.has("*")&&!allowed.has("articles"))throw new AppError(403,"Insufficient permission");assertArticleAccess(user,row)}response.set({"Content-Type":row.image_content_type||"image/jpeg","Cache-Control":row.status==="published"?"public, no-cache":"private, no-store"});articleImages.openDownloadStream(row.image_file_id).once("error",error=>response.destroy(error)).pipe(response)}));
articlesRouter.get("/:itemId/media/:mediaId",streamArticleMedia);
articlesRouter.get("/:slug",asyncRoute(async(request,response)=>{const row=await db.collection("articles").findOne({$or:[{slug:routeParam(request.params.slug)},{slug_keys:routeParam(request.params.slug)}],status:"published"});if(!row)throw new AppError(404,"News not found");if(request.query.track_view!=="false")await db.collection("articles").updateOne({_id:row._id},{$inc:{views:1}});if(Array.isArray(row.media)&&row.media.some((item:{type?:string;size?:number})=>item.type==="video"&&typeof item.size!=="number")){row.media=await Promise.all(row.media.map(async(item:{id:string;file_id:ObjectId;type:string;name:string;size?:number})=>{if(item.type!=="video"||typeof item.size==="number"||!item.file_id)return item;const file=await articleImages.find({_id:item.file_id}).next().catch(()=>null);return file?.length?{...item,size:Number(file.length)}:item}));}response.set("Cache-Control","no-store").json({...articleResponse(row,true),authorId:row.author_id?String(row.author_id):null})}));
articlesRouter.post("/",requirePermission("articles"),uploadArticleMedia,validateArticleMedia,asyncRoute(async(request:AuthedRequest,response)=>{const body=parseBody(request.body),now=new Date(),id=new ObjectId(),document:WithId<Document>={_id:id,...body,slug:await chooseArticleSlug(body.title,body.slug),author_id:request.user!._id,author_name:request.user!.name,views:0,created_at:now,updated_at:now,published_at:body.status==="published"?now:null};document.slug_keys=[document.slug];const gallery=await prepareGallery(request);document.media=gallery.media;let imageId;try{if(request.file){imageId=await saveImage(request.file, document.slug);document.image_file_id=imageId;document.image_content_type=request.file.mimetype}await db.collection("articles").insertOne(document);invalidateSitemapCache();broadcastNotification(`New article created: ${document.title} by ${document.author_name}`, `/${document.slug}`);response.json(articleResponse(document,true))}catch(error){await gallery.rollback();if(imageId)await articleImages.delete(imageId).catch(()=>undefined);throw error}}));
articlesRouter.patch("/:itemId",requirePermission("articles"),restrictArticle,uploadArticleMedia,validateArticleMedia,asyncRoute(async(request:AuthedRequest,response)=>{const id=objectId(routeParam(request.params.itemId)),body=parseBody(request.body),existing=await db.collection("articles").findOne({_id:id});if(!existing)throw new AppError(404,"News not found");const slug=body.slug===undefined?existing.slug:await chooseArticleSlug(body.title,body.slug,id);const updates:Record<string,unknown>={...body,slug,slug_keys:[...new Set([...(existing.slug_keys||[]),existing.slug,slug])],updated_at:new Date()};if(body.status==="published"&&!existing.published_at)updates.published_at=new Date();const gallery=await prepareGallery(request,existing);updates.media=gallery.media;let newImageId;try{if(request.file){newImageId=await saveImage(request.file, updates.slug as string);updates.image_file_id=newImageId;updates.image_content_type=request.file.mimetype}const replacingWithUrl=!request.file&&Boolean(body.image_url?.trim());await db.collection("articles").updateOne({_id:id},replacingWithUrl?{$set:updates,$unset:{image_file_id:"",image_content_type:""}}:{$set:updates});await gallery.cleanup();if((newImageId||replacingWithUrl)&&existing.image_file_id)await articleImages.delete(existing.image_file_id).catch(()=>undefined);invalidateSitemapCache();broadcastNotification(`Article updated: ${updates.title} by ${request.user!.name}`, `/${updates.slug}`);response.json({ok:true})}catch(error){await gallery.rollback();if(newImageId)await articleImages.delete(newImageId).catch(()=>undefined);throw error}}));
articlesRouter.delete("/:itemId",requirePermission("articles"),restrictArticle,asyncRoute(async(request,response)=>{const row=await db.collection("articles").findOneAndDelete({_id:objectId(routeParam(request.params.itemId))});if(row){const slugs=[...new Set([row.slug,...(row.slug_keys||[])].filter((value):value is string=>typeof value==="string"&&Boolean(value)))];if(slugs.length)await db.collection("breaking_news").updateMany({article_slug:{$in:slugs}},{$set:{active:false,article_slug:null}}).catch(()=>undefined);invalidateSitemapCache()}for(const media of row?.media||[])await articleImages.delete(media.file_id).catch(()=>undefined);if(row?.image_file_id)await articleImages.delete(row.image_file_id).catch(()=>undefined);response.json({ok:true})}));
