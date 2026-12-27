import { ImageResponse } from 'next/server';
export const runtime = 'edge';
export const alt = 'IPO RADAR — Indian IPO research and market intelligence';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export default function Image() {
 return new ImageResponse((
  <div style={{width:'100%',height:'100%',display:'flex',flexDirection:'column',justifyContent:'space-between',padding:'66px 76px',color:'#f5fff8',background:'radial-gradient(circle at 82% 22%, rgba(45,164,105,.34), transparent 34%), linear-gradient(135deg,#0c1711 0%,#14291e 58%,#08110c 100%)',fontFamily:'Arial, sans-serif',position:'relative',overflow:'hidden'}}>
   <div style={{position:'absolute',right:-24,top:20,width:470,height:470,border:'1px solid rgba(157,230,184,.16)',borderRadius:240,display:'flex'}}/>
   <div style={{position:'absolute',right:54,top:100,width:310,height:310,border:'1px solid rgba(157,230,184,.13)',borderRadius:160,display:'flex'}}/>
   <div style={{display:'flex',alignItems:'center',gap:14,fontSize:22,fontWeight:800,letterSpacing:2,color:'#a7e8bd'}}>
    <div style={{width:42,height:42,borderRadius:12,background:'#1b8a50',display:'flex',alignItems:'center',justifyContent:'center',color:'#fff',fontSize:24}}>↗</div>
    IPO RADAR <span style={{marginLeft:12,padding:'9px 14px',borderRadius:999,border:'1px solid rgba(167,232,189,.32)',fontSize:13,letterSpacing:2}}>INDIA IPO INTELLIGENCE</span>
   </div>
   <div style={{display:'flex',flexDirection:'column',gap:18,maxWidth:780}}>
    <div style={{fontSize:72,lineHeight:1.04,fontWeight:800,letterSpacing:-3}}>See the opportunity.</div>
    <div style={{fontSize:72,lineHeight:1.04,fontWeight:800,letterSpacing:-3,color:'#78d69c'}}>Understand the risk.</div>
    <div style={{marginTop:14,fontSize:23,color:'#c4d7ca',letterSpacing:1}}>IPO CALENDAR · GMP TRACKER · COMPANY RESEARCH</div>
   </div>
   <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',borderTop:'1px solid rgba(210,240,220,.22)',paddingTop:22,color:'#9bb4a3',fontSize:17}}>
    <span>Independent research. Clearly labelled source data.</span><span style={{color:'#b2f0c8',fontWeight:700}}>ipo-radar-two.vercel.app</span>
   </div>
   <svg width="290" height="190" viewBox="0 0 290 190" style={{position:'absolute',right:54,bottom:112,opacity:.7}}>
    <path d="M8 164 L72 128 L116 142 L174 72 L220 88 L280 20" fill="none" stroke="#70d99b" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M242 20 H280 V58" fill="none" stroke="#70d99b" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/>
   </svg>
  </div>
 ),{...size});
}
