const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// In node, we can open with flag 'r' and read
const src = 'E:\\KLTN\\BaoCao\\N87_WebsiteOnTapToan_TiengViet.docx';
const dst = 'E:\\KLTN\\vitoan\\temp_copy.docx';

try {
  const fd = fs.openSync(src, 'r');
  const buffer = Buffer.alloc(fs.fstatSync(fd).size);
  fs.readSync(fd, buffer, 0, buffer.length, 0);
  fs.closeSync(fd);
  fs.writeFileSync(dst, buffer);
  console.log('Successfully copied docx file!');
} catch (e) {
  console.error('Copy error:', e.message);
}
