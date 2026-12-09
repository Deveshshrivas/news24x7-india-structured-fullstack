'use client';
import GoogleAd from './GoogleAd';

export default function AdUnit({
 client,
 slot,
 placement,
 format,
 layoutKey,
}:{
 client:string;
 slot:string;
 placement:string;
 format?:string;
 layoutKey?:string;
}){
 const horizontal = placement === 'header' || placement === 'topBanner';
 const resolvedFormat = format ?? (horizontal ? 'horizontal' : 'auto');
 return (
  <aside className={`siteAd siteAd-${placement}`} aria-label="Advertisement">
   <span>Advertisement</span>
   <GoogleAd
    client={client}
    slot={slot}
    format={resolvedFormat}
    layoutKey={layoutKey}
    fullWidth={!horizontal && resolvedFormat !== 'fluid'}
    style={horizontal ? {height:90} : undefined}
   />
  </aside>
 );
}
