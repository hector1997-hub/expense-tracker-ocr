import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import ExcelJS from "exceljs";

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  try {
    const { startDate, endDate, categoryName } = await req.json();

    // Construir filtros
    const where: any = { userId: session.userId };

    if (categoryName) {
      where.category = { name: { contains: categoryName, mode: "insensitive" } };
    }

    if (startDate || endDate) {
      where.date = {};
      if (startDate) where.date.gte = new Date(startDate);
      if (endDate) where.date.lte = new Date(endDate);
    }

    // Obtener gastos
    const expenses = await prisma.expense.findMany({
      where,
      include: { category: true },
      orderBy: { date: "desc" },
    });

    if (expenses.length === 0) {
      return NextResponse.json(
        { error: "No se encontraron gastos con los filtros aplicados" },
        { status: 404 }
      );
    }

    // Crear workbook
    const workbook = new ExcelJS.Workbook();
    workbook.creator = "Expense Tracker OCR";
    workbook.created = new Date();

    // Hoja 1: Gastos detallados
    const worksheet = workbook.addWorksheet("Gastos", {
      views: [{ state: "frozen", xSplit: 0, ySplit: 1 }],
    });

    // Headers con estilo
    worksheet.columns = [
      { header: "Fecha", key: "date", width: 12 },
      { header: "Categoría", key: "category", width: 18 },
      { header: "Descripción", key: "description", width: 35 },
      { header: "Monto", key: "amount", width: 12 },
      { header: "Recibo", key: "receipt", width: 10 },
      { header: "Texto OCR", key: "ocrText", width: 40 },
    ];

    // Estilo del header
    worksheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
    worksheet.getRow(1).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF4F46E5" },
    };
    worksheet.getRow(1).alignment = { vertical: "middle", horizontal: "center" };
    worksheet.getRow(1).height = 25;

    // Agregar datos
    let totalAmount = 0;
    expenses.forEach((expense) => {
      totalAmount += expense.amount;
      worksheet.addRow({
        date: expense.date.toISOString().split("T")[0],
        category: expense.category.name,
        description: expense.description,
        amount: expense.amount,
        receipt: expense.receipt ? "Sí" : "No",
        ocrText: expense.ocrText || "",
      });
    });

    // Formato de moneda para la columna de monto
    worksheet.getColumn("amount").numFmt = "$#,##0.00";

    // Fila de total
    const totalRow = worksheet.addRow({
      date: "",
      category: "",
      description: "TOTAL",
      amount: totalAmount,
      receipt: "",
      ocrText: "",
    });
    totalRow.font = { bold: true };
    totalRow.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFF3F4F6" },
    };

    // Bordes
    worksheet.eachRow((row, rowNumber) => {
      row.eachCell((cell) => {
        cell.border = {
          top: { style: "thin", color: { argb: "FFD1D5DB" } },
          left: { style: "thin", color: { argb: "FFD1D5DB" } },
          bottom: { style: "thin", color: { argb: "FFD1D5DB" } },
          right: { style: "thin", color: { argb: "FFD1D5DB" } },
        };
      });
    });

    // Hoja 2: Resumen por categoría
    const summarySheet = workbook.addWorksheet("Resumen por Categoría");
    summarySheet.columns = [
      { header: "Categoría", key: "category", width: 20 },
      { header: "Cantidad", key: "count", width: 12 },
      { header: "Total", key: "total", width: 15 },
      { header: "Promedio", key: "average", width: 15 },
      { header: "% del Total", key: "percentage", width: 12 },
    ];

    // Estilo del header
    summarySheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
    summarySheet.getRow(1).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF059669" },
    };
    summarySheet.getRow(1).alignment = { vertical: "middle", horizontal: "center" };
    summarySheet.getRow(1).height = 25;

    // Agrupar por categoría
    const categoryStats: Record<
      string,
      { count: number; total: number; name: string }
    > = {};

    expenses.forEach((expense) => {
      const catName = expense.category.name;
      if (!categoryStats[catName]) {
        categoryStats[catName] = { count: 0, total: 0, name: catName };
      }
      categoryStats[catName].count += 1;
      categoryStats[catName].total += expense.amount;
    });

    // Ordenar por total descendente
    const sortedCategories = Object.values(categoryStats).sort(
      (a, b) => b.total - a.total
    );

    sortedCategories.forEach((cat) => {
      summarySheet.addRow({
        category: cat.name,
        count: cat.count,
        total: cat.total,
        average: cat.total / cat.count,
        percentage: ((cat.total / totalAmount) * 100).toFixed(1) + "%",
      });
    });

    summarySheet.getColumn("total").numFmt = "$#,##0.00";
    summarySheet.getColumn("average").numFmt = "$#,##0.00";

    // Bordes en resumen
    summarySheet.eachRow((row) => {
      row.eachCell((cell) => {
        cell.border = {
          top: { style: "thin", color: { argb: "FFD1D5DB" } },
          left: { style: "thin", color: { argb: "FFD1D5DB" } },
          bottom: { style: "thin", color: { argb: "FFD1D5DB" } },
          right: { style: "thin", color: { argb: "FFD1D5DB" } },
        };
      });
    });

    // Generar buffer
    const buffer = await workbook.xlsx.writeBuffer();

    // Nombre del archivo
    const now = new Date().toISOString().split("T")[0];
    const filename = `gastos_${now}.xlsx`;

    // Retornar archivo
    return new NextResponse(buffer, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (error: any) {
    console.error("Excel generation error:", error);
    return NextResponse.json(
      { error: error.message || "Error al generar el archivo Excel" },
      { status: 500 }
    );
  }
}
