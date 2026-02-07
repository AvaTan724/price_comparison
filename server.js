require('dotenv').config();
const express = require('express');
const app = express();
const { GoogleSpreadsheet } = require('google-spreadsheet');
const { JWT } = require('google-auth-library');
const path = require('path');

app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname, 'public')));
const PORT = 3000;

// --- API: Get Prices (Subang Only) ---
app.get('/api/prices', async (req, res) => {
  try {
    const auth = new JWT({
      email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
      key: process.env.GOOGLE_PRIVATE_KEY.replace(/\\n/g, '\n'),
      scopes: ['https://www.googleapis.com/auth/spreadsheets.readonly']
    });
    const doc = new GoogleSpreadsheet(process.env.GOOGLE_SHEET_ID, auth);
    await doc.loadInfo();
    const [priceSheet, itemSheet, premiseSheet] = [
      doc.sheetsByTitle['pricecatcher'],
      doc.sheetsByTitle['lookup_item'],
      doc.sheetsByTitle['lookup_premise']
    ];
    const [priceRows, itemRows, premiseRows] = await Promise.all([
      priceSheet.getRows(), itemSheet.getRows(), premiseSheet.getRows()
    ]);

    const storeMap = {};
    const subangCodes = new Set();
    premiseRows.forEach(row => {
      const pCode = row.get('premise_code')?.toString().trim();
      const district = (row.get('district') || '').toString();
      const isSubang = district.includes('Petaling') || row.get('premise')?.toLowerCase().includes('subang');
      if (isSubang && pCode) {
        subangCodes.add(pCode);
        storeMap[pCode] = { name: row.get('premise'), address: row.get('address') };
      }
    });

    const itemMap = {};
    itemRows.forEach(row => {
      itemMap[row.get('item_code')?.toString().trim()] = { name: row.get('item'), category: row.get('item_category') };
    });

    const items = priceRows
      .filter(row => subangCodes.has(row.get('premise_code')?.toString().trim()))
      .map(row => {
        const iCode = row.get('item_code')?.toString().trim();
        const pCode = row.get('premise_code')?.toString().trim();
        return {
          product: itemMap[iCode]?.name || `ID: ${iCode}`,
          category: itemMap[iCode]?.category || 'N/A',
          price: parseFloat(row.get('price')).toFixed(2),
          store: storeMap[pCode]?.name || `Store: ${pCode}`,
          address: storeMap[pCode]?.address || ''
        };
      });
    res.json({ items });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// --- API: Smart Compare (Unique Stores Only) ---
app.post('/api/compare', (req, res) => {
  const { prompt, currentData } = req.body;
  if (!currentData || currentData.length === 0) return res.json({ budgetFriendly: [], highQuality: [] });
  
  const query = (prompt || '').toLowerCase().trim();
  const dictionary = { 'chicken': 'ayam', 'fish': 'ikan', 'veg': 'sayur', 'fruit': 'buah', 'egg': 'telur' };
  let keywords = [query];
  Object.keys(dictionary).forEach(eng => { if (query.includes(eng)) keywords.push(dictionary[eng]); });

  const matches = currentData.filter(item => {
    const p = item.product.toLowerCase();
    return keywords.some(k => p.includes(k));
  });

  function getUniqueStores(list, limit, excludeSet = new Set()) {
    const unique = [];
    const seen = new Set(excludeSet);
    for (const item of list) {
      if (!seen.has(item.store)) {
        unique.push(item);
        seen.add(item.store);
      }
      if (unique.length >= limit) break;
    }
    return unique;
  }

  const budgetSorted = [...matches].sort((a, b) => a.price - b.price);
  const budgetFriendly = getUniqueStores(budgetSorted, 3);

  const usedInBudget = new Set(budgetFriendly.map(i => i.store));
  const premiumStores = ['jaya', 'village', 'aeon', 'ben', 'cold storage', 'mercatry'];
  const qualitySorted = [...matches].sort((a, b) => {
    const aP = premiumStores.some(p => a.store.toLowerCase().includes(p));
    const bP = premiumStores.some(p => b.store.toLowerCase().includes(p));
    return (aP === bP) ? b.price - a.price : (aP ? -1 : 1);
  });
  
  const highQuality = getUniqueStores(qualitySorted, 3, usedInBudget);
  res.json({ budgetFriendly, highQuality });
});

app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));