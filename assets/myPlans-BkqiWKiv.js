import{a as E,s as L,i as k,t as a,b as I,e as j,j as M,k as N}from"./pwa-DigP7Aga.js";function $(t){if(typeof t=="string"&&t.startsWith("₹"))return t;const n=Number(t);return Number.isFinite(n)?`${n<0?"-":""}₹${Math.abs(Math.round(n)).toLocaleString("en-IN")}`:"—"}function A(t){const n=Number(t);return Number.isFinite(n)?`${n>=0?"+":"-"}₹${Math.abs(Math.round(n)).toLocaleString("en-IN")}`:"—"}function g(t){var i,b,x,c,r,d,e;const n=Array.isArray(t.allocations)?Number(t.allocations.reduce((o,l)=>o+Number(l.acres||0),0).toFixed(2)):null,f=((b=(i=t.scenarios)==null?void 0:i.normal)==null?void 0:b.totalProduction)??null;return{acres:n!==null?`${n} ac`:"—",expenses:((x=t.expenseBreakdown)==null?void 0:x.total)!==void 0?$(t.expenseBreakdown.total):"—",reserve:t.emergencyReserve!==void 0?$(t.emergencyReserve):t.reserve||"—",production:f!==null?`${f} qtl`:"—",normalProfit:((r=(c=t.scenarios)==null?void 0:c.normal)==null?void 0:r.netProfit)!==void 0?A(t.scenarios.normal.netProfit):"—",badProfit:((e=(d=t.scenarios)==null?void 0:d.bad)==null?void 0:e.netProfit)!==void 0?A(t.scenarios.bad.netProfit):"—",crops:t.crops||"—"}}function C(){let t=E(),n=new Set,f=null;const i=document.getElementById("plans-grid"),b=document.getElementById("compare-plans-section");function x(r,d){var v;if(!b)return;const e=r.filter(m=>n.has(String(m.planId||m.id)));if(e.length!==2){b.setAttribute("hidden",""),b.innerHTML="";return}const[o,l]=e,s=g(o),u=g(l),p=[["Crop combination",s.crops,u.crops],[a("lbl_acres",d),s.acres,u.acres],[a("lbl_expenses",d),s.expenses,u.expenses],[a("lbl_reserve",d),s.reserve,u.reserve],["Estimated production",s.production,u.production],[a("lbl_profit",d),s.normalProfit,u.normalProfit],["Bad-season profit/loss",s.badProfit,u.badProfit]];b.innerHTML=`
      <div class="flex items-center justify-between gap-3">
        <h2 class="font-headline text-headline-md text-on-surface">${a("compare_title",d)}</h2>
        <button id="clear-compare-btn" type="button" class="font-label text-label-md text-primary underline">Clear selection</button>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="border-b-2 border-outline-variant">
              <th class="py-2 pr-4 font-label text-label-lg text-on-surface-variant">Metric</th>
              <th class="py-2 px-4 font-label text-label-lg text-on-surface">${o.title||"Plan 1"}</th>
              <th class="py-2 pl-4 font-label text-label-lg text-on-surface">${l.title||"Plan 2"}</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-outline-variant font-body text-body-md">
            ${p.map(([m,y,h])=>`
              <tr>
                <td class="py-2.5 pr-4 font-title text-title-md text-on-surface-variant">${m}</td>
                <td class="py-2.5 px-4 tabular-nums">${y}</td>
                <td class="py-2.5 pl-4 tabular-nums">${h}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `,b.removeAttribute("hidden"),(v=document.getElementById("clear-compare-btn"))==null||v.addEventListener("click",()=>{n.clear(),c(t)})}function c(r){if(!i)return;const d=k();if(d.length===0){n.clear(),x([],r),i.innerHTML=`
        <div class="col-span-full bg-surface-card border border-outline-variant rounded-xl p-8 text-center flex flex-col items-center gap-4">
          <span class="material-symbols-outlined text-4xl text-on-surface-variant" aria-hidden="true">folder_open</span>
          <div>
            <p class="font-headline text-headline-md text-on-surface">${a("empty_title",r)}</p>
            <p class="font-body text-body-md text-on-surface-variant mt-1">${a("empty_desc",r)}</p>
          </div>
          <a href="./farm-setup.html" class="inline-flex items-center justify-center min-h-12 px-6 py-3 rounded bg-primary text-on-primary hover:bg-primary-dark font-label text-label-lg">${a("btn_start_plan",r)}</a>
        </div>
      `;return}i.innerHTML=d.map((e,o)=>{var _,S,P;const l=String(e.planId||e.id),s=((_=e.farm)==null?void 0:_.district)||"Bihar",u=(S=e.farm)!=null&&S.season&&e.farm.season!=="unknown"?`${e.farm.season.charAt(0).toUpperCase()}${e.farm.season.slice(1)}`:"Season N/A",p=g(e),v=(P=e.farm)!=null&&P.budget?$(e.farm.budget):e.budget||"—",m=e.savedAt||(e.updatedAt?new Date(e.updatedAt).toLocaleDateString("en-IN"):"—"),y=o===0?"border-2 border-primary":"border border-outline-variant",h=n.has(l),w=f===l;return`
        <article data-plan-id="${l}" class="bg-surface-card ${y} rounded-xl p-6 flex flex-col gap-4 h-full">
          <div class="flex items-start justify-between gap-3">
            <div>
              <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-container text-on-primary-container font-label text-label-md mb-2">
                <span class="w-2.5 h-2.5 rounded-full bg-primary"></span>
                ${a("lbl_saved_tag",r)}
              </span>
              <h2 class="font-headline text-headline-md text-on-surface">${e.title||`${u} Plan — ${s}`}</h2>
              <p class="font-body text-body-md text-on-surface-variant">${p.crops} • ${s} • ${u}</p>
            </div>
            <label class="inline-flex items-center gap-2 font-label text-label-md text-on-surface cursor-pointer shrink-0">
              <input type="checkbox" data-compare-id="${l}" ${h?"checked":""} class="compare-plan-checkbox w-5 h-5 rounded border-outline text-primary focus:ring-primary">
              <span>${a("lbl_compare_pick",r)}</span>
            </label>
          </div>

          <div class="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-surface rounded-lg p-4 border border-outline-variant">
            <div>
              <p class="font-label text-label-md text-on-surface-variant">${a("lbl_budget",r)}</p>
              <p class="font-title text-title-md text-on-surface tabular-nums">${v}</p>
            </div>
            <div>
              <p class="font-label text-label-md text-on-surface-variant">${a("lbl_reserve",r)}</p>
              <p class="font-title text-title-md text-primary tabular-nums">${p.reserve}</p>
            </div>
            <div>
              <p class="font-label text-label-md text-on-surface-variant">${a("lbl_acres",r)}</p>
              <p class="font-title text-title-md text-on-surface tabular-nums">${p.acres}</p>
            </div>
            <div>
              <p class="font-label text-label-md text-on-surface-variant">${a("lbl_expenses",r)}</p>
              <p class="font-title text-title-md text-on-surface tabular-nums">${p.expenses}</p>
            </div>
            <div>
              <p class="font-label text-label-md text-on-surface-variant">${a("lbl_profit",r)}</p>
              <p class="font-title text-title-md text-primary tabular-nums">${p.normalProfit}</p>
            </div>
            <div>
              <p class="font-label text-label-md text-on-surface-variant">${a("lbl_saved_date",r)}</p>
              <p class="font-body text-body-md text-on-surface-variant">${m}</p>
            </div>
          </div>

          <footer class="mt-auto pt-2 flex flex-wrap gap-2.5">
            <button type="button" data-open-plan="${l}" class="open-plan-btn flex-1 min-w-[120px] inline-flex items-center justify-center min-h-12 px-4 py-2.5 rounded bg-primary text-on-primary hover:bg-primary-dark font-label text-label-lg">
              ${a("btn_open",r)}
            </button>
            <button type="button" data-dup-plan="${l}" class="dup-plan-btn inline-flex items-center justify-center min-h-12 px-4 py-2.5 rounded border-2 border-outline-variant bg-surface text-on-surface hover:border-primary font-label text-label-md">
              ${a("btn_duplicate",r)}
            </button>
            ${w?`
              <button type="button" data-confirm-delete="${l}" class="confirm-delete-btn inline-flex items-center justify-center min-h-12 px-4 py-2.5 rounded bg-error text-on-error font-label text-label-md">
                ${a("btn_confirm_delete",r)}
              </button>
              <button type="button" class="cancel-delete-btn inline-flex items-center justify-center min-h-12 px-3 py-2.5 rounded border border-outline-variant bg-surface text-on-surface font-label text-label-md">
                ${a("btn_cancel",r)}
              </button>
            `:`
              <button type="button" data-delete-plan="${l}" class="delete-plan-btn inline-flex items-center justify-center min-h-12 px-4 py-2.5 rounded border-2 border-outline-variant bg-surface text-on-error-container hover:border-warning-red font-label text-label-md">
                ${a("btn_delete",r)}
              </button>
            `}
          </footer>
        </article>
      `}).join(""),i.querySelectorAll(".open-plan-btn").forEach(e=>{e.addEventListener("click",()=>{const o=e.getAttribute("data-open-plan"),l=k().find(s=>String(s.planId||s.id)===String(o));l&&(l.farm&&I(l.farm),j(l)),window.location.href="./farming-plan.html"})}),i.querySelectorAll(".dup-plan-btn").forEach(e=>{e.addEventListener("click",()=>{M(e.getAttribute("data-dup-plan")),c(t)})}),i.querySelectorAll(".delete-plan-btn").forEach(e=>{e.addEventListener("click",()=>{f=e.getAttribute("data-delete-plan"),c(t)})}),i.querySelectorAll(".cancel-delete-btn").forEach(e=>{e.addEventListener("click",()=>{f=null,c(t)})}),i.querySelectorAll(".confirm-delete-btn").forEach(e=>{e.addEventListener("click",()=>{const o=e.getAttribute("data-confirm-delete");n.delete(o),N(o),f=null,c(t)})}),i.querySelectorAll(".compare-plan-checkbox").forEach(e=>{e.addEventListener("change",()=>{const o=e.getAttribute("data-compare-id");if(e.checked){if(n.size>=2){const l=n.values().next().value;n.delete(l)}n.add(o)}else n.delete(o);c(t)})}),x(d,r)}L(r=>{t=r,c(r)})}C();
