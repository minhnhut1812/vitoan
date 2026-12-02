const fs = require('fs');

const docXml = fs.readFileSync('E:\\KLTN\\vitoan\\extracted_docx\\word\\document.xml', 'utf8');

// Check all tables <w:tbl>
const tblRegex = /<w:tbl\b[\s\S]*?<\/w:tbl>/g;
let tblMatches = [...docXml.matchAll(tblRegex)];
console.log('Total tables in docXml:', tblMatches.length);

tblMatches.forEach((tbl, idx) => {
  const tblStr = tbl[0];
  const tblStyleMatch = tblStr.match(/<w:tblStyle w:val="([^"]+)"\/>/);
  console.log(`Table #${idx + 1}: style=${tblStyleMatch ? tblStyleMatch[1] : 'None'}`);
  
  // Find styles used inside this table
  const pStyles = [...tblStr.matchAll(/<w:pStyle w:val="([^"]+)"\/>/g)].map(m => m[1]);
  const uniquePStyles = [...new Set(pStyles)];
  console.log(`  Paragraph styles in Table #${idx + 1}:`, uniquePStyles);
  
  // Find fonts used inside this table
  const rFonts = [...tblStr.matchAll(/<w:rFonts\b([^>]*)\/>/g)].map(m => m[1]);
  const szs = [...tblStr.matchAll(/<w:sz w:val="([^"]+)"\/>/g)].map(m => m[1]);
  console.log(`  Sizes in Table #${idx + 1}:`, [...new Set(szs)].map(s => parseInt(s)/2 + 'pt'));
});
