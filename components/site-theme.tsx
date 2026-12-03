"use client";
import {useEffect} from "react";

const defaults={
 displayFont:"Arial Black",bodyFont:"Arial",radius:12,sectionSpace:76,
 headerHeight:82,contentWidth:1320,logoMaxWidth:320
};
const fonts:Record<string,string>={
 "Impact":"Impact, 'Arial Narrow', sans-serif",
 "Arial":"Arial, sans-serif",
 "Arial Black":"'Arial Black', Arial, sans-serif",
 "Trebuchet MS":"'Trebuchet MS', sans-serif",
 "Georgia":"Georgia, serif",
 "Verdana":"Verdana, sans-serif"
};

/**
 * Admin customization may control typography and spacing, but must not
 * overwrite the site's brand palette. The previous implementation wrote
 * --bg, --white, --blue and --blue-2 as inline styles from the database,
 * which had higher priority than the Brasil palette in the stylesheets.
 */
export default function SiteTheme(){
 useEffect(()=>{
  let active=true;
  fetch("/api/site-theme",{cache:"no-store"})
   .then(r=>r.json())
   .then(j=>{
    if(!active)return;
    const t={...defaults,...(j.theme||{})};
    const root=document.documentElement;
    root.style.setProperty("--ginga-display",fonts[t.displayFont]||fonts.Impact);
    root.style.setProperty("--ginga-text",fonts[t.bodyFont]||fonts.Arial);
    root.style.setProperty("--site-radius",t.radius+"px");
    root.style.setProperty("--site-section-space",t.sectionSpace+"px");
    root.style.setProperty("--site-header-height",t.headerHeight+"px");
    root.style.setProperty("--site-content-width",t.contentWidth+"px");
    root.style.setProperty("--site-logo-width",t.logoMaxWidth+"px");
   })
   .catch(()=>{});
  return()=>{active=false};
 },[]);
 return null;
}
