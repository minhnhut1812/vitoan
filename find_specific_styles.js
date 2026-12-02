const fs = require('fs');

const docXml = fs.readFileSync('E:\\KLTN\\vitoan\\extracted_docx\\word\\document.xml', 'utf8');

// Let's parse all paragraphs in order
const pRegex = /<w:p\b([^>]*)>([\s\S]*?)<\/w:p>/g;
let m;
let pIndex = 0;
const results = [];

// Track sections and page estimates
let currentChapter = 'Đầu văn bản';
let currentSub = '';

while ((m = pRegex.exec(docXml)) !== null) {
  pIndex++;
  const pAttrs = m[1];
  const pBody = m[2];

  const pStyleMatch = pBody.match(/<w:pStyle w:val="([^"]+)"\/>/);
  const pStyle = pStyleMatch ? pStyleMatch[1] : 'Normal';

  const tMatches = [...pBody.matchAll(/<w:t\b[^>]*>([\s\S]*?)<\/w:t>/g)].map(x => x[1]);
  const text = tMatches.join('').trim();

  if (!text) continue;

  if (text.match(/^(CHƯƠNG\s+\d+|LỜI MỞ ĐẦU|MỤC LỤC|DANH MỤC|TÀI LIỆU THAM KHẢO|PHỤ LỤC)/i)) {
    currentChapter = text.substring(0, 50);
    currentSub = '';
  } else if (text.match(/^\d+\.\d+/)) {
    currentSub = text.substring(0, 60);
  }

  // Check if pStyle is 40 (InfoBlue - Arial 10pt Italic)
  if (pStyle === '40') {
    results.push({
      pIndex,
      type: 'Style 40 (InfoBlue - Font Arial, Cỡ 10pt, Nghiêng)',
      chapter: currentChapter,
      sub: currentSub,
      text: text.substring(0, 100)
    });
  }

  // Check if pStyle is 17 (Normal Web - 12pt)
  if (pStyle === '17') {
    results.push({
      pIndex,
      type: 'Style 17 (Normal Web - Cỡ 12pt)',
      chapter: currentChapter,
      sub: currentSub,
      text: text.substring(0, 100)
    });
  }
}

console.log('Results count:', results.length);
results.forEach(r => {
  console.log(`[P${r.pIndex}] [${r.type}] [${r.chapter} > ${r.sub}] -> "${r.text}"`);
});
