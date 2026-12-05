# FasalBudget — Data Sources & Reliability Documentation

This document records the provenance, reliability status, units, and known limitations of all agricultural, geographic, financial, and calendar datasets used in Phase 2 of FasalBudget.

## 1. Units & Conversions

All datasets use consistent Indian agricultural units:
- **Area:** `acre` (1 hectare ≈ 2.471 acres)
- **Weight:** `kg` and `quintal` (1 quintal = 100 kg)
- **Currency:** Indian Rupees (`INR`)
- **Duration:** `days`

---

## 2. Verified Information

### Official Minimum Support Prices (MSP)
- **Kharif Marketing Season (KMS) 2025–26** (CCEA approval, May 2025, via Press Information Bureau — `https://pib.gov.in/`):
  - **Paddy:** ₹2,369 / quintal (Common), ₹2,389 / quintal (Grade A)
  - **Maize:** ₹2,400 / quintal
  - **Moong:** ₹8,768 / quintal
- **Rabi Marketing Season (RMS) 2026–27** (CCEA approval, October 1, 2025, via Press Information Bureau — `https://pib.gov.in/`):
  - **Wheat:** ₹2,585 / quintal
  - **Rapeseed & Mustard:** ₹6,200 / quintal
  - **Gram (Chickpeas):** ₹5,875 / quintal
  - **Lentil (Masur):** ₹7,000 / quintal
- **Potato:** No Central Government MSP is declared (`applicable: false`, `amountPerQuintal: null`).

### Bihar Flood-Prone District Context
- **Source:** Flood Management Information System Cell (FMISC), Water Resources Department, Government of Bihar (`https://fmiscwrdbihar.gov.in/`).
- **Verified Scope:** Bihar is officially classified as having 28 flood-prone districts out of 38. The 11+ core North Bihar Phase I districts (Begusarai, Darbhanga, East Champaran, Khagaria, Madhubani, Muzaffarpur, Saharsa, Samastipur, Sheohar, Sitamarhi, Supaul, West Champaran) and major Phase II Ganga-stem riparian districts (Bhagalpur, Munger, Patna) are marked `high` in `data/districts.json`.

---

## 3. Estimated Information

- **Agronomic ranges** in `data/crops.json` (duration days, seed rate per acre, temperature/rainfall ranges, irrigation milestones) and general seasonal windows in `data/cropCalendar.json` are **general ICAR / Bihar KVK-aligned reference estimates**, not variety-specific or farm-specific prescriptions.
- Specific fertiliser application quantities are intentionally omitted because nutrient prescriptions require a Soil Health Card or local KVK soil test.

---

## 4. Illustrative Assumptions

- **Cultivation cost breakdowns** (`seed`, `fertiliser`, `labour`, `machinery`, `irrigation`, `transportation`, `other`) in `data/crops.json` and `data/marketPrices.json` are **explicitly labelled illustrative reference assumptions** for Bihar (per acre).
- **Yield ranges** (`min`, `expected`, `max` quintals per acre) are **illustrative reference ranges** and vary substantially with variety, sowing date, weather, and management.
- **Estimated local selling prices** (`estimatedSellingPricePerQuintal` in `data/marketPrices.json`) are **static, editable illustrative assumptions** — they are **NOT** live AGMARKNET/e-NAM mandi prices and are kept strictly separate from official MSPs.

---

## 5. Dataset Limitations & Information Requiring Future Verification

1. **District Coordinates (`data/districts.json`):** Representative district headquarters latitude/longitude values are currently `null` (`status: "unavailable"`) pending verified Census/LGD lookup.
2. **Remaining District Flood Vulnerability (`data/districts.json`):** Districts outside the explicitly cited FMISC Phase I/II list are marked `unknown` pending verification against the complete 28-district FMISC/BSDMA table.
3. **Bihar Variety-Specific Agronomy:** Temperature, rainfall, and cost-of-cultivation figures should be verified against **Dr. Rajendra Prasad Central Agricultural University (RPCAU, Pusa)**, **Bihar Agricultural University (BAU, Sabour)**, and **CACP Cost of Cultivation** state reports.
4. **Live/Recent Mandi Prices:** Local selling prices should be calibrated against **AGMARKNET** (`agmarknet.gov.in`) Bihar mandi arrivals in a later phase.
5. **ML Training Dataset (`data/ml/dataset-metadata.json`):** No suitable Bihar field-level training dataset matching the questionnaire's features (season, soil texture, water availability, flood history, drainage) is available yet. Standard NPK/pH datasets are incompatible because FasalBudget does not collect N, P, K, or pH.
