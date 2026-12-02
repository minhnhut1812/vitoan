const fs = require('fs');

const docXml = fs.readFileSync('E:\\KLTN\\vitoan\\extracted_docx\\word\\document.xml', 'utf8');
const stylesXml = fs.readFileSync('E:\\KLTN\\vitoan\\extracted_docx\\word\\styles.xml', 'utf8');

console.log('Doc length:', docXml.length);
console.log('Page breaks (br type=page):', (docXml.match(/<w:br[^>]*w:type="page"[^>]*\/>/g) || []).length);
console.log('lastRenderedPageBreak:', (docXml.match(/<w:lastRenderedPageBreak\/>/g) || []).length);
console.log('sectPr count:', (docXml.match(/<w:sectPr/g) || []).length);
