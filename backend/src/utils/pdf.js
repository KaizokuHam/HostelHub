import PDFDocument from 'pdfkit';
import path from 'path';
import fs from 'fs';

export async function generateReceiptPDF(res, payment, settings) {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 50, size: 'A4' });

      // Pipe to HTTP response
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename=Receipt_${payment.receiptNumber}.pdf`);
      doc.pipe(res);

      // --- 1. Header (Logo & Hostel Name) ---
      if (settings.logoUrl) {
        const logoPath = path.join(process.cwd(), 'uploads', 'logos', settings.logoUrl);
        if (fs.existsSync(logoPath)) {
          doc.image(logoPath, 50, 45, { width: 50 });
        }
      }

      doc.fillColor('#333333')
         .fontSize(20)
         .text(settings.hostelName, 110, 50)
         .fontSize(10)
         .fillColor('#666666')
         .text(settings.address, 110, 75)
         .text(`Phone: ${settings.phone} | Email: ${settings.email}`, 110, 90);

      // --- 2. Receipt Title ---
      doc.moveDown(2);
      doc.fillColor('#000000').fontSize(16).text('PAYMENT RECEIPT', { align: 'center', underline: true });
      doc.moveDown();

      // --- 3. Receipt Details & Student Info ---
      const topY = doc.y;
      
      // Left side: Receipt Info
      doc.fontSize(10).fillColor('#444444')
         .text(`Receipt Number:`, 50, topY)
         .fillColor('#000000').text(`${payment.receiptNumber}`, 150, topY)
         
         .fillColor('#444444').text(`Payment Date:`, 50, topY + 20)
         .fillColor('#000000').text(`${new Date(payment.paymentDate).toLocaleDateString()}`, 150, topY + 20)
         
         .fillColor('#444444').text(`Payment Mode:`, 50, topY + 40)
         .fillColor('#000000').text(`${payment.paymentMode}`, 150, topY + 40);

      // Right side: Student Info
      doc.fillColor('#444444')
         .text(`Student Name:`, 300, topY)
         .fillColor('#000000').text(`${payment.monthlyFee.studentName}`, 390, topY)
         
         .fillColor('#444444').text(`Student ID:`, 300, topY + 20)
         .fillColor('#000000').text(`#${payment.monthlyFee.studentSerialNumber}`, 390, topY + 20)
         
         .fillColor('#444444').text(`Room & Bed:`, 300, topY + 40)
         .fillColor('#000000').text(`Room ${payment.monthlyFee.roomNumber} - Bed ${payment.monthlyFee.bedLabel}`, 390, topY + 40);

      // --- 4. Transaction Details (Table format) ---
      doc.moveDown(4);
      const tableTop = doc.y;
      
      // Table Header
      doc.rect(50, tableTop, 495, 25).fillColor('#f0f0f0').fill();
      doc.fillColor('#000000').fontSize(10).font('Helvetica-Bold')
         .text('Description', 60, tableTop + 8)
         .text('Month/Year', 250, tableTop + 8)
         .text('Amount', 400, tableTop + 8, { width: 135, align: 'right' });
      
      doc.font('Helvetica');

      // Table Row
      doc.rect(50, tableTop + 25, 495, 25).stroke();
      doc.text('Hostel Rent & Dues Payment', 60, tableTop + 33)
         .text(`${payment.monthlyFee.month} ${payment.monthlyFee.year}`, 250, tableTop + 33)
         .text(`${settings.currency} ${payment.amount.toLocaleString()}`, 400, tableTop + 33, { width: 135, align: 'right' });

      // Total Row
      doc.rect(350, tableTop + 50, 195, 25).fillColor('#eeeeee').fill();
      doc.fillColor('#000000').font('Helvetica-Bold')
         .text('Total Paid:', 360, tableTop + 58)
         .text(`${settings.currency} ${payment.amount.toLocaleString()}`, 400, tableTop + 58, { width: 135, align: 'right' });
      
      doc.font('Helvetica');

      // --- 5. Remarks & Remaining Due ---
      doc.moveDown(3);
      if (payment.remarks) {
         doc.fontSize(10).fillColor('#666666').text(`Remarks: ${payment.remarks}`, 50);
      }
      doc.moveDown(0.5);
      doc.fontSize(10).fillColor('#d9534f').text(`Remaining Due for ${payment.monthlyFee.month}: ${settings.currency} ${payment.monthlyFee.dueAmount.toLocaleString()}`, 50);

      // --- 6. Footer & Signatures ---
      doc.moveDown(5);
      const signatureTop = doc.y;
      doc.rect(50, signatureTop, 150, 1).stroke();
      doc.rect(395, signatureTop, 150, 1).stroke();
      
      doc.fontSize(10).fillColor('#000000')
         .text('Student Signature', 50, signatureTop + 10, { width: 150, align: 'center' })
         .text('Authorized Signatory', 395, signatureTop + 10, { width: 150, align: 'center' });

      if (payment.createdBy) {
         doc.fontSize(8).fillColor('#888888').text(`Issued by: ${payment.createdBy}`, 395, signatureTop + 25, { width: 150, align: 'center' });
      }

      // Finish PDF
      doc.end();
      resolve();
    } catch (error) {
      reject(error);
    }
  });
}
