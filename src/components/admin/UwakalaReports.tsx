"use client";

import { useEffect, useState } from "react";
import { adminApi } from "@/lib/admin-api";

type Report = {
  id: string; unit: string; property: string; status: string; scheduledAt: string;
  propertyResult: string; identityResult: string; authorityResult: string;
  notes: string; reviewNotes: string | null;
};
const finding: Record<string,string> = {confirmed:"Confirmed",mismatch:"Discrepancy",unconfirmed:"Unconfirmed"};

export default function UwakalaReports({ listingId }: {listingId:number}) {
  const [refresh,setRefresh]=useState(0);
  const [result,setResult]=useState<{id:number; rows?:Report[]; error?:string}>();
  useEffect(()=>{
    const controller=new AbortController();
    adminApi<{listingId:number; reports:Report[]}>(`/admin-console/listings/${listingId}/uwakala-reports`,{signal:controller.signal})
      .then(data=>{if (!controller.signal.aborted && data.listingId===listingId) setResult({id:listingId,rows:data.reports});})
      .catch(error=>{if (!controller.signal.aborted) setResult({id:listingId,error:error instanceof Error?error.message:"Reports unavailable"});});
    return ()=>controller.abort();
  },[listingId,refresh]);
  const shown=result?.id===listingId?result:undefined;
  return <section aria-label="Field verification reports" className="my-4 rounded-xl border border-white/20 p-4">
    <div className="flex items-center justify-between gap-3"><h3 className="font-semibold">Field verification reports</h3>
    <button type="button" className="rounded border px-3 py-2 text-sm" onClick={()=>setRefresh(n=>n+1)}>Refresh</button></div>
    <div aria-live="polite">{!shown?"Loading reports…":shown.error?shown.error:shown.rows?.length===0?"No submitted reports for this listing.":null}</div>
    {shown?.rows?.map(row=><article key={row.id} className="my-3 border-t border-white/10 pt-3">
      <h4 className="font-semibold">{row.property} · {row.unit}</h4>
      <p>Scheduled {new Date(row.scheduledAt).toLocaleString("en-GB",{timeZone:"Africa/Dar_es_Salaam"})} EAT · Portal status {row.status}</p>
      <dl>{[["Property",row.propertyResult],["Identity",row.identityResult],["Authority to rent",row.authorityResult]].map(([label,value])=><div key={label}><dt className="inline font-semibold">{label} </dt><dd className="inline">{finding[value]||"Unconfirmed"}</dd></div>)}</dl>
      <p className="whitespace-pre-wrap break-words">{row.notes}</p>{row.reviewNotes&&<p className="whitespace-pre-wrap break-words">Review note · {row.reviewNotes}</p>}
    </article>)}
  </section>;
}
