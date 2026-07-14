import jsPDF from 'jspdf';
import 'jspdf-autotable';

export const generatePDF = (title, columns, data, filename = 'export.pdf') => {
  const doc = new jsPDF();
  
  // Add title
  doc.setFontSize(16);
  doc.text(title, 14, 15);
  doc.setFontSize(10);
  doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 22);

  // Generate table
  doc.autoTable({
    startY: 30,
    head: [columns.map(c => c.header)],
    body: data.map(row => columns.map(c => row[c.field] !== undefined ? row[c.field] : '')),
    theme: 'grid',
    styles: { fontSize: 8 },
    headStyles: { fillColor: [79, 70, 229] }, // Indigo-600 to match theme
    margin: { top: 30 }
  });

  doc.save(filename);
};
