import {Router} from "express";
import type {ObjectId} from "mongodb";
import {db} from "../database.js";
import {inquiryLimiter} from "../hardening.js";
import {requirePermission} from "../security.js";
import type {AuthedRequest} from "../types.js";
import {AppError,asyncRoute,objectId,routeParam} from "../utils.js";
import {inquirySchema,inquiryStatusSchema} from "../validation.js";

type InquiryRecord={
  _id?:ObjectId;
  source:"contact"|"grievance";
  name:string;
  email:string;
  phone?:string;
  subject:string;
  reference_url?:string;
  message:string;
  status:"new"|"in_progress"|"resolved";
  admin_note?:string;
  handled_by?:string;
  created_at:Date;
  updated_at:Date;
};

function serializeInquiry(doc:InquiryRecord){
  return {
    id:String(doc._id),
    source:doc.source==="grievance"?"grievance":"contact",
    name:doc.name,
    email:doc.email,
    phone:doc.phone||"",
    subject:doc.subject,
    referenceUrl:doc.reference_url||"",
    message:doc.message,
    status:doc.status||"new",
    adminNote:doc.admin_note||"",
    handledBy:doc.handled_by||"",
    createdAt:doc.created_at instanceof Date?doc.created_at.toISOString():new Date(doc.created_at||Date.now()).toISOString(),
    updatedAt:doc.updated_at instanceof Date?doc.updated_at.toISOString():new Date(doc.updated_at||Date.now()).toISOString(),
  };
}

export const inquiriesRouter=Router();

inquiriesRouter.post("/",inquiryLimiter,asyncRoute(async(request,response)=>{
  const rawBody=request.body&&typeof request.body==="object"?request.body:{};
  const body=inquirySchema.parse({
    ...rawBody,
    reference_url:rawBody.reference_url??rawBody.referenceUrl??"",
  });
  const now=new Date();
  const doc:InquiryRecord={
    source:body.source,
    name:body.name,
    email:body.email.toLowerCase(),
    phone:body.phone||"",
    subject:body.subject,
    reference_url:body.reference_url||"",
    message:body.message,
    status:"new",
    admin_note:"",
    handled_by:"",
    created_at:now,
    updated_at:now,
  };
  const inserted=await db.collection("inquiries").insertOne(doc);
  const label=body.source==="grievance"?"New grievance submitted":"New contact message";
  void import("./notifications.js")
    .then(({broadcastNotification})=>broadcastNotification(`${label} by ${body.name}`,"/admin",["super_admin","admin"]))
    .catch(()=>{});
  response.status(201).json({ok:true,id:String(inserted.insertedId),source:body.source});
}));

inquiriesRouter.get("/",requirePermission("inquiries"),asyncRoute(async(request,response)=>{
  const source=String(request.query.source||"").trim();
  const status=String(request.query.status||"").trim();
  const limit=Math.min(200,Math.max(1,Number(request.query.limit)||100));
  const filter:Record<string,unknown>={};
  if(source==="contact"||source==="grievance")filter.source=source;
  if(status==="new"||status==="in_progress"||status==="resolved")filter.status=status;
  const col=db.collection<InquiryRecord>("inquiries");
  const [rows,total,newCount,grievanceCount,contactCount]=await Promise.all([
    col.find(filter).sort({created_at:-1,_id:-1}).limit(limit).toArray(),
    col.countDocuments({}),
    col.countDocuments({status:"new"}),
    col.countDocuments({source:"grievance"}),
    col.countDocuments({source:"contact"}),
  ]);
  response.set("Cache-Control","no-store").json({
    items:rows.map(serializeInquiry),
    counts:{total,newCount,grievanceCount,contactCount},
  });
}));

inquiriesRouter.patch("/:inquiryId",requirePermission("inquiries"),asyncRoute(async(request:AuthedRequest,response)=>{
  const body=inquiryStatusSchema.parse(request.body);
  const id=objectId(routeParam(request.params.inquiryId));
  const updateFields:Record<string,unknown>={
    status:body.status,
    handled_by:request.user!.name,
    updated_at:new Date(),
  };
  if(body.admin_note!==undefined)updateFields.admin_note=body.admin_note;
  const updated=await db.collection<InquiryRecord>("inquiries").findOneAndUpdate(
    {_id:id},
    {$set:updateFields},
    {returnDocument:"after"},
  );
  if(!updated)throw new AppError(404,"Inquiry not found");
  response.json({item:serializeInquiry(updated)});
}));

inquiriesRouter.delete("/:inquiryId",requirePermission("inquiries"),asyncRoute(async(request,response)=>{
  const result=await db.collection("inquiries").deleteOne({_id:objectId(routeParam(request.params.inquiryId))});
  if(!result.deletedCount)throw new AppError(404,"Inquiry not found");
  response.json({ok:true});
}));
