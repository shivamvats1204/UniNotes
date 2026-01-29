const pdfParse = require('pdf-parse');
console.log('Type:', typeof pdfParse);
console.log('Value:', pdfParse);
if (typeof pdfParse === 'object') {
    console.log('Keys:', Object.keys(pdfParse));
}
