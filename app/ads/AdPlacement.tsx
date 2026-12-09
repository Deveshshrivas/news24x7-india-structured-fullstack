import AdUnit from './AdUnit';
import { cache, type ReactNode } from 'react';
const units={homeTop:'ADSENSE_HOME_TOP_SLOT',homeBottom:'ADSENSE_HOME_BOTTOM_SLOT',sidebar:'ADSENSE_SIDEBAR_SLOT',articleInline:'ADSENSE_ARTICLE_INLINE_SLOT',articleBottom:'ADSENSE_ARTICLE_BOTTOM_SLOT',publicBottom:'ADSENSE_PUBLIC_BOTTOM_SLOT',articleLeftTop:'ADSENSE_ARTICLE_LEFT_TOP_SLOT',articleLeftBottom:'ADSENSE_ARTICLE_LEFT_BOTTOM_SLOT',articleRightTop:'ADSENSE_ARTICLE_RIGHT_TOP_SLOT',articleRightBottom:'ADSENSE_ARTICLE_RIGHT_BOTTOM_SLOT',articleFooter:'ADSENSE_ARTICLE_FOOTER_SLOT',articleLeftExtra:'ADSENSE_ARTICLE_LEFT_EXTRA_SLOT',articleRightExtra:'ADSENSE_ARTICLE_RIGHT_EXTRA_SLOT'} as const;
export function adConfigured(_placement:keyof typeof units){return true;}

type Banner = {name?: string; placement: string; imageUrl?: string; link?: string};

const getActiveBanners = cache(async (): Promise<Banner[]> => {
 try {
  const backend = (process.env.BACKEND_URL || 'http://localhost:8000').replace(/\/$/, '');
  const res = await fetch(`${backend}/ads`, {cache: 'no-store'});
  if (res.ok) {
   const data: {items?: Banner[]} = await res.json();
   return data.items ?? [];
  }
 } catch {
  // Keep the Google fallback available if the campaign service is unavailable.
 }
 return [];
});

export default async function AdPlacement({placement, header = false}: {placement:keyof typeof units, fallback?: ReactNode, header?: boolean}){
 const banners = await getActiveBanners();
 const mappedPlacement =
  placement === 'homeTop'
   ? 'homeTop'
   : placement === 'homeBottom' || placement === 'articleBottom'
    ? 'homeBottom'
    : placement.includes('Inline')
     ? 'midArticle'
     : placement === 'sidebar' || placement.includes('Right') || placement.includes('Left')
      ? 'sidebar'
      : null;

 // Pick the matching active campaign. For bottom/extra sidebar slots, prefer
 // distinct secondary sidebar campaigns when available so Google AdSense fills
 // remaining slots instead of repeating the same image 4 times.
 const matching = mappedPlacement
  ? banners.filter(item => item.placement === mappedPlacement && item.imageUrl?.trim())
  : [];
 const isSecondarySidebar = placement === 'articleLeftTop' || placement === 'articleLeftBottom' || placement === 'articleRightBottom' || placement === 'articleLeftExtra' || placement === 'articleRightExtra';
 const campaign = isSecondarySidebar ? matching[1] : matching[0];

 if (campaign?.imageUrl) {
  const image = (
   <>
    {/* Uploaded banners must preserve their original proportions. */}
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={campaign.imageUrl} alt={campaign.name || 'Advertisement'} style={header ? undefined : {display:'block',maxWidth:'100%',maxHeight:'250px',objectFit:'contain',margin:'0 auto',borderRadius:'6px'}}/>
   </>
  );
  if (campaign.link?.trim()) {
   return (
    <a className={header ? 'headerCampaign' : 'customCampaignAd'} href={campaign.link} target="_blank" rel="noopener noreferrer" style={header ? undefined : {display:'block',width:'100%',textAlign:'center',padding:'8px 0'}}>
     {image}
    </a>
   );
  }
  return (
   <div className={header ? 'headerCampaign' : 'customCampaignAd'} style={header ? undefined : {display:'block',width:'100%',textAlign:'center',padding:'8px 0'}}>
    {image}
   </div>
  );
 }

 const client = 'ca-pub-1979035915333459';
 if (header) {
  return <AdUnit client={client} slot="2080622323" placement="header" format="auto" fullWidth />;
 }
 let slot = '5942153390';
 if (placement.includes('Inline') || placement.includes('home')) slot = '8651402161';
 else if (placement.startsWith('articleLeft') || placement.startsWith('articleRight')) slot = '2077139935';
 else if (placement.includes('Right') || placement.includes('Left') || placement === 'sidebar') slot = '2924343470';
 return <AdUnit client={client} slot={slot} placement={placement}/>;
}
