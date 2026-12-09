'use client';
import GoogleAd from './GoogleAd';

export default function AdUnit({
 client,
 slot,
 placement,
 format,
 layoutKey,
 fullWidth,
}:{
 client:string;
 slot:string;
 placement:string;
 format?:string;
 layoutKey?:string;
 fullWidth?:boolean;
}){
 const horizontal = placement === 'header' || placement === 'topBanner';
 const resolvedFormat = format ?? (horizontal ? 'horizontal' : 'auto');
 const resolvedFullWidth = fullWidth ?? (!horizontal && resolvedFormat !== 'fluid');
 return (
  <aside className={`siteAd siteAd-${placement}`} aria-label="Advertisement">
   <span>Advertisement</span>
   <GoogleAd
    client={client}
    slot={slot}
    format={resolvedFormat}
    layoutKey={layoutKey}
    fullWidth={resolvedFullWidth}
    style={horizontal && resolvedFormat === 'horizontal' ? {height:90} : undefined}
   />
  </aside>
 );
}
