import {createHash,randomBytes,randomUUID} from "node:crypto";
import {Router} from "express";
import {z} from "zod";
import jwt from "jsonwebtoken";
import {config} from "../config.js";
import {db} from "../database.js";
import {authenticate,clearSessionCookie,createToken,passwords,publicUser,setSessionCookie} from "../security.js";
import type {AuthedRequest,UserDocument} from "../types.js";
import {AppError,asyncRoute} from "../utils.js";
import {loginSchema,newPasswordSchema} from "../validation.js";
import {broadcastNotification,closeUserNotificationStreams} from "./notifications.js";

export const authRouter=Router();
const oauthCookie = {httpOnly:true,secure:config.cookieSecure,sameSite:"lax" as const,path:"/"};
const oauthStateCookie = "news_google_oauth_state";
authRouter.use((_request,response,next)=>{
  response.set({"Cache-Control":"no-store","Referrer-Policy":"no-referrer"});
  next();
});

authRouter.post("/register",(_request,response)=>{
  response.status(403).json({detail:"Public signup is disabled. Contact the super admin for access."});
});
authRouter.post("/login",asyncRoute(async(request,response)=>{
  const body=loginSchema.parse(request.body);const user=await db.collection<UserDocument>("users").findOne({email:body.email.toLowerCase()});
  if(!user?.password_hash||!await passwords.verify(body.password,user.password_hash))throw new AppError(401,"Incorrect email or password");
  if(user.active===false)throw new AppError(403,"Account disabled");setSessionCookie(response,createToken(user));response.json({user:publicUser(user)});
}));
authRouter.get("/google",asyncRoute(async(_request,response)=>{
  if(!config.googleClientId||!config.googleClientSecret)throw new AppError(503,"Google OAuth is not configured");
  const state=randomBytes(32).toString("base64url");
  const verifier=randomBytes(32).toString("base64url");
  const cookie=jwt.sign({state,verifier,purpose:"google-login"},config.jwtSecret,{algorithm:"HS256",expiresIn:"10m"});
  response.cookie(oauthStateCookie,cookie,{...oauthCookie,maxAge:600000});
  const challenge=createHash("sha256").update(verifier).digest("base64url");
  const query=new URLSearchParams({client_id:config.googleClientId,redirect_uri:config.googleRedirectUrl,response_type:"code",scope:"openid email profile",state,prompt:"select_account",code_challenge:challenge,code_challenge_method:"S256"});
  response.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${query}`);
}));
authRouter.get("/google/callback",asyncRoute(async(request,response)=>{
  const {code,state}=request.query;
  const cookie=request.cookies?.[oauthStateCookie];
  response.clearCookie(oauthStateCookie,oauthCookie);
  if(typeof code!=="string"||!code||typeof state!=="string"||!state||typeof cookie!=="string")throw new AppError(400,"Invalid OAuth state");
  let verifier:string;
  try{
    const payload=jwt.verify(cookie,config.jwtSecret,{algorithms:["HS256"]});
    if(typeof payload==="string"||payload.purpose!=="google-login"||payload.state!==state||typeof payload.verifier!=="string")throw Error();
    verifier=payload.verifier;
  }catch{throw new AppError(400,"Invalid OAuth state")}
  const tokenResponse=await fetch("https://oauth2.googleapis.com/token",{method:"POST",signal:AbortSignal.timeout(15000),headers:{"content-type":"application/x-www-form-urlencoded"},body:new URLSearchParams({code,client_id:config.googleClientId,client_secret:config.googleClientSecret,redirect_uri:config.googleRedirectUrl,grant_type:"authorization_code",code_verifier:verifier})});
  if(!tokenResponse.ok)throw new AppError(502,"Google token exchange failed");const token=await tokenResponse.json() as {access_token?:string};
  if(!token.access_token)throw new AppError(502,"Google token exchange failed");
  const infoResponse=await fetch("https://openidconnect.googleapis.com/v1/userinfo",{signal:AbortSignal.timeout(15000),headers:{authorization:`Bearer ${token.access_token}`}});if(!infoResponse.ok)throw new AppError(502,"Google profile request failed");
  const info=await infoResponse.json() as {email?:string;email_verified?:boolean;sub:string};
  if(!info.email||info.email_verified!==true)throw new AppError(403,"A verified Google email is required");
  const user=await db.collection<UserDocument>("users").findOne({email:info.email.toLowerCase()});
  if(!user)throw new AppError(403,"Contact the super admin for access. Public signup is disabled.");
  if(user.active===false)throw new AppError(403,"Account disabled");
  setSessionCookie(response,createToken(user));
  response.redirect(303,new URL("/admin",config.frontendUrl).toString());
}));
authRouter.get("/me",authenticate,(request:AuthedRequest,response)=>response.json({user:publicUser(request.user!)}));

const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  email: z.string().email().optional(),
  password: newPasswordSchema.optional(),
  currentPassword: z.string().min(1).max(128).optional(),
});

authRouter.patch("/profile", authenticate, asyncRoute(async (request: AuthedRequest, response) => {
  const body = updateProfileSchema.parse(request.body);
  const user = request.user!;
  const email = body.email?.toLowerCase();
  const emailChanged = email !== undefined && email !== user.email;
  const credentialsChanged = emailChanged || Boolean(body.password);
  const updates: Partial<UserDocument> & { updated_at: Date } = { updated_at: new Date() };
  if (body.name) updates.name = body.name;
  if (credentialsChanged) {
    if (!user.password_hash) throw new AppError(403, "Contact the super admin to change credentials for this account");
    if (!body.currentPassword || !await passwords.verify(body.currentPassword, user.password_hash)) {
      throw new AppError(403, "Enter your current password to change your email or password");
    }
    updates.session_version = randomUUID();
  }
  const users = db.collection<UserDocument>("users");
  if (emailChanged) {
    if (await users.findOne({email})) throw new AppError(409, "Email already registered");
    updates.email = email;
  }
  if (body.password) {
    updates.password_hash = await passwords.hash(body.password);
  }
  const updatedUser = await users.findOneAndUpdate(
    {
      _id: user._id,
      active: {$ne: false},
      session_version: user.session_version ?? {$exists: false},
    },
    {$set: updates},
    {returnDocument: "after"},
  );
  if (!updatedUser) throw new AppError(409, "Account changed. Sign in again and retry.");

  if (credentialsChanged) {
    setSessionCookie(response, createToken(updatedUser));
    closeUserNotificationStreams(String(user._id));
  }
  broadcastNotification(`Profile updated: ${user.name}`);
  response.json({ user: publicUser(updatedUser) });
}));

authRouter.post("/logout",(_request,response)=>{clearSessionCookie(response);response.json({ok:true})});
