import{a as j,b as B,i as I,s as q,e as D,j as F,k as H}from"./pwa-CkhTyudz.js";const v={en:{tagline:"Plan Smart. Grow Better.",nav_home:"Home",nav_plan:"Make a Farm Plan",nav_my_plans:"My Plans",m_nav_home:"Home",m_nav_plan:"Plan",m_nav_saved:"Saved Plans",choose_lang:"Choose your language",offline_badge:"Available without internet • Saved on this device",saved_heading:"My Saved Farming Plans",btn_new_plan:"Make a New Plan",btn_open:"Open Plan",btn_duplicate:"Duplicate",btn_delete:"Delete",btn_confirm_delete:"Confirm Delete",btn_cancel:"Cancel",btn_start_plan:"Start My Farm Plan",empty_title:"You have not saved any farming plans yet.",empty_desc:'Complete your farm setup and click "Save Plan Offline" to keep a plan on this device.',lbl_saved_tag:"Saved Offline",lbl_budget:"Total Budget",lbl_reserve:"Emergency Reserve",lbl_acres:"Cultivated Land",lbl_expenses:"Est. Expenses",lbl_profit:"Est. Profit (Normal)",lbl_saved_date:"Saved on",lbl_compare_pick:"Compare",compare_title:"Side-by-Side Saved Plan Comparison"},hi:{tagline:"सही योजना, बेहतर खेती।",nav_home:"होम",nav_plan:"खेती की योजना बनाएं",nav_my_plans:"मेरी योजनाएं",m_nav_home:"होम",m_nav_plan:"योजना",m_nav_saved:"सहेजी योजनाएं",choose_lang:"अपनी भाषा चुनें",offline_badge:"बिना इंटरनेट उपलब्ध • इस फोन में सहेजा गया",saved_heading:"मेरी सहेजी गई खेती की योजनाएं",btn_new_plan:"नई योजना बनाएं",btn_open:"योजना खोलें",btn_duplicate:"नकल बनाएं",btn_delete:"हटाएं",btn_confirm_delete:"पक्का हटाएं",btn_cancel:"रद्द करें",btn_start_plan:"मेरी खेती योजना शुरू करें",empty_title:"आपने अभी तक कोई खेती की योजना नहीं सहेजी है।",empty_desc:'अपने खेत की जानकारी भरें और फोन में सहेजने के लिए "योजना ऑफलाइन सहेजें" दबाएं।',lbl_saved_tag:"ऑफलाइन सहेजा गया",lbl_budget:"कुल बजट",lbl_reserve:"आपातकालीन बचत",lbl_acres:"खेती की जमीन",lbl_expenses:"अनुमानित खर्च",lbl_profit:"अनुमानित लाभ (सामान्य)",lbl_saved_date:"सहेजने की तारीख",lbl_compare_pick:"तुलना करें",compare_title:"दो सहेजी गई योजनाओं की तुलना"},bho:{tagline:"सही योजना, बढ़िया खेती।",nav_home:"घर",nav_plan:"खेती के योजना बनाईं",nav_my_plans:"हमर योजना",m_nav_home:"घर",m_nav_plan:"योजना",m_nav_saved:"बचावल योजना",choose_lang:"आपन भाषा चुनीं",offline_badge:"बिना नेट के चलेला • फोन में सेव बा",saved_heading:"हमर बचावल खेती के योजना",btn_new_plan:"नया योजना बनाईं",btn_open:"योजना खोलीं",btn_duplicate:"दोसर कॉपी",btn_delete:"हटाईं"},mai:{tagline:"सही योजना, नीक खेती।",nav_home:"मुख्य पन्ना",nav_plan:"खेतीक योजना बनाउ",nav_my_plans:"हमर योजना",m_nav_home:"मुख्य",m_nav_plan:"योजना",m_nav_saved:"सहेजल योजना",choose_lang:"अपना भाषा चुनू",offline_badge:"बिना इंटरनेट उपलब्ध • फोन में सहेजल अछि",saved_heading:"हमर सहेजल खेतीक योजना",btn_new_plan:"नव योजना बनाउ",btn_open:"योजना खोलू",btn_duplicate:"नकल बनाउ",btn_delete:"हटाउ"},mag:{tagline:"सही योजना, बढ़िया खेती।",nav_home:"घर",nav_plan:"खेती के योजना बनावा",nav_my_plans:"हमर योजना",m_nav_home:"घर",m_nav_plan:"योजना",m_nav_saved:"राखल योजना",choose_lang:"अपन भाषा चुना",offline_badge:"बिना नेट के उपलब्ध • फोन में राखल हई",saved_heading:"हमर राखल खेती के योजना",btn_new_plan:"नया योजना बनावा",btn_open:"योजना खोला",btn_duplicate:"नकल बनावा",btn_delete:"हटावा"}};function k(t){if(typeof t=="string"&&t.startsWith("₹"))return t;const n=Number(t);return Number.isFinite(n)?`${n<0?"-":""}₹${Math.abs(Math.round(n)).toLocaleString("en-IN")}`:"—"}function M(t){const n=Number(t);return Number.isFinite(n)?`${n>=0?"+":"-"}₹${Math.abs(Math.round(n)).toLocaleString("en-IN")}`:"—"}function E(t){var o,p,x,d,b,f,h;const n=Array.isArray(t.allocations)?Number(t.allocations.reduce((S,y)=>S+Number(y.acres||0),0).toFixed(2)):null,m=((p=(o=t.scenarios)==null?void 0:o.normal)==null?void 0:p.totalProduction)??null;return{acres:n!==null?`${n} ac`:"—",expenses:((x=t.expenseBreakdown)==null?void 0:x.total)!==void 0?k(t.expenseBreakdown.total):"—",reserve:t.emergencyReserve!==void 0?k(t.emergencyReserve):t.reserve||"—",production:m!==null?`${m} qtl`:"—",normalProfit:((b=(d=t.scenarios)==null?void 0:d.normal)==null?void 0:b.netProfit)!==void 0?M(t.scenarios.normal.netProfit):"—",badProfit:((h=(f=t.scenarios)==null?void 0:f.bad)==null?void 0:h.netProfit)!==void 0?M(t.scenarios.bad.netProfit):"—",crops:t.crops||"—"}}function T(){let t=j(),n=new Set,m=null;const o=document.getElementById("plans-grid"),p=document.getElementById("compare-plans-section");function x(i,a){var $;if(!p)return;const u={...v.en,...v[a]||{}},e=i.filter(g=>n.has(String(g.planId||g.id)));if(e.length!==2){p.setAttribute("hidden",""),p.innerHTML="";return}const[s,l]=e,r=E(s),c=E(l),_=[["Crop combination",r.crops,c.crops],["Cultivated acreage",r.acres,c.acres],["Total expenses",r.expenses,c.expenses],["Emergency reserve",r.reserve,c.reserve],["Estimated production",r.production,c.production],["Expected profit (Normal)",r.normalProfit,c.normalProfit],["Bad-season profit/loss",r.badProfit,c.badProfit]];p.innerHTML=`
      <div class="flex items-center justify-between gap-3">
        <h2 class="font-headline text-headline-md text-on-surface">${u.compare_title}</h2>
        <button id="clear-compare-btn" type="button" class="font-label text-label-md text-primary underline">Clear selection</button>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="border-b-2 border-outline-variant">
              <th class="py-2 pr-4 font-label text-label-lg text-on-surface-variant">Metric</th>
              <th class="py-2 px-4 font-label text-label-lg text-on-surface">${s.title||"Plan 1"}</th>
              <th class="py-2 pl-4 font-label text-label-lg text-on-surface">${l.title||"Plan 2"}</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-outline-variant font-body text-body-md">
            ${_.map(([g,P,A])=>`
              <tr>
                <td class="py-2.5 pr-4 font-title text-title-md text-on-surface-variant">${g}</td>
                <td class="py-2.5 px-4 tabular-nums">${P}</td>
                <td class="py-2.5 pl-4 tabular-nums">${A}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `,p.removeAttribute("hidden"),($=document.getElementById("clear-compare-btn"))==null||$.addEventListener("click",()=>{n.clear(),d(t)})}function d(i){if(!o)return;const a={...v.en,...v[i]||{}},u=I();if(u.length===0){n.clear(),x([],i),o.innerHTML=`
        <div class="col-span-full bg-surface-card border border-outline-variant rounded-xl p-8 text-center flex flex-col items-center gap-4">
          <span class="material-symbols-outlined text-4xl text-on-surface-variant" aria-hidden="true">folder_open</span>
          <div>
            <p class="font-headline text-headline-md text-on-surface">${a.empty_title}</p>
            <p class="font-body text-body-md text-on-surface-variant mt-1">${a.empty_desc}</p>
          </div>
          <a href="./farm-setup.html" class="inline-flex items-center justify-center min-h-12 px-6 py-3 rounded bg-primary text-on-primary hover:bg-primary-dark font-label text-label-lg">${a.btn_start_plan}</a>
        </div>
      `;return}o.innerHTML=u.map((e,s)=>{var w,L,C;const l=String(e.planId||e.id),r=((w=e.farm)==null?void 0:w.district)||"Bihar",c=(L=e.farm)!=null&&L.season&&e.farm.season!=="unknown"?`${e.farm.season.charAt(0).toUpperCase()}${e.farm.season.slice(1)}`:"Season N/A",_=E(e),$=(C=e.farm)!=null&&C.budget?k(e.farm.budget):e.budget||"—",g=e.savedAt||(e.updatedAt?new Date(e.updatedAt).toLocaleDateString("en-IN"):"—"),P=s===0?"border-2 border-primary":"border border-outline-variant",A=n.has(l),N=m===l;return`
        <article data-plan-id="${l}" class="bg-surface-card ${P} rounded-xl p-6 flex flex-col gap-4 h-full">
          <div class="flex items-start justify-between gap-3">
            <div>
              <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-container text-on-primary-container font-label text-label-md mb-2">
                <span class="w-2.5 h-2.5 rounded-full bg-primary"></span>
                ${a.lbl_saved_tag}
              </span>
              <h2 class="font-headline text-headline-md text-on-surface">${e.title||`${c} Plan — ${r}`}</h2>
              <p class="font-body text-body-md text-on-surface-variant">${_.crops} • ${r} • ${c}</p>
            </div>
            <label class="inline-flex items-center gap-2 font-label text-label-md text-on-surface cursor-pointer shrink-0">
              <input type="checkbox" data-compare-id="${l}" ${A?"checked":""} class="compare-plan-checkbox w-5 h-5 rounded border-outline text-primary focus:ring-primary">
              <span>${a.lbl_compare_pick}</span>
            </label>
          </div>

          <div class="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-surface rounded-lg p-4 border border-outline-variant">
            <div>
              <p class="font-label text-label-md text-on-surface-variant">${a.lbl_budget}</p>
              <p class="font-title text-title-md text-on-surface tabular-nums">${$}</p>
            </div>
            <div>
              <p class="font-label text-label-md text-on-surface-variant">${a.lbl_reserve}</p>
              <p class="font-title text-title-md text-primary tabular-nums">${_.reserve}</p>
            </div>
            <div>
              <p class="font-label text-label-md text-on-surface-variant">${a.lbl_acres}</p>
              <p class="font-title text-title-md text-on-surface tabular-nums">${_.acres}</p>
            </div>
            <div>
              <p class="font-label text-label-md text-on-surface-variant">${a.lbl_expenses}</p>
              <p class="font-title text-title-md text-on-surface tabular-nums">${_.expenses}</p>
            </div>
            <div>
              <p class="font-label text-label-md text-on-surface-variant">${a.lbl_profit}</p>
              <p class="font-title text-title-md text-primary tabular-nums">${_.normalProfit}</p>
            </div>
            <div>
              <p class="font-label text-label-md text-on-surface-variant">${a.lbl_saved_date}</p>
              <p class="font-body text-body-md text-on-surface-variant">${g}</p>
            </div>
          </div>

          <footer class="mt-auto pt-2 flex flex-wrap gap-2.5">
            <button type="button" data-open-plan="${l}" class="open-plan-btn flex-1 min-w-[120px] inline-flex items-center justify-center min-h-12 px-4 py-2.5 rounded bg-primary text-on-primary hover:bg-primary-dark font-label text-label-lg">
              ${a.btn_open}
            </button>
            <button type="button" data-dup-plan="${l}" class="dup-plan-btn inline-flex items-center justify-center min-h-12 px-4 py-2.5 rounded border-2 border-outline-variant bg-surface text-on-surface hover:border-primary font-label text-label-md">
              ${a.btn_duplicate}
            </button>
            ${N?`
              <button type="button" data-confirm-delete="${l}" class="confirm-delete-btn inline-flex items-center justify-center min-h-12 px-4 py-2.5 rounded bg-error text-on-error font-label text-label-md">
                ${a.btn_confirm_delete}
              </button>
              <button type="button" class="cancel-delete-btn inline-flex items-center justify-center min-h-12 px-3 py-2.5 rounded border border-outline-variant bg-surface text-on-surface font-label text-label-md">
                ${a.btn_cancel}
              </button>
            `:`
              <button type="button" data-delete-plan="${l}" class="delete-plan-btn inline-flex items-center justify-center min-h-12 px-4 py-2.5 rounded border-2 border-outline-variant bg-surface text-on-error-container hover:border-warning-red font-label text-label-md">
                ${a.btn_delete}
              </button>
            `}
          </footer>
        </article>
      `}).join(""),o.querySelectorAll(".open-plan-btn").forEach(e=>{e.addEventListener("click",()=>{const s=e.getAttribute("data-open-plan"),l=I().find(r=>String(r.planId||r.id)===String(s));l&&(l.farm&&q(l.farm),D(l)),window.location.href="./farming-plan.html"})}),o.querySelectorAll(".dup-plan-btn").forEach(e=>{e.addEventListener("click",()=>{F(e.getAttribute("data-dup-plan")),d(t)})}),o.querySelectorAll(".delete-plan-btn").forEach(e=>{e.addEventListener("click",()=>{m=e.getAttribute("data-delete-plan"),d(t)})}),o.querySelectorAll(".cancel-delete-btn").forEach(e=>{e.addEventListener("click",()=>{m=null,d(t)})}),o.querySelectorAll(".confirm-delete-btn").forEach(e=>{e.addEventListener("click",()=>{const s=e.getAttribute("data-confirm-delete");n.delete(s),H(s),m=null,d(t)})}),o.querySelectorAll(".compare-plan-checkbox").forEach(e=>{e.addEventListener("change",()=>{const s=e.getAttribute("data-compare-id");if(e.checked){if(n.size>=2){const l=n.values().next().value;n.delete(l)}n.add(s)}else n.delete(s);d(t)})}),x(u,i)}const b=document.getElementById("lang-toggle-btn"),f=document.getElementById("lang-panel"),h=document.getElementById("current-lang-label"),S={en:"English",hi:"हिन्दी",bho:"भोजपुरी",mai:"मैथिली",mag:"मगही"};function y(i){t=v[i]?i:"en",document.documentElement.lang=t;const a={...v.en,...v[t]||{}};h&&(h.textContent=S[t]||"English"),document.querySelectorAll("[data-i18n]").forEach(u=>{const e=u.getAttribute("data-i18n");a[e]&&(u.textContent=a[e])}),B(t),d(t)}b==null||b.addEventListener("click",()=>{f.hasAttribute("hidden")?(f.removeAttribute("hidden"),b.setAttribute("aria-expanded","true")):(f.setAttribute("hidden",""),b.setAttribute("aria-expanded","false"))}),document.querySelectorAll(".lang-option").forEach(i=>{i.addEventListener("click",()=>{y(i.getAttribute("data-lang")),f.setAttribute("hidden",""),b.setAttribute("aria-expanded","false")})}),y(t)}T();
