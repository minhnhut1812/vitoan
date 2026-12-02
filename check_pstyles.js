const fs = require('fs');

const docXml = fs.readFileSync('E:\\KLTN\\vitoan\\extracted_docx\\word\\document.xml', 'utf8');
const stylesXml = fs.readFileSync('E:\\KLTN\\vitoan\\extracted_docx\\word\\styles.xml', 'utf8');

// Get all pStyle in docXml
const pStyles = [...docXml.matchAll(/<w:pStyle w:val="([^"]+)"\/>/g)].map(m => m[1]);
const pStyleCounts = {};
pStyles.forEach(s => pStyleCounts[s] = (pStyleCounts[s] || 0) + 1);
console.log('pStyle counts in document.xml:', pStyleCounts);

// What are the names of these styles in styles.xml?
for (const sId of Object.keys(pStyleCounts)) {
  const match = stylesXml.match(new RegExp(`<w:style[^>]*w:styleId="${sId}"[\\s\\S]*?<\\/w:style>`));
  if (match) {
    const nameMatch = match[0].match(/<w:name w:val="([^"]+)"\/>/);
    const szMatch = match[0].match(/<w:sz w:val="([^"]+)"\/>/);
    const fontMatch = match[0].match(/<w:rFonts\b([^>]*)\/>/);
    const bMatch = match[0].match(/<w:b(\/>|\s[^>]*\/>)/);
    const iMatch = match[0].match(/<w:i(\/>|\s[^>]*\/>)/);
    console.log(`Style ${sId}: name="${nameMatch ? nameMatch[1] : ''}", sz=${szMatch ? parseInt(szMatch[1])/2 + 'pt' : 'inherit'}, font=${fontMatch ? fontMatch[1] : 'inherit'}, bold=${!!bMatch}, italic=${!!iMatch}`);
  } else {
    console.log(`Style ${sId}: Not found in styles.xml`);
  }
}
