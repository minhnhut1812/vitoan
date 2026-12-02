const fs = require('fs');

const docXml = fs.readFileSync('E:\\KLTN\\vitoan\\extracted_docx\\word\\document.xml', 'utf8');

// Let's inspect the sections and pages
// Find the TOC entries with page numbers
const tocRegex = /<w:p\b[^>]*>([\s\S]*?)<\/w:p>/g;
let p;
const headings = [];

// Also let's find all occurrences of sz != 26
// and eastAsia / SimSun
// and broken bookmarks

const issues = {
  non13pt: [],
  eastAsiaOrOtherFont: [],
  bookmarkErrors: [],
  boldText: [],
  italicText: []
};

// Let's parse paragraph by paragraph
let pIndex = 0;
let currentSection = 'BÌA';
let estimatedPage = 1;

while ((p = tocRegex.exec(docXml)) !== null) {
  pIndex++;
  const pXml = p[1];
  
  // check for page break
  if (pXml.includes('w:type="page"')) {
    estimatedPage++;
  }
  
  // extract full text
  const tMatches = [...pXml.matchAll(/<w:t\b[^>]*>([\s\S]*?)<\/w:t>/g)].map(m => m[1]);
  const pText = tMatches.join('').trim();
  
  if (!pText) continue;

  // Track heading / section
  if (pText.match(/^(CHƯƠNG\s+\d+|LỜI MỞ ĐẦU|MỤC LỤC|DANH MỤC|TÀI LIỆU THAM KHẢO|PHỤ LỤC)/i)) {
    currentSection = pText;
  } else if (pText.match(/^(\d+\.\d+(\.\d+)?(\.\d+)?)/)) {
    currentSection = pText;
  }

  // Check bookmark error
  if (pXml.includes('Error! Bookmark not defined') || pText.includes('Error! Bookmark not defined')) {
    issues.bookmarkErrors.push({
      pIndex,
      section: currentSection,
      text: pText
    });
  }

  // Parse runs
  const rRegex = /<w:r\b([^>]*)>([\s\S]*?)<\/w:r>/g;
  let r;
  while ((r = rRegex.exec(pXml)) !== null) {
    const rAttrs = r[1];
    const rXml = r[2];
    
    const rTextMatches = [...rXml.matchAll(/<w:t\b[^>]*>([\s\S]*?)<\/w:t>/g)].map(m => m[1]);
    const rText = rTextMatches.join('');
    if (!rText || !rText.trim()) continue;

    // Check size
    const szMatch = rXml.match(/<w:sz w:val="([^"]+)"\/>/);
    if (szMatch) {
      const szVal = parseInt(szMatch[1], 10);
      if (szVal !== 26) {
        issues.non13pt.push({
          pIndex,
          section: currentSection,
          szPt: szVal / 2,
          text: rText
        });
      }
    }

    // Check fonts
    const rFonts = rXml.match(/<w:rFonts\b([^>]*)\/>/);
    if (rFonts) {
      const rfStr = rFonts[1];
      if (rfStr.includes('eastAsia="SimSun"') || rfStr.includes('hint="eastAsia"') || rfStr.includes('eastAsia="Segoe UI"') || rfStr.includes('eastAsia="Aptos"')) {
        issues.eastAsiaOrOtherFont.push({
          pIndex,
          section: currentSection,
          tag: rfStr,
          text: rText
        });
      }
    }

    // Check bold
    const isBold = /<w:b(\/>|\s[^>]*\/>)/.test(rXml) && !/<w:b w:val="(0|false)"\/>/.test(rXml);
    const isItalic = /<w:i(\/>|\s[^>]*\/>)/.test(rXml) && !/<w:i w:val="(0|false)"\/>/.test(rXml);

    if (isBold) {
      issues.boldText.push({
        pIndex,
        section: currentSection,
        text: rText
      });
    }
    if (isItalic) {
      issues.italicText.push({
        pIndex,
        section: currentSection,
        text: rText
      });
    }
  }
}

console.log('Bookmark errors count:', issues.bookmarkErrors.length);
issues.bookmarkErrors.forEach(e => console.log(`  - [P${e.pIndex}] (${e.section}): ${e.text}`));

console.log('\nNon-13pt count:', issues.non13pt.length);
// Group non-13pt by size and section
const szGroups = {};
issues.non13pt.forEach(e => {
  const key = `${e.szPt}pt in [${e.section}]`;
  if (!szGroups[key]) szGroups[key] = [];
  szGroups[key].push(e.text);
});
for (const [k, v] of Object.entries(szGroups)) {
  console.log(`  - ${k}: ${v.length} runs. Example: "${v.join(' ').substring(0, 100)}"`);
}

console.log('\nEastAsia / non-standard font hints count:', issues.eastAsiaOrOtherFont.length);
const eaGroups = {};
issues.eastAsiaOrOtherFont.forEach(e => {
  const key = `${e.tag} in [${e.section}]`;
  if (!eaGroups[key]) eaGroups[key] = [];
  eaGroups[key].push(e.text);
});
for (const [k, v] of Object.entries(eaGroups)) {
  console.log(`  - ${k}: ${v.length} runs. Example: "${v.join(' ').substring(0, 80)}"`);
}
