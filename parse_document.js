const fs = require('fs');

const docXml = fs.readFileSync('E:\\KLTN\\vitoan\\extracted_docx\\word\\document.xml', 'utf8');
const stylesXml = fs.readFileSync('E:\\KLTN\\vitoan\\extracted_docx\\word\\styles.xml', 'utf8');

// Parse style map
const styles = {};
const styleRegex = /<w:style\b([^>]*)>([\s\S]*?)<\/w:style>/g;
let m;
while ((m = styleRegex.exec(stylesXml)) !== null) {
  const attrs = m[1];
  const body = m[2];
  const styleId = (attrs.match(/w:styleId="([^"]+)"/) || [])[1];
  const name = (body.match(/<w:name w:val="([^"]+)"\/>/) || [])[1];
  const basedOn = (body.match(/<w:basedOn w:val="([^"]+)"\/>/) || [])[1];
  
  const fontMatch = body.match(/<w:rFonts\b([^>]*)\/>/);
  let asciiFont = fontMatch ? (fontMatch[1].match(/w:ascii="([^"]+)"/) || [])[1] : null;
  const hAnsiFont = fontMatch ? (fontMatch[1].match(/w:hAnsi="([^"]+)"/) || [])[1] : null;
  const szMatch = body.match(/<w:sz w:val="([^"]+)"\/>/);
  const sz = szMatch ? parseInt(szMatch[1], 10) : null;
  const bMatch = body.match(/<w:b(\/>|\s[^>]*\/>)/);
  const iMatch = body.match(/<w:i(\/>|\s[^>]*\/>)/);

  styles[styleId] = {
    name,
    basedOn,
    font: asciiFont || hAnsiFont,
    sz,
    bold: !!bMatch,
    italic: !!iMatch
  };
}

// Function to resolve style
function resolveStyle(styleId) {
  if (!styleId || !styles[styleId]) return { font: 'Times New Roman', sz: 26, bold: false, italic: false };
  const s = styles[styleId];
  let font = s.font;
  let sz = s.sz;
  let bold = s.bold;
  let italic = s.italic;
  
  let curr = s;
  while (curr.basedOn && styles[curr.basedOn]) {
    curr = styles[curr.basedOn];
    if (!font && curr.font) font = curr.font;
    if (!sz && curr.sz) sz = curr.sz;
    if (bold === false && curr.bold) bold = true;
    if (italic === false && curr.italic) italic = true;
  }
  return {
    font: font || 'Times New Roman',
    sz: sz || 26,
    bold,
    italic
  };
}

// Let's find all paragraphs and table cells
// We also want to track section headings to know which page/section we are in!
const pRegex = /<w:p\b([^>]*)>([\s\S]*?)<\/w:p>/g;
let pMatch;

const tocEntries = [];
let currentHeading = 'TRANG BÌA / ĐẦU VĂN BẢN';

const nonStandardFonts = [];
const non13pt = [];
const styledRuns = [];

let pIndex = 0;
while ((pMatch = pRegex.exec(docXml)) !== null) {
  pIndex++;
  const pBody = pMatch[2];
  
  // check pStyle
  const pStyleMatch = pBody.match(/<w:pStyle w:val="([^"]+)"\/>/);
  const pStyleId = pStyleMatch ? pStyleMatch[1] : '1'; // default Normal
  const baseStyle = resolveStyle(pStyleId);

  // check if this paragraph is a heading
  const textMatches = pBody.match(/<w:t[^>]*>([\s\S]*?)<\/w:t>/g) || [];
  const fullPText = textMatches.map(t => t.replace(/<[^>]+>/g, '')).join('');

  if (fullPText.trim().length > 0) {
    if (fullPText.match(/^(CHƯƠNG\s+\d+|LỜI MỞ ĐẦU|MỤC LỤC|DANH MỤC|TÀI LIỆU THAM KHẢO|PHỤ LỤC|\d+\.\d+)/i)) {
      currentHeading = fullPText.trim().substring(0, 80);
    }
  }

  // parse runs inside paragraph
  const rRegex = /<w:r\b([^>]*)>([\s\S]*?)<\/w:r>/g;
  let rMatch;
  while ((rMatch = rRegex.exec(pBody)) !== null) {
    const rBody = rMatch[2];
    const rTextMatches = rBody.match(/<w:t[^>]*>([\s\S]*?)<\/w:t>/g);
    if (!rTextMatches) continue;
    const rText = rTextMatches.map(t => t.replace(/<[^>]+>/g, '')).join('');
    if (!rText || rText.trim().length === 0) continue;

    // determine font
    const rFontsMatch = rBody.match(/<w:rFonts\b([^>]*)\/>/);
    let runFont = null;
    if (rFontsMatch) {
      const rf = rFontsMatch[1];
      const ascii = (rf.match(/w:ascii="([^"]+)"/) || [])[1];
      const hAnsi = (rf.match(/w:hAnsi="([^"]+)"/) || [])[1];
      const cs = (rf.match(/w:cs="([^"]+)"/) || [])[1];
      runFont = ascii || hAnsi || cs;
    }
    const finalFont = runFont || baseStyle.font;

    // determine size
    const szMatch = rBody.match(/<w:sz w:val="([^"]+)"\/>/);
    const finalSz = szMatch ? parseInt(szMatch[1], 10) : baseStyle.sz;

    // determine bold
    const bMatch = rBody.match(/<w:b(\/>|\s[^>]*\/>)/);
    const bValMatch = rBody.match(/<w:b w:val="([^"]+)"\/>/);
    let finalBold = baseStyle.bold;
    if (bMatch) finalBold = true;
    if (bValMatch && (bValMatch[1] === '0' || bValMatch[1] === 'false')) finalBold = false;

    // determine italic
    const iMatch = rBody.match(/<w:i(\/>|\s[^>]*\/>)/);
    const iValMatch = rBody.match(/<w:i w:val="([^"]+)"\/>/);
    let finalItalic = baseStyle.italic;
    if (iMatch) finalItalic = true;
    if (iValMatch && (iValMatch[1] === '0' || iValMatch[1] === 'false')) finalItalic = false;

    // check if different from Times New Roman
    if (finalFont && finalFont.toLowerCase() !== 'times new roman') {
      nonStandardFonts.push({
        pIndex,
        heading: currentHeading,
        font: finalFont,
        sz: finalSz,
        bold: finalBold,
        italic: finalItalic,
        text: rText.trim()
      });
    }

    // check if different from 13pt (sz=26)
    if (finalSz !== 26) {
      non13pt.push({
        pIndex,
        heading: currentHeading,
        font: finalFont,
        sz: finalSz,
        bold: finalBold,
        italic: finalItalic,
        text: rText.trim()
      });
    }

    // check if bold or italic
    if (finalBold || finalItalic) {
      styledRuns.push({
        pIndex,
        heading: currentHeading,
        font: finalFont,
        sz: finalSz,
        bold: finalBold,
        italic: finalItalic,
        text: rText.trim()
      });
    }
  }
}

console.log('=== SUMMARY OF FINDINGS ===');
console.log('Total non-Times New Roman runs:', nonStandardFonts.length);
console.log('Total non-13pt runs:', non13pt.length);

// Let's inspect nonStandardFonts
console.log('\n--- NON-TIMES NEW ROMAN SAMPLES ---');
const fontGroups = {};
for (const item of nonStandardFonts) {
  fontGroups[item.font] = (fontGroups[item.font] || 0) + 1;
}
console.log('Fonts found:', fontGroups);
for (const item of nonStandardFonts.slice(0, 30)) {
  console.log(`[Font: ${item.font}, sz: ${item.sz/2}pt, B: ${item.bold}, I: ${item.italic}] (Heading: ${item.heading}): "${item.text.substring(0, 60)}"`);
}
