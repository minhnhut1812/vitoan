const fs = require('fs');
const docXml = fs.readFileSync('E:\\KLTN\\vitoan\\extracted_docx\\word\\document.xml', 'utf8');

// Let's inspect all <w:rFonts tags across the entire document.xml
const allRFonts = docXml.match(/<w:rFonts\b[^>]*\/>/g) || [];
console.log('Total <w:rFonts> tags in docXml:', allRFonts.length);
const uniqueRFonts = [...new Set(allRFonts)];
console.log('Unique <w:rFonts> tags:', uniqueRFonts);

// Let's inspect all <w:sz tags
const allSz = docXml.match(/<w:sz\b[^>]*\/>/g) || [];
console.log('Total <w:sz> tags in docXml:', allSz.length);
const uniqueSz = [...new Set(allSz)];
console.log('Unique <w:sz> tags:', uniqueSz);

// Also check fontTable.xml
const fontTableXml = fs.readFileSync('E:\\KLTN\\vitoan\\extracted_docx\\word\\fontTable.xml', 'utf8');
const fontNames = [...fontTableXml.matchAll(/<w:font w:name="([^"]+)"/g)].map(m => m[1]);
console.log('Fonts declared in fontTable.xml:', fontNames);
