const fs = require('fs');

const stylesXml = fs.readFileSync('E:\\KLTN\\vitoan\\extracted_docx\\word\\styles.xml', 'utf8');

// Parse default font and size
const docDefaultsMatch = stylesXml.match(/<w:docDefaults>[\s\S]*?<\/w:docDefaults>/);
console.log('Doc defaults:', docDefaultsMatch ? docDefaultsMatch[0] : 'None');

// Let's find all styles and their fonts / sizes
const styleRegex = /<w:style\b([^>]*)>([\s\S]*?)<\/w:style>/g;
let match;
while ((match = styleRegex.exec(stylesXml)) !== null) {
  const attrs = match[1];
  const body = match[2];
  const styleId = (attrs.match(/w:styleId="([^"]+)"/) || [])[1];
  const name = (body.match(/<w:name w:val="([^"]+)"\/>/) || [])[1];
  const fontMatch = body.match(/<w:rFonts\b([^>]*)\/>/);
  const szMatch = body.match(/<w:sz w:val="([^"]+)"\/>/);
  const bMatch = body.match(/<w:b(\/>|\s[^>]*\/>)/);
  const iMatch = body.match(/<w:i(\/>|\s[^>]*\/>)/);
  
  if (styleId === 'Normal' || name === 'Normal' || fontMatch || szMatch) {
    console.log(`Style: id=${styleId}, name=${name}, font=${fontMatch ? fontMatch[1] : 'inherit'}, sz=${szMatch ? szMatch[1] : 'inherit'}, b=${!!bMatch}, i=${!!iMatch}`);
  }
}
