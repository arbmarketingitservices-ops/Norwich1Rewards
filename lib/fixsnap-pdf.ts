import { jsPDF } from "jspdf";

export function createFixSnapPdf(summary: string) {
  const pdf = new jsPDF({ format: "a4", unit: "mm", putOnlyUsedFonts: true });
  pdf.setProperties({ title: "FixSnap technician summary", author: "OneARB Tech" });
  const drawHeader = () => {
    pdf.setTextColor("#086850");
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(19);
    pdf.text("FixSnap technician summary", 16, 19);
    pdf.setDrawColor("#A7E1D0");
    pdf.line(16, 24, 194, 24);
    pdf.setTextColor("#142831");
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(11);
  };

  drawHeader();
  const lines: string[] = pdf.splitTextToSize(summary, 178);
  let y = 32;
  for (const line of lines) {
    if (y > 276) {
      pdf.addPage();
      drawHeader();
      y = 32;
    }
    pdf.text(line, 16, y);
    y += 5.5;
  }
  return pdf;
}
