const fs = require('fs');

const docXml = fs.readFileSync('E:\\KLTN\\vitoan\\extracted_docx\\word\\document.xml', 'utf8');

// Check headers and footers
const files = ['header1.xml', 'header2.xml', 'footer1.xml', 'footer2.xml', 'footer3.xml'];
for (const f of files) {
  const pth = `E:\\KLTN\\vitoan\\extracted_docx\\word\\${f}`;
  if (fs.existsSync(pth)) {
    const content = fs.readFileSync(pth, 'utf8');
    const fonts = [...content.matchAll(/<w:rFonts\b[^>]*\/>/g)].map(m => m[0]);
    const szs = [...content.matchAll(/<w:sz\b[^>]*\/>/g)].map(m => m[0]);
    console.log(`File ${f}: fonts=${[...new Set(fonts)]}, szs=${[...new Set(szs)]}`);
  }
}
