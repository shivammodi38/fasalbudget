import { getFarmData, getSelectedCrop, saveSelectedCrop, getSavedLanguage } from './storage.js';
import { getCropById } from './dataService.js';

async function syncSelectedCropToPlanHeader() {
  const params = new URLSearchParams(window.location.search);
  const queryCropId = params.get('crop');
  const farm = getFarmData();
  let selected = getSelectedCrop();

  if (queryCropId && (!selected || selected.cropId !== queryCropId)) {
    const cropFromQuery = await getCropById(queryCropId);
    if (cropFromQuery) {
      const totalBudget = Number.isFinite(farm?.budget) && farm.budget > 0 ? farm.budget : null;
      const usableBudget = totalBudget !== null ? totalBudget * 0.85 : null;
      const costPerAcre = cropFromQuery.estimatedCostPerAcre || 0;
      let acres = null;
      if (usableBudget !== null && costPerAcre > 0) {
        const maxAff = Math.floor((usableBudget / costPerAcre) * 2) / 2;
        acres = farm?.landArea ? Math.min(farm.landArea, maxAff) : maxAff;
      }
      selected = saveSelectedCrop({
        cropId: cropFromQuery.id,
        recommendedAcres: acres,
        estimatedCostPerAcre: costPerAcre,
        estimatedTotalCost: acres !== null ? Math.round(acres * costPerAcre) : null
      });
    }
  }

  const cropId = queryCropId || selected?.cropId;
  const crop = cropId ? await getCropById(cropId) : null;
  const lang = getSavedLanguage();

  const subtitleEl = document.getElementById('plan-summary-subtitle');
  if (subtitleEl) {
    const districtLabel = farm?.district ? `${farm.district} District` : 'Bihar';
    const seasonLabel = farm?.season && farm.season !== 'unknown'
      ? `${farm.season.charAt(0).toUpperCase()}${farm.season.slice(1)} Season`
      : 'Season not set';
    const cropName = crop ? (crop.names?.[lang] || crop.names?.en || crop.id) : 'No crop selected yet';
    const acresLabel = selected?.recommendedAcres !== null && selected?.recommendedAcres !== undefined
      ? ` (${selected.recommendedAcres} acres)`
      : '';
    subtitleEl.textContent = `${districtLabel} • ${seasonLabel} • ${cropName}${acresLabel}`;
  }

  // Update Section A summary cards with actual farmer budget & selected crop expense
  if (farm?.budget && Number.isFinite(farm.budget)) {
    const total = farm.budget;
    const emergency = Math.round(total * 0.15);
    const needed = selected?.estimatedTotalCost ?? 0;
    const remaining = Math.max(0, total - emergency - needed);

    const fmt = (n) => `₹${Number(n).toLocaleString('en-IN')}`;
    const elTotal = document.getElementById('disp-total-money');
    const elNeeded = document.getElementById('disp-needed-money');
    const elEmerg = document.getElementById('disp-emergency-money');
    const elRem = document.getElementById('disp-remaining-money');
    if (elTotal) elTotal.textContent = fmt(total);
    if (elNeeded) elNeeded.textContent = fmt(needed);
    if (elEmerg) elEmerg.textContent = fmt(emergency);
    if (elRem) elRem.textContent = fmt(remaining);

    const pFarm = Math.round((needed / total) * 100);
    const pEmerg = 15;
    const pRem = Math.max(0, 100 - pFarm - pEmerg);
    const barF = document.getElementById('bar-farming');
    const barE = document.getElementById('bar-emergency');
    const barR = document.getElementById('bar-remaining');
    if (barF) { barF.style.width = `${pFarm}%`; barF.textContent = `${pFarm}%`; }
    if (barE) { barE.style.width = `${pEmerg}%`; barE.textContent = `${pEmerg}%`; }
    if (barR) { barR.style.width = `${pRem}%`; barR.textContent = `${pRem}%`; }
  }
}

syncSelectedCropToPlanHeader();
